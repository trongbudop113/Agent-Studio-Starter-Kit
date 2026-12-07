# QA độc lập — Recovery trust policy

## Kết luận và phạm vi

**PASS có giới hạn** cho recovery trust contract và persistence trên fixture. Reviewer `/root/phase0_qa` giữ nguyên, độc lập implementation; không thay account/reviewer, business edits, real CLI/auth/profile/control/token/network/model. Không chứng nhận OS sandbox hoặc bật native providers; chưa đóng toàn Phase3, không Phase4.

Đã audit SDK policy normalizer; core snapshot/prelease guard; SQLite schema8 và recovery admission; engine/coordinator source pin; account-manager capability selection. QA chỉ thêm `tests/qa-recovery-policy.test.ts`, evidence/báo cáo. Source/evidence hashes tại `results/qa-final2/source-hashes.json`.

## Lỗi đã tái hiện và retest

Trước fix, QA-P01 tạo execution nguồn untrusted với synthetic sandbox=true + flag=true, cancel/checkpoint rồi hạ current caps sandbox=false. Recovery vẫn chạy do engine hardcode trusted-fixture. Assertion mong reject thực tế FAIL: `Missing expected rejection.` Evidence nguyên trạng tại `results/qa-negative-initial/tests.log` và summary/runtime digests. Đây là captured failure của gap developer đã phát hiện, không phải discovery độc lập khác hoặc test giả lập kết quả cũ.

Fix lấy trust từ latest failed/cancelled/interrupted source, default fresh attestation=false, persist policy, preflight và recheck source ID qua await, admission kiểm policy/caps trong writer transaction. QA-P01 retest PASS.

Lượt toàn suite `results/qa-candidate` còn FAIL một existing test `crashed next-step...` vì raw fixture begin thiếu explicit trusted-fixture policy; default legacy/missing policy mới cố ý untrusted. Developer sửa fixture để ghi policy đúng ý định synthetic, không nới boundary. Giữ evidence FAIL đó. Lượt cuối sau sửa đạt như dưới.

## Kiểm thử cuối

Lệnh: `node scripts/check.mjs phase3/policy/results/qa-final2`.

Build/typecheck exit0; TAP **278 PASS / 0 FAIL / 0 skipped**: baseline265 +6 developer +7 QA. Count là số tests, không thay số acceptance criteria.

| Test QA | Expected và actual |
|---|---|
| P01 | Không upgrade untrusted khi sandbox capability đã hạ; không execution record. PASS |
| P02 | Sandbox=true hiện tại vẫn không cho dùng lại attestation=true của source; cần fresh flag. PASS |
| P03 | Fresh flag đúng cho phép fixture recovery, caller trust override bị bỏ qua, mutation options sau tạo stream không thay policy; persisted/frozen untrusted=true. PASS |
| P04 | Genuine schema7 bỏ policy table, migrate/reopen giữ source record; policy thiếu mặc định untrusted/false, recovery không tự thành trusted. PASS |
| P05 | Execution nguồn mới untrusted xuất hiện trong capability await: reject trước counter/driver, cả hai count=0. PASS |
| P06 | Fresh flag snapshot qua token-count await; driver nhận frozen untrusted policy và continuation lưu đúng policy. PASS |
| P07 | Raw journal admission không bypass: trusted upgrade, thiếu fresh flag hoặc sandbox capability=false đều reject và không record; valid untrusted policy mới được admit. PASS |

Lượt `qa-final` 277 PASS giữ nguyên; source sau đó bổ sung capability/policy verification thứ hai ngay trước driver và developer test downgrade sandbox trong token count (không gọi driver/claim), cùng strict explicit-null flag rejection. Lượt `qa-final2` kiểm source cuối này.

Developer regression bổ sung strict policy schema, immutable policy update/delete triggers, current sandbox preflight trước readback/claim, proof admission và explicit retry sau thiếu flag. Các tests fixture-only; no tools/model/account thật.

## Rủi ro và blockers còn lại

`externalSandboxVerified` là boolean từ trusted host, không có chữ ký hoặc OS attestation; thời điểm “fresh” được bảo đảm bằng việc không tự kế thừa flag cũ, không thể tự xác minh caller nói thật. Adapter sandbox capability cũng thuộc trusted contract. Policy immutability ở application/SQLite trigger boundary, không chống owner trực tiếp sửa database hoặc gỡ trigger. Raw journal/claim API là trusted metadata API, không tự execute model.

Coordinator kiểm policy trước count/readback và recheck source qua async boundaries; journal admission là fence cuối sau capability await. Direct byte-only engine recovery vẫn có thể cấp one-shot claim trước capability lookup cuối; nếu capability bị hạ thì fail closed, claim không tự reclaim/retry. Không suy ra backend thật enforce tools/output hay remote cleanup acknowledgment.

Native providers vẫn unsupported cho strict controls; tokenizer/effective full request/model/output/tool mapping và real-provider authorization/isolation qualification còn gate riêng. Không tự enable, rotate account, đổi integration route hoặc đóng toàn Phase3 từ scoped QA này.


## Xác nhận QA trong workspace tách biệt

Theo docs/13-SECURITY, đã bổ sung **isolated source-copy QA**; kết quả chạy trong checkout trước đó không được gọi là workspace-separated. Runner tái lập `python3 phase3/policy/results/qa-isolated/run.py` tạo private temporary source copy, copy102 source/config/fixture files; loại dist/node_modules/tsbuildinfo/.git và không copy auth/profile/control. Không cần Git commit/worktree. Installed dependencies được build mới từ source copy, không dùng dist của developer.

Pinned npmCLI11.6.2 từ metadata đã chỉ định, empty HOME + empty user/global npm configs, PATH/HOME/TMPDIR và npm paths allowlist. Cache riêng khởi tạo mới rồi seed **chỉ local pinned npm `_cacache`** để npmci offline; không gọi mạng, không dùng `~/.npm` hay cấu hình auth. Không tuyên bố cache vẫn rỗng: cache rỗng hoàn toàn không đủ chạy offline ci. `npm ci --offline --ignore-scripts --no-audit --no-fund` exit0,15 packages; build/typecheck/full **278/278 PASS**,0FAIL,0skipped với TMPDIR=/private/tmp. Source-copy102 files giữ nguyên sau run, hashes khớp source gốc; các common source hashes cũng khớp final QA snapshot trước đó. Đây đồng thời là independent clean-copy reproduction, không chạy realprovider.

Evidence tại `results/qa-isolated/`: runner, install/npm-version logs, reproduction.json và check logs/summary. `results/qa-final2/source-hashes.json` bổ sung isolated evidence hashes. Tách workspace giảm ảnh hưởng developer artifacts; không thay thế sandbox permission enforcement hoặc chứng minh OS isolation cho untrusted model workloads. Scoped PASS và các native/attestation blockers giữ nguyên.
