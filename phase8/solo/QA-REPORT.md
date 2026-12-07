# QA độc lập — solo role/Agent và controlled team handoff

**SOLO MODE PASS — independent controlled-environment qualification. Phase8 IN_PROGRESS; release BLOCKED, native/merge OFF.**

Phạm vi headless solo workflow/version, đúng Agent/role/profile/skill pins, permission ceiling và durable handoff có kiểm soát. Chưa solo UI/chat, provider/native enablement, office dashboard hoặc toàn Phase8. Các profile/approval references trong test là synthetic host configuration, không production owner identity proof.

## Kết quả independent thực tế

Fresh isolated copy gồm **387 source files và 30 installed dependency trees**, source/dependency bytes/mode/link hashes trước/sau không đổi. Private HOME, TMPDIR=/private/tmp, PATH chỉ Node + /usr/bin:/bin; không network/install/cold npm-ci. `results/qa-isolated/reproduction.json` status PASS.

- Fresh build/helper C/typecheck PASS, default **865/865 Node tests**, 0 fail/cancel/skip; command **80.082 giây**, concurrency4/cap90 giữ nguyên.
- Own focused **9/9 PASS**, tổng focused developer6+QA9 là15 trong full suite.
- Fresh desktop build PASS riêng exit0; **18 actual Electron modes/148 assertions PASS**. Đây là regression desktop schema22, không solo GUI/schema25 managed rollout.
- Standalone solo recovery script `SOLO_RECOVERY_PASS`, có source hash/copy cùng path, chạy riêng ngoài865 test count.

Hai lượt root default trước đó FAIL: 864/865 ở synthetic CLI help fixture; bounded exact retest 863/865 ở CLI fixture observation/version. Không có cap90 expiry; nguyên nhân chưa xác định, không kết luận solo gây ra hoặc môi trường root là nguyên nhân. Focused root case PASS không xóa full FAIL. Independent clean-env PASS là bằng chứng riêng, không gọi old root default PASS hoặc mọi lần chạy đều đạt. Các logs trước đều giữ nguyên. Root sau đó chạy đúng một lượt controlled private HOME/TMP/PATH trên source hiện tại, cùng default script/concurrency4/cap90 và đạt865/865, command77.758 giây. Environment source snapshot giữ nguyên. Đây là method/env prerequisite khác được ghi rõ, không bằng chứng nguyên nhân hai FAIL trước hoặc root default global luôn đạt.

## Finding và focused QA

QA-SO01 actual FAIL: solo completed/cleaned được handoff, sau đó thay targetContextHash trong stored transfer và rehash body; retry cùng payload vẫn trả success vì chỉ kiểm self-hash/request/target. `results/qa-transfer-before-fix.log` giữ0/1 và Missing expected exception. Đây semantic proof coherence failure, không tự chạy provider hoặc mở quyền.

Fix xác minh lại source historical finish/sequence/cleanup/skill/parent pin, target initial context revision1/control/enrollment/workflow metadata và canonical transfer provenance, thay vì chỉ tin transfer self-hash. Không ràng buộc latest target/source context để phá legitimate retry. Final focused 9/9 và typecheck PASS; SO09 xác minh target đã advance và source context có revision mới vẫn retry đúng một target, không tạo execution.

Own matrix còn kiểm read-only profile cho analysis/QA/custom, arbitrary role ID không hardcode; handoff SQL fault rollback target run/context/enrollment/transfer rồi retry đúng một lần; same-role wrong Agent bị deny; stricter mandatory rules không bị development profile/skill vượt; raw completion trước core handoff và missing cleanup bị từ chối; rehashed assignment identity sai không khớp workflow/root context; reopen giữ assignment/skill pins và cross-project transfer không tạo target; no-op schema trigger và actual managed22 inspector từ chối25 trước mode/bytes mutation.

Một QA fixture tăng strict deny ban đầu kỳ vọng step bị hạ write quyền, nhưng rule engine hiện hành từ chối mandatory conflict sớm với MANDATORY_RULE_CONFLICT. Assertion được đổi sang đúng fail-closed contract, log qa-rules-focused.log giữ riêng; không gọi đó business bug hoặc nới quyền. Log initial matrix 7/8 có SO01 thật trước sửa; final9 là source đã sửa.

## Semantics được kiểm và giới hạn

Solo dùng existing WorkflowCoordinator/core và immutable workflow chọn exact Agent, không renderer direct launch. Profile purpose do host duyệt độc lập tên role; analysis/QA/custom read-only, development chỉ có trần write/commands được duyệt, network/merge deny. Effective rules/current identity/capabilities vẫn có thể từ chối. Skill text không mở quyền.

`solo-output-complete` chỉ nghĩa output solo xong, không independent QA PASS hoặc owner merge approval. Pause quota/cancel/auth/error/conflict không tự chuyển Agent/account/role hoặc dispatch team. Handoff chỉ thao tác rõ ràng từ completed source có trusted cleanup và evidence pin; target controlled revision0, skill enrollment và context/provenance được commit một transaction, không dispatch provider, không copy merge approval hoặc replay completed side effects.

Handoff receipt refs là bằng chứng recorded, không tự xác minh artifact/test nội dung ngoài filesystem hoặc danh tính owner. Actual local cleanup chỉ thuộc fixture supervisor hiện có, không OS credential isolation. Same payload retry trả target hiện tại đã tồn tại; payload khác conflict, không tạo team run khác.

Schema25 chỉ opt-in solo+skills; evaluation API không tự bật dù schema có evaluation tables. Default22/skills23/evaluation24 và managed22 từ chối25 trước mutation. Chưa managed packaging/schema25 migration/rollback rollout. No-op immutable trigger checks chỉ corruption detection trong tested boundary, không chống same-user host có thể sửa toàn DB.

EXT03 headless foundation có bằng chứng riêng, không nghiệm thu toàn UI/interaction; role/Agent/account/provider vẫn độc lập. Release giữ BLOCKED theo owner ADR019; native/merge OFF. Final source/evidence manifest và checkpoint chỉ chốt scope này, không thay các gate còn lại.

## Coverage không suy rộng

Chưa có dedicated solo-authority async/Proxy negative mới hoặc auth-required E2E mới trong own focused matrix. Full suite có các guard liên quan ở module khác nhưng không tự chuyển thành solo-specific proof. Developer quota/cancel/reopen cases là bằng chứng riêng; native credentials hoặc production stop authority không được kiểm. Final báo cáo giữ các ranh giới này dù full tests đạt.

## Recovery proof riêng

QA chạy lại script riêng trên source copy: fake stream hang, lease fenced qua journal khác, explicit cancel/idle/cleanup, owner/supervisor/readback fixture refs, enter recovery, reopen, resume rồi tạo step mới. Assignment/hash, stable Agent/Role và selected skill hash giữ nguyên; step mới trỏ recoverySourceId và hoàn tất qua core/finish. Đây là synthetic in-process interrupt/recovery, không actual OS process kill hoặc native checkpoint restore. Script không nằm trong865 tests và không được cộng thành GUI assertion. Actual team SIGKILL tests inherited là scope khác.
