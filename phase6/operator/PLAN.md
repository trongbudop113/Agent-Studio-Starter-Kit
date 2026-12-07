# Phase 6 — Operator UI cho reservation chưa launch

Tiếp tục checkpoint evidence645/69 theo yêu cầu owner. Native provider và merge OFF; không Phase7, không tự launch/retry hoặc reset quota. Phạm vi là preview và explicit withdrawal của exact unlaunched reservation, không approval merge hoặc recovery của execution đã admitted.

1. Project/run/execution SQL prefilter trước parse step/audit; preview phân biệt không work node, không reservation, đã launch, task bận, thiếu supervisor và pending cleanup. Stored audit phải khớp source/target snapshots, event/body/hash và exact step/plan.
2. Main-only host composition cung cấp coordinator cùng journal và trusted supervisor. Production main chưa cấu hình host này: preview được xem nhưng action unavailable. Không tạo stopped proof từ UI/native confirmation/absence of lease hoặc environment flag.
3. Fixed reconcile IPC nhận requestId/runId/executionId/revision/stepHash/planHash, không receipt refs/permissions/commands. Native confirmation exact plan, current project identity, document generation/single-flight/expiry và signal lifecycle.
4. Coordinator có optional synchronous boolean beforeCommit guard được snapshot trước await, chạy sau supervisor validation và ngay trước DB transaction, không await ở khoảng cuối. Chặn async guard; current plan CAS trong journal vẫn giữ.
5. Một transaction increment revision nhưng giữ nguyên XState/node/counters/context, append audit/tombstone. Exact request replay đọc original receipt, không dialog/supervisor lần hai; request khác không nhận quyền thay audit. Old execution ID bị fence; plan/execution mới phải tạo riêng qua admission hiện hành.
6. Pending supervisor bỏ qua abort vẫn được manager/service theo dõi đến settlement; không late DB write hoặc false cancellation sau commit. Synthetic main-host/dialog tests không qualified OS stop, human owner identity hoặc production enablement.
7. Independent QA/checkpoint. Giữ initial Git diff full-suite failure660/661 ở concurrency4; kiểm tra nguyên trạng failed case và fullsuite ở tải thấp hơn, không nới timeout production hoặc gọi scripts/check PASS khi summary còn FAIL.
