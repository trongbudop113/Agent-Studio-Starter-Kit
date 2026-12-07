# Phase 8.2A — Solo role/Agent và controlled handoff

Owner yêu cầu chế độ làm riêng và independent QA; kế thừa checkpoint8.1C d878f86fab47d92bc8fbe9ca345919da04849881958a4a639b9a09083a0c0d66. Release BLOCKED; native/merge OFF.

Chọn explicit role và stable Agent ID; không tự thay người, xoay account hoặc dispatch cả đội. Host duyệt versioned SoloProfile gắn role ID với purpose, không suy chức năng từ tên role/provider/account. Analysis/QA/custom-readonly deny write/commands/network/merge; development chỉ explicit allow write/commands trong profile, vẫn giao với effective rules/provider enforcement/host policy, network/merge deny. Role mới thêm bằng cấu hình.

Solo là workflow/version một work node selector exact Agent, start→work→output-complete và typed owner/failure/quota/auth/cancel pauses. Completion không là independent QA/merge approval. Mode/role/Agent/profile/workflow/context/skill enrollment lưu durable, plan và admission kiểm live role/assignment. Dùng WorkflowCoordinator/Core hiện có, không direct renderer→provider.

Create nguyên tử: workflow+run+controlled flag+parent context+skill enrollment+assignment trong một journal transaction. SoloRepository có private composed views để gọi các repository trong transaction đang mở; không sửa global strict transaction wrapper hoặc expose raw transaction. Solo approval và skill enrollment approval vẫn là hai trusted hooks riêng, default deny, không giả skill owner authorization.

Explicit handoff chỉ từ completed/finished/cleanup-confirmed solo, exact source finish receipt, sequence/context/skills, no pending action. Cùng project, target workflow có >=2 work nodes, được pin version/hash; tạo controlled revision0 run/context/enrollment cùng transfer receipt trong một transaction. Source decisions/requirements/context và handoff evidence/provenance được chuyển, không replay effects hay kế thừa QA/merge approval. Không dispatch/auto-advance team. Same exact request retry trả cùng target; target có thể đã tiến bước và source có context revision mới, retry kiểm lại bản context đầu/historical receipt đã ghi, không áp latest context vào run cũ.

Schema25 explicit `{skills:{authorize},solo:{authorize}}`; schema25 luôn có schema24 DDL nhưng evaluation API chỉ có khi bật option tương ứng. Default22/skills23/evaluation24/managed22 không đọc hoặc tự migrate25. Reopen solo25 với `{skills:{},solo:{}}` không cấp mutation authority. Packaged/UI migration/backup/update/rollback vẫn gate riêng. Lượt này là backend/headless; UI chọn role/Agent và office dashboard thuộc integration tiếp theo.

QA: các purpose/custom role, exact Agent và role drift, mandatory rules/provider gates, reopen/pause/cancel, atomic faults, cross-project, completed cleanup proof và repeated handoff one target, schema refusal/no-op trigger, regression Node/Electron và fresh-copy independent QA/checkpoint. Không provider/account thật/install/network/sign/release/merge.
