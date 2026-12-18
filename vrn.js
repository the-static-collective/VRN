/* VRN 001 — deterministic local CRP specimen, no network or authority. */
(function(root){
"use strict";
const DOMAINS=Object.freeze(["VCN","VSN","VWN","VKN","VEN","VHN","VON"]);
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=100000000;
const copy=x=>JSON.parse(JSON.stringify(x));
function check(ok,message){if(!ok)throw Error(message)}
function catalog(raw){
 const c=copy(raw);
 check(Array.isArray(c.resources)&&Array.isArray(c.offers)&&Array.isArray(c.recipes),"Invalid catalog");
 const unique=(xs,label)=>{check(xs.every(x=>typeof x.id==="string"&&/^[a-z0-9-]{1,60}$/.test(x.id))&&new Set(xs.map(x=>x.id)).size===xs.length,"Invalid "+label+" IDs");};
 unique(c.resources,"resource");unique(c.offers,"offer");unique(c.recipes,"recipe");
 check(c.resources.length<=50&&c.offers.length<=60&&c.recipes.length<=30,"Catalog too large for this lab");
 const resources=new Map(c.resources.map(r=>[r.id,r]));
 for(const r of c.resources)check(typeof r.owner==="string"&&r.owner&&typeof r.name==="string"&&integer(r.capacity)&&integer(r.reserve)&&r.reserve<=r.capacity&&typeof r.unit==="string","Invalid resource");
 for(const o of c.offers)check(resources.has(o.resource)&&DOMAINS.includes(o.domain)&&typeof o.capability==="string"&&typeof o.name==="string"&&["gift","priced"].includes(o.terms)&&integer(o.cents)&&!(o.terms==="gift"&&o.cents!==0)&&typeof o.available==="boolean"&&typeof o.provision==="boolean","Invalid offer");
 for(const r of c.recipes)check(typeof r.name==="string"&&typeof r.intent==="string"&&Array.isArray(r.needs)&&r.needs.length>0&&r.needs.length<=8&&r.needs.every(n=>typeof n.capability==="string"&&integer(n.units,1))&&typeof r.provision==="boolean","Invalid recipe");
 return c;
}
function create(raw){
 const c=catalog(raw),resources=new Map(c.resources.map(r=>[r.id,r])),offers=new Map(c.offers.map(o=>[o.id,o])),recipes=new Map(c.recipes.map(r=>[r.id,r]));
 let sequence=0;const plans=new Map(),receipts=[],spent=new Map();
 const available=(r,provision)=>Math.max(0,r.capacity-(spent.get(r.id)||0)-(provision?0:r.reserve));
 function discover(intent){
  const q=String(intent||"").trim().toLowerCase();
  return copy(c.recipes.filter(r=>!q||[r.name,r.intent].some(s=>s.toLowerCase().includes(q))));
 }
 // Exhaustive within a bounded search. Shared resources are counted once across offers.
 function compose(recipeId,{limit=12,maxNodes=20000}={}){
  const r=recipes.get(recipeId);check(r,"Unknown intention");
  check(integer(limit,1)&&limit<=50&&integer(maxNodes,1)&&maxNodes<=100000,"Invalid search bound");
  const groups=r.needs.map(n=>({need:n,options:c.offers.filter(o=>o.available&&o.capability===n.capability&&(!o.provision||r.provision)&&(!r.provision||o.terms==="gift"))}));
  const missing=groups.filter(g=>!g.options.length).map(g=>g.need.capability);
  let nodes=0,truncated=false,solutions=[],used=new Map();
  function walk(i,items,cost){
   if(nodes>=maxNodes){truncated=true;return}nodes++;
   if(i===groups.length){solutions.push({items:[...items],cost});return}
   const {need,options}=groups[i];
   for(const o of options){
    const res=resources.get(o.resource),prev=used.get(res.id)||0;
    if(prev+need.units>available(res,r.provision))continue;
    used.set(res.id,prev+need.units);
    walk(i+1,[...items,{offer:o.id,resource:res.id,owner:res.owner,name:o.name,capability:o.capability,units:need.units,unit:res.unit,terms:o.terms,cents:o.cents*need.units}],cost+o.cents*need.units);
    used.set(res.id,prev);
    if(truncated)break;
   }
  }
  if(!missing.length)walk(0,[],0);
  solutions.sort((a,b)=>a.cost-b.cost||new Set(a.items.map(x=>x.owner)).size-new Set(b.items.map(x=>x.owner)).size||JSON.stringify(a.items).localeCompare(JSON.stringify(b.items)));
  const candidates=solutions.slice(0,limit).map(s=>({recipe:r.id,provision:r.provision,items:s.items,quotedCents:s.cost,owners:[...new Set(s.items.map(x=>x.owner))],authority:"NONE"}));
  return copy({candidates,missing,visited:nodes,truncated,found:solutions.length});
 }
 function propose(candidate){
  check(candidate&&Array.isArray(candidate.items),"Candidate required");
  const r=recipes.get(candidate.recipe);check(r,"Unknown recipe");
  // Reconstruct exact terms from the current catalog, never trust caller-supplied price or owner.
  check(candidate.items.length===r.needs.length,"Incomplete composition");
  const used=new Map();
  const items=r.needs.map((n,i)=>{
   const o=offers.get(candidate.items[i].offer);check(o&&o.available&&o.capability===n.capability&&(!o.provision||r.provision)&&(!r.provision||o.terms==="gift"),"Unavailable offer");
   const res=resources.get(o.resource),v=(used.get(res.id)||0)+n.units;used.set(res.id,v);
   check(v<=available(res,r.provision),"Insufficient shared capacity");
   return {offer:o.id,resource:res.id,owner:res.owner,name:o.name,capability:o.capability,units:n.units,unit:res.unit,terms:o.terms,cents:o.cents*n.units};
  });
  const id="proposal-"+(++sequence),owners=[...new Set(items.map(x=>x.owner))];
  const p={id,recipe:r.id,provision:r.provision,items,owners,quotedCents:items.reduce((s,x)=>s+x.cents,0),decisions:owners.map(owner=>({owner,decision:"pending"})),state:"proposed"};
  plans.set(id,p);return copy(p);
 }
 function decide(id,owner,decision){
  const p=plans.get(id);check(p&&p.state==="proposed","Proposal closed or unknown");
  const row=p.decisions.find(x=>x.owner===owner);check(row&&row.decision==="pending"&&["accept","refuse"].includes(decision),"Invalid independent decision");
  row.decision=decision;if(decision==="refuse")p.state="refused";
  return copy(p);
 }
 function record(id,evidence){
  const p=plans.get(id);check(p,"Unknown proposal");
  if(p.state==="recorded")return copy(receipts.find(x=>x.proposal===id));
  check(p.state==="proposed"&&p.decisions.every(x=>x.decision==="accept"),"Every owner must accept");
  check(typeof evidence==="string"&&evidence.trim()&&evidence.length<=500,"Provide a bounded occurrence note");
  const used=new Map();
  for(const i of p.items)used.set(i.resource,(used.get(i.resource)||0)+i.units);
  for(const [rid,n] of used)check(n<=available(resources.get(rid),p.provision),"Capacity changed; recompose");
  for(const [rid,n] of used)spent.set(rid,(spent.get(rid)||0)+n);
  p.state="recorded";
  const receipt={schema:"vrn.puc.v1",id:"receipt-"+id,proposal:id,recipe:p.recipe,items:copy(p.items),evidence:evidence.trim(),evidenceStatus:"SELF_REPORTED_SYNTHETIC",quotedCents:p.quotedCents,settledCents:0,debtCents:0,authority:"NONE",scope:"LOCAL_SIMULATION"};
  receipts.push(receipt);return copy(receipt);
 }
 return Object.freeze({discover,compose,propose,decide,record,inspect:()=>copy({catalog:c,plans:[...plans.values()],receipts,resources:c.resources.map(r=>({...r,used:spent.get(r.id)||0,ordinaryAvailable:available(r,false),provisionAvailable:available(r,true)}))})});
}
const api=Object.freeze({DOMAINS,create});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.VRN=api;
})(globalThis);
