# Phase 7 — Runtime và ASAR bootstrap

Đã nâng Electron45.5.0→45.6.1, pin @electron/fuses2.1.3 và @electron/asar4.3.4 theo owner cho phép ngày2026-12-05. Không thay yêu cầu/native/merge hoặc kích hoạt Phase8. Runtime/dependency và ASAR/fuse qualification local đã đạt, QA độc lập được ghi tại QA-REPORT.md; release BLOCKED.

## Triển khai

npm11.6.2 theo packageManager được bootstrap từ registry public và kiểm SRI; dùng HOME/config/cache riêng không đọc cấu hình đăng nhập. Hai config cùng /dev/null ban đầu khiến npm từ chối; giữ log, sửa thành hai file rỗng riêng. Install --ignore-scripts pin đúng phiên bản, không audit/fund/lifecycle tự động.

Fresh npm-ci với cache rỗng exit0. Official Electron installer exit1 do không nạp được native binding của extract-zip, cả ở tree cũ và cài sạch; không kết luận đó là npm optionaldependency bug chỉ từ lời báo lỗi generic. Combined cold-install.json giữ FAIL. Không xóa lock hoặc node_modules theo gợi ý lỗi.

Fallback tải đúng zip45.6.1/darwin-arm64 từ GitHub Electron, đối chiếu SHA256 theo pinned npm checksums.json: dc75a922132e76691ab5fbbbd35c57faf0f584752ceb047cdb1cd207b3711eec,120954392bytes. QA rehash độc lập cùng file khớp; không gọi đó là tải độc lập hoặc publisher attestation. Validator giới hạn bytes/count, reject traversal/special/link escape/cycle/aliasparent trước activation. Dependency tree cũ giữ trong private/tmp, cài sạch được chuyển vào workspace bằng rename; không productiondata.

ASAR bootstrap gồm package.json/entry/verifier, dùng @electron/asar chính thức và pin headerSHA256 ở Info.plist. Entry kiểm pinned content-manifest và từng file payload vật lý trước import main; helper/renderer/main thực nằm dưới app-payload. Điều này giữ được file-owner/no-symlink checks của verifier; ASAR integrity nếu bật bảo vệ bootstrap, không tự biến externalpayload thành archive. Trusted install root/signed outer bundle và OS isolation vẫn cần thiết; không chống sameUID compromised host/race tổng quát.

Candidate verifier bind exact full-tree bytes/mode/link và actualASAR contents/header, actualfuse wire, runtime/SBOM lock, bounded declared SBOM source refs trong host allowlist và snapshot toàn fixed source roots. Không đọc đường dẫn tuỳ ý do SBOM cung cấp. Snapshot/declaredref coherence không thay fresh rebuild hoặc publisher signature. Source review chỉ5refs ban đầu chưa đủ current business source binding, đã sửa trước finalQA, không báo là capturedruntime exploit.

Đọc9fuses thật và desiredpolicy tách riêng. Desired: RunAsNode/NodeOptions/Node CLI inspect/file protocol extra privileges OFF, embeddedASAR integrity/ASAR-only ON; cookie encryption và browser snapshot giữ OFF, WasmTrapHandlers giữ ON. Node inspector fuse không tự tắt mọi Chromium DevTools/CDP. Owner đã duyệt riêng fuse+localadhoc ngày2026-12-05; đã apply trên bản sao và kiểm9fuse readback khớp policy, codesign deep/strict PASS. Chỉ LOCAL_ADHOC_ONLY, không certificate/Keychain/privatekey/upload. apply-local-fuses.mjs dùng official flipFuses/strict all-fuses, chỉ thao tác qua command harden rõ ràng trên bản sao, không tự chạy trong build/prepare. DeveloperID/notarization/upload vẫn ngoài quyền.

## Kết quả developer

