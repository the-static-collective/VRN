"use strict";
const engine=VRN.create(VRN_DEMO),$=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
function btn(text,action,cls="secondary"){const b=el("button",text,cls);b.type="button";b.onclick=action;return b}
const money=n=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
function itemText(i){return i.name+" · "+i.owner+" · "+i.units+" "+i.unit+" · "+(i.terms==="gift"?"Gift":money(i.cents)+" quote")}
function showNetwork(){
 const s=engine.inspect(),host=$("network");host.replaceChildren();
 host.append(el("p","VON composes offers from six resource domains. This catalog is fictional."));
 for(const r of s.resources){const p=el("div",undefined,"item");p.append(el("strong",r.name+" — "+r.owner),el("p",r.ordinaryAvailable+" "+r.unit+" available for ordinary requests · "+r.reserve+" originally protected · "+r.used+" recorded used"));
 for(const o of s.catalog.offers.filter(o=>o.resource===r.id))p.append(el("small",o.domain+" · "+o.name+" · "+(o.provision?"Provision only":o.terms)));host.append(p)}
 const ledger=$("ledger");ledger.replaceChildren();if(!s.receipts.length)ledger.append(el("p","No contributions recorded."));
 for(const r of s.receipts)ledger.append(el("pre",JSON.stringify(r,null,2)));
}
let chosen=null;
function search(q){
 const found=engine.discover(q),host=$("results");host.replaceChildren();
 if(!found.length){host.append(el("h2","No matching intention yet"),el("p","This local prototype uses a small curated catalog, not AI or live discovery. Try one of the examples above."));return}
 for(const r of found){const p=el("section",undefined,"panel");p.append(el("h3",r.name),btn("Find possible paths",()=>showPaths(r.id),""));host.append(p)}
}
function showPaths(id){
 const r=VRN_DEMO.recipes.find(r=>r.id===id),s=engine.compose(id),host=$("results");host.replaceChildren(el("h2",r.name));
 $("agreement").replaceChildren();chosen=null;
 host.append(el("p",s.found+" possible compositions in this catalog. A composition is a proposal, not permission."));
 if(s.truncated)host.append(el("p","Search limit reached; other possibilities may exist.","notice"));
 if(!s.candidates.length){host.append(el("p","No currently feasible path. "+(s.missing.length?"Missing: "+s.missing.join(", "):"Shared capacity or reserve limits prevent this composition.")));return}
 s.candidates.forEach((c,i)=>{const p=el("article",undefined,"panel");p.append(el("h3","Path "+(i+1)+" · "+(c.provision?"Unconditional provision":money(c.quotedCents)+" quoted")));
 for(const t of c.items)p.append(el("p",itemText(t),"item"));
 p.append(btn("Review this path",()=>{try{chosen=engine.propose(c);showAgreement()}catch(e){p.append(el("p",e.message,"notice"))}},""));host.append(p)});
}
function showAgreement(){
 const host=$("agreement");host.replaceChildren();if(!chosen)return;
 const panel=el("section",undefined,"panel");panel.append(el("h2","Independent decisions"),el("p","Role-play each fictional owner's decision. This does not authenticate or contact anyone."));
 for(const d of chosen.decisions){const row=el("div",undefined,"item");row.append(el("strong",d.owner+" · "+d.decision));
 if(d.decision==="pending"&&chosen.state==="proposed"){const controls=el("div",undefined,"row");
 for(const [value,label] of [["accept","Simulate acceptance"],["refuse","Simulate refusal"]])controls.append(btn(label,()=>{try{chosen=engine.decide(chosen.id,d.owner,value);showAgreement()}catch(e){panel.append(el("p",e.message))}}));row.append(controls)}panel.append(row)}
 if(chosen.state==="refused")panel.append(el("p","Refused. No resources consumed, payment due or obligation created. Choose another path if available."));
 else if(chosen.decisions.every(d=>d.decision==="accept")&&chosen.state==="proposed"){
  const label=el("label","What happened? (fictional occurrence note)");label.htmlFor="evidence";const input=el("textarea");input.id="evidence";input.maxLength=500;input.placeholder="Describe the simulated result.";
  panel.append(label,input,btn("Record simulated contribution",()=>{try{const receipt=engine.record(chosen.id,input.value);chosen.state="recorded";showAgreement();showNetwork();host.append(el("p","Receipt "+receipt.id+" saved locally. No money moved."))}catch(e){panel.append(el("p",e.message,"notice"))}},""));
 }else if(chosen.state==="recorded")panel.append(el("p","Recorded locally. Quoted costs remain separate from settlement. No automatic debt or payment."));
 host.append(panel);host.scrollIntoView({block:"nearest"});
}
$("search").onsubmit=e=>{e.preventDefault();search($("intention").value)};
for(const r of VRN_DEMO.recipes)$("recipes").append(btn(r.name,()=>showPaths(r.id)));
$("export").onclick=()=>{const blob=new Blob([JSON.stringify({schema:"vrn.local-session.v1",authority:"NONE",...engine.inspect()},null,2)],{type:"application/json"});const u=URL.createObjectURL(blob);const a=el("a");a.href=u;a.download="vrn-session.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
showNetwork();
