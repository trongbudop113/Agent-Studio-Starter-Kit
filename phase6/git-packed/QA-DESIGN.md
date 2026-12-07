# Independent design review — bounded packed Git object acquisition

Reviewer `/root/phase5_gate_review`, ngày2026-11-30. Baseline561checkpoint verified30requirements/394source/98artifacts hashes và predecessor match. Extension giữ narrowtrustedhostcode/hostilerepodata descriptorboundary, explicitmainbaseopt-in; noGitCLI/config/refs/alternates/network/native/merge. Linkedworktree có thể gate riêng.

## Parser gates

Indexv2 exactmagic/version/length/count/fanoutmonotonic, lastcount bounded; OIDsortedunique và fanout đúng firstbyte distribution. Offsettable phải unique entryboundaries trong pack, khônginterior/header/trailer. Countpack/idxagree, trailerpackchecksum/indexchecksum/nameverify. CRC32 perpackedentry nếu claim validatedidx. Largeoffsettable có thể rejectunsupported; không 32bittruncate/unsafeNumber/arithmeticoverflow.

Packv2 strictheader/count/trailerSHA1/filename, compressedstream boundaries phải stop đúng entrynextoffset và trướctrailer; no arbitrarytrailingpadding/multiplezlibstreams. Type/size varint boundedbytecount trướcallocation/shift, tránh JSbitwise signed32bitoverflow. Fullscan/entryboundaryindex không tin unvalidatedidxoffsets.

OFS_DELTA nonzero strictlybackward actualentryoffset; REF_DELTA samequalifiedpackset only hoặc explicitthinbaseunsupported. Cycle/duplicatebase/cachework bounded. Deltainstruction source/resultsize exact; copyoffset+size inrange, size0special65536; opcode0 invalid; insertlength bounded; fullinstructionsconsumed/resultlengthmatch. Resulttype inheritedverifiedbase; expectedcommit/tree check trước output, rejectunexpectedtype.

Globalcaps phải bao gồm cả reusedbase decoding/inflatedintermediate bytes/depth/work/time, không chỉfinal66objects/packfilebytes. Pack maycontainblobdata/readcompressedbytes/baseobjects neededforreconstruction; truthful scope neverfollowblobtreeentries, không neverblobbytes claim. SHA1checksum không authenticity/collisionproof.

## Acquisition gates

Trusted C fixedoperations exact pack-40hex filenames, boundedlist8 deterministicsort/duplicatesdenied, nofilename/pathargs escape. packdirectory+file descriptorwalk nofollow/owned/mode/nlink1/O_NONBLOCK regular checks như loose. list/read samepacknamehash pin; beforeafterfstat+checksums, replacedpair/race failwhole, no mixedsnapshot partialsuccess. Unknownextra .rev/.bitmap/midx không read hoặc execute. Aggregate16MiB pack/index và timeout/outputbounds cảacquisitionsequence.

Malformed/unsupported/missing/overbudget failwhole fixedsafeerror, no corruptedloosefallbackmasqueradesuccess. Productionmain/renderer cannot selectpack/OID/base/path/command; existingprojectroot/currentproposalrevision beforeaftergate retained. DTO source/references/verificationflags unchanged; no blobcontent/patch/artifact/owner/Gitmergeauthorityupgrade.

## QA cần có

RealdisposableGit pack-objects formatinteroperability; targeted synthetic full/OFS/REFdeltas (prove representation actuallypresent), corruptionafterrecomputedchecksums to reachdeepchecks; badfanout/sort/count/CRC/offset/varint/zlib/trailing/deltacopy/resultsize/cycle/thinbase/depth/globalwork; packidxsymlink/hardlink/FIFO/mode/races/mismatch/extraentries; freshhelperbuild/fullregression/actualElectronpackedonlypositive+deny+restore. FixtureGitCLI emptyHOME syntheticonly; no userrepo/authconfigs. No implementationPASS trước actualevidence.

Official reference consulted: [gitformat-pack](https://git-scm.com/docs/gitformat-pack.html). Narrowversion2/SHA1/sizecaps support là explicitproductlimit, không parser giảvờ hỗ trợ mọiGitstorage.

## Registered linked-worktree layout addendum

Narrow scope accepted beforecode: trustedmain optionalworktreeID maps ONLYexistingregistered directory insideproject; no rendererselector. Qualify metadatarelationship, không HEAD/ref/content/workingtreeVerified upgrade. Conventionaloutsideproject linkedworktrees unsupportedexplicitly.

C descriptorwalk từ verifiedprojectFD tới registeredworktree expecteddev/inode; parse.git exactboundedregularfile owner/nlink1/mode/nofollow/stablefstat. Gitdirstring chỉ dùng để extract SINGLEsafe metadata-name; opens known projectgitFD/worktrees/name, không follow arbitraryparsedabsolute path. Verify commondir byteexact '../..\n' và metadata gitdir backlink byteexact '<registeredworktree>/.git\n'. Reject NUL/control/extra lines/noncanonical/relative/outside paths, symlink/hardlink/FIFO/oversize metadatafiles. Revalidate BOTHcurrentworktreeidentity và commonprojectroot + grant trước/sau eachread/startup. Three-file relationship maychange concurrent; stableopenedFDchecks +repeatrelationship verification failwhole, không partialclaim. Allowner/pathhostassumptions giữnguyên.

Tests cần actualdisposableGit worktree add into registerednested directory để interoperability; mutate eachlink/file/identity, forgedsamepathreplacement, sibling/outside/crossprojectID, commondir/backlink mismatch and metadata races; main optionalconfig only, exactGitproposal binding giữ. PackparserQA8 source giữ nhưng finalfullruntime phải include layoutchanges.
