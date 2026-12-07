"""Official logout isolation probe. Metadata stays in memory; no auth store reads."""
import fcntl
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

def main():
    fd = os.open(sys.argv[1], os.O_RDONLY | os.O_NOFOLLOW)
    handle = os.fdopen(fd)
    fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
    info = os.fstat(fd)
    if info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise RuntimeError('INVALID_CONTROL_PERMISSIONS')
    control = json.load(handle)
    base = Path(control['runtimeRoot'])
    if (base.is_symlink() or base.resolve().parent != Path('/private/tmp') or
            not base.name.startswith('agent-studio-real-poc-') or base.stat().st_uid != os.getuid() or base.stat().st_mode & 0o077):
        raise RuntimeError('INVALID_RUNTIME_ROOT')
    repository = Path(control['repository'])
    if repository.is_symlink() or repository.resolve() != base.resolve() / 'disposable-repo':
        raise RuntimeError('INVALID_REPOSITORY')
    for label in ('test-a', 'test-b', 'test-c'):
        path = Path(control['profiles'][label])
        if path.is_symlink() or path.resolve() != base.resolve() / label or path.stat().st_uid != os.getuid() or path.stat().st_mode & 0o077:
            raise RuntimeError('INVALID_PROFILE')
    destination = Path(sys.argv[2])
    if destination.is_symlink():
        raise RuntimeError('INVALID_EVIDENCE_DESTINATION')
    destination.resolve().relative_to(Path(__file__).resolve().parent / 'results')
    spec = importlib.util.spec_from_file_location('account_probe', Path(__file__).with_name('official-account-probe.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    binary = shutil.which('codex')
    if not binary:
        raise RuntimeError('CLI_UNAVAILABLE')
    def metadata(label):
        return module.account_metadata(binary, control['profiles'][label], str(repository))
    before = {label: metadata(label) for label in ('test-a', 'test-b', 'test-c')}
    if any(value[1] != 'IDENTITY_METADATA_AVAILABLE' for value in before.values()):
        raise RuntimeError('PRECONDITION_AUTH_METADATA_MISSING')
    profile = control['profiles']['test-a']
    result = subprocess.run([binary, '-c', 'cli_auth_credentials_store="file"', 'logout'],
        cwd=repository, env={'PATH': os.environ['PATH'], 'HOME': profile, 'CODEX_HOME': profile},
        stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20)
    after = {label: metadata(label) for label in ('test-a', 'test-b', 'test-c')}
    peers = {label: after[label] == before[label] and after[label][1] == 'IDENTITY_METADATA_AVAILABLE'
             for label in ('test-b', 'test-c')}
    logged_out = after['test-a'][1] == 'NOT_AUTHENTICATED'
    passed = result.returncode == 0 and logged_out and all(peers.values())
    output = {'command': 'Official Codex logout on test-a only, account/read before and after',
              'logoutExitCode': result.returncode, 'testAReportsSignedOut': logged_out,
              'otherProfileMetadataUnchanged': peers, 'status': 'PASS' if passed else 'BLOCKED',
              'accountIdentifiersPersisted': False,
              'scope': 'Official cached auth metadata/logout scope. Does not prove peers retain remote inference access after logout; no token file reads or real-user profile changes.'}
    destination.write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps(output, indent=2))
    return 0 if passed else 2

if __name__ == '__main__':
    sys.exit(main())
