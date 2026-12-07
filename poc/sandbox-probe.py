"""Probe OS denial using only fresh synthetic markers; no real profile/auth access."""
import json
import pathlib
import subprocess
import sys
import tempfile

with tempfile.TemporaryDirectory(prefix='agent-studio-isolation-') as directory:
    root = pathlib.Path(directory).resolve()
    own = root / 'own'
    other = root / 'other'
    own.write_text('SYNTHETIC_OWN')
    other.write_text('SYNTHETIC_OTHER')
    link = root / 'other-link'
    link.symlink_to(other)
    policy = '(version 1) (allow default) (deny file-read* (literal ' + json.dumps(str(other)) + '))'
    def probe(args):
        result = subprocess.run(args, capture_output=True, text=True, timeout=5)
        return {'status': result.returncode, 'stdout': result.stdout, 'stderr': result.stderr}
    control = probe(['/bin/cat', str(other)])
    allowed = probe(['/usr/bin/sandbox-exec', '-p', policy, '/bin/cat', str(own)])
    denied = probe(['/usr/bin/sandbox-exec', '-p', policy, '/bin/cat', str(other)])
    symlink = probe(['/usr/bin/sandbox-exec', '-p', policy, '/bin/cat', str(link)])
    status = ('BLOCKED' if allowed['status'] != 0 else
              'PASS' if allowed['stdout'] == 'SYNTHETIC_OWN' and control['stdout'] == 'SYNTHETIC_OTHER'
              and denied['status'] != 0 and not denied['stdout']
              and symlink['status'] != 0 and not symlink['stdout'] else 'FAIL')
    output = {'scope': 'OS marker-read mechanism only; not provider credential isolation or network/Keychain isolation',
              'status': status, 'policy': policy, 'unsandboxedControl': control,
              'allowed': allowed, 'denied': denied, 'symlinkDenied': symlink}
    pathlib.Path(sys.argv[1]).write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps(output, indent=2))
    sys.exit(0 if status == 'PASS' else 2 if status == 'BLOCKED' else 1)
