# QA độc lập đóng Phase 6 / E07

Reviewer `/root/phase5_gate_review`, ngày 2026-12-04. **E07 CLOSING PASS (approved native/merge-OFF scope).** Đây là sign-off toàn Development Studio theo phạm vi đã duyệt và carry gates ADR013–016, không chỉ một milestone nhỏ. Không phải real-provider/OS/owner/release qualification hoặc quyền tự bật native/merge.

## Phạm vi và kết quả cuối

Acceptance được đối chiếu E07/Sprint6, docs03/06/11/12/14/16, US10/US11 và ADR016; chi tiết tại ACCEPTANCE.md. Gap bắt buộc ban đầu (Dashboard, destinations, Logs/Settings/i18n, visual workflow editor và recovery dialog) đã có implementation/evidence. Requirements version editor, generic artifact-content attestation hoặc universal Git cold-start proof không được tự thêm thành E07 blocker. Không sửa approved requirements; Phase 8 vẫn planned.

Independent final source copy `results/qa-isolated-final` có **351 source files**, 20 copied pinned dependency trees. Default scripts/check.mjs đạt build/C compile/typecheck/tests: **784/784 PASS**, không fail/cancel/skip, test command **67.687s**, declared cap 90s / concurrency 4. Build/C/typecheck cap 60s, errorCode/signal null. Source/dependencies unchanged trước/sau. Fresh C helper manifest và desktop bundle đạt; **148/148 actual Electron checks trên18 modes PASS** gồm17 regression modes 133 + closing 15.

Tất cả 8 PNG closing cuối đã xem: Dashboard, Logs, visual workflow, readonly editor, recovery dialog, task/criteria, English labels và compact Settings. UI đọc được, keyboard/focus rõ, metadata/unknown/no-liveness warnings đúng; EN Off/shared/current scope/archive labels đã sửa, user content giữ nguyên.

20 dependency trees/1.099 regular files + 14 symlinks được đối chiếu version/hash/size/mode/link, không cold npm ci hoặc independent publisher verification. Electron 45.5.0/host-approved execution với sandbox/security flags nguyên trạng, HOME riêng, synthetic SQLite/fake-provider/Git fixtures; không auth store, tài khoản thật, production data hoặc network install. Schema22 chỉ thêm atomic workflow publication receipts; không tự launch worker/migrate memory.

## Whole-phase evidence

Closing actual 15 checks xác nhận đủ 10 destinations, real bounded Dashboard/read time, reused Projects, scoped Logs, literal Tasks/criteria/recovery details, VI/EN/system states/unknown/error/loading, current sender/project guard, visual Designer node insertion invalid→edge editing valid, native cancel không publish, confirmed workflow v2 giữ oldrun pin, new task dùng workflow mới với criteria pin/no launch, replay/reopen không dialog lặp và compact/focus/no overflow.

17 existing modes chạy lại trên source nhãn cuối bao project/worktree/task/Agent/Role/Accounts/Rules/lifecycle, code diff/packed/linked Git review, journal evidence, analysis decision, unlaunched operator và desktop security. Không thay mock-only assertions cho Electron boundary; mọi controlled authorizer/supervisor fixture đều ghi scope và default capability unavailable.

Focused riêng **9/9 + typecheck PASS**: canonical graph replay và immutable oldrun; role/version CAS; receipt SQL fault rollback; foreign workflow/log/recovery prefilter; verified step/binding/unknown checkpoint age; strict ISO/dense/settings guard; unreachable/QA retry>3 rejection; missing authorizer/same-URL reload/root revocation; audit redaction/receipt corruption. Cùng 4 developer cases có trong 784 suite.

## Findings và provenance giữ lại

- Source audit phát hiện recovery query dùng nonexistent step columns và observedAt chỉ regex không kiểm ngày hợp lệ; đã sửa bằng scoped verified step và ISO roundtrip **trước runtime repro**, không báo thành captured runtime FAIL.
- Initial own 9 cases: 8 PASS / 1 FAIL do test fixture dùng graph_json thay body_json, đã sửa fixture; log gốc giữ, không production failure.
- I18n conversion ban đầu dùng sai TS AST updater arity, làm mất expressions. Developer phát hiện trước actual acceptance, giữ snapshot/correction metadata, phục hồi15 old JSX bằng exact prior SHA và reconvert đúng. Final old regressions+newE2E kiểm behavior hiện tại.
- Initial closing Electron đạt 7 checks rồi fixture held-read helper deadlock; sửa helper test, giữ initialfailure, không giả thành production read deadlock.
- Independent firstfunctional run đạt784/148 nhưng visual EN Rules còn nhãn native/scope/archive tiếng Việt. Evidence/screenshot giữ trong qa-isolated và superseded-label-review/label-review-before-fix; **không dùng làm final phase sign-off**. Một batch sửa static/common status labels, cache/locale lookup và thêm EN assertions; root post-label 13 focused / 148 actual đạt. Root784full73.630s trước label-only delta được ghi riêng. Independent final fresh copy ở trên chạy lại784và148 trên **đúng source nhãn cuối**, không ghép hash sai hoặc gọi bản đầu là final.

## Chốt E07 và gate mang sang

Dashboard/Logs dùng recorded journal states và observedAt, không bịa worker liveness/quota/progress. Recovery dialog hiển thị old/current binding, age unknown/missing data/validated plan state; confirmation disabled khi thiếu trusted supervisor, không tạo OS-stop/restore proof. Visual graph editor validation/publication dùng core validation, exact plan/canonical graph/current grant, schema22 receipt atomic, version pin và durable dedupe. Global registry/rule write và workflow publish production thiếu authorizer vẫn unavailable; native confirmation không chứng minh owner identity.

VI/EN đáp ứng labels/control/common states trong phạm vi giao diện, không khẳng định dịch mọi prose hoặc dữ liệu người dùng. Existing task requirements/evidence/pins và Git diffs được giữ; không thêm requirements-edit hoặc generic artifact verifier để kéo dài E07. Không phải bỏ AC05/AC08/AC13: mismatch/unauthorized merge vẫn chặn, release qualification vẫn riêng.

**Không còn blocker E07 bắt buộc theo matrix.** Có thể chốt Phase 6 checkpoint rồi thực hiện owner conditional transition sang Phase 7. G01 native mapping/tokenizer/enforcement, G02 credential/OS/process isolation, G03 real owner/supervisor, official real account flows, native recovery/rebind, load/universal availability và signing/release/deploy vẫn chưa được gọi PASS. Phase 7 là nơi tiếp tục security/release work; bắt đầu phase không tự cấp permission dùng credentials, bật provider hoặc merge. Phase 8 planned giữ nguyên.

Evidence cuối: qa-isolated-final/reproduction.json/check/helpers +18runtime summaries/8PNGs, qa-focused-final log, ACCEPTANCE.md và results/qa-final/source-hashes.json. Historical milestone FAILs/checkpoints và superseded label evidence đều giữ nguyên. QA không sửa production code hoặc test/production caps.
