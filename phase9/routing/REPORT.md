# Phase9.2A — Routing Designer theo nhu cầu

Ngày2026-12-08. Owner “tiếp tục”, ADR024. **9.2A SCOPED_COMPLETE** sau independent QA; scope headless explicit schema27. Release BLOCKED/native+mergeOFF, wholePhase9 IN_PROGRESS.

## Kết quả triển khai

Main gửi assessment/policy reference/reason/impact flags đã duyệt. Bất kỳ impact screen/UX/navigation/component/app phải có Designer; backend không có impact giữ ba role và skip reason. Exact Agent/role IDs được pin; task-skill policy purpose phải khớp chức năng từng actor. Designer giữ mandatory project/system/design-system/requirements context9.1.

Graph mới có Analyst→analysis review→optional Designer→design review→Developer→QA→owner review, với bounded rejection/requirements conflicts/QA-failure counters. Routing/create không dispatch worker hoặc tự approve review. Graph/Agent selectors/pins bất biến; thay nhu cầu của active task không tự sửa graph, cần migration/newrun được review riêng.

Create canonicalizes request để retry không đổi nội dung trả cùng run hiện tại; payload khác dùng cùng run ID bị conflict. Private transaction-composed repositories tạo workflow/version/run, controlled flag, context, task-skill enrollment và route record atomically. SQL failure rollback mọi phần, không để run có thể chạy thiếu route.

Reserved approvalRef bind canonical request hash; routeCreate internal gate và routeVerify riêng chặn raw/global/private repo bypass. Guard kiểm durable row, graph/hash, exact active members/roles, full initial context so approved input, latest requirements/decisions/context marker và enrollment hash. Planning và core/journal admission kiểm sau async capability preparation; metadata/role drift chặn trước provider mở.

Assessment/join-skip reason/receipt trong context knowledge, đi vào compiled9.1 input. Không nhận role/provider/account/authority từ renderer hoặc tự xoay người khi quota. Design review là existing analysis/artifact-hash mechanism phân biệt bằng nodeId, không được gọi signed owner proof hoặc thiết kế đã verified-content.

## Kiểm thử

Root6focused và independent14adversarial cases kiểm full3/4roles actual Fake core, no-auto-dispatch, required-context/purpose, transaction rollback/canonical retry/reopen/schema, bounded3QAloops. QA thêm raw/private create/advance/handoff bypass, metadata mất/corrupt, afterawait mutation/provideropens0, role drift, authoritygetter/Promise/default deny, reader reentry,3designrejectpause và rehashedinitialcontext binding. Focused nằm trongfullregression, không cộng hai lần.

Developer build/helper/typecheck và958/958Node PASS, source420files giữ nguyên; testaggregate101.447s trên2sequentialcomplete shards cap90s/concurrency4 mỗi shard/tổngbudget180s. Fresh browser/preload build và21legacy Electron modes/177checks PASS. Independent final fresh-copy đạt958/958Node,14focused nằm trong958 và21legacy GUI/177checks;426frozen files/30dependency trees giữ nguyên SHA/size/mode/link. Exact119test-file manifest đầy đủ/disjoint; QA testsaggregate99.276s, shard54.916s/44.359s. R01–R08 được independent reviewer chốt PASS tại QA-REPORT.md, final-audit.json PASS. Bằng chứng final ở results/developer-final/check/, developer-electron-final/, qa-isolated-final/. Fail/fixture corrections tại FINDINGS.md và logs, không rewrite lịch sử.

## Scope và rủi ro

Assessment là structured facts do trusted main duyệt, không autonomous NLP impact classifier; policyRef/approvalRef không tự xác minh danh tính owner hoặc external policy service. Reader/OS/process/credentials/provider quyền thật tiếp tục các gate hiện hành. Synthetic execution chỉ chứng minh contracts.

Schema27 chỉ explicit headless, legacy22/25/26 byte refusal giữ; chưa managed27 migration/backup/update/rollout. Electron nếu đạt chỉ regression21legacy modes, chưa routingUI27. Không network/install/auth/sign/deploy/merge hoặc release enablement.

9.2A chưa thực hiện artifact-content verifier, criterion/readback acceptance/rejection receipts, master consumer graph/consistency hoặc báo cáoUI. Những phần này vẫn9.2B/9.3; không chốt toànPhase9.2/Phase9 từroutingPASS. Tiếp theo là verified handoff hai chiều trên routing/pins đã kiểm chứng.

## Chốt và changed files

9.2A SCOPED_COMPLETE routing headless; không blocker trong scope đã kiểm. Whole9.2 vàPhase9 vẫn IN_PROGRESS. Code changes so9.1: packages/database/src/team-routing.ts,index.ts,workflows.ts; tests/team-routing-helpers.ts,team-routing.test.ts,qa-team-routing.test.ts. Danh sách máy đọc tại results/changed-code-files.txt. Checkpoint tại results/checkpoint.json; historical9.1checkpoint và mọi evidence cũ giữ nguyên. Không install/network/provider thật/sign/deploy/merge; releaseBLOCKED/native+mergeOFF.
