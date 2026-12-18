function lab(){
const A=[],B=[];for(let k=0;k<2;k++)for(let t=2;t<4;t++)for(let m=4;m<6;m++)for(let w=6;w<8;w++){const q=[k,t,m,w];A.push(q);if(t===2&&w===6)B.push(q)}
const present=(q,m)=>q.every(i=>m&(1<<i));
const compatible=(a,b)=>a.slice(1).every(i=>!b.slice(1).includes(i));
const discovery={masks:256,both_local:0,compatible:0,greedy:0,constrained_first:0,serial:0,greedy_missed:0,example:null};
for(let m=0;m<256;m++){const a=A.filter(q=>present(q,m)),b=B.filter(q=>present(q,m));if(a.length&&b.length)discovery.both_local++;const good=a.some(x=>b.some(y=>compatible(x,y)));const greedy=a.length&&b.some(y=>compatible(a[0],y));discovery.compatible+=+good;discovery.greedy+=+!!greedy;discovery.constrained_first+=+!!(b.length&&a.some(x=>compatible(x,b[0])));discovery.serial+=+a.some(x=>b.some(y=>x[2]!==y[2]));if(good&&!greedy){discovery.greedy_missed++;if(!discovery.example)discovery.example={mask:m,first:a[0],compatible_pair:a.flatMap(x=>b.filter(y=>compatible(x,y)).map(y=>[x,y]))[0]}}}
const policies=["guarded","unreserved_material","unlocked_tool","timeout_withdrawal"];
const init=[0,-1,0,0,-1,0];
const holds=(s,i)=>s[i*3]>=1&&s[i*3]<=4;
const tool=(s,i)=>[2,3].includes(s[i*3]);
function moves(s,p){const out=[];for(let i=0;i<2;i++){const j=i*3,o=(1-i)*3,[z,m,e]=s.slice(j,j+3);
 const add=(n,a,b=m,c=e)=>{let t=s.slice();t.splice(j,3,a,b,c);out.push([n+"_"+i,t])};
 if(z===0)for(let r=0;r<2;r++)if(p==="unreserved_material"||!holds(s,1-i)||s[o+1]!==r)add("reserve_"+r,1,r);
 if(z===1){if(p==="unlocked_tool"||!tool(s,1-i))add("dispatch",2);add("mutual_withdraw",5)}
 if(z===2){add("trusted_absence_fence",1);add("physical_occurrence",3,m,e+1)}
 if(z===3)add("verify",4);
 if(p==="timeout_withdrawal"&&(z===2||z===3))add("timeout_withdraw",5);
 }return out}
function audit(s){let v=[];if(holds(s,0)&&holds(s,1)&&s[1]===s[4])v.push("material_overcommitted");if(tool(s,0)&&tool(s,1))v.push("tool_overcommitted");for(let i=0;i<2;i++){const [z,m,e]=s.slice(i*3,i*3+3);if(z===5&&e>0)v.push("occurrence_erased_by_withdrawal");if(z===4&&e!==1)v.push("false_fulfillment");}return [...new Set(v)]}
const execution={};for(const p of policies){const states=[init],paths=new Map([[init.join(),[]]]);let edges=0,unsafe=0,partial=0,complete=0;const witnesses={};for(let i=0;i<states.length;i++){let s=states[i],v=audit(s);if(v.length)unsafe++;if((s[0]===4)!==(s[3]===4))partial++;if(s[0]===4&&s[3]===4)complete++;for(const k of v)if(!witnesses[k])witnesses[k]=paths.get(s.join());for(const [n,t] of moves(s,p)){edges++;if(!paths.has(t.join())){paths.set(t.join(),[...paths.get(s.join()),n]);states.push(t)}}}execution[p]={states:states.length,edges,unsafe,partial,complete,witnesses}}
const depEdges=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(i!==j)depEdges.push([i,j]);
const dependency={graphs:4096,profiles:65536,all_promised:65536,productive:0,blocked:0,partially_productive:0,by_seed_count:Array.from({length:5},()=>({profiles:0,complete:0})),example:null};
const pc=x=>{let n=0;for(;x;x&=x-1)n++;return n};
for(let g=0;g<4096;g++){const req=[0,0,0,0];depEdges.forEach(([i,j],k)=>{if(g&(1<<k))req[i]|=1<<j});for(let seed=0;seed<16;seed++){let live=seed;for(let iter=0;iter<4;iter++){let next=live;for(let i=0;i<4;i++)if((req[i]&live)===req[i])next|=1<<i;live=next}const row=dependency.by_seed_count[pc(seed)];row.profiles++;if(live===15){dependency.productive++;row.complete++}else{dependency.blocked++;if(live)dependency.partially_productive++;if(!dependency.example&&live===0)dependency.example={req,seed,live}}}}
const journal=[];let s=init;for(const e of ["reserve_0_0","reserve_1_1","dispatch_0","trusted_absence_fence_0","dispatch_1","physical_occurrence_1","verify_1","dispatch_0","physical_occurrence_0","verify_0"]){const t=moves(s,"guarded").find(([n])=>n===e);if(!t)throw Error(e);s=t[1];journal.push({sequence:journal.length,event:e,state:s})}
return {discovery,execution,dependency,journal}
}
console.log(JSON.stringify(lab(),null,2));
