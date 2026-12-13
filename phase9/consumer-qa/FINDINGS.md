# Findings — actual master consumers

Release BLOCKED; native/merge OFF. Scope AgentProgressView trên Office/Registry, không toàn17views.

## Actual product defects

1. Padding drift: generic completion/registry section selectors override master16px thành18px/20px.
   Actual40-cell pre-fix PNG/metrics tại developer-matrix-action-fixed, master-style-before-fix.log DENY.
   Fix selector section.agent-progress để shared source thắng cả hai genericcontext, không copyCSS từngscreen.
2. Long task IDs bị cắt trong compact Office: global button white-space:nowrap làm overflow-wrap không tác dụng.
   Trực tiếp thấy ở developer-matrix-interaction-final/compact-dark-en/office-history.png.
   Fix white-space:normal tại master operationbuttons, thêm textOverflow và actualPNG checks.
3. Slow refresh bằng keyboard ở compact có thể mất focus về BODY khi nút tạm disabled.
   Deterministic delayed150ms mainIPC: developer-matrix-slow-focus-before-fix/compact-dark-vi/runtime.log
   ghi FOCUS_AFTER_REFRESH BODY. Fast-response probe có thể PASS do React batching; không suy không có bug.
   Fix main component giữ refresh ref và restore sau loading nếu focus còn BODY/originalbutton;
   không giành focus nếu người dùng đã chuyển control. Tab/ShiftTab/Enter và negative focus-not-stolen kiểm cảconsumer.

## Actual evidence-validator defects

QA-CM09 tiny100×1 PNG từng được chấp nhận cho crop600×400; CM10 nonnumeric rect.height cũng PASS.
Independent initial12/14PASS, logsqa-validator-initial giữ trước sửa. Root bind IHDRwidth/height với crop±1,
require finitepositive geometry, exact7sourcehashes, actualviewport tilebounds/coverage/hash và allproofkeys.
Sau sửa14PASS. Validator không fullPNGdecoder/CRCsecurityboundary; independentElectronpixel-audit decode
actualPNG và đối chiếu composedbitmap với rawtiles để kiểm provenance ảnh thật.

## Capture và fixture corrections

CDP captureBeyondViewport có thể reflow deep Registry consumer, ảnh thiếu phần đầu dù size/crop metadata khớp.
Không dùng các ảnh đó làm finalvisualtruth. Chuyển NativeImage capturePage theo từng tile ở viewport gốc,
lưu CSS-pixel-normalized tiles/hash rồi compose pixelBGRA, không thêm/sửa nội dung ảnh hoặc tạo ảnh bằng model.
Independentpixel audit kiểm eachslice byte-for-byte; finalảnh không đổi mediaqueries/viewport để chụp.

Initial native Enter fixture chưa dispatch đủ event/focus; chuyển ChromiumInput dispatch và actual Tab roundtrip,
không gọi preload trực tiếp thay keyboard. Pendinglock initial assertion gồm cả readonly tasklink; sửa selector
chỉ operationbuttons vì link xem task không là effect. Không nới actionlock/duplicate effect assertions.
Probe same-Agent pollrace chỉ là risk, chưa tái hiện; không thay production polling vì phỏng đoán.

## Phạm vi kiểm chứng

4targets: dark ×vi/en ×1280x900/820x680.48logicalcells =40PASS áp dụng +8Registry pending/unknown N/A
vì source showOperations=false, không fakePASS/approvedruntimeexception. Main fault injections tạo
loading/error/empty/pending/unknown; actual seeded DTO/history đi qua real IPC/preload/renderer.
UI operation fault host không launch worker hoặc effect; seeder có fake evaluation, không tài khoản/provider thật.

Đo geometry/textwrapping/tokens/contrast trên visible enabled text, native keyboard/focus/aria/status,
actualscreenshot percell, sourcehashes; disabledcontrols không thuộc contrastcheck. Representative visual review
không full WCAG/screen-reader/semantic UX certification, lighttheme/mobile/newviewport hoặc mọi dataextreme.
Runtime consistency contract vẫn NOT_ENROLLED. Actual provider/readback/managed/OS/supervisor/owner/release gates giữ.
Không install/network/real auth/sign/deploy/merge; historical9.2C checkpoint giữ nguyên.

## Final qualification

Root/independent1018Node+21legacyGUI177PASS; root/independent40applicablematrix+8N/A trên4targetsPASS. Independent40decodedcomposedPNGs/56retainednormalizedtiles khớp exactpixels, metadata/source/currentviewport proof đạt. 448qualifiedfiles/30dependencytrees đã đối chiếu hash, runtime/tests không đổi; QA-only launcher amendment có provenance riêng, exact124testfilecoverage,14QAwithin1018; independentaggregate106.549s trong180s budget. HistoricalbeforeFAIL/fixtures preserved, no arbitrary WCAG/allapp/provider qualification.
