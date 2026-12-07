# Independent QA — Electron/React read-only desktop

Reviewer `/root/phase5_gate_review`, ngày2026-11-29. **SCOPED PASS — Electron/React read-only shell và IPC.** Không whole Phase6/release qualification.

## Source review và captured checks

Checkpoint predecessor502 được verify trước edits:30requirements/317source/30artifact hashes và predecessor match. Business implementation do developer; QA không sửa business source. `tests/desktop-qa.test.ts` gồm4negative tests, actual4PASS và strict test typecheckPASS, log `results/qa-policy-tests.log`.

- IPC từ foreign renderer/subframe/wrong URL/destroyed window bị từ chối trước journal read; malformed/extra privileged request/oversized UTF8 wire chỉ fixed errors.
- Exact custom URL assets không nhận traversal/alias/credentials/query/fragment/port/foreign scheme hoặc nonGET.
- Permission request/check, network và download default-deny; fixed session allowlist không expose privileged endpoint.
- Generated sandbox preload inspected: chỉ require electron, Node SDK imports tree-shaken; source production không thêm test/debug IPC.

Finding source-review: copy “100 lượt gần nhất” không phản ánh query ORDER BY run_id; developer đã sửa copy thành “Tối đa100 lượt”; source retest phù hợp, không yêu cầu sorting mới. Không claim runtimeFAIL cho text này.

Runtime harness review: direct invocation ipcMain._invokeHandlers với actual foreign webContents là handler integration, chưa actual IPC transport. Developer đổi thành foreign BrowserWindow dùng sandbox preload gọi IPC thật; source hiện tại đúng, không thêm production IPC. CSP fixture hiện tại đợi actual securitypolicyviolation frame-src và did-fail-load ERR_BLOCKED_BY_CSP; bỏ giả định frame-count/URL ngay lập tức. Actual runtime cuối dùng main-only fixture handler latency cho loading và will-frame-navigate cho navigation; không thêm renderer capability vào production. Developer startup deadlock fix và các fixture assertions sai giữ evidence riêng, không independently captured QA business failures.

## Independent final verification

Fresh private source copy178files, workspace links/build mới, không developer dist. Actual fullsuite **506PASS/0FAIL/0skipped/0cancelled**, strict build/typecheckPASS; fresh esbuild desktopPASS. Có20installed pinned dependency trees/1113file-or-symlink entries, lock versions/file SHA/mode/size/in-tree symlink targets được verify source-copy trước/sau. Reused official-checksum Electron45.5.0 installation; không independent binary download/publisher signature/coldnpmci claim. Empty HOME/env allowlist; không auth stores/network install.

Actual Electron runtime **10/10 PASS** trên macOS arm64, Electron45.5.0/Node24.22.3: real journal→IPC→React list/detail; observed sandbox/contextIsolation/webSecurity true và nodeIntegration false; main-world require/process/Buffer absent; nonpersistent session; malformed/mutation/unknown IDs denied; actual foreign same-session preload IPC denied; CSP frame-src violation/ERR_BLOCKED_BY_CSP, external fetch/popup/session fetch blocked; renderer navigation prevented; loading/error/empty states. Frame/source policy unit tests bổ sung direct subframe/destroyed/URL cases; không claim đã thực hiện subframe IPC transport hoặc mọi permission API trên OS.

Initial wrapper command dùng /usr/bin/python3 shim dưới emptyenv lỗi trước Electron launch; retry resolved Xcode Python dưới host sandbox thoát trước assertions. Sau host execution approval, exact copied Electron chạy PASS, không tắt Chromium sandbox hay security flags. Logs giữ trong qa-isolated; đây là runner/host-launch issues, không business test failures.

Independent visual review phát hiện initial loading.png là compositor frame cũ dù DOMassert PASS. Developer thêm2requestAnimationFrames+100ms trước capture; chỉ recopy/hash-refresh `tests/desktop-smoke.mjs`, rerun actual runtime10 (không repeat unchanged506suite). Final4PNG workflow/loading/error/empty được QA mở xem: đúng trạng thái, text rõ và không overflow tại1100×760. Initialruntime evidence/reproduction vẫn giữ. Fresh source/dependencies unchanged sau finalruntime. Manifest ghi riêng harness change để không gán fullsuite cho một source chưa được chạy.

Reproduction/logs `results/qa-isolated/`; source/evidence manifest `results/qa-final/source-hashes.json`. Không blocker còn lại trong scope shell/IPC này.

## Limits

Native/merge/provider/auth/Git mutation không enable. Phạm vi shell/IPC chỉ đọc; chưa project registration/worktree/Git tooling, owner authority hoặc toàn Phase6/release security qualification. Không --no-sandbox/security overrides để bypass runtime gate. Dependency/binary provenance giới hạn như trên; chưa packaged/distributed app signing/notarization hoặc exhaustive OS/process isolation proof.
