import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {audit} from './order.mjs';

test('explain replays the pack and returns applicable citations with a valid completion', () => {
  const data=JSON.parse(readFileSync('example.json','utf8'));
  const output=execFileSync(process.execPath,['lab.mjs','--explain','example.json'],{
    encoding:'utf8',timeout:180000,stdio:['ignore','pipe','inherit']
  });
  const {counts,repair,rules}=JSON.parse(output);
  assert.deepEqual(counts,audit(data));
  assert.equal(repair.status,'minimum');
  assert.equal(repair.added.length,12);
  const full=audit({...data,rows:data.rows.concat(repair.added)});
  assert.ok(full.neighborsBalanced && full.positionsBalanced);
  assert.deepEqual(rules.map(r=>r.card),['period','neighbor','repair'].map(k=>'cards/'+k+'/SKILL.md'));
  for (const r of rules) assert.match(r.hash,/^sha256-[a-f0-9]{64}$/);
});
