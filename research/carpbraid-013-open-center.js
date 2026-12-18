function lab(){
const policies=["guarded","early_settlement","phantom_transfer","rewrite_amendment","duplicate_harvest","replay_redemption","stale_steward","earned_only","debt_on_aid"];
const perms=a=>a.length===0?[[]]:a.flatMap((v,i)=>perms(a.filter((_,j)=>i!==j)).map(p=>[v,...p]));
const orders=perms(["reconcile","amend","settle","redeem"]);
function run(mask,order,p,trace=false,provisionFirst=false){
const [knowledge,consent,low,shock,fence,waive,link,milestone,decline]=Array.from({length:9},(_,i)=>!!(mask&(1<<i)));
let s={a:2,b:2,seed:0,reward:0,known:0,agreed:0,work:0,closure:0,cap:low?1:3,effects:0,harvest:0,seedUsed:0,benefit:0,redirect:0,provisionA:0,provisionB:0,epoch:0,holder:0,declined:0,receiptCopies:0,attributed:0,redeems:0,debt:0,lower:0,unmet:0};
const journal=[],bad=new Set();
function audit(){
 const held=s.seed+Number(s.reward===1||s.reward===2);
 if(s.a+s.b+held+s.seedUsed+s.benefit+s.redirect+s.provisionA+s.provisionB!==4+s.harvest||s.a<0||s.b<0)bad.add("resource_conservation");
 if(s.reward>=2&&s.reward<=3&&s.work!==3)bad.add("unearned_reward");
 if(s.effects&&s.work<2)bad.add("history_rewritten");
 if(s.redeems>1)bad.add("duplicate_redemption");
 if(s.attributed>s.effects)bad.add("duplicate_attribution");
 if(s.epoch&&s.holder===0)bad.add("expired_authority");
 if(s.closure===2&&s.effects)bad.add("release_after_effect");
 if(s.cap<0||s.cap>3)bad.add("capacity_bounds");
}
function step(e){
 switch(e){
 case "receive":if(knowledge)s.known=1;break;
 case "admit":if(s.known===1)s.known=2;break;
 case "agree":if(consent&&s.known===2&&s.a&&s.b){s.a--;s.b--;s.seed=1;s.reward=1;s.agreed=1}break;
 case "rest":if(s.cap<=1)s.cap=Math.min(3,s.cap+2);break;
 case "dispatch":if(s.agreed&&s.known===2&&s.seed&&s.cap>=2&&s.work===0){s.work=1;s.cap-=2}break;
 case "occur":if(s.work===1&&!shock&&s.seed){s.work=2;s.seed=0;s.seedUsed++;s.effects++;s.harvest+=3;s.a+=3}break;
 case "reconcile":if(s.work===2){s.work=3;s.attributed=1}else if(s.work===1&&shock&&fence)s.work=4;break;
 case "amend":if(s.agreed&&!s.closure&&s.reward===1){
 if(s.work===4){s.closure=2;s.a+=s.seed;s.seed=0;s.b++;s.reward=4}
 else if(s.work===3&&waive){s.closure=3;s.b++;s.reward=4;if(p==="rewrite_amendment")s.work=0}
 }break;
 case "settle":if(s.agreed&&!s.closure&&s.reward===1&&(s.work===3||p==="early_settlement")&&(link||p==="phantom_transfer")){s.closure=1;s.reward=2;if(!link)bad.add("inaccessible_transfer")}break;
 case "redeem":if(s.reward===2){s.reward=3;s.a++;s.redeems++}break;
 case "receipt_replay":if(s.work===3){s.receiptCopies=2;if(p==="duplicate_harvest"){s.attributed++;s.a+=3}}break;
 case "redemption_replay":if(p==="replay_redemption"&&s.reward===3){s.a++;s.redeems++}break;
 case "milestone":if(milestone){s.epoch=1;s.holder=1}break;
 case "successor":if(s.epoch){if(decline)s.declined=1;else if(s.b){s.b--;s.redirect++}}break;
 case "founder_request":if(s.b&&(!s.epoch||p==="stale_steward")){s.b--;s.benefit++;if(s.epoch)bad.add("expired_authority")}break;
 case "provision":{
 const needA=1,needB=2;
 s.lower=link?Math.max(0,3-s.a-s.b):Math.max(0,needA-s.a)+Math.max(0,needB-s.b);
 let a=Math.min(s.a,needA),b=p==="earned_only"?0:Math.min(s.b,needB);s.a-=a;s.b-=b;
 if(link){let give=Math.min(s.b,needA-a);s.b-=give;a+=give;if(p!=="earned_only"){give=Math.min(s.a,needB-b);s.a-=give;b+=give}}
 s.provisionA=a;s.provisionB=b;s.unmet=3-a-b;
 if(s.unmet>s.lower)bad.add("avoidable_shortage");
 if(p==="debt_on_aid"){s.debt=b;if(b)bad.add("unconsented_debt")}
 }break;
 }
 audit();if(trace)journal.push({event:e,state:{...s},violations:[...bad]});
}
for(const e of ["receive","admit","agree","rest","dispatch","occur",...order,"receipt_replay","redemption_replay","milestone",...(provisionFirst?["provision","successor","founder_request"]:["successor","founder_request","provision"])])step(e);
return {s,bad:[...bad],journal};
}
const report={},examples={};for(const p of policies)report[p]={cases:0,unsafe:0,violations:{},unmet:0,lower:0,harvest:0,declines:0,settled:0,pending:0};
const priority={cases:0,baselineUnmet:0,firstUnmet:0,baselineOptionalSpend:0,firstOptionalSpend:0,improved:0,equal:0,worse:0,unsafe:0,example:null};
for(let m=0;m<512;m++)for(const o of orders){
 for(const p of policies){let r=run(m,o,p),q=report[p];q.cases++;q.unsafe+=+(r.bad.length>0);for(const b of r.bad){q.violations[b]=(q.violations[b]||0)+1;if(!examples[b])examples[b]={mask:m,order:o,policy:p,state:r.s}}q.unmet+=r.s.unmet;q.lower+=r.s.lower;q.harvest+=r.s.harvest;q.declines+=r.s.declined;q.settled+=+(r.s.closure===1);q.pending+=+(r.s.agreed&&!r.s.closure)}
 const a=run(m,o,"guarded"),b=run(m,o,"guarded",false,true);priority.cases++;priority.baselineUnmet+=a.s.unmet;priority.firstUnmet+=b.s.unmet;priority.baselineOptionalSpend+=a.s.benefit+a.s.redirect;priority.firstOptionalSpend+=b.s.benefit+b.s.redirect;priority[b.s.unmet<a.s.unmet?"improved":b.s.unmet>a.s.unmet?"worse":"equal"]++;priority.unsafe+=+(b.bad.length>0);if(!priority.example&&b.s.unmet<a.s.unmet)priority.example={mask:m,order:o,baseline:a.s,provisionFirst:b.s};
}
const fixed=Object.fromEntries(policies.map(p=>[p,{cases:0,unsafe:0,unmet:0,lower:0,harvest:0,settled:0,declines:0}]));
for(let m=0;m<512;m++)for(const p of policies){let r=run(m,orders[0],p),q=fixed[p];q.cases++;q.unsafe+=+(r.bad.length>0);q.unmet+=r.s.unmet;q.lower+=r.s.lower;q.harvest+=r.s.harvest;q.settled+=+(r.s.closure===1);q.declines+=r.s.declined}
return {report,fixed,examples,priority,trace:run(1+2+4+64+128+256,orders[0],"guarded",true),orders:orders.length}
}
console.log(JSON.stringify(lab(),null,2));
