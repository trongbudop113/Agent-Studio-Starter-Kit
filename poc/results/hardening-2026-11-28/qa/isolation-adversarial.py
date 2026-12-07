"""Independent preflight tests, fresh synthetic filesystem only; no provider run."""
import importlib.util
import json
import os
from pathlib import Path
import sys
import tempfile

sys.dont_write_bytecode = True
source = Path(__file__).resolve().parents[3] / 'credential-isolation.py'
spec = importlib.util.spec_from_file_location('isolation_fixture_probe', source)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
records = []

def check(identifier, expected, operation):
    try:
        actual = operation()
        records.append({'id': identifier, 'expected': expected, 'actual': actual, 'status': 'PASS'})
    except AssertionError as error:
        records.append({'id': identifier, 'expected': expected, 'actual': str(error), 'status': 'FAIL'})

def rejected(path):
    try:
        module.preflight(path)
    except (RuntimeError, ValueError, OSError):
        return True
    return False

with tempfile.TemporaryDirectory(prefix='agent-studio-qa-links-', dir='/private/tmp') as temporary:
    root = Path(temporary)
    workspace = root / 'workspace'
    workspace.mkdir(mode=0o700)
    (workspace / 'marker.txt').write_text('SYNTHETIC_OWN')
    check('QA-ISO-01', 'Regular fresh workspace accepted', lambda: module.preflight(workspace) or 'accepted')
    alias = root / 'workspace-alias'
    alias.symlink_to(workspace, target_is_directory=True)
    def root_symlink():
        assert rejected(alias), 'Workspace root symlink accepted by preflight'
        return 'root symlink rejected'
    check('QA-ISO-02', 'Workspace root itself cannot be imported as a symlink', root_symlink)
    outside = root / 'foreign-marker.txt'
    outside.write_text('SYNTHETIC_FOREIGN')
    link = workspace / 'hardlink'
    os.link(outside, link)
    def hardlink():
        assert rejected(workspace), 'Imported hardlink accepted'
        return 'hardlink rejected'
    check('QA-ISO-03', 'Imported foreign hardlink rejected', hardlink)
    link.unlink()
    link.symlink_to(outside)
    def symlink():
        assert rejected(workspace), 'Imported child symlink accepted'
        return 'child symlink rejected'
    check('QA-ISO-04', 'Imported foreign symlink rejected', symlink)
    link.unlink()
    os.mkfifo(link)
    def special():
        assert rejected(workspace), 'Imported FIFO accepted'
        return 'FIFO rejected without reading it'
    check('QA-ISO-05', 'Imported special file rejected', special)

summary = {status: sum(row['status'] == status for row in records) for status in ('PASS', 'FAIL')}
output = {'command': 'python3 poc/results/hardening-2026-11-28/qa/isolation-adversarial.py <evidence>',
          'scope': 'preflight-only; fresh synthetic filesystem, no auth or model/runtime access',
          'records': records, 'summary': summary}
destination = Path(sys.argv[1])
destination.write_text(json.dumps(output, indent=2) + '\n')
print(json.dumps(output, indent=2))
