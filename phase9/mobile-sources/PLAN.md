# Phase9.7 — Flutter Dev/QC và nhiều source

Owner yêu cầu ưu tiên Flutter mobile QC, Dev có thể làm Flutter/BE/DB và tái sử dụng chức năng từ project có sẵn, nhiều source. Release BLOCKED; native/merge OFF.

1. Bộ instruction skill có version riêng theo role: Flutter development, unit/widget/integration, independent mobile QC, API contract, DB/migration, source reuse, evidence/handoff và shared widget/design consistency. Merge profile cũ, không ghi đè pin run đang chạy hoặc tự tăng level.
2. Main API chuẩn bị/publish catalog+profiles atomically; tạo policy task mới với BE/DB/reuse theo scope. Giữ mandatory skills/budget/quyền hiện có; thiếu budget/context thì block.
3. Source bundle opt-in schema31 trên30, tối đa8project đã đăng ký: implementation hoặc reference. Mỗi task/execution pin một active implementation repo; các repo khác readonly trong context. Có thể tạo task BE/DB riêng với target tương ứng, không union quyền ghi nhiều repo.
4. Manifest version/hash có aliases, root/grant identity, selected file revisions/hashes, feature donor→target/adaptation/criterion IDs. Feature mapping là provenance được duyệt, không tự chứng minh đúng semantic hoặc QA PASS.
5. Aggregate project-structure source giữ cap16KiB và4context kinds. Router đọc lại mọi grant/content ở preview/planning/admission; drift bị chặn. Không tự copy folder/cloneGit, thực thi source code, đọc credential/signing/DB dumps hoặc viết repo tham chiếu.
6. QA độc lập: roles/profile merge/rollback, budget, source alias/overlap/path/revocation/drift, DB reopen và core execution/admission fake. Hồi quy Node và legacy GUI cần thiết; không thay theme hoặc claim Flutter/emulator/device execution.

Phạm vi mốc này là API main + persistence/context/admission và skill profile; chưa có UI importer nhiều repo hoặc phát hành/migration managed31. Chưa nhận source thật để liên kết, chưa chạy Flutter trên dự án/device thật. Flutter/Dart được phát hiện trên PATH; không cài đặt hoặc gọi SDK trong lượt này.
