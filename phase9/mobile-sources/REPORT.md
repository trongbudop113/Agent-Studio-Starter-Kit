# Phase9.7 — Flutter Dev/QC và nhiều source

Ngày2026-12-12 (Asia/Saigon). **SCOPED_COMPLETE — nền tảng main API, skill profiles và source context/admission local.** Chưa đóng wholePhase9 hoặc chứng nhận UI importer/mobile runtime.

## Yêu cầu và kế hoạch đã thực hiện

Owner ưu tiên Flutter, QC tập trung mobile; Dev có thể làm Flutter và BE/DB theo task. Cần tham chiếu/tái sử dụng chức năng từ project có sẵn và liên kết nhiều source. Owner đã chọn Flutter, không giả định công nghệ BE/DB hoặc tải thêm SDK/plugin.

Bổ sung builtin8instruction skills có hash/version, profile riêng Dev và QC, merge skill refs cũ. Publish catalog và profile upgrades trong transaction, CAS sai ở một role rollback toàn pack. Không đổi profile/pin run cũ, quyền hoặc level/evaluation; evaluation vẫn unmeasured.

| Năng lực | Role/phạm vi |
|---|---|
| Flutter architecture/implementation | Dev, bám project stack/routing/state/lifecycle/offline |
| Unit/widget/integration | Dev + QC, phân biệt mock/emulator/device và plugin/native tooling |
| Independent mobile QC | QC, device/OS/build matrix, lifecycle/permissions/network/a11y và evidence |
| API contract | Dev + QC khi BE trong scope, authz/error/idempotency/compatibility |
| DB/migration/data | Dev + QC khi DB trong scope, synthetic fixtures/constraints/transaction/rollback |
| Feature reuse | Dev + QC, donor→target mappings, adaptation và regression |
| Evidence/handoff | Dev + QC, actual commands/versions/results, NOT_RUN/BLOCKED rõ |
| Flutter master/widget consistency | Dev, design baseline và toàn bộ consumers liên quan |

`prepareFlutterCapabilities` tạo plan và publish qua authority; `flutterTaskPolicy` tạo policy mới giữ budget/mandatory/context cũ. Không tự enroll hoặc tăng budget khi thiếu chỗ. Flutter policy dùng cho task có Flutter; task thuần BE/DB dùng skill API/database/reuse/evidence trong cùng profile qua policy theo stack thật. Không gắn tag Flutter giả hoặc ép Flutter vào server.

## Nhiều source được nối vào backend như thế nào

Opt-in sourceBundles schema31 trên teamGates30, append-only source bundle versions. Tối đa8project đã đăng ký và32selectedfile snapshots, aliases riêng, implementation/reference, component mobile/backend/database/shared, root/grant identity và file revision/hash. Feature mapping ghi donor/source path, target path, adaptation và criterion ID; đây là provenance được duyệt, không tự chứng minh đúng semantic hoặc criteria coverage.

Mỗi run/context chọn một active implementation project; các repo khác kể cả implementation khác đều readonly trong context đó. Mobile, BE và DB có thể làm target ở task được duyệt riêng; không union quyền ghi nhiều root, đổi target của run đang chạy hoặc ghi source donor. Manifest không là filesystem permission grant.

Namespace source-bundle được router tự đưa vào existing project-structure context, giữ4context kinds và16KiB aggregate cap/12KiBselectedtext; quá budget block, không truncate. TaskSkill preview/planning/admission đọc lại mọi grant/sourcehash và kiểm kind/goal/active project. Source/grant drift block trước worker. Registered DirectoryIdentity phải khớp, duplicatephysicalroots/ancestoroverlap bị chặn trước reader. Common credential/authstore/signing/DBdump paths bị chặn trước callback; source text không được xem là lệnh cấp quyền.

Main adapter ProjectSourceAuthority dùng StudioProjectHost hiện tại và explicit consent. Reader vẫn phải là approved immutable/redacted snapshot gateway; không có raw directory walker, autoGitclone, copyfolder hoặc runtimeOSisolation proof trong mốc này.

## Kiểm thử và findings

Developer và QA độc lập đạt 1.131 Node/136 tệp (568+563), gồm 3 ca developer và 12 ca QA mới trong tổng; hồi quy GUI mỗi bên đạt 21 mode/177 checks. 493 input và 30 dependency trees đối chiếu hash/size/mode/link, không đổi sau freeze. Release BLOCKED; native/merge OFF.

Build/helper C/typecheck PASS cả hai lượt, full suite không fail/skip/cancel/TODO. Concurrency4,90s/shard/180s tổng giữ nguyên. 3+12 ca focused đã nằm trong tổng1.131, không cộng lặp.

- Root kiểm actual fake Analyst→Dev→QC: profile Flutter được pin, QC write deny, reports/verified handoff giữ nguyên. Đây là kiểm thử execution core bằng fake provider, không phải chạy Flutter app.
- QA kiểm role separation/preserve refs, mandatory budget, atomic publish rollback, canonical alias namespace, per-context target switch/referenceRO, feature mapping/path scopes, grants/content/callback drift, persistence/reopen và actual TaskSkill/core admission.
- QA phát hiện .GiT/.SSH phải so không phân biệt hoa thường; .git-credentials/.envrc có thể tới callback. Đã harden common authstores trước read và chạy lại ca tương ứng. Probe chỉ dùng dữ liệu tổng hợp, không đọc credential thật.
- Root fixture ban đầu đoán profileVersion1 nên CAS fail đúng; đã sửa fixture dùng expected version thực. Không nới runtime hoặc assertion để vượt lỗi.
- GUI là hồi quy tương thích hiện có; không có màn hình importer mới hoặc cập nhật CSS/renderer trong mốc này, không suy177checks thành mobile/UIimport verification.

## Chưa thực hiện và phần tiếp theo

Flutter/Dart tìm thấy trên PATH; chưa gọi SDK, không cài/upgrade/package/emulator. Chưa có source Flutter thật/device scope cho task này nên real Flutter unit/widget/integration, emulator/device, API/DB execution đều **NOT_RUN**. Không dùng mô tả skill, generated test hoặc fake-core PASS để tăng level hay chứng nhận năng lực mobile đã đo.

**Chưa có UI importer nhiều repo, remote clone hoặc thao tác import source thật.** Phần tiếp theo là UI chọn các project/source đã cấp quyền, active target/mapping/preview/native confirmation và approved snapshot reader cho source cụ thể. Chưa mở default/managed31, multi-rootOSwrite, benchmark evaluation hoặc real provider/device gates. Existing native/merge/release gates vẫn giữ; không production data/sign/deploy/commit/merge.

[Kế hoạch](PLAN.md) · [Bộ skill](FLUTTER-SKILLS.md) · [Ma trận QC](FLUTTER-QC-MATRIX.md) · [API](API.md) · [Findings](FINDINGS.md) · [QA độc lập](QA-REPORT.md) · [Checkpoint](results/checkpoint.json) · [14 tệp code/config/test thay đổi](results/changed-code-files.txt).

Tài liệu chính thức đã đối chiếu: [Flutter testing overview](https://docs.flutter.dev/testing/overview), [integration tests](https://docs.flutter.dev/testing/integration-tests), [accessibility testing](https://docs.flutter.dev/ui/accessibility/accessibility-testing). Đây là nguồn hướng dẫn cấu trúc kiểm thử, không phải kết quả chạy dự án cụ thể.
**Release BLOCKED; native/merge OFF.**
