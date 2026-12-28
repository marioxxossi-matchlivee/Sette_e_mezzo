// Stanze con carte digitali, conta carte, blocco zoom
(()=>{
['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
const el=(tag,props,where)=>{const e=Object.assign(document.createElement(tag),props);where&&where.append(e);return e};
el('style',{textContent:`
html{touch-action:pan-x pan-y}*{-webkit-tap-highlight-color:transparent}
body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input{-webkit-user-select:text;user-select:text}
.well{position:relative}
#cards{position:fixed;inset:0;z-index:8;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 40%,#1b8a62,#0a4a33 60%,#04241a);text-align:center;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}
#cards[hidden],#back[hidden]{display:none}#cards button{min-height:44px}
#cards header{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;gap:8px}
.felt{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;justify-content:safe center;align-items:center;gap:8px;padding:4px 8px}
.pot{padding:6px 18px;border-radius:99px;background:#0008;border:2px solid var(--gold);font:800 1.1rem var(--serif);color:var(--gold)}
.others{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.hand{padding:4px 6px;border-radius:14px;border:2px solid transparent}.hand b{display:block;margin-bottom:4px}
.hand em{margin-left:8px;padding:1px 10px;border-radius:99px;background:#000a;font-style:normal;color:var(--gold)}
.hand>div{display:flex;justify-content:center;gap:4px}
.pc{width:64px;height:96px;flex:0 1 auto;min-width:40px;filter:drop-shadow(0 4px 4px #0008)}
.others .pc{width:44px;height:66px;min-width:30px}.hand.me .pc{width:92px;height:138px;min-width:52px}
.deal{animation:deal .45s ease-out both}@keyframes deal{from{opacity:0;transform:translate(70px,-90px) rotate(35deg) scale(.6)}}
.turn{border-color:var(--gold);box-shadow:0 0 16px #e3bd6288}
.result{margin:0;padding:8px 22px;border-radius:99px;background:var(--ivory);color:#2b1d05;font:800 1.2rem var(--serif)}
#cards footer{background:#0009;border-top:2px solid var(--gold);border-radius:20px 20px 0 0;padding:8px 10px}
#cards footer p{margin:0 0 8px}.bar{display:flex;gap:8px}.bar button{flex:1;font-size:1.05rem}
.chips{display:flex;justify-content:center;gap:8px;margin-bottom:8px}
#cards .chips button{width:54px;height:54px;padding:0;border-radius:50%;border:4px dashed #fff;background:#8e1b2c;color:#fff;font-weight:800}
#cards .chips button:disabled{opacity:.35}#cards .link{background:none;border:0;color:var(--gold);text-decoration:underline}
#back{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);z-index:8}#toast{z-index:30}
#count{position:fixed;inset:0;z-index:20;overflow-y:auto;background:radial-gradient(circle at 50% 0,#12503a,#04170f 70%);padding:calc(env(safe-area-inset-top,0px) + 10px) 12px calc(env(safe-area-inset-bottom,0px) + 16px)}
#count[hidden]{display:none}#count>div{max-width:516px;margin:auto;display:flex;flex-direction:column;gap:10px}
#count header{display:flex;justify-content:space-between;align-items:center}#count header b{font:800 2rem var(--serif);color:var(--gold)}
#count button{min-height:44px}.verdict{text-align:center;border-radius:20px;padding:12px;background:#0007;border:2px solid #ffffff22}
.verdict h2{margin:6px 0 0;font:800 2rem var(--serif)}.verdict p{margin:4px 0 0}
.verdict.go{background:#8a6a1c;border-color:var(--gold)}.verdict.stop{background:#146c46;border-color:#5fe0a0}.verdict.bad{background:#7d1f2b}
.verdict>div{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;align-items:center}.verdict strong{font-size:1.5rem;margin-left:8px}
.mini{width:28px;height:40px;border-radius:5px;background:#fff;color:#222;display:grid;place-content:center;font-weight:900}
.meter{display:grid;grid-template-columns:1fr auto;gap:3px}.meter i{grid-column:1/-1;height:9px;border-radius:9px;background:#ffffff1c;overflow:hidden}
.meter u{display:block;height:100%;background:var(--gold)}.meter.win u{background:#4fd694}.meter.lose u{background:#e0596b}
.cmp{display:flex;gap:8px}.cmp>div{flex:1;text-align:center;padding:8px;border-radius:12px;border:2px solid #ffffff22}.cmp b{display:block;font-size:1.5rem}.cmp .sel{border-color:var(--gold);background:#e3bd6226}
.keys{display:grid;grid-template-columns:repeat(12,1fr);gap:6px}.keys button{grid-column:span 3;padding:6px 0;border-radius:10px;border:0;background:#fbf5e3;color:#1c140a;font:900 1.4rem var(--serif)}
.keys button:nth-child(n+5){grid-column:span 4}.keys button:nth-child(n+8){grid-column:span 4}.keys button:nth-child(n+8){grid-column:span 6}.keys button:nth-child(5),.keys button:nth-child(6),.keys button:nth-child(7){grid-column:span 4}
.keys button small{display:block;font:600 .75rem system-ui}.keys button:disabled{opacity:.25}
.opts{display:flex;gap:8px;align-items:center;justify-content:center}.opts button{flex:1;border-radius:12px;border:1px solid var(--gold2);background:#0005;color:var(--ivory)}.opts span{flex:2;text-align:center}
`},document.head);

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

// ---- carte digitali: tavolo a tutto schermo, mano guidata ----
const COL=['#b97f00','#c0182b','#1457b8','#1d7a2e'],SUIT=['DENARI','COPPE','SPADE','BASTONI'];
const ICON=[
 '<circle r="14" fill="#f4bd1c" stroke="#8a6200" stroke-width="2"/><circle r="9" fill="none" stroke="#8a6200" stroke-width="1.5"/><path d="M0-6L2-2 6 0 2 2 0 6-2 2-6 0-2-2z" fill="#8a6200"/>',
 '<path d="M-12-13H12C12-2 7 3 2.500 4V9L9 14H-9L-2.500 9V4C-7 3-12-2-12-13z" fill="#c0182b"/><path d="M-10-8H10" stroke="#f4bd1c" stroke-width="3"/>',
 '<path d="M0-15L4-9V5H-4V-9z" fill="#1457b8"/><path d="M-10 5H10V9H-10zM-2.500 9H2.500V14H-2.500z" fill="#0c2f66"/>',
 '<path d="M-3 15L-7-7Q-8-15 0-15T7-7L3 15z" fill="#1d7a2e"/><path d="M-2-9V9M2-5V4" stroke="#fff" stroke-width="1.2" opacity=".6"/>'];
const icon=(s,x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})">${ICON[s]}</g>`;
const FIG={8:'<path d="M-9 17Q-9-1 0-1T9 17z"/><circle cy="-7" r="7"/><path d="M-10-10Q-6-20 6-17L11-10z"/>',9:'<path d="M-12 17L-9 5 1-4-4-3-12 1-14-5 0-16 2-21 6-15Q17-7 12 17z"/>',10:'<path d="M-15 12L-17-13-7-3 0-17 7-3 17-13 15 12z"/><path d="M-15 15H15V20H-15z"/>'};
function svg(c,cls,style=''){
  const open=`<svg class="pc ${cls}" style="${style}" viewBox="0 0 60 90"`;
  if(c==null)return `${open}><rect x="1" y="1" width="58" height="88" rx="7" fill="#8e1b2c" stroke="#fff" stroke-width="2.5"/><rect x="7" y="7" width="46" height="76" rx="4" fill="none" stroke="#f0c75e" stroke-width="1.5"/><path d="M30 24L48 45 30 66 12 45z" fill="#f0c75e"/><text x="30" y="50" text-anchor="middle" font-size="13" font-weight="800" fill="#8e1b2c">7½</text></svg>`;
  const s=c/10|0,v=c%10+1,name=c===9?'★ MATTA':v>7?['FANTE','CAVALLO','RE'][v-8]:SUIT[s];
  return `${open} role="img" aria-label="${v} di ${SUIT[s].toLowerCase()}"><rect x="1" y="1" width="58" height="88" rx="7" fill="#fff" stroke="${c===9?'#f4bd1c':'#777'}" stroke-width="${c===9?3:1}"/><text x="13" y="23" text-anchor="middle" font-size="22" font-weight="900" font-family="system-ui" fill="${COL[s]}" letter-spacing="-1">${v}</text>${v>7?icon(s,47,15,.55)+`<g fill="${COL[s]}" transform="translate(30 52)">${FIG[v]}</g>`:icon(s,13,35,.5)+icon(s,36,54,1.25)}<text x="30" y="84" text-anchor="middle" font-size="8.500" font-weight="800" font-family="system-ui" fill="#222">${name}</text></svg>`;
}
function deck(seed){
  let x=seed>>>0;const rnd=()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};
  const d=Array.from({length:40},(_,i)=>i);
  for(let i=39;i>0;i--){const j=rnd()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}
  return d;
}
const val=c=>c===9?'m':c%10+1; // carta 9 = re di denari
// la mano si ricostruisce da seme + mosse, uguale su tutti i telefoni
const MIN=20; // puntata minima in centesimi
const paidIn=(p,g)=>p.b?.n===g.n?p.b.c:0;
function table(){
  const g=list.map(p=>p.g).filter(Boolean).sort((x,y)=>y.n-x.n)[0];if(!g)return null;
  const d=deck(g.seed),ps=g.ids.map(id=>list.find(p=>p.id===id)).filter(Boolean);
  let next=g.ids.length+(g.dealer?1:0),turn=null,bank=null;
  // prima si guarda la carta e si punta (o si passa), poi si gioca
  const todo=ps.filter(p=>p.b?.n!==g.n&&!p.gone&&!(g.out||[]).includes(p.id));
  const hands=ps.map(p=>({p,cards:[d[g.ids.indexOf(p.id)]],fold:p.b?.n!==g.n||!!p.b.fold}));
  for(const h of hands)h.s=score(h.cards.map(val));
  if(!todo.length)for(const h of hands){
    if(h.fold)continue;
    let done=false;
    for(const a of (h.p.a?.n===g.n?h.p.a.acts:'')){
      if(a==='c')h.cards.push(d[next++%40]);else done=true;
    }
    h.s=score(h.cards.map(val));
    if(!done&&h.s<15){turn=h.p.id;break}
  }
  if(g.dealer){
    bank={cards:[d[g.ids.length]]};
    // il mazziere gioca per ultimo: chiede carta finché non batte (pari compreso) almeno metà dei giocatori
    const live=hands.filter(h=>!h.fold);
    if(!todo.length&&!turn)while(live.filter(h=>h.s>15||h.s<=score(bank.cards.map(val))).length*2<live.length)bank.cards.push(d[next++%40]);
    bank.s=score(bank.cards.map(val));
  }
  return{g,hands,turn,bank,todo,over:!todo.length&&!turn};
}
const wins=(x,bank)=>!x.fold&&x.s<=15&&(bank.s>15||x.s>bank.s);
const winners=t=>{if(t.bank)return t.hands.filter(x=>wins(x,t.bank));const ok=t.hands.filter(x=>!x.fold&&x.s<=15),top=Math.max(...ok.map(x=>x.s));return ok.filter(x=>x.s===top)};
// senza mazziere: da ogni avversario si vince al massimo quanto si è puntato, l'eccedenza torna a chi l'ha messa
function payouts(t){
  const ok=t.hands.filter(x=>!x.fold&&x.s<=15),pay={};if(!ok.length)return pay;
  const c=x=>paidIn(x.p,t.g),add=(x,v)=>{if(v>0)pay[x.p.id]=(pay[x.p.id]||0)+v};
  let prev=0,carry=t.g.pot;
  for(const L of [...new Set(ok.map(c))].sort((a,b)=>a-b)){
    const sum=carry+t.hands.reduce((a,x)=>a+Math.min(c(x),L)-Math.min(c(x),prev),0);
    const elig=ok.filter(x=>c(x)>=L),top=Math.max(...elig.map(x=>x.s)),w=elig.filter(x=>x.s===top);
    w.forEach((x,i)=>add(x,Math.floor(sum/w.length)+(i?0:sum%w.length)));
    prev=L;carry=0;
  }
  t.hands.forEach(x=>add(x,c(x)-prev));
  return pay;
}
// chi deve ancora regolare la mano finita
const owes=t=>!t||!t.over?[]:(t.bank?t.hands.filter(x=>paidIn(x.p,t.g)):t.hands.filter(x=>payouts(t)[x.p.id])).map(x=>x.p).filter(p=>(!p.gone||p.id===uid)&&p.paid!==t.g.n);
const eligible=()=>list.filter(p=>!p.gone&&Math.round(cash(p)*100)>=MIN);
const area=el('div',{id:'cards',hidden:true},document.body);
const back=el('button',{id:'back',textContent:'🂠 Torna al tavolo',hidden:true},document.body);
let dealer=true,bet=0,small=false,seen=new Set(),timer=0;
const eur=c=>num(c/100)+' €';
const later=(f,ms)=>{if(!timer)timer=setTimeout(()=>{timer=0;f()},ms)};
function hand(name,id,cards,info,open,cls,g){
  return `<div class="hand ${cls}"><b>${name}${info?`<em>${info}</em>`:''}</b><div>${cards.map((c,i)=>{const show_=open||i>0,k=g.n+':'+id+':'+i+':'+show_,fresh=!seen.has(k);seen.add(k);return svg(show_?c:null,fresh?'deal':'',fresh?`animation-delay:${i*.25}s`:'')}).join('')}</div></div>`;
}
function cards(){
  const dig=mode()==='digitali'&&!!me&&!me.gone;
  area.hidden=!dig||small;back.hidden=!dig||!small;
  if(area.hidden){if(me?.gone&&owes(table()).some(p=>p.id===uid))later(settle,500);return}
  const t=table(),active=list.filter(p=>!p.gone),driver=active[0]?.id===uid,over=!t||t.over;
  const owed=owes(t);
  const label=x=>x.fold&&t.over?'PASSA':show(x.s)+(x.s>15?' · SBALLATO':'');
  let top='',mid='',low='',dock='',msg='';
  if(t){
    if(t.bank)top=hand('Mazziere','bank',t.bank.cards,over?label(t.bank):'',over,'',t.g);
    for(const x of t.hands){
      const mine_=x.p.id===uid,open=mine_||over||x.s>15;
      const h=hand(mine_?'Tu':esc(x.p.name),x.p.id,x.cards,open?label(x):'',open,(mine_?'me':'')+(x.p.id===t.turn?' turn':''),t.g);
      if(mine_)low=h;else mid+=h;
    }
    if(over){
      const w=winners(t);
      msg=!t.hands.length?'Mano annullata':t.hands.some(x=>x.p.id===uid&&x.fold)?'Hai passato':t.bank?(w.some(x=>x.p.id===uid)?'Hai vinto! 🎉':t.g.ids.includes(uid)?'Vince il mazziere':w.length?'Battono il mazziere: '+w.map(x=>esc(x.p.name)).join(', '):'Vince il mazziere'):w.some(x=>x.p.id===uid)?(w.length>1?'Pareggio!':'Hai vinto! 🎉'):w.length?'Vince '+w.map(x=>esc(x.p.name)).join(' e '):'Tutti sballati: il piatto resta';
    }
  }
  const waiting=a=>`<p>Aspetto ${a.map(p=>esc(p.name)).join(', ')}…</p>`;
  if(t&&t.todo.length){
    if(t.todo.some(p=>p.id===uid)){
      const max=Math.max(0,Math.round(cash(me)*100)-MIN);bet=Math.min(bet,max);
      dock=`<p>Guarda la tua carta. Puntata: <strong>${eur(MIN+bet)}</strong></p><div class="chips">${[20,50,100,200,500].map(c=>`<button data-chip="${c}" ${bet+c>max?'disabled':''}>+${c<100?c+'c':c/100+'€'}</button>`).join('')}</div><div class="bar"><button class="alt" data-g="zero">Azzera</button><button class="alt" data-g="fold">Passa (−${eur(MIN)})</button><button class="take" data-g="bet">Punta</button></div>`;
    }else dock=waiting(t.todo)+(driver?'<div class="bar"><button class="alt" data-g="force">Vai avanti senza aspettare</button></div>':'');
  }else if(!over){
    if(t.turn===uid)dock='<p>Tocca a te</p><div class="bar"><button data-g="c">Carta</button><button class="take" data-g="s">Sto</button></div>';
    else dock=`<p>Gioca ${esc(list.find(p=>p.id===t.turn)?.name||'')}…</p>`+(driver?'<div class="bar"><button class="alt" data-g="void">Annulla mano</button></div>':'');
  }else if(owed.some(p=>p.id===uid)){dock='<p>Pago la mano…</p>';later(settle,1800)}
  else if(owed.length)dock=waiting(owed);
  else if(!eligible().length)dock='<p>Saldo insufficiente per la puntata minima</p>';
  else{dock='<p>Nuova mano tra poco…</p>';if(driver)later(deal,t?4000:900)}
  if(driver)dock+=`<button class="link" data-g="dealer">Mazziere automatico (prossima mano): ${dealer?'sì':'no'}</button>`;
  area.innerHTML=`<header><button data-g="exit">⏻ Esci</button><span>Saldo <b>${eur(Math.round(cash(me)*100))}</b></span><button data-g="menu">☰ Menu</button></header>
<div class="felt">${top}<div class="pot">Piatto ${eur(Math.round(S.pot*100))}</div>${msg?`<p class="result">${msg}</p>`:''}<div class="others">${mid}</div>${low}</div><footer>${dock}</footer>`;
}
// invio di una modifica; se c'è già un salvataggio in corso riprova
function send(change){
  if(busy)return setTimeout(()=>send(change),400);
  const d=change();if(d)write(async()=>{await mine(d);prev=null});
}
const move=(d,kind,c)=>d.m=[...d.m,{t:Math.max(Date.now(),...list.flatMap(p=>(p.m||[]).map(y=>y.t+1))),...(kind==='put'?{put:split(c)}:{take:c})}];
const deal=()=>send(()=>{
  const t=table();if(t&&(!t.over||owes(t).length))return;
  const ids=eligible().map(p=>p.id);if(!ids.length)return;
  bet=0;
  return{...data(),g:{n:(t?.g.n||0)+1,seed:crypto.getRandomValues(new Uint32Array(1))[0],ids,pot:Math.round(S.pot*100),dealer}};
});
// pagamento automatico; "bank" è quanto arriva dal mazziere (o va a lui)
const settle=()=>send(()=>{
  const t=table();if(!owes(t).some(p=>p.id===uid))return;
  const d=data(),w=winners(t),i=w.findIndex(x=>x.p.id===uid);
  const c=t.bank?paidIn(me,t.g):payouts(t)[uid];
  d.paid=t.g.n;
  if(c>0){d.out+=c;if(t.bank)d.bank=n(me.bank)+(i<0?-c:c);move(d,'take',c)}
  return d;
});
back.onclick=()=>{small=false;cards()};
area.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled||!db||!me)return;
  const k=b.dataset.g;
  if(b.dataset.chip){bet+=+b.dataset.chip;return cards()}
  if(k==='zero'){bet=0;return cards()}
  if(k==='dealer'){dealer=!dealer;return cards()}
  if(k==='menu'){small=true;return cards()}
  if(k==='exit')return document.querySelector('[data-a="exit"]').click();
  send(()=>{
    const t=table(),d=data();if(!t)return;
    if(k==='bet'||k==='fold'){
      if(!t.todo.some(p=>p.id===uid))return;
      const c=Math.min(MIN+(k==='bet'?bet:0),Math.round(cash(me)*100));
      d.b={n:t.g.n,c,fold:k==='fold'};d.in+=c;move(d,'put',c);
    }else if(k==='force')d.g={...t.g,out:t.todo.map(p=>p.id)};
    else if(k==='void')d.g={n:t.g.n+1,seed:0,ids:[],pot:0};
    else{if(t.turn!==uid)return;d.a={n:t.g.n,acts:(me.a?.n===t.g.n?me.a.acts:'')+k}}
    return d;
  });
};

