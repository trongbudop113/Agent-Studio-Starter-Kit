# Phase9.8 — UI liên kết nhiều source

Owner tiếp tục sau mốc9.7 backend; parent checkpoint f9581660c6e0b85fd5b7a460b03772758f32304b6ab62f4123036c4b4e1e6fcb bất biến. Giữ release BLOCKED, native/merge OFF.

1. Fixed source read/write channels, conditional preload chỉ khi sourceHost/schema31 được cấu hình. Main cung cấp catalog drafts/snapshots đã cấp quyền; renderer chỉ gửi approved IDs, không raw paths/grants/goal/filehash tùy ý.
2. Projects có SourceManagerView dùng shared warm controls: chọn sources, xem implementation/reference/component/current-RO, required/dependency selections, preview file snapshots/hash/feature mappings và native confirmation trước publish.
3. SourceBundleRepo bổ sung preview và optional durable UI request marker/receipt lookup trong existing JSON, không schema32. Same-ID ACK recovery không re-publish hoặc renew source authority. Guard sau native/inside transaction; source/draft/grant/document drift rollback.
4. Active target của run hiện tại là project gắn window (không silently switch IPC project identity). Các implementation repo khác readonly trong run này; task ở repo khác cần context/project tương ứng.
5. Nối reference bundle đã publish vào TeamCreate preview/create cho draft cùng goal/project: SourceBundle metadata option từ main, rebuild facts.project-structure và revalidate qua taskSkills. Không tự launch hoặc thay pin run cũ.
6. Node/main/preload/Electron E2E và QA độc lập; raw source folder scanner/remote clone/realFlutter/device execution không tự bật. Real source snapshot reader vẫn cần main authority và project/file scope do owner cấp.
