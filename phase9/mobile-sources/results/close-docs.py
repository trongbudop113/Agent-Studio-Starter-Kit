from pathlib import Path
import json
base=Path('phase9/mobile-sources');out=base/'results';dev=json.loads((out/'developer-final/summary.json').read_text());qa=json.loads((out/'qa-final/reproduction.json').read_text());assert dev['status']=='PASS' and dev['sourceUnchanged'] and qa['status']=='PASS' and qa['sourceUnchanged'] and qa['dependenciesUnchanged'];assert qa['coverageAudit']['tests']==1131 and qa['coverageAudit']['files']==136 and qa['focused']['tests']==12
summary='Developer và QA độc lập đạt 1.131 Node/136 tệp (568+563), gồm 3 ca developer và 12 ca QA mới trong tổng; hồi quy GUI mỗi bên đạt 21 mode/177 checks. 493 input và 30 dependency trees đối chiếu hash/size/mode/link, không đổi sau freeze. Release BLOCKED; native/merge OFF.'
report='''# Phase9.7 — Flutter Dev/QC và nhiều source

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

'''+summary+'''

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
'''
(base/'REPORT.md').write_text(report)
sections=[('README.md','## Phase9.7','\n\n## Phase9.7 — Flutter Dev/QC và multi-source foundation\n\n'+summary+' Builtin8skills, atomic roleprofile upgrades và source snapshot bundles vào context/admission. [Report](phase9/mobile-sources/REPORT.md), [QA](phase9/mobile-sources/QA-REPORT.md). Backend opt-in31; importer UI/real Flutter/source/device execution chưa mở, wholePhase9 IN_PROGRESS.\n'),('phase9/STATUS.md','## 9.7 —','\n\n## 9.7 — Flutter Dev/QC và source bundles\n\n'+summary+' [Report](mobile-sources/REPORT.md), [QA](mobile-sources/QA-REPORT.md), [checkpoint](mobile-sources/results/checkpoint.json). Main API/profile/context/admission local SCOPED_COMPLETE; UI importer và real Flutter/device/BE/DB testing còn tiếp. Default/managed31 không tự mở. Các mốc dưới đây giữ lịch sử.\n'),('phase9/PLAN.md','## Cập nhật 9.7','\n\n## Cập nhật 9.7 ngày2026-12-12\n\nOwner bổ sung Flutter mobile QC/Dev, optionalBE/DB và nhiều source. '+summary+' [Foundation report](mobile-sources/REPORT.md); bước tiếp theo importer UI/approved snapshots và source/device scope thật. Không đóng wholePhase9 hoặc mở release/native/merge.\n'),('DECISIONS.md','ADR-033','\n\n## ADR-033 — Flutter specialization và source bundle context\n\n- Date:2026-12-12 (Asia/Saigon). Owner yêu cầu QC/Dev mobile, optionalBE/DB và source reuse/nhiều source; trả lời ưu tiên Flutter.\n- Decision: builtin versioned instruction catalog/profile theo stable roleIDs, atomic merge upgrades/preserve old refs và taskpolicy mới giữ budget/mandatory/quyền. Không autoinstall/enroll, đánh giá hoặc tăng level.\n- Source: opt-in31 trên30, versioned registered sources/root identity/grants/filehashes/feature mappings; oneactive implementation perrun, others readonly. BE/DB targettask riêng, không unionwrite hoặc targetmutation active run. Namespace source-bundle aggregateproject-structure giữ4kinds/16KiB, reauthorize/reread ở preview/admission; path/identity/goal drift failclosed. Reader/main/sandbox ngoài model vẫn phải enforce quyền và immutable/redacted snapshots.\n- Evidence: '+summary+' [Report](phase9/mobile-sources/REPORT.md), [QA](phase9/mobile-sources/QA-REPORT.md). Root/QA fakecore integration, no realFlutter/emulator/device/productionDB execution.\n- Boundaries: mainAPI/persistence/context only; UI importer/source thật, managed31/realOS/provider/device/benchmark và wholePhase9 gates còn riêng. Flutter/Dart onPATH, chưa gọi/cài SDK. Không productiondata, networkclone/sign/deploy/commit/merge.\n'),('CHANGELOG.md','## 2026-12-12 — Phase9.7','\n\n## 2026-12-12 — Phase9.7 Flutter và nhiều source\n\n'+summary+' [Report](phase9/mobile-sources/REPORT.md). Main API builtin Flutter profiles và source bundles/pins; chưa có importer UI hoặc realmobile execution.\n')]
for filename,marker,section in sections:
 p=Path(filename);s=p.read_text();assert marker not in s,filename+' alreadyclosed'
 if filename in ['phase9/STATUS.md','phase9/PLAN.md','CHANGELOG.md']:
  i=s.index('\n');s=s[:i]+section+'\n'+s[i:]
 else:s+=section
 p.write_text(s)
print(summary)
