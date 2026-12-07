"""Bounded, synthetic official App Server lifecycle tests. No raw RPC persistence."""
import concurrent.futures
import fcntl
import json
import os
from pathlib import Path
import selectors
import shutil
import signal
import subprocess
import sys
import threading
import time

class Client:
    def __init__(self, binary, profile, repository, forbidden):
        policy = '(version 1) (allow default) ' + ' '.join(
            '(deny file-read* (subpath ' + json.dumps(path) + '))' for path in forbidden)
        self.child = subprocess.Popen(['/usr/bin/sandbox-exec', '-p', policy, binary,
            '-c', 'cli_auth_credentials_store="file"', 'app-server', '--stdio'],
            cwd=repository, env={'PATH': os.environ['PATH'], 'HOME': profile, 'CODEX_HOME': profile},
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            start_new_session=True)
        self.selector = selectors.DefaultSelector()
        self.selector.register(self.child.stdout, selectors.EVENT_READ)
        self.buffer = b''
        self.events = []
        self.sequence = 0
        self.closed = False
        self.cleanup_result = False
        self.last_rpc_error = None
        try:
            self.request('initialize', {'clientInfo': {'name': 'agent_studio_phase0_poc', 'version': '0.0.0'}})
            self.send({'method': 'initialized', 'params': {}})
        except BaseException:
            self.close()
            raise
    def send(self, message):
        self.child.stdin.write((json.dumps(message) + '\n').encode())
        self.child.stdin.flush()
    def message(self, deadline):
        while time.monotonic() < deadline:
            if b'\n' in self.buffer:
                line, self.buffer = self.buffer.split(b'\n', 1)
                return json.loads(line)
            if len(self.buffer) > 2_000_000:
                raise RuntimeError('RPC_RESPONSE_TOO_LARGE')
            if self.selector.select(timeout=min(1, max(0, deadline - time.monotonic()))):
                chunk = os.read(self.child.stdout.fileno(), 65536)
                if not chunk:
                    raise RuntimeError('RPC_SERVER_CLOSED')
                self.buffer += chunk
        raise RuntimeError('RPC_TIMEOUT')
    def request(self, method, params):
        self.sequence += 1
        request_id = self.sequence
        self.send({'id': request_id, 'method': method, 'params': params})
        deadline = time.monotonic() + 25
        while True:
            message = self.message(deadline)
            if message.get('id') == request_id:
                if 'error' in message:
                    error = message['error']
                    code = error.get('code') if isinstance(error, dict) else None
                    self.last_rpc_error = {'method': method, 'numericCode': code if isinstance(code, int) else None}
                    raise RuntimeError('RPC_ERROR_' + method.replace('/', '_'))
                return message.get('result', {})
            self.events.append(message)
    def finish(self, thread_id, turn_id):
        deadline = time.monotonic() + 60
        output, deltas = '', 0
        tool_seen = False
        while True:
            message = self.events.pop(0) if self.events else self.message(deadline)
            method, params = message.get('method'), message.get('params', {})
            if params.get('threadId', thread_id) != thread_id or params.get('turnId', turn_id) != turn_id:
                continue
            if method == 'item/agentMessage/delta':
                deltas += 1
                output += params.get('delta', '')
                if len(output) > 16000:
                    raise RuntimeError('UNEXPECTED_OUTPUT_SIZE')
            if method == 'item/started' and params.get('item', {}).get('type') not in ('userMessage', 'agentMessage', 'reasoning', 'plan'):
                tool_seen = True
            if method == 'turn/completed' and params.get('turn', {}).get('id') == turn_id:
                return {'status': params['turn'].get('status'), 'deltaCount': deltas,
                        'toolObserved': tool_seen}, output.strip()
    def turn(self, thread_id, text, interrupt=False):
        response = self.request('turn/start', {'threadId': thread_id,
            'input': [{'type': 'text', 'text': text}]})
        turn_id = response['turn']['id']
        if interrupt:
            # Match the active turn notification before interrupting, not only RPC acceptance.
            pending, self.events = self.events, []
            parked = []
            deadline = time.monotonic() + 25
            while True:
                notification = pending.pop(0) if pending else self.message(deadline)
                params = notification.get('params', {})
                if notification.get('method') == 'turn/started' and params.get('turn', {}).get('id') == turn_id:
                    break
                if notification.get('method') == 'turn/completed' and params.get('turn', {}).get('id') == turn_id:
                    raise RuntimeError('TURN_ENDED_BEFORE_INTERRUPT')
                parked.append(notification)
            self.events = parked + pending
            self.request('turn/interrupt', {'threadId': thread_id, 'turnId': turn_id})
        return self.finish(thread_id, turn_id)
    def close(self):
        if self.closed:
            return self.cleanup_result
        self.closed = True
        try:
            self.selector.close()
            self.child.stdin.close()
            try:
                self.child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(self.child.pid, signal.SIGTERM)
                try:
                    self.child.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    os.killpg(self.child.pid, signal.SIGKILL)
                    self.child.wait(timeout=5)
            self.cleanup_result = True
            return True
        except (OSError, ValueError, subprocess.TimeoutExpired):
            return False

