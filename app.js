'use strict';
const KEY='palestra.v1';
const BASE={profile:null,gyms:[{name:'La mia palestra',equip:['bike','walk','mat']}],gym:0,history:[],live:null,day:null,minutes:60,type:null,check:null,notes:{},photos:{},custom:[],blocked:{},walks:[]};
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
 S.history.push({date:L.date,type:L.type,min:L.t0?Math.max(1,Math.round((Date.now()-L.t0)/60000)):0,...score,cardio:did.reduce((a,x)=>a+minutesOf(x),0),ex:L.ex.map(x=>({id:x.id,n:x.n,feel:x.feel,pain:x.skipped,sets:x.log}))});
}

function go(t){tab=t;render();scrollTo(0,0)}
const redraw=()=>{const y=scrollY;render();scrollTo(0,y)};
function render(){
 clearInterval(tick);
 closeStale();
 const nav=$('#tabs');nav.hidden=!S.profile||!!S.live;
 document.body.dataset.view=!S.profile?'setup':S.live?'live':tab;
 nav.querySelectorAll('button').forEach(b=>b.dataset.go===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 if(!S.profile)return profileView(true);
 if(S.live)return liveView();
 ({today:todayView,path:pathView,gym:gymView,me:()=>profileView(false)})[tab]();
}
// Foglio dal basso: ogni azione chiude il foglio e poi esegue
function sheet(title,body,actions=[],bind){
 const d=$('#ask');
 d.innerHTML=`<div class="line"><h2 id="askt">${title}</h2><button type="button" class="ib sm" id="askx" aria-label="Chiudi">${icon('x')}</button></div>${body}<div class="acts">${actions.map((a,i)=>`<button type="button" class="${a.cls||'ghost'}" data-a="${i}">${a.label}</button>`).join('')}</div>`;
 $('#askx').onclick=()=>d.close();
 d.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{d.close();actions[+b.dataset.a].fn?.()});
 bind?.(d);if(!d.open)d.showModal();
}
const ask=(title,text,ok,then)=>sheet(title,`<p>${text}</p>`,[{label:ok,cls:'pri danger',fn:then},{label:'Annulla'}]);
// Suono di fine recupero (l'audio si attiva solo dopo un tocco)
let au=null;
function armSound(){try{au??=new (window.AudioContext||window.webkitAudioContext)();au.resume()}catch{}}
function beep(){if(!au)return;[0,.22].forEach(t=>{const o=au.createOscillator(),g=au.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(au.destination);o.start(au.currentTime+t);o.stop(au.currentTime+t+.14)})}
// "10 min", "30 s per lato": esercizi a tempo
function timed(reps){const m=String(reps).match(/^(\d+)\s*(min|s)\b(.*)/);return m?{sec:+m[1]*(m[2]==='min'?60:1),sides:/lato/.test(m[3])?2:1}:null}
// Stima: serie a ripetizioni 40 s di lavoro + recupero, più 1 min per cambiare postazione
function estimate(list){return Math.round(list.reduce((a,x)=>{const t=timed(x.reps),n=x.log?x.log.filter(s=>!s.done).length:x.sets;if(!n)return a;
 return a+(t?t.sec*t.sides*n:n*40+(n-1)*(x.load?90:30))+60},0)/60)}
