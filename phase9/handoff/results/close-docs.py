from pathlib import Path
import json
out=Path('phase9/handoff/results')
qa=json.loads((out/'qa-isolated-final/reproduction.json').read_text())
assert qa['status']=='PASS' and qa['sourceUnchangedAfterRun'] and qa['dependenciesUnchangedAfterRun']
assert qa['coverageAudit']['tests']==982 and qa['electronModes']==21 and qa['electronAssertions']==177
assert (out/'qa-isolated-final/final-audit.json').exists()
assert json.loads((out/'qa-isolated-final/final-audit.json').read_text())['status']=='PASS'
files=qa['copiedSourceFiles'];deps=len(qa['dependencies'])
check=json.loads((out/'qa-isolated-final/check/summary.json').read_text())
duration=next(r['durationMs']/1000 for r in check['records'] if r['id']=='tests')
summary=f'Developer/independent982Node và21mode/177Electron legacy regression PASS;{files}frozen files/{deps}dependency trees giữ nguyên. Explicit headless schema28, host-attested artifact/criteria/readback contract; chưa model-session comprehension, master component consumer consistency, handoffUI28 hoặc managed28 enablement. Whole9.2/Phase9 IN_PROGRESS; releaseBLOCKED/native+mergeOFF.'
p=Path('phase9/handoff/REPORT.md');s=p.read_text()
s=s.replace('Trạng thái: đang chốt kiểm thử cuối và QA độc lập; chưa nghiệm thu toàn9.2 hoặc Phase9.', '**9.2B SCOPED_COMPLETE** sau QA độc lập H01–H08; chưa nghiệm thu toàn9.2 hoặc Phase9.')
s=s.replace('Independent clean-copy còn chờ kết quả.',f'Independent clean-copy đạt982/982Node,16focused nằm trong982,21legacy GUI/177checks;{files}source/config/driver và{deps}installed pinned dependency trees giữ nguyên hash/size/mode/link. Exact121test-file coverage/disjoint2shards, aggregate{duration:.3f}s, caps/concurrency giữ nguyên. Dependency copy không cold npm ci hoặc publisher-signature verification.')
s=s.replace('H01–H08 tại [plan](PLAN.md). Báo cáo QA độc lập và checkpoint chỉ chốt sau khi đủ bằng chứng.', 'H01–H08 tại [plan](PLAN.md) và [QA độc lập](QA-REPORT.md), final-audit.json PASS. Evidence final: results/developer-final/check/, developer-electron-final/ và qa-isolated-final/. [Checkpoint](results/checkpoint.json) giữ exact hashes và parent9.2A; historical checkpoints không sửa.')
s+='''
## Chốt mốc và bước tiếp theo

Không blocker trong scope headless contract đã kiểm. Whole9.2/Phase9 vẫn IN_PROGRESS: tiếp tục master component/complete consumer impact và consistency verifier; sau đó report từng Agent/tổng hợp owner/UI9.3 và E2E9.4. Actual restricted-session readback, provider/OS/credential/supervisor/owner, managed rollout và signing/notarization/release giữ gate riêng; inherited CLI availability findings không được coi đã giải quyết bởi regression PASS.

Changed code so parent9.2A: database index/team-routing/workflows và verified-handoff mới; shared SDK text-safety export với Studio alias giữ nguyên semantics; root helper/test và independent QA test. Exact10paths tại results/changed-code-files.txt. Plan/findings/report/QA/ADR025/status/changelog và reproducible evidence/checkpoint được cập nhật. Không install/network/real auth/sign/deploy/merge. Release BLOCKED; native và merge OFF.
'''
p.write_text(s)
p=Path('phase9/STATUS.md');s=p.read_text().replace('## Mốc hiện tại — 9.2A SCOPED_COMPLETE;9.2B chưa triển khai','## Mốc hiện tại — 9.2B SCOPED_COMPLETE headless')
s=s.replace('chưa provision Agent thật hoặc bật automatic Designer routing/master propagation/UI.','chưa provision Agent thật hoặc bật automatic dispatch/master propagation/UI.')
s=s.replace('Chưa có selector UI hoặc automatic Designer routing.','Chưa có selector UI; routing headless9.2A được cập nhật bên dưới.')
s=s.replace('Thứ tự còn lại:9.2 artifact/criteria/readback handoff, optional Designer/design review và component impact/consistency verification','Thứ tự còn lại:9.2 master component impact/consistency verification và actual restricted-session readback qualification')
s+='\n## 9.2B — Verified content/criteria/readback handoff\n\nNgày2026-12-09/ADR025. '+summary+' [Report](handoff/REPORT.md), [QA H01–H08](handoff/QA-REPORT.md), [checkpoint](handoff/results/checkpoint.json).\n\nVersioned full canonical criteria policy/fresh declaration, actual bounded scoped artifact materialization/host verifier, atomic source offer+finish, exact review bundle/actual branch recipient, durable accept/reject receipts và accepted compiled input/admission revalidation sau await. Không adopt active legacy run hoặc tự launch readback/business worker. Host phải kiểm actor/immutable version/read-only session; structured receipt không là proof model hiểu hoặc owner identity có chữ ký. Hai supplemental defects (pending-owner offer retry và orphan enrollment) có before/after evidence, không bỏ historical findings.\n'
p.write_text(s)
p=Path('phase9/PLAN.md');s=p.read_text();first=s.index('\n\n')
s=s[:first]+ '\n\nCập nhật2026-12-09: **9.2B SCOPED_COMPLETE headless contract**. '+summary+' [Report](handoff/REPORT.md), [QA](handoff/QA-REPORT.md), [checkpoint](handoff/results/checkpoint.json). Các mô tả chưa triển khai bên dưới giữ thời điểm kế hoạch/historical milestones; current status tại STATUS.md.'+s[first:];p.write_text(s)
p=Path('README.md');s=p.read_text()
s=s.replace('Yêu cầu/acceptance đã ghi nhận; chưa tạo Designer instance hoặc triển khai runtime cho extension này.','Headless context/skill selection và optional Designer routing/handoff đã được kiểm bằng synthetic configured host; chưa provision Agent thật, master propagation hoặc UI cho extension này.')
s=s.replace('Chưa mở selector UI hoặc Designer routing9.2.','Chưa mở selector UI; các mốc routing/handoff headless mới được cập nhật bên dưới.')
s=s.replace('9.2B kiểm nội dung/criteria/readback và consumer consistency còn tiếp tục;','Tại checkpoint9.2A, kiểm nội dung/criteria/readback và consumer consistency chưa nghiệm thu;')
marker='## Current implementation'
pos=s.index(marker)
s=s[:pos]+'**Phase9.2B verified handoff SCOPED_COMPLETE** ngày2026-12-09. '+summary+' [Report](phase9/handoff/REPORT.md), [QA](phase9/handoff/QA-REPORT.md), [checkpoint](phase9/handoff/results/checkpoint.json).\n\n'+s[pos:];p.write_text(s)
p=Path('CHANGELOG.md');s=p.read_text().replace('# Changelog\n','# Changelog\n\n## 2026-12-09 — Phase9.2B verified handoff headless\n\n'+summary+' Versioned criteria policy, actual bounded artifact/host verifier, atomic offer+finish, branch-bound readback receipts and admission input. Pending-owner retry and orphan enrollment fixed with before/after evidence. See phase9/handoff/REPORT.md and QA-REPORT.md.\n',1);p.write_text(s)
p=Path('DECISIONS.md');s=p.read_text()+'\n### ADR025 — Scoped evidence\n\nIndependent reviewer phase92b_qa chốt H01–H08 PASS. '+summary+' Evidence/parent-linked checkpoint tại phase9/handoff/. Không gọi structured host attestation là model đã đọc/hiểu; consumer consistency, actual restricted-session qualification và whole-phase acceptance còn gate riêng.\n';p.write_text(s)
p=Path('phase9/handoff/FINDINGS.md');s=p.read_text()+f'\n## Final frozen qualification\n\nRoot982/982Node,21legacy GUI/177checks PASS; independent982/982Node,16focused và21legacy GUI/177checks PASS, aggregate{duration:.3f}s. Exact121test-file disjoint coverage,2sequential shards/concurrency4/90s mỗi shard/tổng180s. {files}source/config/driver và{deps}copied installed dependency trees không đổi; không cold npm ci hoặc provider/OS/semantic proof. Independent H01–H08 scoped PASS; toàn9.2/Phase9 chưa đóng.\n';p.write_text(s)
print(summary)