def main():
    handle = os.fdopen(os.open(sys.argv[1], os.O_RDONLY | os.O_NOFOLLOW))
    fcntl.flock(handle, fcntl.LOCK_SH | fcntl.LOCK_NB)
    info = os.fstat(handle.fileno())
    if info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise RuntimeError('INVALID_CONTROL_PERMISSIONS')
    control = json.load(handle)  # Profile references only, never credential files.
    base = Path(control['runtimeRoot'])
    if (base.is_symlink() or base.resolve().parent != Path('/private/tmp') or
            not base.name.startswith('agent-studio-real-poc-') or base.stat().st_uid != os.getuid() or base.stat().st_mode & 0o077):
        raise RuntimeError('INVALID_RUNTIME_ROOT')
    repository = Path(control['repository'])
    if repository.is_symlink() or repository.resolve() != base.resolve() / 'disposable-repo':
        raise RuntimeError('INVALID_REPOSITORY')
    destination = Path(sys.argv[2])
    if destination.is_symlink():
        raise RuntimeError('INVALID_EVIDENCE_DESTINATION')
    destination.resolve().relative_to(Path(__file__).resolve().parent / 'results')
    all_labels = ['test-a', 'test-b', 'test-c']
    mode = sys.argv[3] if len(sys.argv) > 3 else 'all'
    if mode not in ('all', 'test-a-only', 'peers-only'):
        raise RuntimeError('INVALID_TEST_MODE')
    labels = ['test-a'] if mode == 'test-a-only' else ['test-b', 'test-c'] if mode == 'peers-only' else all_labels
    for label in labels:
        p = Path(control['profiles'][label])
        if p.is_symlink() or p.resolve() != base.resolve() / label or p.stat().st_uid != os.getuid() or p.stat().st_mode & 0o077:
            raise RuntimeError('INVALID_PROFILE')
    binary = shutil.which('codex')
    if not binary:
        raise RuntimeError('CLI_UNAVAILABLE')
    barrier = threading.Barrier(len(labels), timeout=40)
    def worker(label):
        result = {'profile': label}
        forbidden = [control['profiles'][other] for other in all_labels if other != label]
        # Production auth locations are denied by path; never inspect their contents.
        forbidden += ['/Users/trongluu/.codex', '/Users/trongluu/.claude', '/Users/trongluu/.aws']
        client = None
        try:
            client = Client(binary, control['profiles'][label], str(repository), forbidden)
            thread = client.request('thread/start', {'cwd': str(repository), 'sandbox': 'read-only', 'approvalPolicy': 'never'})['thread']['id']
            barrier.wait()
            result['firstTurnStartedMonotonic'] = time.monotonic()
            stats, answer = client.turn(thread, 'Synthetic test. Remember marker POC_' + label[-1].upper() + '. Reply exactly POC_OK. Do not use tools, commands, files, network tools, or make changes.')
            result['firstTurnEndedMonotonic'] = time.monotonic()
            result['stream'] = {**stats, 'fixedReplyMatched': answer == 'POC_OK'}
            if stats['status'] != 'completed' or stats['toolObserved'] or answer != 'POC_OK':
                raise RuntimeError('FIRST_TURN_NOT_VERIFIED')
            if label == 'test-a':
                if not client.close():
                    raise RuntimeError('CLEANUP_FAILED')
                client = Client(binary, control['profiles'][label], str(repository), forbidden)
                client.request('thread/resume', {'threadId': thread, 'cwd': str(repository), 'sandbox': 'read-only', 'approvalPolicy': 'never'})
                stats, answer = client.turn(thread, 'Reply with only the remembered POC_ marker from the previous turn. Do not use any tools.')
                result['nativeResumeFreshProcess'] = {**stats, 'rememberedMarkerMatched': answer == 'POC_A'}
                if stats['status'] != 'completed' or stats['toolObserved'] or answer != 'POC_A':
                    raise RuntimeError('RESUME_NOT_VERIFIED')
                stats, unused = client.turn(thread, 'Synthetic cancellation test. Without using any tools, write a long list of ordinary color names.', interrupt=True)
                result['cancel'] = stats
                if stats['status'] != 'interrupted' or stats['toolObserved']:
                    raise RuntimeError('CANCEL_NOT_VERIFIED')
            result['status'] = 'PASS'
        except (RuntimeError, KeyError, ValueError, OSError, threading.BrokenBarrierError) as error:
            # Only controlled error categories; never exception text/provider diagnostics.
            result['status'] = 'BLOCKED'
            result['failureCategory'] = type(error).__name__
            if client:
                result['lastRpcError'] = client.last_rpc_error
            # RuntimeError messages here are our own fixed categories, never raw RPC text.
            if isinstance(error, RuntimeError) and str(error) in ('RPC_ERROR_turn_interrupt', 'RPC_TIMEOUT', 'TURN_ENDED_BEFORE_INTERRUPT', 'CANCEL_NOT_VERIFIED', 'FIRST_TURN_NOT_VERIFIED', 'RESUME_NOT_VERIFIED'):
                result['controlledFailure'] = str(error)
            barrier.abort()
        finally:
            if client:
                result['cleanupCompleted'] = client.close()
                if not result['cleanupCompleted']:
                    result['status'] = 'BLOCKED'
        return result
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(worker, labels))
    intervals = [r for r in results if 'firstTurnEndedMonotonic' in r]
    overlap = len(intervals) == len(labels) and max(r['firstTurnStartedMonotonic'] for r in intervals) < min(r['firstTurnEndedMonotonic'] for r in intervals)
    output = {'command': 'Official App Server lifecycle with dedicated test profiles',
              'results': results, 'testedProfiles': labels, 'clientRequestIntervalsOverlap': overlap,
              'allThreeFirstTurnsOverlap': len(labels) == 3 and overlap,
              'status': 'PASS' if all(r['status'] == 'PASS' for r in results) and (len(labels) == 1 or overlap) else 'BLOCKED',
              'scope': 'Trusted synthetic prompts, read-only thread sandbox, OS denial of other profiles; no credential content reads, no quota rotation, no logout yet. Not full credential/Keychain/network isolation.'}
    destination.write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps(output, indent=2))
    return 0 if output['status'] == 'PASS' else 2

if __name__ == '__main__':
    sys.exit(main())
