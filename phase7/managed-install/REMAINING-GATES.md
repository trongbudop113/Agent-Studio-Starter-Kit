# Gate Phase 7 sau managed lifecycle QA

| Gate | Trạng thái và phạm vi |
| --- | --- |
| Runtime45.6.1, ASAR/fuse, local adhoc | PASS theo checkpoint trước; không phải Developer ID. |
| Managed app/update mutual exclusion | PASS actual process/SQLite DELETE; direct managed startup không bỏ qua khóa bằng env. |
| Managed install/replay/update/rollback schema22 | PASS, giữ journal/context/rule pins; historical artifacts dùng trusted external digest. |
| Unknown/future/older schema | Bị chặn;21/23 refusal đã kiểm. Migration khác22 chưa hỗ trợ, không tự nâng/downgrade. |
| Recorded execution quiescence | PASS conservative refusal; không là external worker-stop attestation. |
| Node/Electron availability | Functional PASS AFTER RETEST; original799/801 giữ, rootcause chưa xác định, không đảm bảo cold/universal availability. |
| Developer ID/notarization/staple/Gatekeeper | BLOCKED_OWNER_SIGNING_NOT_CONFIGURED — owner đã xác nhận chưa có/chưa cấu hình. Không yêu cầu gửi credentials. |
| Publisher provenance/production distribution | Chưa qualify; chưa có signed release/owner exact-commit approval hoặc clean-machine matrix. |
| External worker supervisor/OS credential isolation/native tokenizer/enforcement | DEFERRED_BEFORE_ENABLEMENT; native/merge OFF, không coi chỉ dẫn model là sandbox. |
| Real provider accounts/Claude | Deferred theo phạm vi owner; không bật integration hoặc test tài khoản thật. |

Không còn thao tác local adhoc nào đang chờ xin phép cho milestone này. Không tự thay gate để chốt toànPhase7/Phase8; bước ký/phát hành cần môi trường và quyền riêng của owner khi sẵn sàng.

CLI local: tạo state schema22 qua SDK hiện có, `managed_install.py init SCRATCH_ROOT STATE_DIR`, `install ROOT CANDIDATE DIGEST GENERATION OP_ID`, `current ROOT`, `rollback ROOT DIGEST GENERATION OP_ID`. Chỉ scratch roots được phép, không /Applications. Không tự dừng app, dọn version đang dùng, sửa journal hoặc thực hiện schema migration.
