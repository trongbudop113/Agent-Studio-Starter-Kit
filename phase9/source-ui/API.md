# Source UI — hợp đồng main/renderer

Chỉ cấu hình khi journal có opt-in sourceBundles/schema31, projectHost và sourceHost cùng journal. Default/managed composition không tự mở tính năng.

`SourceUiHost.drafts(projectId)` trả tối đa4draft đồng bộ, canonical requirements, approved source bundle input và requiredSourceIds. Owner/active project giữ theo window; selected files là snapshots qua main reader, không quét thư mục tùy ý. Main tự bổ sung implementation source của owner vào required set. Feature mapping phải dùng criterion có trong task và không mất target khi chọn subset.

| Channel/kind | Renderer gửi | Main xử lý |
|---|---|---|
| studio:source-read / catalog | requestId | Danh mục đã duyệt, required flags, goal/draft hash, trạng thái published |
| studio:source-read / preview | draftId, draftHash, sourceIds | Đọc lại grants/snapshots; text/hash/version/RO/mapping và planHash, không publish |
| studio:source-read / references | requestId | Published bundle cùng project; kiểm quyền/nội dung hiện tại trước status current |
| studio:source-write / publish | requestId, draftId, draftHash, sourceIds, planHash | Main frame/document check, native confirm, guard cuối transaction, append-only publish |

UI không gửi raw root path, file body/hash tùy ý, approvalRef hoặc target identity. Native dialog là local confirmation, chưa chứng thực danh tính owner.

Bundle body bổ sung optional UI marker `{requestId,operationHash,contextHash}` trong schema31 hiện hữu. Unique requestID theo owner được kiểm trong transaction; exact retry trả historical receipt, khác payload bị conflict. Lookup không đọc lại snapshot/renew authority nhưng vẫn cần quyền project của window. Admission của task mới luôn kiểm quyền/nội dung hiện tại; historical receipt không cấp quyền.

Team preview/create có optional `sourceBundle:{id,version,hash}`. Main kiểm published hash/owner/goal rồi thay project-structure facts cho tất cả role selections của run mới. Canonical request/planHash giữ exact bundle. Native await/final guard và TaskSkill admission kiểm lại. Run cũ không bị thay context/pin; không tự launch Agent.

Source không còn khả dụng giữ nguyên selection và khóa preview/create, kể cả goal/hash của catalog thay đổi. Người dùng phải chọn lại bundle hoặc chủ động chọn context draft. Không tự fallback khi quyền/nội dung drift.
