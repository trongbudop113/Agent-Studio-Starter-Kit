import {app,nativeImage} from 'electron';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const folder=resolve(process.argv[2]);mkdirSync(join(folder,'private-profile'),{recursive:true});app.setPath('userData',join(folder,'private-profile'));
try{
 await app.whenReady();const summary=JSON.parse(readFileSync(join(folder,'summary.json'),'utf8'));
 assert.equal(summary.status,'PASS');const cells=[];
 for(const record of summary.records)for(const cell of record.summary.cells){
  if(cell.status!=='PASS')continue;
  const base=join(folder,record.target.id),full=nativeImage.createFromBuffer(readFileSync(join(base,cell.png)));
  assert.equal(full.isEmpty(),false,'FULL_PNG_DECODE');const size=full.getSize(),pixels=full.toBitmap();assert.equal(pixels.length,size.width*size.height*4);
  let covered=0;for(const tile of cell.capture.tiles){
   assert.equal(tile.offset,covered);const raw=nativeImage.createFromBuffer(readFileSync(join(base,tile.png)));assert.equal(raw.isEmpty(),false,'TILE_PNG_DECODE');
   const dimensions=raw.getSize();assert.equal(dimensions.width,size.width);assert.equal(dimensions.height,tile.height);assert.ok(dimensions.height<=record.target.height);
   const bytes=raw.toBitmap(),actual=pixels.subarray(tile.offset*size.width*4,(tile.offset+tile.height)*size.width*4);
   assert.equal(bytes.length,actual.length);assert.equal(Buffer.compare(bytes,actual),0,'COMPOSED_PIXELS_DIFFER:'+record.target.id+'/'+cell.png+'/'+tile.png);covered+=tile.height;
  }
  assert.equal(covered,size.height);cells.push({targetId:record.target.id,consumer:cell.consumer,state:cell.state,width:size.width,height:size.height,tiles:cell.capture.tiles.length,pixelsMatch:true});
 }
 assert.equal(cells.length,40);const report={status:'PASS',reviewer:'/root/phase92d_qa',cells:40,rawTiles:cells.reduce((n,c)=>n+c.tiles,0),decodedPngs:true,composedPixelsMatch:true,records:cells,scope:'Retained real viewport tile PNG pixels decode and exactly reconstruct composed component PNGs. Not proof against a malicious producer or arbitrary UI/WCAG certification.'};
 writeFileSync(join(folder,'pixel-audit.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,cells:40,rawTiles:report.rawTiles,pixelsMatch:true}));app.exit(0);
}catch(error){console.error(error.stack);writeFileSync(join(folder,'pixel-audit.json'),JSON.stringify({status:'FAIL',reason:String(error)},null,2)+'\n');app.exit(1);}
