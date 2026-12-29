'use strict';
// Libreria esercizi. eq: attrezzo richiesto. clear: solo dopo ok medico. back/knee: da escludere se c'è il limite.
const EQUIP={bike:'Cyclette',walk:'Tapis roulant',ellip:'Ellittica',mat:'Tappetino',band:'Elastici',db:'Manubri',bench:'Panca',chest:'Chest press',lat:'Lat machine',row:'Pulley / rematore',press:'Leg press',curl:'Leg curl',cable:'Cavi',ext:'Leg extension'};
const E=(id,n,ic,kind,eq,sets,reps,cue,o={})=>({id,n,ic,kind,eq,sets,reps,cue,ask:[],no:[],...o});
const LIB=[
 E('bike','Cyclette','🚴','warm','bike',1,'10 min','Sella alta, ritmo da poter parlare.'),
 E('walk','Camminata','🚶','warm','walk',1,'10 min','Piano, senza pendenza.'),
 E('ellip','Ellittica','🏃','warm','ellip',1,'10 min','Passo regolare, poca resistenza.'),
 E('march','Marcia sul posto','🚶','warm',null,1,'8 min','Passo tranquillo, braccia sciolte.'),
 E('tilt','Basculamento del bacino','🧘','core','mat',2,'8','Appiattisci piano la zona lombare, 5 s.'),
 E('bird','Bird-dog','🐕','core','mat',2,'5 per lato','Schiena ferma. Asciugamano sotto le ginocchia.'),
 E('curlup','Curl-up di McGill','🌀','core','mat',2,'5','Mani sotto la schiena, solleva poco testa e spalle.'),
 E('side','Plank laterale sulle ginocchia','📐','core','mat',2,'10 s per lato','Corpo in linea, senza ruotare.'),
 E('bridge','Ponte glutei','🌉','legs','mat',2,'10','Sali fino alla linea spalle-ginocchia, non oltre.'),
 E('clam','Apertura anche con elastico','🦪','legs','band',2,'12 per lato','Su un fianco, bacino fermo.'),
 E('abd','Abduzione anca in piedi','🦵','legs',null,2,'10 per lato','Appoggiati, busto dritto.'),
 E('press','Leg press, corsa corta','🦵','legs','press',2,'12','Schiena aderente, ginocchia solo nel range senza fastidio.',{pat:'quad',ask:['back','knee'],load:1}),
 E('lcurl','Leg curl','🦵','legs','curl',2,'12','Lento, senza inarcare.',{pat:'ham',ask:['back','knee'],load:1}),
 E('lext','Leg extension','🦵','legs','ext',2,'12','Carico leggero, range comodo.',{pat:'quad',ask:['back'],no:['knee'],load:1}),
 E('squat','Squat a corpo libero','🏋️','legs',null,2,'10','Scendi solo quanto è comodo.',{pat:'quad',no:['knee','back']}),
 E('chest','Chest press','💪','push','chest',2,'12','Schiena appoggiata, gomiti sotto le spalle.',{pat:'hpush',ask:['shoulder'],load:1}),
 E('wall','Piegamenti al muro','🧱','push',null,2,'10','Corpo dritto come una tavola.',{pat:'hpush'}),
 E('lat','Lat machine avanti','🔻','pull','lat',2,'12','Barra al petto, busto quasi verticale.',{pat:'vpull',ask:['shoulder'],load:1}),
 E('row','Pulley basso','🚣','pull','row',2,'12','Busto fermo, tirano le braccia e le scapole.',{pat:'hpull',load:1}),
 E('brow','Rematore con elastico','🎗️','pull','band',2,'12','In piedi o seduto, schiena neutra.',{pat:'hpull'}),
 E('bicep','Curl manubri da seduto','💪','arms','db',2,'12','Schienale appoggiato.',{pat:'bicep',load:1}),
 E('tri','Tricipiti ai cavi','⬇️','arms','cable',2,'12','Gomiti fermi ai fianchi.',{pat:'tricep',load:1}),
 E('ohp','Spinte sopra la testa','🙆','push','db',2,'10','Senza inarcare.',{pat:'vpush',no:['back','shoulder'],load:1}),
 E('ham','Allungamento posteriori supino','🧘','cool',null,1,'30 s per lato','Gamba su, senza forzare.'),
 E('pec','Allungamento pettorali','🚪','cool',null,1,'30 s per lato','Avambraccio allo stipite.'),
 E('calf','Allungamento polpacci','🦶','cool',null,1,'30 s per lato','Mani al muro, tallone a terra.')
];
const DAY=864e5;
const parseDay=s=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)};
const isoDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function phase(start,end,today){
 const total=Math.max(1,Math.ceil((parseDay(end)-parseDay(start))/(7*DAY)));
 const week=Math.min(total,Math.max(1,Math.floor((parseDay(today)-parseDay(start))/(7*DAY))+1));
 const k=week<=2?0:week<=Math.round(total*.55)?1:2;
 return {week,total,k,name:['Tecnica e costanza','Forza graduale','Volume e verifica'][k]};
}
// ⛔ escluso, ⚠️ serve ok medico, ✅ ok
function status(x,profile){
 if(x.no.some(l=>profile.limits.includes(l)))return 'no';
 if(!profile.cleared&&x.ask.some(l=>profile.limits.includes(l)))return 'ask';
 return 'ok';
}
function library(equip){
 const mine=(typeof MACHINES!=='undefined'?MACHINES:[]).filter(m=>equip.includes(m.code)).map(machineEx);
 const pats=new Set(mine.map(x=>x.pat));
 // se c'è la macchina Precor, la voce generica equivalente non serve
 return mine.concat(LIB.filter(x=>!x.eq||equip.includes(x.eq)).filter(x=>x.real||!(x.load&&pats.has(x.pat))));
}
const allowed=(x,profile,equip)=>(!x.eq||equip.includes(x.eq))&&status(x,profile)==='ok';
const trainDays=n=>({2:[2,4],3:[1,3,5],4:[1,2,3,5],5:[1,2,3,4,5]})[n];
const weekday=s=>new Date(parseDay(s)).getUTCDay();
function dayType(n,dateStr){return n<=3||[1,3,5].includes(weekday(dateStr))?'strength':'light'}
function nextDays(n,from,count){
 const out=[];let t=parseDay(from);
 while(out.length<count){t+=DAY;const d=new Date(t);if(trainDays(n).includes(d.getUTCDay()))out.push(d.toISOString().slice(0,10))}
 return out;
}
const rotate=(l,n)=>l.length?l.slice(n%l.length).concat(l.slice(0,n%l.length)):l;
// Un esercizio per schema di movimento, alternando tra quelli disponibili; poi si riempie.
function byPattern(pool,pats,n,seed){
 const out=[];
 pool=pool.filter(x=>!x.alt);
 for(const p of pats){if(out.length>=n)break;const l=pool.filter(x=>x.pat===p).sort((a,b)=>(b.load||0)-(a.load||0));
  const loaded=l.filter(x=>x.load),use=loaded.length?loaded:l;if(use.length)out.push(use[seed%use.length])}
 for(const x of pool){if(out.length>=n)break;if(!out.includes(x))out.push(x)}
 return out;
}
function buildSession({profile,equip,minutes,type,k,seed,blocked={}}){
 const ok=library(equip).filter(x=>status(x,profile)==='ok'&&!blocked[x.id]);
 const kind=c=>ok.filter(x=>x.kind===c);
 const big=minutes>=60, mid=minutes>=45;
 const list=[...kind('warm').slice(0,1)];
 if(minutes<30)return [...list.map(x=>({...x,reps:'5 min'})),...rotate(kind('core'),seed).slice(0,2),...kind('cool').slice(0,1)];
 const core=rotate(kind('core').filter(x=>!x.alt),seed);
 if(type==='strength'){
  list.push(...core.slice(0,mid?2:1));
  list.push(...byPattern(kind('legs'),rotate(['quad','ham','glute','hip','calf'],seed),big?3:2,seed));
  list.push(...byPattern(kind('push'),['hpush','vpush'],1,seed));
  list.push(...byPattern(kind('pull'),mid?['hpull','vpull']:[seed%2?'vpull':'hpull'],mid?2:1,seed));
  if(big&&k>0)list.push(...byPattern(kind('arms'),['bicep','tricep','shoulder'],2,seed));
  // con 60 minuti la forza non riempie l’ora: chiude con cardio leggero
  if(big&&list[0]?.kind==='warm')list.push({...list[0],id:list[0].id+'2',reps:'15 min'});
 }else{
  list.push(...core.slice(0,big?4:3),...rotate(kind('legs').filter(x=>!x.load),seed).slice(0,mid?2:1));
 }
 list.push(...kind('cool').slice(0,mid?2:1));
 if(type==='light'&&list[0]?.kind==='warm')list.push({...list[0],id:list[0].id+'2',reps:big?'15 min':'8 min'});
 return list.map(x=>({...x,sets:(k===2&&type==='strength'&&x.load)?3:x.sets}));
}
// Alternativa se la macchina è occupata: stesso schema, poi stesso gruppo.
function swap(x,used,profile,equip,blocked={}){
 const pool=library(equip).concat(LIB.filter(g=>g.load&&equip.includes(g.eq)))
  .filter(y=>y.kind===x.kind&&!used.includes(y.id)&&!blocked[y.id]&&status(y,profile)==='ok');
 return pool.find(y=>y.pat&&y.pat===x.pat)||pool[0]||null;
}
// Pacco pesi letto sulle foto: piastre in kg più l'aggiunta di 2 kg
const PLATES=[0,5,9,14,18,23,27,32,36,41,45,50,54,59,64,68,73,77,82,86,91];
const STACK=[...new Set(PLATES.flatMap(p=>[p,p+2]))].sort((a,b)=>a-b);
function snap(sg,w){
 if(!sg||sg.why==='➡️'||w>STACK.at(-1))return sg;
 const kg=sg.kg>w?STACK.find(v=>v>=sg.kg):[...STACK].reverse().find(v=>v<=sg.kg&&v>0);
 return {...sg,kg:kg??sg.kg};
}
// Suggerimento carico dall'ultima volta, esercizio per esercizio.
function suggest(history,id,assist){
 const sg=rawSuggest(history,id,assist);
 if(!sg||!String(id).startsWith('G-'))return sg;
 const e=[...history].reverse().flatMap(h=>h.ex).find(x=>x.id===id&&x.sets.some(s=>s.done&&+s.kg));
 return snap(sg,Math.max(...e.sets.filter(s=>s.done).map(s=>+s.kg||0)));
}
function rawSuggest(history,id,assist){
 for(let i=history.length-1;i>=0;i--){
  const h=history[i], e=h.ex.find(x=>x.id===id);
  if(!e)continue;
  const w=Math.max(0,...e.sets.filter(s=>s.done).map(s=>+s.kg||0));
  if(!w)continue;
  const pain=Math.max(h.back||0,h.knee||0), full=e.sets.every(s=>s.done);
  // trazione assistita: i kg sono aiuto, quindi si ragiona al contrario
  if(assist){
   if(pain>=4||h.after==='worse'||e.feel==='hard')return {kg:Math.round(w*1.1*2)/2,why:'🔻'};
   if(e.feel==='easy'&&full&&pain<=2)return {kg:Math.max(0,Math.min(w-1,Math.round(w*.95*2)/2)),why:'🔺'};
   return {kg:w,why:'➡️'};
  }
  if(pain>=4||h.after==='worse')return {kg:Math.round(w*.8*2)/2,why:'🔻'};
  if(e.feel==='hard')return {kg:Math.round(w*.95*2)/2,why:'🔻'};
  if(pain<=2&&e.feel==='easy'&&full)return {kg:Math.max(w+1,Math.round(w*1.05*2)/2),why:'🔺'};
  return {kg:w,why:'➡️'};
 }
 return null;
}
if(typeof module!=='undefined')module.exports={LIB,EQUIP,phase,allowed,status,library,dayType,nextDays,buildSession,swap,suggest};
