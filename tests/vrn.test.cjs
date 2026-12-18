const test=require("node:test"),assert=require("node:assert/strict");
const VRN=require("../vrn.js"),fixture=require("../demo.js");
const make=()=>VRN.create(fixture),approve=(e,p)=>{for(const owner of p.owners)e.decide(p.id,owner,"accept")};
test("human intention finds a bounded recipe and alternate routes",()=>{
 const e=make(),r=e.discover("repair");assert.equal(r[0].id,"repair");assert.equal(e.discover("unknown").length,0);
 const s=e.compose("repair");assert.equal(s.truncated,false);assert.equal(s.found,4);assert.equal(s.candidates[0].quotedCents,4500);assert.equal(s.candidates[0].authority,"NONE");
});
test("shared resource capacity cannot be double counted; protected reserve stays unavailable",()=>{
 const f=structuredClone(fixture);f.resources.find(r=>r.id==="shop").capacity=3;
 const e=VRN.create(f),s=e.compose("repair");assert.ok(s.candidates.length>0);
 assert.ok(s.candidates.every(p=>!p.items.every((i,j)=>j!==3&&j!==4||i.resource==="shop")));
 const c=s.candidates[0];c.items[3].offer="machine";c.items[4].offer="inspect";assert.throws(()=>e.propose(c),/capacity/);
});
test("proposal reconstructs terms; refusal changes neither stock nor ledger",()=>{
 const e=make(),c=e.compose("repair").candidates[0];c.items[0].owner="forged";c.quotedCents=0;c.items[3].cents=0;
 const p=e.propose(c);assert.equal(p.quotedCents,4500);assert.notEqual(p.items[0].owner,"forged");
 assert.throws(()=>e.record(p.id,"made it"),/accept/);
 e.decide(p.id,p.owners[0],"refuse");assert.throws(()=>e.record(p.id,"made it"));assert.equal(e.inspect().receipts.length,0);
 assert.ok(e.inspect().resources.every(r=>r.used===0));
});
test("two accepted proposals cannot spend the same capacity; receipt replay is harmless",()=>{
 const e=make(),c=e.compose("repair").candidates[0],a=e.propose(c),b=e.propose(c);
 approve(e,a);approve(e,b);const r=e.record(a.id,"Fictional test completed");
 assert.equal(r.evidenceStatus,"SELF_REPORTED_SYNTHETIC");assert.equal(r.settledCents,0);assert.equal(r.debtCents,0);
 assert.deepEqual(e.record(a.id,"duplicate"),r);assert.throws(()=>e.record(b.id,"second"),/Capacity/);
 assert.equal(e.inspect().receipts.length,1);assert.equal(e.inspect().resources.find(x=>x.id==="shop").used,3);
});
test("gift provision can use explicitly offered reserve without debt or previous contribution",()=>{
 const e=make();for(let i=0;i<5;i++){const c=e.compose("meal").candidates[0];assert.equal(c.quotedCents,0);const p=e.propose(c);approve(e,p);assert.equal(e.record(p.id,"Fictional meal").debtCents,0)}
 assert.equal(e.compose("meal").found,0);assert.equal(e.inspect().resources.find(x=>x.id==="pantry").used,5);
});
test("unavailable offer is excluded, incomplete and bounded searches disclose limits",()=>{
 const f=structuredClone(fixture);f.offers.find(o=>o.id==="blank").available=false;
 const e=VRN.create(f);assert.deepEqual(e.compose("repair").missing,["material"]);
 assert.equal(make().compose("repair",{maxNodes:1}).truncated,true);
});
test("returned objects are detached from ledger",()=>{
 const e=make(),c=e.compose("meal").candidates[0],p=e.propose(c);p.decisions[0].decision="accept";
 assert.throws(()=>e.record(p.id,"fake"));assert.throws(()=>e.decide(p.id,"stranger","accept"));
});
