# Independent QA — Workflow persistence/XState

Ngày2026-11-29, same reviewer `/root/phase0_qa`. **SCOPED PASS** cho durable workflow metadata, không core/provider execution, wholePhase5 hoặc operational E2E AC07. Không business edits, real provider/model/auth/network/command/Git merge; children chỉ SQLite/process fixtures.

## Audit và findings

Review schema14 workflow versions/run pins/revisions/events, authoritative live catalog/task guards, XState actor restore/counters và approval proposal/receipt checks. No invokes/timers/external effects. Exact version/hash pinned; one task run, immutable rows, expected revision CAS và idempotency bound original request revision/payload.

Hai actual pre-fix FAIL giữ tại `results/qa-negative-initial/`:

- WP01 exported actor snapshot không deep-freeze; caller có thể mutate nested persisted actor data.
- WP02 negative QA counter được chấp nhận khi outer và actor counters cùng giá trị sai.

Developer deep-freeze output và thêm verifyWorkflowSnapshot strict schema/safe bounded counters/known retry keys/QA-total/state/status/actor coherence; DB get gọi verifier. Final retest PASS. Hash provenance của failing compiled runtime/tests/logs lưu summary; không gọi pure API corruption là signed DB tamper bypass. No other actionable finding trong scope cuối.

## Independent cases

| Case | Expected và actual cuối |
|---|---|
| WP01 | Exported initial/transition snapshots actor/context nested immutable. PASS |
| WP02 | Negative/NaN/fraction/string QA counters reject ngay trước restore transition. PASS |
| WP03 | Real two-process SQLite CAS chỉ1 event thành công; exact original event/revision retry trả original receipt dù cursor đã tiến; changed payload cùngID reject. PASS |
| WP04 | Exact artifact hash required; old proposal không approve node revisit dù artifact giống nhau, no revision write on mismatch. PASS |
| WP05 | Restore qua fresh connections mỗi QA fail, count monotonic; failure thứ3 tới owner pause, retry count3, terminal không advance. PASS metadata only |
| WP06 | SQL event insert fault rollback actor snapshot/counters/revision; same event retry commit1lần và idempotent. PASS |
| WP07 | Active execution/unresolved action block workflow run creation, không reset pending intent. PASS |
| WP08 | New published workflow không đổi existing run pin; genuine schema13 absence migrate14 giữ agent và không tự tạo run/history. PASS |

Developer10 cases bổ sung catalog/version CAS/Designer, exact commit/approval proposals, terminal pause routes, SIGKILL sau committed transition và genuine migration/immutability. Không biến retry metadata/runtime cursor thành actual QA-worker retries hoặc Git approval proof.

## Isolated evidence và dependencies

Runner `python3 phase5/persistence/results/qa-isolated-final/run.py`: fresh private source copy, fresh internal workspace links/build, no developer dist. Build/typecheck exit0; full TAP **436PASS/0FAIL/0skipped/0cancelled** =418baseline+10developer+8QA. Logs/summary tại `results/qa-isolated-final/check/`, source/dependency unchanged manifests trong reproduction.json.

Bốn installed dependency trees gồm TypeScript5.9.3, @types-node24.10.1, undici-types7.16.0 và **XState5.33.4**, so lock versions+file SHA/size/mode/aggregate tree hashes giữa source/copy trước/sau run. Empty HOME và envallowlist PATH/HOME/TMPDIR=/private/tmp, không npm/network/auth configs trong QA. **Không cold npmci hoặc publisher signature proof**. Root install evidence xstate-install.json ghi official registry SHA512 integrity/extraction/no scripts; QA review/pin metadata này, không tự redownload tarball hoặc claim independent install execution.

`skipLibCheck:true` bỏ kiểm library declarations vì XState5.33.4 declarations không tương thích exactOptionalPropertyTypes; compatibility error log được giữ/pin, không đổi nó thành PASS. Project strict/exactOptionalPropertyTypes/noUncheckedIndexedAccess và test typecheck vẫn chạy. Giới hạn này khác runtime/source validation.

Final hashes tại `results/qa-final/source-hashes.json`, gồm source/tests/lock/compiler config/PLAN/DECISIONS/design/install metadata/compatibility log và QA evidence. Historical failures giữ nguyên, không standalone demo.

## Contract/gates còn lại

Events chỉ metadata trusted caller, không model/external completion authority. Approval hashes/refs không signed identity; repository không thực hiện merge hoặc verify real artifact contents. Idempotency yêu cầu original expectedRevision và canonical payload giống nhau; thay revision trong retry là request khác và reject. Pauses terminal/no resume, task chỉ một run; chưa scheduler/reset/migration policy.

Persisted actor state/counter coherence không chứng minh nguồn dữ liệu không bị DB owner forge cùng valid hashes; no user-supplied machine/actions hoặc external actor effects. Current run guard checks task scope/live agent/unresolved/quota/auth; future controlled core launch phải intersect node selector/permissions với authoritative rules/host floor, không cấp quyền từ workflow declarations.

Core launch/handoff/real approval integration, recovery orchestrator và product E2E còn milestone sau. Scoped PASS cho phép tiếp authorized Phase5 integration sau checkpoint/QA riêng, không đóng wholePhase5/Phase6 hoặc bật native/OS/credential/API/release gates.
