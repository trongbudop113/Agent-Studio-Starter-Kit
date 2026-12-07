// Phase 0 store: trusted broker owns this directory; never expose it to workers.
import {constants as C,openSync,closeSync,writeFileSync,readFileSync,fsyncSync,
  mkdirSync,lstatSync,fstatSync,linkSync,unlinkSync,realpathSync,readdirSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {DatabaseSync} from 'node:sqlite';
import {hash,validateManifest} from './harness.mjs';

const HASH=/^[a-f0-9]{64}$/;
const pinned=['agentId','taskId','requirementsHash','ruleVersionHashes','workflowVersion','approvedDecisionIds','gitHead'];
export const crashStages=['artifact-fsynced','artifact-published','artifact-directory-fsynced',
  'manifest-fsynced','manifest-published','manifest-directory-fsynced','db-before-commit','db-after-commit'];
function directory(path) {
  path=resolve(path);
  const missing=[];
  for(let cursor=path;;cursor=dirname(cursor)) {
    try {
      const s=lstatSync(cursor);
      if(!s.isDirectory() || s.isSymbolicLink()) throw Error('STORE_DIRECTORY_DENIED');
    } catch(e) {if(e.code!=='ENOENT')throw e;missing.unshift(cursor);}
    if(dirname(cursor)===cursor)break;
  }
  for(const entry of missing)mkdirSync(entry,{mode:0o700});
  const s=lstatSync(path);
  if(!s.isDirectory() || s.isSymbolicLink() || s.uid!==process.getuid() || (s.mode&0o077)) throw Error('STORE_DIRECTORY_DENIED');
  return realpathSync(path);
}
function syncDirectory(path) {
  const fd=openSync(path,C.O_RDONLY|C.O_NOFOLLOW);
  try {fsyncSync(fd);} finally {closeSync(fd);}
}
function regular(path) {
  const fd=openSync(path,C.O_RDONLY|C.O_NOFOLLOW);
  try {
    const s=fstatSync(fd);
    if(!s.isFile() || s.nlink!==1 || s.uid!==process.getuid()) throw Error('STORE_FILE_DENIED');
    return readFileSync(fd);
  } finally {closeSync(fd);}
}
function checkExpected(expected) {
  if(!expected || typeof expected!=='object' || pinned.some(k=>expected[k]===undefined)) throw Error('EXPECTED_CONTEXT_REQUIRED');
  // Reuse schema validation while allowing expected context to omit execution state.
  validateManifest({...expected,schemaVersion:1,executionId:'expected-context',completedSteps:[],pendingActions:[],
    lastEventSequence:0,artifactHashes:{'expected.txt':hash('expected')}});
}

export class DurableCheckpointStore {
  constructor(root,{fault=()=>{}}={}) {
    this.root=directory(root);
    this.blobs=directory(join(this.root,'blobs'));
    this.manifests=directory(join(this.root,'manifests'));
    this.fault=fault;
    const dbPath=join(this.root,'checkpoints.sqlite');
    for(const path of [dbPath,dbPath+'-wal',dbPath+'-shm',dbPath+'-journal']) {
      try {regular(path);} catch(e) {if(e.code!=='ENOENT') throw e;}
    }
    this.db=new DatabaseSync(dbPath);
    this.db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
      PRAGMA fullfsync=ON; PRAGMA checkpoint_fullfsync=ON; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS leases(task TEXT PRIMARY KEY,agent TEXT NOT NULL,epoch INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS snapshots(publication INTEGER PRIMARY KEY AUTOINCREMENT,
        task TEXT NOT NULL,agent TEXT NOT NULL,execution TEXT NOT NULL,sequence INTEGER NOT NULL,
        digest TEXT NOT NULL,epoch INTEGER NOT NULL,UNIQUE(task,execution,sequence));
      CREATE TRIGGER IF NOT EXISTS immutable_snapshots_update BEFORE UPDATE ON snapshots BEGIN SELECT RAISE(ABORT,'IMMUTABLE_SNAPSHOT'); END;
      CREATE TRIGGER IF NOT EXISTS immutable_snapshots_delete BEFORE DELETE ON snapshots BEGIN SELECT RAISE(ABORT,'IMMUTABLE_SNAPSHOT'); END;`);
    syncDirectory(this.root);
    this.db.exec('BEGIN IMMEDIATE');
    try {this.#reconcilePending();this.db.exec('COMMIT');}
    catch(e){this.db.exec('ROLLBACK');this.db.close();throw e;}
  }
  close() {this.db.close();}
  #reconcilePending() {
    // This cleanup and every publication hold the same SQLite writer lock, so
    // another live writer's fsynced pending file can never be collected.
    for(const dir of [this.blobs,this.manifests]) {
      for(const name of readdirSync(dir)) {
        if(!/^\.[0-9a-f-]{36}\.pending$/.test(name))continue;
        const path=join(dir,name),fd=openSync(path,C.O_RDONLY|C.O_NOFOLLOW);
        try {
          const s=fstatSync(fd);
          if(!s.isFile() || s.uid!==process.getuid() || s.nlink>2)throw Error('PENDING_FILE_DENIED');
          if(s.nlink===2) {
            const target=lstatSync(join(dir,hash(readFileSync(fd))));
            if(target.ino!==s.ino || target.dev!==s.dev || target.isSymbolicLink())throw Error('PENDING_LINK_DENIED');
          }
        } finally {closeSync(fd);}
        unlinkSync(path);
      }
      syncDirectory(dir);
    }
  }
  fence(task,agent) {
    if(typeof task!=='string' || !task || typeof agent!=='string' || !agent) throw Error('INVALID_SCOPE');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const old=this.db.prepare('SELECT * FROM leases WHERE task=?').get(task);
      if(old && old.agent!==agent) throw Error('AGENT_SCOPE_MISMATCH');
      const epoch=this.db.prepare('INSERT INTO leases VALUES (?,?,1) ON CONFLICT(task) DO UPDATE SET epoch=epoch+1 RETURNING epoch').get(task,agent).epoch;
      this.db.exec('COMMIT');return epoch;
    } catch(e) {this.db.exec('ROLLBACK');throw e;}
  }
  #immutable(dir,digest,content,kind) {
    if(!HASH.test(digest)) throw Error('INVALID_DIGEST');
    const target=join(dir,digest);
    try {
      if(hash(regular(target))!==digest) throw Error('EXISTING_BLOB_CORRUPT');
      return;
    } catch(e) {if(e.code!=='ENOENT') throw e;}
    const temporary=join(dir,'.'+randomUUID()+'.pending');
    const fd=openSync(temporary,C.O_WRONLY|C.O_CREAT|C.O_EXCL|C.O_NOFOLLOW,0o600);
    try {writeFileSync(fd,content);fsyncSync(fd);} finally {closeSync(fd);}
    this.fault(kind+'-fsynced');
    try {
      try {linkSync(temporary,target);} catch(e) {
        if(e.code!=='EEXIST') throw e;
        if(hash(regular(target))!==digest) throw Error('EXISTING_BLOB_CORRUPT');
      }
      this.fault(kind+'-published');
    } finally {unlinkSync(temporary);}
    syncDirectory(dir);
    this.fault(kind+'-directory-fsynced');
  }
  save(manifest,artifacts,epoch) {
    if(!Number.isSafeInteger(epoch) || epoch<1) throw Error('LEASE_REQUIRED');
    if(!artifacts || typeof artifacts!=='object' || Array.isArray(artifacts)) throw Error('INVALID_ARTIFACTS');
    const artifactHashes={};
    for(const [name,content] of Object.entries(artifacts)) {
      if(!/^[a-z][a-z.-]*$/.test(name) || name.includes('..') || typeof content!=='string') throw Error('INVALID_ARTIFACT');
      artifactHashes[name]=hash(content);
    }
    const m={...manifest,schemaVersion:1,artifactHashes};
    validateManifest(m);checkExpected(m);
    // PoC's authoritative requirement artifact has a fixed explicit name.
    // A metadata hash alone must not bless different context bytes.
    if(artifactHashes['requirements.txt']!==m.requirementsHash) throw Error('REQUIREMENTS_ARTIFACT_MISMATCH');
    if(!Array.isArray(m.testEvidence) || !m.testEvidence.length || !m.modelSettings || typeof m.modelSettings!=='object') throw Error('EVIDENCE_OR_MODEL_SETTINGS_REQUIRED');
    const body=JSON.stringify(m),digest=hash(body);
    this.db.exec('BEGIN IMMEDIATE');
    let committed=false;
    try {
      const lease=this.db.prepare('SELECT * FROM leases WHERE task=?').get(m.taskId);
      if(!lease || lease.epoch!==epoch || lease.agent!==m.agentId) throw Error('STALE_CHECKPOINT_WRITER');
      const previous=this.db.prepare('SELECT * FROM snapshots WHERE task=? AND execution=? ORDER BY sequence DESC LIMIT 1').get(m.taskId,m.executionId);
      if(previous && previous.sequence>m.lastEventSequence) throw Error('SEQUENCE_REGRESSION');
      for(const [name,content] of Object.entries(artifacts)) this.#immutable(this.blobs,artifactHashes[name],content,'artifact');
      this.#immutable(this.manifests,digest,body,'manifest');
      if(previous && previous.sequence===m.lastEventSequence) {
        if(previous.digest!==digest) throw Error('CHECKPOINT_SEQUENCE_CONFLICT');
        this.db.exec('COMMIT');committed=true;return {digest,publication:previous.publication,duplicate:true};
      }
      const row=this.db.prepare('INSERT INTO snapshots(task,agent,execution,sequence,digest,epoch) VALUES (?,?,?,?,?,?) RETURNING publication')
        .get(m.taskId,m.agentId,m.executionId,m.lastEventSequence,digest,epoch);
      this.fault('db-before-commit');
      this.db.exec('COMMIT');committed=true;
      this.fault('db-after-commit');
      return {digest,publication:row.publication,duplicate:false};
    } catch(e) {if(!committed)this.db.exec('ROLLBACK');throw e;}
  }
  history(task,agent) {
    return this.db.prepare('SELECT * FROM snapshots WHERE task=? AND agent=? ORDER BY publication DESC').all(task,agent);
  }
  restore(expected,{allowCorruptionFallback=false}={}) {
    checkExpected(expected);
    const rejected=[];
    for(const row of this.history(expected.taskId,expected.agentId)) {
      let m;
      try {
        if(!HASH.test(row.digest)) throw Error('SNAPSHOT_DIGEST_INVALID');
        const body=regular(join(this.manifests,row.digest));
        if(hash(body)!==row.digest) throw Error('MANIFEST_CHECKSUM');
        m=JSON.parse(body);validateManifest(m);
        if(m.artifactHashes['requirements.txt']!==m.requirementsHash)throw Error('REQUIREMENTS_ARTIFACT_MISMATCH');
        if(m.agentId!==row.agent || m.taskId!==row.task || m.executionId!==row.execution || m.lastEventSequence!==row.sequence) throw Error('ROW_MANIFEST_MISMATCH');
      } catch(e) {
        if(!allowCorruptionFallback) throw Error('CORRUPT_CHECKPOINT');
        rejected.push(row.publication);continue;
      }
      // A valid newer approved context cannot be bypassed by falling back to older decisions.
      for(const key of pinned) if(!isDeepStrictEqual(m[key],expected[key])) throw Error('CONTEXT_MISMATCH:'+key);
      try {
        for(const digest of Object.values(m.artifactHashes)) {
          if(!HASH.test(digest) || hash(regular(join(this.blobs,digest)))!==digest) throw Error('ARTIFACT_HASH');
        }
      } catch(e) {
        if(!allowCorruptionFallback) throw Error('CORRUPT_CHECKPOINT');
        rejected.push(row.publication);continue;
      }
      return {manifest:m,digest:row.digest,publication:row.publication,rejectedPublications:rejected};
    }
    throw Error('NO_VALID_CHECKPOINT');
  }
  backupLatest(destination,expected) {
    const restored=this.restore(expected);
    // Explicitly export one selected checkpoint, never recursively copy the source store/profiles.
    const dest=new DurableCheckpointStore(destination);
    try {
      if(dest.db.prepare('SELECT count(*) AS n FROM snapshots').get().n) throw Error('BACKUP_DESTINATION_NOT_EMPTY');
      const artifacts=Object.fromEntries(Object.entries(restored.manifest.artifactHashes).map(([name,digest])=>[name,regular(join(this.blobs,digest)).toString('utf8')]));
      return dest.save(restored.manifest,artifacts,dest.fence(expected.taskId,expected.agentId));
    } finally {dest.close();}
  }
}
