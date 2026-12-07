# Phase 7 — Managed install, quiescence và schema guard

Giữ native/merge OFF. Nối checkpoint00864d6b9ec486dcbda51ff1d4596d471ab97d439c5ffd87cb5f01ae6e73e4bc, không thay30requirements hoặc mởPhase8. Kế hoạch này xử lý gate updater/lifecycle đã có trong RELEASE-CHECKLIST, không tự thêm tiêu chí UI.

1. Dùng control DB riêng journal_mode=DELETE, shared read transaction giữ trong process managedapp; updater giữ BEGIN EXCLUSIVE xuyên copy/verify/pointer commit. Busy =>refuse, không tựkill hoặc suy PID/timeout thành workerstopped.
2. ManagedASAR bootstrap bắt buộc path versions/digest và currentreceipt/generation/stateidentity trước main; không có envflagbypass. Unmanaged3filepreview không được promote vào managedinstall. Statepath từ immutablecontrolbinding, wrongenv/path/identity =>block.
3. Artifact-onlyhistorical verification theo trusted externaldigest/exacttree/ASAR/header/payload/helper/fuse/signature. Tách khỏi current-sourcequalifier; không đọc sourcepath từ recordedSBOM. Cho rollback lịch sửschema22, refuseunknownfuture/older và unresolved recordedexecutions.
4. Sửa core schema guard trướcPRAGMA WAL; kiểm actual bytes/mode giữ nguyên khi refuse. Không triển khai migration giả22→23; schema23 chỉfixture âm.
5. Actualpackaged E2E: install/update/rollback, appbusy/startupbusy, processcrash before/aftercommit, replay, pin persistence và schema refusal. Full Node/Electron và independentQA trên sourcefreeze, checkpoint/changedfiles rõ ràng.

Scope: managedUI lifecycle +recordedexecution conservativegate, không phải productionexternalworker supervisor/OSisolation hoặc publisherauth. Adhoc local đã được owner cấp; không DeveloperID/certificate/Keychain/notarize/upload/deploy/merge.
