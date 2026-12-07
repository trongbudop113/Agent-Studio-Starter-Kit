# QA độc lập — skill persistence và execution admission

**SKILL PERSISTENCE PASS — SCOPED_COMPLETE 8.1B. Phase 8 IN_PROGRESS; release BLOCKED, native/merge OFF.**

Phạm vi: persisted approved skill catalog/profile, explicit controlled-run enrollment, reservation pin và execution pin nguyên tử trước provider execute. Schema23 là opt-in headless; default/managed22 không tự migrate hoặc mở23. Chưa có XP/evaluation/UI/solo/office hoặc provider/native enablement.

## Kết quả final trên source đã sửa

Fresh independent copy **378 source files và 30 installed dependency trees**, private HOME/temp, không network/install/cold npm-ci. Source và dependency bytes/mode/link hashes trước/sau giữ nguyên. `results/qa-isolated-final/reproduction.json` status PASS.

- Default full check build/helper C/typecheck PASS và **834/834 Node tests**, 0 fail/cancel/skip; command **74.076 giây**, concurrency4/cap90 không đổi.
- Own focused **9/9 PASS** sau fresh build.
- Desktop renderer/preload build mới PASS, kiểm riêng exit0 trước chạy GUI.
- **18 actual Electron modes /148 assertions PASS** trong `electron/summary.json` với đủ18 records. Đây là hồi quy desktop schema22, không test managed schema23 rollout hay giao diện skill mới.

Final corrected-source qualification đạt lần đầu trên bản sao mới. Không gọi toàn bộ quá trình first-pass PASS: bản source trước sửa đã FAIL desktop build, giữ nguyên `results/qa-isolated/reproduction.json` cùng log. Không thay timeout/cap hoặc test assertion để bỏ lỗi browser boundary. Source mới khác đúng fix host subpath, nên không dùng Node PASS của source cũ để suy final GUI PASS.

## Findings có bằng chứng

QA-SP01 tái hiện authority options getter được đọc nhiều lần: lần đầu undefined, lần sau callback approve; old dist cho publish thành công. Log qa-authority-before-fix.log ghi 0/1 PASS. Developer đổi plain-data descriptors/proxy/accessor rejection và capture callback một lần trước filesystem work. Async rejected Promise authority bị từ chối và drain, không unhandled rejection; không dùng approvalRef fixture làm owner identity thật.

Lần isolated đầu default Node **834/834 PASS** và focused **9/9 PASS**, nhưng fresh desktop build FAIL vì Node util import trong provider-sdk index bị browser bundle kéo vào. Reproduction/check/build logs giữ nguyên FAIL; chưa có independent GUI assertions ở lần đó. Root GUI dùng bundle cũ sau command chain cũng không được coi fresh-source qualification. Fix tách host-only normalizer sang ./skill-admission, SDK root giữ browser-safe contracts/type. Không nới sandbox hoặc chuyển preload sang Node để qua build. Current focused9/typecheck/fresh desktop build và final fresh-copy qualification đã PASS như bảng kết quả ở trên.

Matrix focused đầu có 8/9 do QA regex kỳ vọng role mismatch ở guard muộn, trong khi rules guard đã từ chối đúng RULE_PIN_STALE trước đó. Mở regex nhận đúng earlier fail-closed classification; giữ log, không gọi đây business regression. Provider-open counter vẫn bằng0 và không có execution row.

## Independent negative matrix

Chín case kiểm authorization accessor/host admission Proxy zero-get traps; rejected async hook/no unhandled/no writes; global skill ID/version equivocation và publication CAS; SQL fault reservation rollback cả step/child context; unenrolled legacy input không thêm skill và không retrofit sau reservation; thiếu role selection; omitted skill envelope và đổi live role không mở provider; no-op replacement schema trigger bị từ chối trước journal mode/bytes mutation; actual managed22 state inspector và default constructor từ chối23 byte-identical; direct reserve/record yêu cầu transaction, hash corruption của global version registry bị phát hiện.

Developer thêm execution-pin SQL fault rollback, new catalog/profile không thay old enrolled pins, reopen/cross-process readback, actual provider-input durability, quota/cancel state và task requirements drift. Các tests này được full suite chạy lại, không phải real provider/OS test. Skill instruction text là literal trong bounded envelope trước reserved inputHash; effective rules/capabilities/identity vẫn enforce hiện hành.

## Giới hạn bắt buộc

Opt-in schema23 có cùng-DB transaction cho reservation/skill-step và execution/skill-execution, không sidecar skill store. Managed protocol1/schema22 vẫn từ chối23 trước mutation; không packaging/updater migration permission cho23. Reopen23 phải explicit skills option; thiếu authority hook vẫn đọc/enforce persisted pins, mọi mutation default deny.

Catalog/profile approval hook là trusted host contract synthetic trong test, không production owner identity proof. Enrollment chỉ controlled revision0 chưa có step; live Agent→Role/current input/context/rules vẫn được admission kiểm trước provider execute. Catalog update không tự áp dụng run cũ. Skills không mở permission, bỏ QA, xoay account, merge hoặc provider.

Release giữ BLOCKED theo ADR019; Phase8 chưa toàn bộ COMPLETE. Không đổi 30 yêu cầu, không cài dependency/network/account thật. Initial failures và sửa source/browser boundary phải được ràng buộc manifest, không sửa evidence cũ hoặc gọi original isolated run PASS.
