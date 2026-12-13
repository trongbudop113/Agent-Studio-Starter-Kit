from pathlib import Path
import json
out=Path('phase9/team-ui/results');q=json.loads((out/'qa-isolated-final/reproduction.json').read_text());audit=json.loads((out/'qa-isolated-final/final-audit.json').read_text())
assert q['status']==audit['status']=='PASS' and q['runtimeAndNodeTestsUnchanged'] and q['sourceMetadataVerifiedAfterAmendment'] and q['dependenciesUnchangedAfterRun']
assert q['sourceUnchangedAfterRun'] is False and len(q['qualificationAmendments'])==1
assert q['coverageAudit']['tests']==1084 and q['coverageAudit']['files']==130 and q['teamDesktopAssertions']==9 and q['reportDesktopAssertions']==13 and q['electronAssertions']==177
assert q['teamReadStateAssertions']==5 and len(q['supplementalVisual']['records'])==3 and q['consumerMatrix']['passed']==40 and q['consumerMatrix']['notApplicable']==8
assert q['consumerPixelAudit']['status']=='PASS' and q['supplementalDesignCorrection']['status']=='PASS'
files=q['copiedSourceFiles'];deps=len(q['dependencies']);tiles=q['consumerPixelAudit']['rawTiles']
def seconds(p):return next(r['durationMs']/1000 for r in json.loads(p.read_text())['records'] if r['id']=='tests')
dev=seconds(out/'developer-final/check/summary.json');qa=seconds(out/'qa-isolated-final/check/summary.json')
summary=f'Developer và QA độc lập đều đạt 1.084 kiểm thử Node (130 tệp; 538+546), 177 kiểm tra GUI cũ, 13 kiểm tra báo cáo và 9 kiểm tra UI team. QA bổ sung 5 nhóm trạng thái đọc, 3 consumer Reports, 4 mục tiêu AgentProgress/40 PASS/8 source-N/A và pixel audit 40 PNG/{tiles} tile. {files} input và {deps} cây dependency được đối chiếu; staged amendment chỉ đổi một producer chờ GUI, không đổi runtime/Node tests. Release BLOCKED; native/merge OFF.'
Path('phase9/team-ui/REPORT.md').write_text(f'''# Phase 9.4 — UI chọn skill, nhận/từ chối handoff và E2E đội Agent

Ngày 2026-12-12 (Asia/Saigon). **SCOPED_COMPLETE — UI và tích hợp local đã kiểm chứng.**
Whole Phase9 vẫn IN_PROGRESS; xem [ánh xạ acceptance và phần còn lại](COVERAGE-MAP.md).

## Kế hoạch đã thực hiện

Main cung cấp draft task và bộ skill được duyệt riêng cho từng role. UI chọn ID/option, xem preview của policy,
mandatory/optional, lý do chọn/bỏ, evaluation chưa đo và các context/version hashes. Native confirmation chốt fresh
run cùng enrollment bất biến; renderer không được đưa facts, quyền, policy hoặc Agent tùy ý. Run không tự launch.

UI handoff hiển thị goal/criteria và nội dung artifact đã đối chiếu hash cho đúng Agent. Accept yêu cầu main lấy
readback qua port chỉ đọc, không gửi expectedReadback cho port; kiểm actor/session/goal/criteria và revalidate sau await.
Reject ghi lý do, chặn admission; sau3 lần cần owner xử lý. Nút reject không tự reroute hoặc chạy correction worker.
Delivery tới owner được hiển thị review riêng, không giả Agent hoặc cấp quyền merge.

Create/decision có project/document/revision/hash guards và kiểm context bên trong transaction sau callback.
Receipt bền vững cho phép retry cùng requestID sau ACK mất/restart, không lặp dialog/readback/launch. Receipt lịch sử
không gia hạn xác minh artifact hay quyền admission hiện tại. ReadbackSession là metadata tùy chọn trong JSON hiện có;
không đổi DDL hoặc tự nâng schema. Default22/devsolo25/managed vẫn không mở tính năng; QA dùng host schema29 rõ ràng.

## Kết quả kiểm thử

{summary}

| Nhóm | Developer | QA độc lập |
|---|---|---|
| Build/helper C/typecheck | PASS | PASS |
| Node1.084 /130files | PASS, {dev:.3f}s | PASS, {qa:.3f}s |
| Legacy21modes | 177 PASS | 177 PASS |
| Reports UI | 13 PASS | 13 PASS |
| Team UI | 9 PASS | 9 PASS |
| Team read states | Qua checks chính | 5 nhóm PASS, ảnh riêng |
| Reports master | Qua regression | 3 consumer PASS |
| AgentProgress matrix | Legacy regression | 40 PASS/8 source-N/A,40PNG/{tiles}tile khớp pixel |
| Requirements-conflict correction | 8step/8report PASS | 8step/8report PASS riêng |

9 kiểm thử Node mới của developer và16 QA nằm trong tổng1.084, không cộng lặp. Các supplemental/ảnh và lượt chụp lại
không cộng vào199 kiểm tra GUI. Giữ concurrency4,90s/shard/180s tổng Node và50s mỗi GUI mode.

E2E qua actual fake provider/core/journal gồm team3/team4, Designer join/skip, QA fail→Dev fix→QA retest và lần lỗiQA
thứ3 dừng owner; ACK/reopen, quota/auth/cancel giữ binding/Agent và không tự gọi người tiếp theo. Supplemental
requirements-conflict đi QA→Analyst→reviewedDesigner→Dev→QA, giữ đủ8reports và mục tiêu ban đầu. Đây không phải
semantic comprehension hoặc provider/OS/owner qualification thật.

GUI kiểm source drift trong native confirmation, cancellation/duplicate, same-ID recovery với Promise ACK giữ thật,
reject chặn admission, wrong readback không commit, session receipt, owner gate, padding16px và compactEnglish.
Stale chờ16s thực; keyboard dùng Tab/Enter. Riêng deadline ACK UI120000ms được mapping150ms trong renderer fixture,
không claim đã chờ120s thực hoặc thay deadline production/main guard.

## Findings và bằng chứng trước/sau

QA tìm DTO coverage thiếu, request hash phụ thuộc thứ tự field, và stale context trong authority callback vẫn commit.
Đã sửa validation/canonicalization và revalidate context trong transaction. UI giữ lựa chọn hợp lệ qua refresh,
bỏ plan cũ, chặn unknown outcome bằng cùng requestID. Lifecycle Team/Review chia sẻ native subscriptions để giữ
đủ fences mà không tăng listener limit. [Chi tiết và log lỗi](FINDINGS.md).

Sau fullNode, một producer GUI được sửa điều kiện chờ: quan sát catalog IPC sau Enter và đợi preview enabled trước
click. Runtime/Node*.test không đổi; QA ghi rõ original source-unchanged=false, exact1 amendment và chạy toàn GUI
trên producer mới. Không coi lượt này là mọi source bất biến từ đầu. Ảnh parent có tên handoff từng chụp nhầm phần
create do selector first-match; QA giữ ảnh cũ và chụp lại đúng handoff/owner/compact, không dùng số check thay visual proof.

## Rủi ro, blocker và phần tiếp theo

Không còn blocker trong phạm vi UI/E2E local đã kiểm. Catalog/authority/readback là main-host contracts; readOnly flag
và native confirmation không là OS sandbox hoặc signed owner identity. Dependency là bản cài đã pin được copy và
đối chiếu metadata, không cold npmci hoặc kiểm chữ ký publisher mới. Không cài đặt, network/auth thật, sign/deploy/commit/merge.

Còn tổng kết P9-01–22; owner resolution sau reject và report-dependent mandatory workflow gates; broader solo/recovery/
custom flows, runtime consistency enrollment, managed migration/backup/update/rollback và các gate thật provider/
readback/credential/OS/supervisor/owner/Git/ký/notarization. Không bảo đảm tuyệt đối kết quả AI và không tự đặt level thresholds.

[Kế hoạch](PLAN.md) · [API](API.md) · [QA độc lập](QA-REPORT.md) · [Checkpoint](results/checkpoint.json)
· [32 tệp code/cấu hình thay đổi](results/changed-code-files.txt). Parent9.3B và evidence cũ giữ nguyên.
**Release bị chặn; native và merge tắt.**
''')
p=Path('phase9/STATUS.md');s=p.read_text().replace('## Mốc hiện tại — 9.3B SCOPED_COMPLETE reports UI','## Mốc hiện tại — 9.4 SCOPED_COMPLETE UI skill/handoff và E2E local');s=s.replace('Thứ tự còn lại:9.4 skill selection/handoff UI integration, report-dependent workflow gates, fullE2E/QA độc lập và remaining realqualifications.', 'Thứ tự còn lại: tổng kết acceptance P9-01–22/owner review; owner resolution sau reject, mandatory report-control integration và remaining managed/real qualification gates.');s+='\n## 9.4 — UI skill/handoff và E2E local\n\nNgày2026-12-12/ADR030. '+summary+' [Report](team-ui/REPORT.md), [QA](team-ui/QA-REPORT.md), [checkpoint](team-ui/results/checkpoint.json).\n\nApproved skill sets perrole →atomic fresh run pins; actual-recipient readback accept/reject +durable same-ID receipts. Fake-core3/4role/QArepair/thirdpause/quota/auth/cancel và correction8step đã kiểm. Reject không tự reroute; owner-null review riêng. WholePhase9 vẫn IN_PROGRESS; [coverage/remaining gates](team-ui/COVERAGE-MAP.md).\n';p.write_text(s)
p=Path('phase9/PLAN.md');s=p.read_text();at=s.index('\n');s=s[:at]+'\n\nCập nhật2026-12-12: **9.4 UI/E2E local SCOPED_COMPLETE**. '+summary+' [Report](team-ui/REPORT.md), [QA](team-ui/QA-REPORT.md), [checkpoint](team-ui/results/checkpoint.json), [P9-01–22](team-ui/COVERAGE-MAP.md). Không đóng wholePhase9 hoặc mở real/managed gates. Các mốc bên dưới giữ lịch sử.\n'+s[at:];p.write_text(s)
p=Path('README.md');s=p.read_text();at=s.index('\n## Current implementation');s=s[:at]+'\n**Phase9.4 skill/handoff UI và E2E local SCOPED_COMPLETE** ngày2026-12-12. '+summary+' [Report](phase9/team-ui/REPORT.md), [QA](phase9/team-ui/QA-REPORT.md), [checkpoint](phase9/team-ui/results/checkpoint.json). Host phải cấp approved drafts và readback port; không auto dispatch hoặc managed enablement. WholePhase9 còn [closing gates](phase9/team-ui/COVERAGE-MAP.md).\n'+s[at:];p.write_text(s)
p=Path('DECISIONS.md');p.write_text(p.read_text()+'''\n## ADR-030 — Main-owned skill selection và recipient-readback UI\n\n- Date:2026-12-12 (Asia/Saigon). Owner yêu cầu Phase9.4 UI chọnskill/nhận-từchối handoff/backend/E2E/QA, tiếp tục giữ releaseBLOCKED/native+mergeOFF.\n- Decision: renderer chỉ chọn approved per-role options; preview actual policy/context, native-confirm atomic fresh run pins. Handoff accept phải qua main readOnly recipient port (không answer key), reject chỉ ghi/chặn admission. Owner review riêng, không tự dispatch/reroute hoặc approve merge.\n- Persistence: không DDL/schema mới; optional readbackSession metadata; historical create/decision receipt lookup kiểm immutable links, không renew current authority/artifact verification. Canonical request và transaction guard sau callbacks.\n- Evidence: '''+summary+''' GUI-only readiness amendment có provenance trước/sau; original allsource unchanged=false, runtime/Node unchanged=true. [Report](phase9/team-ui/REPORT.md), [QA](phase9/team-ui/QA-REPORT.md).\n- Remaining: wholePhase9 P9-01–22 closing/owner resolution/report-dependent controls, managed rollout/runtime enrollment và realprovider/OS/supervisor/owner/Git/release gates. Không claim comprehension hoặc readOnly enforcement từ boolean/session metadata.\n''')
p=Path('CHANGELOG.md');s=p.read_text();at=s.index('\n');s=s[:at]+'\n\n## 2026-12-12 — Phase9.4 skill/handoff UI và E2E local\n\n'+summary+' Atomic choice pins, actual-recipient readback receipts/replay, native lifetime guards và shared Team controls. [Report](phase9/team-ui/REPORT.md).\n'+s[at:];p.write_text(s)
p=Path('docs/06-UI-UX-SPECIFICATION.md');p.write_text(p.read_text()+'''\n## Phase9.4 — Approved team controls\n\nTask UI chọn approved per-role skill sets với reasons/evaluation/context; native confirmation tạo fresh run, không tự launch. Task detail đọc actual bounded handoff artifacts/criteria, accept qua main recipient readback hoặc reject có lý do; owner-null review riêng. Unknown outcome giữ requestID, stale15s khóa action, refresh giữ lựa chọn hợp lệ, master16px/i18n/keyboard. [Contract](../apps/desktop/design-system/team.md), [report/QA](../phase9/team-ui/REPORT.md). Default/managed không tự mở; releaseBLOCKED/native+mergeOFF.\n''')
print(summary)
