# QA độc lập — Rule lifecycle và approved context migration

Ngày2026-11-29. **SCOPED PASS** cho headless lifecycle/migration của Phase4; không wholePhase4, Phase5 hoặc native enablement. Cùng reviewer `/root/phase0_qa`, không thay account/reviewer, không business edits/real CLI/auth/profile/control/token/network/model. QA chỉ tests/worker/design/report/evidence.

## Audit và provenance

Đối chiếu API với PLAN, docs11 và `QA-DESIGN.md`: draft inactive/immutable, approve/discard one-shot, shared private publish giữ CAS/identity/mandatory checks trong transaction; archive optional-only; migration derive workflow từ memory/current role/rules, exact plan CAS và chỉ thay ruleVersionHashes. Source audit không còn actionable finding trong scope cuối.

Candidate toàn suite340 có **337PASS/3FAIL** được giữ tại `results/qa-candidate`. Hai QA fixture gọi claim thiếu rule pin sau publishv2 nên đúng bị RULE_PIN_REQUIRED; root fixture cũng tạo claim với old pin sau publishv2 bị RULE_PIN_STALE. Sửa fixture tạo actual claim bằng old valid pin **trước** publishv2, không nới admission. Case stale claim fingerprint dùng raw insertion vào disposable fixture vì public claim hiện đúng fail closed khi context/rules đang mismatch; không gọi đây là public API claim race. Các FAIL là fixture-order/expectation corrections, không business bugs hoặc bằng chứng bug được sửa âm thầm. Targeted QA10 retest và isolated suite cuối PASS.

## Negative QA

| Case | Expected và actual cuối |
|---|---|
| LC01 draft boundary | Nested caller mutation không đổi frozen body/scope; approvalRef smuggling/hash sai reject; draft không xuất hiện preview/bật required; discard ngăn approve. PASS |
| LC02 atomic decision | Trigger fault lúc insert decision rollback published rule và sticky setting; valid retry ghi exact draft hash + published rule hash. Draft/decision update/delete reject. PASS |
| LC03 process race | Hai Node process approve/discard cùng draft qua hai connections: đúng1 decision thành công,1 RULE_DRAFT_DECIDED; published version chỉ tồn tại nếu winner approve, receipt hash khớp. PASS |
| LC04 archive | Stale version reject, mandatory archive forbidden; optional rule chỉ mất ở future preview, old version/preview giữ; archived ID không publish hoặc approve old draft, draft vẫn discard được. PASS |
| LC05 preservation | Nonempty actual recovery claim cùng target execution/policy/pin/accounts/workflow/checkpoint/claims/proof/archive row collections không đổi; new revision chỉ rule hashes, không launch. Old checkpoint context mismatch/publish blocked, migration audit immutable. Proof table ở fixture này rỗng; không gọi đó là live model-proof validation. PASS |
| LC06 stale plan | Role rename qua public API hoặc injected claim ledger change sau plan đều reject trước revision/audit writes. Raw claim mutation là fingerprint fault fixture, không authority bypass. PASS |
| LC07 transaction rollback | Malformed/extra receipt reject; barrier insert fault rollback context+migration audit; retry sau gỡ fault thành công. PASS |
| LC08 paused eligibility | Raw fixture running/quota/authpaused states bị chặn, không clear retry/pause metadata hoặc context. PASS |
| LC09 migration10→11 | Genuine absence lifecycle tables giữ old execution pins; approved context/barrier còn sau reopen; pre-migration execution không publish. PASS |
| LC10 target archive/no-op | Archive sau planning làm plan stale; replan target empty rule hashes được migration, workflow giữ nguyên; no-op tiếp theo bị chặn. PASS |

Developer6 cases bổ sung approval/discard persistence, competing stale draft CAS, active execution pin unchanged after archive, full non-rule memory preservation/fresh execution checkpoint, rules/context changes và immutable lifecycle audit/barrier. Không biến test count thành acceptance count hoặc signed authority proof.

## Independent isolated build và dependency provenance

Runner: `python3 phase4/lifecycle/results/qa-isolated/run.py`. Source copy mới private temporary workspace, excludes dist/node_modules/tsbuildinfo/.git; fresh workspace symlinks trỏ internal packages trong bản sao, không reuse developer dist. Build/typecheck/full TAP **341PASS/0FAIL/0skipped** =325 baseline +6developer +10QA. Logs thực tại `results/qa-isolated/check/`, source/evidence hashes tại `results/qa-final/source-hashes.json`.

npm reference/cache cũ không còn, npm không dùng. Copy đúng3 installed dependency trees: TypeScript5.9.3 (132files), @types/node24.10.1 (75), undici-types7.16.0 (45), so lockfile versions, SHA-256 từng file/size/mode và aggregate tree hash trước/sau copy/run. Nội dung tree gốc/copy giữ nguyên; metadata và hashes đầy đủ trong reproduction.json. HOME rỗng, env allowlist PATH/HOME/TMPDIR=/private/tmp, không auth/config/caches người dùng hoặc network.

**Không có cold npmci/install/tarball integrity/publisher authenticity proof** ở lượt này; evidence là reused installed dependencies đã pin/version/hash-match + clean source build/test. Source suite copy119files; standalone demo được thêm sau initial copy, copy/hash verify riêng và chạy trong cùng workspace (manifest cuối120files, provenance postSuiteDemoCopy ghi rõ). Demo exit0 xác nhận inactive-before-approval, migration revision2/fresh execution, old checkpoint blocked, fresh checkpoint committed, old pin preserved, future archive và local shutdown; nativeEnabled=false. Không rerun full suite cho standalone demo; business/test sources không đổi.

## Giới hạn và gate còn lại

ApprovalRef/supervisor/sideEffects refs là trusted caller provenance, không signed production authority. Direct publish vẫn approved-caller convenience; lifecycle không bắt buộc mọi caller dùng draft approval service. SQL immutability/CAS không chống owner forge raw DB hoặc gỡ triggers; fault tests chỉ disposable fixtures.

Migration giữ workflow/requirements/decisions/knowledge/completed/pending/policy/claims, không auto-execute hoặc rewrite old checkpoint. Barrier và context mismatch đòi fresh admitted execution; không exactly-once guarantee cho external side effects. Plan/no-op/conflict reject cần owner resolution, không tự bypass paused quota/auth.

Host/OS permission enforcement, native rule-file mapping, workflow graph authority, product UI/authoring vẫn riêng. Fake enforcement opt-in synthetic; native unsupported/default disabled, không thêm auth/API/billing route hoặc Phase5 approval. Scoped signoff này không đóng toàn Phase4.
