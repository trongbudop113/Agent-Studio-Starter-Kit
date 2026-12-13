# Findings — master component consistency

Phạm vi: approved-contract enforcement trên supported static inventory, không tự chứng nhận UX/model hiểu.
Release BLOCKED; native/merge OFF. Không network/install/auth/sign/deploy/merge.

## Actual defects và fixes

QA-DC16: cell1 đã được verifier kiểm, callback cell2 đổi live evidence cell1; firstpass vẫn PASS.
Trước sửa15/16PASS (qa-adversarial-canonical-fixture.log), actual drift Missingexpectedexception.
Root thêm secondpass từng eligiblecell, exact status/verifierRef compare trước final inventory rescan.
Sau sửa QA16PASS; không nới assertions. Verifier phải đọc immutable evidence ngoài model;
hai pass không là atomic evidence-store/filesystem snapshot hoặc boundary trước malicioushost.

## Coverage và scope

Inventory tự discover all view modules (gồm orphan) theo convention, exclude registered master implementation.
Verifier còn derive view-set từ files để chặn caller bỏ screen; multi-screen shared JSX/TSX phải có mapping.
Direct imports, reexports/aliases và nested composition đều vào graph; missing edges/masters/rows fail closed.
Static dependency graph là conservative import coverage, chưa chứng minh mọi branch thực sự render master.
Detached semantic clone/unused import không thể tự chứng minh bằng graph; cần render/business/visual evidence.
Dynamic import/bare hoặc member require, obvious dynamic loaders và CSS@import đều unsupported/blocked.
Các framework/extensions/bundler aliases/plugins khác, external package internals và arbitrary JS semantics
không được scanner này chứng nhận; host cần complete approved app roots/external boundary.

Matrix full consumer×variant×state×target(viewport/theme/locale)×criterion, max4096cells, không truncate.
PASS/FAIL/N/A cần test+visual refs và main verifier; N/A còn cần approved exact-key reason/receipt.
NOT_RUN/BLOCKED không PASS, FAIL không exception thành PASS. Callback refs không tự là actual visual truth.
Apps pin old baseline/master hoặc pendingmigration chặn globalPASS và không tự sửa activepin/app.
Migration/rollback contract cần exact target/current snapshot và host approval; không auto deploy/migrate.

## Actual repo và propagation

Repo dùng duy nhất một JSX master được nhiều view modules sử dụng: AgentProgressView, Office+Registry.
Source mapping ghi lại existing Phase8 layout/props/states/style, không duyệt baseline visual mới.
Actual inventory/impact artifacts kiểm source hashes, mappings và direct/nested graph;
không runtime consistency enrollment hoặc allstate visualmatrix PASS (NOT_RUN rõ trong app-impact-audit.json).
Fixture actual JSX build+React SSR hai screen: shared source1→source2→restore1; screenB nested variant,
screenA directvariant, cả hai đổi và restore theo cùng source. Đây không deployed app rollback proof.
Actual Electron21modes là hồi quy UI22/25, không consistencyUI hoặc everybranch/state qualification.

## Fixture/tooling corrections

Initial /var temporary path bị strict canonicalroot gate từ chối đúng; đổi fixture sang realpath, không nới scanner.
SSR rollback lần3 dùng exact data-module URL cũ nên Node cache không chạy lại; thêm iteration cache-bust,
verify ba lần render thật thay vì hạ assertion. BeforeFAIL retained combined-focused-final.log, after22PASSv2.
Initial audit-app evidence driver relative import thừa một cấp; sửa path nội bộ, không đổi production gate.
Type-only scanner declaration .d.mts thêm để testcompiler biết API; không thêm runtime dependency/install.

## Handoff và persistence

Gate criterion binds project/run/execution/requirementsHash và exact freshly verified report artifact.
Database verifier callback nay thêm canonical requirementsHash; không đổi DDL/schema/default enablement.
Actual Fake core source→verified offer→review→accept→reopen test giữ deliveryhash; sourcegeneration drift chặn.
Durable artifact contents/offer/receipt dùng existing schema28; không registry CRUD/UI hoặc automaticmigration29.
Existing per-artifact16KiB/raw64KiB/wholeoffer192KiB vẫn giữ; report quá lớn bị chặn, chưa chunked matrix transport.
Main authorizer/reader/verifier phải enforce actor/permissions/immutable snapshots bên ngoài model.
Actual restricted-session readback/managed/provider/OS/owner/supervisor/signing/release gates còn nguyên.

## Final qualification

Root/independent1004Node và21legacyGUI177PASS; independent aggregate107.025s. 440frozen source/config/driver và30installed dependency trees unchanged; full123files exact disjoint coverage,focused6/16 withinfull,2manualguards riêng không cộng vào1004. Source/evidence/checkpoint audit giữ before/after fixes; không allstate app/model/OS/managed qualification.
