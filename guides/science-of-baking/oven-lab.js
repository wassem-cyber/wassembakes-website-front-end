/* Vinegar for your soda: 14 g of 5% vinegar uses up 1 g of baking soda. */
document.querySelectorAll("[data-vin]").forEach(v=>{const i=v.querySelector("input"),o=v.querySelector("[data-vin-out]");
  const set=()=>{const g=Math.max(0,parseFloat(i.value)||0);o.textContent=(Math.round(g*14*10)/10)+" g"};i.addEventListener("input",set);set()});
/* Say it: plays a recording if the button has data-audio, else the browser voice. */
document.querySelectorAll("[data-say]").forEach(b=>b.addEventListener("click",()=>{
  const a=b.getAttribute("data-audio");if(a){new Audio(a).play().catch(()=>{});return}
  try{const u=new SpeechSynthesisUtterance(b.getAttribute("data-say"));u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}));
/* Levers: slide less / right / more, the matching result lights up. */
document.querySelectorAll("[data-lv]").forEach(l=>{const i=l.querySelector("input"),p=l.querySelectorAll(".lv-ends p");
  const set=()=>p.forEach((x,k)=>x.classList.toggle("on",k==+i.value));i.addEventListener("input",set);set()});
/* Shared drawing helpers */
const SB={lerp:(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t)),
 hex(c1,c2,t){const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const a=p(c1),b=p(c2);t=Math.max(0,Math.min(1,t));
  return"#"+a.map((x,i)=>Math.round(x+(b[i]-x)*t).toString(16).padStart(2,"0")).join("")},
 rnd(s){return()=>(s=(s*16807)%2147483647)/2147483647}};

/* Lesson 1: the lever board. Four smooth sliders, one muffin. */
(()=>{const el=document.getElementById("lvb");if(!el)return;
const L={su:"Sugar",st:"Structure",fa:"Fat",le:"Leavener"};
const say={su:["Dry and pale. It'll go stale fast.","Sticky top, dark crust."],st:["Crumbles and sinks.","Gummy and rubbery."],
  fa:["Tough and dry.","Greasy and heavy."],le:["Dense and short.","Shoots up, then sinks."]};
const fix={su:["Add a little sugar.","Use a little less sugar."],st:["Add binder or starch.","Use less binder."],fa:["Add a little fat.","Use less fat."],le:["Add leavener.","Use less leavener."]};
const v={su:50,st:50,fa:50,le:50};
const d=x=>(x-50)/50; /* -1..1 */
/* My gluten-free muffin ranges, % of flour weight (recipe builder benchmarks). 40-60 on the lever = my range. */
const RG={su:[57,72],st:[1,2],fa:[31,41],le:[5,8]};
function pct(k,x){const [lo,hi]=RG[k],p=Math.max(0,lo+(x-40)/20*(hi-lo));return(p<10?Math.round(p*10)/10:Math.round(p))+"%"}
function word(x){return x<20?"Way too little":x<40?"A little low":x<=60?"Just right":x<=80?"A little high":"Way too much"}
function draw(){
  const su=d(v.su),st=d(v.st),fa=d(v.fa),le=d(v.le),R=SB.rnd(5);
  const rise=le<0?1+le*.8:1-Math.max(0,le-.4)*.6, sink=Math.max(0,le-.35)*1.4+Math.max(0,-st-.3)*1.2;
  const h=10+38*rise*(st<-.3?.85:1)*(fa>0?1-fa*.4:1+fa*.25), w=44+fa*12+su*2, top=96, mid=top-h+sink*h*.9;
  const crust=SB.hex(SB.hex("#F2E2BD","#C98A3D",.5+su*.5+(fa>0?fa*.1:0)),"#7A4520",Math.max(0,su-.5)*1.2);
  const crumb=st>.3?SB.hex("#F1DFB8","#D9BE86",(st-.3)/.7):fa<-.3?SB.hex("#F1DFB8","#F7EBD2",(-fa-.3)/.7):"#F1DFB8";
  let s=`<ellipse cx="100" cy="130" rx="70" ry="5" fill="#1A1714" opacity=".08"/>`;
  if(fa>.15)s+=`<ellipse cx="100" cy="129" rx="${52+fa*26}" ry="${4+fa*5}" fill="#E9B949" opacity="${Math.min(.9,(fa-.15)*1.3)}"/>`;
  s+=`<path d="M66 128 L58 ${top} L142 ${top} L134 128 Z" fill="#F4F1EA" stroke="#1A1714" stroke-width="1.5"/>`;
  for(let i=-3;i<=3;i++)s+=`<line x1="${100+i*12}" y1="${top}" x2="${100+i*9.6}" y2="128" stroke="#1A1714" stroke-width=".7" opacity=".45"/>`;
  const dome=`M${100-w} ${top+1} C${100-w} ${top-h*.95},${100-w*.42} ${mid},100 ${mid} C${100+w*.42} ${mid},${100+w} ${top-h*.95},${100+w} ${top+1} Z`;
  s+=`<path d="${dome}" fill="${crumb}"/><path d="${dome}" fill="none" stroke="${crust}" stroke-width="7"/><path d="${dome}" fill="none" stroke="#1A1714" stroke-width="1.5"/>`;
  if(st>.3)s+=`<path d="M${100-w*.65} ${top-3} Q100 ${top-9} ${100+w*.65} ${top-3}" stroke="#A8864E" stroke-width="${3+st*4}" fill="none" opacity=".75"/>`;
  if(fa<-.15||su<-.5)s+=`<path d="M84 ${mid+5} l7 5 l5 -4 l7 6 M108 ${mid+4} l6 6 l7 -3 M70 ${mid+14} l6 3 l4 -3 M120 ${mid+13} l5 4 l6 -2" stroke="#6B3F1D" stroke-width="1.6" fill="none" opacity="${Math.min(1,(Math.max(-fa,-su)-.15)*2)}"/>`;
  if(fa>.2||su>.5)s+=`<ellipse cx="88" cy="${mid+7}" rx="${12+Math.max(0,fa)*8}" ry="3" fill="#fff" opacity="${Math.min(.8,Math.max(fa,su)-.15)}"/>`;
  if(st<-.3)for(let i=0;i<6;i++)s+=`<rect x="${56+i*16+R()*6}" y="${124+R()*6}" width="${3+R()*3}" height="${3+R()*2}" fill="${crumb}" stroke="#7A4A22" stroke-width=".6" opacity="${Math.min(1,(-st-.3)*2)}"/>`;
  if(le<-.3){/* tight crumb dots */for(let i=0;i<8;i++)s+=`<circle cx="${80+R()*40}" cy="${top-4-R()*h*.5}" r=".9" fill="#A8864E"/>`}
  return`<svg viewBox="36 30 128 106" role="img" aria-label="The muffin your levers make">${s}</svg>`;
}
function render(){
  const bad=Object.keys(v).map(k=>[k,d(v[k])]).filter(([k,x])=>Math.abs(x)>.2).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
  el.querySelector("[data-lv-pic]").innerHTML=draw();
  const V=el.querySelector("[data-lv-v]"),M=el.querySelector("[data-lv-m]"),res=el.querySelector(".lvb-res");
  if(!bad.length){V.textContent="Fixed! Tall dome, soft crumb.";M.textContent="All 4 levers in range.";res.className="lvb-res ok"}
  else{const [k,x]=bad[0],i=x<0?0:1;V.textContent=say[k][i];M.textContent="Fix: "+fix[k][i]+" Aim for "+RG[k][0]+" to "+RG[k][1]+"%."+(bad[1]?" Then check the "+L[bad[1][0]].toLowerCase()+".":"");res.className="lvb-res"+(Math.abs(x)>.6?" far":"")}
  el.querySelectorAll("[data-lv]").forEach(r=>{const k=r.dataset.lv;r.querySelector("output").textContent=pct(k,v[k])+" \u00b7 "+word(v[k])});
}
el.querySelectorAll("[data-lv]").forEach(r=>{const i=r.querySelector("input");i.addEventListener("input",()=>{v[r.dataset.lv]=+i.value;el.querySelector("[data-lv-hint]").hidden=true;render()})});
/* Start broken. Each "new muffin" breaks 2 or 3 levers. */
const BROKEN=[{su:22,st:50,fa:82,le:50},{su:50,st:18,fa:50,le:88},{su:80,st:72,fa:30,le:50},{su:30,st:50,fa:50,le:15},{su:50,st:85,fa:18,le:70}];
let bi=0;function breakIt(){const b=BROKEN[bi++%BROKEN.length];Object.keys(v).forEach(k=>v[k]=b[k]);el.querySelectorAll("[data-lv]").forEach(r=>r.querySelector("input").value=v[r.dataset.lv]);render()}
breakIt();
})();

