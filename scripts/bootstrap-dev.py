"""Workspace-only pinned dev install when this host has Node but no npm.

No global install, user npm configuration, account credentials or install scripts.
Requires network access to the public npm registry; use ordinary npm ci otherwise.
"""
import base64
import hashlib
import io
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request

NPM_VERSION = '11.6.2'
NPM_INTEGRITY = 'sha512-7iKzNfy8lWYs3zq4oFPa8EXZz5xt9gQNKJZau3B1ErLBb6bF7sBJ00x09485DOvRT2l5Gerbl3VlZNT57MxJVA=='

def main():
    repository = Path(__file__).resolve().parent.parent
    node = shutil.which('node')
    if not node:
        raise RuntimeError('Node 24.10+ is required')
    version = subprocess.check_output([node, '-p', 'process.versions.node'], text=True).strip()
    major, minor = (int(part) for part in version.split('.')[:2])
    if major != 24 or minor < 10:
        raise RuntimeError('This milestone is tested with Node 24; use the pinned engine range')
    with tempfile.TemporaryDirectory(prefix='agent-studio-dev-tools-', dir='/private/tmp') as temporary:
        root = Path(temporary)
        with urllib.request.urlopen('https://registry.npmjs.org/npm/-/npm-' + NPM_VERSION + '.tgz', timeout=30) as response:
            blob = response.read(16 * 1024 * 1024 + 1)
        if len(blob) > 16 * 1024 * 1024:
            raise RuntimeError('Unexpected npm archive size')
        integrity = 'sha512-' + base64.b64encode(hashlib.sha512(blob).digest()).decode()
        if integrity != NPM_INTEGRITY:
            raise RuntimeError('npm archive integrity mismatch')
        with tarfile.open(fileobj=io.BytesIO(blob), mode='r:gz') as archive:
            members = archive.getmembers()
            if sum(member.size for member in members) > 64 * 1024 * 1024:
                raise RuntimeError('Unexpected extracted archive size')
            for member in members:
                (root / member.name).resolve().relative_to(root)
                if member.issym() or member.islnk() or not (member.isfile() or member.isdir()):
                    raise RuntimeError('Unsupported archive entry')
            archive.extractall(root)
        user_config, global_config = root / 'empty-user.npmrc', root / 'empty-global.npmrc'
        user_config.write_text(''); global_config.write_text('')
        environment = {'PATH': str(Path(node).parent) + ':/usr/bin:/bin', 'HOME': str(root),
            'NPM_CONFIG_USERCONFIG': str(user_config), 'NPM_CONFIG_GLOBALCONFIG': str(global_config),
            'NPM_CONFIG_UPDATE_NOTIFIER': 'false'}
        command = [node, str(root / 'package/bin/npm-cli.js'), 'ci', '--ignore-scripts', '--no-audit', '--no-fund',
                   '--registry=https://registry.npmjs.org', '--cache', str(root / 'cache')]
        return subprocess.run(command, cwd=repository, env=environment, stdin=subprocess.DEVNULL, timeout=180).returncode

if __name__ == '__main__':
    sys.exit(main())
