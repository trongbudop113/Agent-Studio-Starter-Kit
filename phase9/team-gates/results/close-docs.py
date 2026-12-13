from pathlib import Path
import json
base=Path('phase9/team-gates');out=base/'results';dev=json.loads((out/'developer-final/summary.json').read_text());qa=json.loads((out/'qa-final/reproduction.json').read_text());assert dev['status']=='PASS' and dev['sourceUnchanged'] and qa['status']=='PASS' and qa['sourceUnchanged'] and qa['dependenciesUnchanged']
assert qa['coverageAudit']['tests']==1104 and qa['coverageAudit']['files']==132 and qa['focused']['tests']==17
summary='Developer và QA độc lập đạt 1.104 kiểm thử Node/132 tệp (565+539), gồm 3 ca developer và 17 ca QA mới; hồi quy GUI mỗi bên đạt 177 legacy + 13 Reports + 9 Team. Gate mới chỉ mở ở schema30 qua cấu hình main; default/managed chưa bật. Release BLOCKED; native/merge OFF.'
report='''# Phase 9.5 — Xử lý từ chối bàn giao và báo cáo bắt buộc

Ngày 2026-12-12 (Asia/Saigon). **SCOPED_COMPLETE: backend và API main/operator đã kiểm chứng local.** Phase9 vẫn IN_PROGRESS.

## Kết quả triển khai

Handoff đã reject phải có resolution được host cho phép trên đúng receipt/revision/delivery. Lệnh rework trả đúng Agent nguồn; requirements-conflict quay về Analyst theo graph đã pin, rồi đi lại các bước review/Designer cần thiết. Giữ nguyên run, task, mục tiêu, workflow, thành viên và skill pins. Agent nguồn nhận lý do từ chối và audit xử lý trong context như dữ liệu không tin cậy.

Resolution là transaction append-only cùng revision/event. Retry đúng requestID sau restart trả receipt cũ, không advance hoặc launch lần nữa. Lần xử lý thứ ba của cả run dừng owner; bộ đếm QA/retry không reset. Lệnh kiểm lại quyền, report, artifact, revision và receipt sau callback/guard; lệch thì rollback. Không tự dispatch, đổi Agent/account hoặc tạo run mới để né giới hạn.

Report mới nhất của mọi completed source phải tồn tại, có role evidence, verified test evidence, cleanup và không pending side effects. Completed+pending, QA narrativeFAIL, thiếu/đổi/sai evidence chặn accept, review, planning và execution admission. Report FAIL/BLOCKED vẫn giữ nguyên khi source khai báo tuyến correction; không ép lịch sử lỗi thành PASS. Hash toàn chuỗi latest reports gắn vào delivery, nên đổi report khiến acceptance/input cũ mất hiệu lực.

Offer/finish vẫn lưu kết quả/cursor nguồn trước report để tránh vòng phụ thuộc khi công bố bằng chứng. Đây là trạng thái lưu trữ; không cấp quyền review hoặc chạy bước kinh doanh kế tiếp. Quota/auth/cancel vẫn lưu terminal pause được khi thiếu report.

Schema30 chỉ opt-in trên nền reports29. Gate enrollment nằm trong exact fresh route creation transaction, revision0 và chưa có step; callback cũng phải giữ snapshot đúng. Legacy run không tự adopt. Bỏ handoff policy ở schema30 bị chặn và rollback creation.

## Kiểm thử và QA

'''+summary+'''

- Build, helper C và typecheck: PASS ở cả hai lượt.
- Mã runtime/test giữ nguyên trong qualification cuối; QA kiểm '''+str(qa['sourceFiles'])+''' input và '''+str(len(qa['dependencies']))+''' cây dependency ở repo/bản sao riêng.
- Core/journal fake-provider: team4roles, QA FAIL→Developer fix→retest; reject→source rework, Developer reject→Analyst→reviewed Designer; fresh report/readback; third-resolution owner pause.
- Negative/persistence: report thiếu/pending, latest QA FAIL, history report version đổi, quyền bị từ chối, stale receipt/revision, callback/guard drift, restart và exact-ID retry; legacy enrollment/no-policy bypass; quota/auth/cancel pause.
- 199 GUI checks là hồi quy tương thích hiện có (schema29). Không suy chúng thành UI resolution/schema30 E2E hoặc visual qualification mới.

Lượt full đầu của QA độc lập timeout ở shard1 trong khi số đo UTC/Node/Python không thống nhất; nguyên nhân chưa được chứng minh. Giữ nguyên evidence tại results/qa-initial-timeout, chạy lại cùng input/dependency hash khi rootGUI dừng, không tăng concurrency/cap hoặc bỏ test. Lượt cuối PASS mới dùng để chốt. Các lỗi fixture/nested transaction trước đó giữ tại [findings](FINDINGS.md).

## Giới hạn và phần tiếp theo

Đây là API main/operator, chưa có nút/channel UI để owner resolution. UI Team hiện có thể còn hiện canAccept sau reject; backend chặn accept và yêu cầu operator resolution. Không gọi đây là self-service UI đã hoàn thiện. Triển khai nút xử lý và phản ánh affordance schema30 là phần UI tiếp theo.

Authority/reader/verifier là trusted-host contracts; approvalRef không tự chứng minh signed owner, readback không chứng minh model comprehension hoặc OS sandbox. Còn managed migration/backup/update/rollback30, broader solo/recovery/custom flows, runtime consistency enrollment và real provider/readback/credential/supervisor/owner/Git/ký/notarization/release gates. Dependency được copy/đối chiếu hash/metadata của bản cài đã pin, không cold npmci hoặc publisher-signature proof mới.

Không install/network/auth thật/sign/deploy/commit/merge. Parent9.4 checkpoint và evidence cũ giữ nguyên. **Release BLOCKED; native/merge OFF.**

[Kế hoạch](PLAN.md) · [API](API.md) · [QA độc lập](QA-REPORT.md) · [Checkpoint](results/checkpoint.json) · [11 tệp code/test thay đổi](results/changed-code-files.txt).
'''
(base/'REPORT.md').write_text(report)
for filename,section in [('README.md','\n## Phase9.5 — Gate bàn giao/báo cáo local\n\n'+summary+' [Báo cáo](phase9/team-gates/REPORT.md), [QA](phase9/team-gates/QA-REPORT.md). Main/operator API; chưa có self-service resolution UI. Phase9 vẫn IN_PROGRESS.\n'),('phase9/STATUS.md','\n## 9.5 — Main/operator correction và mandatory reports\n\n'+summary+' [Report](team-gates/REPORT.md), [QA](team-gates/QA-REPORT.md), [checkpoint](team-gates/results/checkpoint.json). Exact rejection resolution, same-run correction/review, run-wide3budget, latest report/history verification và delivery pins. UI resolution/managed rollout và các real gates còn riêng; không đóng Phase9.\n'),('phase9/PLAN.md','\n## Cập nhật 9.5 ngày2026-12-12\n\n'+summary+' Mốc main/operator API SCOPED_COMPLETE; [report và phần còn lại](team-gates/REPORT.md). Không chốt wholePhase9 hoặc mở managed/release/native/merge.\n'),('DECISIONS.md','\n## ADR-031 — Rejected-handoff correction và mandatory reports\n\n- Date:2026-12-12 (Asia/Saigon). Owner yêu cầu xử lý sau reject, báo cáo bắt buộc trước workflow tiếp tục và QA độc lập.\n- Decision: opt-in schema30, atomic fresh route enrollment; exact owner-authorized receipt/revision resolution về source/Analyst theo pinned graph, run-wide3attempt owner pause, counters giữ nguyên; context mang reason/audit. Không auto dispatch/newrun/account rotation hoặc sửa requirements.\n- Progression: archive offer/finish trước report để không circular; review/accept/plan/admit kiểm latest reports toàn completed history và current evidence/cleanup/pending. Report FAIL chỉ dùng declared correction; hash history làm readback/input cũ vô hiệu. Final authority/guard drift rollback; receipt durable/idempotent.\n- Evidence: '+summary+' Initial independent timeout/clock discrepancy giữ nguyên, final exact-input retry PASS dưới unchangedcaps; không khẳng định root cause. [Report](phase9/team-gates/REPORT.md), [QA](phase9/team-gates/QA-REPORT.md).\n- Boundaries: main/operator API, UI canAccept affordance/resolution controls còn tiếp; default/managed không tự mở30 hoặc adopt legacy run. WholePhase9 IN_PROGRESS; inherited real provider/model/OS/signedowner/Git/release gates còn riêng.\n'),('CHANGELOG.md','\n## 2026-12-12 — Phase9.5 correction và report gates\n\n'+summary+' [Report](phase9/team-gates/REPORT.md). API operator có persistence/retry và bounded correction; chưa thêm resolution UI.\n')]:
 p=Path(filename);marker='ADR-031' if filename=='DECISIONS.md' else ('## 9.5 —' if filename=='phase9/STATUS.md' else '## Cập nhật 9.5' if filename=='phase9/PLAN.md' else '## Phase9.5' if filename=='README.md' else '## 2026-12-12 — Phase9.5')
 assert marker not in p.read_text(),filename+' alreadyclosed'
 s=p.read_text()
 if filename in ['phase9/STATUS.md','phase9/PLAN.md','CHANGELOG.md']:
  at=s.index('\n');s=s[:at]+'\n'+section+'\n'+s[at:]
 else:s+=section
 p.write_text(s)
print(summary)
