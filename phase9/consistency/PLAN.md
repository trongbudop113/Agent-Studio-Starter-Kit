# Phase9.2C — Master component và consumer consistency

Owner yêu cầu tiếp tục Phase9: kiểm master component và mọi màn hình sử dụng, QA độc lập.
Scope: main-owned verifier, supported static TypeScript/JSX module inventory và verified handoff.
Không thay yêu cầu/baseline visual hoặc active workflow pins. Release BLOCKED; native/merge OFF.

1. Scan complete explicit app directories bằng TypeScript AST có sẵn trong build/QA tooling.
   Không runtime compiler dependency mới, network, installation hoặc renderer-selected root.
   Auto discover view modules (kể orphan), master mapping files và direct/reexport/nested dependencies.
   Dynamic require/import, unresolved hoặc unapproved external import không được coi complete.
2. Contract có host approval bind exact inventory/requirements, design/code mapping và token baseline.
   Mọi master mapping và view consumer phải có trong contract, kể cả dependency gián tiếp.
   Matrix exact consumer × variant × state × target(viewport/theme/locale) × criterion;
   NOT_RUN/BLOCKED không PASS, exception N/A cần reason/approval và verifier evidence.
3. Mỗi app có exact baseline/master version pins; pending migration hoặc pin cũ chặn global PASS.
   Migration/rollback ghi exact from/to/approval/rollback ref; không tự sửa app hoặc active pins.
4. Host verifier kiểm test/visual refs với evidence thực ngoài model; callback không tự là visual truth.
   Re-scan sau callbacks, fail closed nếu source set/generation/hash thay đổi.
   Handoff criterion bind actual project/run/execution/requirements và exact report artifact;
   offer/receipt/compiled input persistence dùng schema28 đã có, không tự thêm/bật schema29.
5. Kiểm actual app AgentProgressView mapping và mọi direct/nested module consumer.
   Test controlled two-screen JSX build/SSR trước/sau đổi shared source, variant/nested reference,
   clone/missing screen/stale inventory/migration/rollback và actual Fake core handoff/reopen.
6. Freeze code/tests; root full regression +21legacy Electron modes; independent clean-copy QA;
   checkpoint parent9.2B, exact source/dependency/evidence hashes. Không cộng focused hai lần.

## Acceptance C01–C08

| ID | Kiểm chứng |
|---|---|
| C01 | Complete bounded static inventory, orphan view, nested/reexport, unresolved/dynamic/symlink fail closed |
| C02 | Exact master/design/code/token mapping, complete consumers và no detached required import |
| C03 | Full matrix, no duplicate/extra/missing, false PASS/NA/evidence denied; visual/interaction/a11y verdict FAIL |
| C04 | Exact app pins, pending migration visibly BLOCKED; approved new-version/rollback test without auto-upgrade |
| C05 | Callback authority/data/bounds/reentry/drift; source-set generation/content changes revalidated |
| C06 | Current actual report required by actual source handoff; stale/wrong run/project/requirements denied; reopen |
| C07 | Actual shared JSX update propagates to two SSR screens incl nested variant; actual repo graph inventory |
| C08 | Root+independent full Node/legacy GUI PASS, frozen source/deps, checkpoint and report scopes truthful |

## Giới hạn bằng chứng

Static import dependency không chứng minh mọi runtime branch render cùng master hoặc loại bỏ semantic clones.
Không arbitrary bundler/plugin/alias/dynamic import qualification: unsupported phải blocked.
View-file convention là inventory scope công khai; host phải cấu hình complete app roots/external boundaries.
Scanner controlled build/QA không security filesystem reader trước active malicious concurrent filesystem;
immutable version/project grants/OS permissions phải enforce ngoài model, hai pass không atomic filesystem snapshot.
Actual SSR fixture không thay toàn app visual/interaction/accessibility testing ở mọi state/target.
Project verifier callbacks phải kiểm evidence thật; không tự duyệt visual baseline, arbitrary owner identity,
model comprehension hoặc managed/native/provider/OS/release enablement. Full9.2/9.3/9.4 còn acceptance riêng.
