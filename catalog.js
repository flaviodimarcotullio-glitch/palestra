'use strict';
// Precor: codici e nomi dalle pagine ufficiali (lette il 29/12/2026). Muscoli, regolazioni e semaforo sono indicazioni generali, non del produttore.
// ask: limiti per cui serve l'ok medico. no: limiti per cui la macchina è esclusa.
const LINES={Resolute:'https://www.precor.com/en-US/strength/selectorized/resolute',Vitality:'https://www.precor.com/en-US/strength/selectorized/vitality'};
const LEG=['back','knee'];
// tipo: [kind, pat, icona, muscoli, regolazione, ripetizioni, ask, no]
const TYPES={
 chest:['push','hpush','💪','Petto, tricipiti','Maniglie a metà petto, schiena appoggiata.','12',['shoulder'],[]],
 multi:['push','hpush','💪','Petto, spalle','Usa la posizione da petto, schiena appoggiata.','12',['back','shoulder'],[]],
 ohp:['push','vpush','🙆','Spalle, tricipiti','Schiena appoggiata, senza inarcare.','10',[],['back','shoulder']],
 row:['pull','hpull','🚣','Dorso, bicipiti','Petto all’appoggio se c’è, spalle basse.','12',['shoulder'],[]],
 lat:['pull','vpull','🔻','Dorsali, bicipiti','Cosce ferme, tira verso il petto.','12',['shoulder'],[]],
 latrow:['pull','vpull','🔻','Dorso, bicipiti','Scegli trazione o remata, busto fermo.','12',['shoulder'],[]],
 bi:['arms','bicep','💪','Bicipiti','Gomiti in linea col perno.','12',LEG,[]],
 tri:['arms','tricep','⬇️','Tricipiti','Gomiti in linea col perno.','12',LEG,[]],
 bitri:['arms','bicep','💪','Bicipiti o tricipiti','Gomiti in linea col perno.','12',LEG,[]],
 dip:['arms','tricep','⬇️','Tricipiti, petto','Spalle basse, corsa comoda.','10',LEG,['shoulder']],
 delt:['arms','shoulder','🦅','Spalle posteriori, petto','Braccia quasi tese, movimento lento.','12',['back','knee','shoulder'],[]],
 raise:['arms','shoulder','🙌','Spalle','Sali al massimo fino alle spalle.','12',['back','knee','shoulder'],[]],
 press:['legs','quad','🦵','Quadricipiti, glutei','Schiena aderente, corsa corta, ginocchia mai bloccate.','12',LEG,[]],
 ext:['legs','quad','🦵','Quadricipiti','Ginocchio in linea col perno.','12',['back'],['knee']],
 curl:['legs','ham','🦵','Femorali','Ginocchio in linea col perno, lento.','12',LEG,[]],
 curlext:['legs','ham','🦵','Femorali (usa il curl)','Con limiti al ginocchio solo leg curl.','12',LEG,[]],
 glute:['legs','glute','🍑','Glutei','Busto fermo, senza inarcare.','12',LEG,[]],
 thigh:['legs','hip','🦵','Adduttori o abduttori','Apertura comoda, schiena appoggiata.','12',LEG,[]],
 calf:['legs','calf','🦶','Polpacci','Corsa lenta e completa.','12',LEG,[]],
 scalf:['legs','calf','🦶','Polpacci','Carico sulle spalle.','12',['knee'],['back']],
 bext:['core','trunk','🔙','Lombari','Movimento controllato.','10',[],['back']],
 abs:['core','trunk','🌀','Addome','Movimento controllato.','10',[],['back']],
 rot:['core','trunk','🔄','Obliqui','Movimento controllato.','10',[],['back']]
};
const M=(line,code,name,type)=>({line,code,name,type});
const MACHINES=[
 ...[['0414','Converging Chest Press','chest'],['0310','Diverging Seated Row','row'],['0324','Diverging Low Row','row'],['0314','Diverging Lat Pulldown','lat'],['0515','Converging Shoulder Press','ohp'],['0204','Biceps Curl','bi'],['0208','Triceps Extension','tri'],['0215','Seated Dip','dip'],['0505','Rear Delt / Pec Fly','delt'],['0504','Lateral Raise','raise'],['0502','Standing Lateral Raise','raise'],['0602','Leg Press','press'],['0605','Leg Extension','ext'],['0606','Prone Leg Curl','curl'],['0619','Seated Leg Curl','curl'],['0618','Glute Extension','glute'],['0620','Inner Thigh','thigh'],['0621','Outer Thigh','thigh'],['0626','Inner / Outer Thigh','thigh'],['0623','Seated Calf Extension','calf'],['0653','Standing Calf Raise','scalf'],['0313','Back Extension','bext'],['0714','Abdominal','abs'],['0315','Rotary Torso','rot']].map(([c,n,t])=>M('Resolute','RSL'+c,n,t)),
 ...[['001','Chest Press','chest'],['024','Multi-Press','multi'],['019','Seated Row','row'],['002','Pulldown','lat'],['026','Pulldown / Seated Row','latrow'],['012','Shoulder Press','ohp'],['003','Biceps Curl','bi'],['023','Triceps Extension','tri'],['025','Biceps Curl / Triceps Ext.','bitri'],['015','Rear Delt / Pec Fly','delt'],['010','Leg Press / Calf Extension','press'],['005','Leg Extension','ext'],['007','Seated Leg Curl','curl'],['027','Leg Curl / Leg Extension','curlext'],['008','Inner / Outer Thigh','thigh'],['011','Back Extension','bext'],['014','Abdominal','abs'],['028','Abdominal / Back Extension','abs']].map(([c,n,t])=>M('Vitality',`VSL${c}BP`,n,t))
];
const machineEx=m=>{const [kind,pat,ic,muscles,cue,reps,ask,no]=TYPES[m.type];
 return {id:m.code,n:m.name,ic,kind,pat,muscles,cue,reps,sets:2,ask,no,load:1,eq:m.code,code:m.line==='Mie'||m.line==='Foto'?'':`Precor ${m.line} ${m.code}`,url:m.line==='Mie'||m.line==='Foto'?'':m.line==='Resolute'?'https://www.precor.com/en-US/products/'+m.code:LINES.Vitality}};
const TYPE_NAMES={chest:'Spinta orizzontale (petto)',ohp:'Spinta sopra la testa',row:'Remata (dorso)',lat:'Trazione dall’alto',bi:'Bicipiti',tri:'Tricipiti',press:'Leg press',ext:'Leg extension',curl:'Leg curl',glute:'Glutei',thigh:'Interno/esterno coscia',calf:'Polpacci',delt:'Spalle posteriori',raise:'Alzate spalle',bext:'Lombari',abs:'Addome',rot:'Rotazione busto'};
if(typeof module!=='undefined')module.exports={LINES,TYPES,MACHINES,machineEx};
