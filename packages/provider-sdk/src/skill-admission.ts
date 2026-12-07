/** Host-only normalization. Keep Node builtins out of browser-safe SDK contracts. */
import {types} from 'node:util';
import {validId} from './index.js';
import type {SkillAdmission} from './index.js';
export function normalizeSkillAdmission(v:unknown):SkillAdmission{
 if(types.isProxy(v)||!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v))||Reflect.ownKeys(v).length!==2)throw Error('INVALID_SKILL_ADMISSION');
 for(const k of Reflect.ownKeys(v)){if(k!=='runId'&&k!=='pinHash')throw Error('INVALID_SKILL_ADMISSION');const d=Object.getOwnPropertyDescriptor(v,k)!;if(!('value'in d)||!d.enumerable)throw Error('INVALID_SKILL_ADMISSION');}
 const x=v as Record<string,unknown>;if(!validId(x['runId'])||typeof x['pinHash']!=='string'||!/^[a-f0-9]{64}$/.test(x['pinHash']))throw Error('INVALID_SKILL_ADMISSION');return Object.freeze({runId:x['runId'],pinHash:x['pinHash']});
}
