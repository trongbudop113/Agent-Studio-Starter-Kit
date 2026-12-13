# Review độc lập trước implementation

- Skill choices chỉ là IDs trong tập main đã duyệt cho actual project/task/role. Preview phải pin source requirements,
  design assessment, exact members, context, approved policy/catalog/profile/skill versions và lý do deterministic.
  Việc UI chọn một bundle không cấp quyền thay taskTags/stackTags/permission ceiling hoặc bỏ mandatory skill.
- Native confirmation là xác nhận thao tác ứng dụng, không thay authority callback. Project grant và toàn preview
  phải được revalidate sau dialog, sau readback await và ngay trước transaction commit; stale/cancel/destroy không ghi.
- Accept sử dụng readback từ actual recipient port có Agent/read-only/session provenance. Không gửi expectedReadback
  ra rồi tự gán vào request accept; reject cũng phải có reason/audit và không mở admission.
- recipient null ở owner pause/merge review không được gán Agent giả. Owner review là nhánh authority riêng.
- ACK mất/reopen phải lookup durable exact receipt trước khi gọi recipient lại. Lịch sử vẫn đọc được khi run có offer
  mới hoặc artifact hiện tại drift; recorded receipt không đồng nghĩa current admission được phép.
- Ràng buộc duplicate request ID với cùng nội dung, CAS và current project authority. Không refresh request ID sau
  unknown outcome để né idempotency; UI phải giữ ID hoặc hiển thị unknown/readback reconciliation.
- Source artifact text là untrusted data, hiển thị React text và bounded; không HTML execution, path open hoặc command.
  Handoff source hashes không chứng minh chất lượng ngữ nghĩa. Fake recipient/criterion verifier chỉ qualification
  trong host contract, không provider/model comprehension hoặc OS sandbox chứng nhận.
- Test GUI phải kiểm actual computed master/detail spacing và ảnh ở đúng viewport; functional PASS không thay review
  hình ảnh. Rerun nếu cần phải giữ original FAIL/caps, không chọn lọc bỏ case hoặc tổng hợp duplicate count.

## Findings đã tái hiện và kiểm lại

- TUI07/TUI08: DTO ban đầu nhận handoff available không artifact/criteria và preview mất requirements source.
  Initial8 cases6PASS/2FAIL. Author bổ sung constraints purpose/mandatory/required contexts và nonempty handoff content.
- TUI09: create receipt lookup cùng request nhưng đảo key order bị TEAM_CONFLICT. Author canonicalize explicit fields
  và Choice keys; negative conflict thật giữ nguyên.
- TUI16: actual context text đổi trong taskSkills enrollment authority callback, draft JSON vẫn giống, create vẫn commit.
  Author thêm final composed taskSkills.inspect/route assert trong transaction. Before16cases15PASS/1FAIL;
  after16/16PASS, guard rollback giữ run absent. Source này không được coi native/provider/OS validation.
- Accept port hiện nhận delivery đã bỏ expectedReadback. QA dựng readback từ payload và assert không có answer-key property.
- Reject contract: receipt và block admission;3reject cần owner. Không tự route correction hoặc dispatch producer.
  QA-failed→Devfix→QAretest là tuyến core riêng. Không gộp thành wholePhase9 rejection-routing PASS.

Focused cuối: qa-focused-after-source-fix.log16/16; global typecheck qa-typecheck-after-source-fix.log0exit.
Full regression/GUI/independent frozen qualification vẫn PENDING, chưa dùng số focused làm tổng nghiệm thu.
