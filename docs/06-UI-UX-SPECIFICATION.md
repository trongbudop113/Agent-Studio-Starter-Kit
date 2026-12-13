# UI/UX

## Phase9 Designer và tính nhất quán (owner-approved ADR022)

Designer tham gia task cần UI/UX, đọc project/system design và requirements BA trước thiết kế. Mọi screen/feature mới phải bám approved design-system baseline: tokens, shared master components, variants/states, navigation, responsive/accessibility/i18n và design-to-code mapping. Master sửa thì kiểm mọi direct/nested consumer; không clone/detach hoặc chỉ sửa màn hình mới. App mới trong cùng product family dùng foundation được duyệt, có version/migration/rollback; không tự ép app đã pin nâng version hoặc sao chép ngoài scope. UI/report phải hiện Designer join/skip reason, design/implementation/QA verification riêng, coverage pending/unknown rõ. Contract/acceptance tại [Phase9 Designer](../phase9/DESIGNER.md), chưa triển khai runtime.

## Baseline hiện hành
Owner-approved 2026-12-12: warm light theme, ivory canvas #f5f0e3 and warm surface #fffaf0, dark warm text, shared semantic tokens and visible focus. Vietnamese/English labels via i18n. Sidebar: Dashboard, Projects, Agents, Accounts, Roles, Rules, Tasks, Workflows, Logs, Settings. Dashboard shows real status and last update. Account screen shows provider, auth status, assigned agent, reconnect/disconnect. Agent screen shows identity, rules, memory, checkpoint, binding history. Task detail shows acceptance criteria, events, diff, test evidence and approval. Recovery dialog shows old/new binding, checkpoint age, missing data, validation and confirmation. Workflow editor validates graph before publishing. Never display fake quota or progress; unknown is explicit. Keyboard access, focus states, errors, empty/loading states and confirmation for destructive operations.

## Phase9.3B — Read-only report master

Một ReportsView dùng chung trong Task, Registry Agent và Office; actualworker history, exactversiondetail và ownerqualitysummary. Narrative/roleclaims, hostfacts lúc côngbố, currentevidence và ownerrecord/signedidentityfalse tách rõ. Default22/dev25/managed không tự mở29. Vietnamese/English, keyboard/loading/error/empty/unavailable/stale15s/lateidentity states. [Master contract](../apps/desktop/design-system/reports.md), [report/QA](../phase9/report-ui/REPORT.md). Selector/handoff write UI và mandatoryworkflowreportgates còn9.4; releaseBLOCKED/native+mergeOFF.

## Phase9.4 — Approved team controls

Task UI chọn approved per-role skill sets với reasons/evaluation/context; native confirmation tạo fresh run, không tự launch. Task detail đọc actual bounded handoff artifacts/criteria, accept qua main recipient readback hoặc reject có lý do; owner-null review riêng. Unknown outcome giữ requestID, stale15s khóa action, refresh giữ lựa chọn hợp lệ, master16px/i18n/keyboard. [Contract](../apps/desktop/design-system/team.md), [report/QA](../phase9/team-ui/REPORT.md). Default/managed không tự mở; releaseBLOCKED/native+mergeOFF.

## Phase9 — Owner resolution UI

Handoff schema30 hiện đúng report/resolution gates: nhận bị khóa khi thiếu report hoặc reject chưa xử lý; owner chọn rework/requirements-conflict theo backend, nhập lý do, xác nhận native, retry cùng requestID khi outcome unknown. Không renderer approvalRef/target tùy ý, không tự launch hoặc merge.
