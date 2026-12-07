# Independent design review — trusted descriptor-relative Git object reader candidate

Reviewer `/root/phase5_gate_review`, ngày2026-11-29. Baseline checkpoint547 verified:30requirements/380source/74artifacts hashes và predecessor match. Previous /dev/fd/restrictive-sandbox candidate remains BLOCKED evidence; không rewrite oldprobes thành PASS.

C helper dùng real openat/O_NOFOLLOW percomponent là candidate khác, có thể qualify filesystem read boundary hẹp sau actualnegativeQA. Không general OSprocesssandbox proof; không authorizes arbitraryCLI/Git/config/refs/hooks/network/exec hoặc native/merge. Scope looseSHA1 commit/tree reference comparison, không contentpatch/blob/artifact/owner verification.

## Gates trước enablement

- Absolute canonical project/root binding từ trusted main currentregistry, rootgrant và expecteddev/inode của BOTHroot/project. Walkfrom / bằng directoryFD từngcomponent O_DIRECTORY|O_NOFOLLOW; containment theo components, reject symlink/FIFO/device/non-directory từ trước đọc. Owner/no groupworldwrite trong approvedroot; root identity/permission check trước/sau.
- .git/objects/fanout descriptors anchored to verifiedproject, finalobject exact40hex; finalregular currentowner/nlink1/size cap, O_NONBLOCK để không treo FIFO. Directory swaps không redirect đãopenedFD; nếu project/root replaced giữa scan phải beforeaftergatefail. Descriptor cleanup trên mọireturnpath và bounded counts.
- Trusted helperbinary pin không chỉ SHA-check rồi spawn mutablepath: cần fd-bound exec hoặc explicitly protectedtrustedinstallation/ancestor ownership+write policy và ghi rõ host-owner/TOCTOU limits. Conventional trustedmain/appcode boundary được reviewer chấp nhận nếu helper disjoint với toàn approvedroot, không chỉ projectsubdirectory; root-owned install không baseline requirement. Pre/post SHA không atomic exec pin, compromisedsameUID/main ngoài threatmodel này. Helper/sourcepath/hash không rendererconfig. Emptyenv/absoluteargv/no shell; timeout/output cap/global acquisition budget; no accidental rawcontent stderr/log/renderer.
- Perobject compressed/inflated size, exacttype/header/SHA1/trailingconsumption giữ pureengine checks; totalstore/tree/depth/entries/changes/deadline bounded acrosshelpercalls. Strict helperwire output exactschema/count/bytes, no partialsuccess. Tree symlink/gitlink entries chỉ references, không follow/readtarget.
- Type chỉ biết sau read+inflate: claim đúng là không follow blobtreeentries và reject unexpectedobjecttype; malformed commitOID vẫn có thể reference blobtyped bytes trước reject. Không hứa neverreadblobbytes tuyệt đối. Chỉ expose metadata/results không rawcompressed/decompressed bytes.
- Proposal/base/project binding snapshot trước/sau acquisition; target là currentexactmergeproposal, không renderer-selectedOID/base/path. Currentapprovedroot revoked hoặc helperhash/config invalid phải failclosed, không fallbackfilesystem/GitCLI.

## Independent QA dự kiến

ActualC compile/sourcehash; realdescriptor open positivecontrol; symlink mọiancestor/root/.git/objects/fanout/object, directoryrename/swap races, hardlink/nlink, FIFO timeout, owner/mode/device/deleted/replacedproject/root, helperbinaryhash mismatch/mutation, malformedargs/IDs/output, inflation/globalbudget/type/hash/trailingcaps, exactproposalchange/rootrevoke. Tests private syntheticdirs/objects only, realGitfixtureCLI chỉ seed có emptyHOME. Freshsource/dependency/build +actualElectron default/configured gating, rendererdeny/exactbinding, snapshotwarnings.

Chưa implementation/runtimePASS hoặc enablement approval từ review này. QA sẽ report scopePASS/BLOCKED dựa actualevidence; existing546/547foundation khác actualreaderqualification.
