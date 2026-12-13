# QA độc lập — UI xử lý từ chối và giao diện sáng ấm

Ngày 2026-12-12, Asia/Saigon. Owner yêu cầu tiếp tục hoàn thiện và đổi giao diện sang nền sáng ngà vàng nhẹ. Thay yêu cầu dark là owner-approved; không suy thành chứng minh y khoa giảm mỏi mắt. Parent [9.5 checkpoint](../team-gates/results/checkpoint.json) bất biến.

| Nhóm | Kiểm chứng |
|---|---|
| L01 — Contract | Resolve wire canonical, strict allowed fields/kinds/action/reason budget; response request/project/run correlation; renderer không truyền authority/ref/target node tùy ý. |
| L02 — Admission affordance | Schema30 reject chưa xử lý tắt accept, đúng rejection hash/revision/delivery và allowed routes; report missing/invalid không cho confirm. Schema29 không tự mở resolution. |
| L03 — Authority/lifecycle | Native cancel, duplicate, navigation/close, aborted signal và grant change trước/sau await không commit; callbacks drift rollback. |
| L04 — Persistence/retry | Same-ID ACK lost/reopen trả immutable receipt, không advance/launch/readback lặp; conflicting retry chặn. |
| L05 — Correction | UI→preload/main/backend exact rework/requirements-conflict, same run/objective/pins; fresh readback/newreport; run-wide third correction owner pause. |
| L06 — Shared palette | Root light color-scheme, semantic tokens trên sidebar/surfaces/forms/table/status/diff/office/AgentProgress/Reports/Team; background ngà ấm, text/status đủ contrast, keyboard focus thấy rõ. |
| L07 — Consumer coverage | AgentProgress cả Office/Registry tại vi/en, desktop/compact, mọi state applicable; Reports3consumer, Team new resolution; viewport images/geometry/contrast. Palette change không đổi layout hoặc semantics. |
| L08 — Regression | Full Node exact2shards/concurrency4/90s each/180s total;21legacy177 + Reports13 + Team9 và checks mới; source/deps đối chiếu trên bản sao độc lập trước/sau. |

Giữ release BLOCKED; native/merge OFF. Không mạng/cài dependency/auth thật/sign/deploy/commit/merge. Ghi riêng timeout/failed attempt, không tăng cap hoặc dùng lượt trước thay bằng chứng cuối. Không đổi hoặc sửa evidence/checkpoint lịch sử; dark evidence cũ chỉ chứng minh baseline cũ.