/* Lesson 3: fizz it. 1 tsp soda stays the same. Pick an acid, slide in how much, see how much soda it uses.
   per = g of that ingredient to use up 1 g of baking soda (approximate). d = g per tsp. */
(()=>{const el=document.getElementById("fz");if(!el)return;
const A=[
 {n:"Vinegar 5%",per:14,d:5,m:"Fast. No taste once baked."},
 {n:"Lemon juice",per:14,d:5,m:"Fast. A little lemon flavor."},
 {n:"Cream of tartar",per:2.2,d:3,m:"Strong. A little goes a long way."},
 {n:"Yogurt, buttermilk",per:100,d:5,m:"Medium. Adds tang and moisture."},
 {n:"Natural cocoa",per:25,d:1.8,m:"Slow. Dutch cocoa has no acid."},
 {n:"Applesauce",per:100,d:5,m:"Weak. Mostly adds moisture."},
 {n:"Brown sugar",per:170,d:4.2,m:"Very weak. Mostly adds color."},
 {n:"Maple syrup",per:0,d:6.6,m:"Almost no acid. It browns, it doesn't lift."}];
const SODA=4.8;let ai=0,F=0,E=0,tF=0,tE=0,kick=0,last=0,bub=[];
const AM=[0,.25,.5,.75,1,1.5,2,3,4.5,6,9,12,15,18,24,36,48,72,96,144,192,240,288,384];
const near=(t,n)=>AM.concat(n?[Math.round(n*4)/4]:[]).reduce((b,x)=>Math.abs(x-t)<Math.abs(b-t)?x:b,0);
const fr=x=>{const r=Math.round(x*4)/4,w=Math.floor(r),q=r-w,f=q===.25?"\u00bc":q===.5?"\u00bd":q===.75?"\u00be":"";return(w?w:"")+(w&&f?" ":"")+(f||(w?"":"0"))};
const fmt=t=>t<=0?"None":t<2.9?fr(Math.max(.25,t))+" tsp":(t<11.9||(t<47.9&&Math.abs(t/12-Math.round(t/12))>.1))?fr(t/3)+" Tbsp":fr(t/48)+(t/48>1.1?" cups":" cup");
el.innerHTML=`<div class="tl-card fz-card">
 <div class="fz-top"><canvas width="360" height="390" aria-label="Baking soda fizzing with the acid you add"></canvas>
  <div class="fz-read"><p class="tl-v" data-fz-v></p><p class="tl-m" data-fz-m></p><div class="fz-gauge"><b data-fz-g></b></div><p class="fz-gl" data-fz-gl></p></div></div>
 <div class="fz-ctl"><p class="fz-l">Baking soda: <span class="fz-amt">1 tsp</span></p>
 <p class="fz-l">Acid</p><div class="fz-acids" data-fz-a>${A.map((a,i)=>`<button type="button" data-i="${i}"${i===ai?' class="on"':''}>${a.n}</button>`).join("")}</div>
 <p class="fz-l">How much: <span class="fz-amt" data-fz-amt></span></p><input type="range" min="0" max="100" value="0" data-fz-r aria-label="How much acid"><div class="fz-tk"><span>&#9650; uses all the soda</span></div>
 <p class="fz-l">Soda used vs acid added</p><svg class="fz-gr" viewBox="0 0 360 266" data-fz-gr role="img" aria-label="Graph: percent of 1 tsp baking soda used as you add each acid"></svg>
 <p class="fz-note" data-fz-note></p></div></div>`;
const cv=el.querySelector("canvas"),c=cv.getContext("2d"),$=q=>el.querySelector(q);
function need(a){return a.per?a.per*SODA/a.d:48}
function upd(){const a=A[ai],n=need(a),t=near(+$("[data-fz-r]").value/50*n,a.per&&n),f=a.per?Math.min(1,t/(Math.round(n*4)/4)):0,ex=a.per?t/(Math.round(n*4)/4)-1:0;let v,m;
  if(t<=0){v="No acid, no gas.";m="Soda alone tastes soapy."}
  else if(!a.per){v="No fizz.";m="Maple has almost no acid."}
  else if(f<.5){v="A little fizz.";m="Most of the soda is left. Soapy taste, dark spots."}
  else if(f<.95){v="Almost.";m="Some soda is left over."}
  else if(ex<=.5){v="All the soda is used.";m="Full lift. Clean taste."}
  else{v="Extra acid.";m="No more lift. Tangier and paler."}
  $("[data-fz-v]").textContent=v;$("[data-fz-m]").textContent=m;$("[data-fz-amt]").textContent=fmt(t);
  $("[data-fz-g]").style.width=f*100+"%";$("[data-fz-g]").style.background=ex>.5?"#C2410C":"#2F7D32";
  $("[data-fz-gl]").textContent=Math.round(f*100)+"% of the soda used";
  $("[data-fz-note]").innerHTML=a.per?`${a.m} To use all 1 tsp soda: <b>${fmt(Math.round(n*4)/4)}</b>.`:a.m;
  graph(t);tF=f;tE=Math.max(0,ex);kick=Math.min(1.5,kick+Math.max(0,f-last)*2);last=f}
$("[data-fz-r]").addEventListener("input",upd);
$("[data-fz-a]").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;ai=+b.dataset.i;el.querySelectorAll("[data-fz-a] button").forEach(x=>x.classList.toggle("on",x===b));$("[data-fz-r]").value=0;last=0;upd()});
let on=true,prev=0;new IntersectionObserver(es=>{on=es[0].isIntersecting;if(on)requestAnimationFrame(loop)}).observe(el);
function loop(ts){const dt=prev?Math.min(50,ts-prev):16;prev=ts;F+=(tF-F)*Math.min(1,dt/400);E+=(tE-E)*Math.min(1,dt/400);kick*=Math.pow(.5,dt/700);
  const L=60,R=300,B=340;c.clearRect(0,0,360,390);
  const shape=()=>{c.beginPath();c.moveTo(L,40);c.lineTo(L,B);c.quadraticCurveTo(L,B+14,L+14,B+14);c.lineTo(R-14,B+14);c.quadraticCurveTo(R,B+14,R,B);c.lineTo(R,40)};
  c.fillStyle="#fff";shape();c.fill();
  const lt=B-20-110*Math.min(1.6,F+E);c.fillStyle="#FFE9B8";c.fillRect(L+3,lt,R-L-6,B+11-lt);
  const foam=F*120;if(foam>3){c.fillStyle="#fff";c.fillRect(L+3,lt-foam,R-L-6,foam);c.strokeStyle="#E2D6BF";c.lineWidth=2;for(let i=0;i<11;i++){const x=L+18+i*22,r=11+(i*5)%6;c.beginPath();c.arc(x,lt-foam,r+Math.sin(ts/350+i)*2,0,7);c.fill();c.stroke()}}
  const pile=Math.max(0,1-F)*36;if(pile>1){c.fillStyle="#F4F1EA";c.strokeStyle="#BDB3A2";c.lineWidth=2;c.beginPath();c.moveTo(L+60,B+11);c.quadraticCurveTo(180,B+11-pile*2,R-60,B+11);c.fill();c.stroke()}
  const rate=(F*.5+kick)*14;for(let k=0;k<rate*dt/60;k++)bub.push({x:L+20+Math.random()*(R-L-40),y:B,r:2+Math.random()*6,v:.8+Math.random()*2});
  c.strokeStyle="#C9A86A";c.lineWidth=2;c.fillStyle="rgba(255,255,255,.85)";bub=bub.filter(b=>{b.y-=b.v*dt/16;b.x+=Math.sin(b.y/12)*.4;if(b.y<lt-foam+6)return false;c.beginPath();c.arc(b.x,b.y,b.r,0,7);c.fill();c.stroke();return true});
  c.strokeStyle="#1A1714";c.lineWidth=5;shape();c.stroke();
  c.fillStyle="#1A1714";c.font="700 30px Inter Tight,sans-serif";c.textAlign="center";c.fillText(Math.round(Math.min(1,F)*100)+"% soda used",180,384);
  if(on)requestAnimationFrame(loop);else prev=0}
