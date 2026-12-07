# Phase 6 — Task detail và hồ sơ review chỉ đọc

Tiếp tục ADR016 từ checkpoint project520. Triển khai task detail dựa journal: task/agent identity, cursor, timeline, execution/step facts và exact recorded review proposal. Mốc này không thực thi Git hoặc xác minh diff/repository, không tạo task, không approve/operator/merge IPC. Native/merge tắt.

1. Thêm bounded project/run-scoped inspectTask trong một transaction snapshot. Lấy tổng số và50event/step cuối, verify persisted cursor/step identity, ánh xạ event type thành allowlist/unknown cố định. Latest proposal và quyết định được tìm riêng khỏi cửa sổ50event, khớp đúng proposal/hash/commit/revision.
2. Nối kind task vào fixed studio:read. DTO minimal/exact, dense arrays, bounded counts, revision ordering, step-state và pending-review coherence; không raw payload/context/authority references. Giữ current project/root gate trước task inspection.
3. UI task detail hiển thị timeline, execution/cleanup/finished/reconciled riêng, review pending/approved/rejected/unknown và hash. Refresh giữ selection; data unavailable/error phải bỏ detail cũ. Repository/Git/owner verification chưa có phải ghi rõ.
4. Kiểm unit/SQL scope/snapshot/rollback/DTO negatives, real fake-provider core/handoff/recovery, lịch sử vượt50, actual Electron và compact layout. Independent fresh-copy regression/runtime/visual review, checkpoint nối project milestone.
5. Ghi rõ gate sau: actual Git read/review cần host boundary cho repo config/hooks/process và artifact binding. Task creation, acceptance criteria/evidence viewers và authenticated approval/operator UI vẫn là phần còn lại của Phase6.
