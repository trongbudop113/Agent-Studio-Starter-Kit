/** Bounded SHA1 pack-v2/index-v2 decoder; pure memory, never resolves external/thin bases. */
import {createHash} from 'node:crypto';
import {inflateSync,deflateSync} from 'node:zlib';
const MAX_PACK=8*1024*1024,MAX_INDEX=1024*1024,MAX_OBJECT=262144,MAX_COUNT=512,MAX_WORK=16*1024*1024;
const oid=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{40}$/.test(value);
const sha=(bytes:Uint8Array)=>createHash('sha1').update(bytes).digest('hex');
const table=Array.from({length:256},(_,i)=>{let n=i;for(let b=0;b<8;b++)n=n&1?(0xedb88320^(n>>>1)):(n>>>1);return n>>>0;});
export function gitPackCrc32(bytes:Uint8Array):number{let value=0xffffffff;for(const byte of bytes)value=(table[(value^byte)&255]!^(value>>>8))>>>0;return (value^0xffffffff)>>>0;}
interface Entry {id:string;offset:number;type:number;data:Buffer;baseOffset:number|null;baseId:string|null}
interface Decoded {type:'commit'|'tree'|'blob'|'tag';body:Buffer}
function fail():never{throw Error('GIT_PACK_INVALID');}
function inflate(bytes:Buffer):Buffer{const r=inflateSync(bytes,{maxOutputLength:MAX_OBJECT,info:true}) as unknown as {buffer:Buffer;engine:{bytesWritten:number}};if(r.engine.bytesWritten!==bytes.length)fail();return r.buffer;}
export class GitPack {
 readonly #entries=new Map<string,Entry>();readonly #offsets=new Map<number,Entry>();readonly #decoded=new Map<string,Decoded>();readonly #visiting=new Set<string>();#work=0;#inflatedBytes=0;
 constructor(hash:string,indexSource:Uint8Array,packSource:Uint8Array){
  if(!oid(hash)||!(indexSource instanceof Uint8Array)||!(packSource instanceof Uint8Array)||indexSource.byteLength>MAX_INDEX||packSource.byteLength>MAX_PACK)fail();const index=Buffer.from(indexSource),pack=Buffer.from(packSource);
  if(index.length<1072||pack.length<32||index.readUInt32BE(0)!==0xff744f63||index.readUInt32BE(4)!==2||pack.subarray(0,4).toString('ascii')!=='PACK'||pack.readUInt32BE(4)!==2||sha(index.subarray(0,-20))!==index.subarray(-20).toString('hex')||sha(pack.subarray(0,-20))!==hash||pack.subarray(-20).toString('hex')!==hash||index.subarray(-40,-20).toString('hex')!==hash)fail();
  const count=index.readUInt32BE(8+255*4);if(count>MAX_COUNT||pack.readUInt32BE(8)!==count||index.length!==8+1024+count*28+40)fail();
  const metadata:{id:string;offset:number;crc:number}[]=[],frequency=new Array<number>(256).fill(0),seen=new Set<number>();let previous='';
  for(let i=0;i<count;i++){const at=8+1024+i*20,id=index.subarray(at,at+20).toString('hex'),crc=index.readUInt32BE(8+1024+count*20+i*4),offset=index.readUInt32BE(8+1024+count*24+i*4);if(id<=previous||offset>=0x80000000||offset<12||offset>=pack.length-20||seen.has(offset))fail();previous=id;seen.add(offset);frequency[parseInt(id.slice(0,2),16)]!++;metadata.push({id,crc,offset});}
  let cumulative=0;for(let i=0;i<256;i++){cumulative+=frequency[i]!;if(index.readUInt32BE(8+i*4)!==cumulative)fail();}
  metadata.sort((a,b)=>a.offset-b.offset);if(count===0?pack.length!==32:metadata[0]!.offset!==12)fail();let inflatedTotal=0;
  for(let i=0;i<count;i++){
   const m=metadata[i]!,end=metadata[i+1]?.offset??pack.length-20,raw=pack.subarray(m.offset,end);if(raw.length<2||gitPackCrc32(raw)!==m.crc)fail();let at=0,byte=raw[at++]!,size=byte&15,type=(byte>>>4)&7,multiplier=16,headerBytes=1;
   while(byte&128){if(at>=raw.length||++headerBytes>4)fail();byte=raw[at++]!;size+=(byte&127)*multiplier;multiplier*=128;if(size>MAX_OBJECT)fail();}if(size>MAX_OBJECT||![1,2,3,4,6,7].includes(type))fail();let baseOffset:number|null=null,baseId:string|null=null;
   if(type===6){if(at>=raw.length)fail();byte=raw[at++]!;let distance=byte&127,used=1;while(byte&128){if(at>=raw.length||++used>4)fail();byte=raw[at++]!;distance=(distance+1)*128+(byte&127);if(distance>m.offset)fail();}if(distance===0||m.offset-distance<12)fail();baseOffset=m.offset-distance;if(!seen.has(baseOffset)||baseOffset>=m.offset)fail();}
   if(type===7){if(at+20>=raw.length)fail();baseId=raw.subarray(at,at+20).toString('hex');at+=20;}
   if(at>=raw.length)fail();const data=inflate(raw.subarray(at));if(data.length!==size)fail();inflatedTotal+=data.length;if(inflatedTotal>8*1024*1024)fail();const entry={id:m.id,offset:m.offset,type,data,baseOffset,baseId};this.#entries.set(m.id,entry);this.#offsets.set(m.offset,entry);
  }
  this.#inflatedBytes=inflatedTotal;
 }
 get inflatedBytes():number{return this.#inflatedBytes;}
 get decodeWork():number{return this.#work;}
 #charge(n:number):void{this.#work+=n;if(this.#work>MAX_WORK)fail();}
 #delta(base:Buffer,instructions:Buffer):Buffer{
  let at=0;const number=()=>{let value=0,multiplier=1,used=0,byte:number;do{if(at>=instructions.length||++used>4)fail();byte=instructions[at++]!;value+=(byte&127)*multiplier;multiplier*=128;if(value>MAX_OBJECT)fail();}while(byte&128);return value;};
  const sourceSize=number(),resultSize=number();if(sourceSize!==base.length)fail();const result=Buffer.alloc(resultSize);let used=0;
  while(at<instructions.length){this.#charge(1);const opcode=instructions[at++]!;if(opcode===0)fail();if(opcode&128){let offset=0,size=0;for(let i=0;i<4;i++)if(opcode&(2**i)){if(at>=instructions.length)fail();offset+=instructions[at++]!*2**(8*i);}for(let i=0;i<3;i++)if(opcode&(2**(i+4))){if(at>=instructions.length)fail();size+=instructions[at++]!*2**(8*i);}if(size===0)size=65536;if(offset+size>base.length||used+size>result.length)fail();base.copy(result,used,offset,offset+size);used+=size;this.#charge(size);}else{if(at+opcode>instructions.length||used+opcode>result.length)fail();instructions.copy(result,used,at,at+opcode);at+=opcode;used+=opcode;this.#charge(opcode);}}
  if(used!==result.length)fail();return result;
 }
 #decode(entry:Entry,depth:number):Decoded{
  if(depth>16||this.#visiting.has(entry.id))fail();const cached=this.#decoded.get(entry.id);if(cached)return cached;this.#visiting.add(entry.id);this.#charge(entry.data.length);
  let result:Decoded;
  if(entry.type<=4)result={type:({1:'commit',2:'tree',3:'blob',4:'tag'} as const)[entry.type as 1|2|3|4],body:entry.data};
  else{const source=entry.baseOffset===null?this.#entries.get(entry.baseId!):this.#offsets.get(entry.baseOffset);if(!source)fail();const base=this.#decode(source,depth+1);result={type:base.type,body:this.#delta(base.body,entry.data)};}
  const content=Buffer.concat([Buffer.from(result.type+' '+result.body.length+'\0'),result.body]);if(sha(content)!==entry.id)fail();this.#visiting.delete(entry.id);this.#decoded.set(entry.id,result);return result;
 }
 read(id:string):Uint8Array|undefined{if(!oid(id))fail();const entry=this.#entries.get(id);if(!entry)return undefined;const result=this.#decode(entry,0);return deflateSync(Buffer.concat([Buffer.from(result.type+' '+result.body.length+'\0'),result.body]));}
}