const GX0=52,GX1=344,GY0=214,GY1=66,LMIN=Math.log(.25),LMAX=Math.log(384);
const gx=t=>GX0+(Math.log(Math.max(.25,t))-LMIN)/(LMAX-LMIN)*(GX1-GX0),gy=p=>GY0-p/100*(GY0-GY1);
const tx=x=>Math.exp(LMIN+(x-GX0)/(GX1-GX0)*(LMAX-LMIN));
const GROUP=[{ix:[2],lab:"Cream of tartar",r:0,lx:157,an:"middle",lk:157},{ix:[0,1],lab:"Vinegar, lemon",r:1,lx:211,an:"middle",lk:211},{ix:[4],lab:"Cocoa",r:0,lx:258,an:"middle",lk:258},{ix:[3,5],lab:"Yogurt, applesauce",r:1,lx:344,an:"end",lk:296},{ix:[6],lab:"Brown sugar",r:0,lx:344,an:"end",lk:326},{ix:[7],lab:"Maple"}];
function graph(t){const sv=$("[data-fz-gr]"),ns="http://www.w3.org/2000/svg";let h="";
 for(const p of [0,50,100])h+=`<line x1="${GX0}" x2="${GX1}" y1="${gy(p)}" y2="${gy(p)}" class="gr-grid"/><text x="${GX0-6}" y="${gy(p)+4}" text-anchor="end" class="gr-ax">${p}%</text>`;
 for(const [v,l] of [[.25,"\u00bc tsp"],[1,"1 tsp"],[3,"1 Tbsp"],[12,"\u00bc cup"],[48,"1 cup"],[192,"4 cups"]])h+=`<line x1="${gx(v)}" x2="${gx(v)}" y1="${GY0}" y2="${GY0+4}" class="gr-tk"/><text x="${gx(v)}" y="${GY0+17}" text-anchor="middle" class="gr-ax">${l}</text>`;
 h+=`<text x="${(GX0+GX1)/2}" y="${GY0+38}" text-anchor="middle" class="gr-at">Acid added (log scale)</text><text transform="translate(12 ${(GY0+GY1)/2}) rotate(-90)" text-anchor="middle" class="gr-at">Soda used</text>`;
 let row=0;GROUP.forEach(G=>{const a=A[G.ix[0]],sel=G.ix.includes(ai),cls=sel?"gr-l on":"gr-l";
  if(!a.per){h+=`<path d="M${GX0} ${gy(0)}H${GX1}" class="${cls}"/><text x="${GX1}" y="${gy(0)-6}" text-anchor="end" class="gr-lb${sel?" on":""}">${G.lab}: no lift</text>`;return}
  const n=need(a);let d="";for(let k=0;k<=40;k++){const x=Math.exp(LMIN+(Math.log(n)-LMIN)*k/40);d+=(k?"L":"M")+gx(x).toFixed(1)+" "+gy(x/n*100).toFixed(1)}d+="H"+GX1;
  const ly=30+G.r*16;
  h+=`<path d="${d}" class="${cls}"/><line x1="${gx(n)}" x2="${G.lk}" y1="${gy(100)-4}" y2="${ly+4}" class="gr-ld"/><circle cx="${gx(n)}" cy="${gy(100)}" r="3.5" class="gr-k${sel?" on":""}"/><text x="${G.lx}" y="${ly}" text-anchor="${G.an}" class="gr-lb${sel?" on":""}">${G.lab}</text>`});
 const a=A[ai],n=need(a),p=a.per?Math.min(100,t/(Math.round(n*4)/4)*100):0;
 if(t>0)h+=`<line x1="${gx(t)}" x2="${gx(t)}" y1="${GY0}" y2="${gy(p)}" class="gr-g"/><circle cx="${gx(t)}" cy="${gy(p)}" r="7" class="gr-d"/>`;
 sv.innerHTML=h}
