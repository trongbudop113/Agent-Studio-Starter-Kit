# Phase9.2B — Bàn giao có kiểm chứng

Ngày2026-12-09 (Asia/Saigon). Scope: headless explicit schema28, artifact/criteria/readback contract trên routing27. **9.2B SCOPED_COMPLETE** sau QA độc lập H01–H08; chưa nghiệm thu toàn9.2 hoặc Phase9. Release BLOCKED; native và merge OFF.

## Triển khai

Policy versioned do host duyệt gắn canonical task definition, đầy đủ AC01..N, text nguyên bản và required stages; mọi criterion bắt buộc có QA. Fresh route khai báo exact policy hash trong request được routing authority duyệt; enroll và route/workflow/context/skill pins cùng transaction. Không adopt hoặc sửa run đang hoạt động.

Main reader materialize actual bounded text theo opaque project/ref/revision/kind/hash. Manifest phải map mọi artifact/test vào criterion; host verifier kiểm verdict và evidence; completed không vượt required criterion hoặc blocker. Shared text-safety giữ nguyên Git semantics, áp cùng heuristic trước lưu handoff; không khẳng định phát hiện mọi secret.

Offer chỉ từ source terminal đã admitted, đúng input/context/rules/skill/sequence/cleanup; offer và workflow finish/cursor ghi nguyên tử. Direct finish và replay kiểm verified evidence. Review bind exact offer hash; delivery theo actual branch sau review, gồm source/recipient Agent, revision, requirements/decisions/policy và contents/checks. QA fail quay Developer, design rejection quay Designer, conflict theo typed workflow hiện có.

Readback có objective, criteria đã xong/chưa xong và next node cùng exact hashes/recipient. Immutable accept/reject receipt, latest receipt cho latest delivery mới có hiệu lực; reject supersedes acceptance trước admission,3rejects đòi owner,32decision/offer cap. Compiled next input chứa actual delivery và receipt trước inputHash; admission kiểm lại sau capability await. Owner review cuối sau khi đề xuất phải có readback trước khi duyệt; không merge.

## Phạm vi bằng chứng và giới hạn

Readback ở mốc này là structured contract được trusted host attestation. Module không tự launch model/read-only session, không chứng minh mô hình đã hiểu và không xác thực owner bằng chữ ký. Host phải kiểm actor/session/read-only tools trước authorize. Không lưu hidden chain of thought. Synthetic test host dùng structured response; không gọi đó là actual provider comprehension.

Criterion verifier/immutable version reader do main inject, phải enforce scope/quyền ngoài model. Hai-pass content recheck và SQLite locked transaction chặn drift được kiểm trong callback contract; không phải atomic multi-file filesystem snapshot hoặc boundary trước malicious host/SQL owner. Không general business evaluator hoặc arbitrary test-command executor.

Default22/devsolo25/taskSkills26/routing27 không tự bật28. Chưa managed28 migration/backup/update/rollout, handoffUI28, provider/OS/credential/supervisor/owner qualification. Electron suite nếu đạt chỉ chứng nhận hồi quy21legacy modes. Master component graph/complete consumer impact/propagation verifier,9.3reportUI và9.4whole-phase E2E còn tiếp tục.

## Kiểm thử và kết quả

Developer final frozen source build/C helper/typecheck và982/982Node PASS:121test files,2shard tuần tự513+469, concurrency4, cap90s/shard, tổngbudget180s; aggregate107.487s.425source giữ nguyên.8root+16independentfocused nằm trong982, không cộng lặp. Fresh renderer/preload build và21legacy Electron modes/177checks PASS. Independent clean-copy đạt982/982Node,16focused nằm trong982,21legacy GUI/177checks;431source/config/driver và30installed pinned dependency trees giữ nguyên hash/size/mode/link. Exact121test-file coverage/disjoint2shards, aggregate107.829s, caps/concurrency giữ nguyên. Dependency copy không cold npm ci hoặc publisher-signature verification. Evidence trước sửa/fixture corrections giữ trong [findings](FINDINGS.md); không dùng lần chạy trước sửa để nghiệm thu source cuối. H01–H08 tại [plan](PLAN.md) và [QA độc lập](QA-REPORT.md), final-audit.json PASS. Evidence final: results/developer-final/check/, developer-electron-final/ và qa-isolated-final/. [Checkpoint](results/checkpoint.json) giữ exact hashes và parent9.2A; historical checkpoints không sửa.

## Chốt mốc và bước tiếp theo

Không blocker trong scope headless contract đã kiểm. Whole9.2/Phase9 vẫn IN_PROGRESS: tiếp tục master component/complete consumer impact và consistency verifier; sau đó report từng Agent/tổng hợp owner/UI9.3 và E2E9.4. Actual restricted-session readback, provider/OS/credential/supervisor/owner, managed rollout và signing/notarization/release giữ gate riêng; inherited CLI availability findings không được coi đã giải quyết bởi regression PASS.

Changed code so parent9.2A: database index/team-routing/workflows và verified-handoff mới; shared SDK text-safety export với Studio alias giữ nguyên semantics; root helper/test và independent QA test. Exact10paths tại results/changed-code-files.txt. Plan/findings/report/QA/ADR025/status/changelog và reproducible evidence/checkpoint được cập nhật. Không install/network/real auth/sign/deploy/merge. Release BLOCKED; native và merge OFF.
