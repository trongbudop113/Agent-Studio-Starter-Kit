import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,chmodSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {SQLiteExecutionJournal} from '@agent-studio/database';

test('QA-MI01 unsupported future schema is rejected before WAL/configuration or any database mutation',()=>{
 const directory=mkdtempSync('/private/tmp/agent-studio-qa-schema-');chmodSync(directory,0o700);const path=join(directory,'execution.sqlite');
 const seed=new DatabaseSync(path);seed.exec("PRAGMA journal_mode=DELETE; CREATE TABLE synthetic_marker(value TEXT NOT NULL); INSERT INTO synthetic_marker VALUES ('synthetic-only'); PRAGMA user_version=23;");seed.close();chmodSync(path,0o600);
 const digest=()=>createHash('sha256').update(readFileSync(path)).digest('hex'),before=digest();
 assert.throws(()=>new SQLiteExecutionJournal(directory),/UNSUPPORTED_JOURNAL_SCHEMA/);
 const read=new DatabaseSync(path,{readOnly:true});try{
  assert.equal(read.prepare('PRAGMA user_version').get()?.['user_version'],23);
  assert.equal(read.prepare('SELECT value FROM synthetic_marker').get()?.['value'],'synthetic-only');
  assert.equal(read.prepare('PRAGMA journal_mode').get()?.['journal_mode'],'delete');
 }finally{read.close();}
 assert.equal(digest(),before,'unsupported schema refusal must preserve exact database bytes');
});
