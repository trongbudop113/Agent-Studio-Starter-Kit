# Phase 0 — technical proof of concept
Only disposable test repo and authorized accounts. Record OS, CLI versions, date, official documentation URLs and applicable provider terms. Do not assume subscription automation is permitted.
1. Verify Codex official login and configuration options. Test distinct CODEX_HOME profiles if supported; verify identity without reading tokens. Test concurrent independent runs and logout isolation. Separate paths alone are not security isolation.
2. Verify CLI/App Server streaming, cancellation, errors, session resume and capability detection. Simulate rate limits using fake adapter; pause, no rotation.
3. Evaluate Claude Code official integration policy and auth. If subscription orchestration is not permitted or unclear, mark BLOCKED; do not collect OAuth tokens. API alternative requires owner approval.
4. Build minimal disposable adapter harness with fake provider; demonstrate adding role dynamically and stable agent ID. No full UI.
5. Save portable checkpoint with requirements, decisions, git diff and next step; terminate worker; restore with fresh authorized session or fake provider; compare readback, test duplicate prevention and mismatch handling.
6. Test actual credential isolation and sandbox. Do not claim isolation from chmod alone. No real secrets in fixtures.
Report table: test ID, environment, command (redacted), expected, actual, evidence path, PASS/FAIL/BLOCKED. Include risks, architecture options, provider policy references and recommendation. Stop and await owner approval before Phase 1.
