/* Vinegar for your soda: 14 g of 5% vinegar uses up 1 g of baking soda. */
document.querySelectorAll("[data-vin]").forEach(v=>{const i=v.querySelector("input"),o=v.querySelector("[data-vin-out]");
  const set=()=>{const g=Math.max(0,parseFloat(i.value)||0);o.textContent=(Math.round(g*14*10)/10)+" g"};i.addEventListener("input",set);set()});
/* Say it: plays a recording if the button has data-audio, else the browser voice. */
document.querySelectorAll("[data-say]").forEach(b=>b.addEventListener("click",()=>{
  const a=b.getAttribute("data-audio");if(a){new Audio(a).play().catch(()=>{});return}
  try{const u=new SpeechSynthesisUtterance(b.getAttribute("data-say"));u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}));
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
  if(!bad.length){V.textContent="Tall dome, soft crumb.";M.textContent="Every lever in the middle. That's my muffin.";res.className="lvb-res ok"}
  else{const [k,x]=bad[0],i=x<0?0:1;V.textContent=say[k][i];M.textContent="Fix: "+fix[k][i]+(bad[1]?" Then check the "+L[bad[1][0]].toLowerCase()+".":"");res.className="lvb-res"+(Math.abs(x)>.6?" far":"")}
  el.querySelectorAll("[data-lv]").forEach(r=>{r.querySelector("output").textContent=word(v[r.dataset.lv])});
}
el.querySelectorAll("[data-lv]").forEach(r=>{const i=r.querySelector("input");i.addEventListener("input",()=>{v[r.dataset.lv]=+i.value;el.querySelector("[data-lv-hint]").hidden=true;render()})});
el.querySelector("[data-lv-reset]").addEventListener("click",()=>{Object.keys(v).forEach(k=>v[k]=50);el.querySelectorAll("[data-lv] input").forEach(i=>i.value=50);render()});
render();
})();

/* Lesson 2: mix it. Wheat builds a gluten net with time; gluten-free builds nothing to toughen. */
(()=>{const el=document.getElementById("mix");if(!el)return;
let flour="wheat",t=1;
el.innerHTML=`<div class="tl-card"><div class="tl-res"><div data-mx-pic></div><div><p class="tl-v" data-mx-v></p><p class="tl-m" data-mx-m></p></div></div>
 <div class="tl-ctl"><div class="tl-seg" role="group" aria-label="Flour"><button type="button" data-f="wheat" class="on">Wheat flour</button><button type="button" data-f="gf">Gluten-free</button></div>
 <label for="mx-r">Mixing time <output data-mx-t></output></label><input id="mx-r" type="range" min="0" max="10" step="0.1" value="1">
 <div class="tl-ticks"><span>0</span><span>5</span><span>10 min</span></div></div></div>`;
function pic(){const R=SB.rnd(9);let s=`<ellipse cx="100" cy="70" rx="72" ry="46" fill="${flour==="gf"?"#EFE6D2":"#EADBB8"}" stroke="#1A1714" stroke-width="1.5"/>`;
  if(flour==="wheat"){const n=Math.round(4+t*5),w=.6+t*.35;for(let i=0;i<n;i++){const x1=40+R()*120,y1=36+R()*68,x2=40+R()*120,y2=36+R()*68;
    s+=`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q${(100+(R()-.5)*60).toFixed(1)} ${(70+(R()-.5)*50).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#B5853F" stroke-width="${w.toFixed(2)}" fill="none" opacity="${(.35+t*.06).toFixed(2)}"/>`}}
  else{for(let i=0;i<34;i++)s+=`<circle cx="${(40+R()*120).toFixed(1)}" cy="${(36+R()*68).toFixed(1)}" r="${(1.5+R()*2.5).toFixed(1)}" fill="#D8C9A6" opacity="${Math.max(.15,1-t*.4).toFixed(2)}"/>`;
    s+=`<ellipse cx="100" cy="70" rx="${40+Math.min(t,3)*8}" ry="${22+Math.min(t,3)*5}" fill="#C9D9B8" opacity="${Math.min(.45,t*.15).toFixed(2)}"/>`}
  return`<svg viewBox="20 18 160 106" role="img" aria-label="What mixing builds in the dough">${s}</svg>`}
function render(){let v,m;
  if(flour==="wheat"){if(t<.5){v="Lumpy. Not mixed yet.";m="Dry pockets of flour."}
    else if(t<=1.5){v="Tender muffin.";m="Just a few gluten strands. Stop here for muffins and cakes."}
    else if(t<=3){v="A cookie with chew.";m="More strands, more chew. Too much for a cake."}
    else if(t<7){v="Tough muffin, tunnels inside.";m="The net is getting strong. Good for bread, bad for anything tender."}
    else{v="Bread dough.";m="A strong, stretchy net that traps gas. 8 to 10 minutes of kneading builds it."}}
  else{if(t<.5){v="Clumps of dry flour.";m="Mix on low and scrape the bowl."}
    else if(t<3){v="Smooth, no clumps.";m="There's no gluten, so nothing gets tough. Now let it rest so the starch and binder can drink."}
    else{v="Still fine.";m="Mixing longer doesn't toughen gluten-free. The rest builds the structure, not the mixer."}}
  el.querySelector("[data-mx-v]").textContent=v;el.querySelector("[data-mx-m]").textContent=m;
  el.querySelector("[data-mx-t]").textContent=(Math.round(t*2)/2)+" min";el.querySelector("[data-mx-pic]").innerHTML=pic()}
el.querySelector("input").addEventListener("input",e=>{t=+e.target.value;render()});
el.querySelectorAll("[data-f]").forEach(b=>b.addEventListener("click",()=>{flour=b.dataset.f;el.querySelectorAll("[data-f]").forEach(x=>x.classList.toggle("on",x===b));render()}));
render();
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

(function(){var a=document.querySelector("[data-sci-pdf]");if(!a)return;var s={};try{s=JSON.parse(localStorage.getItem("wb-school")||"{}")||{}}catch(e){}
a.href="https://us-central1-wassembakes-app.cloudfunctions.net/school?pdf=science-of-baking&m="+encodeURIComponent(s.email||"")+"&k="+encodeURIComponent(s.token||"")})();
