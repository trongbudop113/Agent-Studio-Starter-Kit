# QA độc lập — kế hoạch Phase9 master/consumer consistency

Ngày2026-12-09 (Asia/Saigon), reviewer `/root/phase92c_qa`. Chưa có verdict; chưa chạy tests cho implementation mới. Release BLOCKED/native+mergeOFF.

Phạm vi yêu cầu P9-16–19: nguồn master/reference/import duy nhất, complete direct+nested component→screen→app dependency graph, current inventory/provenance, design-to-code mapping, full approved matrix và version/migration/rollback. Không suy static import hoặc screenshot diff thành chứng minh UX đúng mọi trạng thái.

| Nhóm | Adversarial checks dự kiến |
|---|---|
| Source authority | strict plain-data, getter/Proxy/Promise/accessor callback denied; no sensitive values in errors |
| Inventory | project/hash/generation mismatch, missing/orphan consumer, unsupported import/dynamic resolution, duplicate ID/path, cycles/bounds |
| Impact | direct+nested consumers, one missing screen/app, detached clone/fork, unmapped implementation/master/token/version |
| Matrix | exact states×variant×viewport×theme×locale coverage, duplicate/missing/extra rows, false PASS, NOT_RUN/BLOCKED/NA without approval |
| Cross-app | pinned old version stays pending; exact approved migration/rollback/compatibility, no forced global sync |
| Handoff | exact report/artifact/criterion scope and current source hashes; stale/subset report cannot authorize next execution |
| Qualification | supported static scanner on actual repo + controlled propagation fixture, full Node/typecheck/build, actual21legacy Electron regression, clean-copy source/dependency hash/size/mode/link audit |

Không thay approved requirements, cài dependency, gọi mạng/provider thật, đọc credential, sửa production, deploy/release hoặc merge. Tests QA sẽ độc lập với root tests; những bug thực phải có before/after evidence. Chỉ chốt acceptance trong scope implementation được kiểm thực, giữ unknown/unsupported rõ ràng. QA/owner/OS authority vẫn được enforce ngoài model.
