'use strict';
// Macchine riconosciute da foto della sala: nomi come nella descrizione delle foto. n = numeri delle foto (IMG_xxxx).
const PHOTO_MAP={};
for(const [code,name,type,...n] of [
 ['G-chest','Prensa de pecho convergente','chest',2060,2068],['G-row','Remo Sentado','row',2055],['G-high','Dorsal en polea alta divergente','lat',2056],
 ['G-pec','Combinado Pec/Del','delt',2057],['G-press','Prensa de Piernas','press',2063],['G-curl','Flexión de Piernas Sentado','curl',2053,2064],
 ['G-ext','Extensión de Piernas','ext',2054,2074],['G-glute','Extensión de Glúteos','glute',2058],['G-thigh','Muslo Interior / Exterior','thigh',2062],['G-abs','Abdominal','abs',2061,2066]
]){MACHINES.push(M('Foto',code,name,type));n.forEach(x=>PHOTO_MAP[x]=code)}
Object.assign(EQUIP,{fts:'FTS Glide (cavi)',pd304:'Pulldown 304',assist:'Dip/Chin Assist 320'});
const B=['back'],SH=['back','shoulder'];
// real = postazione vera (non va sostituita); alt = solo come alternativa
LIB.push(
 E('pd304','Pulldown 304','🔻','pull','pd304',2,'12','Cosce ferme, barra alla parte alta del petto, mai dietro il collo.',{pat:'vpull',ask:['shoulder'],load:1,real:1}),
 E('ftsrow','FTS Glide · remata ai cavi','🚣','pull','fts',2,'12','Busto fermo, gomiti indietro.',{pat:'hpull',ask:B,load:1,real:1,alt:1}),
 E('ftschest','FTS Glide · spinta petto ai cavi','💪','push','fts',2,'12','Un piede avanti, busto fermo.',{pat:'hpush',ask:SH,load:1,real:1,alt:1}),
 E('pallof','FTS Glide · Pallof press','🎯','core','fts',2,'8 per lato','Di fianco al cavo, spingi avanti senza ruotare.',{pat:'trunk',ask:B,load:1,real:1,alt:1}),
 E('ftstri','FTS Glide · tricipiti','⬇️','arms','fts',2,'12','Gomiti fermi ai fianchi.',{pat:'tricep',ask:B,load:1,real:1}),
 E('ftsbi','FTS Glide · bicipiti','💪','arms','fts',2,'12','Gomiti fermi ai fianchi.',{pat:'bicep',ask:B,load:1,real:1}),
 E('assist','Dip/Chin Assist 320 · trazione assistita','🧗','pull','assist',2,'8','Il peso ti AIUTA: più kg, più facile.',{pat:'vpull',ask:SH,load:1,real:1,alt:1,assist:1})
);
Object.assign(PHOTO_MAP,{2081:'pd304',2091:'pd304',2082:'assist',2083:'ftsrow',2084:'ftsrow',2065:'walk',2077:'ellip',2078:'bike'});
const PRESET={id:'precor-foto',name:'Palestra Precor (dalle foto)',line:'Foto',equip:['walk','ellip','mat','db','bench','fts','pd304','assist','G-chest','G-row','G-high','G-pec','G-press','G-curl','G-ext','G-glute','G-thigh','G-abs']};
function zone(x){
 if(x.kind==='warm')return x.eq==='walk'?'🏃 Cardio · tapis vicino alle finestre':x.eq==='bike'?'🚴 Sala spinning':'🏃 Zona cardio';
 if(/^G-/.test(x.eq||''))return '🏋️ Sala macchine';
 if(['fts','pd304','assist','cable'].includes(x.eq))return '🔗 Zona cavi e funzionale';
 if(['db','bench'].includes(x.eq))return '🔩 Pesi liberi';
 if(x.code!==undefined&&x.eq)return '🏋️ Sala macchine';
 return '🧘 Spazio tappetini';
}
// Tre passi: indicazioni generali, la targhetta della macchina prevale.
const STEPS={
 hpush:['Regola il sedile: maniglie a metà petto','Schiena e testa appoggiate','Spingi senza bloccare i gomiti, torna in 3 secondi'],
 hpull:['Regola sedile e appoggio','Petto fermo, spalle basse','Gomiti indietro, torna lentamente'],
 vpull:['Regola il fermo sulle cosce','Busto quasi verticale','Porta verso il petto, risali piano'],
 quad:['Regola lo schienale','Schiena e bacino aderenti','Corsa comoda, ginocchia mai bloccate'],
 ham:['Perno in linea col ginocchio','Blocca il fermo sulle cosce','Piega piano, torna piano'],
 glute:['Regola l’appoggio','Busto fermo, addome attivo','Estendi l’anca senza inarcare'],
 hip:['Scegli interno o esterno','Schiena appoggiata','Apri o chiudi in modo controllato'],
 shoulder:['Regola il sedile: maniglie ad altezza spalle','Schiena appoggiata','Movimento lento, senza slanci'],
 bicep:['Gomiti fermi','Spalle basse','Piega piano, torna piano'],
 tricep:['Gomiti ai fianchi','Busto fermo','Distendi senza bloccare'],
 trunk:['Piedi larghi come le spalle','Addome attivo, bacino fermo','Spingi e torna senza ruotare']
};
