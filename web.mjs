const $ = id=>document.getElementById(id);
function el(tag,text,cls) {
  const v=document.createElement(tag);
  v.textContent=text;
  if(cls) v.className=cls;
  return v;
}
let schedule, proposal, showing=false;
function table(id, values, codes, ok, label, target, isPair) {
  const root=$(id), wrap=el('div','','scroll'), t=el('table','');
  root.replaceChildren(el('span',label,'tag '+(ok?'ok':'low')));
  t.setAttribute('aria-label',isPair?'Directed neighbor counts':'Presentation position counts');
  t.style.minWidth=(codes.length+1)*39+'px';
  const header=t.insertRow();
  header.append(el('th',''));
  for (const [i,x] of codes.entries()) header.append(el('th',isPair?x:i+1));
  for(const [i,row] of values.entries()){
    const r=t.insertRow(); r.append(el('th',codes[i]));
    for(const [j,count] of row.entries()){
      const omit=isPair && j===i;
      const cell=el('td',omit?'·':count,omit?'':count===target?'ok':count>target?'hot':'low');
      r.append(cell);
    }
  }
  wrap.append(t); root.append(wrap);
  root.append(el('small',isPair?'No row boundaries counted.':'Every slot has its own column.'));
}
function update(){
  const {rows,conditions:c}=schedule;
  const all=showing?rows.concat(proposal.added):rows;
  const stats=audit({conditions:c,rows:all});
  const n=c.length;
  $('headline').textContent=all.length+' sessions'+(showing?' · preview':' · locked');
  $('target').textContent='Target per cell '+Number(stats.target.toFixed(3));
  table('pos',stats.slots,c,stats.positionsBalanced,!all.length?'Empty':stats.positionsBalanced?'Balanced':'Uneven',stats.target,false);
  table('next',stats.pairs,c,stats.neighborsBalanced,!all.length?'Empty':stats.neighborsBalanced?'Balanced':stats.missing.length+' of '+n*(n-1)+' pairs missing',stats.target,true);
  const more=proposal.added||[], status=proposal.status;
  const names={minimum:more.length+' more sessions needed',plan:'A fresh block of '+more.length,balanced:'Both checks pass','audit-only':'Counts only',unresolved:'Search stopped without a certificate'};
  const notes={minimum:'The counting bound is '+proposal.lower+'. Exact search tested targets in increasing order and found the first feasible total at '+(rows.length+more.length)+' sessions.',
    plan:'This is one balanced design. Randomize the assignment of rows to sessions independently.',
    balanced:'No extra rows are needed for these two checks. Higher-order effects are outside this audit.',
    'audit-only':'Exact repair is available for at most 5 conditions and 60 locked sessions. At least '+proposal.lower+' more sessions would be needed.',
    unresolved:'At least '+proposal.lower+' additional sessions are needed. A bounded search could not decide the minimum.'};
  $('offer').textContent=names[status];
  $('proof').textContent=notes[status];
  const first=stats.missing[0];
  $('notice').textContent=first&&all.length ? first.join(' → ')+' never occurs. Maximum observed pair count is '+Math.max(...stats.pairs.flat())+'.' :
    !all.length ? 'Preview the proposed order before collecting data.' :
    stats.neighborsBalanced?'All '+n*(n-1)+' directions occur '+stats.target+' times each.':'All directions occur, with different counts.';
  $('add').replaceChildren(...more.map(r=>el('code',r.join(' '))));
  $('csv').hidden=$('preview').hidden=!more.length;
  $('preview').textContent=showing?'Return to locked rows':'Preview with new rows';
}
function parse(){
  showing=false;
  try {
    const split=s=>s.trim().split(/\s+/);
    const x={conditions:split($('cond').value),rows:$('rows').value.split(/\r?\n/).filter(r=>r.trim()).map(split)};
    proposal=complete(x);schedule=x;
    $('failure').textContent=''; $('readout').hidden=false; $('save').disabled=false; update();
  } catch(e) {
    $('failure').textContent=e.message; $('readout').hidden=true; $('save').disabled=true;
  }
}
function preset(c,rows){
  $('cond').value=c.join(' ');$('rows').value=rows.map(r=>r.join(' ')).join('\n');parse();
}
function save(name,data,type) {
  const a=el('a',''); a.href=URL.createObjectURL(new Blob([data],{type}));
  a.download=name; a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$('save').onclick=()=>save('locked.json',JSON.stringify(schedule,null,2)+'\n','application/json');
$('csv').onclick=()=>save('proposed.csv',proposal.added.map(r=>r.map(s=>s.startsWith('-')?"'"+s:s).join(',')).join('\r\n')+'\r\n','text/csv');
$('cycle').onclick=()=>preset(fixture.conditions,fixture.rows);
$('drop').onclick=()=>preset(fixture.conditions,plan(fixture.conditions).slice(0,-1));
$('new').onclick=()=>preset(['A','B','C','D','E'],[]);
$('preview').onclick=()=>{showing=!showing;update();};
$('run').onclick=parse;
for(const id of ['rows','cond']) $(id).oninput=()=>{$('readout').hidden=true;$('save').disabled=true;$('failure').textContent='Run Check order to refresh.';};
for (const {card,cite,verify,key} of evidence) {
  const group=el('details','','rule'), [title,...body]=card.trim().split('\n');
  group.append(el('summary',title.slice(2)));
  for(const p of body.join('\n').split('\n\n')) group.append(el('p',p));
  group.append(el('code',verify.receiptId+' · '+cite.bundleSha256));
  const a=el('a','Inspect verification output ↗');a.href='pack/'+key+'.output.json';
  group.append(el('br',''),a);$('cards').append(group);
}
parse();
