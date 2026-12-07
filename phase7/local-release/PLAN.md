# Kế hoạch hoàn thiện local Phase 7

Ngày 2026-12-05, branch `codex/phase-7-security-release`, kế thừa checkpoint readiness `1355c42b2ccbe086617aad2ca3b6c118a7dedce8c51366429fc67eb38d3d819e`. Không sửa 30 tài liệu yêu cầu đã duyệt. Native/merge OFF; Phase 8 chưa kích hoạt.

1. Review dependency/advisory từ nguồn chính thức, ghi rõ phạm vi và thiếu provenance; không cài hay nâng phiên bản tự động.
2. Đóng gói main/preload/renderer, helper Mach-O, SBOM và license trong `.app` macOS arm64. Không phụ thuộc workspace khi chạy.
3. Manifest toàn cây và bootstrap integrity; kiểm đường dẫn bằng descriptor, không theo symlink ngoài cây, không copy state/credential.
4. Local installer có digest bắt buộc, generation CAS, receipt bất biến, transaction, replay, cấm downgrade ngầm và rollback về phiên bản trước có chủ đích. Journal ngoài bundle.
5. E2E cài mới/update/rollback qua ứng dụng đóng gói thật, thử tamper, kiểm build lặp; full Node/Electron hồi quy và QA độc lập trên bản nguồn đã chốt.
6. Ghi checkpoint, findings, bằng chứng và release checklist. Signing/notarization, isolation/provider/owner và release approval giữ gate riêng, không tự công bố toàn Phase 7 đạt vô điều kiện.
