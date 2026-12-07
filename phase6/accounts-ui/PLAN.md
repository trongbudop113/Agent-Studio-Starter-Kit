# Phase 6 — Accounts metadata UI

Ngày2026-12-03 (Asia/Ho_Chi_Minh). Tiếp owner-authorized Phase6; native và merge OFF, Phase8 vẫn PLANNED theo ADR017. Baseline tài liệu hiện tại: phase8/results/planning-checkpoint.json; implementation predecessor: phase6/agent-role-ui/results/checkpoint.json.

Phạm vi docs06/08: sidebar Accounts, catalog100/keyset, provider/auth-status/assigned Agent đã ghi, detail10binding-history, archived/unknown/signed-out và recorded running/quota/auth/pending flags. Không suy recorded status thành live CLI/account identity hoặc quota remaining. statusCheckedAt=null/liveStatusVerified=false; rõ global registry vs current project permission.

New fixed readonly studio:accounts-read/preload.readAccounts, exact request/response/bounds/dense arrays/UUID/time/flags/correlation; current-root authority trước/sau read và strict sender/main-frame/document URL. DB explicit column projection không SELECT*/getAccount/profileRef, single transaction snapshot cho account/binding/execution-state/pending rows. Binding orphan/corrupt phải fail closed, không giả unassigned.

Không schema migration (giữ20), provider/AccountManager composition, auth-refresh/reconnect/disconnect/login/logout/bind/rebind/rotation hoặc metadata mutation endpoint. UI hiện controls unavailable/disabled với reason; yêu cầu thực thi auth/native vẫn gate riêng, không gọi toàn Accounts feature đã qualified.

Tests: read/pagination/history/status/snapshot/coherence/redaction/negative IPC/current grant/reopen +actual Electron/late response/compact. Fullcheck concurrency4/testcap90s, build60s, Electron50s/productionGit500ms/2s giữ nguyên. Independent fresh-copy QA/checkpoint; giữ failures trước sửa, không biến fixture error thành business finding hoặc unexecuted runtime thànhPASS.
