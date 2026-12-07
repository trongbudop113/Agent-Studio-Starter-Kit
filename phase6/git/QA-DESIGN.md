# Independent design review — bounded Git object snapshot foundation

Reviewer `/root/phase5_gate_review`, ngày2026-11-29. Baseline checkpoint534 được verify trướcimplementation:30requirements/365source/62artifacts hashes và predecessor match.

Ban đầu đề xuất host looseobject reader qua /dev/fd/dirfd/child. Actual probes tại results/sandbox-probe.json cho descriptorrelative ENOENT; permissivecontrolPASS nhưng restrictiveinside/outside/link đều SIGABRT trước usableexecution. Đây là **OS-reader qualification BLOCKED**, không denialPASS. Không check-open-check fallback hoặc filesystemloader được enable.

Scope thay thế: pure caller-owned in-memory compressed commit/tree snapshots, main-only injected fixture reader, production defaultblocked; không fs/process/config/refs/hooks/workingtree/blob reads. Đây là foundation, không hoàn tất actualGitreadtooling. Flag/attestation/injection không chứng minh OSsandbox; snapshot status chỉ checksum commits/trees, blobOID references không blobcontent/type/existence/size verification. SHA1 checksum không authenticity/collision-resistance proof.

Gates: bounded objects/store/decompression/traversal/depth/entries/output; full compressedstream consumption, exact type+size+SHA1 header; densecanonical path/mode/UTF8/tree parsing; private/hidden paths failwhole snapshot không partialsuccess; constructor copies binding/bytes, mainbinding project/run/base/currentexactmergeproposal; no arbitraryrenderer hashes/path/selector; strict coherent readDTO all verification/mergeflagsfalse. Productionmain never creates snapshotreader from untrustedrepo.

Actual objectformat testfixtures có thể dùng isolatedemptyHOME safeGit init/hashobject/writetree/committree, rồi privateexplicit buffers; fixturecommand không productcapability. Không configs/auth/userrepo reads. ActualElectron cần explicitblockeddefault và fixture-only snapshots rendered as references notdiffpatch. Native/merge giữtắt.

Official format reference consulted: [gitformat-loose](https://git-scm.com/docs/gitformat-loose.html) specifies zlib object prefix/type/size and objectchecksum. Không suy ra hostpermission hoặc productionreaderqualification từ parser correctness.