const mmss=r=>`${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}`;
const lastOf=id=>{for(let i=S.history.length-1;i>=0;i--){const e=S.history[i].ex.find(e=>e.id===id);const d=e?.sets.filter(s=>s.done&&+s.kg);if(d?.length)return d.reduce((a,b)=>+b.kg>+a.kg?b:a)}return null};
const chips=(name,opts,sel,multi)=>`<div class="row" data-group="${name}" ${multi?'data-multi':''}>${opts.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${multi?sel.includes(v):String(sel)===String(v)}">${l}</button>`).join('')}</div>`;

function profileView(first){
 const p=S.profile||{goal:'habit',exp:'0',days:5,limits:[],cleared:false,start:isoDay(),end:''};
 const end=p.end||isoDay(new Date(Date.now()+105*DAY));
 view.innerHTML=`<h1>${first?'Creiamo il tuo piano':'Il tuo profilo'}</h1>
 <form id="pf" novalidate>
 <div class="card">
  <fieldset><legend>Obiettivo</legend>${chips('goal',[['habit','Costanza'],['muscle','Massa'],['joints','Schiena e ginocchia'],['fit','Fiato']],p.goal)}</fieldset>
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
  <fieldset><legend>${icon('shield-alert','warn')}Limiti</legend>${chips('limits',[['back','Schiena'],['knee','Ginocchia'],['shoulder','Spalle'],['heart','Cuore / pressione']],p.limits,true)}</fieldset>
  <fieldset><legend>Un medico o fisio ti ha dato l’ok ai pesi?</legend>${chips('cleared',[['no','Non ancora'],['yes','Sì']],p.cleared?'yes':'no')}</fieldset>
  <p class="mut">Prima di iniziare compila il <a href="https://vancouver.ca/files/cov/parq-plus.pdf" target="_blank" rel="noopener">PAR-Q+</a>. L’app non è un parere medico.</p>
 </div>
 <p id="err" class="mut" role="alert"></p>
 <button class="pri">${first?'Crea il mio piano':'Salva'}</button></form>
 ${first?'':`<div class="card" style="margin-top:16px"><h2>Dati</h2><p class="mut">Restano solo su questo telefono.</p><div class="row"><button type="button" id="exp">Esporta</button><button type="button" id="imp">Importa</button></div><input id="file" type="file" accept="application/json" hidden></div>`}`;
 const val={goal:p.goal,exp:p.exp,days:p.days,limits:[...p.limits],cleared:p.cleared?'yes':'no'};
 bindChips(val);
 $('#pf').onsubmit=e=>{e.preventDefault();
  const n=id=>parseFloat($('#'+id).value.replace(',','.'));
  const age=n('age'),height=n('h'),weight=n('w');
  if(!(age>=16&&age<=95&&height>=120&&height<=230&&weight>=35&&weight<=250&&$('#end').value>isoDay())){$('#err').textContent='Controlla età (16-95), altezza, peso e data.';return}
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
 if(date===isoDay()&&S.day?.date===date){
  const all=library(g.equip).concat(LIB);
  list=list.map(x=>{let id=x.id;while(S.day.swap[id])id=S.day.swap[id];const y=id!==x.id&&all.find(e=>e.id===id);return y&&!S.blocked[id]?{...y,sets:x.sets}:x}).filter(x=>!S.day.skip.includes(x.id));
 }
 if(date===isoDay()&&S.check?.date===date)list=adapt(list,S.check);
 return {ph,type,list};
}
const dayPlan=()=>{if(S.day?.date!==isoDay())S.day={date:isoDay(),skip:[],swap:{},extra:false};return S.day};
const KIND={warm:'bike',core:'target',legs:'activity',push:'dumbbell',pull:'dumbbell',arms:'dumbbell',cool:'stretch-horizontal'};
const thumb=x=>photo(x.id).replace('class="shot"','class="thumb"').replace(/alt="[^"]*"/,'alt=""')||`<span class="thumb ph">${icon(KIND[x.kind]||'dumbbell')}</span>`;
const dose=x=>x.sets>1?`${x.sets} × ${x.reps}`:x.reps;
const where=x=>zone(x).replace(/^\S+\s/u,'');
const rows=(l,tap)=>`<ol class="list">${l.map((x,i)=>{const in_=`${thumb(x)}<div><b>${esc(x.n)}</b><span>${dose(x)} · ${where(x)}</span></div>`;return tap?`<li><button type="button" class="rowb" data-ex="${i}">${in_}${icon('chevron-right')}</button></li>`:`<li>${in_}</li>`}).join('')}</ol>`;
function calLink(date,list){
 const d=date.replaceAll('-','');
 const q=new URLSearchParams({action:'TEMPLATE',text:'🏋️ Palestra',dates:`${d}T073000/${d}T${S.minutes===60?'083000':S.minutes===45?'081500':'080000'}`,details:list.map((x,i)=>`${i+1}. ${x.n} ${x.sets}×${x.reps} (${where(x)})`).join('\n')});
 return 'https://calendar.google.com/calendar/render?'+q;
}
const dayName=(d,o={weekday:'long',day:'numeric',month:'short'})=>{const t=new Date(d+'T12:00').toLocaleDateString('it-IT',o);return t[0].toUpperCase()+t.slice(1)};
const ring=(v,max,inner,label)=>`<div class="ring" role="img" aria-label="${label}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${Math.min(100,100*v/max)} 100" ${v?'':'hidden'}/></svg><div>${inner}</div></div>`;
function weekCard(today,s){
 const p=S.profile,m=monday(today),done=daysIn(S.history,m,m+7*DAY),run=streak(S.history,today);
 const dots=['L','M','M','G','V','S','D'].map((l,i)=>{const d=new Date(m+i*DAY).toISOString().slice(0,10),plan=trainDays(p.days).includes((i+1)%7),ok=done.has(d);
  return `<li class="${ok?'ok':plan?'plan':'rest'}${d===today?' now':''}"><span>${l}</span><i role="img" aria-label="${ok?'fatta':plan?'prevista':'riposo'}">${ok?icon('check'):''}</i></li>`}).join('');
 return `<section class="card week"><div class="hero">${ring(done.size,p.days,`<b>${done.size}</b><span>di ${p.days}</span>`,`${done.size} sedute su ${p.days} questa settimana`)}
  <div><h2>Questa settimana</h2><p class="meta">${icon('flame',run?'warn':'')}${run} ${run===1?'settimana':'settimane'} di fila</p><p class="meta">${icon('flag')}${s.ph.week} di ${s.ph.total} · ${s.ph.name}</p></div></div>
  <ol class="days">${dots}</ol></section>`;
}
const seg=(name,opts,sel,label)=>`<div class="seg" data-group="${name}" role="group" aria-label="${label}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${String(sel)===String(v)}">${l}</button>`).join('')}</div>`;
const face=(v,i,l)=>[v,`${icon(i,'f-'+v)}<span>${l}</span>`];
const AREAS=[['back','Schiena'],['knee','Ginocchia']];
// Controllo prima di partire, in un foglio: un tocco se va tutto bene
function checkSheet(){
 const today=isoDay(),last=S.history.at(-1);
 if(S.check?.date!==today)S.check={date:today,back:'',knee:'',stiff:false};
 const c=S.check,red=c.back==='r'||c.knee==='r',yellow=c.back==='y'||c.knee==='y',ready=c.back&&c.knee;
 const body=`${AREAS.map(([k,l])=>`<div class="line"><span class="lbl">${l}</span>${seg('c_'+k,[face('g','smile','Bene'),face('y','meh','Fastidio'),face('r','frown','Dolore')],c[k],l)}</div>`).join('')}
 <div data-group="c_stiff"><button type="button" class="chip" data-v="1" aria-pressed="${!!c.stiff}">${icon('snowflake')}Rigido o freddo</button></div>
 ${last&&last.date!==today&&!last.after?`<div class="line"><span class="lbl">Dopo l’ultima</span>${seg('after',[['ok',`${icon('smile','f-g')}<span>Come prima</span>`],['worse',`${icon('frown','f-r')}<span>Peggio</span>`]],last.after,'Dopo l’ultima seduta')}</div>`:''}
 ${red?`<div class="alert card">${icon('octagon-alert','bad')}<p><b>Oggi niente pesi.</b><br>Se il dolore resta o peggiora, senti un medico.</p></div>`:yellow?`<p class="meta">${icon('shield-alert','warn')}Tolgo gli esercizi gambe con peso</p>`:''}`;
 const acts=red?[{label:'Chiudi',fn:render}]:ready?[{label:`${icon('play')}Inizia`,cls:'pri',fn:start}]:[{label:`${icon('smile')}Tutto bene, inizia`,cls:'pri',fn:()=>{c.back||='g';c.knee||='g';start()}}];
 sheet('Come stai?',body,acts,d=>d.querySelectorAll('[data-group]').forEach(g=>g.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=g.dataset.group,v=b.dataset.v;
  if(k==='after')last.after=v;else if(k==='c_stiff')c.stiff=!c.stiff;else c[k.slice(2)]=v;save();checkSheet()}));
}
function start(){
 const s=session(isoDay());if(!s.list.length)return render();
 armSound();S.live={date:isoDay(),t0:Date.now(),i:0,rest:0,type:S.minutes<30?'mini':s.type,ex:s.list.map(prep)};
 save();wake();render();scrollTo(0,0);
}
// Anteprima di un esercizio dalla lista di oggi: vedi come si fa, cambialo o toglilo
function preview(x){
 const d=dayPlan(),g=S.gyms[S.gym];
 sheet(esc(x.n),`${photo(x.id)}<p class="meta">${icon('map-pin')}${where(x)} · ${dose(x)}</p><p>${x.cue}</p>${x.load&&STEPS[x.pat]?`<ol class="num">${STEPS[x.pat].map(t=>`<li>${t}</li>`).join('')}</ol>`:''}`,
 x.kind==='warm'||x.kind==='cool'?[]:[{label:`${icon('repeat')}Cambia esercizio`,fn:()=>{const y=swap(x,session(isoDay()).list.map(e=>e.id).concat(Object.keys(d.swap),d.skip),S.profile,g.equip,S.blocked);if(!y)return sheet('Nessuna alternativa','<p>Non ho un altro esercizio adatto con gli attrezzi di questa palestra.</p>');d.swap[x.id]=y.id;save();redraw()}},
  {label:`${icon('minus')}Non oggi`,fn:()=>{d.skip.push(x.id);save();redraw()}}]);
}
function summary(h){
 const sets=h.ex.flatMap(e=>e.sets.filter(s=>s.done)),kg=h.ex.filter(e=>e.id!=='assist').flatMap(e=>e.sets.filter(s=>s.done)).reduce((a,s)=>a+(+s.kg||0)*(parseInt(s.reps)||0),0),n=h.ex.filter(e=>e.sets.some(s=>s.done)).length;
 const stat=(v,l)=>`<div><b>${v}</b><span>${l}</span></div>`;
 return `<section class="card"><div class="stats">${h.min?stat(h.min,'minuti'):''}${stat(n,'esercizi')}${stat(sets.length,'serie')}${kg?stat(Math.round(kg),'kg totali'):''}</div></section>`;
}
function todayView(){
 const today=isoDay(),p=S.profile,mine=S.history.filter(h=>h.date===today),done=mine.length>0;
 const extra=S.day?.date===today&&S.day.extra;
 const rest=!done&&!trainDays(p.days).includes(weekday(today));
 const closed=(done||rest)&&!extra;
 const s=session(today),changed=S.day?.date===today&&(S.day.skip.length||Object.keys(S.day.swap).length);
 const t=nextDays(p.days,today,1)[0],n=session(t,done?0:1);
 const red=S.check?.date===today&&(S.check.back==='r'||S.check.knee==='r');
 const heart=p.limits.includes('heart')&&!p.cleared, mins=cardioWeek(S.history,S.walks,today), walked=S.walks.some(w=>w.date===today);
 view.innerHTML=`<header><p>${dayName(today)}</p><h1>${done&&!extra?`Fatto per oggi ${icon('circle-check','good')}`:rest&&!extra?'Oggi riposo':'Allenamento di oggi'}</h1></header>
 ${done&&!extra?summary(mine.at(-1)):''}
 ${heart?`<div class="card alert">${icon('octagon-alert','bad')}<p>Cuore o pressione: parla con un medico prima di allenarti.</p></div>`:''}
 ${closed?`<button type="button" class="ghost mb" id="extra">${icon('plus')}${done?'Fai un’altra seduta':'Allenati lo stesso'}</button>`:`
 ${seg('minutes',[15,30,45,60].map(v=>[v,v+' min']),S.minutes,'Minuti disponibili')}
 ${S.minutes<30?'':seg('type',[['strength',`${icon('dumbbell')}Forza`],['light',`${icon('leaf')}Leggera`]],s.type,'Tipo di seduta')}
 ${red?`<div class="card alert">${icon('octagon-alert','bad')}<p><b>Oggi niente pesi.</b><br>Se il dolore resta o peggiora, senti un medico.</p><button type="button" class="chip" id="recheck">Rivedi</button></div>`:`<section class="card"><div class="line"><h2>${s.list.length} esercizi <span class="meta">circa ${estimate(s.list)} min</span></h2>${changed?`<button type="button" class="chip" id="reset">${icon('rotate-ccw')}Ripristina</button>`:''}</div>${rows(s.list,true)}</section>`}`}
 ${weekCard(today,s)}
 <section class="card"><div class="line"><h2>${icon('footprints')}Fiato <span class="meta">${mins} di 150 min</span></h2><div class="tools">${walked?`<button type="button" class="chip" id="unwalk" aria-label="Togli 10 minuti">${icon('minus')}</button>`:''}<button type="button" class="chip" id="walk">${icon('plus')}10 min</button></div></div><progress max="150" value="${Math.min(150,mins)}" aria-label="Minuti di attività aerobica questa settimana"></progress></section>
 <section class="card"><div class="line"><div><h2>Prossima</h2><p class="meta">${dayName(t)} · ${n.type==='strength'?'Forza':'Leggera'}</p></div><a class="chip" target="_blank" rel="noopener" href="${esc(calLink(t,n.list))}" aria-label="Metti in calendario">${icon('calendar-plus')}Calendario</a></div></section>
 <details class="sos"><summary>${icon('heart-pulse','bad')}Quando è un’emergenza</summary><p>Formicolio, debolezza o insensibilità a entrambe le gambe o ai genitali, problemi nuovi a vescica o intestino, dolore al petto: chiama il <a href="tel:112">112</a>.</p></details>
 ${heart||red||closed?'':`<div class="dock"><button type="button" class="pri" id="start" ${s.list.length?'':'disabled'}>${icon('play')}Inizia</button></div>`}`;
 bindChips({},(k,v)=>{if(k==='minutes')S.minutes=+v;else S.type={date:today,v};save();redraw()});
 const on=(id,fn)=>{const el=$('#'+id);if(el)el.onclick=fn};
 on('walk',()=>{S.walks.push({date:today,min:10});save();redraw()});
 on('unwalk',()=>{const i=S.walks.findLastIndex(w=>w.date===today);if(i>=0)S.walks.splice(i,1);save();redraw()});
 on('extra',()=>{dayPlan().extra=true;save();redraw()});
 on('reset',()=>{S.day=null;save();redraw()});
 on('recheck',checkSheet);
 view.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>preview(s.list[+b.dataset.ex]));
 on('start',()=>{const c=S.check;c?.date===today&&c.back&&c.knee?start():checkSheet()});
}
function prep(x){const sg=x.load?suggest(S.history,x.id,x.assist):null;return {...x,why:sg?.why||'',log:Array.from({length:x.sets},()=>({kg:sg?.kg??'',reps:parseInt(x.reps)||'',done:false}))}}
async function wake(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.live)wake()});
// Il + e il − seguono gli scatti del pacco pesi per le macchine della sala
function stepKg(x,kg,d){
 const v=parseFloat(kg)||0;
 if(String(x.id).startsWith('G-'))return d>0?STACK.find(w=>w>v&&w>=5)??v+2:[...STACK].reverse().find(w=>w<v&&w>=5)??0;
 return Math.max(0,v+d);
}
const REST=90000;
function liveView(){
 const L=S.live;
 if(L.i>=L.ex.length)return endView();
 const x=L.ex[L.i],nx=L.ex[L.i+1],tm=timed(x.reps),left=estimate(L.ex.slice(L.i)),lastSet=x.load?lastOf(x.id):null;
 let cur=Number.isInteger(x.cur)&&x.log[x.cur]?x.cur:x.log.findIndex(s=>!s.done);
 const all=x.log.every(s=>s.done);
 if(cur<0)cur=x.log.length-1;
 const set=x.log[cur];
 const stepper=(f,l,mode)=>`<div class="step"><span>${l}</span><div><button type="button" data-st="${f}" data-d="-1" aria-label="Meno ${f==='kg'?'peso':'ripetizioni'}">${icon('minus')}</button><input data-f="${f}" inputmode="${mode}" aria-label="${f==='kg'?'kg':'ripetizioni'} serie ${cur+1}" value="${esc(set[f])}" placeholder="0"><button type="button" data-st="${f}" data-d="1" aria-label="Più ${f==='kg'?'peso':'ripetizioni'}">${icon('plus')}</button></div></div>`;
 const trend={'🔺':['trending-up','good','Prova un po’ di più'],'🔻':['trending-up','down','Oggi un po’ meno'],'➡️':['repeat','','Come l’ultima volta']}[x.why];
 view.innerHTML=`<div class="top"><button type="button" class="ib" id="quit" aria-label="Esci">${icon('x')}</button>
  <div class="bar" role="img" aria-label="Esercizio ${L.i+1} di ${L.ex.length}">${L.ex.map((e,i)=>`<i class="${i===L.i?'now':e.log.every(s=>s.done)?'done':''}"></i>`).join('')}</div><button type="button" class="chip" id="all" aria-label="Lista esercizi">${L.i+1}/${L.ex.length}</button></div>
 <p class="time">${icon('timer')}<span id="elapsed">${Math.round((Date.now()-(L.t0||Date.now()))/60000)}</span> min fatti · circa ${left} rimasti</p>
 ${photo(x.id)}
 <header><h1>${esc(x.n)}</h1><p>${icon('map-pin')}${where(x)}${S.notes[x.id]?` · ${esc(S.notes[x.id])}`:''}</p></header>
 <section class="card">
  <ol class="sets" aria-label="Serie">${x.log.map((s,i)=>`<li><button type="button" data-set="${i}" class="${s.done?'done':''}" aria-current="${i===cur}" aria-label="Serie ${i+1}${s.done?' fatta':''}">${s.done?icon('check'):i+1}</button></li>`).join('')}<li class="dose">${dose(x)}</li></ol>
  ${x.load?`<div class="steps2">${stepper('kg',x.assist?'kg di aiuto':'kg','decimal')}${stepper('reps','ripetizioni','numeric')}</div>
  ${lastSet?`<p class="meta">${icon('rotate-ccw')}Ultima volta ${lastSet.kg} kg × ${lastSet.reps}</p>`:`<p class="meta">${icon('flag','warn')}Prima volta: parti dal primo peso e sali se è facile</p>`}
  <p class="meta">${trend?`${icon(trend[0],trend[1])}${trend[2]}`:`${icon('info')}Fermati con 3-4 ripetizioni ancora in canna`}</p>`:`<p class="big" id="big">${tm?mmss(x.until>Date.now()?Math.ceil((x.until-Date.now())/1000):tm.sec):x.reps}</p>${tm?`<div class="center">${tm.sides>1?'<span class="meta">per lato</span>':''}<button type="button" class="chip" id="timer">${x.until>Date.now()?`${icon('x')}Ferma`:`${icon('timer')}Avvia timer`}</button></div>`:''}`}
  ${all&&x.load?`<div class="line"><span>Com’era?</span>${seg('feel',[['easy',`${icon('smile','f-g')}<span>Facile</span>`],['ok',`${icon('meh','f-y')}<span>Giusto</span>`],['hard',`${icon('frown','f-r')}<span>Duro</span>`]],x.feel,'Com’era il peso')}</div>`:''}
 </section>
 <div class="tools"><button type="button" class="chip" id="busy">${icon('repeat')}Occupata</button><button type="button" class="chip bad" id="pain">${icon('octagon-alert')}Mi fa male</button></div>
 <details class="card" ${x.open?'open':''} id="how"><summary>${icon('info')}Come si fa</summary><p>${x.cue}</p>${x.load&&STEPS[x.pat]?`<ol class="num">${STEPS[x.pat].map(t=>`<li>${t}</li>`).join('')}</ol>`:''}${x.muscles?`<p class="meta">${x.muscles}</p>`:''}${x.code?`<p class="meta">${x.code} · <a href="${x.url}" target="_blank" rel="noopener">Scheda</a></p>`:''}${x.load?'<p class="meta">Fermati con 3-4 ripetizioni ancora in canna. La targhetta della macchina prevale.</p>':''}</details>
 ${x.load||x.code?`<details class="card"><summary>${icon('camera')}Regolazioni e foto</summary><label for="note">Sedile, leve, note</label><input id="note" value="${esc(S.notes[x.id])}" placeholder="es. sedile 4"><button type="button" class="chip" id="snap">${icon('camera')}Foto della macchina</button><input id="cam" type="file" accept="image/*" hidden></details>`:''}
 ${nx?`<div class="upnext">${thumb(nx)}<div><span>Poi</span><b>${esc(nx.n)}</b></div></div>`:''}
 <div class="dock">
  <div id="restbox" hidden><div class="ring small" role="timer" aria-label="Recupero"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="arc" id="arc" cx="50" cy="50" r="44" pathLength="100"/></svg><div><b id="clock"></b></div></div><span>Recupero</span><button type="button" class="chip" id="more">+15 s</button><button type="button" class="chip" id="skip">Salta</button></div>
  <div class="actions"><button type="button" class="ib" id="prev" aria-label="Esercizio precedente" ${L.i?'':'disabled'}>${icon('chevron-left')}</button>
  <button type="button" class="pri" id="main">${all?(nx?`Prossimo esercizio`:`${icon('flag')}Fine`):set.done?`${icon('rotate-ccw')}Annulla serie ${cur+1}`:`${icon('check')}${x.log.length>1?`Serie ${cur+1} fatta`:'Fatto'}`}</button>
  <button type="button" class="ib" id="next" aria-label="${nx?'Salta esercizio':'Fine'}">${icon('chevron-right')}</button></div></div>`;
 const move=d=>{delete x.cur;L.i=Math.max(0,L.i+d);L.rest=0;save();render();scrollTo(0,0)};
 // un peso scritto vale anche per le serie successive non ancora fatte
 const put=(f,v)=>{const old=set[f];set[f]=v;if(f==='kg')x.log.forEach((s,i)=>{if(i>cur&&!s.done&&(!s.kg||s.kg===old))s.kg=v});save()};
 view.querySelectorAll('input[data-f]').forEach(el=>el.oninput=()=>put(el.dataset.f,el.value.replace(',','.')));
 view.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{const f=b.dataset.st,d=+b.dataset.d;
  const v=f==='kg'?stepKg(x,set.kg,d):Math.max(0,(parseInt(set.reps)||0)+d);put(f,v);view.querySelector(`input[data-f=${f}]`).value=v});
 view.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{x.cur=+b.dataset.set;save();redraw()});
 $('#main').onclick=()=>{
  armSound();
  if(all){if(nx)return move(1);const i=L.ex.findIndex(e=>!e.skipped&&e.log.some(s=>!s.done));if(i>=0&&i!==L.i)return pending(i);return finish()}
  set.done=!set.done;x.until=0;L.rest=set.done&&x.load&&x.log.some(s=>!s.done)?Date.now()+REST:0;L.restLen=REST;
  delete x.cur;save();redraw()};
 const jump=i=>{delete x.cur;L.i=i;L.rest=0;save();render();scrollTo(0,0)};
 const finish=()=>{L.back=L.i;L.i=L.ex.length;L.rest=0;save();render();scrollTo(0,0)};
 const pending=i=>sheet('Manca qualcosa',`<p>Hai lasciato indietro ${esc(L.ex[i].n)}.</p>`,[{label:'Vai a farlo',cls:'pri',fn:()=>jump(i)},{label:'Termina la seduta',fn:finish}]);
 $('#all').onclick=()=>sheet('La seduta',`<ol class="list">${L.ex.map((e,i)=>`<li><button type="button" class="rowb" data-j="${i}" aria-current="${i===L.i}">${thumb(e)}<div><b>${esc(e.n)}</b><span>${where(e)}</span></div>${e.skipped?icon('circle-x','bad'):e.log.every(s=>s.done)?icon('circle-check','good'):icon('circle-dashed')}</button></li>`).join('')}</ol>`,[{label:`${icon('flag')}Termina adesso`,fn:finish}],
  d=>d.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{d.close();jump(+b.dataset.j)}));
 $('#busy').onclick=()=>{
  const later=L.i<L.ex.length-1&&x.kind!=='cool';
  const other=x.kind==='cool'||x.kind==='warm'?null:swap(x,L.ex.map(e=>e.id).concat(L.swapped||[]),S.profile,S.gyms[S.gym].equip,S.blocked);
  const acts=[];
  if(later)acts.push({label:'Falla dopo',cls:'pri',fn:()=>{delete x.cur;L.ex.splice(L.i,1);const c=L.ex.findIndex((e,i)=>i>=L.i&&e.kind==='cool');L.ex.splice(c>L.i?c:L.ex.length,0,x);L.rest=0;save();render();scrollTo(0,0)}});
  if(other)acts.push({label:`Fai ${esc(other.n)}`,fn:()=>{(L.swapped??=[]).push(x.id);L.ex[L.i]=prep(other);L.rest=0;save();render()}});
  sheet('Postazione occupata',acts.length?'':'<p>Non ho alternative: aspetta o salta con la freccia.</p>',acts)};
 bindChips({},(k,v)=>{x.feel=v;save()});
 $('#how').ontoggle=e=>{x.open=e.target.open;save()};
 const note=$('#note');if(note)note.oninput=()=>{S.notes[x.id]=note.value;save()};
 const snap=$('#snap');if(snap){snap.onclick=()=>$('#cam').click();$('#cam').onchange=async e=>{try{S.photos[x.id]=await shrink(e.target.files[0]);save();render()}catch{alert('Foto non leggibile.')}}}
 $('#prev').onclick=()=>move(-1);$('#next').onclick=()=>nx?move(1):finish();
 const tb=$('#timer');if(tb)tb.onclick=()=>{armSound();x.until=x.until>Date.now()?0:Date.now()+tm.sec*1000;save();redraw()};
 $('#skip').onclick=()=>{L.rest=0;save();clock()};
 $('#more').onclick=()=>{L.rest+=15000;L.restLen=(L.restLen||REST)+15000;save();clock()};
 $('#quit').onclick=()=>{const some=L.ex.some(e=>e.log.some(s=>s.done)),drop=()=>{S.live=null;lock?.release();save();render()};
  sheet('Vuoi uscire?',some?'':'<p>Non hai ancora segnato serie.</p>',[...(some?[{label:`${icon('check')}Termina e salva`,cls:'pri',fn:finish}]:[]),{label:'Esci senza salvare',cls:'ghost bad',fn:drop},{label:'Continua'}])};
 $('#pain').onclick=()=>ask('Fermiamo questo esercizio','Non te lo ripropongo finché non lo riattivi. Se il dolore scende nella gamba, o hai formicolio, debolezza o dolore al petto: fermati e senti un medico.','Salta esercizio',()=>{x.log.forEach(s=>s.done=false);x.skipped=true;S.blocked[x.id]={n:x.n,date:L.date};nx?move(1):finish()});
 function clock(){clearInterval(tick);const upd=()=>{
  const ms=L.rest-Date.now(),r=Math.ceil(ms/1000);$('#restbox').hidden=!(r>0);
  if(r>0){$('#clock').textContent=mmss(r);$('#arc').setAttribute('stroke-dasharray',`${Math.min(100,100*ms/(L.restLen||REST))} 100`)}
  else if(L.rest){if(r>-3)beep();L.rest=0;save()}
  if(x.until){const q=Math.ceil((x.until-Date.now())/1000);if(q>0)$('#big').textContent=mmss(q);else{if(q>-3)beep();x.until=0;save();$('#big').textContent=mmss(0);$('#timer').innerHTML=`${icon('rotate-ccw')}Ripeti`}}
  $('#elapsed').textContent=Math.round((Date.now()-(L.t0||Date.now()))/60000)};upd();tick=setInterval(upd,250)}
 clock();
}
function endView(){
 const scale=(id,l)=>`<label for="${id}">${l}: <output id="${id}o">0</output>/10</label><input id="${id}" type="range" min="0" max="10" value="0" data-o="${id}o">`;
 view.innerHTML=`<header><h1>Com’è andata?</h1></header><form id="ef"><div class="card">${scale('effort','Fatica')}${scale('back','Dolore schiena')}${scale('knee','Dolore ginocchia')}</div><button class="pri">${icon('check')}Salva seduta</button><button type="button" class="ghost" id="back2">Torna</button></form>`;
 view.querySelectorAll('[type=range]').forEach(r=>r.oninput=()=>$('#'+r.dataset.o).value=r.value);
 $('#back2').onclick=()=>{S.live.i=S.live.back??S.live.i-1;save();render()};
 $('#ef').onsubmit=e=>{e.preventDefault();
  record(S.live,{effort:+$('#effort').value,back:+$('#back').value,knee:+$('#knee').value});
  S.live=null;S.type=null;S.day=null;lock?.release();save();go('today')};
}
function pathView(){
 const p=S.profile,today=isoDay(),ph=phase(p.start,p.end,today),by={};
 S.history.forEach(h=>{const w=phase(p.start,p.end,h.date).week;(by[w]??=new Set()).add(h.date)});
 const last=S.history.at(-1),kg={};
 S.history.forEach(h=>h.ex.forEach(e=>{const w=Math.max(0,...e.sets.filter(s=>s.done).map(s=>+s.kg||0));if(w)(kg[e.id]??={n:e.n||e.id,a:w}).b=w}));
 const mark={ok:['circle-check','good','raggiunto'],miss:['circle-x','bad','mancato'],open:['circle-dashed','','in corso']};
 let k=trainDays(p.days).includes(weekday(today))&&!S.history.some(h=>h.date===today)&&dayType(p.days,today)==='strength'?1:0;
 const total=S.history.length,days=new Set(S.history.map(h=>h.date));
 const grid=Array.from({length:ph.total},(_,i)=>{const c=by[i+1]?.size||0;return `<li class="${i+1===ph.week?'now':''}" role="img" aria-label="Settimana ${i+1}: ${c} di ${p.days} sedute">${Array.from({length:p.days},(_,j)=>`<i class="${j<c?'on':''}"></i>`).join('')}</li>`}).join('');
 view.innerHTML=`<header><p>Fino al ${new Date(parseDay(p.end)).toLocaleDateString('it-IT',{timeZone:'UTC',day:'numeric',month:'long'})}</p><h1>Il tuo percorso</h1></header>
 <section class="card"><h2>${days.size} ${days.size===1?'giorno':'giorni'} in palestra</h2><ol class="grid">${grid}</ol><p class="meta">Ogni colonna è una settimana</p></section>
 ${last&&Math.max(last.back,last.knee)>=4?`<div class="card alert">${icon('octagon-alert','bad')}<p>Ultima seduta con dolore: riduco i carichi. Se continua, senti il medico.</p></div>`:''}
 <section class="card"><h2>Traguardi</h2><ol class="list">${checkpoints(S.history,p,today).map(c=>`<li><span class="thumb ph" role="img" aria-label="${mark[c.state][2]}">${icon(mark[c.state][0],mark[c.state][1])}</span><div><b>Entro la settimana ${c.week}</b><span>${c.done} di ${c.goal} sedute</span></div></li>`).join('')}</ol></section>
 ${Object.keys(kg).length?`<section class="card"><h2>Carichi</h2><ol class="list">${Object.values(kg).map(x=>`<li><span class="thumb ph">${icon('dumbbell')}</span><div><b>${esc(x.n)}</b><span>${x.a} → ${x.b} kg</span></div></li>`).join('')}</ol></section>`:''}
 ${S.history.length?`<section class="card"><h2>Diario</h2>${S.history.map((h,i)=>[h,i]).reverse().slice(0,30).map(([h,i])=>`<details><summary>${icon('circle-check','good')}${dayName(h.date)}</summary>${summary(h)}<ol class="list">${h.ex.filter(e=>e.sets.some(s=>s.done)).map(e=>{const w=Math.max(0,...e.sets.filter(s=>s.done).map(s=>+s.kg||0));return `<li><div><b>${esc(e.n||e.id)}</b><span>${e.sets.filter(s=>s.done).length} serie${w?` · ${w} kg`:''}</span></div></li>`}).join('')}</ol><button type="button" class="chip bad" data-del="${i}">${icon('trash-2')}Elimina</button></details>`).join('')}</section>`:''}
 <section class="card"><h2>Prossime sedute</h2>${nextDays(p.days,today,p.days).map(d=>{const n=session(d,k);if(n.type==='strength')k++;return `<details><summary>${icon(n.type==='strength'?'dumbbell':'leaf')}${dayName(d)}</summary>${rows(n.list)}</details>`}).join('')}</section>`;
 view.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>ask('Eliminare la seduta?','Non si può recuperare.','Elimina',()=>{S.history.splice(+b.dataset.del,1);save();redraw()}));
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
  ok.forEach(([k,v])=>S.photos[k]=v);usePreset();save();packMsg=`${ok.length} foto abbinate`;
 }catch{packMsg='File non valido'}
 render();
}
function gymView(){
 const g=S.gyms[S.gym],p=S.profile,line=g.line||'Vitality';
 const loaded=S.gyms.some(x=>x.id===PRESET.id);
 const mark={ok:icon('circle-check','good'),ask:icon('shield-alert','warn'),no:icon('circle-x','bad')},word={ok:'consentita',ask:'serve ok medico',no:'esclusa'};
 const list=MACHINES.filter(m=>m.line===line);
 const generic=['chest','lat','row','press','curl','ext','cable'];
 const pickE=keys=>keys.map(k=>[k,EQUIP[k]]);
 view.innerHTML=`<header><h1>La tua palestra</h1></header>
 ${S.gyms.length>1?`<label for="sel">Attiva</label><select id="sel">${S.gyms.map((x,i)=>`<option value="${i}" ${i===S.gym?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`:''}
 <button type="button" class="ghost" id="pack">${icon('package-open')}Importa pacchetto foto</button><input id="packf" type="file" accept=".json,application/json" hidden><p id="packr" class="mut" role="status">${esc(packMsg)}</p>
 ${loaded?'':`<button type="button" class="ghost" id="preset">${icon('download')}Carica le macchine dalle foto</button>`}
 ${g.id===PRESET.id?`<button type="button" class="ghost" id="bulk">${icon('camera')}Abbina le mie foto</button><input id="bulkf" type="file" accept="image/*" multiple hidden><p id="bulkr" class="mut" role="status"></p>`:''}
 <label for="gn">Nome</label><input id="gn" value="${esc(g.name)}">
 <fieldset><legend>Cardio e accessori</legend>${chips('equip',pickE(Object.keys(EQUIP).filter(k=>!generic.includes(k))),g.equip,true)}</fieldset>
 <fieldset><legend>Macchine Precor</legend>${chips('line',[['Resolute','Resolute (RSL)'],['Vitality','Vitality (VSL)'],['Mie','Le mie'],['Foto','Dalle foto']],line)}
 <p class="mut">${mark.ok}sì ${mark.ask}dopo ok medico ${mark.no}no</p>
 <div class="row"><button type="button" id="all">Tutte</button><button type="button" id="none">Nessuna</button></div>
 <div class="card" data-group="equip" data-multi style="margin-top:8px">${list.map(m=>{const st=status(machineEx(m),p);return `<div class="mrow"><span role="img" aria-label="${word[st]}">${mark[st]}</span><button type="button" data-v="${m.code}" aria-pressed="${g.equip.includes(m.code)}">${m.name}<small>${m.line==='Mie'||m.line==='Foto'?'':m.code+' · '}${TYPES[m.type][3]}</small></button></div>`}).join('')||'<p class="mut">Nessuna, per ora.</p>'}</div></fieldset>
 <details><summary>${icon('plus')}Aggiungi una macchina</summary><label for="mn">Nome</label><input id="mn"><label for="mt">Cosa fa</label><select id="mt">${Object.entries(TYPE_NAMES).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select><label for="mp">Foto (facoltativa)</label><input id="mp" type="file" accept="image/*"><button type="button" class="pri" id="madd">Aggiungi</button></details>
 ${Object.keys(S.blocked).length?`<div class="card alert"><h2>Fermati per dolore</h2>${Object.entries(S.blocked).map(([id,b])=>`<div class="mrow"><span>${esc(b.n)}</span><button type="button" data-un="${esc(id)}">Riattiva</button></div>`).join('')}</div>`:''}
 <details><summary>Altre marche (macchine generiche)</summary><fieldset>${chips('equip',pickE(generic),g.equip,true)}</fieldset></details>
 <button type="button" class="pri" id="ok">Fatto</button><button type="button" class="ghost" id="add">Altra palestra</button>`;
 bindChips({equip:g.equip,line},(k,v)=>{if(k==='line'){g.line=v;save();const y=scrollY;render();scrollTo(0,y)}else save()});
 $('#all').onclick=()=>{g.equip=[...new Set(g.equip.concat(list.map(m=>m.code)))];save();render()};
 $('#none').onclick=()=>{g.equip=g.equip.filter(c=>!list.some(m=>m.code===c));save();render()};
 view.querySelectorAll('[data-un]').forEach(b=>b.onclick=()=>{ask('Riattivare l’esercizio?','Fallo solo se non fa più male.','Riattiva',()=>{delete S.blocked[b.dataset.un];save();render()})});
 $('#madd').onclick=async()=>{const name=$('#mn').value.trim(),f=$('#mp').files[0];if(!name){$('#mn').focus();return}
  const m={code:'C'+Date.now(),name,type:$('#mt').value};if(f)try{S.photos[m.code]=await shrink(f)}catch{}
  S.custom.push(m);addMachine(m);g.equip.push(m.code);g.line='Mie';save();render()};
 $('#pack').onclick=()=>$('#packf').click();$('#packf').onchange=e=>importPack(e.target.files[0]);
 const pre=$('#preset');if(pre)pre.onclick=()=>{usePreset();save();render()};
 const bulk=$('#bulk');if(bulk){bulk.onclick=()=>$('#bulkf').click();$('#bulkf').onchange=async e=>{let ok=0,no=0;const seen=new Set();
  for(const f of e.target.files){const id=PHOTO_MAP[(f.name.match(/IMG_(\d+)/i)||[])[1]];if(!id){no++;continue}
   if(seen.has(id))continue;try{S.photos[id]=await shrink(f);seen.add(id);ok++}catch{no++}}
  save();$('#bulkr').textContent=`${ok} abbinate${no?` · ${no} non riconosciute`:''}`}}
 $('#gn').oninput=e=>{g.name=e.target.value;save()};
 const sel=$('#sel');if(sel)sel.onchange=()=>{S.gym=+sel.value;save();render()};
 $('#ok').onclick=()=>go('today');
 $('#add').onclick=()=>{S.gyms.push({name:'Nuova palestra',equip:['mat']});S.gym=S.gyms.length-1;save();render()};
}
$('#tabs').innerHTML=[['today','dumbbell','Oggi'],['path','trending-up','Percorso'],['gym','map-pin','Palestra'],['me','user','Io']].map(([v,i,l])=>`<button type="button" data-go="${v}">${icon(i)}${l}</button>`).join('');
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.go)};
render();
navigator.storage?.persist?.();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
