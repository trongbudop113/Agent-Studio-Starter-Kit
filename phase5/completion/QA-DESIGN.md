# Independent design review — Workflow recovery và E2E closure

Reviewer `/root/phase5_gate_review`, ngày2026-11-29. Design audit trước implementation, chưa runtime signoff. Không business edits, native/merge/provider/model/auth/network hoặc Phase6 tự activation.

## Explicit recovery state và source authority

Chỉ entered từ source step đã admission + execution interrupted, đúng run/hash/node visit, source epoch đã fence, không active child/root task hoặc pending/unknown effect chưa reconciliation. Cleanup/supervisor refs là trusted host assertion, không process-stop proof. Cancelled/failed/quota/auth/completed hoặc third-QA owner pause không được reset thành recovery.

Recovery state phải distinguish normal work snapshot, giữ original graph version/hash và node/counters. Verify persisted actor/recovery flag/value/status/context coherence, snapshot cũ không bị silently reinterpret; compatibility/migration contract rõ ràng. Ordinary advance/proposeApproval/planStep/corelaunch phải reject recovering run. Enter/resume là privileged repository commands trong writerTX, không ordinary model condition.

Enter consumes source step đúng một lần và append immutable recovery receipt/audit+run revision atomically; standard finish không đồng thời consume source hoặc fake completed. Resume exact plan hash/receipt CAS và trusted stop/effect refs, idempotent exact request trả original revision; conflicting refs/hash/source visit reject. Source remains historical, old execution/step không được replay. Actor counters/approval state không reset; paused-owner after3QA failure không được recovery bypass.

## Context, effects và policy

Bind source input/memory/rules/workflow/terminal sequence/cleanup và authoritative root action ledger digest. Current parent/rule/role/binding changes phải invalidate plan hoặc đi qua approved migration contract, không bỏ mandatory rules/decisions. Known completed effect refs/hash/digest từ DB, không nhận model claims làm authority. Permanent root effect hashes giữ cả sau not-applied; child/newvisit không đổi namespace để chạy lại effect.

Source trust là immutable ceiling cho continuation/new plan và admission, không chỉ field prompt. Không trust upgrade; externalSandboxVerified của source không tự chứng nhận fresh worker: caller/current caps phải verify assertion mới. Không quota/auth clear/account rotation. New execution chỉ explicit planStep riêng sau approved resume, không auto-launch hoặc auto-retry.

Workflow continuation với new child task là contract riêng; không gọi nó portable checkpoint/native session restore của docs10 nếu chưa dùng actual checkpoint/readback coordinator. Scope report cần nói chính xác source snapshot/context/effect reconciliation đã verify, không model comprehension hoặc external exactly-once.

## Lifecycle, CAS và tests

Supervisor callback snapshot trước await, strict bounded refs/result, deadline/cancel/shutdown, outstanding work giữ cleanup pending. Late callback không đọc/ghi journal sau abort. Resume/cursor race và SQL failure phải rollback state/event/audit/source consumption cùngTX; no success before durable commit.

Cần actual controlled fake-core E2E happy path analysis→review→development→QA→exact-commit approval→done và3development/QA fail cycles, each work node actual core admission/handoff; reopen persisted state tại boundaries, no fourth development execution after owner pause. Exact wrong commit/proposal và changed context fail before unsafe transition. No autonomous scheduler requirement được tự thêm.

Negative QA sau API: wrong source state/visit/hash/policy, old source double consumption, third-QA paused bypass, raw advance/plan while recovering, parent/rules/role updates during callback, no trust upgrade/new sandbox requirement, root effect replay after continuation, SQL faults/reopen, actual child crash/fence/cleanup và exact idempotency. Final independent isolated build pinned dependency trees, no cold npmci claim nếu chỉ copy installed dependencies.
