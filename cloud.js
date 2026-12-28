// Collegamento a Supabase. La chiave "publishable" è pubblica: può stare su GitHub.
(()=>{
const URL_='https://whqtbtmauedscvaligvj.supabase.co/rest/v1/rpc/',KEY='sb_publishable_fexs8BK5p2my77MWLqdd_w_R6eoVpoz';
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const uuid=()=>crypto.randomUUID();
const me=get('uid')||uuid(),secret=get('secret')||uuid();set('uid',me);set('secret',secret);
const clean=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12);
let room=clean(new URLSearchParams(location.search).get('stanza'))||clean(get('stanza'));
if(room.length<4)room=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
set('stanza',room);history.replaceState(null,'','?stanza='+room);
async function rpc(fn,args){
  const r=await fetch(URL_+fn,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(args)});
  if(!r.ok)throw new Error(await r.text());
  const t=await r.text();return t?JSON.parse(t):null;
}
let cb,fail,version=null,chain=Promise.resolve(),errors=0;
// legge la stanza solo quando qualcosa è cambiato; le letture vanno in fila
const refresh=()=>chain=chain.then(async()=>{
  try{
    const v=await rpc('room_version',{p_room:room});errors=0;
    if(v===version)return;
    const rows=await rpc('get_room',{p_room:room});version=v;
    cb({docs:rows.map(x=>({id:x.id,data:()=>x.data}))});
  }catch(e){if(++errors===4&&fail)fail(e)}
});
async function loop(){if(!document.hidden)await refresh();setTimeout(loop,1200)}
const db={
  collection:()=>({onSnapshot:(f,e)=>{cb=f;fail=e;loop()}}),
  doc:()=>({
    set:async d=>{await rpc('save_player',{p_room:room,p_id:me,p_secret:secret,p_data:d});await refresh()},
    delete:async()=>{await rpc('reset_room',{p_room:room,p_id:me,p_secret:secret});await refresh()}
  })
};
window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>me,isOwner:async()=>false}:null};

// codice stanza e invito
addEventListener('DOMContentLoaded',()=>{
  const box=document.querySelector('#join .box');
  box.insertAdjacentHTML('afterbegin','<div class="label">Codice stanza</div><input class="field" id="room" maxlength="12" autocapitalize="characters" autocomplete="off">');
  const f=document.getElementById('room');f.value=room;
  f.addEventListener('change',()=>{const c=clean(f.value);if(c.length>=4){set('stanza',c);location.search='?stanza='+c}else f.value=room});
  const invite=async()=>{
    const url=location.origin+location.pathname+'?stanza='+room;
    try{if(navigator.share)await navigator.share({title:'Sette e mezzo',text:'Stanza '+room,url});else{await navigator.clipboard.writeText(url);alert('Link copiato: '+url)}}catch(e){}
  };
  for(const where of ['join','rank']){
    const b=document.createElement('button');b.className='alt full';b.textContent='Invita amici · '+room;b.onclick=invite;
    document.querySelector(where==='join'?'#join .box':'#rank').append(b);
  }
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
})();
