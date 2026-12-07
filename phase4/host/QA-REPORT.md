# QA độc lập — Host instruction envelope và action gateway

Ngày2026-11-29. **SCOPED PASS** cho trusted headless envelope/effect gateway, không wholePhase4/native mapping/OS sandbox. Same reviewer `/root/phase0_qa`, không đổi account hoặc business edits; chỉ QA tests/design/evidence/report. File effects chỉ disposable fixtures; command/network handlers là callbacks giả, không actual command/network/model/auth/profile/control/token access.

## Audit và findings

`compileHostInstructions` verify effective pin rồi tạo deterministic frozen JSON data envelope; không ghi AGENTS/CLAUDE/GEMINI files. Gateway snapshot trusted execution/project/task/pin/floor/allowlists/handlers, strict action schemas, exact IDs/origins. Bounded read là **HostPolicy.read baseline riêng**, không infer từ write/instruction text hoặc typed rule permission chưa tồn tại. Write/command/network require rules AND hostfloor; merge luôn blocked. tools=none hoặc omitted mặc định chặn mọi action kể cả read.

Hai actual pre-fix FAIL giữ tại `results/qa-negative-initial/`:

- H01: injected fsync failure sau writeFileSync để lại full file text nhưng gateway báo HOST_FILE_DENIED. Fix theo created-file boundary: errors sau successful exclusive create thành HOST_EFFECT_OUTCOME_UNKNOWN, không delete/rollback hoặc retry.
- H02: closeSync failure trong finally override result/error và leak raw SYNTHETIC_PRIVATE_CLOSE_FAILURE. Fix redacted outcome unknown cho created write, fixed file-denied cho read; mọi close exception giữ cleanupUnconfirmed sticky, idle=false và block future dispatch.

Initial tests.log ghi1FAIL, tests-two.log ghi2FAIL; summary pin compiled candidate runtime/log hashes. Retest cuối H01/H02 PASS, không thay evidence cũ bằng PASS.

Các lỗi QA fixture được giữ rõ: `qa-candidate` buildPASS/typecheckFAIL vì cố mutate readonly options trong test chưa cast; `qa-isolated` typecheckFAIL vì explicit tools:undefined với exactOptionalPropertyTypes. Đã sửa cast cho mutation test và thật sự omit property để kiểm default. `qa-retest` trước điều chỉnh tool-mode helper timeout60s với partial TAP; không gọi đây là PASS hoặc final source evidence. H07 nay fail fast nếu dispatch reject trước handler entry, không chờ promise entry vô hạn. Final isolated build mới dùng helper explicit allowed và source default none đã pin.

## Negative QA cuối

| Case | Expected và actual |
|---|---|
| H01 post-write failure | File bytes thực sự tồn tại, fsync failure outcome unknown; same payload/new ID vẫn consumed. PASS |
| H02 descriptor cleanup | Write/read close failure fixed/redacted; không raw callback text; idle=false và future dispatch CLEANUP_UNCONFIRMED. PASS |
| H03 immutable authority | Policy/allowlist/handler mutation sau constructor không đổi captured behavior; envelope frozen và không replace getter; added command/origin không được dùng. PASS |
| H04 permission intersection | Rule deny hoặc hostfloor deny đều zero write/callback; explicit trusted read baseline hoạt động độc lập rules, host read deny vẫn chặn. PASS |
| H05 files | Protected/traversal/absolute paths, runtime parent symlink/hardlink, oversized/nonprivate files không trả data; file bad mode được chmod rõ trong fixture. PASS |
| H06 external declarations | Canonical HTTPS origin exact, userinfo/scheme/port/fragment/alias bypass và model command args reject; merge không dispatch dù approval-required; positive network callback giả chạy đúng1. PASS |
| H07 replay/cancel | Concurrent same ID và new ID/same privileged effect không dispatch lần2; abort giữ idle=false tới handler thật sự settle; outcome unknown, consumed state còn. PASS |
| H08 filesystem identity | Existing file không overwrite; root directory replacement bị phát hiện; imported symlink constructor reject. PASS |
| H09 binding/tools | Preabort, execution/hash/task mismatch zero fake effects; no-tools và omitted mode deny all4 action kinds kể cả read. PASS |
| H10 result/errors/budget | Raw exception và malformed status thành fixed outcome unknown; action budget bounded; settled callbacks không giữ fake pending. PASS |

Developer9 unit+2 integration cases bổ sung envelope determinism/prose cannot grant permissions, exact path/allowlist/tool mode, replay/config snapshot, no raw cancel reason; synthetic JSONL child→SDK core→journal→gateway authorized write hoặc rule-denied zero file effect, stored immutable pin/audit metadata và local close confirmation. Không real provider, native model comprehension hoặc remote effect acknowledgment.

## Independent isolated build và dependencies

Final runner: `python3 phase4/host/results/qa-isolated-final/run.py`. Fresh private source copy126files, excludes dist/node_modules/tsbuildinfo/.git; fresh internal workspace symlinks, không developer dist. Build/typecheck exit0; full TAP **362PASS/0FAIL/0skipped** =341baseline+11developer+10QA. Actual final logs `results/qa-isolated-final/check/`, reproduction.json ghi source/copy hashes trước/sau unchanged.

Chỉ reuse3 installed pinned dependency trees: TypeScript5.9.3, @types/node24.10.1, undici-types7.16.0 (252files tổng). Lock versions, file SHA/size/mode và aggregate tree digests khớp copy/gốc và không đổi sau run. HOME rỗng, envallowlist PATH/HOME/TMPDIR=/private/tmp; không npm/cache/auth config/network. Internal headless dependency declarations match lockfile qua static check. **Không cold npmci, tarball integrity hoặc publisher authenticity proof**; đây là clean source build với hash-verified installed dependencies. No host demo added/run.

`results/qa-final/source-hashes.json` pin final source/evidence, PLAN/DECISIONS/QA-DESIGN/docs11/docs13; exclude mutable developer REPORT/README/CHANGELOG/checkpoint. Candidate/typecheck/timeout/negative logs vẫn giữ.

## Giới hạn và gate

Host floor, stored pin/expected hash, execution binding và injected callbacks là trusted host authority; gateway không xác thực arbitrary JavaScript adversary hoặc owner approval signature. Read baseline không tự chứng minh workspace content không chứa secrets; trusted host phải chọn fresh approved fixture/workspace. Protected-name checks conservative và không semantic secret detector.

Node FD/path checks không OS sandbox: sameUID ancestor replacement TOCTOU chưa được loại bỏ hoàn toàn, callbacks trusted có thể tự bypass contract nếu implementation sai. Network chỉ check origin/canonical URL trước injected handler; không thử real redirects, DNS, TLS hoặc credential headers. Commands chỉ exact configured ID, không real process-launch authority proof. Native adapters tiếp tục reject rules, chưa vendor-specific instruction mapping.

Action IDs/effect fingerprints chỉ per gateway memory, không durable/cross-instance/restart exactly-once. Abort không rollback effects; uncooperative handler có thể giữ dispatch/pending vô hạn tới khi tự settle, idle=false không bị giả thành safe cleanup. Close failure sticky cũng không tự reset. Supervisor/adapter phải giữ resource lifetime và không tự mở gateway mới để retry unknown outcome.

FS faults có thể để partial/new file; không physical delete hoặc recovery replay. Instruction envelope là data, không permission grant hoặc repo overwrite. Exact-commit merge approval service chưa có nên merge blocked. Host/OS/native qualification và wholePhase4/product authoring vẫn gate riêng; không Phase5, release, merge/deploy hoặc native enablement từ scoped PASS này.
