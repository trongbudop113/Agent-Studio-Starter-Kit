from pathlib import Path
import json
base=Path('phase9/light-resolution');out=base/'results';dev=json.loads((out/'developer-final/summary.json').read_text());qa=json.loads((out/'qa-final/reproduction.json').read_text());assert dev['status']=='PASS' and dev['sourceUnchanged'] and qa['status']=='PASS' and qa['sourceUnchanged'] is False and qa['runtimeAndNodeTestsUnchanged'] and qa['finalQualifiedSourcesVerified'] and qa['dependenciesUnchanged']
assert qa['coverageAudit']['tests']==1116 and qa['coverageAudit']['files']==134 and qa['focused']['tests']==11
nav=qa['lightNavigation'];minimum=min(c['ratio'] for r in nav['records'] for c in r['metrics']['contrasts']);assert len(nav['records'])==40
summary='Developer và QA độc lập đạt 1.116 Node/134 tệp (556+560), gồm 1 ca developer và 11 ca QA mới trong tổng; GUI mỗi bên đạt 177 legacy + 13 Reports + 9 Team + 9 schema30 resolution = 208 checks. QA bổ sung light consumer matrix và 40 trạng thái shell/navigation. Release BLOCKED; native/merge OFF.'
report='''# Phase9.6 — Giao diện sáng ấm và xử lý rejection trên UI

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

'''+summary+'''

- Build/helper C/typecheck và full Node: PASS cả hai lượt, giữ concurrency4,90s/shard/180s tổng; không skip/cancel/TODO hoặc đổi cap.
- QA kiểm '''+str(qa['sourceFiles'])+''' input và '''+str(len(qa['dependencies']))+''' dependency trees ở repo/bản sao riêng: runtime/Node và dependency giữ nguyên. Một producer GUI được sửa riêng về ICC sau fullNode; original all-source-unchanged=false, final qualified mapping kiểm khớp và ma trận/pixel chạy lại, không đổi assertion hoặc cap.
- Actual Electron schema30: rejection khóa accept; owner cancel giữ revision; resolution về source không tạo worker; fresh readback; Analyst rerun→Designer→Developer→QA FAIL→fix→QA PASS với đủ7reports và owner gate. Test dùng fake provider/main-host, không tài khoản thật.
- Node độc lập11ca: payload injection/canonical, DTO flags/hash, report pending, project grant/delivery/action drift, aborted final guard, schema29 unavailable, native cancel/duplicate/navigation, ACK same-ID/conflicting retry và requirements-conflict qua Analyst/Designer.
- Light AgentProgress ở Office/Registry:4targets,40 applicable PASS/8 source-N/A, retained PNG/tile pixel audit PASS. Không suy thành mọi app/state/runtime consistency đã được enroll.
- 40 ảnh navigation/shell vi/en desktop/compact: nền light/ngà, không horizontal overflow; minimum sampled enabled leaf-text contrast '''+f'{minimum:.3f}'+''':1. Fixture default22 không có projectHost nên gồm safe read-error states; chỉ chứng nhận shell/error-state palette, không populated business branches. GUI/matrix riêng kiểm các panel có dữ liệu.
- Pixel audit ban đầu phát hiện682pixel lệch tối đa1channel do retained tile có ICC profile, composite không có. Giữ PNG/log gốc; producer ghép từ pixel giải mã của chính PNG lưu lại, rerun4targets và auditor vẫn so tuyệt đối. Đây là tooling amendment, không sửa CSS/runtime hoặc dùng tolerance.
- Root và QA xem ảnh renderer thực tế. [Ảnh lựa chọn skill](results/developer-resolution-final/skill-preview.png), [UI rejection](results/developer-resolution-final/rejected-handoff.png).

Các lỗi fixture trước freeze giữ ở [findings](FINDINGS.md): negative theme cũ sau đổi baseline, expected reject receipt trên corrected offer mới chưa có decision. Giữ qualification trước budget-fix riêng: QA tái hiện per-offer reject3lần rồi rework bị kẹt readback; sửa về paused-owner khi per-offer3 hoặc run-wide3, native dialog nêu outcome. Chạy lại fresh qualification trên mã cuối. Không giảm cap hoặc bỏ test. Không claim full WCAG, mọi trạng thái ẩn hoặc tác dụng y tế từ palette/contrast checks.

## Rủi ro và phần còn lại

Không còn blocker trong phạm vi local đã kiểm. Theme là baseline mới của workspace/build; UI owner resolution chỉ mở với host schema30 đã cấu hình, default/managed không tự nâng. Native confirmation/approvalRef là host attestation, không signed owner identity; readback không chứng minh model comprehension hoặc OS isolation.

Còn tổng kết wholePhase9/broader solo/recovery/custom flows, runtime consistency enrollment; managed30 migration/backup/update/rollback và các gate thật provider/readback/credential/supervisor/owner/Git/ký/notarization/release. Dependency là bản cài đã pin được copy và đối chiếu metadata, không cold npmci hoặc kiểm chữ ký publisher mới. Không install/network/auth thật/sign/deploy/commit/merge.

[Kế hoạch](PLAN.md) · [API UI](API.md) · [Findings](FINDINGS.md) · [QA độc lập](QA-REPORT.md) · [Checkpoint](results/checkpoint.json) · [Tệp thay đổi](results/changed-code-files.txt).
**Release BLOCKED; native/merge OFF.**
'''
(base/'REPORT.md').write_text(report)
sections=[('README.md','## Phase9.6 — UI sáng ấm và owner resolution','\n\n## Phase9.6 — UI sáng ấm và owner resolution\n\n'+summary+' Semantic tokens nền ngà xuyên màn hình; strict native-confirm resolution UI và report-aware flags. [Report](phase9/light-resolution/REPORT.md), [QA](phase9/light-resolution/QA-REPORT.md). Không tự mở managed30 hoặc đóng wholePhase9.\n'),('phase9/STATUS.md','## 9.6 —','\n\n## 9.6 — UI sáng ấm và owner resolution\n\n'+summary+' [Report](light-resolution/REPORT.md), [QA](light-resolution/QA-REPORT.md), [checkpoint](light-resolution/results/checkpoint.json). Theme baseline mới theo owner; owner resolution UI chỉ host schema30 cấu hình. WholePhase9 IN_PROGRESS; managed/runtime/real gates giữ riêng. Các mốc dưới đây là lịch sử.\n'),('phase9/PLAN.md','## Cập nhật 9.6','\n\n## Cập nhật 9.6 ngày2026-12-12\n\n'+summary+' [UI sáng ấm và operator resolution](light-resolution/REPORT.md) SCOPED_COMPLETE local. WholePhase9 còn broader-flow/managed/runtime/real gates; không mở native/merge/release.\n'),('DECISIONS.md','ADR-032','\n\n## ADR-032 — Owner-approved warm light theme và resolution UI\n\n- Date:2026-12-12 (Asia/Saigon). Owner yêu cầu tiếp tục hoàn thiện và chuyển sang tông sáng ám vàng nhẹ. Đây là explicit approval thay dark baseline.\n- Decision: shared semantic CSS tokens, ivory surfaces/dark warm text/focus/status; giữ layout và pixel identity, update mastersv2/current light matrix, giữ historical dark evidence. BrowserWindow cùng canvas trước render.\n- Resolution UI: strict kindresolve trên channels hiện có, exact rejection/delivery/revision +current project/document authority +native confirmation; không renderer approvalRef/target. Main transaction/ACK recovery kế thừa9.5; canAccept/report/resolution flags đúng, không tự dispatch.\n- Evidence: '+summary+' QA runtime/Node/deps unchanged, oneGUIproducer ICC amendment có provenance/finalqualifiedmapping; lightmatrix/pixel và40nav/safe-error palette checks chỉ phạm vi khai báo, không full WCAG/all-state/health outcome. [Report](phase9/light-resolution/REPORT.md), [QA](phase9/light-resolution/QA-REPORT.md).\n- Boundaries: UI resolution chỉ configured schema30; default/managed chưa mở. WholePhase9 IN_PROGRESS; inherited runtime/provider/OS/signedowner/Git/signing/release gates còn riêng. Không install/network/auth thật/sign/deploy/commit/merge.\n'),('CHANGELOG.md','## 2026-12-12 — Phase9.6','\n\n## 2026-12-12 — Phase9.6 warm light và resolution UI\n\n'+summary+' Shared ivory palette, mastersv2 và owner handoff resolution. [Report](phase9/light-resolution/REPORT.md).\n')]
for filename,marker,section in sections:
 p=Path(filename);s=p.read_text();assert marker not in s,filename+' alreadyclosed'
 if filename in ['phase9/STATUS.md','phase9/PLAN.md','CHANGELOG.md']:
  i=s.index('\n');s=s[:i]+section+'\n'+s[i:]
 else:s+=section
 p.write_text(s)
print(summary)
