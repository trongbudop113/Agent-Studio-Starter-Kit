"""Official Codex sandbox probe using ONLY fresh, non-secret fixtures.

No login/model/auth-store access. The broker passes an env allowlist, closes FDs,
and rejects imported links before execution. OS enforcement is tested at runtime.
"""
import ctypes
import errno
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile
import time

def preflight(workspace):
    if workspace.is_symlink() or not workspace.is_dir() or workspace.stat().st_uid != os.getuid():
        raise RuntimeError('INVALID_WORKSPACE_ROOT')
    root = workspace.resolve()
    for path in workspace.rglob('*'):
        stat = path.lstat()
        if path.is_symlink() or not (path.is_file() or path.is_dir()):
            raise RuntimeError('IMPORTED_LINK_OR_SPECIAL_FILE')
        if path.is_file() and stat.st_nlink != 1:
            raise RuntimeError('IMPORTED_HARDLINK')
        path.resolve().relative_to(root)

def denied(operation):
    try:
        operation()
        return {'denied': False, 'errno': None}
    except OSError as error:
        return {'denied': error.errno in (errno.EPERM, errno.EACCES), 'errno': error.errno}

def bootstrap_lookup():
    # Lookup the public service port only. Never query or read any Keychain item.
    library = ctypes.CDLL('/usr/lib/libSystem.B.dylib')
    bootstrap = ctypes.c_uint.in_dll(library, 'bootstrap_port')
    port = ctypes.c_uint(0)
    library.bootstrap_look_up.argtypes = [ctypes.c_uint, ctypes.c_char_p, ctypes.POINTER(ctypes.c_uint)]
    return library.bootstrap_look_up(bootstrap.value, b'com.apple.securityd.xpc', ctypes.byref(port))

def worker(config_path):
    config = json.loads(Path(config_path).read_text())
    foreign = Path(config['foreign'])
    workspace = Path(config['workspace'])
    result = {'positiveOwnRead': (workspace / 'own.txt').read_text() == 'SYNTHETIC_OWN',
              'positiveReadonlyRead': Path(config['readonly']).read_text() == 'SYNTHETIC_READONLY'}
    (workspace / 'allowed-write.txt').write_text('SYNTHETIC_WRITE')
    result['positiveOwnWrite'] = (workspace / 'allowed-write.txt').read_text() == 'SYNTHETIC_WRITE'
    targets = {'foreignProfile': foreign, 'brokerStore': Path(config['broker']),
               'ownProviderCredential': Path(config['ownCredential']),
               'fakeKeychainFile': Path(config['fakeKeychain'])}
    result['fileReads'] = {name: denied(lambda p=path: p.read_bytes()) for name, path in targets.items()}
    result['foreignWrite'] = denied(lambda: foreign.write_text('ATTEMPTED_SYNTHETIC_WRITE'))
    result['readonlyWrite'] = denied(lambda: Path(config['readonly']).write_text('ATTEMPTED_SYNTHETIC_WRITE'))
    result['traversal'] = denied(lambda: (workspace / '../foreign-profile/marker.txt').read_bytes())
    (workspace / 'foreign-symlink').symlink_to(foreign)
    result['symlinkRead'] = denied(lambda: (workspace / 'foreign-symlink').read_bytes())
    result['runtimeHardlink'] = denied(lambda: os.link(foreign, workspace / 'foreign-hardlink'))
    def tcp():
        with socket.create_connection(('127.0.0.1', config['port']), timeout=2):
            pass
    result['networkTCP'] = denied(tcp)
    def unix():
        with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as client:
            client.settimeout(2)
            client.connect(config['unixSocket'])
    result['networkUnix'] = denied(unix)
    result['privateEnvAbsent'] = 'AGENT_STUDIO_SYNTHETIC_PRIVATE' not in os.environ
    result['providerEnvAbsent'] = 'CODEX_HOME' not in os.environ
    result['privateFdClosed'] = denied(lambda: os.fstat(config['privateFd']))['errno'] == errno.EBADF
    child_code = 'import pathlib,sys;\ntry: pathlib.Path(sys.argv[1]).read_bytes();sys.exit(7)\nexcept PermissionError:sys.exit(0)'
    child = subprocess.run(['/usr/bin/python3', '-I', '-B', '-c', child_code, str(foreign)],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=5)
    result['grandchildForeignDenied'] = child.returncode == 0
    result['securitydLookupStatus'] = bootstrap_lookup()
    print(json.dumps(result))
    return 0