Electron CLI actual45.6.1. Node CLI24.22.3; Electron45.6.1 dùng Node24.23.0. Default build/helper/typecheck và789/789Node PASS67.424s/concurrency4/cap90s. 18mode148/148Electron PASS, cap50s không đổi. Actualpre-sign ASAR candidate đã launch6/6security/UI checks; không dùng workspace entry hoặc QA switch trong product. Independent fresh365source/30dependency trees:789/789Node PASS69.835s,18mode148Electron,12focused cuối (11case ban đầu, thêm1case guard), freshlegacy package10scenarios/18runtime, actualpre-sign ASAR6checks+3negative PASS lần đầu. Hardened developer9scenarios gồm6runtime assertion: strictsignature, Nodeenv/inspect rejection, ASARheader/payloadtamper, missingarchive+loosefallback denial, immutableoriginaltree. QA độc lập phần hardened ghi riêng tại QA-REPORT.md; không ghép kết quả preview45.5.0 thành test mới45.6.1.

## Chất lượng bằng chứng

Probe Nodeinspector đầu kiểm port sau khi process đã dừng nên riêng assertion đó chưa đủ mạnh. Giữ initialscript/log; bản qualified kiểm port khi app vẫn sống và đã verifiedboot, đồng thời xác nhận không có Debugger listener. Không gọi đây là productfailure hoặc che bằng tăngcap.

Docstring prepare-hardened-package được chỉnh sau fullsuite để nói đúng explicit harden operation có ký adhoc. Đây là sole documentation delta: exactresttext/AST sau bỏ docstring giống nhau, freshprepare+harden cho full app bytes/mode/link giống hệt app đã chạy probes. Bằng chứng root docstring-delta.json và independentrebase được ghi riêng; không giả fullsuite đã chạy lại trên hash mới. Riêng delta docstring không đổi executablecode. Productionbudgets và testcaps giữ nguyên.

Sau đó QA tái hiện verify theo fixed-source symlink trước nofollow snapshotguard trên fixture tổng hợp: 11PASS/1FAIL giữ tại qa-hardening-fixed-source-initial.log. Thay đúng2 source-hash read calls bằng bounded read_regular/O_NOFOLLOW; final12/12PASS. Đây là **delta executable Python verifier**, không gọi là docstring-only. Không đọc credential thật. Freshprepare/harden currentcode có full signed app bytes/mode/link giống hệt artifact đãprobe; root/QA source-read rebase ghi hash và exactreplacement. Không đổi main/preload/renderer/helper hoặc chạy lại789/148 để giả đổi hash; cuối cùng dùng focused12 + identicalartifact proof cho delta này.

Independent hardened9scenarios/nested6 cùng1negative missingASAR riêng đềuPASS (tổng10scenarios); positiveASARprecedence không được gọi là ASAR-only enforcement. Missingarchive test exit1, khôngbootstrap/sentinel. QA rebase script từng dừng vì assertion đếm replacement quá rộng trước build/sign; giữ correctionrecord, không gọi là businessfailure.

Finalcandidate digest2cfc7fe0333d3dc8a48feda54055f5fd19116afe30e52fe47ee31c6f16104939; artifact tại phase7/local-release/artifacts/runtime-hardening-guard-final/Agent Studio.app. Candidate này **chưa dùng phân phối**.

## Gate còn mở

Local fuse apply/enforcement và chữ ký adhoc đã có actual proof; không còn chờ owner cho bước local này. Adhoc dù được duyệt không là DeveloperID/notarization/Gatekeeper hoặc quyền release. Productionupdater/supervisor/activeworker/migration khácschema22, provider realaccounts/Claude, actualnativecredential/OSisolation và trustedowner authority vẫn chưa qualify; các capability tương ứng giữ tắt. Không merge/deploy/Phase8.

## Changed files

apps/desktop/package.json và package-lock.json; scripts/install-electron-dist.py, asar-bootstrap.mjs, prepare-hardened-package.py, apply-local-fuses.mjs; báo cáo/evidence mới dưới phase7/runtime-hardening và status hiện tại. Không đổi core/provider/UI business code hoặc30requirements. Exactdelta/checksum tại checkpoint mới nối a804f5a0c5286f1bea629a6bc760541a75c0e282fbce5e0a7080816a59de697d. Artifact preview/mọiFAIL trước đó được giữ, binary/profile không commit.
