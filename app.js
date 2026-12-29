'use strict';
const KEY='palestra.v1';
const BASE={profile:null,gyms:[{name:'La mia palestra',equip:['bike','walk','mat']}],gym:0,history:[],live:null,minutes:60,type:null,check:null,notes:{},photos:{},custom:[],blocked:{},walks:[]};
let S=load();
function load(){try{return {...structuredClone(BASE),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return structuredClone(BASE)}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{alert('Spazio non disponibile: dati non salvati.')}}
const $=s=>document.querySelector(s), view=$('#view');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tab='today', tick=null, lock=null;
const addMachine=c=>{if(!MACHINES.some(m=>m.code===c.code)&&TYPES[c.type])MACHINES.push({line:'Mie',code:c.code,name:c.name,type:c.type})};
S.custom.forEach(addMachine);
const photo=id=>/^data:image\//.test(S.photos[id]||'')?`<img class="shot" src="${esc(S.photos[id])}" alt="La mia foto della macchina">`:'';
// Foto ridotta a 480 px: resta solo sul telefono
async function shrink(file){
 const img=new Image(),u=URL.createObjectURL(file);img.src=u;await img.decode();
 const k=Math.min(1,480/Math.max(img.width,img.height)),c=document.createElement('canvas');
 c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 URL.revokeObjectURL(u);return c.toDataURL('image/jpeg',.6);
}
// Seduta rimasta aperta da un giorno passato: salva quello che hai fatto
function closeStale(){
 const L=S.live;if(!L||L.date===isoDay())return;
 if(L.ex.some(x=>x.log.some(s=>s.done)))record(L,{effort:0,back:0,knee:0});
 S.live=null;save();
}
function record(L,score){
 const did=L.ex.filter(x=>x.log.some(s=>s.done));
 if(!did.length)return; // niente di fatto: non conta come seduta
 S.history.push({date:L.date,type:L.type,...score,cardio:did.reduce((a,x)=>a+minutesOf(x),0),ex:L.ex.map(x=>({id:x.id,n:x.n,feel:x.feel,pain:x.skipped,sets:x.log}))});
}

function go(t){tab=t;render();scrollTo(0,0)}
function render(){
 clearInterval(tick);
 closeStale();
 $('#tabs').hidden=!S.profile||!!S.live;
 document.querySelectorAll('nav button').forEach(b=>b.dataset.go===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 if(!S.profile)return profileView(true);
 if(S.live)return liveView();
 ({today:todayView,path:pathView,gym:gymView,me:()=>profileView(false)})[tab]();
}
const chips=(name,opts,sel,multi)=>`<div class="row" data-group="${name}" ${multi?'data-multi':''}>${opts.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${multi?sel.includes(v):String(sel)===String(v)}">${l}</button>`).join('')}</div>`;

function profileView(first){
 const p=S.profile||{goal:'habit',exp:'0',days:5,limits:[],cleared:false,start:isoDay(),end:''};
 const end=p.end||isoDay(new Date(Date.now()+105*DAY));
 view.innerHTML=`<h1>${first?'👋 Iniziamo':'👤 Io'}</h1>
 <form id="pf" novalidate>
 <div class="card">
  <fieldset><legend>🎯 Obiettivo</legend>${chips('goal',[['habit','Costanza'],['muscle','Massa'],['joints','Schiena e ginocchia'],['fit','Fiato']],p.goal)}</fieldset>
  <label for="end">Entro il</label><input id="end" type="date" required value="${end}">
  <fieldset><legend>Esperienza</legend>${chips('exp',[['0','Quasi zero'],['1','Un po’'],['2','Buona']],p.exp)}</fieldset>
  <fieldset><legend>Giorni a settimana</legend>${chips('days',[[2,'2'],[3,'3'],[4,'4'],[5,'5']],p.days)}</fieldset>
 </div>
 <div class="card">
  <div class="row"><div><label for="age">Età</label><input id="age" inputmode="numeric" required value="${esc(p.age)}"></div>
  <div><label for="h">Altezza cm</label><input id="h" inputmode="numeric" required value="${esc(p.height)}"></div>
  <div><label for="w">Peso kg</label><input id="w" inputmode="decimal" required value="${esc(p.weight)}"></div></div>
  <label for="sex">Sesso</label><select id="sex">${[['','Preferisco non dirlo'],['m','Uomo'],['f','Donna']].map(([v,l])=>`<option value="${v}" ${p.sex===v?'selected':''}>${l}</option>`).join('')}</select>
 </div>
 <div class="card note">
  <fieldset><legend>⚠️ Limiti</legend>${chips('limits',[['back','Schiena'],['knee','Ginocchia'],['shoulder','Spalle'],['heart','Cuore / pressione']],p.limits,true)}</fieldset>
  <fieldset><legend>🩺 Un medico o fisio ti ha dato l’ok ai pesi?</legend>${chips('cleared',[['no','Non ancora'],['yes','Sì']],p.cleared?'yes':'no')}</fieldset>
  <p class="mut">Prima di iniziare compila il <a href="https://vancouver.ca/files/cov/parq-plus.pdf" target="_blank" rel="noopener">PAR-Q+</a>. L’app non è un parere medico.</p>
 </div>
 <p id="err" class="mut" role="alert"></p>
 <button class="pri">${first?'Crea il mio piano':'Salva'}</button></form>
 ${first?'':`<div class="card" style="margin-top:16px"><h2>💾 Dati</h2><p class="mut">Restano solo su questo telefono.</p><div class="row"><button type="button" id="exp">Esporta</button><button type="button" id="imp">Importa</button></div><input id="file" type="file" accept="application/json" hidden></div>`}`;
 const val={goal:p.goal,exp:p.exp,days:p.days,limits:[...p.limits],cleared:p.cleared?'yes':'no'};
 bindChips(val);
 $('#pf').onsubmit=e=>{e.preventDefault();
  const n=id=>parseFloat($('#'+id).value.replace(',','.'));
  const age=n('age'),height=n('h'),weight=n('w');
  if(!(age>=16&&age<=95&&height>=120&&height<=230&&weight>=35&&weight<=250&&$('#end').value>isoDay())){$('#err').textContent='❌ Controlla età (16-95), altezza, peso e data.';return}
  S.profile={goal:val.goal,exp:val.exp,days:+val.days,limits:val.limits,cleared:val.cleared==='yes'&&true,age,height,weight,sex:$('#sex').value,start:p.start,end:$('#end').value};
  save();go(first?'gym':'today')};
 if(!first){
  $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='palestra-backup.json';a.click()};
  $('#imp').onclick=()=>$('#file').click();
  $('#file').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!d.profile||!Array.isArray(d.history)||!Array.isArray(d.gyms))throw 0;S={...structuredClone(BASE),...d};save();location.reload()}catch{alert('File non valido.')}};
 }
}
function bindChips(val,after){
 view.querySelectorAll('[data-group]').forEach(g=>g.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const k=g.dataset.group,v=b.dataset.v;
  if('multi' in g.dataset){const i=val[k].indexOf(v);i<0?val[k].push(v):val[k].splice(i,1);b.setAttribute('aria-pressed',i<0)}
  else{val[k]=v;g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}
  after?.(k,v)});
}
function session(date,offset=0){
 const g=S.gyms[S.gym],p=S.profile,ph=phase(p.start,p.end,date);
 const type=(date===isoDay()&&S.type?.date===date&&S.type.v)||dayType(p.days,date);
 let list=buildSession({profile:p,equip:g.equip,minutes:S.minutes,type,k:ph.k,seed:variant(S.history,offset),blocked:S.blocked});
 if(date===isoDay()&&S.check?.date===date)list=adapt(list,S.check);
 return {ph,type,list};
}
const rows=l=>l.map(x=>`<div class="ex">${thumb(x.id)||`<span class="ic" aria-hidden="true">${x.ic}</span>`}<div><b>${esc(x.n)}</b><span class="mut">${x.sets} × ${x.reps} · ${zone(x)}</span></div></div>`).join('');
const thumb=id=>photo(id).replace('class="shot"','class="thumb"');
function calLink(date,list){
 const d=date.replaceAll('-','');
 const q=new URLSearchParams({action:'TEMPLATE',text:'🏋️ Palestra',dates:`${d}T073000/${d}T${S.minutes===60?'083000':S.minutes===45?'081500':'080000'}`,details:list.map((x,i)=>`${i+1}. ${x.n} ${x.sets}×${x.reps} (${zone(x)})`).join('\n')});
 return 'https://calendar.google.com/calendar/render?'+q;
}
function weekStrip(today){
 const p=S.profile,m=monday(today),done=daysIn(S.history,m,m+7*DAY);
 return `<ol class="week">${['L','M','M','G','V','S','D'].map((l,i)=>{const d=new Date(m+i*DAY).toISOString().slice(0,10),plan=trainDays(p.days).includes((i+1)%7),ok=done.has(d);
  return `<li class="${ok?'ok':plan?'plan':''}${d===today?' now':''}"><b>${l}</b><span role="img" aria-label="${ok?'fatta':plan?'prevista':'riposo'}">${ok?'✅':plan?'⭕':'·'}</span></li>`}).join('')}</ol>`;
}
function todayView(){
 const today=isoDay(),p=S.profile,done=S.history.some(h=>h.date===today);
 const c=S.check?.date===today?S.check:{date:today,back:'',knee:'',stiff:false};
 const s=session(today),last=S.history.at(-1);
 const t=nextDays(p.days,today,1)[0],next=new Date(t+'T12:00'),n=session(t,done?0:1);
 const areas=[['back','🔙 Schiena'],['knee','🦵 Ginocchia']];
 const ready=areas.every(([k])=>!p.limits.includes(k)||c[k]), red=c.back==='r'||c.knee==='r';
 const heart=p.limits.includes('heart')&&!p.cleared, run=streak(S.history,today), mins=cardioWeek(S.history,S.walks,today);
 view.innerHTML=`<h1>🏋️ Oggi ${done?'✅':''}</h1>
 ${weekStrip(today)}
 <p class="mut">🔥 ${run} ${run===1?'settimana':'settimane'} di fila · Sett. ${s.ph.week}/${s.ph.total} · ${s.ph.name}</p>
 ${heart?'<div class="card alert">🛑 Cuore o pressione: parla con un medico prima di allenarti.</div>':''}
 <div class="card"><h2>Come stai?</h2>
  ${areas.map(([k,l])=>`<fieldset><legend>${l}</legend>${chips('c_'+k,[['g','🟢 Bene'],['y','🟡 Fastidio'],['r','🔴 Dolore']],c[k])}</fieldset>`).join('')}
  <div class="row" data-group="c_stiff" data-multi><button type="button" data-v="1" aria-pressed="${!!c.stiff}">🥶 Rigido o freddo</button></div>
  ${last&&!done&&!last.after?`<fieldset><legend>Dopo l’ultima seduta</legend>${chips('after',[['ok','🙂 Come prima o meglio'],['worse','🙁 Peggio']],'')}</fieldset>`:''}
 </div>
 <fieldset><legend>⏱️ Minuti</legend>${chips('minutes',[[15,'15'],[30,'30'],[45,'45'],[60,'60']],S.minutes)}</fieldset>
 ${S.minutes<30?'':`<fieldset><legend>Tipo</legend>${chips('type',[['strength','💪 Forza'],['light','🌿 Leggera']],s.type)}</fieldset>`}
 ${red?'<div class="card alert"><b>🔴 Oggi niente pesi.</b><p>Se il dolore resta o peggiora, senti un medico.</p></div>':`<div class="card">${rows(s.list)}</div>`}
 <details><summary>⛔ Quando è un’emergenza</summary><p>Formicolio, debolezza o insensibilità a entrambe le gambe o ai genitali, problemi nuovi a vescica o intestino, dolore al petto: chiama il <a href="tel:112">112</a>.</p></details>
 ${heart||red?'':`<button type="button" class="pri" id="start" ${ready?'':'disabled'}>${ready?'▶️ Inizia':'☝️ Prima dimmi come stai'}</button>`}
 <div class="card" style="margin-top:16px"><h2>🚶 Fiato: ${mins}/150 min</h2><progress max="150" value="${Math.min(150,mins)}" aria-label="Minuti di attività aerobica questa settimana"></progress><button type="button" id="walk">➕ 10 min di camminata</button></div>
 <div class="card"><h2>📅 Prossima: ${next.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'short'})}</h2><p class="mut">${n.type==='strength'?'💪 Forza':'🌿 Leggera'} · ${n.list.length} esercizi</p><a class="btn" target="_blank" rel="noopener" href="${esc(calLink(t,n.list))}">➕ Metti in calendario</a></div>`;
 bindChips({c_stiff:c.stiff?['1']:[]},(k,v)=>{
  if(k==='minutes')S.minutes=+v;else if(k==='type')S.type={date:today,v};
  else if(k==='after')last.after=v;
  else S.check={...c,[k.slice(2)]:k==='c_stiff'?!c.stiff:v};
  save();const y=scrollY;render();scrollTo(0,y)});
 $('#walk').onclick=()=>{S.walks.push({date:today,min:10});save();const y=scrollY;render();scrollTo(0,y)};
 const st=$('#start');if(st)st.onclick=()=>{
  S.live={date:today,i:0,rest:0,type:S.minutes<30?'mini':s.type,ex:s.list.map(prep)};
  save();wake();render();scrollTo(0,0)};
}
function prep(x){const sg=x.load?suggest(S.history,x.id,x.assist):null;return {...x,why:sg?.why||'',log:Array.from({length:x.sets},()=>({kg:sg?.kg??'',reps:parseInt(x.reps)||'',done:false}))}}
async function wake(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.live)wake()});
function liveView(){
 const L=S.live;
 if(L.i>=L.ex.length)return endView();
 const x=L.ex[L.i];
 view.innerHTML=`<div class="bar" role="img" aria-label="Esercizio ${L.i+1} di ${L.ex.length}">${L.ex.map((_,i)=>`<i class="${i<L.i?'done':i===L.i?'now':''}"></i>`).join('')}</div>
 <h1><span aria-hidden="true">${x.ic}</span> ${esc(x.n)}</h1>
 <p class="where">📍 ${zone(x)}</p>
 ${photo(x.id)}
 <div class="card"><b>${x.sets} × ${x.reps}</b>${x.muscles?` <span class="mut">· ${x.muscles}</span>`:''}<p>${x.cue}</p>${x.load&&STEPS[x.pat]?`<ol class="steps">${STEPS[x.pat].map(t=>`<li>${t}</li>`).join('')}</ol>`:''}${x.code?`<p class="mut">${x.code} · <a href="${x.url}" target="_blank" rel="noopener">📄 Scheda</a><br>Segui la targhetta sulla macchina.</p>`:''}${x.load?'<p class="mut">Fermati con 3-4 ripetizioni ancora in canna.</p>':''}</div>
 <div class="card">${x.load?`<div class="set mut"><span></span><span>kg ${x.assist?'aiuto ':''}${x.why}</span><span>rip.</span><span></span></div>`:''}
 ${x.log.map((s,i)=>`<div class="set"><b>${i+1}</b>${x.load?`<input aria-label="kg serie ${i+1}" inputmode="decimal" data-i="${i}" data-f="kg" value="${esc(s.kg)}"><input aria-label="ripetizioni serie ${i+1}" inputmode="numeric" data-i="${i}" data-f="reps" value="${esc(s.reps)}">`:'<span style="grid-column:span 2">Serie</span>'}<button type="button" data-done="${i}" aria-pressed="${s.done}" aria-label="Serie ${i+1} fatta">✓</button></div>`).join('')}</div>
 ${x.load?`<fieldset><legend>Com’era il peso?</legend>${chips('feel',[['easy','🟢 Facile'],['ok','🟡 Giusto'],['hard','🔴 Duro']],x.feel)}</fieldset>`:''}
 ${x.load||x.code?`<label for="note">⚙️ Le mie regolazioni</label><input id="note" value="${esc(S.notes[x.id])}" placeholder="es. sedile 4"><button type="button" id="snap" style="width:100%;margin:8px 0">📷 Foto della macchina</button><input id="cam" type="file" accept="image/*" hidden>`:''}
 <div class="card" id="restbox" hidden><div class="timer" id="clock" role="timer"></div><button type="button" class="pri" id="skip">⏭️ Salta recupero</button></div>
 <div class="row"><button type="button" id="prev" aria-label="Indietro">⬅️</button>${x.kind==='cool'?'':'<button type="button" id="swap">🔄 Occupata</button>'}<button type="button" id="quit">✖️ Esci</button></div>
 <button type="button" class="pri" id="next">${L.i===L.ex.length-1?'🏁 Fine':'➡️ Avanti'}</button>
 ${L.ex[L.i+1]?`<p class="mut">Poi: <b>${esc(L.ex[L.i+1].n)}</b> · ${zone(L.ex[L.i+1])}</p>`:''}
 <button type="button" class="pri" id="pain" style="background:none;color:var(--bad);border-color:var(--bad)">🛑 Mi fa male</button>`;
 view.querySelectorAll('input[data-f]').forEach(el=>el.oninput=()=>{x.log[el.dataset.i][el.dataset.f]=el.value.replace(',','.');save()});
 // il peso della prima serie vale anche per le successive ancora vuote
 view.querySelectorAll('input[data-f=kg][data-i="0"]').forEach(el=>el.onchange=()=>{x.log.forEach((s,i)=>{if(i&&!s.kg&&!s.done){s.kg=x.log[0].kg;view.querySelector(`input[data-f=kg][data-i="${i}"]`).value=s.kg}});save()});
 view.querySelectorAll('[data-done]').forEach(b=>b.onclick=()=>{const s=x.log[b.dataset.done];s.done=!s.done;b.setAttribute('aria-pressed',s.done);L.rest=s.done&&x.load?Date.now()+90000:0;save();clock()});
 bindChips({},(k,v)=>{x.feel=v;save()});
 const note=$('#note');if(note)note.oninput=()=>{S.notes[x.id]=note.value;save()};
 const snap=$('#snap');if(snap){snap.onclick=()=>$('#cam').click();$('#cam').onchange=async e=>{try{S.photos[x.id]=await shrink(e.target.files[0]);save();render()}catch{alert('Foto non leggibile.')}}}
 const sw=$('#swap');if(sw)sw.onclick=()=>{const y=swap(x,L.ex.map(e=>e.id).concat(L.swapped||[]),S.profile,S.gyms[S.gym].equip,S.blocked);if(!y){sw.textContent='Nessun’altra';sw.disabled=true;return}(L.swapped??=[]).push(x.id);L.ex[L.i]=prep(y);L.rest=0;save();render()};
 const move=d=>{L.i=Math.max(0,L.i+d);L.rest=0;save();render();scrollTo(0,0)};
 $('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1);
 $('#skip').onclick=()=>{L.rest=0;save();clock()};
 $('#quit').onclick=()=>{if(confirm('Uscire senza salvare la seduta?')){S.live=null;lock?.release();save();render()}};
 $('#pain').onclick=()=>{if(confirm('Salto questo esercizio e non te lo ripropongo finché non lo riattivi. Se il dolore scende nella gamba, hai formicolio, debolezza o dolore al petto: fermati e senti un medico.')){x.log.forEach(s=>s.done=false);x.skipped=true;S.blocked[x.id]={n:x.n,date:L.date};move(1)}};
 function clock(){clearInterval(tick);const upd=()=>{const r=Math.ceil((L.rest-Date.now())/1000);$('#restbox').hidden=!(r>0);if(r>0)$('#clock').textContent=`${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}`;else{clearInterval(tick)}};upd();tick=setInterval(upd,250)}
 clock();
}
function endView(){
 const scale=(id,l)=>`<label for="${id}">${l}: <output id="${id}o">0</output>/10</label><input id="${id}" type="range" min="0" max="10" value="0" data-o="${id}o">`;
 view.innerHTML=`<h1>🏁 Com’è andata?</h1><form id="ef"><div class="card">${scale('effort','😮‍💨 Fatica')}${scale('back','🔙 Dolore schiena')}${scale('knee','🦵 Dolore ginocchia')}</div><button class="pri">💾 Salva seduta</button><button type="button" class="pri" id="back2" style="background:none;color:var(--ac)">⬅️ Torna</button></form>`;
 view.querySelectorAll('[type=range]').forEach(r=>r.oninput=()=>$('#'+r.dataset.o).value=r.value);
 $('#back2').onclick=()=>{S.live.i--;save();render()};
 $('#ef').onsubmit=e=>{e.preventDefault();
  record(S.live,{effort:+$('#effort').value,back:+$('#back').value,knee:+$('#knee').value});
  S.live=null;S.type=null;lock?.release();save();go('path')};
}
function pathView(){
 const p=S.profile,today=isoDay(),ph=phase(p.start,p.end,today),by={};
 S.history.forEach(h=>{const w=phase(p.start,p.end,h.date).week;(by[w]??=new Set()).add(h.date)});
 const last=S.history.at(-1),kg={};
 S.history.forEach(h=>h.ex.forEach(e=>{const w=Math.max(0,...e.sets.filter(s=>s.done).map(s=>+s.kg||0));if(w)(kg[e.id]??={n:e.n||e.id,a:w}).b=w}));
 const icon={ok:'✅',miss:'🔴',open:'🎯'},word={ok:'raggiunto',miss:'mancato',open:'in corso'};
 let k=trainDays(p.days).includes(weekday(today))&&!S.history.some(h=>h.date===today)&&dayType(p.days,today)==='strength'?1:0;
 view.innerHTML=`<h1>📈 Percorso</h1><p class="mut">Fino al ${new Date(parseDay(p.end)).toLocaleDateString('it-IT',{timeZone:'UTC',day:'numeric',month:'long'})}</p>
 ${last&&Math.max(last.back,last.knee)>=4?'<div class="card alert">🛑 Ultima seduta con dolore: riduco i carichi. Se continua, senti il medico.</div>':''}
 <h2>🎯 Traguardi</h2><div class="card">${checkpoints(S.history,p,today).map(c=>`<div class="ex"><span class="ic" role="img" aria-label="${word[c.state]}">${icon[c.state]}</span><div><b>Entro la settimana ${c.week}</b><span class="mut">${c.done}/${c.goal} sedute</span></div></div>`).join('')}</div>
 ${Object.keys(kg).length?`<h2>💪 Carichi</h2><div class="card">${Object.values(kg).map(x=>`<div class="ex"><div><b>${esc(x.n)}</b><span class="mut">${x.a} → ${x.b} kg</span></div></div>`).join('')}</div>`:''}
 <h2>🗓️ Prossime sedute</h2><div class="card">${nextDays(p.days,today,p.days).map(d=>{const n=session(d,k);if(n.type==='strength')k++;return `<details><summary>${n.type==='strength'?'💪':'🌿'} ${new Date(d+'T12:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'short'})}</summary>${rows(n.list)}</details>`}).join('')}</div>
 <h2>📅 Settimane</h2><div class="card">${Array.from({length:ph.total},(_,i)=>{const w=i+1,c=by[w]?.size||0;return `<div class="ex"><span class="ic">${c>=p.days?'✅':c?'🟡':w===ph.week?'🔵':'⚪'}</span><div><b>Settimana ${w}</b><span class="mut">${c}/${p.days} sedute</span></div></div>`}).join('')}</div>`;
}
let packMsg='';
function usePreset(){
 let i=S.gyms.findIndex(x=>x.id===PRESET.id);
 if(i<0)i=S.gyms.push(structuredClone(PRESET))-1;
 S.gym=i;S.type=null;
}
async function importPack(file){
 try{const d=JSON.parse(await file.text());if(d.palestraFoto!==1)throw 0;
  const ok=Object.entries(d.photos).filter(([,v])=>typeof v==='string'&&v.startsWith('data:image/'));
  ok.forEach(([k,v])=>S.photos[k]=v);usePreset();save();packMsg=`✅ ${ok.length} foto abbinate`;
 }catch{packMsg='❌ File non valido'}
 render();
}
function gymView(){
 const g=S.gyms[S.gym],p=S.profile,line=g.line||'Vitality';
 const loaded=S.gyms.some(x=>x.id===PRESET.id);
 const mark={ok:'✅',ask:'⚠️',no:'⛔'},word={ok:'consentita',ask:'serve ok medico',no:'esclusa'};
 const list=MACHINES.filter(m=>m.line===line);
 const generic=['chest','lat','row','press','curl','ext','cable'];
 const pickE=keys=>keys.map(k=>[k,EQUIP[k]]);
 view.innerHTML=`<h1>🏢 Palestra</h1>
 ${S.gyms.length>1?`<label for="sel">Attiva</label><select id="sel">${S.gyms.map((x,i)=>`<option value="${i}" ${i===S.gym?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`:''}
 <button type="button" class="pri" id="pack">📦 Importa pacchetto foto</button><input id="packf" type="file" accept=".json,application/json" hidden><p id="packr" class="mut" role="status">${esc(packMsg)}</p>
 ${loaded?'':'<button type="button" class="pri" id="preset">📥 Carica le macchine dalle foto</button>'}
 ${g.id===PRESET.id?'<button type="button" class="pri" id="bulk">📷 Abbina le mie foto</button><input id="bulkf" type="file" accept="image/*" multiple hidden><p id="bulkr" class="mut" role="status"></p>':''}
 <label for="gn">Nome</label><input id="gn" value="${esc(g.name)}">
 <fieldset><legend>Cardio e accessori</legend>${chips('equip',pickE(Object.keys(EQUIP).filter(k=>!generic.includes(k))),g.equip,true)}</fieldset>
 <fieldset><legend>Macchine Precor</legend>${chips('line',[['Resolute','Resolute (RSL)'],['Vitality','Vitality (VSL)'],['Mie','📷 Le mie'],['Foto','📍 Dalle foto']],line)}
 <p class="mut">✅ sì · ⚠️ dopo ok medico · ⛔ no per i tuoi limiti</p>
 <div class="row"><button type="button" id="all">Tutte</button><button type="button" id="none">Nessuna</button></div>
 <div class="card" data-group="equip" data-multi style="margin-top:8px">${list.map(m=>{const st=status(machineEx(m),p);return `<div class="mrow"><span role="img" aria-label="${word[st]}">${mark[st]}</span><button type="button" data-v="${m.code}" aria-pressed="${g.equip.includes(m.code)}">${m.name}<small>${m.line==='Mie'||m.line==='Foto'?'':m.code+' · '}${TYPES[m.type][3]}</small></button></div>`}).join('')||'<p class="mut">Nessuna, per ora.</p>'}</div></fieldset>
 <details><summary>➕ Aggiungi una macchina (qualsiasi marca)</summary><label for="mn">Nome</label><input id="mn"><label for="mt">Cosa fa</label><select id="mt">${Object.entries(TYPE_NAMES).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select><label for="mp">Foto (facoltativa)</label><input id="mp" type="file" accept="image/*"><button type="button" class="pri" id="madd">➕ Aggiungi</button></details>
 ${Object.keys(S.blocked).length?`<div class="card alert"><h2>🛑 Fermati per dolore</h2>${Object.entries(S.blocked).map(([id,b])=>`<div class="mrow"><span>${esc(b.n)}</span><button type="button" data-un="${esc(id)}">↩️ Riattiva</button></div>`).join('')}</div>`:''}
 <details><summary>Altre marche (macchine generiche)</summary><fieldset>${chips('equip',pickE(generic),g.equip,true)}</fieldset></details>
 <button type="button" class="pri" id="ok">✅ Fatto</button><button type="button" class="pri" id="add" style="background:none;color:var(--ac)">➕ Altra palestra</button>`;
 bindChips({equip:g.equip,line},(k,v)=>{if(k==='line'){g.line=v;save();const y=scrollY;render();scrollTo(0,y)}else save()});
 $('#all').onclick=()=>{g.equip=[...new Set(g.equip.concat(list.map(m=>m.code)))];save();render()};
 $('#none').onclick=()=>{g.equip=g.equip.filter(c=>!list.some(m=>m.code===c));save();render()};
 view.querySelectorAll('[data-un]').forEach(b=>b.onclick=()=>{if(confirm('Riattivare? Fallo solo se non fa più male.')){delete S.blocked[b.dataset.un];save();render()}});
 $('#madd').onclick=async()=>{const name=$('#mn').value.trim(),f=$('#mp').files[0];if(!name){$('#mn').focus();return}
  const m={code:'C'+Date.now(),name,type:$('#mt').value};if(f)try{S.photos[m.code]=await shrink(f)}catch{}
  S.custom.push(m);addMachine(m);g.equip.push(m.code);g.line='Mie';save();render()};
 $('#pack').onclick=()=>$('#packf').click();$('#packf').onchange=e=>importPack(e.target.files[0]);
 const pre=$('#preset');if(pre)pre.onclick=()=>{usePreset();save();render()};
 const bulk=$('#bulk');if(bulk){bulk.onclick=()=>$('#bulkf').click();$('#bulkf').onchange=async e=>{let ok=0,no=0;const seen=new Set();
  for(const f of e.target.files){const id=PHOTO_MAP[(f.name.match(/IMG_(\d+)/i)||[])[1]];if(!id){no++;continue}
   if(seen.has(id))continue;try{S.photos[id]=await shrink(f);seen.add(id);ok++}catch{no++}}
  save();$('#bulkr').textContent=`✅ ${ok} abbinate${no?` · ❌ ${no} non riconosciute`:''}`}}
 $('#gn').oninput=e=>{g.name=e.target.value;save()};
 const sel=$('#sel');if(sel)sel.onchange=()=>{S.gym=+sel.value;save();render()};
 $('#ok').onclick=()=>go('today');
 $('#add').onclick=()=>{S.gyms.push({name:'Nuova palestra',equip:['mat']});S.gym=S.gyms.length-1;save();render()};
}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.go)};
render();
navigator.storage?.persist?.();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
