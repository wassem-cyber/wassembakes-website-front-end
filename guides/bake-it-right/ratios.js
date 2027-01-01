/* Bake it right: check any recipe. Pick a bake, change each % of flour, watch the bake change. */
(()=>{
const el=document.getElementById("bt");if(!el)return;
const D={"muffins":{"short":"Muffins","std":{"l":[70,122],"f":[19,59],"s":[43,77],"v":[2.5,6],"b":[0,8.5]},"gfv":{"l":[96,126],"f":[31,41],"s":[57,72],"v":[5,8],"b":[0,2]}},"cookies":{"short":"Cookies","std":{"l":[0,30],"f":[36,85],"s":[40,85],"v":[1,6],"b":[0,5]},"gfv":{"l":[18,42],"f":[31,55],"s":[40,85],"v":[2.8,3.5],"b":[0.2,5]}},"cake":{"short":"Cake","std":{"l":[73,122],"f":[25,59],"s":[69,115],"v":[2.5,6],"b":[0.8,8.5]},"gfv":{"l":[96,122],"f":[34,58],"s":[67,82],"v":[3.6,7.8],"b":[1.8,8]}},"brownies":{"short":"Brownies","std":{"l":[25,139],"f":[28,55],"s":[65,110],"v":[0,3],"b":[0.5,1]},"gfv":{"l":[30,139],"f":[35,43],"s":[82,101],"v":[0,0],"b":[0.5,1.5]}},"scones":{"short":"Scones","std":{"l":[45,88],"f":[30,48],"s":[15,36],"v":[3,5.5],"b":[0.5,4.5]},"gfv":{"l":[86,105],"f":[27,33],"s":[32,39],"v":[4.1,5.1],"b":[3.6,4.6]}},"rolls":{"short":"Rolls","std":{"l":[65,85],"f":[8,18],"s":[4,12],"v":[2.5,3.5],"b":[2,4]},"gfv":{"l":[85,105],"f":[8,18],"s":[4,12],"v":[1.5,3],"b":[3,5]}}};
const ROWS=[["l","Liquid",5],["f","Fat",5],["s","Sugar",5],["v","Leavener",.5],["b","Binder",.5]];
const GOOD={muffins:"Tall dome, soft crumb. That's my muffin.",cookies:"Crisp edge, soft center, holds its shape.",cake:"Level top, fine moist crumb.",
 brownies:"Dense, fudgy, shiny top.",scones:"Tall, tender, flaky edges.",rolls:"Soft, round and holds its shape."};
let k="muffins",mode="gfv",val={};
const mid=r=>{const m=(r[0]+r[1])/2;return m>12?Math.round(m/5)*5:Math.round(m*2)/2};
function reset(){const r=D[k][mode];val={};ROWS.forEach(([key])=>val[key]=mid(r[key]))}
const fmt=x=>(Math.round(x*10)/10).toString();
function status(key){const r=D[k][mode][key],x=val[key],w=Math.max(r[1]-r[0],key==="v"||key==="b"?.5:4);
  if(x<r[0])return x<r[0]-w*.6||x<r[0]*.6?-2:-1; if(x>r[1])return x>r[1]+w*.6||x>r[1]*1.35?2:1; return 0}
function issues(){
  const st={};ROWS.forEach(([key])=>st[key]=status(key));
  const cookie=k==="cookies",brow=k==="brownies",out=[];
  const add=(sev,t)=>out.push([sev,t]);
  if(st.l>0)add(st.l,cookie?"Too wet. It spreads thin and bakes cakey.":"Too wet. It sinks in the middle and leaves a gummy band.");
  if(st.l<0)add(-st.l,cookie?"Too dry. Sandy, and it won't spread.":"Too dry. It cracks, stays short and crumbles.");
  if(st.f>0)add(st.f,cookie?"Too much fat. It spreads flat and greasy.":"Too much fat. Heavy, greasy crumb.");
  if(st.f<0)add(-st.f,"Not enough fat. Dry and tough.");
  if(st.s>0)add(st.s,"Too much sugar. Dark crust, sticky the next day.");
  if(st.s<0)add(-st.s,"Not enough sugar. Pale, with a flat taste.");
  if(st.v<0)add(-st.v,"Not enough lift. Short and dense.");
  if(st.v>0)add(st.v,brow?"Leavener in a brownie. It turns cakey.":"Too much leavener. It shoots up, then caves in.");
  if(st.b<0)add(-st.b,"Not enough binder. It crumbles when you cut it.");
  if(st.b>0)add(st.b,"Too much binder. Gummy and rubbery.");
  return {st,list:out.sort((a,b)=>b[0]-a[0])};
}
/* ---------- the picture ---------- */
const lerp=(a,b,t)=>a+(b-a)*t;
function hex(c1,c2,t){const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const a=p(c1),b=p(c2);
  return"#"+a.map((x,i)=>Math.round(lerp(x,b[i],Math.max(0,Math.min(1,t)))).toString(16).padStart(2,"0")).join("")}
function rnd(s){return()=>(s=(s*16807)%2147483647)/2147483647}
function draw(st){
  const rise=st.v<0?(st.v<-1?.25:.55):st.l<0?.7:1, sink=(st.v>1?.9:st.v>0?.45:0)+(st.l>0?st.l*.35:0);
  const spread=1+(st.f>0?st.f*.16:0)+(st.s>0?st.s*.1:0)+(st.l>0&&k==="cookies"?.12:0)-(st.f<0||st.l<0?.08:0);
  const brown=.45+(st.s>0?st.s*.25:0)-(st.s<0?.3:0);
  const gum=st.l>0||st.b>0, dry=st.l<0||st.f<0, crumbs=st.b<0||st.l<-1, shine=st.f>0;
  const crust=hex("#E8D2A2","#B9773A",brown), crumb=k==="brownies"?"#4A2E1F":gum?"#E2C894":"#F1DFB8";
  const R=rnd(7);let s="",tex="";
  const cx=100,base=128;
  const holes=(x0,x1,y0,y1,n,col)=>{let o="";for(let i=0;i<n;i++){o+=`<ellipse cx="${lerp(x0,x1,R()).toFixed(1)}" cy="${lerp(y0,y1,R()).toFixed(1)}" rx="${(1+R()*2.2).toFixed(1)}" ry="${(.8+R()*1.4).toFixed(1)}" fill="${col}" opacity=".55"/>`}return o};
  const band=(x0,x1,y)=>gum?`<rect x="${x0}" y="${y-5}" width="${x1-x0}" height="10" fill="#B89458" opacity=".55" rx="3"/>`:"";
  const cracks=(x0,x1,y)=>dry?`<path d="M${x0+8} ${y+2} l8 6 l6 -5 l7 7 M${x1-30} ${y+1} l6 7 l8 -4" stroke="#7A4A22" stroke-width="1.4" fill="none"/>`:"";
  const fall=()=>crumbs?[0,1,2,3,4].map(i=>`<rect x="${60+i*19+R()*8}" y="${base+6+R()*8}" width="${3+R()*3}" height="${3+R()*2}" fill="${crumb}" stroke="#7A4A22" stroke-width=".6"/>`).join(""):"";
  const gloss=(x,y,w)=>shine?`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="3" fill="#fff" opacity=".55"/>`:"";
  if(k==="muffins"){
    const top=base-38, dh=6+40*rise, w=46*spread, mid=top-dh+sink*dh*1.2;
    s+=`<path d="M${cx-34} ${base} L${cx-42} ${top} L${cx+42} ${top} L${cx+34} ${base} Z" fill="#F4F1EA" stroke="#1A1714" stroke-width="1.5"/>`;
    for(let i=-3;i<=3;i++)s+=`<line x1="${cx+i*11}" y1="${top}" x2="${cx+i*9.3}" y2="${base}" stroke="#1A1714" stroke-width=".7" opacity=".5"/>`;
    s+=`<path d="M${cx-w} ${top+2} C${cx-w} ${top-dh*.9},${cx-w*.4} ${mid},${cx} ${mid} C${cx+w*.4} ${mid},${cx+w} ${top-dh*.9},${cx+w} ${top+2} Z" fill="${crust}" stroke="#1A1714" stroke-width="1.5"/>`;
    s+=cracks(cx-w*.6,cx+w*.6,mid+4)+gloss(cx-10,mid+8,12);
    if(gum)s+=`<path d="M${cx-w*.7} ${top-2} Q${cx} ${top-8} ${cx+w*.7} ${top-2}" stroke="#9C7A45" stroke-width="5" fill="none" opacity=".7"/>`;
  }else if(k==="cookies"){
    const w=48*spread*(st.f>0||st.s>0?1.12:1), th=Math.max(5,15/spread*(rise>.6?1:.8)), cy=base-18;
    s+=`<ellipse cx="${cx}" cy="${cy+th}" rx="${w}" ry="${w*.32}" fill="${hex("#C99A5A","#8A5326",brown)}" stroke="#1A1714" stroke-width="1.5"/>`;
    s+=`<rect x="${cx-w}" y="${cy}" width="${w*2}" height="${th}" fill="${hex("#C99A5A","#8A5326",brown)}"/>`;
    s+=`<ellipse cx="${cx}" cy="${cy}" rx="${w}" ry="${w*.32}" fill="${crust}" stroke="#1A1714" stroke-width="1.5"/>`;
    s+=`<line x1="${cx-w}" y1="${cy}" x2="${cx-w}" y2="${cy+th}" stroke="#1A1714" stroke-width="1.5"/><line x1="${cx+w}" y1="${cy}" x2="${cx+w}" y2="${cy+th}" stroke="#1A1714" stroke-width="1.5"/>`;
    for(let i=0;i<7;i++)s+=`<ellipse cx="${(cx+(R()*2-1)*w*.6).toFixed(1)}" cy="${(cy+(R()*2-1)*w*.18).toFixed(1)}" rx="3.2" ry="2.2" fill="#3B2416"/>`;
    s+=cracks(cx-w*.5,cx+w*.5,cy-4)+gloss(cx-12,cy-4,w*.35);
  }else if(k==="cake"||k==="brownies"){
    const brow=k==="brownies", hgt=(brow?26:34)+(brow?10:44)*rise, w=60*(spread>1?1:spread), top=base-hgt, d=sink*hgt*.45;
    const body=`M${cx-w} ${base} L${cx-w} ${top} Q${cx} ${top+d*2} ${cx+w} ${top} L${cx+w} ${base} Z`;
    s+=`<path d="${body}" fill="${crumb}" stroke="#1A1714" stroke-width="1.5"/>`;
    s+=`<path d="M${cx-w} ${top} Q${cx} ${top+d*2} ${cx+w} ${top}" stroke="${brow?"#2A1910":crust}" stroke-width="${brow?4:6}" fill="none"/>`;
    s+=`<g clip-path="url(#c)">${holes(cx-w+4,cx+w-4,top+8,base-4,brow?10:30,brow?"#2A1910":"#C9A066")}${band(cx-w,cx+w,top+hgt*.45+d)}</g><clipPath id="c"><path d="${body}"/></clipPath>`;
    if(brow&&st.s>=0)s+=`<path d="M${cx-w+6} ${top-1} l14 -2 l12 3 l16 -2 l14 2" stroke="#fff" stroke-width="1" opacity=".5" fill="none"/>`;
    s+=cracks(cx-w,cx+w,top)+gloss(cx-20,top+6,16);
  }else if(k==="scones"){
    const hgt=26+40*rise, w=56*spread, top=base-hgt+sink*10;
    const body=`M${cx-w} ${base} Q${cx-w*.9} ${base-hgt*.35} ${cx-w*.35} ${top+6} Q${cx} ${top-6} ${cx+w*.35} ${top+6} Q${cx+w*.9} ${base-hgt*.35} ${cx+w} ${base} Z`;
    s+=`<path d="${body}" fill="${crust}" stroke="#1A1714" stroke-width="1.5"/>`;
    s+=`<g clip-path="url(#c)">${holes(cx-w,cx+w,top+6,base-3,14,"#8B5A2B")}${band(cx-w,cx+w,base-hgt*.4)}</g><clipPath id="c"><path d="${body}"/></clipPath>`;
    for(let i=0;i<5;i++)s+=`<circle cx="${(cx+(R()*2-1)*w*.45).toFixed(1)}" cy="${(base-6-R()*hgt*.5).toFixed(1)}" r="3" fill="#4B4E8A"/>`;
    s+=cracks(cx-w*.5,cx+w*.5,top+6)+gloss(cx-6,top+10,10);
  }else{
    const hgt=20+44*rise, w=50*spread, top=base-hgt+sink*hgt*.4;
    const body=`M${cx-w} ${base} C${cx-w} ${top-6},${cx+w} ${top-6},${cx+w} ${base} Z`;
    s+=`<path d="${body}" fill="${crust}" stroke="#1A1714" stroke-width="1.5"/>`;
    s+=`<g clip-path="url(#c)">${band(cx-w,cx+w,base-hgt*.35)}</g><clipPath id="c"><path d="${body}"/></clipPath>`;
    s+=cracks(cx-w*.5,cx+w*.5,top+8)+gloss(cx-14,top+10,14);
  }
  const pud=shine?`<ellipse cx="100" cy="${base+2}" rx="${70+st.f*8}" ry="7" fill="#E9B949" opacity=".5"/>`:"";
  return`<svg viewBox="14 34 172 106" role="img" aria-hidden="true"><ellipse cx="100" cy="${base+2}" rx="80" ry="5" fill="#1A1714" opacity=".08"/>${pud}${s}${fall()}</svg>`;
}
function render(){
  const {st,list}=issues(),r=D[k][mode],ok=!list.length;
  const v=ok?GOOD[k]:list[0][1], more=list.length>1?list.slice(1,3).map(x=>x[1]).join(" "):"";
  el.innerHTML=`<div class="bt-pick" role="group" aria-label="Pick a bake">${Object.keys(D).map(x=>`<button type="button" class="bt-b${x===k?" on":""}" data-k="${x}">${D[x].short}</button>`).join("")}</div>
  <div class="bt-card">
    <div class="bt-res${ok?" ok":Object.values(st).some(x=>Math.abs(x)>1)?" far":""}">${draw(st)}<div><p class="bt-v">${v}</p>${more?`<p class="bt-m">${more}</p>`:""}</div></div>
    <div class="bt-mode"><button type="button" data-m="gfv" class="${mode==="gfv"?"on":""}">Gluten-free vegan</button><button type="button" data-m="std" class="${mode==="std"?"on":""}">Wheat, eggs, dairy</button></div>
    <p class="bt-flour"><b>Flour</b><span>100%</span></p>
    ${ROWS.map(([key,lab,step])=>{const s=st[key],c=s===0?"in":Math.abs(s)>1?"far":"off";
      return`<div class="bt-row ${c}"><b>${lab}</b><button type="button" data-d="-${step}" data-r="${key}" aria-label="Less ${lab.toLowerCase()}">&minus;</button><output>${fmt(val[key])}%</output><button type="button" data-d="${step}" data-r="${key}" aria-label="More ${lab.toLowerCase()}">+</button><span>${r[key][0]===r[key][1]?fmt(r[key][0]):fmt(r[key][0])+"&ndash;"+fmt(r[key][1])}%</span></div>`}).join("")}
    <p class="bt-foot"><button type="button" data-reset>Reset to my ratio</button><span>Range on the right. Green is in it.</span></p>
  </div>`;
}
el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.k){k=b.dataset.k;reset()}
  else if(b.dataset.m){mode=b.dataset.m;reset()}
  else if(b.dataset.r){const key=b.dataset.r;val[key]=Math.max(0,Math.round((val[key]+parseFloat(b.dataset.d))*10)/10)}
  else if(b.hasAttribute("data-reset"))reset();
  render()});
reset();render();
})();


(function(){var a=document.querySelector("[data-bir-pdf]");if(!a)return;var s={};try{s=JSON.parse(localStorage.getItem("wb-school")||"{}")||{}}catch(e){}
a.href="https://us-central1-wassembakes-app.cloudfunctions.net/school?pdf=bake-it-right&m="+encodeURIComponent(s.email||"")+"&k="+encodeURIComponent(s.pdfKey||"")})();
