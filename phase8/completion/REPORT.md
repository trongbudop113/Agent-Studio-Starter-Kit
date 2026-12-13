# Phase 8 — Closing report

Ngày 2026-12-07. **Phase8 COMPLETE_LOCAL_VERIFIED trong môi trường development kiểm soát.** Independent closure PASS đủ12acceptance EXT01–03; owner conditional instruction/ADR021 đã thỏa nên kích hoạt Phase9. Release BLOCKED, native/merge OFF.

## Kết quả triển khai

Đã nối approved role skills, historical execution pins và evaluation/level/history theo project vào Office/Agent detail. Phân biệt profile hiện tại với pin đã dùng và historical role. Benchmark/policy có provenance; actual graded result cho derived level, Agent chưa có bằng chứng hiện unavailable, không đặt ngưỡng mặc định hoặc tăng permission.

Office có fixed solo operation IPC với native confirmation cho exact Agent/run/revision. Explicit main host nối execute/cancel/recover/handoff vào coordinator→account manager→core→journal. Configuration, request, controls, policy, evidence, readback và target do trusted main giữ; renderer không chọn commands/account/provider/approval. Default app không có operation host/supervisor hoặc handoff authority, nên unavailable; không cài FakeProvider làm worker mặc định.

Execute được ACK sau actual admission/event rồi consume stream bền vững; completion chỉ sau terminal/cleanup/finish, không independent QA hoặc merge approval. Cancel là request; quota/auth/error pause theo journal, không rotate. Controlled recovery giữ exact source fencing/readback/Agent/skill pins. Handoff tạo controlled team run revision0, không launch. Unknown ACK khóa thao tác/đổi Agent để đối soát, không auto retry.

Core thêm trusted admissionGuard sau asynchronous provider preparation để kiểm lại project authority trước journal.begin/provider launch. Pending launch được theo dõi trong host shutdown; local journal bị cancel/fence, không late success. Không biến bounded local cleanup thành worker/OS termination attestation. Profile/catalog publication mặc định denied; injected operation authority chỉ handoff/enroll theo host hiện hành.

## Developer checks

| Kiểm tra | Kết quả có bằng chứng |
|---|---|
| Focused integration | 11/11 PASS: exact ba role, measured scoped evaluation, native stale guard, quota/cancel, recovery enter/resume, transfer và wire validation |
| Independent adversarial focused trước full | 14/14 PASS, sau các fixes; final clean-copy verdict ghi riêng trong QA-REPORT |
| Build/native helper/typecheck | PASS trong default check có quyền local thích hợp |
| Full Node regression | 916/916 PASS, 0 fail/cancel/skip/todo; source411files giữ nguyên trước/sau |
| Actual Electron | Fresh browser/preload build và21mode/177assertions PASS; gồm9new capability/operation checks và168legacy |
| Visual QA | Đã inspect PNG actual compact progress/level/history; đọc được, không tràn ngang, có keyboard focus |

Bằng chứng: results/developer/check/summary.json, test-manifest.json, test-shard-1.log, test-shard-2.log, tests.log; results/developer/summary.json; results/developer-electron-all/summary.json. Focused tests nằm trong916, không cộng lần nữa. Actual Electron positive recovery chưa được tuyên bố: Node positive backend recovery + Electron unavailable-state/shared IPC coverage được ghi tách. Measured Electron campaign được seed bằng actual core event grading, synthetic policy chỉ của fixture.

## Findings và FAIL giữ nguyên

Chi tiết tại FINDINGS.md. QA tái hiện và sửa measured-level fiction, revoked project authority sau async preparation, pending-launch shutdown race và query cap che task Agent. Final adversarial checks xác nhận provideropens0 khi authority stale, no late success/false cleanup, verified history corruption rejection và narrow grants. Không lấy SQLite hash hoặc prompt làm security boundary.

Compiler/fixture failures và các lần Electron FAIL được giữ. Không nới backend để handoff sai authority hoặc sai requirementsHash PASS. First full sandbox clang FAIL được giữ tại developer-sandbox-fail. Full unsharded build/typecheck PASS nhưng timeout90s tại871case được giữ tại developer-unsharded-timeout; không ghi lượt đó PASS hoặc đã chứng minh root cause host.

Suite891→916case làm runner cần phân phối lại: hai shard tuần tự, sorted files chia chẵn/lẻ, union/disjoint đủ mọi test, concurrency4 và cap90s mỗi shard. **Tổng test budget tăng90→180s**, outer harness120→240s; đây là command/runner mới, không cùng overall cap cũ. Mọi shard đều bắt buộc PASS, không retry/skip/quarantine; assertions và production CLI/core/provider timeouts giữ nguyên. Developer hai shard453/463case,46.712s/45.162s, aggregate91.874s.

## Rủi ro và qualification còn riêng

- Phạm vi local/development opt-in25 với synthetic configured host. Default/managed22 guards giữ nguyên; managed25 migration/backup/update/rollback/packaged rollout chưa enable. Không chứng nhận production-ready từ local tests.
- Không real-provider/account, OS credential sandbox, trusted production supervisor/owner authentication, signing/notarization hoặc release qualification. Release BLOCKED/native+mergeOFF.
- Configurable benchmark/policy lifecycle đã có; calibration năng lực thực tế và thresholds cần authority duyệt, không default. Synthetic exact output không chứng nhận chất lượng công việc tổng quát hoặc bảo đảm AI luôn đúng.
- CLI availability FAIL môi trường gốc ở8.2A tiếp tục risk trước enablement; controlled HOME/TMPDIR/PATH regression mới không chứng minh đã sửa root cause đó.
- Task-aware “best skill”, kiểm nội dung/criteria/readback handoff bổ sung và report chuẩn hóa thuộc Phase9, không được ghi là đã triển khai ở Phase8.

## Thay đổi và gate chuyển phase

Changed code paths tại results/changed-code-files.txt (25files); kế hoạch tại PLAN.md; reviewer tự ghi QA-REPORT.md sau clean-copy checks. Metadata closing sẽ cập nhật phase8/PLAN, STATUS, CHECKPOINT, QA-REPORT và README/roadmap; không sửa checkpoint/evidence cũ. Kế hoạch Phase9/ADR020 đã tồn tại trước milestone này, ADR021 ghi conditional authorization hiện tại.

Independent clean-copy build/helper/typecheck và916/916Node,14focused nằm trong916, freshbuild21mode/177Electron PASS. 417source SHA/size/mode và30dependency trees bytes/mode/link giữ nguyên trước/sau, kể cả sau manual checks. Hai shard453/463case mất46.917s/43.961s, aggregate90.878s, tổng budget180s. Manual rollback approved profile1→2→3 cho actual input/pin v1→v2→v1, oldpins giữ nguyên/reopen PASS; manual synthetic provider/account rebind giữ Agent/role/initial progress và grade tiếp case2/reopen PASS. Hai kiểm tra manual riêng không cộng vào916. Bằng chứng tại results/qa-isolated/reproduction.json, final-audit.json, rollback.json, rebind.json và QA-REPORT.md.

**Closing verdict: PASS cho phạm vi local/development đã kiểm chứng; không còn blocker chốt Phase8 trong scope này.** Gate release/native/OS/provider/supervisor/managed25/real benchmark giữ nguyên như trên. Kích hoạt Phase9 theo điều kiện owner đã duyệt, không hỏi lại approval hoặc tự mở quyền. Phase9 chưa có implementation được nghiệm thu; bước đầu9.1 là task-aware approved skill selection và giải thích lựa chọn.
