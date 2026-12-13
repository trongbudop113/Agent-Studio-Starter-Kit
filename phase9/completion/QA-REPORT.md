# QA độc lập — hoàn tất Phase 9 local

**PASS local; LOCAL_QA_COMPLETE_PENDING_OWNER_REVIEW.** Reviewer `/root/mobile_sources_qa`, ngày 2026-12-12 (Asia/Saigon). Release **BLOCKED**, native provider execution **OFF**, merge **OFF**; default/managed31 không tự mở. Owner xác nhận chưa có Flutter project thật: SDK/device/API/DB thật **NOT_RUN**, không thay bằng fixture giả.

## Kết quả và provenance theo giai đoạn

| Giai đoạn | Kết quả độc lập |
|---|---|
| Full trước amendment UI | 1.193/1.193 Node, 143 files, shard 603 + 590; exact/disjoint union, 4 workers, 90 giây/shard, budget 180 giây; không skip/cancel/todo |
| Focused trước amendment | 24/24 PASS: 18 import + 6 Designer closing, đã nằm trong 1.193 |
| Build/typecheck/helpers/desktop | PASS; hai helpers có source→manifest→binary hash/size/mode |
| Electron trước amendment | 27 modes / 237 checks PASS |
| Sau amendment UI | 40/40 related Node PASS; desktop build PASS; 6 affected GUI modes / 60 checks PASS |
| Acceptance/current inventory sau amendment | P9-01–22 scoped map; 4 masters, generation 5, 60 files/17 screens; 6 controlled design cases rerun PASS |
| Integrity cuối | 525 qualified inputs khớp repo/private copy; 30 dependency trees và 2 helpers không đổi; toàn bộ proof ban đầu giữ nguyên |

Bằng chứng: [qualified reproduction](results/qa-final/qualified-reproduction.json), [full gốc](results/qa-final/reproduction.json), [amendment](results/qa-final/ui-amendment/reproduction.json), [current acceptance audit](results/qa-final/ui-amendment/acceptance-audit.json), [related Node](results/qa-final/ui-amendment/related-node.log), [import GUI sau sửa](results/qa-final/ui-amendment/source-import/summary.json).

**Không claim toàn source unchanged từ đầu:** đúng 4 paths đổi sau visual review — source-view.jsx, i18n.mjs, style.css và source-import-desktop-smoke.mjs. Giữ nguyên full 1.193/27-GUI logs/ảnh gốc; copy đúng 4 files vào private snapshot, chạy lại các Node readers/design/consumer/desktop liên quan và GUI import/sources/source-files/team/reports/resolution. `sourceUnchanged=false`, `uiRuntimeChanged=true`, `backendAndNodeTestSourcesUnchanged=true`, `finalQualifiedSourcesVerified=true`. Không cộng lại 40/60 vào 1.193/237. Root related Node có 49 cases do thêm qa-phase6; independent là 40, không gọi hai bên bằng nhau.

Một turn interruption dừng runner amendment khi còn chờ gate, chưa chạy command nào. Giữ wait log/snapshot, resume exact staged source/caps sau khi xác nhận original proof và before/after hashes; không chạy lại initial qualification hoặc sửa assertion để tạo PASS.

## Findings đã xử lý

- **P9-21:** solo cũ enroll legacy trước nên task-aware enrollment luôn SKILL_RUN_ALREADY_STARTED. [Before](results/qa-designer-solo-before.log). Atomic `createWithTask` hiện pin Designer/context/skills đúng, readonly exact Agent; reopen/new policy không thay pin; stale source chặn provider; SQL rollback; interrupted recovery/reopen/exact resume ACK; thiếu context/authority không legacy fallback. Sáu cases PASS.
- **IM08:** direct concurrent same-ID mở hai pickers. Broker-wide single-flight và fixed BUSY đã kiểm PASS.
- **IM17:** accepted title dài hơn source label khiến không publish được. Label clamp Unicode ≤256 bytes; canonical requirements giữ nguyên full title. Test trung lập reject sớm hoặc publish đúng full title đã PASS.
- **Visual:** title input chưa dùng shared warm style và criteria label còn tiếng Việt ở locale English. Sửa type=text/shared selector/translation và tăng assertion GUI; đã xem ảnh VI desktop và EN compact sau sửa, cả hai đạt. Ảnh lỗi ban đầu giữ nguyên.

Giữ [initial import failure](results/qa-import-focused-initial.log), [verified focused](results/qa-focused-fixed.log). IM12 ban đầu là lỗi assertion QA dùng raw key order thay normalized request hash, đã sửa trước freeze. C unowned-ancestor availability fix giữ dev/inode/mode/uid/named binding, không bỏ ownership/ctime/nlink guards của approved root/dirs hoặc regular leaf; không suy đây là nguyên nhân transient denial chưa được tái hiện. Không còn blocker local trong phạm vi kiểm chứng.

## Acceptance và giới hạn

[QA plan](QA-PLAN.md) và [22-row audit](results/qa-final/ui-amendment/acceptance-audit.json) ánh xạ selection/provenance/pins, verified handoff/correction/reports, quota/auth/cancel, actual configured UI, Designer optional/four-role/solo và consistency. Controlled JSX/SSR chứng minh shared direct/nested propagation/restore; pending migration/rollback và current inventory được kiểm. Static module reachability không là mọi rendered branch; không claim full-app/WCAG, semantic truth, globally best skills hoặc model comprehension.

Importer đọc selected generated files qua native picker/descriptor helper thật; không scan/clone/copy toàn repo. Registry lưu canonical metadata/ref/revision/hash/consent; bounded source text vẫn có thể persist trong execution context. Một target mỗi run, references readonly trong context. `.arb`, text `.plist`, `.xcconfig`, `.pbxproj` đạt; credential paths/binary plist bị chặn.

Source development main không tự provision teamHost/policies/workflows/accounts/dispatch; source→Team/Core được kiểm qua configured host. Backend Designer task-aware solo không được gọi là legacy Solo UI tự dùng API mới. Managed31 migration/backup/rollout, real provider/OS/credential/supervisor/Git/signing/release còn gate riêng; unsupported/default disabled.

QA dùng private snapshot `/private/tmp/agent-studio-qa-phase9-completion-1g86q5i8/source`, HOME riêng, installed pinned dependencies, CLT/caffeinate theo process; không cold install/download, network, auth thật, SDK hoặc global/license changes. [Historical audit](results/qa-historical-proof-audit.json) xác nhận 13 milestone checkpoint links và 7.553 proof files giữ nguyên; working app-scan.json tiến tới generation 5 được ghi riêng, không sửa hash lịch sử. Owner review kết quả vẫn chờ; QA không tự ghi owner approved hoặc bắt đầu Phase 10. Sau checkpoint builder chỉ ghi audit JSON được loại khỏi seal.
