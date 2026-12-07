# Phase4 — Rule lifecycle và approved context migration

Ngày2026-11-29, Asia/Ho_Chi_Minh. Owner tiếp tụcPhase4, baseline325 tại ../persistence/results/checkpoint.json; branch codex/phase-4-rule-engine. Không Phase5/nativeenablement, không thay approved requirements.

## Implementation và lựa chọn kỹ thuật

Schema11 thêm append-only draft, decision, archive và context-migration audit. createDraft nhận normalized body **không approvalRef**, lưu canonical hash gắn expected published version; chưa ảnh hưởng preview hoặc sticky rules_required. approveDraft kiểm exact draft hash và current-version CAS rồi publish+decision trong cùng transaction; discardDraft là decision thay thế. PK draft decision ngăn approve/discard lặp hoặc đua nhau. ApprovalRef là trusted-caller reference, không chữ ký/owner authentication. publish convenience cũ vẫn là API trusted approvedcaller, không bắt buộc mọi caller đi qua draft service.

Archive chỉ optional rule ở đúng latest version, cần approval reference; mandatory không archive, clear hoặc weaken typeddeny. Archived identity không tự publish/approve draft cũ để hồi sinh; history và execution pins đã lưu giữ nguyên. Sticky rules-required không tắt khi archive hết optional rules. Preview/admission chọn active latest catalog, nên future runs phải lấy pin mới, active executions không hot-reload.

planContextMigration đọc current memory checksum/approved workflow, derive current role/rules; workflow không được đổi bằng migration này. Plan hash pin memory, agent+role metadata, task epoch/state/latest execution, checkpoint, target claims/proofs, effective rule hash và monotonic publication barrier. No-op hash-list migration bị từ chối. Running/pausedquota/pausedauth task không migrate; không cung cấp pause-reset hoặc workflow reassignment.

migrateContext kiểm receipt approval/supervisor/sideeffects và recompute exact plan trong BEGIN IMMEDIATE. Chỉ thay **ruleVersionHashes** ở new immutable memory revision; giữ nguyên requirements/decisions/knowledge/completed/pending/workflow, account/policy/executions/checkpoints/claims/proofs. Immutable audit và publication barrier cùng commit; rollback nếu bất kỳ write lỗi. requiresFreshExecution=true, không auto-run hoặc rewrite old checkpoint/source pins; chỉ execution mới admitted sau migration mới publish context mới. Fresh admission vẫn kiểm role/workflow/latest pin/memory/sandbox/quota như trước.

## Kiểm thử và provenance

Developer kiểm draft inactive/approval hash/one-shot decisions/reopen; competing stale draft, discard; optional archive và mandatory/resurrection guard; migration preserves non-rule memory/old pins/claims, fresh checkpoint; stale context/catalog và running task; schema10→11 metadata/barrier reopen. QA độc lập kiểm thêm process approve/discard race, SQL-fault atomicity, full ledger equality, pauses, role/archive/claim fingerprint và genuine schema10 không có lifecycle tables.

Lượt developer-first typecheck FAIL vì fixture cố mutate readonly typed input; sửa thành mutable caller copy để kiểm snapshot đúng. Lượt candidate330PASS/1FAIL vì fixture cố tạo recovery claim bằng oldpin **sau** publish version2, nên RULE_PIN_STALE là đúng; sửa tạo claim trước publish2, không nới admission. QA candidate cũng có fixture errors tương tự, logs/expected/actual giữ riêng. Raw insertion trong claim-fingerprint negative được ghi rõ là fixture mutation: public claim mới bị chặn khi context còn outdated, không gọi đó là public race thành công. Không giấu FAIL hoặc gọi fixture correction là sửa permission implementation.

## Verification scope và giới hạn

Hôm nay temp npm reference/cache trước không còn, npm không trong PATH. QA isolated copy sử dụng installed pinned TypeScript/@types/node/undici-types đã đối chiếu tree hashes; tạo fresh workspace links và build business source lại. Đây là **isolated source/dependency-copy verification**, không cold npm install, không mới tải registry/tarball-integrity verification. Không suy dependencycopy thành install PASS. Package manifests/lock không đổi ở milestone này.

Approval/migration refs vẫn trusted backend contracts, chưa signed/IPC authority hoặc UI authoring. Rule text không tự tạo quyền; arbitrary natural-language contradictions khác key chưa semantic detection. No archive restore/mandatory removal API, workflow graph/migration chưa scopePhase5. Source old checkpoints giữ lịch sử nhưng cần fresh qualified execution sau context migration, không automatic side-effect replay hoặc claim reset. Synchronous SQLite chưa latency benchmark desktop; triggers không chống DB owner gỡ schema.

Native tokenizer/model/output/tool/OS permission enforcement tiếp tục BLOCKED/defaultdisabled theo scope owner đã chấp nhận. Không auth/account/CLI/model/network/API/billing/productiondata/physicaldelete/commit/merge/deploy. Milestone không đóng toànPhase4 hoặc tự sangPhase5. Bước tiếp: verified host permission/instruction mapping và authoring/approval service boundary, không dùng approvalRef hoặc prompt thay OS enforcement.

## Kết quả cuối milestone

**Build PASS, typecheck PASS, 341 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở developer-final2 và independent isolated QA qa-isolated/check. Tổng341 =325 baseline +6 developer +10 QA mới. QA targeted10cases cũng PASS. Không còn finding business code mở trong phạm vi này; Phase4 chưa đóng.

Isolated source manifest120 files:119 business/test/config/script files copy trước suite; demo script thêm sau suite và được hash-check/chạy riêng trên cùng copy, exit0. Ba installed dependency trees (TypeScript5.9.3/@types-node24.10.1/undici-types) được đối chiếu252 file hashes/tree metadata giữa source/copy, không thay đổi sau run. ColdNpmCiVerified=false; không registry/tarball authenticity proof mới. Demo local và isolated đều xác nhận inactiveBeforeApproval, oldCheckpointBlocked, freshCheckpointCommitted, oldPinPreserved, archivedForFuture, canCloseJournal=true; nativeEnabled=false.

Hash source/evidence/requirements/predecessor, dependency-copy provenance và changed files tại results/checkpoint.json/verification.json. Claim-preservation test có actual nonempty target claim; proof set ở fixture đó rỗng, không gọi nó là nonempty proof test. Raw claim fingerprint injection được giữ rõ provenance như QA report. Mốc này hoàn tất lifecycle và bounded rule-hash migration, không production authority/host enforcement hoặc Phase5.
