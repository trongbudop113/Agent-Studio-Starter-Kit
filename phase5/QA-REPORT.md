# Independent QA — Phase 5 workflow foundation

Ngày2026-11-29. **SCOPED PASS** cho pure graph/version validation, không workflow runtime, AC07 runtime, wholePhase5 hoặc release. Same reviewer `/root/phase0_qa` tiếp tục sau lần hết workspace credits; không replacement/account rotation. Report này thay developer-authored pending status sau khi independent isolated run thực sự hoàn tất. Không business edits, real execution/provider/model/auth/network/commands/Git merge.

## Audit và findings

Đọc AGENTS/docs12/ADR015/PLAN/REPORT, source và tests frozen. Graph dùng role/agent ID catalog, canonical immutable version/hash, typed negative/approval edges, bounded retry metadata và default workflow. Pure validation không chạy transition/effect hoặc grant permissions; ADR005 XState orchestration vẫn là milestone sau.

QA capture **3 actual FAIL** trong `results/qa-negative-initial/tests.log`: qa-failed, requirements-conflict và approval rejected có thể tới done. Developer thêm resolution-route guard: các negative conditions chỉ tới work hoặc owner pause. Final3 negatives PASS. Initial failure summary pin test/log hashes nhưng không có full pre-fix source/runtime digest: không dùng final hashes để mô tả failing version cũ. Lịch sử FAIL giữ nguyên.

Root initial cycle-test failure là fixture làm unreachable node trước cycle assertion; corrected fixture giữ reachability, không nới validator. Credit block trước đây khiến own candidate418PASS chưa được gọi isolated signoff; lần này mới hoàn tất independent final. Không giả developer isolated run là QA.

## Independent cases

| Case | Expected và actual cuối |
|---|---|
| WF01 (3cases) | Negative QA/conflict/rejected không tới done. PASS |
| WF02 | Nested caller mutation không đổi graph/version; node/edge order canonical; permissions/selectors/retry arrays frozen. PASS |
| WF03 | Forged project/approval/version/hash và provider/account/profile selector extensions reject; missing role fail closed. PASS |
| WF04 | Designer agent-ID thêm bằng new version, old snapshot/hash giữ nguyên; missing agent reject. PASS |
| WF05 | QA retry max1–3, invalid counts/exhaustion/forbidden retry conditions reject; exhaustion owner pause. PASS metadata only |
| WF06 | Mandatory completed/error/cancel/quota/auth routes, exact pause reasons, duplicate event routes/unreachable nodes reject. PASS |
| WF07 | Một bounded loop không hợp thức hóa separate unbounded cycle; duplicate/start conflicts reject. PASS |
| WF08 | Approval artifact/commit binding, merge permission deny và terminal outgoing routes strict. PASS; không actual owner approval/merge |

Tổng10 QA +8 developer trên baseline400. Không dùng count thay acceptance criteria hoặc coi metadata retry là thực thi pause sau3attempts.

## Final isolated evidence

Runner `python3 phase5/results/qa-isolated-final/run.py`: fresh private source copy140files, rebuild/fresh internal package symlinks, không developer dist. Build/typecheck exit0; full TAP **418PASS/0FAIL/0skipped/0cancelled**. Logs/summary tại `results/qa-isolated-final/check/`; reproduction.json ghi source/dependency manifests unchanged. Baseline checkpoint265source paths khớp trước report replacement; final source copy/code/tests khớp gốc.

Installed TypeScript5.9.3/@types-node24.10.1/undici-types7.16.0 reused,3trees/252files được kiểm lock versions+SHA/size/mode/tree hashes trước/sau copy/run. Empty HOME/envallowlist PATH/HOME/TMPDIR=/private/tmp; không npm/network/authconfigs. **Không cold npmci/tarball/publisher authenticity proof**. Hash manifest `results/qa-final/source-hashes.json` pin final code/tests/PLAN/DECISIONS/docs12+QA/evidence; mutable developer REPORT/README/CHANGELOG/checkpoint không pin để root finalize.

## Gate và recommendation

Không còn actionable finding trong foundation scope sau retest. Có thể chốt foundation checkpoint và tiếp owner-authorized persistence/run pinning/XState milestone với independent QA riêng. Catalog/project role authorization, durable actor snapshots/counters, transitions/idempotency/crash/recovery, exact-artifact approval/handoff và core/action integration **chưa triển khai hoặc chứng nhận** ở đây. Pure graph hỗ trợ Designer versioning nhưng chưa active workflow run pin/runtime migration.

Approval refs/hash không signed authority; permission declarations cần rules/hostfloor intersection và OS enforcement riêng. Native/merge giữ tắt, G01–G03 không đổi. Không wholePhase5, UI/Phase6, real account/provider/API/billing hoặc release/deploy approval từ scoped PASS này.
