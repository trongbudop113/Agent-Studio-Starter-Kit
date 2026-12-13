import type {DesignInventory} from '@agent-studio/studio/design-consistency';
export interface DesignScanOptions {root:string;projectId:string;generation:number;apps:{id:string;directory:string}[];externals?:string[]}
export function scanDesignInventory(options:DesignScanOptions):DesignInventory;
export function stableDesignScan(options:DesignScanOptions):DesignInventory;
