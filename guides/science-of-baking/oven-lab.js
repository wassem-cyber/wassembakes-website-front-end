/* Levers: slide less / right / more, the matching result lights up. */
document.querySelectorAll("[data-lv]").forEach(l=>{const i=l.querySelector("input"),p=l.querySelectorAll(".lv-ends p");
  const set=()=>p.forEach((x,k)=>x.classList.toggle("on",k==+i.value));i.addEventListener("input",set);set()});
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
