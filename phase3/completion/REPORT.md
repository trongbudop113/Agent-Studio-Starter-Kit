# Phase3 headless completion — cross-provider và live memory adoption

Ngày 2026-11-28, Asia/Ho_Chi_Minh; ADR013 ghi owner chấp nhận giữ native disabled/gate riêng, chuyển Phase4 sau headless QA. Đây không đổi blocker native thànhPASS hoặc chứng nhận full application disaster recovery.

## Cross-provider portability

Hai adapter SDK synthetic có provider IDs/profile/account khác nhau, mỗi execution chạy childprocess JSONL thật qua StdioJsonProcess. Source run cancelled, checkpoint published, owner approval rebind sang target; RecoveryCoordinator portable context/counter/readback/core/journal giữ agent/task, requirements/decisions/context/policy và target binding. Cases target completed/quota/cancel/readback mismatch đều kiểm launch/close counts và không tự retry/rotate; metadata persist-before-delivery vẫn do core/journal hiện có.

Đây không là Codex/Claude/Gemini integration hoặc real tokenizer. Counter dùng deterministic UTF8 fixture units, processes không gọi provider/auth/model/network. Child stdin/context được kiểm có requirements/decisions, không dùng native session để chuyển hidden reasoning. Cleanup confirmation là local, không remote ack.

## Restore vào live journal

planBackupAdoption/adoptBackup verify external backup digest/scope/schema/artifact checksums trước truy cập memory adoption. Target phải đã có approved context cùng project/agent/task và agent chưa archived. Imported requirements, decisions, rule hashes, workflow, completed steps và pending actions phải bằng target; knowledge có thể restore từ backup sau review. Không cho backup ngầm đổi requirements hoặc lùi completed effects. Full target execution/account/binding/claim/proof/policy/archives không import, xóa hoặc reset.

SQLite schema9 lưu adoption receipt/audit và publication barrier. Plan hash pin targetcontext/content/agent revision/latesttask epoch+state/latestexecution/checkpoint/claims/proofs/barrier cùng source/backup digests; recompute trong BEGIN IMMEDIATE trước new context revision+audit+barrier. Reject running/pausedquota/pausedauth task, stale plan, replay cùng source snapshot (kể cả envelope reserialize đổi backup digest) hoặc malformedreceipt. Audit immutable; barrier chỉ tăng, không delete. Không claim source chưa thực thi: backup không chứa source claims nên sourceClaims=unknown.

adopted.executable=false: không tạo executable checkpoint, execution hoặc recoveryclaim. Chỉ execution mới admitted sau adoption (epoch>=barrier) mới publish checkpoint cho context mới; sửa context revision đơn thuần không đủ, nên engine cũng reject terminal execution cũ. Filesystem publish thất bại có thể để orphan bytes nhưng không index executable checkpoint. Ledger phía đích vẫn là authority; không restore fresh/lost DB/accounts hoặc override sideeffects từ source bằng một backup cũ. Supervisor/sideEffects/approval refs là trusted application receipts, không signed authority/OS proof. Physicalpurge không được triển khai hoặc cấp phép.

## Provenance và evidence

Initial developer run giữ FAIL từ premature close-count assertion và fixture tạo claim sau context đã đổi; sửa fixture chờ local idle và tạo claim trước context mutation. Một compiler run thiếu import strictKeys đã FAIL, import sửa rồi chạy lại. Không thay log lỗi thànhPASS. Independent QA audit/negative tests và clean-copy reproduction trong QA-REPORT.md/results/; finalcounts/hashes/checkpoint ghi actual source cuối.

## Phase gate

Native tokenizer/full request/model/output/tool và real sandbox/account qualification vẫn BLOCKED ở native/MATRIX, provider thật vẫn disabled. Theo approval ADR013, các blocker đó chuyển thành gate enablement riêng; không cản triển khai ruleengine headless Phase4 sau QA headless completion PASS. Claude real-account testing tiếp tục deferred; không countingAPI/billing/auth mới, deployment/merge/productiondata hoặc physicaldelete.

QA còn thu diagnostic same sourceDigest/new envelope digest cho phép adoption revision3→4 trước fix. Đã chốt semantic one-shot theo scope+sourceDigest bằng unique index và plan guard; diagnostic ban đầu không phải assertion FAIL. Sau khi chốt semantic policy, QA-C08 đã thu actual FAIL trên code cũ trước rebuild, rồi kiểm lại source fix. Evidence diagnostic/FAIL/retest giữ riêng trong results/.

## Kết quả cuối và transition

**Build PASS, typecheck PASS, 293 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở developer-final2 và QA isolated final (đồng thời clean offline reproduction). Tổng293 =278 baseline +7 developer +8 QA. Cài sạch offline --ignore-scripts PASS, source-copy/hashes được đối chiếu. Cross-provider/process tests và adoption policy tests đều fixture-only; xem QA-REPORT.md và results/checkpoint.json.

Headless Phase3 gate **CLOSED theo phạm vi owner-approved ADR013**. Không đóng native qualification hoặc tuyên bố fullAC09/AC11 production đạt. Phase4 E05 được phép bắt đầu; Phase5/workflow/UI/release chưa được cấp quyền. Predecessor policy checkpoint giữ nguyên; final source/evidence/approval/hash chain không dựa Git commit vì repo unborn.
