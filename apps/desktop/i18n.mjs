let locale='vi';
export const translations={
'Phòng làm việc':['Phòng làm việc','Office'],
'Mỗi nhân vật là một Agent cố định; giao task qua xác nhận, không tự chạy.':['Mỗi nhân vật là một Agent cố định; giao task qua xác nhận, không tự chạy.','Each character represents a stable Agent. Assign tasks through confirmation; no automatic launch.'],
'Cách xem Agents':['Cách xem Agents','Agent view'],
'Phòng':['Phòng','Room'],
'Danh sách':['Danh sách','List'],
'Registry toàn ứng dụng; hoạt động chỉ thuộc project đang mở.':['Registry toàn ứng dụng; hoạt động chỉ thuộc project đang mở.','Application-wide registry; activity is scoped to the current project.'],
'Trạng thái là dữ liệu đã lưu, không chứng minh worker đang sống. Thời gian sự kiện do provider cung cấp.':['Trạng thái là dữ liệu đã lưu, không chứng minh worker đang sống. Thời gian sự kiện do provider cung cấp.','States are recorded facts, not worker liveness. Event timestamps come from the provider.'],
'Đang đọc phòng làm việc…':['Đang đọc phòng làm việc…','Loading office…'],
'Snapshot chưa mới hoặc đọc lỗi. Làm mới trước khi giao task.':['Snapshot chưa mới hoặc đọc lỗi. Làm mới trước khi giao task.','Snapshot is stale or unavailable. Refresh before assigning tasks.'],
'Agents trong phòng':['Agents trong phòng','Agents in the room'],
'Cấu hình đã lưu trữ':['Cấu hình đã lưu trữ','Configuration archived'],
'Worker chưa xác minh':['Worker chưa xác minh','Worker liveness unverified'],
'Task solo đã giao':['Task solo đã giao','Assigned solo tasks'],
'Chủ run đội':['Chủ run đội','Team run owner'],
'Chưa có hoạt động được ghi trong project':['Chưa có hoạt động được ghi trong project','No activity recorded in this project'],
'Quyền thực thi đã hết hạn':['Quyền thực thi đã hết hạn','Execution lease expired'],
'Tổng Agent trong registry':['Tổng Agent trong registry','Total registry Agents'],
'Mỗi trang 24 Agent':['Mỗi trang 24 Agent','24 Agents per page'],
'Trang Agents':['Trang Agents','Agent pages'],
'Trang trước':['Trang trước','Previous page'],
'Trang sau':['Trang sau','Next page'],
'Agent đã chọn':['Agent đã chọn','Selected Agent'],
'Agent đã đổi role, lưu trữ hoặc không ở trang hiện tại. Chọn lại trước khi giao mới.':['Agent đã đổi role, lưu trữ hoặc không ở trang hiện tại. Chọn lại trước khi giao mới.','Agent role/configuration changed or is outside this page. Select again before a new assignment.'],
'Task và vai trò đã ghi':['Task và vai trò đã ghi','Recorded tasks and responsibilities'],
'Chưa có task được ghi cho Agent này trong project.':['Chưa có task được ghi cho Agent này trong project.','No tasks recorded for this Agent in the project.'],
'Task solo được giao':['Task solo được giao','Solo assignment'],
'Chủ run, không suy là worker':['Chủ run, không suy là worker','Run owner; not a worker claim'],
'Hiển thị tối đa 12 run gần nhất; số đếm bao gồm toàn bộ tập được đọc.':['Hiển thị tối đa 12 run gần nhất; số đếm bao gồm toàn bộ tập được đọc.','Showing up to 12 recent runs; counts cover the full bounded read set.'],
'Execution và reservation đã ghi':['Execution và reservation đã ghi','Recorded executions and reservations'],
'Giờ sự kiện vượt giờ đọc':['Giờ sự kiện vượt giờ đọc','Event time is ahead of read time'],
'Thời gian ghi từ provider':['Thời gian ghi từ provider','Recorded provider timestamp'],
'Chưa có thời gian sự kiện':['Chưa có thời gian sự kiện','No recorded event timestamp'],
'Hiển thị tối đa 12 hoạt động; số đếm bao gồm toàn bộ tập được đọc.':['Hiển thị tối đa 12 hoạt động; số đếm bao gồm toàn bộ tập được đọc.','Showing up to 12 activities; counts cover the full bounded read set.'],
'Đã giữ chỗ, chưa launch':['Đã giữ chỗ, chưa launch','Reserved, not launched'],
'Ghi nhận đang chạy':['Ghi nhận đang chạy','Recorded running'],
'Ghi nhận hoàn tất':['Ghi nhận hoàn tất','Recorded completed'],
'Ghi nhận đã hủy':['Ghi nhận đã hủy','Recorded cancelled'],
'Ghi nhận lỗi':['Ghi nhận lỗi','Recorded failure'],
'Tạm dừng quota':['Tạm dừng quota','Quota paused'],
'Tạm dừng auth':['Tạm dừng auth','Authentication paused'],
'Bị gián đoạn':['Bị gián đoạn','Interrupted'],
'Giao đúng Agent đã chọn':['Giao đúng Agent đã chọn','Assign to the exact selected Agent'],
'Đã lưu task. Không thể mở chi tiết, hãy làm mới danh sách.':['Đã lưu task. Không thể mở chi tiết, hãy làm mới danh sách.','Task saved. Could not open details; refresh the task list.'],
"Làm việc riêng":["Làm việc riêng", "Solo work"],
"Làm mới lựa chọn":["Làm mới lựa chọn", "Refresh choices"],
"Chọn một role và Agent cụ thể. Chỉ lưu task; chưa chạy Agent hay chuyển sang đội.":["Chọn một role và Agent cụ thể. Chỉ lưu task; chưa chạy Agent hay chuyển sang đội.", "Choose a role and a specific Agent. Save the task without launching an Agent or handing off to a team."],
"Đang đọc cấu hình làm riêng…":["Đang đọc cấu hình làm riêng…", "Loading solo choices…"],
"Không thể đọc lựa chọn làm riêng. Hãy làm mới.":["Không thể đọc lựa chọn làm riêng. Hãy làm mới.", "Could not load solo choices. Refresh to try again."],
"Chưa có cấu hình role, Agent và skill được duyệt cho chế độ làm riêng.":["Chưa có cấu hình role, Agent và skill được duyệt cho chế độ làm riêng.", "No approved role, Agent and skill configuration is available for solo work."],
"Tạo task làm riêng":["Tạo task làm riêng", "Create solo task"],
"Chọn Agent":["Chọn Agent", "Select Agent"],
"Chức năng":["Chức năng", "Purpose"],
"Skill đã duyệt":["Skill đã duyệt", "Approved skills"],
"Không có skill được chọn":["Không có skill được chọn", "No selected skills"],
"Ghi trong giới hạn rules và host policy":["Ghi trong giới hạn rules và host policy", "Write within rules and host policy"],
"Không cấp quyền ghi":["Không cấp quyền ghi", "Write permission denied"],
"Tối đa 8 KiB yêu cầu và 16 tiêu chí. Xác nhận role, Agent và nội dung trước khi lưu.":["Tối đa 8 KiB yêu cầu và 16 tiêu chí. Xác nhận role, Agent và nội dung trước khi lưu.", "Up to 8 KiB of requirements and 16 criteria. Review the role, Agent and task before saving."],
"Gửi lại đúng yêu cầu chưa rõ kết quả":["Gửi lại đúng yêu cầu chưa rõ kết quả", "Retry the exact unresolved request"],
"Xem lại và tạo task làm riêng":["Xem lại và tạo task làm riêng", "Review and create solo task"],
"Đã lưu task làm riêng. Chưa chạy Agent.":["Đã lưu task làm riêng. Chưa chạy Agent.", "Solo task saved. Agent not launched."],
"Đã hủy tạo task làm riêng.":["Đã hủy tạo task làm riêng.", "Solo task creation cancelled."],
"Phiên xác nhận đã hết hiệu lực. Hãy làm mới.":["Phiên xác nhận đã hết hiệu lực. Hãy làm mới.", "Confirmation expired. Refresh to continue."],
"Một yêu cầu đang được xác nhận.":["Một yêu cầu đang được xác nhận.", "A request is awaiting confirmation."],
"Mã yêu cầu đã dùng cho nội dung khác.":["Mã yêu cầu đã dùng cho nội dung khác.", "This request ID has already been used for different content."],
"Kiểm tra nội dung và giới hạn của task.":["Kiểm tra nội dung và giới hạn của task.", "Check task content and size limits."],
"Chế độ làm riêng chưa được cấu hình cho workspace này.":["Chế độ làm riêng chưa được cấu hình cho workspace này.", "Solo work is not configured for this workspace."],
"Chưa xác định kết quả. Gửi lại đúng yêu cầu để đối soát trước khi chỉnh sửa.":["Chưa xác định kết quả. Gửi lại đúng yêu cầu để đối soát trước khi chỉnh sửa.", "The result is unknown. Retry the exact request before editing."],
"Chỉ ghi nhận task; hoàn tất solo không phải phê duyệt QA hoặc merge.":["Chỉ ghi nhận task; hoàn tất solo không phải phê duyệt QA hoặc merge.", "Task record only; solo completion is not QA or merge approval."],
"analysis":["analysis", "Analysis"],
"development":["development", "Development"],
"qa":["qa", "QA"],
"custom-readonly":["custom-readonly", "Custom read-only"],

'Dashboard':['Tổng quan','Dashboard'],'Projects':['Dự án','Projects'],'Tasks':['Công việc','Tasks'],'Workflows':['Luồng công việc','Workflows'],'Logs':['Nhật ký','Logs'],'Settings':['Cài đặt','Settings'],
'Accounts':['Tài khoản','Accounts'],'Agents':['Agents','Agents'],'Roles':['Roles','Roles'],'Rules':['Rules','Rules'],
'Acceptance criteria · mỗi dòng một tiêu chí':['Acceptance criteria · mỗi dòng một tiêu chí','Acceptance criteria · one per line'],
'Agent hiện được gắn theo registry':['Agent hiện được gắn theo registry','Agent currently assigned in registry'],
'Agent được gắn':['Agent được gắn','Assigned Agent'],'Archive qua xác nhận':['Archive qua xác nhận','Archive with confirmation'],
'Audit đối soát gần nhất':['Audit đối soát gần nhất','Latest reconciliation audit'],'Auth đã ghi':['Auth đã ghi','Recorded auth'],
'Bằng chứng thay đổi và kiểm thử':['Bằng chứng thay đổi và kiểm thử','Change and test evidence'],'Bỏ chọn':['Bỏ chọn','Clear selection'],
'Checkpoint đã ghi trong project':['Checkpoint đã ghi trong project','Recorded project checkpoints'],'Chi tiết':['Chi tiết','Details'],
'Chi tiết task':['Chi tiết task','Task details'],'Chưa có lượt chạy':['Chưa có lượt chạy','No recorded runs'],
'Chọn role':['Chọn role','Select role'],'Chọn run':['Chọn run','Select run'],'Cleanup xác nhận':['Cleanup xác nhận','Confirmed cleanup'],
'Các versions được tính trong hash':['Các versions được tính trong hash','Versions included in hash'],'Diff nội dung':['Diff nội dung','Content diff'],
'Drafts tiếp':['Drafts tiếp','Next drafts'],'Drafts trong phạm vi được xem':['Drafts trong phạm vi được xem','Drafts in visible scope'],
'Editor / vòng đời rule':['Editor / vòng đời rule','Rule editor / lifecycle'],
'Execution pin lịch sử · không thay đổi':['Execution pin lịch sử · không thay đổi','Historical execution pin · immutable'],
'Execution pins lịch sử của child steps':['Execution pins lịch sử của child steps','Historical child execution pins'],
'Execution và bước công việc':['Execution và bước công việc','Executions and work steps'],
'Expected version (0 cho rule mới)':['Expected version (0 cho rule mới)','Expected version (0 for new rule)'],
'Gửi lại đúng request chưa rõ kết quả':['Gửi lại đúng request chưa rõ kết quả','Retry exact unresolved request'],
'Hồ sơ review trong journal':['Hồ sơ review trong journal','Recorded review'],
'Kiểm tra auth hiện tại':['Kiểm tra auth hiện tại','Check current auth'],'Kết nối lại':['Kết nối lại','Reconnect'],
'Kết nối tài khoản':['Kết nối tài khoản','Connect account'],'Làm mới':['Làm mới','Refresh'],'Làm mới drafts':['Làm mới drafts','Refresh drafts'],
'Làm mới dữ liệu đã lưu':['Làm mới dữ liệu đã lưu','Refresh recorded data'],'Lưu draft qua xác nhận':['Lưu draft qua xác nhận','Save draft with confirmation'],
'Lưu trữ':['Lưu trữ','Archive'],'Lượt chạy / Workflow':['Lượt chạy / Workflow','Run / Workflow'],'Lượt chạy đã lưu':['Lượt chạy đã lưu','Recorded runs'],
'Lịch sử':['Lịch sử','History'],'Lịch sử / nội dung':['Lịch sử / nội dung','History / content'],
'Lịch sử binding toàn ứng dụng':['Lịch sử binding toàn ứng dụng','Global binding history'],'Lịch sử chuyển trạng thái':['Lịch sử chuyển trạng thái','Transition history'],
'Memory / rules đã ghi trong project hiện tại':['Memory / rules đã ghi trong project hiện tại','Recorded memory / rules in current project'],
'Mode trước → sau':['Mode trước → sau','Mode before → after'],'Ngắt kết nối':['Ngắt kết nối','Disconnect'],
'Nạp version / archive rule':['Nạp version / archive rule','Load version / archive rule'],'Nạp version và hash đã kiểm':['Nạp version và hash đã kiểm','Load verified version and hash'],
'Nội dung / giá trị':['Nội dung / giá trị','Content / value'],'Operator · Reservation chưa launch':['Operator · Reservation chưa launch','Operator · Unlaunched reservation'],
'Parent preview · catalog hiện tại':['Parent preview · catalog hiện tại','Parent preview · current catalog'],
'Phê duyệt phân tích':['Phê duyệt phân tích','Approve analysis'],'Preview catalog cho Agent sở hữu run':['Preview catalog cho Agent sở hữu run','Catalog preview for run owner'],
'Preview phục hồi workflow':['Preview phục hồi workflow','Workflow recovery preview'],'QA thất bại':['QA thất bại','QA failures'],
'Quyết định phân tích':['Quyết định phân tích','Analysis decision'],'Revision / trạng thái':['Revision / trạng thái','Revision / state'],
'Role trang tiếp':['Role trang tiếp','Next roles'],'Rule / scope':['Rule / scope','Rule / scope'],'Run trong project':['Run trong project','Project run'],
'Sửa':['Sửa','Edit'],'Thao tác':['Thao tác','Actions'],'Thay đổi':['Thay đổi','Changes'],'Thiết lập task mới':['Thiết lập task mới','Create a task'],
'Trang tiếp':['Trang tiếp','Next page'],'Trang đầu':['Trang đầu','First page'],'Trạng thái':['Trạng thái','State'],
'Trạng thái journal':['Trạng thái journal','Journal state'],'Trạng thái đã lưu':['Trạng thái đã lưu','Recorded state'],
'Tài khoản / Provider':['Tài khoản / Provider','Account / Provider'],'Tài khoản đã ghi nhận':['Tài khoản đã ghi nhận','Recorded accounts'],
'Tên / UUID':['Tên / UUID','Name / UUID'],'Tên hiển thị':['Tên hiển thị','Display name'],'Tên project':['Tên project','Project name'],
'Tên task':['Tên task','Task title'],'Tên thư mục worktree':['Tên thư mục worktree','Worktree directory name'],
'Tạo draft mới / version tiếp':['Tạo draft mới / version tiếp','Create draft / next version'],'Tạo task':['Tạo task','Create task'],
'Từ chối phân tích':['Từ chối phân tích','Reject analysis'],'Version mới nhất trong phạm vi được xem':['Version mới nhất trong phạm vi được xem','Latest versions in visible scope'],
'Versions cũ hơn':['Versions cũ hơn','Older versions'],'Workflow / Task':['Workflow / Task','Workflow / Task'],
'Yêu cầu':['Yêu cầu','Requirements'],'Yêu cầu và acceptance criteria':['Yêu cầu và acceptance criteria','Requirements and acceptance criteria'],
'Đã chốt bước':['Đã chốt bước','Step finalized'],'Đã đối soát':['Đã đối soát','Reconciled'],'Đường dẫn':['Đường dẫn','Path'],
'Đổi binding':['Đổi binding','Change binding'],'đã lưu':['đã lưu','recorded'],
'Language':['Ngôn ngữ','Language'],'Read at':['Đọc lúc','Read at'],'Recorded state only':['Trạng thái đã lưu; không suy ra worker đang chạy','Recorded state; not worker liveness'],
'No data':['Chưa có dữ liệu','No data'],'Refresh':['Làm mới','Refresh'],'Graph editor':['Editor graph trực quan','Visual graph editor'],
'Validate graph':['Kiểm tra graph','Validate graph'],'Publish version':['Publish version qua xác nhận','Publish version with confirmation'],
'Load version':['Nạp version','Load version'],'New workflow':['Workflow mới','New workflow'],'Nodes':['Nodes','Nodes'],'Edges':['Edges','Edges'],
'Node ID':['Node ID','Node ID'],'Node kind':['Loại node','Node kind'],'Target ID':['Role/Agent ID','Role/Agent ID'],'Selector':['Selector','Selector'],
'Save node':['Lưu node','Save node'],'Delete node':['Xóa node','Delete node'],'Add node':['Thêm node','Add node'],
'From':['Từ node','From'],'To':['Đến node','To'],'Condition':['Điều kiện','Condition'],'Retry limit':['Giới hạn retry','Retry limit'],
'Exhausted node':['Node khi hết retry','Exhausted node'],'Save edge':['Lưu edge','Save edge'],'Remove':['Bỏ','Remove'],
'Start node':['Node bắt đầu','Start node'],'Workflow ID':['Workflow ID','Workflow ID'],'Unknown':['Chưa xác định','Unknown'],
'Recovery details':['Chi tiết phục hồi','Recovery details'],'Close':['Đóng','Close'],'Confirm recovery':['Xác nhận phục hồi','Confirm recovery'],
'Old binding':['Binding nguồn đã ghi','Recorded source binding'],'Current binding':['Binding hiện tại','Current binding'],
'Checkpoint age':['Tuổi checkpoint','Checkpoint age'],'Missing data':['Dữ liệu còn thiếu','Missing data'],'Validation':['Kiểm tra','Validation'],
'No source timestamp':['Journal không có timestamp checkpoint; tuổi chưa xác định','Checkpoint timestamp not recorded; age unknown'],
'Supervisor unavailable':['Chưa có trusted supervisor; không thể xác nhận từ giao diện','Trusted supervisor unavailable; confirmation disabled'],
'Graph valid':['Graph hợp lệ; không tự chạy agent','Graph valid; no agent launched'],
'Graph invalid':['Graph không hợp lệ hoặc version/quyền đã đổi. Kiểm tra routes bắt buộc, role, chu trình, retry và permissions.','Invalid graph or stale version/grant. Check required routes, roles, cycles, retries and permissions.'],
'Read failed':['Không thể đọc dữ liệu an toàn. Hãy làm mới.','Cannot read data safely. Refresh.'],
'Write unavailable':['Chưa cấu hình trusted main authorizer; publish bị khóa.','Trusted main authorizer unavailable; publish disabled.'],
'Read-only settings':['Cấu hình thực tế do main cung cấp; quyền không được bật từ renderer.','Actual main configuration; renderer cannot enable permissions.'],
'Live auth unavailable':['Luồng tài khoản thật vẫn chưa được enable/qualified.','Live account flows remain disabled/unqualified.']
};
Object.assign(translations,{
  "Adapter đã ghi cờ định danh xác minh": [
    "Adapter đã ghi cờ định danh xác minh",
    "Adapter recorded identity verification"
  ],
  "Chưa ghi xác minh định danh": [
    "Chưa ghi xác minh định danh",
    "No recorded identity verification"
  ],
  "Đã ghi authenticated": [
    "Đã ghi authenticated",
    "Recorded authenticated"
  ],
  "Chưa ghi authenticated": [
    "Chưa ghi authenticated",
    "No recorded authentication"
  ],
  "Đã ghi identity verified": [
    "Đã ghi identity verified",
    "Recorded verified identity"
  ],
  "Identity chưa được ghi là verified": [
    "Identity chưa được ghi là verified",
    "Identity not recorded as verified"
  ],
  "Chưa ghi kết thúc": [
    "Chưa ghi kết thúc",
    "No recorded end"
  ],
  "· Hiển thị 10 mục đầu": [
    "· Hiển thị 10 mục đầu",
    "· First 10 entries"
  ],
  "· Chỉ hiển thị 10 handoff mới nhất": [
    "· Chỉ hiển thị 10 handoff mới nhất",
    "· Latest 10 handoffs"
  ],
  "File mới": [
    "File mới",
    "New file"
  ],
  "Đã xóa file": [
    "Đã xóa file",
    "Deleted file"
  ],
  "Object từ repository": [
    "Object từ repository",
    "Repository object"
  ],
  "Snapshot bộ nhớ": [
    "Snapshot bộ nhớ",
    "Memory snapshot"
  ],
  "Chưa khả dụng": [
    "Chưa khả dụng",
    "Unavailable"
  ],
  "Chọn đường dẫn để xem diff text. Working tree và artifact chưa được đối chiếu; merge vẫn tắt.": [
    "Chọn đường dẫn để xem diff text. Working tree và artifact chưa được đối chiếu; merge vẫn tắt.",
    "Select a path for text diff. Working tree and artifacts are unverified; merge remains off."
  ],
  "Chưa xác minh nội dung file, working tree hoặc artifact. Chưa có diff nội dung; merge vẫn tắt.": [
    "Chưa xác minh nội dung file, working tree hoặc artifact. Chưa có diff nội dung; merge vẫn tắt.",
    "File content, working tree and artifacts are unverified. No content diff; merge remains off."
  ],
  "Đang chờ xác nhận / supervisor…": [
    "Đang chờ xác nhận / supervisor…",
    "Waiting for confirmation / supervisor…"
  ],
  "Xem plan và đối soát": [
    "Xem plan và đối soát",
    "Review plan and reconcile"
  ],
  "Đang đọc thông tin project…": [
    "Đang đọc thông tin project…",
    "Loading project…"
  ],
  "Không thể đọc thông tin project. Hãy thử làm mới.": [
    "Không thể đọc thông tin project. Hãy thử làm mới.",
    "Cannot read project. Refresh."
  ],
  "Chưa có thông tin project.": [
    "Chưa có thông tin project.",
    "No project data."
  ],
  "Đã đăng ký": [
    "Đã đăng ký",
    "Registered"
  ],
  "Không khả dụng": [
    "Không khả dụng",
    "Unavailable"
  ],
  "Chưa đăng ký thư mục": [
    "Chưa đăng ký thư mục",
    "Directory not registered"
  ],
  "Quyền truy cập hoặc định danh thư mục không còn hợp lệ. Đã chặn đọc workflow.": [
    "Quyền truy cập hoặc định danh thư mục không còn hợp lệ. Đã chặn đọc workflow.",
    "Directory identity or permission changed. Workflow reads blocked."
  ],
  "Chỉ xem metadata; chưa cấp quyền truy cập project.": [
    "Chỉ xem metadata; chưa cấp quyền truy cập project.",
    "Metadata only; project access not granted."
  ],
  "Đang đăng ký…": [
    "Đang đăng ký…",
    "Registering…"
  ],
  "Chọn thư mục và đăng ký": [
    "Chọn thư mục và đăng ký",
    "Select directory and register"
  ],
  "Tạo": [
    "Tạo",
    "Create"
  ],
  "Đang chờ xác nhận…": [
    "Đang chờ xác nhận…",
    "Waiting for confirmation…"
  ],
  "Xem thay đổi và lưu": [
    "Xem thay đổi và lưu",
    "Review changes and save"
  ],
  "Xem và tạo mới": [
    "Xem và tạo mới",
    "Review and create"
  ],
  "Bắt đầu đối soát": [
    "Bắt đầu đối soát",
    "Enter reconciliation"
  ],
  "Tiếp tục sau đối soát": [
    "Tiếp tục sau đối soát",
    "Resume after reconciliation"
  ],
  "Đã cấu hình trusted main authorizer; mỗi thao tác vẫn cần xác nhận và kiểm quyền hiện tại.": [
    "Đã cấu hình trusted main authorizer; mỗi thao tác vẫn cần xác nhận và kiểm quyền hiện tại.",
    "Trusted main authorizer configured; every action still requires confirmation and current authorization."
  ],
  "Chỉ đọc: chưa cấu hình quyền thay đổi rule từ trusted main; các nút ghi bị khóa.": [
    "Chỉ đọc: chưa cấu hình quyền thay đổi rule từ trusted main; các nút ghi bị khóa.",
    "Read only: trusted main rule authorization is unavailable; writes disabled."
  ],
  "Approve qua xác nhận": [
    "Approve qua xác nhận",
    "Approve with confirmation"
  ],
  "Discard qua xác nhận": [
    "Discard qua xác nhận",
    "Discard with confirmation"
  ],
  "Rule conflict, cần owner giải quyết.": [
    "Rule conflict, cần owner giải quyết.",
    "Rule conflict; owner resolution required."
  ],
  "Mandatory rule conflict, không override im lặng.": [
    "Mandatory rule conflict, không override im lặng.",
    "Mandatory rule conflict; no silent override."
  ],
  "Vượt giới hạn, không trả pin bị cắt.": [
    "Vượt giới hạn, không trả pin bị cắt.",
    "Limit exceeded; no truncated pin returned."
  ],
  "Không đủ dữ liệu hợp lệ để tính preview.": [
    "Không đủ dữ liệu hợp lệ để tính preview.",
    "Insufficient valid data for preview."
  ],
  "Đang xác nhận…": [
    "Đang xác nhận…",
    "Confirming…"
  ],
  "Xem lại và tạo task": [
    "Xem lại và tạo task",
    "Review and create task"
  ],
  "· Hiển thị 50 sự kiện cuối": [
    "· Hiển thị 50 sự kiện cuối",
    "· Latest 50 events"
  ],
  "· Hiển thị 50 bước cuối": [
    "· Hiển thị 50 bước cuối",
    "· Latest 50 steps"
  ],
  "Đã admission": [
    "Đã admission",
    "Admitted"
  ],
  "Chưa admission": [
    "Chưa admission",
    "Not admitted"
  ],
  "Đề xuất merge": [
    "Đề xuất merge",
    "Merge proposal"
  ],
  "Đề xuất phân tích": [
    "Đề xuất phân tích",
    "Analysis proposal"
  ],
  "Đang chờ chọn / xác nhận…": [
    "Đang chờ chọn / xác nhận…",
    "Waiting for selection / confirmation…"
  ],
  "Chọn thư mục worktree hiện có": [
    "Chọn thư mục worktree hiện có",
    "Select existing worktree directory"
  ],
  "Khởi đầu": [
    "Khởi đầu",
    "Start"
  ],
  "Công việc": [
    "Công việc",
    "Work"
  ],
  "Chờ phê duyệt": [
    "Chờ phê duyệt",
    "Awaiting approval"
  ],
  "Tạm dừng": [
    "Tạm dừng",
    "Paused"
  ],
  "Hoàn tất": [
    "Hoàn tất",
    "Done"
  ],
  "Đang phục hồi": [
    "Đang phục hồi",
    "Recovering"
  ],
  "Đang đọc journal…": [
    "Đang đọc journal…",
    "Loading journal…"
  ],
  "Đang đọc workflow versions…": [
    "Đang đọc workflow versions…",
    "Loading workflow versions…"
  ],
  "Không có execution nguồn đã ghi; chưa có binding/checkpoint để phục hồi.": [
    "Không có execution nguồn đã ghi; chưa có binding/checkpoint để phục hồi.",
    "No recorded source execution or binding/checkpoint for recovery."
  ],
  "Không thể kiểm tra plan.": [
    "Không thể kiểm tra plan.",
    "Cannot validate plan."
  ],
  "Đang kiểm tra plan/revision…": [
    "Đang kiểm tra plan/revision…",
    "Validating plan / revision…"
  ],
  "Đã nạp version/hash đã kiểm; lần publish tiếp tạo version mới.": [
    "Đã nạp version/hash đã kiểm; lần publish tiếp tạo version mới.",
    "Verified version/hash loaded; publication creates a new version."
  ],
  "Đã hủy.": [
    "Đã hủy.",
    "Cancelled."
  ],
  "Chưa biết kết quả; chỉ gửi lại đúng request.": [
    "Chưa biết kết quả; chỉ gửi lại đúng request.",
    "Outcome unknown; retry the exact request only."
  ],
  "Published": [
    "Published",
    "Published"
  ],
  "Published version": [
    "Published version",
    "Published version"
  ],
  "Đang đọc rule versions…": [
    "Đang đọc rule versions…",
    "Loading rule versions…"
  ],
  "Đang đọc drafts…": [
    "Đang đọc drafts…",
    "Loading drafts…"
  ],
  "Đang đọc registry…": [
    "Đang đọc registry…",
    "Loading registry…"
  ],
  "Đang đọc tài khoản…": [
    "Đang đọc tài khoản…",
    "Loading accounts…"
  ],
  "Không thể đọc dữ liệu. Hãy thử làm mới.": [
    "Không thể đọc dữ liệu. Hãy thử làm mới.",
    "Cannot read data. Refresh."
  ]
});
Object.assign(translations,{
  "Tắt": [
    "Tắt",
    "Off"
  ],
  "Bật": [
    "Bật",
    "On"
  ],
  "Global · dùng chung": [
    "Global · dùng chung",
    "Global · shared"
  ],
  "Role · dùng chung": [
    "Role · dùng chung",
    "Role · shared"
  ],
  "Project hiện tại": [
    "Project hiện tại",
    "Current project"
  ],
  "Workflow trong project": [
    "Workflow trong project",
    "Project workflow"
  ],
  "Task trong project": [
    "Task trong project",
    "Project task"
  ],
  "Chưa archive": [
    "Chưa archive",
    "Not archived"
  ],
  "Đã archive": [
    "Đã archive",
    "Archived"
  ],
  "Đang dùng": [
    "Đang dùng",
    "Active"
  ],
  "Đã lưu trữ": [
    "Đã lưu trữ",
    "Archived"
  ],
  "Có": [
    "Có",
    "Yes"
  ],
  "Chưa": [
    "Chưa",
    "Not yet"
  ],
  "Chưa rõ": [
    "Chưa rõ",
    "Unknown"
  ],
  "Chưa nạp": [
    "Chưa nạp",
    "Not loaded"
  ],
  "Chỉ đọc": [
    "Chỉ đọc",
    "Read only"
  ],
  "Chưa gắn Agent": [
    "Chưa gắn Agent",
    "No assigned Agent"
  ],
  "Đã ghi ready": [
    "Đã ghi ready",
    "Recorded ready"
  ],
  "Đã ghi signed out": [
    "Đã ghi signed out",
    "Recorded signed out"
  ],
  "Đã ghi auth pause": [
    "Đã ghi auth pause",
    "Recorded auth pause"
  ],
  "Đã ghi quota pause; không tự đổi tài khoản": [
    "Đã ghi quota pause; không tự đổi tài khoản",
    "Recorded quota pause; no account rotation"
  ],
  "Journal ghi execution running; chưa xác minh worker": [
    "Journal ghi execution running; chưa xác minh worker",
    "Recorded running execution; worker unverified"
  ],
  "Có thao tác tài khoản chưa đối soát": [
    "Có thao tác tài khoản chưa đối soát",
    "Unreconciled account operation"
  ],
  "Running đã ghi nhận": [
    "Running đã ghi nhận",
    "Recorded running"
  ],
  "Tạm dừng quota": [
    "Tạm dừng quota",
    "Quota paused"
  ],
  "Tạm dừng auth": [
    "Tạm dừng auth",
    "Auth paused"
  ],
  "Đã ghi nhận phê duyệt": [
    "Đã ghi nhận phê duyệt",
    "Recorded approved"
  ],
  "Đã ghi nhận từ chối": [
    "Đã ghi nhận từ chối",
    "Recorded rejected"
  ],
  "Đang chờ quyết định": [
    "Đang chờ quyết định",
    "Awaiting decision"
  ],
  "Chưa xác định quyết định": [
    "Chưa xác định quyết định",
    "Decision unknown"
  ],
  "Chưa có execution": [
    "Chưa có execution",
    "No execution"
  ],
  "Chưa có chuyển trạng thái.": [
    "Chưa có chuyển trạng thái.",
    "No recorded transitions."
  ],
  "Chưa có bước được reservation.": [
    "Chưa có bước được reservation.",
    "No reserved steps."
  ],
  "Chưa có binding hiện hành.": [
    "Chưa có binding hiện hành.",
    "No current binding."
  ],
  "Chưa có lịch sử binding.": [
    "Chưa có lịch sử binding.",
    "No binding history."
  ],
  "Agent chưa có binding.": [
    "Agent chưa có binding.",
    "Agent has no binding."
  ],
  "Chưa có checkpoint được ghi.": [
    "Chưa có checkpoint được ghi.",
    "No recorded checkpoints."
  ],
  "Chưa có context trong project này.": [
    "Chưa có context trong project này.",
    "No context in this project."
  ],
  "Chưa có execution pin được ghi.": [
    "Chưa có execution pin được ghi.",
    "No recorded execution pins."
  ],
  "Chưa có draft trong trang này.": [
    "Chưa có draft trong trang này.",
    "No drafts on this page."
  ],
  "Chưa có rule trong trang này.": [
    "Chưa có rule trong trang này.",
    "No rules on this page."
  ],
  "Chưa có tài khoản trong trang này.": [
    "Chưa có tài khoản trong trang này.",
    "No accounts on this page."
  ],
  "Không có đối tượng trong trang này.": [
    "Không có đối tượng trong trang này.",
    "No entries on this page."
  ],
  "Không có mục được ghi nhận.": [
    "Không có mục được ghi nhận.",
    "No recorded entries."
  ],
  "Không có ref được ghi nhận.": [
    "Không có ref được ghi nhận.",
    "No recorded refs."
  ],
  "Chưa có đề xuất review.": [
    "Chưa có đề xuất review.",
    "No review proposal."
  ],
  "Chưa có đề xuất merge gắn commit.": [
    "Chưa có đề xuất merge gắn commit.",
    "No commit-bound merge proposal."
  ],
  "Chưa có đề xuất merge gắn commit để đối chiếu.": [
    "Chưa có đề xuất merge gắn commit để đối chiếu.",
    "No commit-bound merge proposal to compare."
  ],
  "Không có rule được chọn; permission mặc định deny.": [
    "Không có rule được chọn; permission mặc định deny.",
    "No selected rules; permissions default to deny."
  ],
  "Chưa có quyền quản lý registry toàn cục.": [
    "Chưa có quyền quản lý registry toàn cục.",
    "Global registry authorization unavailable."
  ],
  "Chưa có execution bị gián đoạn phù hợp với node hiện tại.": [
    "Chưa có execution bị gián đoạn phù hợp với node hiện tại.",
    "No interrupted execution matching the current node."
  ],
  "Lịch sử vượt giới hạn preview; cần kiểm tra qua operator.": [
    "Lịch sử vượt giới hạn preview; cần kiểm tra qua operator.",
    "History exceeds preview limit; operator review required."
  ],
  "Nguồn phục hồi chưa vượt qua kiểm tra context, cleanup, quyền hoặc side effects.": [
    "Nguồn phục hồi chưa vượt qua kiểm tra context, cleanup, quyền hoặc side effects.",
    "Recovery source failed context, cleanup, permission or side-effect checks."
  ],
  "Có nhiều nguồn phù hợp; chưa chọn nguồn để phục hồi.": [
    "Có nhiều nguồn phù hợp; chưa chọn nguồn để phục hồi.",
    "Multiple matching sources; none selected for recovery."
  ],
  "Đang đọc chi tiết…": [
    "Đang đọc chi tiết…",
    "Loading details…"
  ],
  "Đang đọc diff…": [
    "Đang đọc diff…",
    "Loading diff…"
  ],
  "Đang đọc metadata tài khoản…": [
    "Đang đọc metadata tài khoản…",
    "Loading account metadata…"
  ],
  "Danh sách workflow": [
    "Danh sách workflow",
    "Workflow runs"
  ],
  "Danh sách Rules": [
    "Danh sách Rules",
    "Rules catalog"
  ],
  "Danh sách registry": [
    "Danh sách registry",
    "Registry catalog"
  ],
  "Danh sách tài khoản": [
    "Danh sách tài khoản",
    "Accounts catalog"
  ],
  "Project đã cấu hình": [
    "Project đã cấu hình",
    "Configured project"
  ],
  "Yêu cầu task": [
    "Yêu cầu task",
    "Task requirements"
  ],
  "Phê duyệt và phục hồi": [
    "Phê duyệt và phục hồi",
    "Review and recovery"
  ],
  "Operator đối soát": [
    "Operator đối soát",
    "Reconciliation operator"
  ],
  "Khả năng tài khoản": [
    "Khả năng tài khoản",
    "Account capabilities"
  ],
  "Chi tiết tài khoản": [
    "Chi tiết tài khoản",
    "Account details"
  ],
  "Chi tiết Agent": [
    "Chi tiết Agent",
    "Agent details"
  ],
  "Chỉnh sửa registry": [
    "Chỉnh sửa registry",
    "Edit registry"
  ],
  "Không thao tác tài khoản thật": [
    "Không thao tác tài khoản thật",
    "No live account actions"
  ],
  "Không tự chạy workflow": [
    "Không tự chạy workflow",
    "No automatic workflow execution"
  ],
  "Không tự chạy agent": [
    "Không tự chạy agent",
    "No automatic agent launch"
  ],
  "REGISTRY TOÀN ỨNG DỤNG": [
    "REGISTRY TOÀN ỨNG DỤNG",
    "GLOBAL REGISTRY"
  ],
  "KHÔNG GIAN LÀM VIỆC": [
    "KHÔNG GIAN LÀM VIỆC",
    "WORKSPACE"
  ],
  "Kiểm thử": [
    "Kiểm thử",
    "Tests"
  ],
  "Bằng chứng handoff": [
    "Bằng chứng handoff",
    "Handoff evidence"
  ],
  "Bước tiếp theo": [
    "Bước tiếp theo",
    "Next actions"
  ],
  "Các dòng thay đổi": [
    "Các dòng thay đổi",
    "Changed lines"
  ],
  "Context ban đầu:": [
    "Context ban đầu:",
    "Initial context:"
  ],
  "Execution nguồn:": [
    "Execution nguồn:",
    "Source execution:"
  ],
  "Permissions tuyên bố: write=": [
    "Permissions tuyên bố: write=",
    "Declared permissions: write="
  ],
  "Preview bị chặn:": [
    "Preview bị chặn:",
    "Preview blocked:"
  ],
  "Commit của đề xuất": [
    "Commit của đề xuất",
    "Proposed commit"
  ],
  "Node / Revision đề xuất": [
    "Node / Revision đề xuất",
    "Proposed node / revision"
  ],
  "Trạng thái execution trong journal:": [
    "Trạng thái execution trong journal:",
    "Recorded execution state:"
  ],
  "Đã kiểm checksum blob trước/sau cho file này.": [
    "Đã kiểm checksum blob trước/sau cho file này.",
    "Before/after blob checksums verified for this file."
  ],
  "File rỗng; xem mode và thông tin tồn tại trước/sau.": [
    "File rỗng; xem mode và thông tin tồn tại trước/sau.",
    "Empty file; inspect mode and before/after existence."
  ],
  "File hoặc diff vượt giới hạn hiển thị. Không xuất nội dung một phần.": [
    "File hoặc diff vượt giới hạn hiển thị. Không xuất nội dung một phần.",
    "File or diff exceeds display limits; no partial content."
  ],
  "Loại file hoặc định dạng nội dung chưa được hỗ trợ.": [
    "Loại file hoặc định dạng nội dung chưa được hỗ trợ.",
    "Unsupported file type or content format."
  ],
  "Không hiển thị file có dấu hiệu nội dung nhạy cảm.": [
    "Không hiển thị file có dấu hiệu nội dung nhạy cảm.",
    "File withheld due to sensitive-content indicators."
  ],
  "Không thể đọc diff. Hãy làm mới trước khi thử lại.": [
    "Không thể đọc diff. Hãy làm mới trước khi thử lại.",
    "Cannot read diff. Refresh before retrying."
  ],
  "Không thể xác minh dữ liệu để hiển thị diff.": [
    "Không thể xác minh dữ liệu để hiển thị diff.",
    "Cannot verify data for diff display."
  ],
  "Đường dẫn không thuộc thay đổi đã xác minh.": [
    "Đường dẫn không thuộc thay đổi đã xác minh.",
    "Path is outside verified changes."
  ],
  "Chưa thể đọc diff an toàn. Hãy làm mới.": [
    "Chưa thể đọc diff an toàn. Hãy làm mới.",
    "Cannot read diff safely. Refresh."
  ],
  "Chưa thể đọc repository trong môi trường cách ly đã kiểm chứng.": [
    "Chưa thể đọc repository trong môi trường cách ly đã kiểm chứng.",
    "Repository acquisition sandbox is unverified."
  ],
  "Không thể đọc đủ object an toàn để so sánh.": [
    "Không thể đọc đủ object an toàn để so sánh.",
    "Cannot read sufficient verified objects for comparison."
  ],
  "Snapshot không hợp lệ hoặc vượt giới hạn. Chưa thể so sánh.": [
    "Snapshot không hợp lệ hoặc vượt giới hạn. Chưa thể so sánh.",
    "Snapshot invalid or exceeds limits; comparison unavailable."
  ],
  "Hai cây không có thay đổi đường dẫn.": [
    "Hai cây không có thay đổi đường dẫn.",
    "No path changes between trees."
  ],
  "Chưa có handoff công việc. Control receipt recovery không phải bằng chứng thay đổi hoặc kiểm thử.": [
    "Chưa có handoff công việc. Control receipt recovery không phải bằng chứng thay đổi hoặc kiểm thử.",
    "No work handoff. Recovery control receipts are not change or test evidence."
  ],
  "[không newline cuối]": [
    "[không newline cuối]",
    "[no final newline]"
  ],
  "Tối đa 100 lượt": [
    "Tối đa 100 lượt",
    "Up to 100 runs"
  ],
  "Chỉ50 sự kiện gần nhất /": [
    "Chỉ50 sự kiện gần nhất /",
    "Latest 50 events /"
  ],
  "Đã ghi": [
    "Đã ghi",
    "Recorded"
  ],
  "đã lưu": [
    "đã lưu",
    "recorded"
  ],
  "bước": [
    "bước",
    "steps"
  ],
  "sự kiện": [
    "sự kiện",
    "events"
  ],
  "Chưa có Agent và workflow đã publish khả dụng. Cấu hình ở backend trước khi tạo task.": [
    "Chưa có Agent và workflow đã publish khả dụng. Cấu hình ở backend trước khi tạo task.",
    "No available Agent or published workflow. Configure them before creating a task."
  ]
});
export function setLocale(value){if(!['vi','en'].includes(value))throw Error('INVALID_LOCALE');locale=value;}
export function getLocale(){return locale;}
export function t(text){if(typeof text!=='string')return text;const key=text.trim(),entry=translations[key]??Object.values(translations).find(v=>v[0]===key||v[1]===key);const translated=entry?entry[locale==='vi'?0:1]:key;return (text!==text.trimStart()?' ':'')+translated+(text!==text.trimEnd()?' ':'');}
