const assert=require('node:assert/strict');
const {START,END,INITIAL,TODAY,idsFor,seed,calculate,changed,span,shift,bank}=require('../model.js');
const cash=seed(), group=idsFor('mayak'),all=idsFor(''),next=shift(INITIAL,1);
const rows=(data=cash,ids=group)=>calculate(data,INITIAL,next,ids);
assert.equal(new Set(cash.map(d=>d.id)).size,cash.length);
assert.equal(cash.filter(x=>!x.day&&group.includes(x.ac)).length,3);
assert.deepEqual(rows().map(d=>[d.open,d.incoming,d.outgoing,d.close].map(v=>v/100)),[[540000,180000,900000,-180000],[-180000,950000,190000,580000]]);
const partial=changed(cash,'supplier',{day:next},18000000);
assert.deepEqual(rows(partial).map(r=>r.close),[0,58000000]);
assert.deepEqual(partial.filter(t=>t.split).map(t=>[t.amount,t.due]),[[24000000,'2026-12-25'],[18000000,'2026-12-25']]);
assert.deepEqual(rows(changed(cash,'supplier',{day:next})).map(r=>r.close),[24000000,58000000]);
const reassigned=changed(cash,'supplier',{ac:'tbank'});
assert.equal(rows(reassigned)[0].close,rows()[0].close);
assert.deepEqual(rows(reassigned)[0].balances,{sber:24000000,tbank:-42000000});
const transfer=[...cash,{day:next,id:'transfer',dir:'transfer',ac:'sber',to:'tbank',amount:1250060}];
for(const name of ['open','incoming','outgoing','close'])assert.equal(rows(transfer)[1][name],rows()[1][name]);
assert.equal(rows(transfer,['sber'])[1].close,48000000-1250060);
assert.equal(rows(transfer,['tbank'])[1].close,10000000+1250060);
assert(rows(cash,all)[0].close>0&&rows(cash,all)[0].balances.sber<0);
for(const ids of [all,group,['sber'],['tbank'],['alfa']]){
 const original=calculate(cash,START,END,ids);
 let last=ids.reduce((n,a)=>n+bank[a].opening,0);
 for(const d of original) {
  assert.equal(last,d.open);
  assert.equal(d.open+d.incoming-d.outgoing,d.close);
  assert.equal(Object.values(d.balances).reduce((a,b)=>a+b),d.close);
  assert.equal(d.close,calculate(cash,d.day,d.day,ids)[0].close);
  last=d.close;
  for(const mode of ['week','month']) {
    const [a,b]=span(d.day,mode);
    assert(a<=d.day&&b>=d.day&&a>=START&&b<=END);
  }
 }
}
assert.deepEqual(span(INITIAL,'week'),['2026-12-21','2026-12-27']);
assert.deepEqual(span('2026-12-31','week'),['2026-12-28','2027-01-03']);
assert.equal(calculate(cash,...span(INITIAL,'month'),group).at(-1).close,88000000);
console.log('Passed. All sample dates, accounts, transfers, partial payment, deferred payment, period and balance checks.');
