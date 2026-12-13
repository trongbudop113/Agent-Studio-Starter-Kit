# Ma trận QC Flutter theo task

| Nhóm | Bằng chứng bắt buộc khi thực hiện |
|---|---|
| Unit/Dart | Domain/state/validation/API mapping, expected/actual và exit code |
| Widget | Loading/empty/error, navigation, text/keyboard, shared widget states, semantics; golden có baseline được duyệt |
| Integration | App/build/SDK/device/OS identifiers và flow quan trọng trên emulator/device đã khai báo |
| Mobile lifecycle | Background/resume/process interruption, back/deep link, permission allow/deny/revoke, upgrade/data compatibility nếu được phép |
| Network/data | Offline/slow/reconnect, cache/sync/conflict, timeout/retry/idempotency, API–DB consistency |
| API/DB | Auth/authz, schema/DTO/nullability, transaction/constraint/concurrency, migration/rollback trên dữ liệu tổng hợp |
| Feature reuse | Donor→target mappings, giữ architecture/design system của app đích, contract compatibility và regression |
| Accessibility/performance | Semantics/TalkBack/VoiceOver/text scaling và budgets do project quy định; không tự đặt ngưỡng hoặc claim full certification |

Phân biệt mock, emulator và physical-device. Sinh test hoặc có skill không là kết quả chạy test. Thiếu dự án/device/service/evidence thì NOT_RUN/BLOCKED, không PASS. Tooling/native UI/plugin cần xác minh riêng, không tự cài dependency hoặc gọi production.

Tài liệu chính thức đã đối chiếu ngày2026-12-12: [Flutter testing overview](https://docs.flutter.dev/testing/overview), [integration tests](https://docs.flutter.dev/testing/integration-tests), [accessibility testing](https://docs.flutter.dev/ui/accessibility/accessibility-testing). Đây là hướng dẫn chọn loại kiểm thử, không phải xác minh SDK/device/project hiện tại.
