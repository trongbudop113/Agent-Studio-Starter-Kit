"""Read ONLY official account metadata, compare in memory, persist no identifiers.

No auth store reads, token handling, model runs, logout or credential exports.
"""
import json
import fcntl
import os
from pathlib import Path
import selectors
import shutil
import signal
import subprocess
import sys
import time

def account_metadata(binary, profile, repository):
    env = {'PATH': os.environ['PATH'], 'HOME': profile, 'CODEX_HOME': profile}
    child = subprocess.Popen([binary, '-c', 'cli_auth_credentials_store="file"',
                              'app-server', '--stdio'], cwd=repository, env=env,
                             stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                             stderr=subprocess.DEVNULL, start_new_session=True)
    selector = selectors.DefaultSelector()
    selector.register(child.stdout, selectors.EVENT_READ)
    buffer = b''
    def send(message):
        child.stdin.write((json.dumps(message) + '\n').encode())
        child.stdin.flush()
    def receive(request_id):
        nonlocal buffer
        deadline = time.monotonic() + 20
        while time.monotonic() < deadline:
            while b'\n' in buffer:
                line, buffer = buffer.split(b'\n', 1)
                message = json.loads(line)
                if message.get('id') == request_id:
                    if 'error' in message:
                        raise RuntimeError('OFFICIAL_RPC_ERROR')
                    return message.get('result', {})
            if len(buffer) > 2_000_000:
                raise RuntimeError('OFFICIAL_RESPONSE_TOO_LARGE')
            if selector.select(timeout=min(1, max(0, deadline - time.monotonic()))):
                chunk = os.read(child.stdout.fileno(), 65536)
                if not chunk:
                    raise RuntimeError('OFFICIAL_SERVER_CLOSED')
                buffer += chunk
        raise RuntimeError('OFFICIAL_RPC_TIMEOUT')
    try:
        send({'id': 1, 'method': 'initialize', 'params': {
            'clientInfo': {'name': 'agent_studio_phase0_poc', 'version': '0.0.0'}}})
        receive(1)
        send({'method': 'initialized', 'params': {}})
        send({'id': 2, 'method': 'account/read', 'params': {'refreshToken': False}})
        account = receive(2).get('account')
        if not isinstance(account, dict):
            return None, 'NOT_AUTHENTICATED', None
        if account.get('type') != 'chatgpt':
            return None, 'UNEXPECTED_AUTH_MODE', None
        # Metadata only; these fields are never written or printed.
        for basis in ('id', 'accountId', 'email'):
            identity = account.get(basis)
            if isinstance(identity, str) and identity:
                return identity, 'IDENTITY_METADATA_AVAILABLE', basis
        return None, 'IDENTITY_METADATA_UNAVAILABLE', None
    finally:
        selector.close()
        child.stdin.close()
        try:
            child.wait(timeout=5)
        except subprocess.TimeoutExpired:
            os.killpg(child.pid, signal.SIGTERM)
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(child.pid, signal.SIGKILL)
                child.wait(timeout=5)

def main():
    fd = os.open(sys.argv[1], os.O_RDONLY | os.O_NOFOLLOW)
    control_handle = os.fdopen(fd)
    fcntl.flock(control_handle, fcntl.LOCK_SH | fcntl.LOCK_NB)
    info = os.fstat(fd)
    if info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise RuntimeError('INVALID_CONTROL_PERMISSIONS')
    control = json.load(control_handle)  # paths only, not auth store
    base = Path(control['runtimeRoot'])
    if (base.is_symlink() or base.resolve().parent != Path('/private/tmp')
            or not base.name.startswith('agent-studio-real-poc-')
            or base.stat().st_uid != os.getuid() or base.stat().st_mode & 0o077):
        raise RuntimeError('INVALID_RUNTIME_REFERENCE')
    repo = Path(control['repository'])
    if repo.is_symlink() or repo.resolve() != base.resolve() / 'disposable-repo':
        raise RuntimeError('INVALID_REPOSITORY_REFERENCE')
    output_path = Path(sys.argv[2])
    if output_path.is_symlink():
        raise RuntimeError('INVALID_EVIDENCE_DESTINATION')
    output_path.resolve().relative_to(Path(__file__).resolve().parent / 'results')
    labels = ['test-a', 'test-b', 'test-c']
    binary = shutil.which('codex')
    if not binary:
        raise RuntimeError('CLI_UNAVAILABLE')
    rows, identities, bases = [], [], []
    for label in labels:
        profile = control.get('profiles', {}).get(label)
        if not profile:
            rows.append({'profile': label, 'status': 'PROFILE_NOT_PREPARED'})
            continue
        path = Path(profile)
        if (path.is_symlink() or path.resolve() != base.resolve() / label
                or path.stat().st_uid != os.getuid() or path.stat().st_mode & 0o077):
            raise RuntimeError('INVALID_PROFILE_REFERENCE')
        try:
            identity, state, basis = account_metadata(binary, profile, control['repository'])
            rows.append({'profile': label, 'status': state, 'metadataField': basis})
            if identity:
                identities.append(identity)
                bases.append(basis)
        except RuntimeError as error:
            rows.append({'profile': label, 'status': str(error)})
    comparable = len(bases) == 3 and len(set(bases)) == 1
    distinct = comparable and len(set(identities)) == 3
    output = {'method': 'Official App Server initialize + account/read(refreshToken=false)',
              'profiles': rows, 'allThreeIdentityMetadataDistinct': distinct,
              'comparisonBasis': bases[0] if comparable else None,
              'canonicalAccountIdsVerified': distinct and bases[0] in ('id', 'accountId'),
              'limitation': 'If basis=email, this proves distinct provider-exposed emails only, not canonical account IDs',
              'identityPersistence': 'None; metadata compared in memory only, then discarded',
              'status': 'PASS' if distinct else 'BLOCKED',
              'scope': 'Identity metadata only; concurrency/logout/isolation/runtime generation not tested'}
    output_path.write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps(output, indent=2))
    return 0 if distinct else 2

if __name__ == '__main__':
    sys.exit(main())
