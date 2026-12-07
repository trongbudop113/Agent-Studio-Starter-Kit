# Independent QA — Phase6 read-only Studio contract

Reviewer `/root/phase5_gate_review`, ngày2026-11-29. Phạm vi package `@agent-studio/studio` và truy vấn journal theo project, tiếp nối checkpoint Phase5 và ADR016. Không business edits; QA chỉ synthetic fixtures/SQLite/local build, không provider/auth/network/native/Git execution.

## Findings

Đã capture actual **2FAIL**: response status và error code dùng object có `toString()` bị chấp nhận và trả nguyên object chứa private field. Evidence `results/qa-negative-initial/tests.log` cùng summary giữ failing source/compiled/test/log hashes. Developer sửa strict primitive checks, canonical copies/getter capture một lần; retest PASS. Đây là lỗi DTO/transport contract, không tuyên bố exploit Electron thật.

Design review yêu cầu project filter trước materialization; developer thêm SQL-scoped `getProjectRun`. Test foreign record bị cố ý làm corrupt trả NOT_FOUND. Chỉ capture PASS sau fix, không claim đã chạy pre-fix FAIL cho trường hợp này.

QA candidate buildPASS/typecheckFAIL do negative accessor fixture thiếu explicit malformed-input cast; sửa test typing, giữ log `results/qa-isolated-candidate/`. Không runtime/business finding.

## Independent coverage

7 QA cases kiểm tra primitive enum/code; foreign-corrupt invisibility; malformed/privileged request không gọi transport; UTF8 byte limit; wrong correlation/run/project, extra authority/context, invalid state/counter/native flag; duplicate/oversized lists; getter capture một lần, fixed channel, immutable copied response; accessor diagnostics redaction. Root6 cases kiểm tra authoritative cursor/recovery projection, caller mutation, scope/bounds và fixed safe errors. Status là workflow cursor hiện tại, không execution liveness/quota estimate.

## Verification

Actual final isolated **502PASS/0FAIL/0skipped/0cancelled** =489baseline+6root+7QA; build/typecheck exit0. Runner `python3 phase6/results/qa-isolated-final/run.py` tạo fresh private source copy163files, fresh workspace links/build, không dùng developer dist. Reproduction xác nhận source/dependencies không đổi trước/sau. Logs tại results/qa-isolated-final/check/.

4 installed pinned dependency trees TypeScript5.9.3/@types-node24.10.1/undici-types7.16.0/XState5.33.4,384files được verify version/hash/size/mode/tree digest source-copy. Empty HOME/env allowlist, không network/install/auth configs. **Không cold npmci hoặc publisher signature proof**; existing skipLibCheck declaration limitation giữ nguyên, project source/tests strict vẫn kiểm tra. Source/evidence hashes tại results/qa-final/source-hashes.json.

## Kết luận và giới hạn

**SCOPED PASS cho mốc read-only Studio contract.** Constructor giữ trusted project scope; bridge chỉ expose read qua fixed channel, request/response exact schemas, không authority mutation. Không blocker trong phạm vi này sau fixes.

Chưa Electron preload/main IPC thật, renderer/window, React UI, contextIsolation/nodeIntegration verification, authenticated host/project/worktree registration hoặc OS/security boundary. Native/merge vẫn tắt; các gate tài khoản thật/provider/Git/artifact/approval authority tiếp tục riêng. Không claim hoàn tất toàn Phase6, không Phase7/release/deploy approval. Mốc sau cần desktop shell và integration QA riêng.
