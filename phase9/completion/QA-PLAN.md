# QA độc lập — hoàn tất Phase 9 và chọn source trong ứng dụng

Ngày 2026-12-12, reviewer `/root/mobile_sources_qa`. Chưa có verdict cho importer mới. Parent 9.9 checkpoint `d1fd933cda6c0547f7e8505286655c01b1884b737b785c69359be43cd3f2a059` và proof 9.1–9.9 giữ nguyên. Release BLOCKED, native provider execution OFF, merge OFF; default/managed không tự mở schema mới.

## Phạm vi implementation và import QA

Main chọn project đã đăng ký và selected files qua native dialog trong phạm vi recipe được duyệt; renderer chỉ gửi IDs/operation data cố định. Initial snapshot discovery dùng transient main-owned selection grant, không cấp quyền từ renderer path. Người dùng xem selected paths/hash/rights/mapping rồi xác nhận; sau await phải đọc/kiểm lại current root, bytes/hash và grant trước commit. Lưu metadata/ref/revision/consent, không copy toàn bộ source. Bounded source text trong task context theo core hiện có phải được phân biệt rõ với registry metadata-only.

| Nhóm | Điều kiện đạt |
|---|---|
| IM01 | Strict bounded IPC/schema; role/project/window/frame/document scopes; raw paths/goal/hash/grant injection không trở thành authority. |
| IM02 | Native picker trả selected paths trong đúng registered project; cancel/empty/foreign path/unsupported type/sensitive path/duplicate đều xử lý rõ, không scan/clone. |
| IM03 | Initial hash discovery có explicit transient selection scope; callback/consent không tự adopt arbitrary source hoặc bỏ qua content/hash checks. |
| IM04 | File/dir/root identity, grant, content và helper drift giữa picker/preview/confirm/commit chặn hoặc rollback; symlink/hardlink/FIFO/permission/invalid text/bounds tiếp tục fail closed. |
| IM05 | Selected refs/version/hash/goal/required sources/mapping bound exact; một target hiện hành, inactive sources readonly; không cộng quyền ghi nhiều root. |
| IM06 | Durable metadata/consent atomic và bounded; không raw source trong import registry, không half import hoặc request marker khi lỗi. |
| IM07 | Exact same-ID ACK retry/reopen không duplicate file versions, dialog hoặc worker; conflict bị từ chối. Historical receipt không renew current source admission. |
| IM08 | Reopen host từ persisted consents cùng current root permissions; source đổi/revoked/unregistered không tự repin hoặc fallback. SourceBundle → Team → TaskSkill/core thực sự dùng selected snapshots. |
| IM09 | UI loading/error/cancel/stale/unknown ACK/late identity, native confirm, keyboard/focus, compact vi/en/warm controls và default choice rõ; unsupported không hiện PASS. |
| IM10 | Full frozen-source Node/default resource caps, real Electron import flow, GUI regression và affected master consumers; source/deps/derived helpers provenance trước/sau. |

Không source người dùng hoặc real Flutter/device/API/DB nếu chưa có scope. Generated files/provider giả không được trình bày thành real SDK hoặc model comprehension. Không chấp nhận license, cài tool, đổi power/global settings, đăng nhập, release hay merge trong QA.

## Đối chiếu P9-01–22

Các dòng dưới là kế hoạch review bằng chứng, không phải verdict PASS mới. Full regression sẽ giữ các assertion lịch sử; evidence từng acceptance phải được liên kết trong closing report. Không cộng focused vào tổng full lần nữa.

