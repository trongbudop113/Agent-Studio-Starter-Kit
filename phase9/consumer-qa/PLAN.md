# Phase9.2D — AgentProgress actual consumer QA

Tiếp tục owner-approved Phase9 sau9.2C. Giữ release BLOCKED/native+merge OFF.
Kiểm actual shared master trong Office(with operations) và Registry(history only), không toàn17views.

Targets: dark theme hiện có; vi/en ×1280x900/820x680 =4targets.
States: loading/error/empty/history/pending/unknown. 48logicalcells =40applicable +8Registryoperations N/A.
N/A dựa source showOperations=false, không runtime-approved consistency exception hoặc PASS giả.
Không tự tạo light theme/viewport/device baseline hoặc thay business requirements.

Main test fault-injection trên StudioAgentProgressService, real BrowserWindow/renderer/preload/IPC,
real seeded SQLite DTOs, controlled async read/operation failures. Không providerlaunch cho lỗiUI.
Kiểm loading/aria/error/no fabricatedlevel/history/operationsabsence, keyboard focus/Enter,
geometry/hashwrapping/contrast và actual PNG từng state. Pending/unknown không extra IPC;
late Agent response không thay current selection. Đo computedstyles và screenshot provenance.
Đây là automated checks + scoped visual review, không full WCAG certification/semantic UX guarantee.

D01 complete48matrix/targets/evidence; D02 loading/error và late-response identity fence;
D03 empty/history/long hashes; D04 pending/unknown control locks; D05 Registry readonly operations absence;
D06 keyboard/focus/aria/contrast; D07 vi/en desktop/compact geometry/styles/visual review;
D08 root+independent full Node/21legacyGUI/new4targets/negative evidence audits/frozen source/deps/checkpoint.
Chi tiết và giới hạn từng acceptance tại [QA plan](QA-PLAN.md).

Source/code fix chỉ khi tái hiện được defect. Preserve FAIL/fixturecorrections và checkpoint9.2C.
Nếu đạt chốt scoped consumer QA; actual provider readback/consistency runtime enrollment,
reportsUI9.3/integration9.4/managed/OS/release giữ gate riêng.