(()=>{const sv=$("[data-fz-gr]");let drag=false;const set=e=>{const r=sv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*360;if(x<GX0-10||x>GX1+10)return;
 const a=A[ai],n=need(a),t=tx(Math.max(GX0,Math.min(GX1,x)));$("[data-fz-r]").value=Math.max(0,Math.min(100,Math.round(t/n*50)));upd()};
 sv.addEventListener("pointerdown",e=>{drag=true;sv.setPointerCapture(e.pointerId);set(e)});sv.addEventListener("pointermove",e=>{if(drag)set(e)});sv.addEventListener("pointerup",()=>drag=false)})();
upd();requestAnimationFrame(loop);
})();

/* Lesson 2: stir the bowl. Stir with your finger; a pull test shows what the stirring built.
   Wheat: stirring builds gluten, the dough stretches further. Gluten-free: stirring only clears clumps; the rest builds the hold. */
(()=>{const el=document.getElementById("mix");if(!el)return;
el.innerHTML=`<div class="tl-card mx">
 <div class="mx-top"><div class="tl-seg" role="group" aria-label="Flour"><button type="button" data-f="wheat" class="on">Wheat flour</button><button type="button" data-f="gf">Gluten-free</button></div><span class="mx-time" data-mx-t>0 min</span></div>
 <div class="mx-stage"><div class="mx-bowl"><canvas width="440" height="440" aria-label="Mixing bowl. Stir it with your finger or mouse."></canvas><p class="mx-hint" data-mx-hint>Stir me &#8635;</p></div>
  <div class="mx-pull"><canvas width="600" height="170" aria-label="Pull test"></canvas></div></div>
 <div class="mx-out"><p class="tl-v" data-mx-v></p><p class="tl-m" data-mx-m></p></div>
 <div class="mx-btns"><button type="button" class="mx-hold" data-mx-hold>Hold to mix</button><button type="button" class="mx-rest" data-mx-rest hidden>Rest 20 min</button><button type="button" class="mx-reset" data-mx-reset>Start over</button></div>
</div>`;
const bc=el.querySelector(".mx-bowl canvas"),pc=el.querySelector(".mx-pull canvas"),b=bc.getContext("2d"),p=pc.getContext("2d");
let flour="wheat",mix=0,rest=0,resting=false,phase=0,last=null,holding=false,seen=false,tPull=0,spoon={x:220,y:150};
const R=(s=>()=>(s=(s*16807)%2147483647)/2147483647);
const MAXMIN=10; /* mix 0..1 = 0..10 min */
function stir(da){const add=Math.abs(da)/(2*Math.PI)*0.035;mix=Math.min(1,mix+add);phase+=da;if(!seen){seen=true;el.querySelector("[data-mx-hint]").hidden=true}}
/* pointer stirring */
bc.addEventListener("pointerdown",e=>{bc.setPointerCapture(e.pointerId);last=ang(e)});
bc.addEventListener("pointermove",e=>{const r=bc.getBoundingClientRect();spoon={x:(e.clientX-r.left)/r.width*440,y:(e.clientY-r.top)/r.height*440};
  if(last===null)return;const a=ang(e);let d=a-last;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;stir(d);last=a});
["pointerup","pointercancel","pointerleave"].forEach(t=>bc.addEventListener(t,()=>last=null));
function ang(e){const r=bc.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)}
const hold=el.querySelector("[data-mx-hold]");
["pointerdown"].forEach(t=>hold.addEventListener(t,e=>{e.preventDefault();holding=true}));
["pointerup","pointerleave","pointercancel"].forEach(t=>hold.addEventListener(t,()=>holding=false));
hold.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();holding=true}});hold.addEventListener("keyup",()=>holding=false);
el.querySelector("[data-mx-rest]").addEventListener("click",()=>{if(rest<1)resting=true});
el.querySelector("[data-mx-reset]").addEventListener("click",()=>{mix=0;rest=0;resting=false;text()});
el.querySelectorAll("[data-f]").forEach(x=>x.addEventListener("click",()=>{flour=x.dataset.f;mix=0;rest=0;resting=false;el.querySelectorAll("[data-f]").forEach(y=>y.classList.toggle("on",y===x));text()}));

