// Stanze con carte digitali, conta carte, blocco zoom
(()=>{
['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
const el=(tag,props,where)=>{const e=Object.assign(document.createElement(tag),props);where&&where.append(e);return e};
el('style',{textContent:`
html{touch-action:pan-x pan-y}*{-webkit-tap-highlight-color:transparent}
body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input{-webkit-user-select:text;user-select:text}
.well{position:relative}
#cards{position:absolute;inset:0;z-index:2;overflow-y:auto;background:#06241bee;border:1px solid var(--gold2);border-radius:18px;padding:8px;text-align:center}
.hand{display:flex;align-items:center;gap:4px;justify-content:center;flex-wrap:wrap;margin:4px 0}.hand b{width:100%;font-size:.85rem}
.pc{width:40px;height:56px;border-radius:6px;background:var(--ivory);color:#2b1d05;display:grid;place-content:center;font:800 1.1rem/1.1 var(--serif)}
.pc.back{background:repeating-linear-gradient(45deg,var(--wine) 0 5px,#a93342 5px 10px)}
.turn{outline:2px solid var(--gold);border-radius:10px}
#count{position:fixed;inset:0;z-index:20;overflow-y:auto;background:var(--deep);padding:calc(env(safe-area-inset-top,0px) + 10px) 12px calc(env(safe-area-inset-bottom,0px) + 16px)}
#count>div{max-width:516px;margin:auto}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}
.grid button small{display:block;font-weight:400}`},document.head);

// ---- regole (punti in mezzi: 7½ = 15; 'm' = matta, re di denari) ----
const half=v=>v==='m'?0:v>7?1:v*2;
function score(h){
  const s=h.reduce((t,v)=>t+half(v),0);
  if(!h.includes('m'))return s;
  if(h.length===1)return 1;
  let best=s+1;
  for(const x of [1,2,4,6,8,10,12,14])if(s+x<=15&&(s+x>best||best>15))best=s+x;
  return best;
}
const show=s=>(s>>1||'')+(s%2?'½':'')||'0';

// ---- scelta del tipo di stanza ----
const pick=el('div',{id:'modebox',innerHTML:'<div class="label">Tipo di stanza</div><div class="tabs"><button class="sel" data-m="vere">Carte vere</button><button data-m="digitali">Carte digitali</button></div>'});
$('enter').before(pick);
let chosen='vere';
pick.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;chosen=b.dataset.m;pick.querySelectorAll('button').forEach(x=>x.classList.toggle('sel',x===b))};
window.newRoomMode=()=>list.length?undefined:chosen;
const mode=()=>list[0]?.mode||'vere';

// ---- carte digitali ----
const SUITS=['🪙','🏆','⚔️','🪵'],NAMES={8:'F',9:'C',10:'R'};
function deck(seed){
  let x=seed>>>0;const rnd=()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};
  const d=Array.from({length:40},(_,i)=>i);
  for(let i=39;i>0;i--){const j=rnd()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}
  return d;
}
const val=c=>c===9?'m':c%10+1; // carta 9 = re di denari
const face=c=>`<span class="pc">${NAMES[c%10+1]||c%10+1}<br>${SUITS[c/10|0]}</span>`;
// la mano si ricostruisce da seme + mosse, uguale su tutti i telefoni
function table(){
  const g=list.map(p=>p.g).filter(Boolean).sort((x,y)=>y.n-x.n)[0];if(!g)return null;
  const d=deck(g.seed),ps=g.ids.map(id=>list.find(p=>p.id===id)).filter(Boolean);
  let next=g.ids.length,turn=null;
  const hands=ps.map(p=>({p,cards:[d[g.ids.indexOf(p.id)]]}));
  for(const h of hands){
    let done=false;
    for(const a of (h.p.a?.n===g.n?h.p.a.acts:'')){
      if(a==='c')h.cards.push(d[next++%40]);else done=true;
    }
    h.s=score(h.cards.map(val));
    if(!done&&h.s<15){turn=h.p.id;break}
  }
  return{g,hands,turn};
}
const area=el('div',{id:'cards',hidden:true},document.querySelector('.well'));
let armedNew=false;
function cards(){
  area.hidden=mode()!=='digitali';if(area.hidden)return;
  const t=table(),host=list.find(p=>!p.gone)?.id===uid;let h='';
  if(t){
    const over=!t.turn;
    h=t.hands.map(x=>{
      const mine=x.p.id===uid,open=mine||over||x.s>15;
      return `<div class="hand${x.p.id===t.turn?' turn':''}"><b>${esc(x.p.name)}${open?' · '+show(x.s)+(x.s>15?' sballato':''):''}</b>${x.cards.map((c,i)=>open||i?face(c):'<span class="pc back"></span>').join('')}</div>`;
    }).join('');
    if(t.turn===uid)h+='<div class="row" style="justify-content:center"><button data-g="c">Carta</button><button class="take" data-g="s">Sto</button></div>';
    if(over){
      const ok=t.hands.filter(x=>x.s<=15),top=Math.max(...ok.map(x=>x.s)),w=ok.filter(x=>x.s===top);
      h+=`<p><b>${w.length?(w.length>1?'Pari: ':'Vince ')+w.map(x=>esc(x.p.name)).join(' e ')+' con '+show(top):'Hanno sballato tutti: il piatto resta'}</b></p>`;
    }
  }else h='<p>Puntate, poi l’host distribuisce le carte.</p>';
  if(host)h+=`<button class="alt" data-g="new">${armedNew?'Tocca ancora: annulla la mano':'Distribuisci'}</button>`;
  area.innerHTML=h;
}
area.onclick=e=>{
  const k=e.target.closest('[data-g]')?.dataset.g;if(!k||!db||!me)return;
  const t=table(),d=data();
  if(k==='new'){
    if(t?.turn&&!armedNew){armedNew=true;cards();return}
    armedNew=false;
    const n=(t?.g.n||0)+1;
    d.g={n,seed:crypto.getRandomValues(new Uint32Array(1))[0],ids:list.filter(p=>!p.gone).map(p=>p.id)};d.a={n,acts:''};
  }else{
    if(t?.turn!==uid)return;
    d.a={n:t.g.n,acts:(me.a?.n===t.g.n?me.a.acts:'')+k};
  }
  write(()=>mine(d));
};

// ---- conta carte (solo "Nunzio", stanze con carte vere) ----
const KEYS=['1','2','3','4','5','6','7','f','m'],LABEL={f:'Figura',m:'Matta (Re 🪙)'},FULL={f:11,m:1};
const num_=k=>k==='f'?8:k==='m'?'m':+k;
let st={out:[],hand:[],toHand:false,opp:1};
try{Object.assign(st,JSON.parse(localStorage.getItem('conta:'+new URLSearchParams(location.search).get('stanza'))))}catch(e){}
const save=()=>{try{localStorage.setItem('conta:'+new URLSearchParams(location.search).get('stanza'),JSON.stringify(st))}catch(e){}};
const left=k=>(FULL[k]||4)-[...st.out,...st.hand].filter(x=>x===k).length;
// stima: gli avversari chiedono carta sotto il 5
function advise(){
  const rest=KEYS.map(left),hand=st.hand.map(num_);
  const dist=Array(17).fill(0); // 16 = sballato
  const memo=new Map();
  const each=(h,r,fn)=>{const tot=r.reduce((a,b)=>a+b,0);r.forEach((c,i)=>{if(!c)return;const rr=r.slice();rr[i]--;fn([...h,num_(KEYS[i])],rr,c/tot)});return tot};
  const opp=(h,r,p)=>{const s=score(h);if(h.length&&(s>=10||!r.some(Boolean)))return dist[Math.min(s,16)]+=p;each(h,r,(hh,rr,q)=>opp(hh,rr,p*q))};
  opp([],rest,1);
  const stand=s=>{let w=dist[16];for(let i=0;i<s;i++)w+=dist[i];return Math.pow(w+dist[s]/2,st.opp)};
  const hit=(h,r)=>{let ev=0;each(h,r,(hh,rr,q)=>ev+=q*best(hh,rr));return ev};
  function best(h,r){
    const s=score(h);if(s>15)return 0;if(s===15)return stand(s);
    const k=h.map(String).sort().join();
    if(!memo.has(k))memo.set(k,Math.max(stand(s),r.some(Boolean)?hit(h,r):0));
    return memo.get(k);
  }
  const s=score(hand);let bust=0;each(hand,rest,(hh,rr,q)=>{if(score(hh)>15)bust+=q});
  return{s,bust,stay:s>15?0:stand(s),draw:s<15&&rest.some(Boolean)?hit(hand,rest):0};
}
const panel=el('div',{id:'count',hidden:true},document.body);
const pct=x=>Math.round(x*100)+'%';
function count_(){
  if(panel.hidden)return;
  const total=KEYS.reduce((t,k)=>t+left(k),0);
  let res='<p>Segna le carte uscite, poi passa a “La mia mano”.</p>';
  if(st.hand.length){
    const a=advise(),go=a.draw>a.stay;
    res=`<p>Mano: <b>${st.hand.map(k=>LABEL[k]||k).join(', ')}</b> = <b>${show(a.s)}</b></p>`+(a.s>15?'<h1>Sballato</h1>':`<h1>${go?'CHIEDI CARTA':'STAI'}</h1><p class="line"><span>Sballi se chiedi</span><b>${pct(a.bust)}</b></p><p class="line"><span>Vinci se stai (stima)</span><b>${pct(a.stay)}</b></p><p class="line"><span>Vinci se chiedi (stima)</span><b>${pct(a.draw)}</b></p>`);
  }
  panel.innerHTML=`<div><div class="row" style="justify-content:space-between"><b>Restano ${total} carte</b><button class="alt" data-c="close">Chiudi</button></div>
<div class="tabs"><button class="${st.toHand?'':'sel'}" data-c="seen">Uscite</button><button class="${st.toHand?'sel':''}" data-c="mine">La mia mano</button></div>
<div class="grid">${KEYS.map(k=>`<button data-k="${k}" ${left(k)?'':'disabled'}>${LABEL[k]||k}<small>${left(k)} · ${pct(total?left(k)/total:0)}</small></button>`).join('')}</div>
<div class="box">${res}<div class="row"><button class="alt" data-c="opp">Avversari: ${st.opp}</button></div></div>
<div class="row"><button class="alt" data-c="undo">Annulla</button><button class="alt" data-c="end">Fine mano</button><button class="take" data-c="deck">Mazzo nuovo</button></div></div>`;
}
let order=[];
panel.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const {k,c}=b.dataset;
  if(k&&left(k)){const to=st.toHand?'hand':'out';st[to].push(k);order.push(to)}
  if(c==='close')panel.hidden=true;
  if(c==='seen'||c==='mine')st.toHand=c==='mine';
  if(c==='opp')st.opp=st.opp%11+1;
  if(c==='undo'){const to=order.pop()||(st.hand.length?'hand':'out');st[to].pop()}
  if(c==='end'){st.out.push(...st.hand);st.hand=[];st.toHand=false;order=[]}
  if(c==='deck'){st.out=[];st.hand=[];st.toHand=false;order=[]}
  save();count_();
};
let btn;
function secret(){
  const on=me&&!me.gone&&String(me.name).trim().toLowerCase()==='nunzio'&&mode()==='vere';
  if(on&&!btn){btn=el('button',{className:'icon',textContent:'•••'});btn.onclick=()=>{panel.hidden=false;count_()};$('tilt').before(btn)}
  if(!on){btn?.remove();btn=null;panel.hidden=true}
}

const base=paint;
paint=function(){base();pick.hidden=!!list.length;cards();secret()};
})();
