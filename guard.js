/* A comparison only. One money unit = RM5. Uses PawLift's existing Engine. */
function comparePledges(engine, trees, input, cap) {
  if (!Array.isArray(input) || input.length !== 4 || !trees.length)
    throw Error('Expected four campaigns and a trained forest');
  if (!Number.isSafeInteger(cap) || cap < 0 || cap > 100) throw Error('Invalid budget');
  const rows = input.map(c => ({...c, p: engine.predict(c, trees)}));
  const scale = 10000 * trees.length;
  const now = engine.plan(rows, cap, 'now');
  // For each spend keep the highest immediate amount and one unit below it.
  // A prefix two units behind cannot catch up with identical later choices.
  let states = [[{lift:0, now:0, closed:0, used:0, x:[]}]];
  const prefer = (a,b) => !b || a.lift > b.lift ||
    (a.lift === b.lift && (a.now > b.now ||
     (a.now === b.now && (a.closed > b.closed ||
      (a.closed === b.closed && a.used < b.used)))));
  for (const row of rows) {
    const next = [];
    const limit = row.enabled === false ? 0 : Math.min(cap, row.gap-row.bonus);
    const reward = Array.from({length:limit+1}, (_,x)=>engine.score(row,x,'now'));
    for (let s=0; s<states.length; s++) {
      for (const prefix of states[s]) {
        for (let x=0; x<=Math.min(limit,cap-s); x++) {
          const [cash,lift,closed,neg] = reward[x];
          const a = {now:prefix.now+cash, lift:prefix.lift+lift, closed:prefix.closed+closed,
                     used:prefix.used-neg, x:prefix.x.concat(x)};
          const bucket = next[s+x] ??= new Map();
          if (prefer(a,bucket.get(a.now))) bucket.set(a.now,a);
        }
      }
    }
    states = next.map(bucket=>{
      const best = Math.max(...bucket.keys());
      return [bucket.get(best),bucket.get(best-1)].filter(Boolean);
    });
  }
  const guarded = states[now.spent].reduce((best,a)=>prefer(a,best)?a:best);
  const guard = {spent:now.spent,x:guarded.x,now:guarded.now,lift:guarded.lift};
  if (guard.now < now.now-1 || guard.now>now.now) throw Error('Invalid immediate amount');
  const selective = guard.lift-now.lift >= scale ? guard : now;
  return {now,guard,selective,scale};
}
if (typeof module!=='undefined') module.exports=comparePledges;
