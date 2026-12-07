# QA độc lập — synthetic evaluation và per-Agent level

**EVALUATION LEVEL PASS — SCOPED_COMPLETE 8.1C. Phase 8 IN_PROGRESS; release BLOCKED, native/merge OFF.**

Phạm vi: benchmark và policy versioned do trusted host phê duyệt, không production default thresholds; attempt trước launch bind skill/step/input/Agent/Role; actual validated provider message được journal collector chấm exact UTF8 trong cùng append transaction. Không self-score, fine-tuning hoặc permission increase.

## Final qualification thực tế

Fresh isolated copy gồm **382 source files và 30 installed dependency trees**, private HOME/temp, không network/install/cold npm-ci. Hash source và toàn dependency bytes/mode/link giữ nguyên trước/sau; `results/qa-isolated/reproduction.json` status PASS lần đầu trên source cuối.

- Fresh build/helper C/typecheck PASS; default **850/850 Node tests**, 0 fail/cancel/skip, command **77.594 giây**/TAP77.563 giây, concurrency4/cap90 không đổi.
- Own focused **10/10 PASS** sau fresh build. Tổng focused developer6 + QA10 là16 trong full suite.
- Desktop build mới PASS rồi **18 actual Electron modes /148 assertions PASS**, summary đủ18 records. Đây là hồi quy desktop schema22, không GUI evaluation hoặc managed schema24 rollout.

Hai FAIL trước sửa ở dưới vẫn được giữ; không gọi mọi lần thử đều PASS. Final corrected-source run không cần retry hoặc đổi timeout. Bằng chứng: check/summary.json, check/tests.log, focused-skills.log, electron/summary.json và reproduction.json.

## Findings và retest focused

QA-EV01 actual FAIL: đổi attempt.expected thành WRONG và rehash trong fixture SQL-corruption, immutable benchmark vẫn FAKE_OUTPUT; actual output WRONG được tính pass1. Log qa-attempt-before-fix.log giữ0/1. Developer reconstruct attempt từ benchmark/case/policy/step/input/skill/Agent/Role và indexed row columns; read definition normalize schema/hash/kind/id/version/approval. Final negative từ chối đúng, không để self-consistent body hash đổi đáp án benchmark.

QA-EV09 actual FAIL: output WRONG, đổi fragment bytes/matched flag rồi rehash result/fragment refs; original SHA vẫn của output sai nhưng progress chấp nhận. Log qa-fragment-before-fix.log giữ0/1. Fix recompute claimed-match digest từ expected UTF8 slice/offset/count và đối chiếu actual message audit sequence trước terminal, bounded metadata. Final case từ chối đúng. Không gọi đây chống mọi arbitrary SQL rewrite bởi same-user host; là semantic coherence/tamper detection hữu hạn.

Focused final 10/10 PASS và typecheck PASS. Test gồm fragment ASCII boundaries exact, output mismatch/no raw output leak trong evaluation/result/event tables, result SQL fault rollback cùng terminal event, invalid/sparse/accessor policy/default-free validation, quota sau message không earn level, no-op schema trigger/future reader refusal byte-identical, result terminal sequence rehash corruption, cùng stable Agent/sample không được farm qua run/execution/policy version mới. Policies/outputs/approval references đều synthetic fixture; không proof production owner identity.

## Semantics và privacy

Benchmark expected answers là synthetic data được duyệt. Raw provider output không giữ trong general execution audit hoặc evaluation fragment/result; chỉ bytes/digest/match metadata. Không xem hash của một output là bảo đảm không chứa thông tin nhạy cảm; chỉ use-case synthetic evaluation được qualify. Host observer nhận text từ actual validated event, caller score không có API.

Exact-utf8-v1 mã hóa từng message riêng, không trim/normalize và không surrogate carry. QA ASCII-fragment test không chứng minh logical joined Unicode invariance; surrogate pair tách message có thể fail theo contract đã ghi. 4096-byte answer và bounded fragments giới hạn metadata; overflow không được tính PASS. Error/quota/cancel không earn evaluated score/level.

Level policy không tự có thresholds mặc định. Owner cho phép configurable versioned policy; test dùng cấu hình synthetic có approval fixture, không chọn công thức production cho owner. Level/phần trăm phản ánh benchmark/policy hash đã pin, không bảo đảm năng lực tổng quát hoặc lần sau luôn tốt hơn. Progress theo stable Agent/Role; không reset/tăng quyền vì account/provider thay đổi.

## Compatibility và gate

Schema24 explicit evaluation+skills opt-in headless. Default22, skills23 và managed22 giữ refusal trước mutation. Chưa cho phép managed rollout/migrate app state24, GUI evaluation/level hoặc native/provider/merge. Durable policy/benchmark/attempt/result có immutable triggers và bounded read; historical pins không thay latest catalog.

Phase8 đang triển khai. Release BLOCKED, không chốt toàn EXT01/Phase8, không thay independent QA, production authorization hoặc current rules. Before-fix FAIL và final suite evidence sẽ được ràng buộc manifest sau docsDONE; checkpoint cha giữ nguyên theo historical source boundary.

## Giới hạn coverage

Milestone này không có dedicated evaluation-authority async/Proxy hoặc đổi account/rebind E2E mới; không suy việc inherited skill-authority tests đã PASS thành proof cụ thể đó. Chưa benchmark accuracy/curriculum tổng quát hoặc bất kỳ real model training. Sample dedup test thực tế kiểm cùng Agent/benchmarkHash/caseId qua run/execution/policy version mới; benchmark version mới là track có pin khác, không gọi thành cumulative XP bonus. Level theo cấu hình test là dữ liệu đo hữu hạn, không quyền hoặc chất lượng bảo đảm.
