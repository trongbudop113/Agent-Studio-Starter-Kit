import childProcess from 'node:child_process';
import type {SpawnSyncOptionsWithBufferEncoding,SpawnSyncReturns} from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {performance} from 'node:perf_hooks';
export type HelperResult=SpawnSyncReturns<Buffer>;
export interface HelperCall {readonly args:readonly string[];readonly options:SpawnSyncOptionsWithBufferEncoding}
export const helperTimeout=():HelperResult=>({pid:4242,output:[null,Buffer.alloc(0),Buffer.alloc(0)],stdout:Buffer.alloc(0),stderr:Buffer.alloc(0),status:null,signal:'SIGTERM',error:Object.assign(Error('SYNTHETIC_TIMEOUT'),{code:'ETIMEDOUT'})});
export const helperSuccess=(bytes:Buffer):HelperResult=>({pid:4242,output:[null,bytes,Buffer.alloc(0)],stdout:bytes,stderr:Buffer.alloc(0),status:0,signal:null});
/** Test-process-only transport interception, never a reader constructor capability. */
export function withHelperResults<T>(binary:string,handler:(call:HelperCall,index:number)=>HelperResult,body:()=>T,clock?:()=>number):T{
 const original=childProcess.spawnSync,descriptor=Object.getOwnPropertyDescriptor(performance,'now');let calls=0;
 childProcess.spawnSync=((command:string,args:readonly string[],options:SpawnSyncOptionsWithBufferEncoding)=>command===binary?handler({args,options},++calls):original(command,args,options)) as typeof childProcess.spawnSync;syncBuiltinESMExports();
 if(clock)Object.defineProperty(performance,'now',{value:clock,configurable:true});
 try{return body();}finally{childProcess.spawnSync=original;syncBuiltinESMExports();if(clock){if(descriptor)Object.defineProperty(performance,'now',descriptor);else Reflect.deleteProperty(performance,'now');}}
}
