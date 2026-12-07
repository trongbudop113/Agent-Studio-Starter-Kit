# Independent design review — narrow Git helper startup retry

Reviewer `/root/phase5_gate_review`, ngày2026-12-01. Baselineoperatorqualified661warm/77 checkpoint verified30requirements/482source/167artifacts hashes và predecessor match. Initialrootfull660/1 vàindependentfreshhelper500.535ms ETIMEDOUT/SIGTERM/0bytes vẫnvalidhistoricalevidence, OSrootcauseunproven. Không sửa/thay evidence cũ.

## Policy đề nghị

ONE extra physicalspawn chỉ khi firstphysicalhelperattempt của trustedreader INSTANCE lifetime trảexact ETIMEDOUT+signalSIGTERM+statusnull+presentBufferstdout/stderr đều0bytes. Eligibility consumed BEFOREfirstattempt, dùattemptsuccess/denial/missing/nonretryable; khôngreset mỗiIPC/#perform, khôngretrylatehelpercall hoặcsecondtimeout. Newtrustedreaderconfiguration cóeligibility riêng; khôngglobalself-attestation/cachedOSproof. Nếuimplementation chọnper-operationinitialcall thì ghi đúngboundedinitial-callretry, không gọisessioncoldfix.

Read-onlyexactrequest/sameprimitiveargs/samehelperidentity, khôngrotatebase/path/project/worktree/config saufailure. Khôngretryexit2/securitydenial, exit3notfound, ENOBUFS/maxBuffer, undefined/malformedbuffers, anypartialstdout/stderr, unknownsignal/error/status hoặcnoninitialphysicalcall. Neveracceptpartialread/clearerror rồisuccess giả. Recordedtrace/diagnostic chỉreason/counters/timing/status/bytes, noargs/path/blobcontents/authdata.

## Security và budget gates

Aftereligiblefailure vàtrướcsecondspawn: reauthorizecurrentproject/root/selectedworktree exactpinneddev/inode/permissions vàhelperapprovedroot-disjoint FD/hash/dev/inode/size/mtime/ctime. Ifroot/helper/proposal binding changed, failwhole; khôngreprepare authority thànhnewapprovedintent. Close everyextraFDfinally, no leakedpreflightdescriptor.

Bothattempts charged totalcalls84/aggregatebytes16MiB, percall500ms+remainingglobal2sunchanged. One timerorigin trướcoperation vàbao gồm rehash/reauthorize/retry, no freshbudget/restartdeadline. Remainingglobal<1 khôngspawn; secondattempttimeout<=min(500,remaining) precisebounded. Initialfailurepartialbuffers disqualifyretry andfailwhole; missingoutput khôngtreatasempty. Noout-of-bandwarmup/process/persistenthelper/newOSflag, no hiddenretryloop. Untrustedrepositorydata cannot forcearbitraryrequest/helper/path or authorityupgrade.

Before/aftercurrentproposal/project fences giữnguyên, no artifacts/workingtree/owner/mergeverificationupgrade. Readretry cóthểimproveavailability, khôngproveunderlyingOScause hoặceliminateallcold/timingfailures. Productionnative/merge/operatorsupervisorenablement unchanged.

## Negative và actual qualification

Deterministictestprocess-onlyspawnSync injections: exacteligiblefirsttimeout→oneidenticalretry/success; retrytimeout/fail; firstsuccess/exit2/exit3/partial/nonBuffer/ENOBUFS/unknownsignal consumeeligibility; latercalltimeoutnoretry; secondreadsameinstancenoreset; metadatahelper/project/root/worktreedriftbeforeattempt2; call84/global2s/no remainingbudget; emittedpartialdata neverexposed. Snapshotargs/env/caps equal andallcallscharged. Harness wrappers notproduction hooks/config.

ActualfreshCcompile +severalseparateprivatehelpercopies/readerinstances FIRSTattemptobservations vàsuccess/fail afterpolicy, no artificialwarmingbeforemeasurement. Preserve safeperattempttimings/noargv/outputcontents. Independentdefaultconcurrency4 scriptscheck fullsuite (60scommandcap) vàactualallUIregressions; failurekeeporiginal, no relaxcaps/harnesspassmasquerade. Comparewarmvsfirstsample scientifically: finitepasses ≠ universalstartupreliability, instrumentationmayaffectscheduling.

No categoricaldesignblocker foroneexactreadonlyretry underunchangedcaps/currentauthority; awaitimplementation/negative/runtimeevidence. WholePhase6closing stillreviewscoldavailabilityrisk, noauto-native/merge/releaseapproval.