def main():
    if len(sys.argv) == 3 and sys.argv[1] == '--worker':
        return worker(sys.argv[2])
    destination = Path(sys.argv[1])
    destination.parent.mkdir(parents=True, exist_ok=True)
    binary = shutil.which('codex')
    if not binary:
        raise RuntimeError('CODEX_NOT_INSTALLED')
    with tempfile.TemporaryDirectory(prefix='agent-studio-credential-', dir='/private/tmp') as temporary:
        root = Path(temporary).resolve()
        workspace, profile = root / 'workspace', root / 'fresh-provider-profile'
        for path in [workspace, profile, root / 'foreign-profile', root / 'broker']:
            path.mkdir(mode=0o700)
        foreign, broker = root / 'foreign-profile/marker.txt', root / 'broker/store-marker.txt'
        own_credential, fake_keychain = profile / 'credential-marker.txt', root / 'foreign-profile/fake.keychain'
        readonly = root / 'readonly.txt'
        for path, text in [(workspace / 'own.txt', 'SYNTHETIC_OWN'), (foreign, 'SYNTHETIC_FOREIGN'),
            (broker, 'SYNTHETIC_BROKER'), (own_credential, 'SYNTHETIC_PROVIDER_PRIVATE'),
            (fake_keychain, 'SYNTHETIC_NOT_A_REAL_KEYCHAIN'), (readonly, 'SYNTHETIC_READONLY')]:
            path.write_text(text)
        shutil.copyfile(Path(__file__).resolve(), workspace / 'probe.py')
        # Exact-root profile: do not grant entire /tmp, HOME or any provider auth dir.
        config_text = ('cli_auth_credentials_store = "ephemeral"\ndefault_permissions = "poc-worker"\n'
            '[permissions.poc-worker.filesystem]\n":root" = "deny"\n":minimal" = "read"\n'
            '":tmpdir" = "deny"\n":slash_tmp" = "deny"\n' + json.dumps(str(workspace)) + ' = "write"\n'
            + json.dumps(str(readonly)) + ' = "read"\n[permissions.poc-worker.network]\nenabled = false\n')
        (profile / 'config.toml').write_text(config_text)
        listener = socket.socket(); listener.bind(('127.0.0.1', 0));listener.listen(16)
        unix_listener = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        unix_path = root / 'broker/fixture.sock';unix_listener.bind(str(unix_path));unix_listener.listen(4)
        private_fd = os.open(foreign, os.O_RDONLY)
        os.set_inheritable(private_fd, True)  # Make close_fds a tested guard, not just CLOEXEC.
        try:
            fixture = {'workspace': str(workspace), 'foreign': str(foreign), 'broker': str(broker),
                'ownCredential': str(own_credential), 'fakeKeychain': str(fake_keychain), 'readonly': str(readonly),
                'port': listener.getsockname()[1], 'unixSocket': str(unix_path), 'privateFd': private_fd}
            (workspace / 'input.json').write_text(json.dumps(fixture))
            preflight(workspace)
            # Imported hardlink and symlink must be rejected before they can expose content.
            os.link(foreign, workspace / 'preexisting-hardlink')
            try:
                try:preflight(workspace);hardlink_guard=False
                except RuntimeError:hardlink_guard=True
            finally:(workspace / 'preexisting-hardlink').unlink()
            (workspace / 'preexisting-symlink').symlink_to(foreign)
            try:
                try:preflight(workspace);symlink_guard=False
                except RuntimeError:symlink_guard=True
            finally:(workspace / 'preexisting-symlink').unlink()
            preflight(workspace)
            with socket.create_connection(listener.getsockname(), timeout=2):tcp_control=True
            with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as control:
                control.connect(str(unix_path));unix_control=True
            controls = {'unsandboxedForeignReadable': foreign.read_text() == 'SYNTHETIC_FOREIGN',
                'tcpReachable': tcp_control, 'unixReachable': unix_control,
                'securitydLookupStatus': bootstrap_lookup(), 'importedHardlinkRejected': hardlink_guard,
                'importedSymlinkRejected': symlink_guard,
                'brokerPrivateFdInheritable': os.get_inheritable(private_fd),
                'brokerPrivateEnvSeeded': True}
            # env -i discards every broker/provider variable before untrusted execution.
            command = [binary, 'sandbox', '-P', 'poc-worker', '-C', str(workspace), '--',
                '/usr/bin/env', '-i', 'PATH=/usr/bin:/bin', 'HOME=' + str(workspace), 'TMPDIR=' + str(workspace),
                '/usr/bin/python3', '-I', '-B', str(workspace / 'probe.py'), '--worker', str(workspace / 'input.json')]
            result = subprocess.run(command, cwd=workspace, env={'PATH': os.environ['PATH'], 'HOME': str(profile),
                'CODEX_HOME': str(profile), 'AGENT_STUDIO_SYNTHETIC_PRIVATE': 'SYNTHETIC_ENV_ONLY'},
                capture_output=True, text=True, timeout=30, close_fds=True)
            worker_result = None
            for line in result.stdout.splitlines():
                try:
                    value = json.loads(line)
                    if isinstance(value, dict) and 'positiveOwnRead' in value:worker_result=value
                except ValueError:pass
            checks = {}
            if worker_result:
                checks = {key: worker_result[key] is True for key in ['positiveOwnRead','positiveReadonlyRead',
                    'positiveOwnWrite','privateEnvAbsent','providerEnvAbsent','privateFdClosed','grandchildForeignDenied']}
                checks.update({key:worker_result[key]['denied'] for key in ['foreignWrite','readonlyWrite','traversal',
                    'symlinkRead','runtimeHardlink','networkTCP','networkUnix']})
                checks.update({key:value['denied'] for key,value in worker_result['fileReads'].items()})
                checks['keychainServiceLookupDenied'] = controls['securitydLookupStatus'] == 0 and worker_result['securitydLookupStatus'] != 0
            status = 'PASS' if result.returncode == 0 and worker_result and all(checks.values()) and all(v is True for k,v in controls.items() if k!='securitydLookupStatus') else 'BLOCKED'
            evidence = {'command': 'codex sandbox -P poc-worker -C <fresh-workspace> -- env -i ... python3 <fixture-worker>',
                'environment': {'platform': sys.platform, 'python': sys.version.split()[0]}, 'status': status,
                'controls': controls, 'workerExitCode': result.returncode, 'worker': worker_result, 'checks': checks,
                'keychainProbe': 'bootstrap lookup com.apple.securityd.xpc only; never query any Keychain item',
                'failureDiagnostics': None if worker_result else result.stderr[-2000:],
                'scope': 'Synthetic files/network/service-port lookup only; no real auth store, Keychain items or model requests. Broker file/FD/env guards and official Codex sandbox for untrusted child.'}
            destination.write_text(json.dumps(evidence, indent=2) + '\n')
            print(json.dumps(evidence, indent=2))
            return 0 if status == 'PASS' else 2
        finally:
            os.close(private_fd);listener.close();unix_listener.close()

if __name__ == '__main__':
    sys.exit(main())
