import {allowedGitTextPath,assertSafeGitText} from './git-text-policy.js';
/** Plaintext source diff only; no filesystem, subprocess, rendering or instruction execution. */
import {decodeGitObject} from './git.js';
import {normalizeGitReview,safeGitPath} from './git-contract.js';
import type {StudioGitReview,GitReviewBinding} from './git-contract.js';
import {blockedGitDiff,normalizeGitDiff} from './git-diff-contract.js';
import type {StudioGitDiff,GitDiffLine,GitLineEnding} from './git-diff-contract.js';
const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
interface Line {text:string;ending:GitLineEnding}
function split(bytes:Buffer):Line[]{if(bytes.length>32768)throw Error('limits');const text=decoder.decode(bytes);assertSafeGitText(text);const lines:Line[]=[];let at=0;while(at<text.length){const end=text.indexOf('\n',at);if(end<0){lines.push({text:text.slice(at),ending:'none'});break;}const cr=end>at&&text[end-1]==='\r';lines.push({text:text.slice(at,cr?end-1:end),ending:cr?'crlf':'lf'});at=end+1;}if(lines.length>400)throw Error('limits');return lines;}
export function compareGitText(binding:GitReviewBinding,path:string,source:StudioGitReview,load:(oid:string)=>Uint8Array):StudioGitDiff{
 if(!safeGitPath(path))return blockedGitDiff(binding,path,'unsupported-file');
 try{const review=normalizeGitReview(source,binding);if(review.status!=='snapshot')return blockedGitDiff(binding,path,'unavailable');const change=review.changes.find(c=>c.path===path);if(!change)return blockedGitDiff(binding,path,'not-changed');
  if(!allowedGitTextPath(path))return blockedGitDiff(binding,path,'unsupported-file');
  if([change.before,change.after].some(side=>side!==null&&!['100644','100755'].includes(side.mode)))return blockedGitDiff(binding,path,'unsupported-file');
  const cache=new Map<string,Buffer>(),read=(oid:string)=>{let bytes=cache.get(oid);if(!bytes){bytes=decodeGitObject(load(oid),oid,'blob');cache.set(oid,bytes);}return bytes;};
  // Whole both sides are inspected before constructing any output. No partial or truncated patch.
  const before=change.before?split(read(change.before.oid)):[],after=change.after?split(read(change.after.oid)):[];const n=before.length,m=after.length,width=m+1;if((n+1)*(m+1)>160000)return blockedGitDiff(binding,path,'limits');
  const equal=(i:number,j:number)=>before[i]!.text===after[j]!.text&&before[i]!.ending===after[j]!.ending,table=new Uint16Array((n+1)*width);
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)table[i*width+j]=equal(i,j)?table[(i+1)*width+j+1]!+1:Math.max(table[(i+1)*width+j]!,table[i*width+j+1]!);
  const lines:GitDiffLine[]=[];let i=0,j=0;while(i<n||j<m){if(i<n&&j<m&&equal(i,j)){const a=before[i++]!,b=after[j++]!;lines.push({kind:'context',text:a.text,oldLine:i,newLine:j,oldEnding:a.ending,newEnding:b.ending});}else if(j>=m||i<n&&table[(i+1)*width+j]!>=table[i*width+j+1]!){const a=before[i++]!;lines.push({kind:'removed',text:a.text,oldLine:i,newLine:null,oldEnding:a.ending,newEnding:null});}else{const b=after[j++]!;lines.push({kind:'added',text:b.text,oldLine:null,newLine:j,oldEnding:null,newEnding:b.ending});}}
  return normalizeGitDiff({...binding,path,status:'text',reason:null,baseCommit:review.baseCommit,beforeOid:change.before?.oid??null,afterOid:change.after?.oid??null,beforeMode:change.before?.mode??null,afterMode:change.after?.mode??null,beforeLines:n,afterLines:m,lines,objectsVerified:true,artifactVerified:false,workingTreeVerified:false,mergeEnabled:false},binding,path);
 }catch(error){const message=error instanceof Error?error.message:'';return blockedGitDiff(binding,path,message==='sensitive-content'?'sensitive-content':message==='limits'||message==='GIT_DIFF_LIMIT'?'limits':message==='unsupported-file'?'unsupported-file':'invalid-data');}
}
