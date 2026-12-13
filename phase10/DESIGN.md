# Thiết kế UI cấu hình đội

Context: docs/04-SYSTEM-ARCHITECTURE.md, docs/06-UI-UX-SPECIFICATION.md, Phase9 team-controls v2, source-import và registry/account services. Giữ warm palette và existing navigation; thêm “Cấu hình đội Agent” riêng, không trộn task creation và account login.

Master dùng chung: `section.team-panel` từ style.css cho padding16px, border/surface/wrapping, select/label/button/focus; completion-view fieldset cho nhóm thành viên. Không sửa master/palette hiện hành hoặc copy màu cục bộ. Consumer mới `team-configuration-view.jsx`; existing `team-view.jsx`/Task consumers giữ nguyên. Renderer import trực tiếp view mới; static design inventory thế hệ6 được lưu cùng checkpoint.

Luồng: mở project đã đăng ký → thêm 3/4 thành viên → role → Agent trong role → account có metadata phù hợp → approved policy → skill subset (mandatory khóa) → preview backend → native confirm → version/receipt. Không có catalog hiển thị missing host setup; không tạo dữ liệu mẫu. Config persisted cũ được khôi phục; stale/removed references yêu cầu sửa và preview lại.

Trạng thái: loading, unavailable/error (xóa dữ liệu cũ), empty, editing, preview với execution blockers, confirmation/busy, cancelled, stale15s, unknown-save (khóa edit/refresh và retry cùng ID), recorded (bắt buộc refresh để lấy current state). Unmount/generation và main document fences không áp phản hồi vào màn khác. Status provider chỉ dữ liệu đã ghi; runtimeReady luôn false khi native đang tắt.

VI/EN dùng shared i18n, label/select/fieldset/legend/button native và live status; layout một cột, wrap hash, keyboard focus hiện hành. Actual Electron kiểm desktopVI và compact820pxEN, screenshot thực và consumer/legacy regression; không tự tuyên bố full WCAG hoặc mọi render branch.

Migration/rollback: sidecar metadata không thay execution journal schema/pins. Mỗi save append version mới; muốn sửa quay lại selections cũ phải preview/confirm một version mới. Không có destructive rollback/reset/UI database import hoặc automatic migration. Việc triển khai managed backup/restore sidecar chưa thuộc qualification này.
