# QA độc lập — Phase 4 rule persistence và admission

## Kết luận và phạm vi

**SCOPED PASS** cho immutable rule repository, authoritative execution admission và headless memory/recovery integration. Cùng reviewer `/root/phase0_qa`; không sửa business code hoặc thay account/reviewer. Chỉ QA tests/design/report/evidence, fixture SQLite/processes; không real CLI/auth/profile/control/token/network/model/API, repo instruction overwrite, deployment hoặc merge.

Không phải whole Phase4 hoặc permission enforcement ngoài model. Workflow references chưa có Phase5 graph authority, native rule mapping chưa verified và vẫn unsupported/disabled.

## Findings và provenance

QA đã capture **hai actual pre-fix FAIL** tại `results/qa-negative-initial/tests.log` (2 tests,0PASS,2FAIL; runtime digests trong summary):

1. RP01: continuation adapter ruleEnforcement=false vẫn cho coordinator.prepare chạy readback/cấp claim. Developer bổ sung support preflight vào cả hai capability checks; retest chặn trước counter/driver/claim.
2. RP02: enable unrelated-scope rule sau legacy checkpoint có empty memory rule hashes vẫn cho recover source không execution pin. Developer thêm source-pin requirement cho checkpoint source và latest interrupted source ở coordinator/engine/claim/admission; retest reject, không execution.

QA source review cũng chỉ ra public `rules.record` có thể attach execution pin ngoài admission transaction. Developer bỏ API này và journal SQL chỉ ghi pin trong beginTX; RP08 xác nhận không còn exposed writer. Đây là static finding→fix→retest, không captured runtime FAIL trước fix.

Developer cuối bổ sung stored hash-column comparison và fixed malformed Fake request error; source cuối đã được build/test trong isolated copy. Candidate suite322 PASS với7 QA trước các bổ sung cuối được giữ, không gọi candidate là final source signoff. Không đổi FAIL lịch sử thành PASS.

## Negative tests độc lập

| Case | Expected và actual cuối |
|---|---|
| RP01 unsupported continuation | Rule enforcement thiếu bị reject trước count/readback/claim, không execution. PASS |
| RP02 legacy source pin | Empty effective set/foreign rule không retroactively qualify checkpoint/source legacy không pin. PASS |
| RP03 sticky omission race | Publish đầu tiên trong capability await làm caller bỏ pin bị RULE_PIN_REQUIRED trước lease/execute; launch=0. PASS |
| RP04 authoritative role | Đổi role qua await làm old pin stale; preview derive role mới; publish vào role archived reject. PASS |
| RP05 mandatory persistence | Không clear mandatory, weaken typed deny, đổi scope/kind/key qua version; không để lại v2. PASS |
| RP06 active pin | Run đang active và checkpoint giữ original admitted pin sau publish v2; request rules frozen; future old pin reject. PASS |
| RP07 reopen/migration | Pin và sticky flag còn qua reopen; genuine schema9 absence tables migrate10 không backfill source pin hoặc mất execution; first publish bật required. PASS |
| RP08 direct boundaries | Native Codex execute/resume và Claude/Gemini reject explicit rules kể cả null trước host open (0); execution pin writer không public. PASS |
| RP09 caller mutation | Manager pin admission trước iteration/capability await; sửa caller hash/workflow không thay admitted/stored effective rules. PASS |
| RP10 readback boundaries | Driver support unknown chặn trước count; rule publish trong count làm pin stale, chỉ1 counter/0driver, không proof claim. PASS |

Developer6 cases bổ sung SQL immutability/history/CAS across connections, authoritative role, pin persistence before events, missing/stale/forged pin, publication through capability await, unknown adapter support, workflow lock và portable recovery success. Các assertion này không chứng minh vendor/OS enforcement.

## Isolated QA và clean reproduction

Runner: `python3 phase4/persistence/results/qa-isolated/run.py`.

Private source copy116 files, loại dist/node_modules/tsbuildinfo/.git, không auth/profile/control; build mới từ copied source. Pinned npmCLI11.6.2 theo authorized metadata; HOME/user/global configs rỗng, env allowlist, TMPDIR=/private/tmp. Cache riêng seed local pinned `_cacache`, không user npm auth/config/cache hoặc network. `npm ci --offline --ignore-scripts --no-audit --no-fund` exit0,16 packages, không thêm external dependency.

Build/typecheck exit0; full TAP **325 PASS / 0 FAIL / 0 skipped** =309 baseline +6 developer +10 QA. Đây đồng thời independent clean-copy reproduction. Copied source hashes khớp original trước/sau run trong reproduction.json; actual logs tại `results/qa-isolated/check/`. Final source/evidence hashes tại `results/qa-final/source-hashes.json`, pin PLAN/DECISIONS và copied code/test/config, không pin mutable developer REPORT/README/CHANGELOG/checkpoint.

## Giới hạn và phần tiếp theo

Repository dùng trusted approvalRef, không signed/production approval service hoặc semantic detection rằng instruction text mới có weaken security. Typed mandatory permissions và immutable rule identity có checks cụ thể; ordinary conflict block không tự owner-resolve. SQL immutability/checksum không chống DB owner gỡ triggers hoặc tự forge database. Latest scoped set do repository chọn; role DB-derived, nhưng project/task/workflow refs hiện trusted caller; workflow được pin với memory hoặc first admitted task, chưa workflow graph/migration API.

Active runs dùng stored pin; rule update chỉ áp dụng new admissions. Memory authority cũ và latest rules mới có thể không match: fail closed, không tự rewrite context/checkpoint hoặc silently migrate. Legacy DB chưa rules giữ compatibility; sau rules enable, legacy source thiếu pin phải tạo qualified run/checkpoint mới theo flow được duyệt, không auto-upgrade pin.

ruleEnforcement=true là trusted adapter/driver contract. Fake chỉ opt-in synthetic support, không chứng minh enforcement instructions/network/write/commands/merge ngoài model. Native direct requests vẫn reject; chưa AGENTS/CLAUDE mapping hoặc OS permission grants. Phase4 host enforcement/approved migration/product authoring còn riêng; không Phase5 hoặc whole Phase4 completion từ scoped signoff này.
