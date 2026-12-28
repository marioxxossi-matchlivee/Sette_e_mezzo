// Stanze con carte digitali, conta carte, blocco zoom
(()=>{
['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
const el=(tag,props,where)=>{const e=Object.assign(document.createElement(tag),props);where&&where.append(e);return e};
el('style',{textContent:`
html{touch-action:pan-x pan-y}*{-webkit-tap-highlight-color:transparent}
body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input{-webkit-user-select:text;user-select:text}
.well{position:relative}
#cards{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;border:6px solid #4a2715;border-radius:26px;background:radial-gradient(#177657,#093627 80%);box-shadow:inset 0 0 0 2px var(--gold),inset 0 0 30px #0009;text-align:center}
.felt{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;justify-content:safe center;gap:6px;padding:8px}
.bar{display:flex;gap:8px;justify-content:center;padding:0 8px 8px}.bar button{flex:1;padding:9px 6px}.bar:empty{display:none}
.hand{padding:4px;border-radius:12px;border:1px solid transparent}.hand b{display:block;font:600 .9rem var(--serif);color:var(--gold)}
.hand em{margin-left:8px;padding:0 8px;border-radius:99px;background:#0007;color:var(--ivory);font-style:normal}
.hand>div{display:flex;justify-content:center;padding-left:16px}
.pc{width:58px;height:87px;flex:0 1 auto;min-width:30px;margin-left:-8px;filter:drop-shadow(0 3px 3px #0009)}
.deal{animation:deal .4s ease-out}@keyframes deal{from{opacity:0;transform:translate(60px,-60px) rotate(25deg)}}
.turn{border-color:var(--gold);background:#0004}
.result{margin:2px auto;padding:6px 16px;border-radius:99px;background:var(--ivory);color:#2b1d05;font-weight:800}
.empty .pc{margin:0}
.dig .info{display:none}.dig .seats{height:0;overflow:hidden}.dig #stage{height:40px}.dig .stack{transform:scale(.6);transform-origin:bottom}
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
const COL=['#c8901c','#a3202c','#24508f','#2f6b2a'];
el('div',{innerHTML:`<svg width="0" height="0" style="position:absolute">
<symbol id="s0" viewBox="-8 -8 16 16"><circle r="7.5" fill="#e8b93c" stroke="#8d6a24"/><circle r="4.8" fill="none" stroke="#8d6a24" stroke-dasharray="1.5 1"/><path d="M0-3L1-1 3 0 1 1 0 3-1 1-3 0-1-1z" fill="#a3202c"/></symbol>
<symbol id="s1" viewBox="-8 -8 16 16"><path d="M-6-7H6C6-1 3 1 1.200 1.500V5L5 7.500H-5L-1.200 5V1.500C-3 1-6-1-6-7z" fill="#a3202c" stroke="#e8b93c"/><path d="M-5-4H5" stroke="#e8b93c" stroke-width="1.5"/></symbol>
<symbol id="s2" viewBox="-8 -8 16 16"><path d="M0-8L2.200-5V2H-2.200V-5z" fill="#cfd8e6" stroke="#24508f"/><path d="M-5 2H5V4H-5zM-1.300 4H1.300V7H-1.300z" fill="#24508f"/><circle cy="7" r="1.3" fill="#e8b93c"/></symbol>
<symbol id="s3" viewBox="-8 -8 16 16"><path d="M-1.500 8L-3-4Q-4-8 0-8T3-4L1.500 8z" fill="#8a5a2b" stroke="#4a2715"/><path d="M-2.500-2Q-7-3-6-7Q-3-6-2.500-2M2.500 1Q7 0 6-4Q3-3 2.500 1" fill="#2f6b2a"/></symbol></svg>`},document.body);
const PIPS=[[[30,45]],[[30,27],[30,63]],[[30,22],[30,45],[30,68]],[[21,30],[39,30],[21,60],[39,60]],[[21,27],[39,27],[30,45],[21,63],[39,63]],[[21,23],[39,23],[21,45],[39,45],[21,67],[39,67]],[[21,23],[39,23],[30,34],[21,45],[39,45],[21,67],[39,67]]];
const use=(s,x,y,w)=>`<use href="#s${s}" x="${x-w/2}" y="${y-w/2}" width="${w}" height="${w}"/>`;
function figure(v,col){
  if(v===9)return `<path d="M17 68Q19 45 33 39L31 28 38 33Q48 38 46 52L40 55 36 50Q34 58 40 68z" fill="#8a5a2b" stroke="#4a2715"/><path d="M33 39Q24 45 23 56" stroke="${col}" stroke-width="4" fill="none"/><circle cx="39" cy="40" r="1.5"/>`;
  return `<path d="M18 69L23 48Q30 42 37 48L42 69z" fill="${col}"/><path d="M30 46V69" stroke="#e8b93c" stroke-width="3"/><circle cx="30" cy="36" r="8" fill="#f0c9a0" stroke="#7a4a2a"/>${v===10?'<path d="M21 30L20 17 26 23 30 15 34 23 40 17 39 30z" fill="#e8b93c" stroke="#8d6a24"/><path d="M24 40Q30 52 36 40Q30 44 24 40" fill="#8a5a2b"/>':`<path d="M20 31Q22 20 33 22T41 31z" fill="${col}"/><path d="M37 23Q46 14 45 26" fill="none" stroke="#e8b93c" stroke-width="2"/>`}`;
}
function svg(c,cls){
  if(c==null)return `<svg class="pc ${cls}" viewBox="0 0 60 90"><rect x="1" y="1" width="58" height="88" rx="6" fill="#7d1f2b" stroke="#f7efd9" stroke-width="2"/><path d="M6 6L54 84M54 6L6 84M30 6L54 45 30 84 6 45z" fill="none" stroke="#e3bd62" opacity=".6"/><rect x="5" y="5" width="50" height="80" rx="3" fill="none" stroke="#e3bd62"/><circle cx="30" cy="45" r="12" fill="#7d1f2b" stroke="#e3bd62"/><text x="30" y="50" text-anchor="middle" font-size="13" fill="#e3bd62" font-family="Georgia">7½</text></svg>`;
  const s=c/10|0,v=c%10+1,n=NAMES[v]||v,matta=c===9;
  const idx=`<text x="8" y="14" text-anchor="middle" font-size="12" font-weight="800" font-family="Georgia" fill="${COL[s]}">${n}</text>`;
  const body=v>7?figure(v,COL[s])+use(s,48,13,14):PIPS[v-1].map(([x,y])=>use(s,x,y,v===1?34:14)).join('');
  return `<svg class="pc ${cls}" viewBox="0 0 60 90" role="img" aria-label="${n} di ${['denari','coppe','spade','bastoni'][s]}"><rect x="1" y="1" width="58" height="88" rx="6" fill="#fbf5e3" stroke="${matta?'#e3bd62':'#8d6a24'}" stroke-width="${matta?3:1}"/><rect x="4" y="4" width="52" height="82" rx="3" fill="none" stroke="#8d6a2455"/>${body}${idx}<g transform="rotate(180 30 45)">${idx}</g>${matta?'<text x="30" y="82" text-anchor="middle" font-size="8" font-weight="800" fill="#8d6a24">★ MATTA</text>':''}</svg>`;
}
const NAMES={8:'F',9:'C',10:'R'};
function deck(seed){
  let x=seed>>>0;const rnd=()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};
  const d=Array.from({length:40},(_,i)=>i);
  for(let i=39;i>0;i--){const j=rnd()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}
  return d;
}
const val=c=>c===9?'m':c%10+1; // carta 9 = re di denari
// la mano si ricostruisce da seme + mosse, uguale su tutti i telefoni
function table(){
  const g=list.map(p=>p.g).filter(Boolean).sort((x,y)=>y.n-x.n)[0];if(!g)return null;
  const d=deck(g.seed),ps=g.ids.map(id=>list.find(p=>p.id===id)).filter(Boolean);
  let next=g.ids.length+(g.dealer?1:0),turn=null,bank=null;
  const hands=ps.map(p=>({p,cards:[d[g.ids.indexOf(p.id)]]}));
  for(const h of hands){
    let done=false;
    for(const a of (h.p.a?.n===g.n?h.p.a.acts:'')){
      if(a==='c')h.cards.push(d[next++%40]);else done=true;
    }
    h.s=score(h.cards.map(val));
    if(!done&&h.s<15){turn=h.p.id;break}
  }
  if(g.dealer){
    bank={cards:[d[g.ids.length]]};
    // il mazziere gioca per ultimo e chiede carta sotto il 5
    if(!turn&&hands.some(h=>h.s<=15))while(score(bank.cards.map(val))<10)bank.cards.push(d[next++%40]);
    bank.s=score(bank.cards.map(val));
  }
  return{g,hands,turn,bank};
}
const wins=(x,bank)=>x.s<=15&&(bank.s>15||x.s>bank.s);
const area=el('div',{id:'cards',hidden:true},document.querySelector('.well'));
let armedNew=false,dealer=true,seen=new Set();
function hand(name,id,cards,info,open,on,g){
  return `<div class="hand${on?' turn':''}"><b>${name}${info?`<em>${info}</em>`:''}</b><div>${cards.map((c,i)=>{const k=g.n+':'+id+':'+i+':'+(open||i>0),cls=seen.has(k)?'':'deal';seen.add(k);return svg(open||i?c:null,cls)}).join('')}</div></div>`;
}
function cards(){
  const dig=mode()==='digitali';
  area.hidden=!dig;$('play').classList.toggle('dig',dig);
  const takes=['take','all'].map(a=>document.querySelector(`[data-a="${a}"]`)),put=document.querySelector('[data-a="put"]');
  const t=dig?table():null,auto=!!t?.g.dealer&&(!!t.turn||list.filter(p=>!p.gone).length<2);
  takes.forEach(b=>b.hidden=auto);put.disabled=!!t?.turn&&!!t.g.dealer&&!t.g.ids.includes(uid);
  if(!dig)return;
  const active=list.filter(p=>!p.gone),host=active[0]?.id===uid,alone=active.length===1;
  let h='',bar='';
  if(t){
    const over=!t.turn,b=t.bank;
    if(b)h+=hand('Mazziere','bank',b.cards,over?show(b.s)+(b.s>15?' · sballato':''):'',over,false,t.g);
    h+=t.hands.map(x=>{
      const open=x.p.id===uid||over||x.s>15;
      return hand(esc(x.p.name),x.p.id,x.cards,open?show(x.s)+(x.s>15?' · sballato':''):'',open,x.p.id===t.turn,t.g);
    }).join('');
    if(t.turn===uid)bar='<button data-g="c">Carta</button><button class="take" data-g="s">Sto</button>';
    if(over){
      const ok=t.hands.filter(x=>x.s<=15),top=Math.max(...ok.map(x=>x.s)),w=ok.filter(x=>x.s===top);
      const msg=b?(wins(t.hands[0]||{s:16},b)?'Hai battuto il mazziere!':'Vince il mazziere'):w.length?(w.length>1?'Pari: ':'Vince ')+w.map(x=>esc(x.p.name)).join(' e ')+' con '+show(top):'Tutti sballati: il piatto resta';
      h+=`<p class="result">${msg}</p>`;
      if(b&&t.g.ids.includes(uid)&&me.paid!==t.g.n)setTimeout(settle,900);
    }
  }else h=`<div class="empty">${svg(null,'')}<p>Punta, poi distribuisci le carte.</p></div>`;
  if(host){
    if(alone&&!t?.turn)bar+=`<button class="alt" data-g="dealer" aria-pressed="${dealer}">Mazziere: ${dealer?'sì':'no'}</button>`;
    bar+=`<button class="${t?.turn?'alt':''}" data-g="new">${armedNew?'Tocca ancora per annullare':t?.turn?'Annulla mano':'Distribuisci'}</button>`;
  }
  area.innerHTML=`<div class="felt">${h}</div><div class="bar">${bar}</div>`;
}
// col mazziere la puntata si paga o si perde da sola; "bank" è quanto arriva dal banco
function settle(){
  const t=table();
  if(!t?.bank||t.turn||!me||me.paid===t.g.n||!t.g.ids.includes(uid))return;
  if(busy)return setTimeout(settle,500);
  const d=data(),x=t.hands.find(h=>h.p.id===uid),c=Math.round(S.pot*100);
  d.paid=t.g.n;
  if(c>0){
    d.out+=c;d.bank=n(me.bank)+(wins(x,t.bank)?c:-c);
    d.m=[...d.m,{t:Math.max(Date.now(),...list.flatMap(p=>(p.m||[]).map(y=>y.t+1))),take:c}];
  }
  write(async()=>{await mine(d);prev=null});
}
area.onclick=e=>{
  const k=e.target.closest('[data-g]')?.dataset.g;if(!k||!db||!me)return;
  if(k==='dealer'){dealer=!dealer;cards();return}
  const t=table(),d=data();
  if(k==='new'){
    if(t?.turn&&!armedNew){armedNew=true;cards();return}
    armedNew=false;
    if(t?.bank&&!t.turn&&t.g.ids.includes(uid)&&me.paid!==t.g.n)return settle();
    const ids=list.filter(p=>!p.gone).map(p=>p.id),k2=(t?.g.n||0)+1;
    d.g={n:k2,seed:crypto.getRandomValues(new Uint32Array(1))[0],ids,dealer:dealer&&ids.length===1};d.a={n:k2,acts:''};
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
