# Thiết kế QA độc lập — Agent/Role UI

Reviewer `/root/phase5_gate_review`, ngày 2026-12-02. Review trước implementation, không business edits hoặc test PASS mới.

Baseline worktree-registration checkpoint kiểm tra read-only: 30 requirements, 520 source hashes, 186 artifacts và predecessor khớp. SHA256 `957544ef0c5fb936e904eb9bdb50d5a4f3345d04c9f1bdcf8dd65889be4f0227`.

## Yêu cầu và ranh giới

FR-03 yêu cầu CRUD Role/Agent với UUID ổn định; docs/06 yêu cầu Agent identity/rules/memory/checkpoint/binding history. Schema hiện tại không có project membership: registry roles/agents là toàn cục. UI/list/confirmation cần ghi rõ phạm vi toàn cục, không ngụ ý chỉ sửa current project. Project host grant chỉ xác minh current project/root; đề nghị capability main-only riêng cho global registry writes, mặc định unavailable nếu thiếu trusted authorization. Native confirmation là UX, không owner identity proof.

Không mở account/auth/bind/rebind/execution/skill/level APIs. Role, agent và account phải độc lập; đổi display name không đổi UUID/history. Archive thay delete, không cascade memory/history. Không thêm project membership hoặc yêu cầu mới ngầm; công bố rõ global metadata scope.

## Existing source guards và gap cần xử lý

`StudioRegistry.#guard` hiện chặn executions running/paused_quota; chỉ kiểm tra account operations khi gọi bằng account_id. Update/archive agent gọi agent_id nên không chặn paused_auth hoặc operation đang diễn ra trên account được bind. Không kiểm tra workflow step unresolved/recovery. Role rename không gọi agent guard; archive role chặn live agent ROLE_IN_USE, archive agent chặn active binding AGENT_BOUND.

Candidate UI mutation cần transaction guard cho affected agent(s), bao gồm các project khác: running/paused_auth/quota, bound-account operation, reservation/admitted step chưa finish/reconcile và recovery continuation. Role changes/rename/archival phải có quyết định guard rõ ràng để không vô hiệu hóa pending workflow. Không coi lease hết hạn là đã dừng; cần existing reconciliation/fence. Không tạo supervisor proof từ native confirmation.

Registry list/history API hiện unbounded; không dùng trực tiếp để dựng transport DTO. Read projection cần bounded SQL, totals/truncation rõ ràng, exact schema + dense arrays + correlation + freeze. Không expose profile paths, account names/provider/auth states/tokens hoặc approval receipts. Binding history tối thiểu opaque IDs/times/state, không link hoặc account control; project không có membership nên phân biệt global binding history với memory/checkpoint chỉ current project.

## Transaction và lifecycle

Fixed action IPC với discriminated create/update/archive request; exact fields, bounded canonical names/UUID/revisions, no renderer project/path/account/command. Main prepares exact target/source revision/catalog/role state + global scope + current root plan. Durable receipt table schema20 unique request identity với normalized request hash, immutable event/receipt body/hash/source/target; insert receipt cùng transaction CRUD. Exact replay sau lost reply/reopen trả original authoritative outcome; changed payload conflict, key order không ảnh hưởng hash.

Chỉ CAS target revision chưa đủ nếu selected role/current catalog/active guard thay trong dialog hoặc ngay trước SQL. Kiểm tra trong BEGIN IMMEDIATE trước mutation, không chỉ host preflight. Trusted final document/root/global authorization guard phải synchronous trong transaction, hoặc contract chứng minh không có async/reentrancy gap. Hook snapshot một lần; Promise sai contract bị từ chối và drain rejection. SQL failure không để object mồ côi hoặc receipt giả.

Mọi native await giữ mainFrame/document/generation, expiry, single-flight và shutdown fences. Cancel trước commit không ghi; navigation/read failure sau commit không được biến outcome thành CANCELLED. Dedupe lookup vẫn cần current capability/root policy và validate historical audit, không tin hash column đơn độc.

## Negative QA matrix

- Default unavailable, project grant không tự cấp global mutation; foreign/subframe/same-URL reload, expiry, concurrent calls, revoked root/current authorization trong callback, hook false/throw/rejected Promise.
- CRUD stable UUID/revision, archived object/role selection, stale source revision/catalog, ROLE_IN_USE/AGENT_BOUND, name boundaries/bidi/surrogate/control chars, discriminant extras/account/path/commands.
- Running/paused_auth/quota, account operation on bound account, unresolved reservation/admitted work/recovery ở current hoặc foreign project; no implicit fence/reset/auto launch.
- SQL atomic fault, in-transaction target/role/catalog/guard races, exact retry/lost reply/reopen/key permutations/conflicting payload, receipt body/hash/lineage tamper và missing target history.
- Global list bounded/count/truncation; Agent detail memory/checkpoint prefiltered current project/agent before materialization, foreign corrupt rows không được parse; no raw context/auth/account/profile refs, immutable historical refs and absence/unknown explicit.
- Strict bridge schema/forged flags/error redaction/getter snapshot/dense arrays; actual Electron list/detail/create/update/archive/empty/loading/error/keyboard focus, no fake status/quota/progress.

Chỉ chạy heavy suite sau rootDONE/source freeze. Giữ mọi FAIL, scope caveats, independent fresh source/dependency hashes và checkpoint. Native provider/merge vẫn tắt; không đóng toàn bộ Phase 6 bằng một màn hình.
