# Phase 6 — Diff nội dung text từ Git objects

Đã thêm bounded plaintext diff cho đường dẫn trong Git review đã xác minh, nối real packed/linked repository qua main/helper/IPC tới React. Branch codex/phase-6-development-studio, schema18 không đổi. Native provider/merge tắt; không triển khai skill/level/office/solo extensions đã hoãn, không auth/account/model/API/production data/deploy hoặc Phase7.

## Acquisition và authority

Fixed studio:read thêm git-diff với runId/path. Request schema/path/byte bounds, sender/mainFrame/document và trusted main project scope giữ nguyên. Renderer không chọn OID/base/mode/project/pack path/helper/command. Main lấy latest merge proposal từ journal và kiểm current registered root/worktree trước/sau; revision đổi trong lúc đọc thì READ_FAILED, không trả stale source.

GitDescriptorReview dùng chung acquisition session cho commit/tree comparison và requested blob. Path phải đúng một changed path trong freshly verified base/target trees; unsupported extension hoặc mode symlink/gitlink bị chặn trước blob load, kể cả một phía là regular file. Không đọc untracked file, workingtree contents, auth store hoặc resolve đường filesystem từ path request. Chỉ OIDs do verified trees cung cấp đi qua bounded C descriptor loader/pack parser. Expected blob type/size/SHA1 được kiểm, session global deadline/call/bytes/helper/root/metadata checks vẫn áp dụng trước return.

Chỉ selected regular text file có objectsVerified=true. Git review tổng thể vẫn blobContentsVerified=false; không upgrade artifactVerified/workingTreeVerified/mergeEnabled. Không chứng minh HEAD, artifact binding, test đạt, owner identity hoặc merge authorization từ diff. Absent reader/base/project grant vẫn blocked hoặc READ_FAILED.

## Text policy và line algorithm

Allowlist source/text extensions và vài conventional filenames; binary/unsupported extension/UTF8 invalid/control/BOM/bidi bị chặn.32KiBUTF8 mỗi phía,400lines mỗi phía,160000cells gồm hàng/cột0,800output rows và64KiBUTF8 toàn response DTO.400×400lines vượt cell budget và bị block rõ, không silently truncate. Parent reader còn có2s/byte budgets của mốc packed.

Shared git-text-policy kiểm cả engine và bridge: private-key markers, Bearer/provider/token patterns và credential assignments đã biết sẽ chặn toàn file. Kiểm whole decoded sides, kể cả unchanged context, trước tạo patch. Blocked result không có nội dung, line/digest/side metadata được bỏ về safe null/empty; không raw exception hoặc content logs. Đây là **heuristic**, không bảo đảm phát hiện mọi secret bị nhúng, obfuscated hoặc format chưa biết. Approved local source là user data; không coi bộ dò này là credential isolation proof.

LCS có bounded table, deterministic rows context/removed/added. Mỗi row giữ old/new line number và old/new ending lf/crlf/none, để reconstruct exact text; CRLF/no-final-newline/mixed newline/mode-only/empty file/absent side không bị gộp sai. Trước/sau là nội dung Git objects tại explicit commits, không workingtree live files. Chưa syntax highlighting, arbitrary binary diff, rename inference hoặc content patch apply.

Bridge normalize exact DTO/dense rows, side counts/endings/order, allowed modes/extensions, whole-side UTF8 limits/cell budget/text policy và total envelope. Clone/freeze nested results. Binding main/renderer giữ project/run/proposal/commit/path/base correlation; renderer generation fence bỏ late response sau refresh/selection changes.

## UI

Repository-source changed paths có nút đọc diff; memory-only snapshot không giả lập khả năng đọc file. Nội dung render bằng React plaintext pre, không HTML/Markdown/eval/link execution. Hiển thị added/deleted/context, line numbers, CRLF/no-newline markers, modes và absent/empty sides. Unsupported/sensitive/limits/unavailable có trạng thái riêng, không partial content.

Refresh, chuyển task hoặc root revoke xóa diff cũ ngay. In-flight response không làm source text xuất hiện lại sau refresh. UI ghi selected blob checksums, heuristic limitation và chưa artifact/workingtree/test/owner/merge proof. Không nút approve/run/apply/merge hoặc write IPC.

## Tests và findings

Developer build/Ccompile/typecheck598/598tests PASS,0fail/cancel/skip:583baseline+6root+9QA. Root real packed/linked fixture đọc selected blob, reconstruct exact both sides/add/delete, default/foreign/root fences, proposal drift discard, sensitive content whole-file block, corrupt pack/unlisted path và unauthorized selectors denied before transport.

Captured QA-DIFF01 FAIL: bridge nhận một side33000bytes dù output envelope dưới64KiB. Đã sửa bằng reconstruction/cumulativeUTF8 cap và shared text policy, cell/extension/coherence checks tại DTO boundary. Initial logs/source/dist/tests hashes giữ tại results/qa-negative-initial; independent focused9PASS/typecheckPASS sau fix. Không thay expected để che lỗi; không universal secret-proof claim.

Independent oracle reconstructs both exact sides qua64small sequences và CRLF/noEOF/null/empty/mode-only/plain HTML. Negatives kiểm secret ở hai phía/unchanged context, unsupported path/modes trước load, UTF8/binary/hash/type/size/cell/output bounds, sparse/raw/forged fields, transport secret/bidi/unpaired surrogate/extension bypass. Fixtures synthetic, không real credential hoặc user source.

Developer actual Electron46checks PASS:39regressions+7content cases. New7 chạy real packed/linked blob acquisition, exact base/target/proposal diff, plaintext HTML không tạo DOM/script, added/deleted paths, sensitive whole-file response/UI không chứa marker, malformed authority, main-only latency fixture chứng minh generation discard, root revoke/restore yêu cầu chọn file lại. Main test gate không thêm debug capability vào production preload/IPC.

Hai ảnh text-diff/sensitive-blocked đã mở xem; source HTML chỉ là literaltext, newline labels/status rõ. QA độc lập firstparallel candidate597PASS/1FAIL ở existing helper positive case; unchanged focused retry1PASS. Final same-source node --test --test-concurrency=4 đạt598/598 trong43.77s,180s harness cap; không đổi production500ms/helper/2s global hoặc scripts/check.mjs. Nguyên nhân ban đầu chưa chứng minh, không gọi là business fix hoặc xóa initial FAIL. Independent build/Ccompile/typecheck/fresh bundlePASS và actual46/46ElectronPASS;232sourcefiles/20dependency trees unchanged. Exact method/evidence ở QA-REPORT.md; checkpoint nối git-packed/results/checkpoint.json. Residual load/deadline reliability risk cần theo dõi trong QA tổng hợp. Không dependency install/download mới hoặc provider execution; trusted host/main assumption và non-atomic executable-pin limitation giữ nguyên.

## Cách chạy và phần còn lại

Build/check: node scripts/check.mjs <results>; UI: node scripts/build-desktop.mjs. Actual E2E: python3 scripts/test-desktop.py <output> git-diff; các modes cũ vẫn là regression. Main allowed roots/project registration/explicit base/optional registered worktree ID như mốc packed. Chưa packaging/signing/cross-platform/performance hoặc general OS process sandbox qualification.

Diff chỉ có supported text subset và known-sensitive heuristics. Chưa full repository-wide content verification, artifact proof, actual worktree status/HEAD hoặc owner auth. Không hứa phát hiện mọi credential. Task creation/criteria/evidence views, project management và controlled operator UI còn lại trong Phase6; không tự mở Phase7, native provider hoặc merge.
