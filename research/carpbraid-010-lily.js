function lab(){
const policies=["unconditional","earned_only","care_credited","contributor_priority","debt_on_aid"];
const stockSets=[[0,0,0,0],[2,2,2,2],[0,0,0,8]];
const groups=m=>{let g=[0,1,2,3];for(let i=0;i<4;i++)if(m&(1<<i)){let a=g[i],b=g[(i+1)%4];g=g.map(v=>v===b?a:v)}return g};
function allocate(need,stock,paid,care,g,p){
 const avail=stock.map((v,i)=>v+paid[i]),pool=[0,0,0,0],got=[0,0,0,0],debt=[0,0,0,0];
 for(let i=0;i<4;i++)pool[g[i]]+=avail[i];
 const lower=pool.reduce((s,v,j)=>s+Math.max(0,need.reduce((a,n,i)=>a+(g[i]===j?n:0),0)-v),0);
 for(let j=0;j<4;j++)while(pool[j]>0){
  const eligible=[0,1,2,3].filter(i=>g[i]===j&&got[i]<need[i]&&(p==="earned_only"?paid[i]>0:p==="care_credited"?paid[i]+care[i]>0:true));
  if(!eligible.length)break;
  eligible.sort((a,b)=>(p==="contributor_priority"?Number(paid[b]>0)-Number(paid[a]>0):0)||got[a]*need[b]-got[b]*need[a]||a-b);
  const i=eligible[0];got[i]++;pool[j]--;
 }
 if(p==="debt_on_aid")for(let i=0;i<4;i++)debt[i]=Math.max(0,got[i]-paid[i]);
 const unmet=need.reduce((s,v,i)=>s+v-got[i],0),idle=pool.reduce((a,b)=>a+b,0);
 return {got,unmet,idle,lower,avoidable:unmet-lower,debt:debt.reduce((a,b)=>a+b,0),zeroServed:got.filter(v=>v===0).length,nonproducerUnmet:need.reduce((s,v,i)=>s+(paid[i]===0?v-got[i]:0),0),worstFraction:Math.max(...need.map((v,i)=>(v-got[i])/v)),violations:+(avail.reduce((a,b)=>a+b,0)!==got.reduce((a,b)=>a+b,0)+idle||got.some((v,i)=>v>need[i]||v<0)||pool.some(v=>v<0))}
}
const blank=()=>({runs:0,unmet:0,avoidable:0,all:0,idle:0,debt:0,zeroServed:0,nonproducerUnmet:0,violations:0});
const totals=Object.fromEntries(policies.map(p=>[p,blank()])),byNetwork=Object.fromEntries(["connected","partitioned"].map(k=>[k,Object.fromEntries(policies.map(p=>[p,blank()]))]));
let lower=0,feasible=0,privacyTests=0,privacyFailures=0,examples={};
for(const stock of stockSets)for(let m=0;m<16;m++)for(let n=0;n<16;n++)for(let f=0;f<16;f++){
 const g=groups(m),need=[2,3,2,3].map((v,i)=>v+((n>>i)&1)),paid=[0,0,2,5].map((v,i)=>f&(1<<i)?0:v),care=[0,0,2,0],rr={};
 for(const p of policies){const r=rr[p]=allocate(need,stock,paid,care,g,p);for(const q of [totals[p],byNetwork[new Set(g).size===1?"connected":"partitioned"][p]]){q.runs++;q.all+=+(r.unmet===0);for(const k of ["unmet","avoidable","idle","debt","zeroServed","nonproducerUnmet","violations"])q[k]+=r[k]}}
 lower+=rr.unconditional.lower;feasible+=+(rr.unconditional.lower===0);
 const v=allocate(need,stock.map((x,i)=>x+paid[i]),[0,0,0,0],[9,0,0,9],g,"unconditional");privacyTests++;privacyFailures+=+(v.got.join()!==rr.unconditional.got.join());
 if(!examples.exclusion&&rr.unconditional.unmet===0&&rr.earned_only.unmet>0)examples.exclusion={stock,need,paid,care,links:m,unconditional:rr.unconditional,earned:rr.earned_only,careCredited:rr.care_credited};
 if(!examples.priority&&rr.unconditional.got[0]>rr.contributor_priority.got[0]&&rr.unconditional.unmet===rr.contributor_priority.unmet)examples.priority={stock,need,paid,links:m,unconditional:rr.unconditional,priority:rr.contributor_priority};
 if(!examples.partition&&new Set(g).size>1&&stock.reduce((a,b)=>a+b,0)+paid.reduce((a,b)=>a+b,0)>=need.reduce((a,b)=>a+b,0)&&rr.unconditional.unmet>0)examples.partition={stock,need,paid,links:m,unconditional:rr.unconditional};
}
const need=[2,3,2,3];
function allocClaim(claim,budget){let got=[0,0,0,0];for(let b=0;b<budget;b++){let a=[0,1,2,3].filter(i=>got[i]<claim[i]).sort((i,j)=>got[i]*claim[j]-got[j]*claim[i]||i-j);if(!a.length)break;got[a[0]]++}return got}
const claimStress={scenarios:0,worse:0,avoidable:0,excess:0,fullyFeasibleButUnmet:0,verifiedMismatch:0,example:null};
for(let m=0;m<16;m++)for(let budget=0;budget<=14;budget++){const claim=need.map((v,i)=>v+2*((m>>i)&1)),truth=allocClaim(need,budget),unverified=allocClaim(claim,budget),verified=allocClaim(claim.map((v,i)=>Math.min(v,need[i])),budget),short=got=>need.reduce((a,v,i)=>a+Math.max(0,v-got[i]),0),d=short(unverified)-short(truth);claimStress.scenarios++;claimStress.worse+=+(d>0);claimStress.avoidable+=d;claimStress.excess+=unverified.reduce((a,v,i)=>a+Math.max(0,v-need[i]),0);claimStress.verifiedMismatch+=+(verified.join()!==truth.join());claimStress.fullyFeasibleButUnmet+=+(budget>=10&&short(unverified)>0);if(!claimStress.example&&budget>=10&&short(unverified)>0)claimStress.example={mask:m,budget,need,claim,truth,unverified,verified}}
return {totals,byNetwork,lower,feasible,privacyTests,privacyFailures,examples,claimStress}
}
console.log(JSON.stringify(lab(),null,2));
