# Acceptance của mốc gate Phase9.5

Phạm vi: main/operator API trên schema30 mới, host cấu hình rõ; không phải self-service UI hoặc managed/real-provider rollout.

| Yêu cầu | Cách kiểm và bằng chứng |
|---|---|
| P9-03/04 — nhận hoặc trả lại, giữ đúng mục tiêu | Exact rejection/receipt/revision; outstanding reject chặn accept; correction input mang lý do và provenance, source/Analyst route theo graph; tests/team-gates.test.ts và QA G02/G03/G11. |
| P9-05/06 — bounded correction, persistence | Run-wide resolution3 dừng owner, giữ counters/Agent/task/workflow; restart/same-ID receipt không advance/launch thêm; QA G05/G06. |
| P9-07 — failure gates | Quota/auth/cancel lưu terminal pause khi thiếu report; không gọi Agent tiếp theo hoặc rotation, QA G08. |
| P9-08/09 — report trước progression | Latest source/history evidence, role refs, QA verdict/verified tests/cleanup/pending; thiếu/sai/đổi report chặn review/accept/plan/admit; hashes invalidate old readback/input. Tests developer và QA G01/G04/G12/G13. |
| P9-13–15/20 — Designer theo routing và requirements conflict | Actual fake-core Developer reject→Analyst→reviewed Designer; exact skills/workflow/context pins giữ nguyên; QA G11. |
| Cross-cutting — authority/atomicity | Callback/guard drift rollback, fresh-only enrollment/no-policy bypass deny; schema30 opt-in và legacy compatibility hồi quy. QA G03/G07/G09/G10/G14/G15. |

Số hiệu QA chi tiết và kết quả cuối ở [QA report](QA-REPORT.md); tổng Node gồm ca focused, không cộng lặp. GUI199 là compatibility regression schema29, không thay bằng chứng UI resolution/schema30. WholePhase9 P9-01–22 còn tổng kết broader flow/managed/runtime/real gates; [giới hạn](REPORT.md).
