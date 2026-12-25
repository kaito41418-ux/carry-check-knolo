import {execFileSync, spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import {mkdirSync, mkdtempSync, rmSync, readFileSync, writeFileSync, copyFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import assert from 'node:assert/strict';
// Local Knolo adapter derived from the author's Sky Match demo (Apache-2.0).
import {audit, complete} from './order.mjs';
import {relative, isAbsolute, sep} from 'node:path';

const build = process.argv.includes('--build');
const inputIndex = process.argv.indexOf('--explain');
const input = inputIndex===-1 ? null : jsonInput(process.argv[inputIndex+1]);
function jsonInput(file) {
  if (!file) throw new Error('Supply a JSON file after --explain');
  const data=JSON.parse(readFileSync(file,'utf8'));
  if (!data || typeof data!=='object') throw new Error('Expected a schedule object');
  return data;
}
const base = resolve('pack'), temp = mkdtempSync(resolve('.lab-'));
const publish = join(temp, 'publisher'), receive = join(temp, 'receiver');
const cli = resolve('node_modules/@knolo/cli/bin/knolo.mjs');
const box = resolve('node_modules/@knolo/box/bin/knolo-box.mjs');
const mcp = resolve('node_modules/@knolo/mcp/bin/knolo-mcp.mjs');
const queries = {
  period: ['position balance condition slot','PERIOD01'],
  neighbor: ['directed adjacent carryover predecessor','NEIGHBOR02'],
  plan: ['mirror schedule construction weave','PLAN03'],
  repair: ['locked rows completion deficits','REPAIR04']
};
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const save = (f, data) => writeFileSync(f,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const env = dir => ({HOME:dir,USERPROFILE:dir,APPDATA:dir,LOCALAPPDATA:dir,TEMP:dir,TMP:dir,
  PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,LANG:'C.UTF-8',NO_COLOR:'1'});
function run(dir, file, ...args) {
  return execFileSync(process.execPath,[file,...args],{cwd:dir,env:env(dir),encoding:'utf8',timeout:30000}).trim();
}
function makeImage() {
  const src=join(publish,'skills'), managed=join(publish,'managed');
  mkdirSync(managed);
  for (const key of Object.keys(queries)) {
    mkdirSync(join(src,key),{recursive:true});
    copyFileSync(resolve('cards',key,'SKILL.md'),join(src,key,'SKILL.md'));
  }
  const cfg=join(publish,'box.config.json');
  run(publish,box,'init','--config',cfg,'--skills',src,'--managed-skills',managed,'--agent','publisher');
  run(publish,box,'build','--config',cfg);
  const dir=join(publish,'.knolo','box');
  const {sha256,stateRoot}=json(join(dir,'pins.json')).scopes.skills;
  const out=join(publish,'export');
  mkdirSync(out);
  run(publish,box,'export','--config',cfg,'--out',out,'--license','Apache-2.0');
  assert.equal(sha(join(out,'skills.v5')),sha(join(dir,'skills.v5')));
  copyFileSync(join(out,'skills.v5'),join(base,'carry.v5'));
  copyFileSync(join(dir,'policy.json'),join(base,'policy.json'));
  const sources = Object.fromEntries(Object.keys(queries).map(k => [k,sha(resolve('cards',k,'SKILL.md'))]));
  save(join(base,'pin.json'),{sha256,stateRoot,sources});
}
async function search(cfg, visit) {
  const child=spawn(process.execPath,[mcp,'--config',cfg],{cwd:receive,env:env(receive),stdio:['pipe','pipe','inherit']});
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
  let id=0;
  const send = data => child.stdin.write(JSON.stringify({jsonrpc:'2.0',...data})+'\n');
  async function request(method,params) {
    send({id:++id,method,params});
    const timer=setTimeout(()=>child.kill(),15000);
    try {
      for (;;) {
        const {value,done}=await lines.next();
        assert.ok(!done,'MCP stopped before replying');
        const msg=JSON.parse(value);
        if(msg.id!==id) continue;
        assert.ifError(msg.error && Error(msg.error.message));
        assert.ok(!msg.result.isError,msg.result.content?.[0]?.text);
        return msg.result;
      }
    } finally { clearTimeout(timer); }
  }
  try {
    await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'carry-check',version:'1.0.0'}});
    send({method:'notifications/initialized'});
    for (const [key,[query,marker]] of Object.entries(queries)) {
      const result=await request('tools/call',{name:'knolo_search',arguments:{query,imageIds:['skills'],limit:1}});
      const data=result.structuredContent??JSON.parse(result.content[0].text);
      assert.ok(JSON.stringify(data).includes(marker),JSON.stringify(data).slice(0,650));
      assert.equal(data.hits.length,1);
      const {receiptId}=data.hits[0];
      assert.match(receiptId,/^qr_[0-9a-f]+$/);
      assert.equal(receiptId,data.receipts[0].receiptId);
      visit(key,receiptId);
    }
  } finally { child.stdin.end(); child.kill(); }
}
async function main() {
  mkdirSync(receive); mkdirSync(publish);
  if(build) { mkdirSync(base); makeImage(); }
  const image=join(base,'carry.v5'), policy=join(base,'policy.json'), pin=json(join(base,'pin.json'));
  for(const k of Object.keys(queries)) assert.equal(sha(resolve('cards',k,'SKILL.md')),pin.sources[k],'Card drift: '+k);
  assert.equal(sha(image),pin.sha256.replace(/^sha256:/,''));
  const cfg=join(receive,'knolo-mcp.json'), auditDir=join(receive,'audit');
  mkdirSync(auditDir);
  const command=(...args)=>run(receive,cli,...args);
  const info=JSON.parse(command('verify',image));
  assert.equal(info.verified,true);
  assert.equal(info.stateRoot,pin.stateRoot);
  if(!input) console.log('Verified image',pin);
  const citations={};
  command('mount','add','sha256:'+sha(image),'--path',image,'--policy',policy,'--config',cfg,'--id','skills','--agent','receiver','--audit-dir',auditDir);
  await search(cfg,(key,id)=>{
    const fresh=join(receive,key+'.json'), saved=join(base,key+'.receipt.json');
    command('receipt','export',id,'--config',cfg,'--redact','--out',fresh);
    if(build) copyFileSync(fresh,saved);
    for(const f of [saved,fresh]) {
      const bundle=json(f);
      assert.equal(bundle.pack.stateRoot,pin.stateRoot);
      assert.equal(bundle.receipt.query,queries[key][0]);
      assert.equal(bundle.receipt.hitCount,1);
      const verify=JSON.parse(command('receipt','verify',f,'--pack',image));
      const cite=JSON.parse(command('receipt','cite',f,'--pack',image));
      assert.equal(verify.ok,true);
      assert.equal(verify.redactedCaller,true);
      assert.equal(verify.integrity,'record-and-replay');
      assert.equal(verify.decision,'allow');
      assert.equal(cite.version,'knolo-verified-answer-v1');
      assert.equal(cite.bundleSha256,'sha256-'+sha(f));
      const output=join(base,key+'.output.json');
      if(build && f===saved) save(output,{verify,cite});
      if(f===saved) assert.deepEqual(json(output),{verify,cite});
      if(f===saved) citations[key]={card:'cards/'+key+'/SKILL.md',bundle:'pack/'+key+'.receipt.json',hash:cite.bundleSha256};
      else assert.equal(bundle.receipt.queryResult.resultRoot,json(saved).receipt.queryResult.resultRoot);
      if(!input) console.log(key,f===saved?'saved':'fresh',verify.integrity,cite.bundleSha256);
    }
  });
  if(input) {
    const counts = audit(input), repair = complete(input);
    const keys = !counts.sessions ? ['plan'] : ['period','neighbor'];
    if (repair.status === 'minimum' || repair.status === 'unresolved') keys.push('repair');
    console.log(JSON.stringify({counts,repair,rules:keys.map(key=>citations[key]),
      scope:'Receipts verify the rules retrieved. The host counts transitions and computes the completion.'},null,2));
  }
}
try { await main(); } finally {
  const rel = relative(resolve('.'),temp);
  if (isAbsolute(rel) || !rel.startsWith('.lab-') || rel.includes(sep)) throw new Error('Unexpected scratch directory');
  rmSync(temp,{recursive:true,force:true});
}
