/* Build a gluten-free loaf: four switches, one slice */
(()=>{
const el=document.getElementById("gl");if(!el)return;
const SW=[
 {k:"starch",t:"Starch in the blend",off:"Rice flour only",on:"Rice, oat, tapioca, potato starch",h:.9,s:.85,d:1,r:.72,
  bad:"<b>Flour with no starch:</b> all body, no lightness. Short and dense.",good:"<b>Starch in the blend:</b> tapioca and potato starch give the stretch. My rolls are 60% starch."},
 {k:"gel",t:"Psyllium gel",off:"No binder",on:"4% of the flour, gelled 1:10",h:.4,s:1,d:1,r:.62,
  bad:"<b>No binder:</b> nothing traps the air or holds the crumb. It falls apart on the board.",good:"<b>Psyllium gel:</b> 20 g psyllium in 200 g water for 500 g flour. Dough you can shape."},
 {k:"rest",t:"Overnight rest",off:"Baked the same day",on:"12 to 18 hours in the fridge",h:1,s:.55,d:1,r:.96,
  bad:"<b>No rest:</b> the flour has not taken in its water yet. Sandy crumb.",good:"<b>Overnight rest:</b> every granule is soaked. Smooth crumb and more flavor."},
 {k:"temp",t:"Baked to 210°F",off:"Pulled when golden",on:"210 to 215°F in the center",h:1,s:1,d:.5,r:.93,
  bad:"<b>Pulled by color:</b> the crust browns long before the center sets. Gummy middle.",good:"<b>210 to 215°F:</b> set all the way through. Give it 2 to 5 minutes past looking done."}
];
const on={starch:false,gel:false,rest:false,temp:false};
const target=()=>{let h=1,s=1,d=1,r=1;SW.forEach(w=>{if(!on[w.k]){h*=w.h;s*=w.s;d*=w.d;r*=w.r}});return{h,s,d,r}};
const verdict=t=>{const n=SW.filter(w=>on[w.k]).length;
  if(n===4)return"Soft, tall and holds a slice. Nobody can tell.";
  if(t.h<.6)return"Falls apart when you slice it.";
  if(t.d<.6)return"Golden outside, gummy in the middle.";
  if(t.s<.7)return"Sandy and gritty.";
  return"Short and dense."};
function rnd(s){return()=>(s=(s*16807)%2147483647)/2147483647}
function slice(sc,width){
  const R=rnd(11),base=150,ht=38+72*Math.max(0,(sc.r-.45)/.55),top=base-ht,sh=top+ht*.42,L=34,Rt=166,cx=100;
  const body=`M${L} ${base} L${L} ${sh} C${L-6} ${top-ht*.12},${Rt+6} ${top-ht*.12},${Rt} ${sh} L${Rt} ${base} Z`;
  const crumb=sc.wheat?"#F3E3C0":sc.d<.8?"#E6CFA0":"#F0DDB6";
  let holes="",grit="",cracks="",bits="",gum="";
  const n=Math.round(10+sc.r*26),big=sc.r>.9?1.25:.7;
  for(let i=0;i<n;i++){const y=top+10+R()*(ht-20),x=cx+(R()*2-1)*(58-(y<sh?(sh-y)*.5:0));
    holes+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${((1.4+R()*3)*big).toFixed(1)}" ry="${((1+R()*2)*big).toFixed(1)}" fill="#C9A066" opacity=".6"/>`}
  const g=Math.round((1-sc.s)*150);
  for(let i=0;i<g;i++){const y=top+8+R()*(ht-14),x=cx+(R()*2-1)*(60-(y<sh?(sh-y)*.5:0));grit+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.6+R()*.7).toFixed(1)}" fill="#8A6A3A" opacity=".75"/>`}
  if(sc.d<.95){const k=(1-sc.d)/.5;gum=`<ellipse cx="${cx}" cy="${base-ht*.36}" rx="${(16+34*k).toFixed(1)}" ry="${(8+ht*.22*k).toFixed(1)}" fill="#B98A45" opacity="${(.35+.45*k).toFixed(2)}"/>`}
  if(sc.h<.9){const k=sc.h<.6?5:2;for(let i=0;i<k;i++){const x=52+i*24+R()*8,y=top+ht*.25+R()*10;cracks+=`<path d="M${x} ${y} l5 ${ht*.16} l-6 ${ht*.14} l6 ${ht*.2}"/>`}
    for(let i=0;i<k*3;i++)bits+=`<path d="M${(30+R()*140).toFixed(0)} ${(base+3+R()*7).toFixed(0)} l${(3+R()*4).toFixed(0)} -3 l2 4z" fill="#E6CFA0" stroke="#B9773A" stroke-width=".8"/>`}
  return `<svg class="m" width="${width}" viewBox="18 20 164 146" role="img" aria-label="Slice of the loaf"><ellipse cx="100" cy="156" rx="78" ry="6" fill="rgba(26,23,20,.08)"/><path d="${body}" fill="${crumb}"/>${gum}${holes}${grit}<path d="${body}" fill="none" stroke="#B9773A" stroke-width="6" stroke-linejoin="round"/><g stroke="#8A5427" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">${cracks}</g>${bits}</svg>`;
}
el.innerHTML=`<div class="gl-stage"><div data-s></div><p class="gl-v" data-v aria-live="polite"></p></div><div class="gl-sw">${SW.map(w=>`<button type="button" id="gl-${w.k}" data-k="${w.k}" aria-pressed="false"><b>${w.t}</b><i aria-hidden="true"></i><small></small></button>`).join("")}</div><p class="gl-f" data-f></p>`;
const stage=el.querySelector("[data-s]"),vEl=el.querySelector("[data-v]"),fEl=el.querySelector("[data-f]");
let cur=target(),raf=0;
const still=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function paint(){stage.innerHTML=slice(cur,230)}
function go(){const to=target(),from={...cur},t0=performance.now();cancelAnimationFrame(raf);
  if(still){cur=to;paint();return}
  const step=now=>{const p=Math.min(1,(now-t0)/600),e=1-Math.pow(1-p,3);["h","s","d","r"].forEach(k=>cur[k]=from[k]+(to[k]-from[k])*e);paint();if(p<1)raf=requestAnimationFrame(step)};
  raf=requestAnimationFrame(step)}
function labels(last){SW.forEach(w=>{const b=el.querySelector("#gl-"+w.k);b.setAttribute("aria-pressed",on[w.k]?"true":"false");b.querySelector("small").textContent=on[w.k]?w.on:w.off});
  vEl.textContent=verdict(target());
  const w=last||SW.find(x=>!on[x.k]);fEl.innerHTML=w?(on[w.k]?w.good:w.bad):"All 4 are on. That is the whole method."}
el.querySelectorAll("button").forEach(b=>b.onclick=()=>{const k=b.dataset.k;on[k]=!on[k];labels(SW.find(w=>w.k===k));go()});
labels();paint();
})();

(function(){var a=document.querySelector("[data-gf-pdf]");if(!a)return;var s={};try{s=JSON.parse(localStorage.getItem("wb-school")||"{}")||{}}catch(e){}
a.href="https://us-central1-wassembakes-app.cloudfunctions.net/school?pdf=gluten-free-baking&m="+encodeURIComponent(s.email||"")+"&k="+encodeURIComponent(s.pdfKey||"")})();
