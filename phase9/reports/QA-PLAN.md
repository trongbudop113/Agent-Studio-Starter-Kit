# QA độc lập — Phase9.3A Agent reports / owner summary

Reviewer `/root/phase93_qa`, ngày2026-12-10 (Asia/Saigon).
Trạng thái PLANNED; chưa có verdict. Scope backend opt-in reports, chưa reportUI/fullPhase9.
Release BLOCKED; native/merge OFF. Không network/install/auth thật/sign/deploy/merge.

## Acceptance R01–R08

| ID | Kiểm chứng độc lập |
|---|---|
| R01 | Report source actual execution/Agent/role snapshot/project/run/workflow/context/requirements/decisions/rules/skills; terminal/admission/source linkage fail closed |
| R02 | Narrative và test metadata producer claims tách host-verification; false PASS, report-only N/A waiver, unsafe/malformed/bounded data denied |
| R03 | Append-only versions, request-id retry/CAS/conflict, concurrent/reentrant callbacks và SQL fault rollback; no overwrite prior failed attempt |
| R04 | Failed/quota/auth/cancel/interrupted terminal-only reports cannot claim verified PASS; unknown cleanup/pending effects reflect observations without erasing history |
| R05 | Scoped authenticated bounded read/export, wrong project/Agent denied, corruption/source tamper detected; historical data versus current evidence status distinguished |
| R06 | Owner summary coverage reflects full applicable work/criteria/current revision and missing reports; never promote incomplete/NOT_RUN/BLOCKED to PASS or hide earlier failure |
| R07 | Reopen/schema29 opt-in/options/trigger preflight, old reader byte-identical refusal before mutation; default22/25/28 not auto-enabled |
| R08 | Root+independent frozen clean-copy build/typecheck/full Node/legacy Electron/consumer matrix+pixel audit and source/dependency/checkpoint provenance |

## Negative cases ưu tiên

Publish replay body khác; same execution/new report version có CAS; source identity swap giữa async preparation hoặc
callback không được chọn snapshot mutable; getters/Proxy/Promise callbacks fail closed; host verdict từ test metadata
phải bind exact source/evidence/hash thay vì command text self-report. Unsafe text bị chặn trước ghi/log.

Report tạo lúc source chưa cleanup hoặc còn pending effect là observation không tự làm việc đó completed.
Later reconciliation có thể đổi current status nhưng không overwrite report/version/history. Completed source report
không tự đồng nghĩa QA độc lập hoặc owner approved/merge-ready. Summary last-PASS không thay full history.

N/A chỉ qua approved policy hiện hành; nếu schema28 handoff chưa hỗ trợ thì report phải ghi unsupported/BLOCKED,
không tạo exception hoặc loại criteria khỏi denominator. Bounded list/summary phải công khai limited/total hoặc
fail closed khi không chứng minh coverage; không silently truncate rồi PASS.

## Phương pháp

Đợi API/root helper trước khi viết `tests/qa-agent-reports.test.ts`; chỉ sửa QA tests/scripts/evidence/report ở scope này.
Production fix thuộc root. Giữ beforeFAIL/fix logs, không giảm assertion/caps để qua. Focused nằm trong full count.
Full Node rồi GUI tuần tự; không chạy heavy chồng root. Clean-copy source/config/installed dependencies được
đối chiếu SHA256/size/mode/link; không cold npm ci hoặc publisher signature qualification mới.

Inherited GUI21modes và4AgentProgress targets chỉ regression; không gọi reportUI29 hoặc provider/OS/owner proof.
QA/checkpoint final chỉ PASS sau actual evidence và source freeze; whole9.3/Phase9 chưa đóng từ backend scope.
