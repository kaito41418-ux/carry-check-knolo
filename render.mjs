import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>readFileSync(p,'utf8').replaceAll('\r','');
const evidence=['period','neighbor','plan','repair'].map(key=>({
  key,card:read('cards/'+key+'/SKILL.md'),...JSON.parse(read('pack/'+key+'.output.json'))
}));
const data='const fixture='+JSON.stringify(JSON.parse(read('example.json')))+';\nconst evidence='+JSON.stringify(evidence)+';';
const src=[data,read('order.mjs').replaceAll('export function ','function '),read('web.mjs')].join('\n');
assert.doesNotMatch(src,/<\/script/i);
const out=read('web.html').replace('/*INSERT*/',()=>src);
if(process.argv.includes('--check')) assert.equal(read('index.html'),out);
else writeFileSync('index.html',out);
