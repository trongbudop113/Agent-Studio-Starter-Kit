from pathlib import Path
import json,hashlib,datetime
base=Path('phase9/report-ui');out=base/'results/qa-isolated-final';d=json.loads((out/'reproduction.json').read_text());review=json.loads((out/'visual-review.json').read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert d['status']=='PASS' and d['sourceUnchangedAfterRun'] and d['originalSourcesUnchanged'] and d['dependenciesUnchangedAfterRun'] and d['qualificationAmendments']==[]
assert d['coverageAudit']['tests']==1059 and d['coverageAudit']['files']==128 and d['focusedReports']['tests']==d['focusedReports']['pass']==16
assert d['electronModes']==21 and d['electronAssertions']==177 and d['reportDesktopAssertions']==13
assert d['consumerMatrix']['passed']==40 and d['consumerMatrix']['notApplicable']==8 and d['consumerPixelAudit']['cells']==40 and d['consumerPixelAudit']['rawTiles']==56
assert review['status']=='PASS' and all(sha(Path(p))==h for p,h in review['imageHashes'].items())
supp=json.loads((out/'supplemental-visual/summary.json').read_text());assert supp['status']=='PASS' and len(supp['records'])==3 and all(r['view']['padding']==r['view']['detailPadding']=='16px' for r in supp['records'])
check=json.loads((out/'check/summary.json').read_text());duration=check['records'][-1]['durationMs']/1000;files=d['copiedSourceFiles'];deps=len(d['dependencies'])
retry_note='''
Trong fresh final copy, first legacy pass dừng ở operator do Electron50s timeout sau13modes đã đạt. FirstPNG có,
nhưng chưa có stage log nên nguyên nhân/stage chính xác UNKNOWN. QA-only logging diagnostic với fixture mới
đạt8/8, hai actual two-rAF screenshots hoàn tất và visible/focused tại các stage; điều này không chứng minh
nguyên nhân timeout gốc. Sau đó đúng một lượt retest TOÀN21legacy modes với source/producer/cap/assertions
nguyên vẹn và fixture mới đã đạt177checks; rồi mới chạy13reports/supplemental/matrix. Node1059 được giữ vì
mọi input hash không đổi. Firstfailure, diagnostic và commandHistory đều giữ; không gọi đây first-pass success
hoặc tuyên bố đã sửa mọi GUI/environment flake. Xem reproduction-before-operator-retest.json,
electron-before-operator-retest/ và ../qa-operator-diag/.
''' if d.get('boundedLegacyRetest') else ''
report=f'''# QA độc lập — Phase 9.3B reports API / IPC / UI

Ngày 2026-12-11 (Asia/Saigon), reviewer `/root/phase93b_qa`.
**Verdict: PASS — U01–U08 trong phạm vi đọc báo cáo được mô tả bên dưới.**
Release BLOCKED; native/merge OFF. Không đóng toàn bộ9.3 hoặc Phase9.

## Phạm vi

Project-bound read service trên explicit schema29, Agent/run index và exact detail, owner summary, sandbox
preload/main IPC cố định và một ReportsView dùng chung tại Task, Agent registry, Office. Không publish,
execute command metadata, dispatch hoặc approval/merge từ renderer. Narrative/role references là Agent claims;
publication evidence, current verification, terminal output và unsigned owner record được trình bày riêng.
Không tự nâng default22/dev25/managed lên29.

## U01–U08

| ID | Bằng chứng | Trạng thái |
|---|---|---|
| U01 | RUI01–02 strict request/getters/IDs/unsupported operations/UTF8, invalid request không gọi transport | PASS |
| U02 | RUI03–05 actual admitted worker, exact project/run/Agent/execution/version/hash; existing foreign run bị chặn | PASS |
| U03 | RUI08–12 correlation/cursor/scope/getter/cycle/oversize, role/pins/test contradictions;22immutableversions phân trang | PASS |
| U04 | RUI06–07 actual root replacement/during-read authority drift; RUI16 report authority mặc định deny | PASS |
| U05 | RUI13 fixed sender/main frame/URL/wire bounds; actual preload không Node/publish, read-only reports bridge | PASS scoped |
| U06 | RUI10–12/15 unavailable evidence BLOCKED, auth terminal-only/NOT_RUN, historical receipt không overwrite | PASS scoped |
| U07 | Actual13 report GUI checks trên3consumers: keyboard/focus, refresh, late Agent response, stale16s, errors, empty, legacy unavailable, compact English; supplementary16px master/detail cả3 | PASS scoped |
| U08 | Fresh isolated build/helper/typecheck, complete1059Node,21legacyGUI177,13reports,4matrix40/8 và decoded pixel audit; source/deps frozen | PASS |

16 focused cases nằm trong1059, không cộng hai lần. Full default scripts/check1059/1059, exact128files/disjoint
sorted-modulo2shards540+519,0fail/cancel/skip/TODO. Aggregate{duration:.3f}s dưới180s; concurrency4 và cap90s mỗi shard
giữ nguyên. Fresh Chelper source/binary manifest và fresh renderer/preload build đạt.21legacy Electron modes/
177checks và13report checks đạt. Inherited AgentProgress regression4targets/40applicablePASS/8source-N/A,
40decodedPNG/56retainedtiles reconstruct đúng từng pixel. N/A là Registry operation không tồn tại trong source,
không phải approved production exception hoặc report-policy waiver.

{retry_note}
Fresh final qualification giữ nguyên SHA256/size/mode của{files}source/config/QA-driver files và30installed pinned
dependency trees (file/mode/link) từ đầu tới cuối ở repo và isolatedcopy. `sourceUnchangedAfterRun=true`, không
amendment trong final run. Dependencies được copy từ installation đã có; không cold npm ci, download hay publisher
signature qualification mới. Phạm vi matrix là sibling AgentProgress regression, không phải reportUI pixel certification.

## Lỗi đã phát hiện và lịch sử

Initial focused14cases chỉ12PASS/2FAIL: Agent index SQL dùng cột `s.agent_id` không tồn tại; parent sửa đọc
immutable workflow_steps body_json và giữ source/hash/current verification guards. After-fix16/16 đạt.

First full qualification có1059Node/177legacy/13report checks đạt, nhưng independent visual review từ QA-only
supplemental captures phát hiện master padding sai: Registry20px/detail20px, Office18px/detail18px, Task16px/
detail16px. Computed-style probe xác nhận lỗi specificity thật; qualification bị chặn, không suy functional PASS
thành design consistency PASS. Parent sửa selector master/detail, consistent button margin/focus. Root còn tái hiện
close-after-parent-refresh mất focus BODY, sửa lookup exact report hash/fallback refresh. Assertions được bổ sung;
không sửa approval/style requirements hoặc hạ cap để qua.

Toàn bộ first attempt và original staged5legacyexpected-method changes được giữ tại
results/qa-before-master-padding-fix,297nonprivatefiles đối chiếu hash. Những5changes chỉ thêm `readReports`
vào các expected preload arrays; original all-source assertion FAIL và original manifests đều giữ. Fresh final
copy đã chứa cả5changes và product CSS/focus fixes ngay từ đầu; final không sử dụng staged waiver hoặc giữ
PASS cũ cho current source. Root setup/inventory/legacy producer failures và QA probe quote syntax setup failure
cũng được ghi trong [findings](FINDINGS.md) và [QA findings](results/qa-findings.md).

## Visual review

Đã xem trực tiếp{len(review['imageHashes'])}ảnh final: Registry/Office/Task shared master thực sự nằm trong viewport,
report detail literal script text, current artifact drift, compact English, empty và legacy unavailable. Titles,
identity/hash wrapping, borders và source badges đọc được; summary QA verified/owner pending và unavailable/blocked
khác nhau rõ. Actual computed master/detail padding16px cho cả3consumers; report GUI còn kiểm button margin0px và
keyboard focus, không chỉ nhìn screenshot. Một số ảnh trạng thái của functional harness giữ scroll cũ không
đủ chứng minh report visible; QA-only supplemental drivers scroll actual component, kiểm geometry và capture riêng,
không sửa frozen product/test producer để tạo visual proof. Không gọi đây full WCAG/toàn bộ ứng dụng/allOS certification.

## Giới hạn và chốt

Trusted main authorize/readers/verifiers phải enforce principal/project/immutable evidence ngoài model. Metadata/
references không tự chứng minh business/design semantics, model comprehension, signed owner/Git hoặc worker liveness.
Selector/handoff mutation UI, report-dependent mandatory control, runtime consistency enrollment, managed29 migration/
rollback và real provider/readback/OS/supervisor/owner/signing/notarization giữ gate riêng. Không network/install/auth
thật/sign/deploy/merge trong QA. Không có lỗi chức năng còn tái hiện trong scope U01–U08; nguyên nhân operator timeout đầu tiên chưa xác định.

[Final reproduction](results/qa-isolated-final/reproduction.json), [final audit](results/qa-isolated-final/final-audit.json),
[visual review](results/qa-isolated-final/visual-review.json). Checkpoint cần readonly audit sau parent đóng source/evidence;
QA này không tự bật release/native/merge hoặc đóng wholePhase9.
'''
(base/'QA-REPORT.md').write_text(report)
audit={'status':'PASS','recordedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'/root/phase93b_qa','scope':'Read-only reports API/IPC/shared UI with actual16px master/detail on3consumers; no managed29/wholePhase9 claim','reproductionSha256':sha(out/'reproduction.json'),'qaReportSha256':sha(base/'QA-REPORT.md'),'visualReviewSha256':sha(out/'visual-review.json'),'nodeTests':1059,'testFiles':128,'focusedReports':16,'focusedIncludedInFull':True,'electronModes':21,'electronAssertions':177,'reportDesktopAssertions':13,'supplementalVisibleConsumers':3,'supplementalStateCaptures':2,'inspectedImages':len(review['imageHashes']),'sourceFiles':files,'dependencyTrees':deps,'originalSourcesUnchanged':True,'runtimeAndNodeTestsUnchanged':True,'sourceUnchangedAfterRun':True,'dependenciesUnchangedAfterRun':True,'qualificationAmendments':[],'boundedLegacyRetest':d.get('boundedLegacyRetest'),'masterPadding':'16px','detailPadding':'16px','consumerMatrix':{'targets':4,'passed':40,'notApplicable':8,'decodedPngs':40,'retainedTiles':56,'composedPixelsMatch':True},'release':'BLOCKED','native':False,'merge':False}
(out/'final-audit.json').write_text(json.dumps(audit,indent=2)+'\n');print(json.dumps(audit))
