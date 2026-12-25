import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {audit,plan,complete} from './order.mjs';
const demo = JSON.parse(readFileSync('example.json','utf8'));
const {conditions:four,rows:cycle} = demo;

// An independent checker compares multisets of symbols and substrings.
function good(c, rows) {
  const n=c.length, k=rows.length/n;
  if (!k || !Number.isInteger(k)) return false;
  for (const x of c) {
    for (let j=0; j<n; j++) if (rows.filter(r=>r[j]===x).length!==k) return false;
    for (const y of c) if(x!==y && rows.filter(r=>r.join('').includes(x+y)).length!==k) return false;
  }
  return true;
}
function* combinations(pool, size, at=0) {
  if(size===0) {yield []; return;}
  for(let i=at;i<pool.length;i++) {
    for(const tail of combinations(pool,size-1,i)) yield [pool[i],...tail];
  }
}
test('cyclic rotation balances positions but misses eight directions',()=>{
  const d=audit(demo);
  assert.ok(d.positionsBalanced && !d.neighborsBalanced);
  assert.deepEqual(d.pairs[0],[0,3,0,0]);
  assert.equal(d.missing.length,8);
  assert.equal(d.lowerBoundExtra,8);
});
test('four cyclic rows need twelve more, not eight',()=>{
  const before=JSON.stringify(demo);
  const x=complete(demo);
  assert.equal(x.status,'minimum');
  assert.equal(x.added.length,12);
  assert.ok(good(four,cycle.concat(x.added)));
  assert.equal(JSON.stringify(demo),before);
  // At 12 total sessions AB, BC, CD and DA already occur three times.
  // Independently enumerate every multiset of eight rows that avoids them.
  const allowed=[];
  for(let i=0;i<256;i++) {
    const row=i.toString(4).padStart(4,'0').split('').map(d=>four[+d]);
    if(new Set(row).size===4 && !/AB|BC|CD|DA/.test(row.join(''))) allowed.push(row);
  }
  assert.equal(allowed.length,8);
  let tried=0;
  for(const extra of combinations(allowed,8)) {assert.ok(!good(four,cycle.concat(extra))); tried++;}
  assert.equal(tried,6435);
});
test('no transitions between sessions and no wrap',()=>{
  const d=audit({conditions:four,rows:[four,[...four].reverse()]});
  assert.equal(d.pairs.flat().reduce((a,b)=>a+b),6);
  assert.equal(d.pairs[3][0],0);
  assert.equal(d.pairs[3][3],0);
  assert.equal(d.pairs[0][1],1);
  assert.equal(d.pairs[1][0],1);
  assert.equal(d.target,0.5);
});
test('independent enumeration for all 83 multisets of 1–3 three-condition rows',()=>{
  const c=[...'ABC'], pool=['ABC','ACB','BAC','BCA','CAB','CBA'].map(x=>[...x]);
  let checked=0;
  for(let m=1;m<=3;m++) for(const rows of combinations(pool,m)) {
    const x=complete({conditions:c,rows});
    assert.equal(x.status,'minimum');
    assert.ok(good(c,rows.concat(x.added)));
    for(let k=3;k<m+x.added.length;k+=3) {
      for(const extra of combinations(pool,k-m)) assert.ok(!good(c,rows.concat(extra)));
    }
    checked++;
  }
  assert.equal(checked,83);
});
test('all supported fresh designs satisfy both margins',()=>{
  for(let n=2;n<=12;n++) {
    const c=[...'ABCDEFGHIJKL'].slice(0,n), rows=plan(c);
    assert.equal(rows.length,n%2?2*n:n);
    assert.ok(good(c,rows));
    const x=complete({conditions:c,rows});
    assert.equal(x.status,'balanced');
    assert.deepEqual(x.added,[]);
  }
});
test('incomplete blocks can be finished with the one missing row',()=>{
  for(let n=2;n<=5;n++) {
    const c=four.concat('E').slice(0,n), block=plan(c);
    for(let j=0;j<block.length;j++) {
      const input={conditions:c,rows:block.filter((_,i)=>i!==j)};
      assert.deepEqual(complete(input).added,[block[j]]);
    }
  }
});
test('empty, audit only, and capped searches stay distinct',()=>{
  assert.equal(complete({conditions:four,rows:[]}).status,'plan');
  assert.equal(complete(demo,0).status,'unresolved');
  assert.equal(complete(demo,1).added,undefined);
  assert.equal(complete({conditions:four,rows:Array(61).fill(four)}).status,'audit-only');
  assert.throws(()=>complete(demo,-1));
  assert.ok(!audit({conditions:four,rows:[]}).positionsBalanced);
});
test('malformed data fails before the search',()=>{
  for(const row of ['AAA','ABC','AAAD','ABCX','ABCDE']) assert.throws(()=>audit({conditions:four,rows:[[...row]]}));
  for(const conditions of [[],['A'],['A','A'],['A',''],['A','<b>'],['A',0], Array(13).fill('A')])
    assert.throws(()=>plan(conditions));
  assert.throws(()=>audit({conditions:four,rows:Array(1201).fill(four)}));
});
test('arbitrary codes, duplicate sessions, and row reordering',()=>{
  const c=['blue-2','red_A','0','toString'];
  const rows=cycle.map(r=>r.map(v=>c[four.indexOf(v)]));
  assert.deepEqual(audit({conditions:c,rows}).pairs,audit(demo).pairs);
  assert.deepEqual(complete({conditions:c,rows}),complete({conditions:c,rows:rows.slice().reverse()}));
  const d=audit({conditions:c,rows:[c,c]});
  assert.equal(d.pairs[0][1],2);
});
