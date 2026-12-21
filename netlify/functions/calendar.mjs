// Assinatura privada de calendário. A chave Web do Firebase identifica o projeto,
// não autoriza leitura: as regras exigem o token aleatório ativo, de 256 bits.
const PROJECT='catizani-beauty';
const WEB_KEY='AIzaSyCnJ5qk88PK_l38gKdF4s8cpaPhJHAS2Rs';
const TOKEN=/^[a-f0-9]{64}$/;
const headers={'Content-Type':'text/calendar; charset=utf-8','Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const encoder=new TextEncoder();
const fold=line=>{let parts=[],part='',len=0;for(const char of line){const n=encoder.encode(char).length;if(len+n>75){parts.push(part);part=' ';len=1;}part+=char;len+=n;}parts.push(part);return parts.join('\r\n');};
const esc=v=>String(v??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
export function calendarICS(events){const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Catizani Beauty//Calendario//PT-BR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Catizani Beauty','X-WR-TIMEZONE:America/Sao_Paulo','REFRESH-INTERVAL;VALUE=DURATION:PT15M','X-PUBLISHED-TTL:PT15M','BEGIN:VTIMEZONE','TZID:America/Sao_Paulo','BEGIN:STANDARD','DTSTART:19700101T000000','TZOFFSETFROM:-0300','TZOFFSETTO:-0300','TZNAME:BRT','END:STANDARD','END:VTIMEZONE'];
 for(const e of events){const id=String(e.id||''),duration=Number(e.duration),date=String(e.date||''),time=String(e.time||'');if(!TOKEN.test(id)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isInteger(duration)||duration<1||duration>600)continue;const start=new Date(date+'T'+time+':00Z');if(!Number.isFinite(start.getTime())||start.toISOString().slice(0,10)!==date)continue;const end=new Date(start.getTime()+duration*60000),updated=new Date(Number(e.updatedAt)||Date.now()),modified=Number.isFinite(updated.getTime())?stamp(updated):stamp(new Date());lines.push('BEGIN:VEVENT','UID:'+id+'@catizanibeauty.netlify.app','DTSTAMP:'+modified,'LAST-MODIFIED:'+modified,'DTSTART;TZID=America/Sao_Paulo:'+stamp(start).slice(0,-1),'DTEND;TZID=America/Sao_Paulo:'+stamp(end).slice(0,-1),'SUMMARY:'+esc(e.service+' · '+(e.firstName||'Cliente')),'DESCRIPTION:'+esc('Atendimento: '+(e.modality||'A definir')),'STATUS:CONFIRMED','END:VEVENT');}
 lines.push('END:VCALENDAR');return lines.map(fold).join('\r\n')+'\r\n';
}
const val=(fields,k)=>fields?.[k]?.stringValue??fields?.[k]?.integerValue??'';
const textError=(status)=>new Response(status===404?'Calendário indisponível.':'Não foi possível atualizar o calendário. Tente novamente.',{status,headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}});
export default async function handler(request){
 if(!['GET','HEAD'].includes(request.method))return new Response('Método não permitido.',{status:405,headers:{...headers,Allow:'GET, HEAD'}});
 const url=new URL(request.url),token=url.searchParams.get('token')||'';if(!TOKEN.test(token))return textError(404);
 try{
  const events=[];let pageToken='',pages=0;
  do{
   const path='https://firestore.googleapis.com/v1/projects/'+PROJECT+'/databases/(default)/documents/calendarSubscriptions/'+token+'/events';const source=new URL(path);source.searchParams.set('pageSize','300');source.searchParams.set('key',WEB_KEY);if(pageToken)source.searchParams.set('pageToken',pageToken);
   const response=await fetch(source,{method:'GET',headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});
   if(response.status===403||response.status===404)return textError(404);if(!response.ok)return textError(503);
   const data=await response.json();for(const d of data.documents||[]){const f=d.fields;events.push({id:val(f,'id'),date:val(f,'date'),time:val(f,'time'),duration:val(f,'duration'),firstName:val(f,'firstName'),service:val(f,'service'),modality:val(f,'modality'),updatedAt:val(f,'updatedAt')});}
   pageToken=data.nextPageToken||'';if(++pages>100)return textError(503);
  }while(pageToken);
  return new Response(request.method==='HEAD'?null:calendarICS(events),{status:200,headers});
 }catch{return textError(503);}
}