function drawBowl(){const c=b,W=440,cx=220,cy=220;c.clearRect(0,0,W,W);
  /* bowl */
  c.fillStyle="#1A171412";c.beginPath();c.ellipse(cx+6,cy+10,200,200,0,0,7);c.fill();
  c.fillStyle="#F4F1EA";c.strokeStyle="#1A1714";c.lineWidth=4;c.beginPath();c.arc(cx,cy,200,0,7);c.fill();c.stroke();
  c.fillStyle="#E4DCCB";c.beginPath();c.arc(cx,cy,176,0,7);c.fill();
  /* batter */
  const gf=flour==="gf",smooth=Math.min(1,mix*6);
  const base=gf?SB.hex("#EFE3C6","#E9DCC0",rest):SB.hex("#EAD6AA","#E2C88F",mix);
  c.save();c.beginPath();c.arc(cx,cy,166,0,7);c.clip();c.fillStyle=base;c.fillRect(0,0,W,W);
  /* swirl */
  c.lineCap="round";
  for(let k=0;k<5;k++){c.beginPath();for(let t=0;t<=1;t+=.02){const rr=20+t*140,a=phase*.6+k*1.256+t*4.2;const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;t?c.lineTo(x,y):c.moveTo(x,y)}
    c.strokeStyle=gf?"#D7C6A0":"#CDAE70";c.globalAlpha=.35;c.lineWidth=6;c.stroke()}
  c.globalAlpha=1;
  /* gluten strands (wheat): more, thicker, glossier as you mix */
  if(!gf&&mix>.05){const n=Math.round(4+mix*40),rnd=R(7);c.strokeStyle="#A87632";
    for(let i=0;i<n;i++){const r0=30+rnd()*120,a0=rnd()*6.28+phase*.6,len=.6+rnd()*1.6;c.beginPath();
      for(let t=0;t<=1;t+=.1){const rr=r0+Math.sin(t*3)*12,a=a0+t*len;const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;t?c.lineTo(x,y):c.moveTo(x,y)}
      c.globalAlpha=Math.min(.85,.2+mix*.7);c.lineWidth=1+mix*3.5;c.stroke()}
    c.globalAlpha=Math.min(.5,mix*.6);c.fillStyle="#fff";c.beginPath();c.ellipse(cx-50,cy-60,60*mix+10,14,-.5,0,7);c.fill();c.globalAlpha=1}
  /* dry flour clumps: stirred away */
  const rc=R(3),clumps=Math.round(26*(1-smooth));
  for(let i=0;i<clumps;i++){const a=rc()*6.28+phase*.6,rr=20+rc()*135,s=5+rc()*9;c.fillStyle="#FBF7EE";c.strokeStyle="#CBB993";c.lineWidth=1.5;
    c.beginPath();c.arc(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,s,0,7);c.fill();c.stroke()}
  /* gluten-free resting: starch grains swell and go clear */
  if(gf){const rg=R(11);for(let i=0;i<60;i++){const a=rg()*6.28+phase*.6,rr=10+rg()*150,s=2+rg()*2+rest*5;
    c.fillStyle=SB.hex("#FFFDF7","#E9D9B4",rest);c.globalAlpha=.9-rest*.5;c.beginPath();c.arc(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,s,0,7);c.fill()}c.globalAlpha=1}
  c.restore();
  /* spoon */
  const sx=Math.max(60,Math.min(380,spoon.x)),sy=Math.max(60,Math.min(380,spoon.y)),ra=Math.atan2(sy-cy,sx-cx);
  c.save();c.translate(sx,sy);c.rotate(ra);c.fillStyle="#C9A26B";c.strokeStyle="#1A1714";c.lineWidth=3;
  c.beginPath();c.ellipse(0,0,26,18,0,0,7);c.fill();c.stroke();c.fillRect(24,-6,200,12);c.strokeRect(24,-6,200,12);c.restore();
}
/* pull test: two pieces pulled apart; the strand holds until it reaches what the dough can take */
function drawPull(dt){const c=p,W=600,H=170,cx=300,y=95;c.clearRect(0,0,W,H);tPull=(tPull+dt/2600)%1;
  const gf=flour==="gf",ready=mix>=.05;
  const hold=gf?(ready?30+rest*330:8):(10+Math.pow(mix,.8)*380);
  const pull=Math.min(1,tPull/.7)*400,d=Math.min(pull,hold),torn=pull>hold;
  const off=torn?Math.min(pull,hold+60):d,lx=cx-30-off/2,rx=cx+30+off/2;
  const col=gf?SB.hex("#EFE3C6","#E3D2AE",rest):SB.hex("#EAD6AA","#DDBF83",mix);
  c.lineWidth=3;c.strokeStyle="#1A1714";c.fillStyle=col;
  if(!torn&&d>2){const th=Math.max(2.5,34-d*.075);c.beginPath();c.moveTo(lx,y-th);c.quadraticCurveTo(cx,y-th*.3,rx,y-th);c.lineTo(rx,y+th);c.quadraticCurveTo(cx,y+th*.3,lx,y+th);c.closePath();
    c.globalAlpha=!gf&&mix>.6?.7:1;c.fill();c.globalAlpha=1;c.stroke()}
  if(torn){const e=Math.min(34,hold*.25+8);[[lx,1],[rx,-1]].forEach(([x,s])=>{c.beginPath();c.moveTo(x,y-20);for(let k=0;k<=5;k++)c.lineTo(x+s*(e+(k%2?-7:5)),y-20+k*8);c.lineTo(x,y+20);c.closePath();c.fill();c.stroke()});
    if(gf&&!ready){c.fillStyle="#FBF7EE";for(let k=0;k<7;k++){c.beginPath();c.arc(cx-30+k*10,y+30+(k%3)*8,4,0,7);c.fill();c.stroke()}}}
  [lx,rx].forEach((x,i)=>{c.beginPath();c.ellipse(x+(i?32:-32),y,40,36,0,0,7);c.fill();c.stroke()});
  const lab=torn?(gf&&!ready?"Crumbles":"Tears"):(pull>=399?"Stretches":"");
  if(lab){c.fillStyle=torn?"#C2410C":"#2F7D32";c.font="700 26px system-ui,sans-serif";c.textAlign="center";c.fillText(lab,cx,32)}
  c.fillStyle="#6B6259";c.font="600 18px system-ui,sans-serif";c.textAlign="left";c.fillText("PULL TEST",10,H-10);
}
function text(){let v,m;const t=mix*MAXMIN;
  if(flour==="wheat"){if(t<.5){v="Lumpy.";m="Dry flour pockets."}
    else if(t<=1.5){v="Muffin batter.";m="A few strands. Stop here for tender."}
    else if(t<=3){v="Cookie dough.";m="More strands, more chew."}
    else if(t<7){v="Tough muffin.";m="Too strong for tender bakes."}
    else{v="Bread dough.";m="A strong net that holds gas."}}
  else{if(t<.5){v="Clumps.";m="Mix on low, scrape the bowl."}
    else if(rest<.05){v="Smooth.";m="Mixing more won't toughen it. Now rest it."}
    else if(rest<1){v="Resting...";m="Starch and binder drink the water."}
    else{v="Ready.";m="Resting made it hold together."}}
  el.querySelector("[data-mx-v]").textContent=v;el.querySelector("[data-mx-m]").textContent=m;
  el.querySelector("[data-mx-t]").textContent=(Math.round(t*2)/2)+" min"+(flour==="gf"&&rest>0?" + "+Math.round(rest*20)+" min rest":"");
  const rb=el.querySelector("[data-mx-rest]");rb.hidden=!(flour==="gf"&&t>=.5&&rest<1)}
