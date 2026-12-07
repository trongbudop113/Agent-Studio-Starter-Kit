# Independent QA — G05 fresh mandatory context binding

Ngày2026-11-29; same reviewer `/root/phase0_qa`. **SCOPED PASS** cho mandatory-context byte delivery/admission của memory-backed headless runs. Không model/auth/network/command thật, business edits, native/OS qualification hoặc signed approval claim. Evidence này hỗ trợ chốt headless Phase4 và điều kiện owner cho Phase5; không biến G01–G03 thành full product PASS.

## Audit, thay đổi và provenance

Core gọi trusted prepareInput trước capability await, snapshot frame/fresh pin; beginTX kiểm latest context và registered metadata bound execution/scope/revision/context/input hashes. No caller opt-out. Frame giữ toàn authoritative requirements/decisions/rules/workflow/knowledge/task state và raw request-as-data; giới hạn whole UTF8 frame, không truncate. Preparation và execution proof chỉ lưu metadata, không raw prompt/frame text.

Static review phát hiện accidental undefined context reference trong recoverySource và byte cap ban đầu áp lên cả no-memory legacy; developer sửa trước final tests (compile FAIL log giữ). Không gọi đó là independent captured runtime FAIL. Legacy byte cap đã được scope đúng chỉ fresh context; no-memory Unicode behavior giữ nguyên.

Initial baseline fixture failures do rawbegin chưa cấp proof hoặc migration setup chưa drop child tables; own QA-P07 positive raw admission được cập nhật trusted prepare/hash/pin, negative policy assertions giữ nguyên. QA candidate **399PASS/1FAIL** do corruption fixture cố sửa project scope nhưng đúng bị composite FOREIGN KEY chặn trước admission. Sửa test assert FK denial, sau đó inject non-FK context_hash corruption để kiểm registration binding; không nới FK/business guard. Logs giữ nguyên.

## Independent negatives

| Case | Expected và actual cuối |
|---|---|
| FC01 | Exact authoritative context/approved decisions + unchanged raw request tới adapter; recovery-looking text không bypass. Delivered digest/pin khớp; no raw request trong metadata; proof immutable. PASS |
| FC02 | Approved decision thay đổi qua capability await làm prepared pin stale,0adapter/lease. PASS |
| FC03 | Memory lần đầu xuất hiện qua await không dùng legacy bypass, pin required. PASS |
| FC04 | Directbegin missing registration/pin, wrong byte hash hoặc other-execution pin reuse reject. PASS |
| FC05 | Immutable preparation/scope FK chặn tamper; injected hash corruption bị NOT_PREPARED. Raw corruption chỉ disposable fixture, không API authority bypass. PASS |
| FC06 | Whole-frame UTF8/escaping/request budget inclusive exact boundary; oversized mandatory frame không launch/insert preparation cho failed attempt, không truncate. PASS |
| FC07 | Fault tại task-workflow/execution-rules/input-proof insertion rollback execution/epoch/lease/identity/policy/rules/workflow/proof; chỉ pre-admission preparation metadata còn. PASS; đóng coverage gap TG01 từ review trước |
| FC08 | Full durable recovery giữ exact counted input/proof hash, không double-frame hoặc fresh-proof giả. PASS |
| FC09 | Proof-less recovery được fresh-frame; genuine schema12 absence migrate13 giữ historical execution, không backfill proof, future preparation hợp lệ. PASS |
| FC10 | No-memory legacy Unicode input >262144UTF8bytes nhưng trong old character limit giữ nguyên, không artificial context proof. PASS |

Developer7 cases bổ sung exact delivery/reopen, missing/forged/cross-scope pin, whole-byte budget, late SQL failure/same-ID retry và migration. Current baseline/recovery/control/quota/action/rule tests đều được chạy trong full suite.

## Isolated verification và giới hạn

Runner `python3 phase4/context/results/qa-isolated-final/run.py`: fresh private source copy135files, fresh internal workspace links/build, không developer dist. Build/typecheck exit0; TAP **400PASS/0FAIL/0skipped** =383baseline+7developer+10QA. Actual logs tại `results/qa-isolated-final/check/`; source copy/gốc unchanged và3installed dependency trees/252files version/hash/size/mode khớp trong reproduction.json. HOME/env allowlist, không npm/network; **coldNpmCiVerified=false**, không tarball/publisher authenticity proof. Final source/evidence hashes ghi riêng, gồm current STATUS/PLAN/REPORT/design; không standalone demo.

G05 resolved ở scoped byte-admission: hash/proof không chứng minh model hiểu/tuân decisions hoặc provider nhận full hidden/native context. Byte cap không tokenizer/window guarantee. Trusted journal/raw DB APIs không signed delivery attestation; owner DB tampering và native sandbox/authority gates không đổi. No-memory legacy vẫn explicit passthrough; historical runs không retroactively qualified. Proof-less recovery có full-frame budget mới, không silent truncation.

Không còn actionable finding trong scope cuối. Conditional Phase5 instruction được thực hiện sau scoped headless closure/checkpoint theo owner; QA không tự cấp native/merge/release hoặc workflow execution authority. G01 native mapping/tokenizer, G02 OS/isolation và G03 real approval/exact-commit vẫn tách riêng.
