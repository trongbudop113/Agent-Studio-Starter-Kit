# Phase9.2A — Designer tham gia theo nhu cầu

Owner “tiếp tục” ngày2026-12-08, kế thừa ADR020–023 và mốc9.1 scoped headless. Milestone này triển khai **routing headless**, không chốt whole9.2. Release BLOCKED/native+mergeOFF.

## Phạm vi và contracts

Main gửi design-impact assessment với policy reference, reason và impacts (screen/UX/navigation/component/app). Bất kỳ impact nào buộc có Designer; backend skip cần reason và Designer=null. Receipt của injected authority bind exact requestHash/project/run/designRequired. Assessment/facts là dữ liệu main duyệt, chưa có natural-language classifier hoặc signed owner authority; thiếu authority mặc định deny.

Exact member Agent IDs/role IDs độc lập account/provider, ba role cơ bản và optional Designer. Không hardcode tên role UUID vào engine. Các role cần khác nhau và Agents khác nhau, active registry roles được kiểm trước create và ở plan/admission; wrong role hoặc same-role substitute không được launch. Policypurpose của từng selection khớp analysis/development/qa/design; Designer giữ mandatory design context9.1.

Fresh route tạo pinned graph từ default workflow: Analyst→requirements review→optional Designer→design review→Dev→QA→owner review. Design review dùng existing analysis/artifact-hash approval contract và nodeId design-review để phân biệt; không tự cấp quyền merge hoặc chứng nhận signed human approval. Reject design review và requirements conflicts có bounded retry; QA vẫn tối đa3fails→owner pause. Không scheduler/auto execute hoặc thay graph active run.

## Persistence và guard

Explicit schema27 với teamRoutes opt-in yêu cầu taskSkills26 foundation. Default22/devsolo25/taskSkills26 không mở27; older readers từ chối trước PRAGMA mutation. Table/trigger team_routes append-only và exact DDL preflight.

TeamRouteRepository dùng private transaction-composed Workflow/Memory/Skill/TaskSkill views. Create workflow/version/run, controlled flag, context, task skill enrollment và route manifest trong một transaction; lỗi rollback hết. Request canonical normalization cho exact retry, changedpayload conflict. Không adopt run đang chạy hoặc sửa old workflow/skill pins.

Workflow approvalRef reserved marker bind request hash; raw/private create không có internal grant bị chặn. Guard riêng routeVerify bắt buộc khi workflow có marker, gồm private Solo/Workflow views; không lấy optional solo guard làm verifier. Global guard và core journal admission kiểm route metadata/members/requirements/decisions/context marker/enrollment sau async preparation; mất row/marker hoặc đổi pin fail closed.

Route manifest/assessment và join/skip reason vào parent context knowledge, được compiled9.1 trước inputHash. Renderer chưa có đường write schema27; host callback không gửi authority cho model. Input/source text tiếp tục là untrusted data, permissions do rules/host/node/core hiện hành giới hạn.

## Acceptance routing

| ID | Kiểm chứng |
|---|---|
| R01 | join theo impacts/skip có lý do, exact Designer và review; no dispatch từ create |
| R02 | required Designer/context/skills/purpose thiếu hoặc sai thì deny, zero partial writes |
| R03 | full core3/4roles, approval trước Dev, exact Agent/role drift checks sauawait |
| R04 | reserved route guard ở raw/private repo, missing row/header/marker/enrollment tamper fail closed |
| R05 | atomic rollback/idempotency/canonical retry/conflict và version pins qua reopen |
| R06 | default authority/schema27 preflight/legacy26 byte-identical refusal, data/Proxy/getter hardening |
| R07 | QA3failure loop→owner pause, no automatic reset/rotation/merge |
| R08 | full regression/build/typecheck +21actual legacy Electron modes +independent clean-copy integrity |

## Những phần chưa được nghiệm thu ở mốc này

9.2B còn kiểm nội dung artifact, criterion traceability, readback/accept-reject receipt hai chiều và master component consumer/consistency verifier. Handoff hiện tại chỉ existing typed evidence refs/hash và controlled core semantics; graph review không tự chứng minh design content đạt. UI và per-Agent report9.3, wholePhase9 E2E9.4, managed27 rollout/backup/update/native/OS/real-provider qualification còn gates riêng. Không cài dependency/skill, auth tài khoản thật, network/sign/deploy/merge.
