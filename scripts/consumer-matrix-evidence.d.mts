export const consumerTargets:{id:string;width:number;height:number;locale:string;theme:string}[];
export const consumerSourcePaths:string[];
export const consumerStates:string[];
export function auditConsumerMatrix(result:unknown,readPng:(path:string)=>Uint8Array,expectedSourceHashes:Record<string,string>):{status:'PASS';targets:number;logicalCells:number;passed:number;notApplicable:number;pngs:number;scope:string};
