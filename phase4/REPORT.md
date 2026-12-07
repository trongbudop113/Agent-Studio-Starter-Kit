# Phase4 — Rule engine foundation

Ngày2026-11-28, Asia/Ho_Chi_Minh. Phase3 headless gate293tests+independent isolated QA đạt theo ADR013; ADR014 ghi activation, branch codex/phase-4-rule-engine. Native providers/qualification tiếp tục disabled/BLOCKED; không Phase5/workflow/UI/release/merge/deploy.

## Implementation

Package @agent-studio/rule-engine dùng Node crypto, không external dependency mới. createRuleVersion normalize exact allowlist, approved-reference shape, version positive, scope global/project/role/workflow/task, instruction/typedpermission key/value/mandatory và text bounds; canonical SHA-256, frozen nested scope/version. verifyRuleVersion recompute từ normalized body và reject forged hash/content. Đây là immutable **in-memory version snapshot**, chưa durable rule repository hoặc authority xác minh approvalRef.

resolveRules yêu cầu complete context IDs, verifies versions rồi chọn scope phù hợp và sort deterministic, không scope precedence hoặc last-write-wins. Chỉ một version cho mỗi selected rule ID, ambiguous selection chặn. Cùng kind/key khác value tạo RULE_CONFLICT; có mandatory tạo MANDATORY_RULE_CONFLICT. Cùng value giữ provenance tất cả version hashes, không silently bỏ rule nguồn.

Effective result chứa context, frozen versions/hashlist/instructions và typed permission declarations; hash bind toàn payload. verifyEffectivePin recompute lại và so effective metadata/hash để chặn stale/tampered pin, reject unhashed top-level extensions. Permissions mặc định deny cho network/write/commands/merge; merge chỉ deny hoặc approval-required, không giá trị allow. Đây là preview/pinning, **không cấp quyền hoặc chạy hành động**. Instructions không được parse thành quyền hoặc shell/code; instruction keys dùng null-prototype map tránh prototype pollution. Unknown/malformed/schema/limits failclosed.

Caller phải cung cấp complete authoritative selected versions từ trusted repository; pure resolver không tự discover global rules, chứng minh tập rule đầy đủ hoặc suy natural-language conflicts khác key. Mandatory constraints chỉ machine-enforce nếu khai báo bằng typed permission/cùng key; không dùng diễn giải text để thay OS permission boundary.

## Tests và provenance

Developer cases kiểm5scopes, mandatory weakening, ordinary conflicts/equal-value provenance, nested snapshot/pinned old version, defaultdeny/merge, order independence/canonical hashing, version/context/permission forgery, ambiguous versions/schema/limits. Independent QA bổ sung adversarial cases trong tests/qa-rules.test.ts và evidence/report riêng.

Static QA review chỉ ra effective pin chưa reject extra top-level field; đã thêm strict allowlist trước actual negative retest, không gọi đó là captured runtime FAIL. Demo đầu conflictBlocked=false vì fixture gửi cả hash của old version vào createRuleVersion strictschema (đúng implementation reject); log JSON giữ ở results/demo-initial.json. Demo sửa striphash, assert exitnonzero nếu mandatory conflict không bị chặn; final conflictBlocked=true/pinVerified=true. QA fixture prototype-key grammar cũng có FAIL/retest riêng được giữ, không nới identifier validator.

## Giới hạn và bước tiếp trong Phase4

Milestone này chưa hoàn tất toànPhase4. Cần durable rule/version repository, authoring/approval/version lifecycle, effective preview service lấy authoritative scope versions, execution admission pinning và reconciliation với checkpoint rule hashes; export instructions sang provider files chỉ qua trusted host không overwrite repo. Renderer/UI/workflow thuộc phase sau, không tự triển khai. Quyền command/filesystem/network/approval/merge cần host/OS enforcement; rule preview và approvalRef không là signed authority hoặc sandbox.

Không có model/network/auth/account test, credential access, new npm external dependency hoặc provider enablement. Workspace link internal được cài offline với empty user/global npm configs, pinned dependencies và ignore-scripts. Phase3 native/disaster-recovery limits giữ nguyên như completion report, không bị viết lại thànhPASS.

## Kết quả cuối milestone1

**Build PASS, typecheck PASS, 309 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở developer-final và independent isolated QA/clean-copy qa-isolated/check. Tổng309 =293 Phase3 baseline +8 developer +8 QA rules cases. Offline npmci --ignore-scripts exit0 (16packages), source-copy112 files unchanged/hashes match; demo trên isolatedcopy exit0 với pinVerified/conflictBlocked=true, defaultpermissionsdeny và executesCommands=false.

Source/evidence/requirements/predecessor hashes và changed files tại results/checkpoint.json/verification.json. Phase4 milestone1 scoped PASS; persistence, admission integration và host enforcement chưa hoàn tất, không gọi toànPhase4done. Phase3 headlessclosure và native-disabledexception giữ nguyên theoADR013–014.
