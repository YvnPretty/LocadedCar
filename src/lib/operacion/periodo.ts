export function fechaCDMX(d=new Date()){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);return [p.find(x=>x.type==='year')!.value,p.find(x=>x.type==='month')!.value,p.find(x=>x.type==='day')!.value].join('-');}
export function periodoCDMX(fecha:string,semana:boolean){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha))throw Error('Fecha inválida.');
 const d=new Date(fecha+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==fecha||fecha<'2023-01-01')throw Error('Fecha inválida.');
 if(semana)d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
 const inicio=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+(semana?7:1));const fin=d.toISOString().slice(0,10);
 return {inicio,fin,desde:new Date(inicio+'T00:00:00-06:00'),hasta:new Date(fin+'T00:00:00-06:00')};
}
