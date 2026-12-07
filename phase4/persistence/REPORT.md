# Phase4 — Rule persistence và execution admission

Ngày2026-11-28, Asia/Ho_Chi_Minh. Owner yêu cầu persistence+admission+QA; branch codex/phase-4-rule-engine, predecessor phase4/results/checkpoint.json (309tests). Không Phase5/nativeenablement hoặc đổi approved requirements.

## Implementation plan và kết quả kỹ thuật

SQLite schema10 thêm immutable studio_rule_versions, execution_rules và studio_task_workflows. RuleRepository.publish dùng expectedVersion CAS và stable rule ID/scope/kind/key; giữ history/version/hash và verify JSON hash với SQL hash column. Không archive/delete API. Mandatory không bị clear; typed mandatory deny không được weaken thành allow/approval-required. Approved instruction updates tạo version mới cho run mới; approvalRef là trusted caller provenance, không signed owner authorization.

Publish đầu tiên trong managed journal bật sticky rules_required trong cùng transaction; không tự tắt khi role/scope không áp dụng. Legacy DB chưa publish giữ hành vi cũ. Preview đọc toàn latest approved catalog, tự derive live role từ agent/role registry, chọn5scopes bằng resolver hiện có. Workflow ID là trusted caller selection (chưa workflowgraph Phase5), phải match scoped memory.workflowVersion hoặc immutable first-admitted task workflow. Task/project/agent scope lệch bị chặn. Tập catalog hiện bounded theo resolver1000versions/256KiB, chưa benchmark nhiều project.

RunInput.rulePin chỉ gồm workflowId/effectiveHash, snapshot/freeze trước capabilities await (AccountManager còn pin ngay khi execute được gọi). Core yêu cầu adapter advertise ruleEnforcement=true cho explicit rule request. Trong BEGIN IMMEDIATE journal kiểm sticky-required kể cả omitted pin, derive current role/catalog và recompute effective hash; thiếu/stale/conflict/context mismatch chặn trước lease/adapter. Effective rules lưu cùng execution transaction, immutable; Lease.rules chuyển frozen snapshot tới ExecutionRequest.rules. Không public writer để gắn pin vào execution cũ ngoài begin. Active execution dùng snapshot lúc admission, không tự thay bằng rule mới publish; new run phải preview lại.

Capabilities.ruleEnforcement là trusted host contract gồm instructions/permission policy, không OS proof. FakeProvider chỉ opt-in synthetic support và validate payload; native Codex execute/resume và shared Headless Claude/Gemini reject mọi explicit rules trước host open, không silently bỏ policy. Không auto-write AGENTS/CLAUDE, không grant filesystem/network/command/merge từ instruction text. Typed permission declarations cần host thực thi ngoài model trước enablement thật.

## Checkpoint và recovery

Checkpoint publication kiểm stored execution pin khớp memory ruleVersionHashes/workflow; khi rules-required, source thiếu pin không được tạo checkpoint mới. Old active run vẫn publish được với stored old pin nếu context giữ đúng; không đổi context sang rule mới mà mượn terminal execution cũ. Role/rule migration vào memory phải được trusted application phê duyệt, chưa auto-migration.

Recovery pin preflight trước claim; coordinator cần driver.ruleEnforcement=true và driver nhận frozen rules. Cả current adapter capability và rules được kiểm trước count/readback, recheck qua await/ trước driver. Existing checkpoint source và latest interrupted source phải có execution pin khi rules-required; legacy unknown không được retroactively qualify bằng empty rule set sau khi publish rule ở scope khác. Claim transaction cũng kiểm authoritative rules và source pin; admission transaction là fence cuối sau capabilities await. Missing/stale pin không chạy readback hoặc tự reclaim consumed claim.

Direct byte-only recovery vẫn là trusted lower-level flow: sau preflight có thể consume claim trước lookup adapter capability cuối của core; unsupported adapter không launch và claim giữ fail-closed, không auto-reset. Coordinator là luồng có full pre-readback/capability checks. Các quota/auth/account/sandbox/source-context fences cũ vẫn áp dụng.

## QA findings và provenance

QA thu **2 actual FAIL** tại results/qa-negative-initial/: unsupported continuation rule host vẫn prepare/readback/claim được; checkpoint legacy no-sourcepin vẫn recover sau first publication unrelatedscope. Developer sửa preflight capability và source/checkpoint pin checks ở coordinator/engine/claim/admission; retest PASS. Public record method cũng bỏ theo source review; chưa gọi đó là captured runtime failure riêng.

Lượt developer-first build PASS nhưng testtypecheck FAIL do fixture Fake.capabilities sync bị gán async trực tiếp; sửa cast ProviderAdapter để kiểm đúng await-race contract, không nới implementation. Logs cũ giữ nguyên. Developer candidate317PASS là lúc mới2QA; final suite dùng toàn QA cases mới. SQL hash column/null payload guards là hardening bổ sung; fixed error codes không expose raw rule/provider diagnostics.

## Rủi ro, giới hạn và bước tiếp

Repository/transactions cung cấp authoritative pinning cho managed headless execution, không cấp quyền OS hoặc xác minh approvalRef. Source instructions là owner-authored data cần trusted repository/IPC service; không parse natural-language security intent khác key. RuleEnforcement capability không chứng minh vendor binary, filesystem/network sandbox hoặc permission engine thật. Real providers vẫn disabled/unsupported, native qualifier không đổi thành PASS; không auth/account/model/network/API/billing/productiondata/commit/merge/deploy.

Workflow selection có pin lâu dài nhưng chưa workflow repository/graph; không gọi scope-ID checks là đầy đủ project/workflow authorization. Các version/selection snapshots được lưu để giữ lịch sử, chưa authoring UI, activation/archive lifecycle, approval service, provider-specific instruction mapping hoặc safe rule migration. Đây là milestone persistence/admission trong Phase4, chưa đóng toànPhase4/Phase5. Backup hiện không export/import rule catalog/ execution pins; future recovery export cần scope riêng, không coi memory backup là full rule/DB disasterrestore.

## Kết quả cuối milestone

**Build PASS, typecheck PASS, 325 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở developer-final và independent isolated QA/clean-copy qa-isolated/check. Tổng325 =309 baseline +6 developer +10 QA mới. Offline npmci --ignore-scripts exit0 (16packages);116 source/config/test files copy unchanged và hash khớp source gốc. SHA-256 source/evidence/requirements/predecessor và changed files ghi tại results/checkpoint.json/verification.json.

Demo scripts/phase4-persistence-demo.mjs chạy local synthetic: pinBeforeDelivery/activePinPreserved/futurePinChanged/versionsPersisted/rulesRequired/canCloseJournal đều true, state completed và nativeEnabled=false. Demo local riêng, không gọi nó là independent native proof. Không còn finding mở trong phạm vi persistence/admission; chưa đóng toànPhase4. Bước tiếp là host permission/instruction mapping, approval/migration lifecycle và product authoring; không tự Phase5.
