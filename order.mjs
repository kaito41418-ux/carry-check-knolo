// A session is a full permutation. There is no wraparound, even for periodic labels.
function validate(conditions, rows) {
  if (!Array.isArray(conditions) || conditions.length < 2 || conditions.length > 12 ||
      conditions.some(s => typeof s !== 'string' || !/^[A-Za-z0-9_-]{1,24}$/.test(s)) ||
      new Set(conditions).size !== conditions.length) {
    throw new Error('Use 2–12 distinct codes of 1–24 letters, digits, underscores or hyphens.');
  }
  if (!Array.isArray(rows) || rows.length > 1200) throw new Error('Expected up to 1200 session rows.');
  const codes = new Set(conditions);
  rows.forEach((r, i) => {
    if (!Array.isArray(r) || r.length !== codes.size || new Set(r).size !== codes.size ||
        r.some(x => !codes.has(x))) throw new Error('Row ' + (i+1) + ' must contain each condition exactly once.');
  });
}

export function plan(conditions) {
  validate(conditions, []);
  const n = conditions.length;
  const block = conditions.map((_, i) => conditions.map((_, j) =>
    conditions[(i + (j % 2 ? (j+1)/2 : n-j/2)) % n]));
  return n % 2 ? block.concat(block.map(r => r.slice().reverse())) : block;
}

export function audit({conditions, rows}) {
  validate(conditions, rows);
  const n = conditions.length, target = rows.length / n;
  const zero = () => conditions.map(() => Array(n).fill(0));
  const slots = zero(), pairs = zero();
  const ix = new Map(conditions.map((s,i) => [s,i]));
  for (const r of rows) {
    for (const [j,x] of r.entries()) {
      slots[ix.get(x)][j]++;
      if (j) pairs[ix.get(r[j-1])][ix.get(x)]++;
    }
  }
  const balanced = matrix => rows.length > 0 && matrix.every((row,i) =>
    row.every((v,j) => (matrix === pairs && i === j) || v === target));
  const missing = [];
  pairs.forEach((row,i) => row.forEach((v,j) => {
    if (i !== j && v === 0) missing.push([conditions[i],conditions[j]]);
  }));
  const floor = Math.max(1,...slots.flat(),...pairs.flat());
  return {sessions:rows.length, target, slots, pairs, missing, positionsBalanced:balanced(slots),
    neighborsBalanced:balanced(pairs), lowerBoundExtra:n*floor - rows.length};
}

function* permutations(xs) {
  if (!xs.length) { yield []; return; }
  for (const x of xs) {
    for (const rest of permutations(xs.filter(y => y !== x))) yield [x,...rest];
  }
}

// Exact multicover. Cache only exhausted residuals. A cap always gives "unresolved".
export function complete(input, maxNodes = 12000) {
  const {conditions, rows} = input;
  const before = audit(input), n = conditions.length, lower = before.lowerBoundExtra;
  if (!Number.isSafeInteger(maxNodes) || maxNodes < 0) throw new Error('Invalid search budget.');
  if (!rows.length) return {status:'plan',added:plan(conditions)};
  if (before.positionsBalanced && before.neighborsBalanced) return {status:'balanced',added:[]};
  if (n > 5 || rows.length > 60) return {status:'audit-only',lower};
  const offset = n*n;
  const candidates = [...permutations(conditions.map((_,i)=>i))].map(r => ({
    row:r.map(i=>conditions[i]),
    covers:[...r.map((x,j)=>x*n+j), ...r.slice(1).map((x,j)=>offset+r[j]*n+x)]
  }));
  const options = Array.from({length:offset*2},()=>[]);
  for (const c of candidates) for (const i of c.covers) options[i].push(c);
  let nodes = 0;
  const chosen = [], failed = new Set();
  function solve(d) {
    if (nodes >= maxNodes) return null;
    nodes++;
    const key = d.join(',');
    if (failed.has(key)) return false;
    let branch;
    for (let i=0; i<d.length; i++) {
      if (!d[i]) continue;
      const legal = options[i].filter(c => c.covers.every(j=>d[j]>0));
      if (!legal.length) return false;
      if (!branch || legal.length < branch.length) branch = legal;
    }
    if (!branch) return true;
    for (const c of branch) {
      for (const i of c.covers) d[i]--;
      chosen.push(c.row);
      const ok = solve(d);
      if (ok === true) return true;
      chosen.pop();
      for (const i of c.covers) d[i]++;
      if (ok === null) return null;
    }
    failed.add(key);
    return false;
  }
  // With three codes, repeating the six permutations maxMultiplicity times
  // always suffices. Every row occurs at most (rows.length+lower)/3 times.
  const limit = n === 3 ? rows.length + 2*lower : lower + 2*n;
  for (let extra=lower; extra <= limit; extra+=n) {
    const k = (rows.length + extra)/n;
    const d = before.slots.flat().map(x=>k-x).concat(
      before.pairs.flat().map((x,i)=> i%n===Math.floor(i/n) ? 0 : k-x));
    const ok = solve(d);
    if (ok === null) return {status:'unresolved',nodes,lower:extra};
    if (ok) {
      const after = audit({conditions,rows:[...rows,...chosen]});
      if (!after.positionsBalanced || !after.neighborsBalanced || chosen.length!==extra)
        throw new Error('Completion invariant failed');
      return {status:'minimum',added:chosen,lower,nodes};
    }
  }
  return {status:'unresolved',nodes,lower:limit+n};
}
