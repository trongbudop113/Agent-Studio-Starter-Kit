# Phase9.6 — Giao diện sáng ấm và xử lý rejection trên UI

Ngày2026-12-12 (Asia/Saigon). **SCOPED_COMPLETE — UI sáng ấm và owner resolution local đã kiểm chứng.** Whole Phase9 vẫn IN_PROGRESS.

## Thay đổi giao diện

Theo yêu cầu owner, chuyển baseline dark sang sáng ám vàng nhẹ. Một bộ semantic tokens trong style.css áp dụng xuyên các màn hình, form, bảng, status, Reports, AgentProgress, Team controls và sàn phòng pixel. Không phủ filter hoặc đặt palette riêng từng consumer. BrowserWindow cũng có nền ngà trước khi CSS tải.

| Thành phần | Màu chung |
|---|---|
| Canvas | #f5f0e3 — ngà ấm |
| Surface | #fffaf0 — trắng kem |
| Sidebar | #eae0ca |
| Chữ chính / phụ | #302c24 / #655d4e |
| Accent / focus | #285d50 / #385c90 |

Giữ layout, typography và nhân vật pixel. Màu warning/error/success riêng để dễ nhận diện trạng thái. Masters AgentProgress/Reports/Team version2; current matrix dùng light targets. Evidence dark cũ giữ nguyên, không đổi tên thành chứng nhận light.

## Hoàn thiện handoff UI

Schema30 hiển thị reportReady, rejection đang chờ xử lý, lý do/attempts/action từ backend và khóa accept đúng. Owner chọn rework hoặc requirements-conflict theo graph được pin, nhập lý do, xác nhận qua native dialog. Backend trả đúng Agent nguồn/Analyst, giữ run/task/pins và bounded retries; không tự launch hoặc merge.

Dùng Team read/write channels hiện có, thêm strict resolve request. Renderer không gửi approvalRef hoặc target node tùy ý. Main kiểm project grant, document lifetime, receipt/delivery/revision và report gates; guard vẫn kiểm sau callback trước commit. Lưu receipt bền vững, same-ID retry sau mất ACK không lặp native confirmation hoặc advance. DTO buộc resolution hash khớp latest reject và chỉ cho action khi recipient/status phù hợp.

## Kiểm thử và QA

Developer và QA độc lập đạt 1.116 Node/134 tệp (556+560), gồm 1 ca developer và 11 ca QA mới trong tổng; GUI mỗi bên đạt 177 legacy + 13 Reports + 9 Team + 9 schema30 resolution = 208 checks. QA bổ sung light consumer matrix và 40 trạng thái shell/navigation. Release BLOCKED; native/merge OFF.

- Build/helper C/typecheck và full Node: PASS cả hai lượt, giữ concurrency4,90s/shard/180s tổng; không skip/cancel/TODO hoặc đổi cap.
- QA kiểm 492 input và 30 dependency trees ở repo/bản sao riêng: runtime/Node và dependency giữ nguyên. Một producer GUI được sửa riêng về ICC sau fullNode; original all-source-unchanged=false, final qualified mapping kiểm khớp và ma trận/pixel chạy lại, không đổi assertion hoặc cap.
- Actual Electron schema30: rejection khóa accept; owner cancel giữ revision; resolution về source không tạo worker; fresh readback; Analyst rerun→Designer→Developer→QA FAIL→fix→QA PASS với đủ7reports và owner gate. Test dùng fake provider/main-host, không tài khoản thật.
- Node độc lập11ca: payload injection/canonical, DTO flags/hash, report pending, project grant/delivery/action drift, aborted final guard, schema29 unavailable, native cancel/duplicate/navigation, ACK same-ID/conflicting retry và requirements-conflict qua Analyst/Designer.
- Light AgentProgress ở Office/Registry:4targets,40 applicable PASS/8 source-N/A, retained PNG/tile pixel audit PASS. Không suy thành mọi app/state/runtime consistency đã được enroll.
- 40 ảnh navigation/shell vi/en desktop/compact: nền light/ngà, không horizontal overflow; minimum sampled enabled leaf-text contrast 4.959:1. Fixture default22 không có projectHost nên gồm safe read-error states; chỉ chứng nhận shell/error-state palette, không populated business branches. GUI/matrix riêng kiểm các panel có dữ liệu.
- Pixel audit ban đầu phát hiện682pixel lệch tối đa1channel do retained tile có ICC profile, composite không có. Giữ PNG/log gốc; producer ghép từ pixel giải mã của chính PNG lưu lại, rerun4targets và auditor vẫn so tuyệt đối. Đây là tooling amendment, không sửa CSS/runtime hoặc dùng tolerance.
- Root và QA xem ảnh renderer thực tế. [Ảnh lựa chọn skill](results/developer-resolution-final/skill-preview.png), [UI rejection](results/developer-resolution-final/rejected-handoff.png).

Các lỗi fixture trước freeze giữ ở [findings](FINDINGS.md): negative theme cũ sau đổi baseline, expected reject receipt trên corrected offer mới chưa có decision. Giữ qualification trước budget-fix riêng: QA tái hiện per-offer reject3lần rồi rework bị kẹt readback; sửa về paused-owner khi per-offer3 hoặc run-wide3, native dialog nêu outcome. Chạy lại fresh qualification trên mã cuối. Không giảm cap hoặc bỏ test. Không claim full WCAG, mọi trạng thái ẩn hoặc tác dụng y tế từ palette/contrast checks.

## Rủi ro và phần còn lại

Không còn blocker trong phạm vi local đã kiểm. Theme là baseline mới của workspace/build; UI owner resolution chỉ mở với host schema30 đã cấu hình, default/managed không tự nâng. Native confirmation/approvalRef là host attestation, không signed owner identity; readback không chứng minh model comprehension hoặc OS isolation.

Còn tổng kết wholePhase9/broader solo/recovery/custom flows, runtime consistency enrollment; managed30 migration/backup/update/rollback và các gate thật provider/readback/credential/supervisor/owner/Git/ký/notarization/release. Dependency là bản cài đã pin được copy và đối chiếu metadata, không cold npmci hoặc kiểm chữ ký publisher mới. Không install/network/auth thật/sign/deploy/commit/merge.

[Kế hoạch](PLAN.md) · [API UI](API.md) · [Findings](FINDINGS.md) · [QA độc lập](QA-REPORT.md) · [Checkpoint](results/checkpoint.json) · [Tệp thay đổi](results/changed-code-files.txt).
**Release BLOCKED; native/merge OFF.**
