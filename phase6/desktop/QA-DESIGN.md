# Independent design review — Electron/React read-only desktop

Ngày2026-11-29; reviewer `/root/phase5_gate_review`. Trước business edits, checkpoint502:30requirements/317source/30artifact hashes và predecessor hash đều match. Phạm vi mới tiếp nối ADR016, không mở native/merge/provider/auth/Git mutation.

Thiết kế đề xuất phù hợp docs04/13: BrowserWindow sandbox/contextIsolation/webSecurity bật, Node renderer tắt; dedicated private session; custom scheme exact assets; CSP default-none; project scope từ trusted main; preload chỉ read typed DTO qua fixed channel. Tuy nhiên review thiết kế chưa là runtime PASS.

## Gate triển khai và QA

- Session permissions request/check đều deny trước first load; deny external requests/redirects/navigation/subframes/new windows/webviews/downloads. Custom protocol chỉ GET và exact host/path/query allowlist, không path join từ untrusted URL hoặc file fallback. Static assets cố định; không remote fonts/scripts/images.
- IPC kiểm sender identity, mainFrame identity, exact document URL và destroyed state trước decode/read. Payload JSON bounded bytes và DTO strict; unknown sender/malformed input chỉ fixed redacted errors. Không generic invoke, Electron event, Node/journal/config exposed qua bridge.
- Preload sandboxed CJS bundle không transitive Node SDK/runtime. Main/renderer split bằng type-only DTO hoặc safe pure validation; React renderer không nhận raw XState/context/actor/approval/account fields. Không thêm debug/test IPC route vào production.
- Actual Electron integration phải observe getLastWebPreferences, main-world require/process absence, actual journal cursor/empty/error/recovery states, fixed bridge, denial mạng/window/frame/foreign sender/invalid payload. DevTools executeJavaScript dùng riêng fixture không phải renderer-exposed privilege. Không --no-sandbox hay security override để đổi BLOCKED thành PASS.
- Parent compile/unit fixture và independent fresh-source tests, screenshot/capturepage thực tế riêng. Nếu host không launch được Electron, ghi BLOCKED actual desktop, không substitute pure contract PASS. Dependency lock/official binary checksum provenance phải pin; no claim publisher signature/cold install nếu chỉ reuse installed trees.

Official references đã đọc qua web: [Electron security](https://www.electronjs.org/docs/latest/tutorial/security), [Context isolation](https://www.electronjs.org/docs/latest/tutorial/context-isolation/), [Session](https://www.electronjs.org/docs/latest/api/session), [WebRequest](https://www.electronjs.org/docs/latest/api/web-request/). Chúng khuyến nghị sender validation, sandbox/context isolation, restrictive CSP và navigation/window control; session permission handling cần cả request/check handlers. Exact asset/project/read-only restrictions ở trên là áp dụng cho scope repository này.

Không blocker thiết kế hiện tại nếu giữ các gate này. QA implementation/runtime vẫn pending; chưa whole Phase6/release security qualification.
