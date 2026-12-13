# QA độc lập — UI liên kết nhiều source

Ngày2026-12-12 (Asia/Saigon). Reviewer `/root/mobile_sources_qa`. Focused Node độc lập SU01–SU15 đã PASS trên working tree; full isolated QA và Electron chờ source freeze. Parent9.7 checkpoint `f9581660c6e0b85fd5b7a460b03772758f32304b6ab62f4123036c4b4e1e6fcb` và toàn bộ proof mobile-sources giữ nguyên.

## Scope

UI chọn các selected snapshots đã được main duyệt từ registered projects; một active implementation target, các source khác readonly trong task đó. Preview source identity/version/hash/rights và feature mappings; xác nhận native; persistence/ACK retry và context reference cho task mới. Không raw renderer paths hoặc arbitrary file/ref/hash/goal/approval, remote clone, mặc định schema31, SDK mobile, native/merge/release.

| Nhóm | Tiêu chí kiểm |
|---|---|
| SU01 | Strict bounded read/write DTO và fixed IPC; canonical source choices, extra authority/path/hash/goal injection bị từ chối. |
| SU02 | Catalog/preview khớp host draft/hash, registered project grants, aliases và selected snapshot refs. Reference không thể thành target; owner source bắt buộc và mappings không orphan. |
| SU03 | Preview không publish, không tạo task/worker; one-target declaration/RO hiển thị đúng mobile/BE/DB và target+goal scope rõ. |
| SU04 | Current project/document/frame authority; source/grant/catalog/draft drift sau native await và final callback phải rollback publication/receipt. |
| SU05 | Native cancel/duplicate/busy/navigation/crash/timeout fences; không duplicate confirmation/commit/worker. |
| SU06 | Durable receipt/operation hash, exact same-ID retry sau ACK mất/restart; conflicting retry từ chối. Historical lookup không cần source/catalog còn khả dụng và không renew current admission authority. |
| SU07 | Context reference bind active project/version/hash/goal; dùng trong task mới thật qua TaskSkill/context/admission. Source/grant drift hoặc cross-project/goal chặn admission; không sửa active run. |
| SU08 | UI loading/error/unavailable/empty/stale/late-identity/unknown ACK; refresh không giữ preview cũ, unknown khóa lựa chọn mới và retry cùng requestID. |
| SU09 | Actual renderer/preload/main/native confirm E2E với source fixture; keyboard/focus, compact Vietnamese/English, warm master tokens và no horizontal overflow. Artifact/text không render HTML. |
| SU10 | Full Node/default caps và GUI regression liên quan trên bản sao độc lập; exact source/dependency provenance. Không dùng số GUI để claim real import/clone/SDK/device hoặc OS enforcement. |

Không sửa source implementation bởi QA hoặc sửa assertion/cap để tạo PASS. Findings/failures/logs giữ nguyên; final checkpoint audit viết riêng sau freeze.

SU13–SU15 bổ sung: Team optional bundle giữ exact id/version/hash; không silent fallback khi source drift; từ chối wrong goal/hash/extra authority; create pin source, durable ACK và zero dispatch. Electron chạy sources, team, reports, resolution và 21 legacy modes. Toolchain dùng per-process `DEVELOPER_DIR=/Library/Developer/CommandLineTools`; không thay license/default/global settings.
