# Nguồn tham chiếu — 2026-12-05

[SQLite file locking](https://www.sqlite.org/lockingv3.html) mô tả rollback-journal locks: shared readers và exclusive writer loại trừ nhau. [Transaction](https://www.sqlite.org/lang_transaction.html) phân biệt DEFERRED/IMMEDIATE/EXCLUSIVE, vì vậy control DB dùng DELETE riêng, không dùng WAL của journal để suy readers chặn writer.

[Node24.22.3 SQLite](https://nodejs.org/download/release/v24.22.3/docs/api/sqlite.html) và installedtypes/runtime được đối chiếu cho DatabaseSync/readOnly/timeout. Qualification thực tế dùng NodeCLI24.22.3 và Electron45.6.1/Node24.23.0; không áp dụng API từ latestNode26 để khẳng định compatibility.

Observed Python SQLite3.51.0 readonly không mở được NodeSQLite3.54.1 WAL vừa đóng trong fixture; nguyên nhân chưa chứng minh. Không sửa journalmode để đạt test. Preflight metadata dùng Node readOnly cùng stackjournal; controlDELETE interoperability được actualprocess tests kiểm riêng. Không suy quan sát này thành ABI/vulnerability claim.