// ---- conta carte (solo "Nunzio", stanze con carte vere) ----
const KEYS=['1','2','3','4','5','6','7','f','m'],LABEL={f:'Figura',m:'Matta (Re 🪙)'},FULL={f:11,m:1};
const num_=k=>k==='f'?8:k==='m'?'m':+k;
let st={out:[],hand:[],toHand:false,opp:1,stop:10,tie:'split'};
try{Object.assign(st,JSON.parse(localStorage.getItem('conta:'+new URLSearchParams(location.search).get('stanza'))))}catch(e){}
const save=()=>{try{localStorage.setItem('conta:'+new URLSearchParams(location.search).get('stanza'),JSON.stringify(st))}catch(e){}};
const left=k=>(FULL[k]||4)-[...st.out,...st.hand].filter(x=>x===k).length;
// stima per simulazione: si mescolano le carte rimaste e gli avversari le pescano davvero (senza ripescare le stesse)
function advise(){
  const rest=KEYS.flatMap(k=>Array(Math.max(0,left(k))).fill(num_(k))),hand=st.hand.map(num_),s=score(hand);
  let x=12345;const rnd=()=>(x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296;
  const N=12000,T=[];for(let t=s+1;t<=15;t++)T.push(t);
  const zero=()=>({w:0,t:0,v:0}),stay=zero(),draws=T.map(zero),d=rest.slice();
  // pesca dal mazzo mescolato, gli avversari stanno da st.stop
  function play(from,mine,out){
    let i=from,top=0,ties=0;
    for(let o=0;o<st.opp&&i<d.length;o++){
      const h=[d[i++]];let v=score(h);
      while(v<st.stop&&i<d.length){h.push(d[i++]);v=score(h)}
      if(v>15)continue;
      if(v>top){top=v;ties=1}else if(v===top)ties++;
    }
    if(mine>top){out.w++;out.v++}else if(mine===top){out.t++;if(st.tie==='split')out.v+=1/(ties+1)}
  }
  for(let n_=0;n_<N;n_++){
    for(let i=0;i<d.length;i++){const j=i+(rnd()*(d.length-i)|0);[d[i],d[j]]=[d[j],d[i]]}
    if(s<=15)play(0,s,stay);
    if(s<15&&d.length)T.forEach((t,k)=>{
      const h=hand.slice();let i=0,v;
      do{h.push(d[i++]);v=score(h)}while(v<t&&i<d.length);
      if(v<=15)play(i,v,draws[k]);
    });
  }
  const draw=draws.reduce((a,b)=>b.v>a.v?b:a,zero());
  const pc=o=>({w:o.w/N,t:o.t/N,v:o.v/N});
  const bust=rest.length?rest.filter(c=>score([...hand,c])>15).length/rest.length:0;
  return{s,bust,stay:pc(stay),draw:pc(draw),canDraw:s<15&&rest.length>0};
}
const panel=el('div',{id:'count',hidden:true},document.body);
const pct=x=>Math.round(x*100)+'%';
const tile=k=>`<span class="mini">${k==='f'?'½':k==='m'?'★':k}</span>`;
const meter=(name,v,cls)=>`<div class="meter ${cls}"><span>${name}</span><b>${pct(v)}</b><i><u style="width:${v*100}%"></u></i></div>`;
function count_(){
  if(panel.hidden)return;
  const total=KEYS.reduce((t,k)=>t+left(k),0);
  let res='<div class="verdict"><h2>Qual è la tua carta?</h2><p>Segna le carte uscite, poi scegli “La mia mano”.</p></div>';
  if(st.hand.length){
    const a=advise(),go=a.canDraw&&a.draw.v>a.stay.v,best=go?a.draw:a.stay;
    res=`<div class="verdict ${a.s>15?'bad':go?'go':'stop'}"><div>${st.hand.map(tile).join('')}<strong>${show(a.s)}</strong></div><h2>${a.s>15?'SBALLATO':go?'CHIEDI CARTA':'STAI'}</h2></div>`;
    if(a.s<=15)res+=meter('Vinci da solo',best.w,'win')+meter('Pareggi',best.t,'')+meter('Perdi',Math.max(0,1-best.w-best.t),'lose')+`<div class="cmp"><div class="${go?'':'sel'}">Se stai<b>${pct(a.stay.v)}</b></div><div class="${go?'sel':''}">Se chiedi<b>${a.canDraw?pct(a.draw.v):'–'}</b></div></div>`+meter('Rischio di sballare se chiedi',a.bust,'lose');
  }
  panel.innerHTML=`<div><header><div><b>${total}</b> carte nel mazzo</div><button class="alt" data-c="close">✕</button></header>
${res}
<div class="tabs"><button class="${st.toHand?'':'sel'}" data-c="seen">Carte uscite</button><button class="${st.toHand?'sel':''}" data-c="mine">La mia mano</button></div>
<div class="keys">${KEYS.map(k=>`<button data-k="${k}" ${left(k)>0?'':'disabled'}>${k==='f'?'Figura':k==='m'?'Matta':k}<small>${left(k)} · ${pct(total?left(k)/total:0)}</small></button>`).join('')}</div>
<div class="opts"><button data-c="less">−</button><span>Avversari: <b>${st.opp}</b></span><button data-c="more">+</button></div>
<div class="opts"><button data-c="stop">Stanno da ${show(st.stop)}</button><button data-c="tie">Pari: ${st.tie==='split'?'si divide':'perdo'}</button></div>
<div class="opts"><button data-c="undo">↶ Annulla</button><button data-c="end">Fine mano</button><button data-c="deck">Mazzo nuovo</button></div></div>`;
}
let order=[];
panel.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const {k,c}=b.dataset;
  if(k&&left(k)>0){const to=st.toHand?'hand':'out';st[to].push(k);order.push(to)}
  if(c==='close')panel.hidden=true;
  if(c==='seen'||c==='mine')st.toHand=c==='mine';
  if(c==='less')st.opp=Math.max(1,st.opp-1);
  if(c==='more')st.opp=Math.min(11,st.opp+1);
  if(c==='stop')st.stop=st.stop>=12?8:st.stop+1;
  if(c==='tie')st.tie=st.tie==='split'?'lose':'split';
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
