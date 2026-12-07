# Independent QA design review — Host rules envelope và effect gate

Same reviewer `/root/phase0_qa`, headless Phase4 only. Pre-implementation review, không runtime signoff hoặc approved-requirement change. Không business edits, real auth/model/network/command.

## Trusted authority và dispatch

Compile host instructions phải verify expected effective pin rồi tạo immutable deterministic data envelope; không repo instruction-file writes, native/vendor support hoặc OS permission grant. Gateway authority/pin/expected hash/execution/context và host floor/allowlists/handlers thuộc trusted constructor, không action/model payload. Deep-copy/freeze trước async; handlers snapshot callback references. Actions exact schema, bounded payload, match execution ID; không dynamic handler/expectedHash/cwd/env/shell/argv/credential headers từ model.

Rules và host floor đều cần cho writes/commands/network; merge unconditional block đến khi có exact-commit approval service. Current rule Permissions không có read: cần chọn explicit contract (typed default-deny read mới với compatibility decision, hoặc bounded workspace read baseline cấp bởi host policy riêng). Không suy read từ write/NL text và không gọi baseline read là rule permission đã enforce.

Action IDs reserve synchronously trước effect await, duplicate concurrent rejected. After handler dispatch failure/abort là outcome unknown, ID consumed và không retry. Pre-dispatch abort không effect; post-dispatch check không chứng minh rollback/remote cancellation. Per-gateway memory IDs không durable/cross-instance/restart exactly-once; trusted caller không tạo gateway mới để giả side effect chưa xảy ra. Handler results bounded/typed; fixed redacted errors, không raw exception/stack.

## Filesystem và external effects

Chỉ fresh/private canonical workspace. Deny sensitive auth/config/rule/hidden metadata names cho cả read và write; reject symlink/hardlink/nonregular và traversal/aliases, kiểm mọi path component/root trước dispatch. FD read O_NOFOLLOW + fstat owner/mode/nlink/size và bounded actual bytes; new write O_EXCL/O_NOFOLLOW + fstat trước data write. Root/ancestor sameUID replacement TOCTOU chưa giải quyết hoàn toàn bởi Node path APIs: disclose, không gọi là OS sandbox.

Commands exact configured IDs, không model args/env/cwd/shell. Network exact canonical HTTPS origin, deny userinfo/non-HTTPS/port-origin aliases; redirects/headers/method/body authorization thuộc bounded contract/trusted handler, không tự thực hiện network trong QA. Allowlists immutable và non-wildcard, không substring matching. Callback exception/output limit/timeout phải fail closed cho new dispatch, không giả rollback của callback đang chạy.

## QA checklist sau API

- Pin/expected hash/execution mismatch; caller-owned policy/allowlist/action mutation qua awaits; malformed/unknown fields.
- Host deny intersect rule allow, rule deny intersect host allow, missing allowlist, merge block regardless declaration.
- Read/write protected names, traversal/absolute paths, parent/final symlink, hardlink, directory/nonregular, size; positive controls fresh benign file only.
- Exact command ID và HTTPS origin edge cases, no model args/headers; fake handlers only, no real commands/network.
- Concurrent duplicate action ID; handler throw/abort/hang/late result and consumed state; no auto retry or error leakage.
- Synthetic process adapter→core/journal receives frozen stored rules and uses gateway; no arbitrary tool-name/NL permission inference, native remains unsupported.
- Independent isolated source copy/new build, verified installed dependency trees/fresh internal links; no cold npmci claim.
