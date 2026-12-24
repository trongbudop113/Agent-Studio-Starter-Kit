# Epics
- E01: Technical PoC
- E02: Provider SDK
- E03: Account and dynamic agent registry
- E04: Memory and recovery
- E05: Rule engine
- E06: Workflow orchestration
- E07: Development studio
- E08: Security and release
- E09: Phase 8 — Role skills/evaluation/Agent level, solo-role workflows và dashboard phòng làm việc (planned; ADR-017)
- E10: Phase 9 — Chọn skill theo task/role, verified handoff và báo cáo từng Agent (ACTIVE theo ADR021; Phase8 COMPLETE_LOCAL_VERIFIED; implementation9.1 chưa bắt đầu)

E10 mở rộng theo ADR022: Designer on-demand, đọc project/system/design context, reusable master components và consistency xuyên feature/app; US18–20/P9-13–22, chưa runtime implementation. Không thêm phase khác hoặc mở release/native/merge.

### E10 — Bổ sung Flutter/mobile và multi-source
Owner ưu tiên Flutter QC/Dev +optionalBE/DB. Skill profiles và source bundle context/admission được triển khai mốc9.7; importer UI/real project/device validation là phần tiếp theo, không đổi release/native/merge gates.

- E11: Phase10 — UI cấu hình đội Agent và project/role/skill/policy/account metadata integration; ACTIVE theo ADR038. QA độc lập; releaseBLOCKED/nativeOFF/mergeOFF.
