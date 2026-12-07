"""Offline official App Server error controls in a fresh unauthenticated profile."""
import importlib.util
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile

def main():
    spec = importlib.util.spec_from_file_location('runtime_probe', Path(__file__).with_name('official-runtime-probe.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    destination = Path(sys.argv[1])
    destination.resolve().relative_to(Path(__file__).resolve().parent / 'results')
    if destination.is_symlink():
        raise RuntimeError('INVALID_EVIDENCE_PATH')
    binary = shutil.which('codex')
    if not binary:
        raise RuntimeError('CLI_UNAVAILABLE')
    with tempfile.TemporaryDirectory(prefix='agent-studio-rpc-errors-', dir='/private/tmp') as directory:
        root = Path(directory)
        profile, repo = root / 'empty-profile', root / 'disposable-repo'
        profile.mkdir(mode=0o700);repo.mkdir(mode=0o700)
        (profile / 'config.toml').write_text('cli_auth_credentials_store = "ephemeral"\n')
        client = module.Client(binary, str(profile), str(repo), [])
        records = []
        try:
            for test_id, method, params in [
                ('RPC01', 'poc/not-a-method', {}),
                ('RPC02', 'turn/interrupt', {'threadId': 45, 'turnId': None}),
                ('RPC03', 'thread/resume', {'threadId': '00000000-0000-0000-0000-000000000000'})]:
                client.last_rpc_error = None
                try:
                    client.request(method, params)
                    observed = None
                except RuntimeError:
                    observed = client.last_rpc_error
                passed = (observed is not None and observed['method'] == method
                          and isinstance(observed['numericCode'], int) and observed['numericCode'] != 0)
                records.append({'id': test_id, 'method': method, 'expected': 'Official RPC rejects invalid request with numeric error code',
                                'actual': observed, 'status': 'PASS' if passed else 'FAIL'})
        finally:
            cleaned = client.close()
        output = {'command': 'python3 poc/codex-protocol-errors.py <evidence>', 'records': records,
                  'summary': {'PASS': sum(r['status'] == 'PASS' for r in records),
                              'FAIL': sum(r['status'] == 'FAIL' for r in records)},
                  'cleanupCompleted': cleaned,
                  'scope': 'Fresh ephemeral unauthenticated profile, local protocol errors only. No model calls, real accounts or auth-store reads; no raw RPC error messages persisted.'}
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(json.dumps(output, indent=2) + '\n')
        print(json.dumps(output, indent=2))
        return 0 if output['summary']['FAIL'] == 0 and cleaned else 1

if __name__ == '__main__':
    sys.exit(main())