| Acceptance | Evidence hiện có / việc closing phải kiểm |
|---|---|
| P9-01 | Selection 9.1, Team 9.4, Flutter skills 9.7: task/role fit, mandatory/permission denial trước core admission. |
| P9-02 | Selection/evaluation provenance, unmeasured labels, immutable run pins/reopen và versioned rollback; không claim globally best hoặc default level. |
| P9-03 | Handoff 9.2B, Team UI, gates 9.5: exact source/target/pins/content/current authority. Importer thêm selected-file provenance, không thay semantic truth. |
| P9-04 | Criteria/readback/artifact drift rejection và đúng tuyến; resolution 9.5–9.6, mandatory reports trước progression. |
| P9-05 | Actual fake three-role flow, QA fail/fix/retest và third-failure owner pause trong Team UI/gates; không mở merge. |
| P9-06 | CAS/atomicity/reopen/lost ACK của route, handoff, reports, source publication; importer phải có independent duplicate/reopen/unknown ACK coverage. |
| P9-07 | Quota/auth/cancel/cleanup pauses, no rotation hoặc second Agent dispatch; không suy thành OS-stop proof. |
| P9-08 | Per-role report/history/evidence qua retry/restart, failed history không bị ghi đè, không fabricated PASS. |
| P9-09 | Owner summary criteria traceability, output-complete/QA verification/owner metadata tách biệt; không signed owner hoặc merge approval. |
| P9-10 | Actual Team/Reports/Resolution UI; importer E2E thêm current source picker và source selection cho task. |
| P9-11 | Strict readers/IPC, untrusted text, source-gateway descriptor adversaries; importer không làm renderer path thành authority. |
| P9-12 | Legacy schemas tiếp tục hồi quy; opt-in features/default-disabled rõ. Không chứng nhận managed31 migration/backup/rollback khi chưa chạy/được mở. |
| P9-13 | Optional Designer routing/context/policy/skill block và exact Agent; task backend có skip reason, không ép bốn role. |
| P9-14 | Four-kind project/system/design/BA context, stale/cross-project/missing denial; snapshot registry không tự định nghĩa hoặc tin semantics. |
| P9-15 | Designer approved task skill selection và evaluation provenance; không tăng quyền/level từ execution count. |
| P9-16 | Actual shared master/import mapping và two-screen+nested update/restore; closing đối chiếu current master versions/consumers, không claim screenshot đơn lẻ. |
| P9-17 | Complete declared consumer graph, stale/missing inventory fail, state/evidence matrix; mọi affected consumer của importer phải được cover. |
| P9-18 | Current warm shared tokens/components/states; visual/interaction evidence có target rõ, exceptions không được tự duyệt. |
| P9-19 | Controlled new-app foundation version/migration/rollback proofs, pending consumer chặn global PASS; không gọi production propagation đã nghiệm thu. |
| P9-20 | Fake BA→Designer→design-review→Dev→QA, requirements-conflict/rework và bounded correction/report/readback, no self-approval/merge. |
| P9-21 | **Closing gap:** direct Designer solo với task-aware/design pins, reopen/recovery và permission/current authority. Solo baseline hoặc four-role team không tự thay proof này. |
| P9-22 | Designer join/skip/baseline/impact/review/verification states trong UI/report; keyboard/source fences và unknown/NOT_RUN labels đúng. |

P9-16–19 cần phân biệt controlled contract/SSR, actual consumer matrix và toàn bộ app state. 40 AgentProgress cells không là mọi master/consumer của app. P9-12 unsupported visibly disabled có thể thỏa phạm vi đã duyệt, nhưng phải ghi các rollout chưa kiểm là gate, không đổi thành PASS. PLAN.md yêu cầu owner review kết quả trước đóng phase; QA không tự ghi owner approved.

## Quy trình qualification

Chờ API ổn trước viết `tests/qa-source-import.test.ts`; full QA sau source freeze. Dùng bản sao riêng, installed dependencies đã pin (không cold install/download), HOME riêng, per-process CLT/caffeinate, serial khi root idle. Kiểm exact full file union/disjoint, default caps/zero skip, metadata/hash/size/mode/link và derived helper source→manifest→binary. Findings/failures/logs giữ nguyên; final checkpoint audit riêng chỉ ghi excluded audit JSON sau seal.
