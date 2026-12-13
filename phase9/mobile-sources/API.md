# Main API — Flutter và source bundles

`createFlutterSkillPack({developer,tester})` ở @agent-studio/agent-core/flutter-skills tạo8instruction skills/canonical hashes; evaluationStatus unmeasured, không quyền/tool/level.

`prepareFlutterCapabilities(journal,{catalogId,expectedCatalogVersion,developerRoleId,developerProfileVersion,testerRoleId,testerProfileVersion})` ở @agent-studio/studio/flutter-capabilities giữ skill refs cũ; .plan reviewable và .publish() qua atomic skills.publishPack + SkillAuthority. Không tự enrollment hoặc thay current run pins.

`flutterTaskPolicy(base,installed,ids,{backend,database,reuse})` tạo policy version mới, giữ mandatory candidates/context/budget của base. Host publish/approve qua taskSkills, rồi chọn/enroll cho run mới theo luồng đã có. Skills Flutter cần stack tag flutter; maxSelected/budget quá nhỏ block thay vì cắt skill.

Opt-in journal.sourceBundles schema31 cần teamGates30. Authority trả current registered DirectoryIdentity/grantHash/readOnly/approvalRef; có adapter projectSourceAuthority dùng StudioProjectHost + explicit consent. Reader chỉ trả approved immutable/redacted selected file snapshots; không raw directory scanner hoặc OS isolation proof.

.publish(input) lưu version append-only; .reference(activeProjectId,id,version) tạo TaskSource project-structure, .context(...) materialize namespace source-bundle-id. Tối đa8source/32selectedfiles, text tổng<=12KiB và compiled<=16KiB, không truncate. Active project phải implementation; reference không thể thành target. Các implementation khác cũng readonly trong context run hiện tại.

Journal tự route namespace qua repo và kiểm kind/goal/active project ở TaskSkillRepository, đọc lại grant/content khi preview/enroll/plan/admit. Source aliases, version, path/hash rõ ràng; deny roots overlap/duplicate physical identity và credential/signing/dump paths trước reader. Manifest không cấp filesystem write; one-project sandbox và real provider/OS gates vẫn nằm ngoài model.

Không UI nhiều-source import, remote clone, SDK/package install, multi-root writes hoặc real Flutter execution trong mốc này.

`flutterTaskPolicy` dành cho task có Flutter trong stack và bổ sung API/DB vào task đó. Task thuần BE hoặc DB dùng các skill API/database/evidence/reuse trong cùng profile qua TaskSkillPolicy thông thường với stack thực tế; không gắn tag Flutter giả để vượt fit checks. Host phải review policy/target mới; helper không tự tạo toàn bộ workflow BE/DB hoặc giả định công nghệ server/DB.