let on=true,prev=0;new IntersectionObserver(es=>{on=es[0].isIntersecting;if(on)requestAnimationFrame(loop)}).observe(el);
function loop(ts){const dt=prev?Math.min(60,ts-prev):16;prev=ts;
  if(holding){stir(dt/1000*5);const a=phase*.6;spoon={x:220+Math.cos(a)*110,y:220+Math.sin(a)*110}}
  if(resting){rest=Math.min(1,rest+dt/2500);if(rest>=1)resting=false}
  drawBowl();drawPull(dt);text();if(on)requestAnimationFrame(loop);else prev=0}
text();drawBowl();drawPull(16);
})();

/* Lesson 4: brown it. Sugar, pH and oven heat move the crust color. */
(()=>{const el=document.getElementById("brn");if(!el)return;
let sweet="white",flour="gf",ph=50,oven=350;
el.innerHTML=`<div class="tl-card"><div class="tl-res"><div data-bn-pic></div><div><p class="tl-v" data-bn-v></p><p class="tl-m" data-bn-m></p></div></div>
 <div class="tl-ctl">
  <div class="tl-seg" role="group" aria-label="Sweetener"><button type="button" data-s="white" class="on">White sugar</button><button type="button" data-s="maple">Maple</button></div>
  <div class="tl-seg" role="group" aria-label="Flour"><button type="button" data-fl="gf" class="on">Gluten-free</button><button type="button" data-fl="wheat">Wheat</button></div>
  <label for="bn-ph">Acid or soda <output data-bn-ph></output></label><input id="bn-ph" type="range" min="0" max="100" step="1" value="50">
  <div class="tl-ticks"><span>More vinegar</span><span>More soda</span></div>
  <label for="bn-o">Oven <output data-bn-o></output></label><input id="bn-o" type="range" min="325" max="400" step="5" value="350">
  <div class="tl-ticks"><span>325&deg;F</span><span>400&deg;F</span></div>
 </div></div>`;
function render(){
  const score=.28+(oven-325)/75*.42+(sweet==="maple"?.14:0)+(flour==="wheat"?.12:0)+(ph-50)/50*.16;
  const c=score<.5?SB.hex("#F3E6C4","#E0B46E",score/.5):score<.85?SB.hex("#E0B46E","#A9662C",(score-.5)/.35):SB.hex("#A9662C","#4E2C14",(score-.85)/.3);
  let v,m;
  if(score<.35){v="Pale.";m="Barely any browning. Flat flavor."}
  else if(score<.55){v="Light golden.";m="Good for a vanilla cake."}
  else if(score<.85){v="Deep golden.";m="Toasty and full of flavor. This is the one."}
  else if(score<1){v="Dark.";m="Rich, starting to turn bitter at the edges."}
  else{v="Too dark. Bitter.";m=ph>70?"Too much soda: dark, soapy, metallic.":"Turn the oven down or pull back the sugar."}
  const R=SB.rnd(3);let spots="";for(let i=0;i<14;i++)spots+=`<circle cx="${(62+R()*76).toFixed(1)}" cy="${(52+R()*30).toFixed(1)}" r="${(1+R()*2).toFixed(1)}" fill="${SB.hex(c,"#3A2010",.35)}" opacity=".6"/>`;
  el.querySelector("[data-bn-pic]").innerHTML=`<svg viewBox="30 24 140 86" role="img" aria-label="Cookie color"><ellipse cx="100" cy="74" rx="56" ry="24" fill="#1A1714" opacity=".08"/><ellipse cx="100" cy="68" rx="54" ry="24" fill="${SB.hex(c,"#1A1714",.12)}"/><ellipse cx="100" cy="64" rx="54" ry="24" fill="${c}" stroke="#1A1714" stroke-width="1.5"/><ellipse cx="100" cy="64" rx="34" ry="13" fill="${SB.hex(c,"#FFF5E0",.25)}" opacity=".7"/>${spots}</svg>`;
  el.querySelector("[data-bn-v]").textContent=v;el.querySelector("[data-bn-m]").textContent=m;
  el.querySelector("[data-bn-ph]").textContent=ph<35?"More acid, slower":ph>65?"Higher pH, faster":"Balanced";
  el.querySelector("[data-bn-o]").innerHTML=oven+"&deg;F";
}
el.querySelector("#bn-ph").addEventListener("input",e=>{ph=+e.target.value;render()});
el.querySelector("#bn-o").addEventListener("input",e=>{oven=+e.target.value;render()});
el.querySelectorAll("[data-s]").forEach(b=>b.addEventListener("click",()=>{sweet=b.dataset.s;el.querySelectorAll("[data-s]").forEach(x=>x.classList.toggle("on",x===b));render()}));
el.querySelectorAll("[data-fl]").forEach(b=>b.addEventListener("click",()=>{flour=b.dataset.fl;el.querySelectorAll("[data-fl]").forEach(x=>x.classList.toggle("on",x===b));render()}));
render();
})();

