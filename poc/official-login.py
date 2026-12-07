"""Run official Codex browser login without recording provider output or credentials.

Only profile references and an allowlisted outcome are persisted. The Codex binary
owns credential storage. Never enumerate/read/copy that storage from this helper.
"""
import json
import fcntl
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import tempfile
from urllib.parse import urlparse

def main():
    control_path = Path(sys.argv[1])
    label = sys.argv[2]
    if label not in ('test-a', 'test-b', 'test-c'):
        raise ValueError('Unsupported test profile')
    binary = shutil.which('codex')
    if not binary:
        raise RuntimeError('Official Codex CLI not installed')
    descriptor = os.open(str(control_path), os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
    control_handle = os.fdopen(descriptor, 'r+')
    fcntl.flock(control_handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
    info = os.fstat(descriptor)
    if info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise RuntimeError('Control file must be private and owned by the current user')
    # Hold this lock for the full login; official login calls are serialized.
    raw = control_handle.read()
    if raw:
        control = json.loads(raw)
    else:
        base = Path(tempfile.mkdtemp(prefix='agent-studio-real-poc-', dir='/private/tmp'))
        base.chmod(0o700)
        repo = base / 'disposable-repo'
        repo.mkdir()
        subprocess.run(['/usr/bin/git', 'init', '-q', '-b', 'poc-real', str(repo)], check=True)
        (repo / 'README.md').write_text('Disposable synthetic Codex integration fixture.\n')
        control = {'runtimeRoot': str(base), 'repository': str(repo), 'profiles': {}}
    base = Path(control['runtimeRoot'])
    if (base.is_symlink() or base.resolve().parent != Path('/private/tmp')
            or not base.name.startswith('agent-studio-real-poc-')
            or base.stat().st_uid != os.getuid() or base.stat().st_mode & 0o077):
        raise RuntimeError('Invalid private test runtime root')
    repo = Path(control['repository'])
    if repo.is_symlink() or repo.resolve() != base.resolve() / 'disposable-repo':
        raise RuntimeError('Invalid disposable repository reference')
    profile = base / label
    if profile.is_symlink():
        raise RuntimeError('Test profile symlink denied')
    profile.mkdir(mode=0o700, exist_ok=True)
    if profile.stat().st_uid != os.getuid() or profile.stat().st_mode & 0o077:
        raise RuntimeError('Test profile must be private and owned by the current user')
    # Fresh provider-managed auth store; never touch the user's existing profile.
    config = profile / 'config.toml'
    if config.is_symlink():
        raise RuntimeError('Profile config symlink denied')
    if not config.exists():
        config.write_text('cli_auth_credentials_store = "file"\n')
        config.chmod(0o600)
    control['profiles'][label] = str(profile)
    control_handle.seek(0)
    control_handle.write(json.dumps(control, indent=2) + '\n')
    control_handle.truncate()
    control_handle.flush()
    os.fsync(descriptor)
    env = {'PATH': os.environ['PATH'], 'HOME': str(profile), 'CODEX_HOME': str(profile)}
    command = [binary, '-c', 'cli_auth_credentials_store="file"', 'login']
    print('LOGIN_START ' + label, flush=True)
    process = subprocess.Popen(command, cwd=control['repository'], env=env,
                               stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                               stderr=subprocess.STDOUT, text=True, start_new_session=True)
    browser_opened = False
    try:
        for line in process.stdout:
            # Do not echo or persist raw CLI output, OAuth URLs, account IDs or tokens.
            for word in line.split():
                if word.startswith('https://auth.openai.com/'):
                    parsed = urlparse(word)
                    if (not browser_opened and parsed.hostname == 'auth.openai.com'
                            and parsed.path == '/oauth/authorize'):
                        result = subprocess.run(['/usr/bin/open', word], stdout=subprocess.DEVNULL,
                                                stderr=subprocess.DEVNULL)
                        browser_opened = result.returncode == 0
                        print('OFFICIAL_BROWSER_OPENED' if browser_opened else 'BROWSER_OPEN_FAILED', flush=True)
            if 'Starting local login server' in line:
                print('OFFICIAL_CALLBACK_STARTING', flush=True)
        code = process.wait()
    except BaseException:
        if process.poll() is None:
            os.killpg(process.pid, signal.SIGTERM)
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGKILL)
                process.wait(timeout=5)
        raise
    print('LOGIN_SUCCESS' if code == 0 else 'LOGIN_FAILED exit=' + str(code), flush=True)
    return code

if __name__ == '__main__':
    sys.exit(main())
