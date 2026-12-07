# Phase 8.1B — Persistence và execution admission

Theo yêu cầu owner: lưu skill/profile và run pin bền vững, nối admission và QA độc lập. Chỉ instruction skills, không level/XP/UI hoặc đăng nhập thật. Release BLOCKED; native/merge OFF. Kế thừa checkpoint foundation 6c8479a8d8ac23dcf8b429e007afeea4a2a5c0f0ef16f6ae273adbcbaa683bfc.

1. SQLite append-only catalog/version/profile và enrollment trước run bắt đầu; publication/enrollment qua synchronous trusted host authority, default deny. CAS, exact version/hash, ngăn cùng skill id/version đổi nội dung.
2. Enrollment freeze profile/catalog/selected IDs và project/run/root task/requirements hash. Planning pin actual child task/Agent/Role, compile literal instructions trước input hash và budget; ghi reservation cùng transaction workflow.
3. Admission đọc lại pin/context/live registry cùng rules/workflow checks; mandatory ref ở run đã enrollment, không fallback khi mất ref. Execution và execution skill snapshot cùng transaction trước provider mở; lỗi SQL rollback cả epoch/admission.
4. Kiểm thử reopen, profile updates, tamper/omission, fault rollback, quota/cancel; hồi quy Node/Electron và QA độc lập từ bản sao source/dependencies đã hash. Checkpoint chỉ chốt phạm vi có evidence.

## Compatibility

Headless API opt-in `new SQLiteExecutionJournal(directory,{skills:{authorize}})` nâng schema22→23 trong transaction hiện có. Không truyền skills giữ schema22; mở23 bị từ chối trước PRAGMA ghi. Reopen23 có thể dùng skills:{} để đọc/execute pin nhưng publication/enrollment mặc định bị từ chối. Không tự migrate database managed desktop.

Managed installer protocol1 và desktop vẫn chỉ hỗ trợ22: phải từ chối23; không đổi receipt/schema gate để né compatibility. Chưa đưa skill persistence vào packaged UI/managed rollout. Cần migration/backup/update/rollback ABI kế tiếp và QA riêng trước rollout. Không hạ23 về22 bằng sửa user_version.

Trusted authority là callback cấu hình host, không approval từ model hoặc raw user input. Hash và immutable triggers không là security boundary trước arbitrary SQL/filesystem owner. Không cấp callback này cho renderer/model. Skill instructions không mở tool/permission; rules, node ceiling, host policy vẫn enforce ngoài model.
