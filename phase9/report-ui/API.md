# Read reports API — main / preload

`StudioReportsService(journal, projectId, StudioProjectHost).read(request)` checks current filesystem-backed grant
before and after repository/verifier callbacks. Repository authority still required; explicit reports29 only.
Service is main-only; do not accept renderer-owned host/journal/verifier. No managed/default schema change.

Browser preload exposes `readReports` only, fixed `studio:reports-read`, correlation requestId and128KiB data cap.
Main verifies exact window/sender/mainFrame/document URL, JSON request≤2048bytes and exact typed fields.

| kind | Additional exact fields | Result |
|---|---|---|
| agent | agentId, after(0 first) | Project actual-worker history, ≤20 rows/dynamic budget, cursor |
| run | runId, after(0 first) | Run report versions history, same cursor contract |
| summary | runId | Current owner projection, criteria-source/worker links, quality vs owner record |
| detail | runId, agentId(nullable), executionId, version, hash | Exact immutable version + currentEvidence |

All requests have `requestId, kind`; renderer cannot choose project/actor/callback/authority. Detail from Agent panel
must keep Agent filter; Task usesnull because it shows every actual worker in its bound run. Source/Agent/run/hash
checked before response; errors hide internal messages. Read doesn't invoke publication, scripts, worker or approval.
No filesystem/URL opening for evidence; refs/hashes are literal metadata. Raw artifact content stays host-owned.

Historical role narrative, report tests/criteria at publication and current evidence status are separate. Current
artifact drift can turn report `unavailable` and owner quality `BLOCKED` while preserving original report.
Owner decision is journal metadata, not signed identity/Git qualification/merge permission. Report controls and
mandatory admission integration remain separate9.4; native/merge OFF and release BLOCKED.
