# Findings — Phase9.2A routing

Ngày2026-12-08. Release BLOCKED/native+mergeOFF. Headless fresh routing; chưa content-verification/readback/consumer consistency9.2B.

Private Workflow/Memory/TaskSkill repositories dùng composed transactions để atomic create; không gọi nested BEGIN qua global public repositories. Workflow approvalRef bind canonical requestHash bằng reserved prefix; raw create phải qua internal creator, routeVerify riêng bắt buộc trong #guard cho mọi routed workflow, kể cả repository private không có Solo guard. Global planning và journal admission sauawait kiểm durable row, workflow graph/hash, exact active members/role, initial context/input, requirements/approved decisions, latest context marker và enrollment binding.

Input yêu cầu flags/skip reason do host duyệt; không có tự suy luận natural-language hoặc policy engine impact mới. Bất kỳ impact screen/UX/navigation/component/app buộc Designer, no-impact chỉ nhận Designer=null. Host approval receipt bind entire canonical request; không signed real-owner proof. Nhu cầu thiết kế phát sinh ở active run không sửa graph; cần quy trình migration/new run được review riêng.

Dynamic role IDs vẫn là chức năng, exact Agent IDs vào graph selectors. Taskskill policies từng actor cần đúng purpose; Designer cần design-system context9.1. Không tự tạo tài khoản/provider hoặc cài skill. Create/retry chỉ lưu dữ liệu, không có worker dispatch.

Design review dùng existing artifact-hash analysis approval semantics tại nodeId design-review; không thêm purpose mới vào mọi UI/schema cũ. Mô hình Review không tự chứng minh nội dung thiết kế đúng. QA/requirements/design-rejection loops giữ bounded counters, không reset bằng cách thay role/Agent. Owner merge node vẫn metadata gate; không merge authority.

Initial root test fixture kỳ vọng review=null sau khi analysis/design review đã approved; thực tế inspectTask giữ historical approval đúng, đã sửa fixture kiểm decision approved. Assertion sau owner pause ban đầu chỉ đợi NOT_WORK_NODE nhưng stricter exact-route guard trả TEAM_ROUTE_AGENT_MISMATCH; bổ sung expected error không nới production guard. Initial compiler không đặt tên exportedTeamRouteRepository trong declaration được, đã export class public typed API cho journal property/helper; không đổi behavior để qua typecheck. FAIL logs giữ nguyên.

Canonical normalization cố định property order, member/facts/source selection ordering cho exact retry; impact duplicates, strict data/getters/Proxy, invalid hashes và undeclared authority bị từ chối. Full route request và persisted body có serialized bounds để không lặp vấn đề escaped-size9.1. Initial context được đối chiếu toàn normalized input content, không chỉ tin header hash.

Schema27 opt-in requires taskSkills26 options; legacy default22/devsolo25/26 readers refuse before journal PRAGMA changes, exact DDL/triggers verified on reopen. Chưa managed27 migration/backup/update/rollout; không OS/provider/owner/supervisor hoặc release qualification mới. Root/core/evidence fixtures synthetic; screenshots Electron chỉ regression legacy UI, không route UI27.
