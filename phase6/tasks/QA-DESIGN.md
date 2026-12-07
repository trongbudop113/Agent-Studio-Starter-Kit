# Independent design review — read-only task journal detail

Ngày2026-11-29, reviewer `/root/phase5_gate_review`. Pre-edit checkpoint520:30requirements/353source/47artifacts hashes và predecessor match. Scope task/run detail từ authoritative workflow/execution journal, recorded approval proposal metadata; không actual Git diff, repository verification, acceptance-criteria/test-artifact materialization hoặc wholePhase6.

## Gate thiết kế

- Request task(runId) exact bounded schema, không renderer chọn project/task/agent/path. Current project registration/path fence chạy trước lookup; SQL project+run filtering trước materialization/count/join. Foreign/unknown trả fixed NOT_FOUND hoặc read failure theo policy, không rawdiagnostics.
- Timeline latest50 và steps latest50 có deterministic descending revision/tie ordering, totals/truncated explicit, UI nêu không phải toàn bộ lịch sử. Row revisions/node IDs được verify với run/pinnedworkflow; revision không vượt current revision. Read transaction/snapshot giữ totals/currentcursor/rows nhất quán nếu writer thay đổi giữa queries; nếu không có transaction cần detect revision drift/fail/retry bounded.
- Minimal known event types; recovery/operator events dùng explicit safe discriminants hoặc unknown marker, không trả arbitrary rawtype/string payload. Không approvals/receipts/context/rules/profile/account/binding/raw request/proof fields.
- Step reservation/admission/execution state/cleanup/handoff/finished/reconciled là facts riêng. Execution terminal không đồng nghĩa workflow consumed/handoff thành công; cleanup confirmed không test passed; null/no execution ghi rõ chưa launch/unknown theo actual facts. Không derive UI completed/progress/quota từ counters/booleans thiếu chứng cứ.
- Proposal artifactHash/commitHash phải exact digest validation. Decision join cùng proposalHash+node/revision visit; latestproposal query độc lập truncated timeline hoặc return unknown, không dùng approval cũ. Pending/approved/rejected/none/unknown phân biệt đúng dữ liệu; analysis proposal commit=null không Git qualification. Không expose approvalRef/proposal rawbody. UI ghi chưa xác minh repo/artifact/commit, không approve/merge controls.
- DTO copied/dense/bounded/frozen như các contracts trước; invalid sparse/duplicate/misaligned rows/extra authority/rawfields failclosed. Preload/tree-shaking vẫn no Node/filesystem/database runtime, fixed read channel giữ nguyên. TaskId/agentId scope đúng recorded run, không current account lookup.
- Refresh selectedrun giữ detail và re-read project/task; unavailable/error clears stale evidence, không giữ approved badge từ response cũ. Out-of-order responses bị generation fence; no fake task progress.

## QA dự kiến

Foreign project corrupt state denied trước parsing; cursor/rows/count snapshot consistency; >50history/steps totals/order/truncation; unlaunched/admitted/terminal-before-handoff/reconciled/recovery cases; exact proposal approval/rejection across visits và historytruncation; pathrootrevocation gating detail; malformed/extra/raw/foreign/sparse DTO rejection; actual Electron IPC→React detail/refresh/error với main-only synthetic fixtures. Không Git command/config/hooks/file/auth/network đọc mới.

Không blocker scope trướcimplementation nếu các gate trên được giữ. Actual Git tooling cần gate riêng cho untrusted repo configuration/hooks, command policy và file/path access; không bổ sung implicit Git authority từ recorded metadata.
