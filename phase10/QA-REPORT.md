# QA độc lập — Phase 10 cấu hình đội Agent

Ngày 2026-12-13 (Asia/Saigon), reviewer độc lập `/root/phase10_qa`. **PASS trong phạm vi local metadata/configured-host**. Release **BLOCKED**; native execution **OFF**; merge **OFF**. Không phê duyệt phát hành hoặc vận hành provider thật.

## Kết quả và bằng chứng

- Build TypeScript, hai native reader helpers và typecheck: PASS. Toàn bộ regression **1.197/1.197 Node tests**, 144 tệp, hai shard **597 + 600**, concurrency 4, 90 giây/shard và 180 giây tổng; không fail/cancel/skip/TODO. Lượt current đạt khoảng 157,7 giây. [Summary](results/independent/regression-final/summary.json), [manifest](results/independent/regression-final/test-manifest.json).
- **13/13 ca QA độc lập** bổ sung ngoài manifest regression: scope, metadata an toàn, persistence/reopen, replay/conflict, sai role/Agent/skill/policy, drift project/account, revision CAS/abort, strict IPC, response correlation, cancel/busy/navigation, consumer ba/bốn role, optional Designer, unbound/signed-out blockers và actual TeamService creation. [Test](tests/qa-team-configuration.test.ts), [log current](results/independent/focused-current.log).
- Actual Electron 45.6.1 trên candidate hiện hành: **38/38 checks**, gồm [cấu hình đội 8](results/independent/current-team-config/summary.json), [Team 9](results/independent/current-team/summary.json), [Accounts 8](results/independent/current-accounts/summary.json), [Agent/Role 13](results/independent/current-agent-role/summary.json). Profile và dữ liệu đều synthetic; native dialogs được fixture điều khiển để kiểm cancel/confirmation/drift, không có login/provider thật.
- Đối chiếu **524 source/config/test inputs** trước/sau current qualification: không đổi. [Freeze current](results/independent/current-source-before.json), [audit/counts/hashes](results/independent/qualification.json). Các amendment trước freeze cuối được lưu riêng: [inventory](results/independent/source-amendment.json), [read transaction và mở rộng test](results/independent/readtx-amendment.json).

## Finding có tái hiện và sửa

**Q10-13-NESTED-READ — blocker đã sửa.** Sau save config, đường chạy thật `configured host → StudioTeamService → teamRoutes.create → final guard` gọi lại catalog trong transaction hiện hữu và gặp `cannot start a transaction within a transaction`. Ca constrainDrafts riêng lẻ và GUI chỉ lưu metadata trước đó không phát hiện lỗi này. [Log gốc 12 PASS/1 FAIL](results/independent/focused-13.log) được giữ nguyên.

Developer sửa hai read projection `accountsView.catalog` và `skills.agentSummary` dùng transaction hiện hữu khi đã mở; không bỏ stale guard, không di chuyển writes hoặc cấp quyền mới. Kiểm lại Q10-13 qua catalog → preview → main-owned plan commit tạo run mới thành công: context giữ exact config revision/hash, skill pins đúng từng role, zero workflow steps/worker launch, old runs/bindings bất biến. Role drift sau đó làm fresh drafts không khả dụng. Sau sửa, 13 QA + full regression + 38 current GUI đều PASS.

Inventory generation 6 và test consumer hiện hành được cập nhật trước freeze cuối; evidence Phase 9 cũ giữ bất biến. Các developer failure trước freeze không được dùng làm PASS cho current runtime.

## Kiểm tra UI độc lập

Đã mở ảnh thực tế của VI desktop và EN compact 820×680, member Designer và footer preview/save, cùng lỗi project revoked. Controls, mandatory skill, native/context blockers và error text đọc được, dùng warm shared Team panel 16px; snapshot lỗi xóa membership cũ. [VI Designer](results/independent/visual/four-role-preview-vi-target-3.png), [VI footer](results/independent/visual/four-role-preview-vi-target-4.png), [current EN compact](results/independent/current-team-config/compact-en.png), [current project error](results/independent/current-team-config/project-revoked.png).

Bổ sung scroll-target screenshots bằng QA-only producer trong `results/independent/visual-producer.mjs`, giữ assertions và runtime gốc; không sửa product UI. Các ảnh mở rộng có trước read-transaction fix; UI inputs không đổi, current GUI được chạy lại sau fix. Không cộng lặp 8 checks của visual producer hoặc các lượt pre-fix vào 38 current GUI. Không chứng nhận toàn bộ ứng dụng/WCAG hoặc mọi trạng thái hình ảnh.

## Tái lập

Node: `/Applications/ChatGPT.app/Contents/Resources/node` v24.22.3; macOS arm64. Dùng `DEVELOPER_DIR=/Library/Developer/CommandLineTools`, PATH chứa Node nói trên và `/usr/bin:/bin`.

```sh
node scripts/check.mjs phase10/results/independent/regression-final
node --test --test-concurrency=1 --test-reporter=tap phase10/tests/qa-team-configuration.test.ts
python3 scripts/test-desktop.py phase10/results/independent/current-team-config team-config
python3 scripts/test-desktop.py phase10/results/independent/current-team team
python3 scripts/test-desktop.py phase10/results/independent/current-accounts accounts
python3 scripts/test-desktop.py phase10/results/independent/current-agent-role agent-role
```

## Giới hạn và gate còn giữ

Saved configuration chỉ chọn metadata cho project và ràng buộc approved task drafts từ trusted host hiện có. Không có TeamUiHost/context/readback thì Team vẫn unavailable. UI không tự tạo role/Agent/account/policy/catalog, đăng nhập, bind/rebind account hoặc dispatch; việc này được thể hiện qua empty state/blockers, không báo đội thật đã chạy.

Account state là recorded metadata, không live authentication/identity/credential-isolation proof. Unbound hoặc chưa verified có thể lưu để hoàn thiện sau nhưng chặn dùng qua consumer. Skill selection còn được tính lại theo task; cấu hình không cấp permission, tăng level hoặc thay run đang pin.

Store cấu hình là sidecar metadata DB riêng; không tự nằm trong managed installer/backup/migration/rollback protocol đã kiểm của journal. Không xem persistence/reopen local là qualification cho managed deployment hoặc khôi phục toàn bộ ứng dụng.

Real provider/auth/OS sandbox/supervisor/owner identity, managed rollout/migration, Flutter SDK/device/API/DB, signing/notarization và release qualification **NOT_RUN hoặc BLOCKED theo gate kế thừa**. Owner chưa có project Flutter test. Không đọc/copy/log credential, không cài dependency, không login, merge, deploy hay release trong QA này. Browser private profiles là transient state và phải được Git bỏ qua; không đọc nội dung để làm bằng chứng.
