# Independent design review — controlled project registration UI

Reviewer `/root/phase5_gate_review`, ngày2026-11-30. Baseline Gitdiff598checkpoint verified30requirements/423source/113artifacts hashes và predecessor match; priorcandidate/retest evidence không thayđổi. Scope adds explicitregistrationmetadata operation, không project filesystemexecution/Git/native/provider/merge grant.

## Authority và consent gates

Fixed `studio:register-project` riêng, preload chỉ typedmethod khônggenericinvoke. Renderer boundedprimitive name/requestcorrelation only; rejectpath/root/projectId/operation/limits/unknownkeys trướcdialogs. CurrentprojectId+approvedroots từtrustedmain; nativepicker ownerwindowbound, singlefolder/noalias handling mainenforced. Picker defaultPath khôngsecurityboundary: actualchosenfolder ngoàiroots/symlink/private/permissioninvalid phải rejectbeforeconfirm/write. Noapprovedroot phải unavailable, không renderergrant/configpersist fallback.

Nativeconfirmation rõexactcanonicalfolder+name+scope immutablemetadata, no execution/merge implication. Snapshotvalidatedname/path/root/projectdevinode proof trướcconfirmation; revalidateexactproof afterawaitaccepted, không registerreplacementfolder cùngpath. Displaypath chỉ nativehostUI, không IPCrenderer response/log. Existingregistration immutable: nooverwrite/rebind dùinvalid/revoked; no newprompt nếuoperation khôngthể thực hiện. Missing/invalidproject status distinct from permission authority.

## Async/lifecycle/fencing

Validate exactsender webContents/mainframe/documentURL beforedecode/anydialog. Holdsingleflighttoken perwindow; rejectduplicateBUSY, khôngqueuedautoprompt. Capture documentgeneration invalidated bynavigation/reload/processchange/destroy, không chỉ compareURL/mainFrameobject: sameURLreload trong lúcpicker/confirmopen phải cancelauthority. Rechecktoken/generation/sender/currentroot/currentregistration aftereveryawait, immediatelybefore synchronouspersistentwrite; noawait giữafinalvalidate vàregister.

Picker cancel/confirm deny/dialogthrow/closedwindow/navigation/reload/timeout mustnomutation andfixedsaferesponse. Cancellation không autochoosepath/confirm. Asyncfinally releaseonlyowntoken; staleoperation khôngclearnewoperationflight. Actualnativeconfirmation acceptance là ownerchoice cho registration scope, không credential/approval authority forotheractions.

Registercurrentmainproject throughexistingStudioProjectHost pathchecks/transaction; root/projectidentity binding andbatchatomicity retained. A writecommitted cannot be reported ascancelledif laterreadfails: return safecommitted/unavailablestate orfixederror documented, no fabricatedrollback. Idempotent request/retry policy phải rõ để không duplicateprompt/write afterlostresponse; immutableexistingrecord failclosed sufficient scopedinitialUI.

## DTO và UI

Normalize minimalStudioProjectView projectscope/name/worktrees only; nopaths/devinode/hosterrors. Exactrequest/responsebounded/copyfreeze; registerresponse khôngturn genericread into mutation. Rendererloading/busy/error/cancel/registeredstates actual; userinputname notHTML. Clearstaleworkflow/task/diff andrefreshcurrentproject aftersuccessfulregistration, generationfencesignoredresponses. Native/merge badgesstilloff. Noautoregistration onpageload/focus/retry.

## Independent negative QA dự kiến

Malformedextras/oversize/namecontrol/coerciblegetters pre-dialog; foreignsender/subframe/destroyed wrongURL; sameURLreload whilepicker/confirm pending; singleflightduplicate/latefinally; dialogcancel/deny/throw/empty/multiselection/outsidefolder; symlink/permission/rootrevoke/inodereplacement betweenselection-confirm-write; existingregistration/nooverwrite/currentprojectscoping; SQLfaultrollback/readfailureaftercommittruthfulness; responsepathleak/forgedstatus; actualElectronmain/preload/UI andnativepicker/confirm selectedsyntheticdirectory. Injecteddialogfixtures chỉ logicintegration, không actualOSdialogclick claim. Priorread-only/native/merge gates remainseparate.

Không categoricaldesignblocker trướcimplementation nếuenforcegates trên. Không wholePhase6/release/OSsandboxqualification hoặc userproductionrepo testapproval.