/* The science of baking: inside the oven. A gluten-free muffin at 375F, slide the time, watch crust and center. */
(()=>{
const el=document.getElementById("io");if(!el)return;
const MAX=28;
const center=t=>Math.min(210,Math.round(70+150*(1-Math.exp(-t/9))));
const crust=t=>Math.round(t<5?70+142*t/5:t<9?212:212+130*(1-Math.exp(-(t-9)/7)));
const lerp=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
function hex(c1,c2,t){const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const a=p(c1),b=p(c2);
  return"#"+a.map((x,i)=>Math.round(lerp(x,b[i],t)).toString(16).padStart(2,"0")).join("")}
function crustNote(c){return c<212?"Heating up":c<=213?"Held at 212&deg;F by water":c<300?"Drying out":c<320?"Browning":"Caramelizing"}
function centerNote(c){return c<140?"Still batter":c<180?"Gas expands":c<205?"Set, still gummy":"Done"}
function verdict(t,ce,cr){
  if(t>=26)return["over","Over. It's drying out.","Done at 205&deg;F. Every extra minute dries the crumb."];
  if(ce>=205)return["ok","Done. Take it out.","Center 205 to 210&deg;F. Golden outside, set inside."];
  if(ce>=180&&cr>=300)return["","Golden, but not done.","The top looks ready. The center isn't. Take it out now and it sinks."];
  if(ce>=180)return["","Set, but gummy.","The rise has stopped. Starch still needs heat to firm up."];
  if(ce>=140)return["","Rising.","Every bubble grows as it heats. Baking powder gives its second burst."];
  if(cr>=212)return["","The crust is stuck at 212&deg;F.","Water on the surface boils off first. Only a dry crust can brown."];
  return["","Heating up.","The outside heats first. The center is still cold batter."];
}
function rnd(s){return()=>(s=(s*16807)%2147483647)/2147483647}
function draw(t,ce,cr){
  const rise=Math.max(0,Math.min(1,(Math.min(ce,180)-90)/90)), dry=Math.max(0,(t-24)/4);
  const crustC=cr<212?"#EFDDB4":cr<300?hex("#EFDDB4","#E2BE84",(cr-212)/88):hex("#E2BE84",t>=26?"#8F5A2A":"#B97A38",(cr-300)/30);
  const raw="#E4CFA0", set="#F4E6C6", inner=ce<140?raw:ce<205?hex(raw,"#EADAB2",(ce-140)/65):hex("#EADAB2",set,(ce-205)/5);
  const base=128, top=96, dh=8+34*rise, mid=top-dh, w=48+4*rise, R=rnd(11);
  const cup=`<path d="M64 ${base} L56 ${top} L144 ${top} L136 ${base} Z" fill="#F4F1EA" stroke="#1A1714" stroke-width="1.5"/>`+
    [-3,-2,-1,0,1,2,3].map(i=>`<line x1="${100+i*12}" y1="${top}" x2="${100+i*10}" y2="${base}" stroke="#1A1714" stroke-width=".7" opacity=".45"/>`).join("");
  const dome=`M${100-w} ${top+1} C${100-w} ${top-dh*.95},${100-w*.42} ${mid},100 ${mid} C${100+w*.42} ${mid},${100+w} ${top-dh*.95},${100+w} ${top+1} Z`;
  const body=`M60 ${base-2} L54 ${top} ${dome.slice(1)} L140 ${top} L136 ${base-2} Z`;
  let holes="";const n=ce<100?0:Math.round(Math.min(1,(ce-100)/80)*26);
  for(let i=0;i<26;i++){const x=lerp(64,136,R()),y=lerp(mid+8,base-6,R()),r=(1+R()*2.2)*(.5+.5*rise);if(i<n)holes+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r*.75).toFixed(1)}" fill="#C9A066" opacity=".6"/>`}
  const gum=ce>=180&&ce<205?`<ellipse cx="100" cy="${(top+base)/2-6}" rx="${26-14*(ce-180)/25}" ry="${12-6*(ce-180)/25}" fill="#C9AE78" opacity=".75"/>`:"";
  const wet=ce<180?`<ellipse cx="100" cy="${(top+base)/2-4}" rx="${30-12*Math.max(0,(ce-140)/40)}" ry="15" fill="${raw}" opacity=".9"/><ellipse cx="92" cy="${(top+base)/2-9}" rx="8" ry="2.4" fill="#fff" opacity=".45"/>`:"";
  const steam=cr>=205&&cr<300?[0,1,2].map(i=>`<path d="M${82+i*18} ${mid-6} q-5 -7 0 -13 q5 -6 0 -12" stroke="#1A1714" stroke-width="1.2" fill="none" opacity="${(.45-dry*.3).toFixed(2)}"/>`).join(""):"";
  const cracks=dry>0?`<path d="M82 ${mid+5} l7 5 l5 -4 l7 6 M108 ${mid+4} l6 6 l7 -3" stroke="#5A3418" stroke-width="1.3" fill="none"/>`:"";
  return `<svg viewBox="38 30 124 106" role="img" aria-label="Cutaway of a muffin baking">
  <clipPath id="ioc"><path d="${body}"/></clipPath>
  ${cup}
  <path d="${body}" fill="${inner}"/>
  <g clip-path="url(#ioc)">${wet}${holes}${gum}</g>
  <path d="${dome}" fill="none" stroke="${crustC}" stroke-width="7"/>
  <path d="${dome}" fill="none" stroke="#1A1714" stroke-width="1.5"/>
  <path d="M60 ${base-2} L54 ${top} M140 ${top} L136 ${base-2}" stroke="#1A1714" stroke-width="1.5"/>
  ${steam}${cracks}</svg>`;
}
let t=0;
el.innerHTML=`<div class="io-card">
  <div class="io-res"><p class="io-v"></p><p class="io-m"></p></div>
  <div class="io-pic">
    <div class="io-t"><span>Crust</span><b data-cr></b><small data-crn></small></div>
    <div data-pic></div>
    <div class="io-t"><span>Center</span><b data-ce></b><small data-cen></small></div>
  </div>
  <div class="io-s"><label for="io-r">Time in the oven <output data-t></output></label>
  <input id="io-r" type="range" min="0" max="${MAX}" step="1" value="0">
  <div class="io-ticks"><span>0</span><span>10</span><span>20</span><span>${MAX} min</span></div></div>
  </div>`;
const q=s=>el.querySelector(s);
function render(){
  const ce=center(t),cr=crust(t),[cls,v,m]=verdict(t,ce,cr);
  q(".io-res").className="io-res "+cls;q(".io-v").innerHTML=v;q(".io-m").innerHTML=m;
  q("[data-cr]").innerHTML=cr+"&deg;F";q("[data-crn]").innerHTML=crustNote(cr);
  q("[data-ce]").innerHTML=ce+"&deg;F";q("[data-cen]").innerHTML=centerNote(ce);
  q("[data-t]").textContent=t+" min";q("[data-pic]").innerHTML=draw(t,ce,cr);
}
q("input").addEventListener("input",e=>{t=+e.target.value;render()});
render();
})();
(()=>{const r=document.querySelector('[data-rise]');if(!r)return;new IntersectionObserver(es=>r.classList.toggle('on',es[0].isIntersecting)).observe(r)})();

(function(){var a=document.querySelector("[data-sci-pdf]");if(!a)return;var s={};try{s=JSON.parse(localStorage.getItem("wb-school")||"{}")||{}}catch(e){}
a.href="https://us-central1-wassembakes-app.cloudfunctions.net/school?pdf=science-of-baking&m="+encodeURIComponent(s.email||"")+"&k="+encodeURIComponent(s.token||"")})();
