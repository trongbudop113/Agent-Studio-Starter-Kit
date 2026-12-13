# QA độc lập — Phase 9.4 team UI / integration

Ngày lập 2026-12-11, tiếp quản 2026-12-12 (Asia/Saigon). Reviewer cuối: `/root/phase94_final_qa`; QA16 do `/root/phase94_qa` khởi tạo.
Trạng thái: focused16 và isolated final qualification PASS trong phạm vi local; checkpoint audit cuối chờ checkpoint. Release BLOCKED; native/merge OFF.

Phạm vi: UI chọn skill đã được host duyệt theo từng role, xác nhận/pin trước tạo run; UI xem handoff thật
và nhận/từ chối thông qua main, actual-recipient readback và durable receipt. Không cấp quyền từ renderer,
không cài skill hoặc tự dispatch worker/account; không coi expected-readback được UI echo là comprehension proof.

| ID | Kiểm chứng bắt buộc |
|---|---|
| T01 | Request/response chỉ exact typed fields, giới hạn bytes/arrays, correlation; reject project/authority/callback/permission injection, getters và malformed shape trong contract đã nêu |
| T02 | Lựa chọn skill theo role/Agent/task/catalog/policy/context thực tế; lý do/mandatory/permissions/evaluation chưa đo rõ; không bypass skill bắt buộc hoặc đổi active pins |
| T03 | Main host choices/project grants hiện tại; stale/hash/revision/role/context/permission drift sau confirmation hoặc await phải fail; create/enroll atomic, không orphan/partial run |
| T04 | Delivery gồm goal/criteria/artifact bytes được host verify; đúng source/recipient/offer/revision; cross-project, artifact drift, mismatched readback và renderer-supplied receipt bị chặn |
| T05 | Accept/reject lưu durable receipt; duplicate/ACK-lost/reopen không double commit/launch; reject không admission, bounded rejection/QA loops và current policy vẫn có hiệu lực |
| T06 | Native confirmation cancel/timeout/navigation/frame/destroy/busy fences; principal/recipient không suy từ click. Host không hỗ trợ phải hiển thị unavailable, không fake readback hoặc approval |
| T07 | E2E fake provider team3 và team4 (Designer join/skip), QA fail→fix→retest/owner pause; reports/criteria/pins/history được giữ; quota/auth/cancel/cleanup không thay Agent hoặc tự launch tiếp |
| T08 | Actual preload/main/UI keyboard, loading/error/empty/unavailable/stale/late identity/unknown outcome; shared master style đúng consumer; full regression + isolated source/dependency provenance/checkpoint |

E2E và QA sẽ ánh xạ P9-01–22 theo bằng chứng hiện hành và phần mới, ghi rõ coverage còn BLOCKED/NOT_RUN;
không đóng toàn Phase 9 hoặc managed rollout/provider/OS/owner/Git gate từ fixture PASS.

Kiểm thử độc lập viết ở `tests/qa-team-ui.test.ts`. Không sửa business code hoặc test của implementation author.
Sau source freeze: default build/helper/typecheck/full Node, focused QA nằm trong tổng, fresh desktop build và GUI
với HOME/profile riêng; giữ 90s/shard,180s tổng Node, concurrency4 và50s mỗi GUI mode. Điều phối GUI tuần tự,
không tranh focus với root; giữ mọi FAIL/fix evidence. Không cài đặt, mạng hoặc đăng nhập thật.

Checkpoint audit cuối chỉ đọc, không sửa source/artifact đã niêm phong. Kết quả thực tế sẽ cập nhật QA-REPORT.md.
