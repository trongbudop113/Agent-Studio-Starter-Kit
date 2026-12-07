# Independent gate review — Phase 5 → Phase 6

Ngày2026-11-29, reviewer `/root/phase5_gate_review`. Read-only audit source/docs/existing evidence; không business/test edits, runtime suite mới, provider/auth/network hoặc phase switch. **Chưa đủ bằng chứng chốt toàn Phase5; conditional Phase6 chưa được kích hoạt.** Không phát hiện business bug mới trong review này.

## Evidence đã xác minh

Checkpoint cuối `phase5/reconciliation/results/checkpoint.json`:296 source hashes,30 artifact hashes và30 approved-requirement hashes khớp; predecessor link khớp. Hai suite gần nhất developer và independent isolated đều474/474PASS,0fail/cancel/skip, build/typecheckPASS; review này không chạy lại. Kết quả máy ở `results/qa-verification.json`.

## Phần đã có

Graph/version validation, authoritative run pins, XState persisted counters/CAS/events, exact-artifact/commit proposal metadata, controlled role-selected child execution/handoff, root action dedupe và unlaunched operator reconciliation đều có scoped QA. Native/merge vẫn disabled. Những scoped PASS đó không tự chứng minh cả default workflow đã đi qua core/handoff end-to-end.

## Hai phần tối thiểu còn lại của E06

1. **Controlled end-to-end acceptance evidence.** `tests/workflow-handoff.test.ts` kiểm analysis→review→development→QA và các pause/race riêng; `tests/qa-workflow-handoff.test.ts` có một vòng QA-failed để kiểm root dedupe. Luồng đầy đủ đến exact-commit approval→done trong `tests/workflow-persistence.test.ts` và vòng QA-failed ba lần trong persistence tests/QA-WP05 dùng `workflowFixture`, không controlled coordinator/core. Cần test default happy flow và ba lần development/QA qua actual controlled fake execution + handoff, reopen ở ranh giới phù hợp, chứng minh không có lần execution thứ4 sau owner pause. Đây là thiếu bằng chứng tích hợp của docs12/docs14/AC07, chưa là captured runtime failure.

2. **Workflow recovery contract cho step đã admission/interruption.** Docs12 yêu cầu recovery là explicit state. Hiện `WorkflowNode`/`Condition` không có recovery/resume; runtime biến pause thành final. `WorkflowRepository.finishStep` map interrupted child sang `error`, nên actual SIGKILL test kết thúc `paused-failure`; `WorkflowCoordinator` chỉ execute/finish/cancel/reconcileUnlaunched. Unlaunched reconciliation cố ý từ chối mọi admitted/terminal execution. Core checkpoint/recovery của phase trước không tự trở thành workflow recovery: child admission vẫn gắn sole reserved execution/run visit. Cần hoàn thiện explicit controlled recovery/handoff protocol hoặc owner phê duyệt defer gate này trước khi gọi E06 done; không tự reset counters/actions/quota hoặc replay step cũ. Đây là phần scope đang dang dở đã công bố, không regression mới.

Sau đó cần consolidated completion/independent QA/checkpoint cho Phase5. Không nhất thiết thêm autonomous scheduler: docs12 không bắt buộc tự launch liên tục; explicit controlled caller có thể điều phối nếu toàn bộ transition/admission/recovery contract và acceptance có evidence. Không phát minh scheduler thành blocker.

## Các gate giữ riêng

Real owner authentication, actual Git merge, artifact materialization/verification UI, native/provider/OS isolation và product E2E/security/release còn thuộc gate hoặc phase sau theo scope headless đã duyệt. Không biến chúng thành PASS, nhưng cũng không dùng việc UI/Git/native chưa enable để tự thêm yêu cầu cho pure headless closure. Merge luôn tắt; exact-commit proposal metadata không là positive approved Git merge proof.

## Recommendation

Chưa chuyển Phase6 với điều kiện “nếu không còn gì”. Hoàn tất hai mục E06 phía trên rồi independent QA/closure trong phạm vi headless. Nếu owner muốn đi Phase6 trước recovery, cần quyết định scope/defer rõ ràng theo AGENTS.md, không suy lời conditional hiện tại thành exception. Native và merge tiếp tục tắt.
