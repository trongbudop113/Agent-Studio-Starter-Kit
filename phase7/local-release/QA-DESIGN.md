# Thiết kế QA độc lập — đợt hoàn thiện local Phase 7

Phạm vi audit: E08 security/E2E/packaging; baseline readiness `1355c42b2ccbe086617aad2ca3b6c118a7dedce8c51366429fc67eb38d3d819e`. Không sửa business code. Native, merge, provider auth và production authority giữ tắt. Không cài package, ký hoặc phân phối.

## Điều kiện chốt

`docs/15-DEVELOPMENT-ROADMAP.md` yêu cầu security, E2E và packaging, đồng thời ghi signing/notarization phụ thuộc owner credentials/tooling. `docs/16-ACCEPTANCE-CRITERIA.md` AC13 yêu cầu mandatory tests đạt hoặc release bị chặn; AC09/AC12 vẫn giữ gate credential/provider tương ứng. `docs/13-SECURITY.md` yêu cầu chặn untrusted workload khi chưa enforce isolation. ADR018 chỉ cho phép audit và local reversible hardening, không cho phép release.

Có thể kết luận local engineering scope đạt khi có đủ bằng chứng dưới đây. Không được dùng kết luận đó thay cho release-ready hoặc qualification native/OS/real account. Không tự đưa toàn Phase 7 sang COMPLETE vô điều kiện khi các gate mandatory chưa đạt; báo rõ phần hoàn tất và phần BLOCKED, chờ quyết định scope của owner nếu muốn thay yêu cầu.

## Negative matrix cho implementation

| Boundary | Kiểm chứng độc lập dự kiến |
| --- | --- |
| Source → stage | Allowlist file thực; không copy private profile/state/auth. Reject symlink, hardlink, special file, traversal và extra file. Không đọc profile thật. |
| Stage integrity | Manifest canonical, hash toàn asset/helper/entry point, exact file set/mode; reject thiếu/thừa/tamper/duplicate/invalid path và manifest tự sửa. Hash không phải publisher/signature proof. |
| Dependencies/SBOM | Inventory transitive runtime closure chính xác, không chỉ top-level. Ghi license/version/source/installed-tree hashes và provenance còn thiếu; copied dependency không là cold install. |
| Helper | Packaged binary khớp manifest build và source digest. Không grant quyền từ dữ liệu package không tin cậy. Giữ argv/env/time/output bounds và không mở native provider. |
| Launch | Launch executable trong .app staged, không dùng workspace entry thay thế. Actual sandbox/context isolation/Node/network/IPC/default-unavailable checks trên app đó. Không disable sandbox để đạt test. |
| Install/update/rollback | Chỉ private temp root; stage immutable trước promote; verify trước chuyển version; transaction/atomic pointer với fault injection; preserve state ngoài bundle; reject update dở hoặc tampered. Rollback là explicit operation có audit, không fallback âm thầm. |
| Path/race | Reject alias/symlink parent hoặc root đổi identity; không ghi ngoài temp root; candidate và destination không overlap; no current-user profile inspection. |
| Clean failure | Failed verify/publish không để pointer trỏ bundle dở; không xóa installed version đang dùng; safe normalized errors không leak paths/tokens. |
| Release policy | Default native/merge/authority vẫn OFF; installer local không suy thành signing/notarization/distribution. Current dependency advisory findings có nguồn chính thức và timestamp, chưa remediation không ghi PASS. |

## Bằng chứng cần giữ

Build/staging command và environment; manifest/SBOM; helper build digest; actual packaged process launch/security results; synthetic install/update/rollback journal before/after và failure tests; source/dependency hash độc lập; advisory/support source references; preserved FAIL trước sửa nếu có. Không chạy heavy suite trước source freeze và rootDONE.
