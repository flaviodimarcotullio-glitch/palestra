'use strict';
// Libreria esercizi. eq: attrezzo richiesto. clear: solo dopo ok medico. back/knee: da escludere se c'è il limite.
const EQUIP={bike:'Cyclette',walk:'Tapis roulant',mat:'Tappetino',band:'Elastici',db:'Manubri',bench:'Panca',chest:'Chest press',lat:'Lat machine',row:'Pulley / rematore',press:'Leg press',curl:'Leg curl',cable:'Cavi',ext:'Leg extension'};
const E=(id,n,ic,kind,eq,sets,reps,cue,o={})=>({id,n,ic,kind,eq,sets,reps,cue,...o});
const LIB=[
 E('bike','Cyclette','🚴','warm','bike',1,'10 min','Sella alta, ritmo da poter parlare.'),
 E('walk','Camminata','🚶','warm','walk',1,'10 min','Piano, senza pendenza.'),
 E('march','Marcia sul posto','🚶','warm',null,1,'8 min','Passo tranquillo, braccia sciolte.'),
 E('tilt','Basculamento del bacino','🧘','core','mat',2,'8','Appiattisci piano la zona lombare, 5 s.'),
 E('bird','Bird-dog','🐕','core','mat',2,'5 per lato','Schiena ferma. Asciugamano sotto le ginocchia.'),
 E('curlup','Curl-up di McGill','🌀','core','mat',2,'5','Mani sotto la schiena, solleva poco testa e spalle.'),
 E('side','Plank laterale sulle ginocchia','📐','core','mat',2,'10 s per lato','Corpo in linea, senza ruotare.'),
 E('bridge','Ponte glutei','🌉','legs','mat',2,'10','Sali fino alla linea spalle-ginocchia, non oltre.'),
 E('clam','Apertura anche con elastico','🦪','legs','band',2,'12 per lato','Su un fianco, bacino fermo.'),
 E('abd','Abduzione anca in piedi','🦵','legs',null,2,'10 per lato','Appoggiati, busto dritto.'),
 E('press','Leg press, corsa corta','🦵','legs','press',2,'12','Schiena aderente, ginocchia solo nel range senza fastidio.',{clear:1,load:1}),
 E('lcurl','Leg curl','🦵','legs','curl',2,'12','Lento, senza inarcare.',{clear:1,load:1}),
 E('lext','Leg extension','🦵','legs','ext',2,'12','Carico leggero, range comodo.',{clear:1,load:1,knee:1}),
 E('squat','Squat a corpo libero','🏋️','legs',null,2,'10','Scendi solo quanto è comodo.',{clear:1,knee:1,back:1}),
 E('chest','Chest press','💪','push','chest',2,'12','Schiena appoggiata, gomiti sotto le spalle.',{load:1}),
 E('wall','Piegamenti al muro','🧱','push',null,2,'10','Corpo dritto come una tavola.'),
 E('lat','Lat machine avanti','🔻','pull','lat',2,'12','Barra al petto, busto quasi verticale.',{load:1}),
 E('row','Pulley basso','🚣','pull','row',2,'12','Busto fermo, tirano le braccia e le scapole.',{load:1}),
 E('brow','Rematore con elastico','🎗️','pull','band',2,'12','In piedi o seduto, schiena neutra.'),
 E('bicep','Curl manubri da seduto','💪','arms','db',2,'12','Schienale appoggiato.',{load:1}),
 E('tri','Tricipiti ai cavi','⬇️','arms','cable',2,'12','Gomiti fermi ai fianchi.',{load:1}),
 E('ohp','Spinte sopra la testa','🙆','push','db',2,'10','Senza inarcare.',{clear:1,load:1,back:1,shoulder:1}),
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
function allowed(x,profile,equip){
 if(x.eq&&!equip.includes(x.eq))return false;
 if(x.clear&&!profile.cleared)return false;
 if(x.back&&profile.limits.includes('back'))return false;
 if(x.knee&&profile.limits.includes('knee'))return false;
 if(x.shoulder&&profile.limits.includes('shoulder'))return false;
 return true;
}
// Giorni di forza e leggeri alternati: con 5 giorni -> lun, mer, ven forza.
function dayType(n,dateStr){
 const wd=new Date(parseDay(dateStr)).getUTCDay();
 if(n<=3)return 'strength';
 return [1,3,5].includes(wd)?'strength':'light';
}
function buildSession({profile,equip,minutes,type,k,seed}){
 const ok=LIB.filter(x=>allowed(x,profile,equip));
 const pick=(kind,n)=>{const l=ok.filter(x=>x.kind===kind);if(!l.length)return [];
  // macchine per prime, poi il resto; il core ruota
  const s=kind==='core'?l.slice(seed%l.length).concat(l.slice(0,seed%l.length)):[...l].sort((a,b)=>(b.load||0)-(a.load||0));
  return s.slice(0,n)};
 const big=minutes>=60, mid=minutes>=45;
 let list=[...pick('warm',1)];
 if(type==='strength'){
  list.push(...pick('core',mid?2:1),...pick('legs',big?3:2),...pick('push',1),...pick('pull',big?2:1),...pick('arms',big&&k>0?2:0));
 }else{
  list.push(...pick('core',big?4:3),...pick('legs',mid?2:1));
 }
 list.push(...pick('cool',mid?2:1));
 if(type==='light'){const w=list[0];if(w)list.push({...w,id:w.id+'2',reps:big?'15 min':'8 min'});}
 return list.map(x=>({...x,sets:(k===2&&type==='strength'&&x.load)?3:x.sets}));
}
// Suggerimento carico dall'ultima volta.
function suggest(history,id){
 for(let i=history.length-1;i>=0;i--){
  const h=history[i], e=h.ex.find(x=>x.id===id);
  if(!e)continue;
  const w=Math.max(0,...e.sets.filter(s=>s.done).map(s=>+s.kg||0));
  if(!w)continue;
  const pain=Math.max(h.back,h.knee), full=e.sets.every(s=>s.done);
  if(pain>=4)return {kg:Math.round(w*.8*2)/2,why:'🔻'};
  if(pain<=2&&h.effort<=6&&full)return {kg:w+2.5,why:'🔺'};
  return {kg:w,why:'➡️'};
 }
 return null;
}
if(typeof module!=='undefined')module.exports={LIB,EQUIP,phase,allowed,dayType,buildSession,suggest};
