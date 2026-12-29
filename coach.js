'use strict';
// Regole di prudenza e di costanza. Soglie = scelte dell'app, non un parere medico.
const isFull=h=>h.type!=='light'&&h.type!=='mini';
const variant=(history,offset=0)=>(history.filter(isFull).length+offset)%2; // due sedute fisse, A e B
function adapt(list,c){
 if(!c)return list;
 if(c.back==='r'||c.knee==='r')return [];
 let out=list.filter(x=>!(x.kind==='legs'&&(x.load||x.pat==='quad')&&(c.back==='y'||c.knee==='y')));
 if(c.back==='y')out=out.filter(x=>x.id!=='bridge');
 if(c.stiff)out=out.map(x=>x.kind==='warm'?{...x,reps:'15 min'}:x);
 return out;
}
const monday=s=>{const t=parseDay(s);return t-((new Date(t).getUTCDay()+6)%7)*DAY};
const daysIn=(history,from,to)=>new Set(history.map(h=>h.date).filter(d=>parseDay(d)>=from&&parseDay(d)<to));
// Settimane consecutive con almeno 2 sedute (la corrente conta solo se già raggiunta)
function streak(history,today){
 let w=monday(today),n=daysIn(history,w,w+7*DAY).size>=2?1:0;
 for(w-=7*DAY;daysIn(history,w,w+7*DAY).size>=2;w-=7*DAY)n++;
 return n;
}
const minutesOf=x=>x.kind==='warm'?parseInt(x.reps)||0:0;
function cardioWeek(history,walks,today){
 const w=monday(today),inW=d=>parseDay(d)>=w&&parseDay(d)<w+7*DAY;
 return history.filter(h=>inW(h.date)).reduce((s,h)=>s+(h.cardio||0),0)+walks.filter(x=>inW(x.date)).reduce((s,x)=>s+x.min,0);
}
function checkpoints(history,p,today){
 const total=phase(p.start,p.end,today).total,now=phase(p.start,p.end,today).week;
 return [...new Set([Math.min(4,total),Math.ceil(total*.55),total])].map(w=>{
  const goal=Math.round(.8*p.days*w),done=daysIn(history,parseDay(p.start),parseDay(p.start)+w*7*DAY).size;
  return {week:w,goal,done,state:done>=goal?'ok':now>w?'miss':'open'};
 });
}
if(typeof module!=='undefined')module.exports={variant,adapt,streak,cardioWeek,checkpoints,minutesOf,isFull};
