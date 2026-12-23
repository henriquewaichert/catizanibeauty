import {createHash} from 'node:crypto';
const PROJECT='catizani-beauty';
const ADMIN='EiNig0MQdaSJaj9MQIni9c777cB2';
const API_KEY='AIzaSyCnJ5qk88PK_l38gKdF4s8cpaPhJHAS2Rs';
const BASE='https://firestore.googleapis.com/v1/projects/'+PROJECT+'/databases/(default)/documents/';
const response=(state,statusCode=200)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify({state})});
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const int=v=>Number(v?.integerValue||0);
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const timeout=()=>AbortSignal.timeout(7000);
export function makeEmail(name){
 const first=String(name||'').trim().split(/\s+/)[0].slice(0,60)||'Olá';
 const greeting=first==='Olá'?'Olá!':'Olá, '+first+'!';
 const url='https://catizanibeauty.com.br/#perfil';
 const text=greeting+' Obrigada por confiar na Catizani Beauty! Como foi sua experiência? Acesse Minha conta > Avaliações e conte o que achou do atendimento: '+url+' — Samara Catizani';
 const html='<div style="background:#faf2ef;padding:28px 12px;font-family:Arial,sans-serif;color:#432f35"><div style="max-width:560px;margin:auto;background:white;border-radius:16px;overflow:hidden;border:1px solid #eadbd8"><div style="padding:26px;text-align:center;background:#f3e1e0"><img src="https://catizanibeauty.com.br/assets/logo.webp" alt="Catizani Beauty" width="70" height="70" style="border-radius:50%"><p style="letter-spacing:4px;font-size:14px;margin:12px 0 0">CATIZANI BEAUTY</p></div><div style="padding:30px 24px;text-align:center"><h1 style="font-family:Georgia,serif;font-size:29px;margin:0 0 18px">Sua opinião é especial para mim.</h1><p style="line-height:1.7">'+safe(greeting)+' Obrigada por me escolher e confiar no meu trabalho. Espero que tenha se sentido linda e acolhida.</p><p style="line-height:1.7">Que tal compartilhar como foi sua experiência? Sua avaliação me ajuda a crescer e a cuidar ainda melhor de cada cliente.</p><p style="color:#a46b46;font-size:26px;letter-spacing:5px">★ ★ ★ ★ ★</p><a href="'+url+'" style="background:#8a4b5c;color:white;padding:15px 26px;border-radius:8px;display:inline-block;text-decoration:none;font-weight:bold">Avaliar meu atendimento</a><p style="font-size:13px;color:#76666a;line-height:1.6">Entre na sua conta e selecione o atendimento concluído. Sua avaliação será publicada apenas após análise e autorização.</p><p style="margin-top:26px;font-family:Georgia,serif;font-size:23px;color:#8a4b5c">Com carinho,<br>Samara Catizani</p></div><div style="padding:18px;text-align:center;background:#f6eeeb;color:#77646a;font-size:12px">Catizani Beauty · Itabira, MG</div></div></div>';
 return {subject:'Como foi sua experiência na Catizani Beauty?',html,text};
}
export async function handler(event){
 if(event.httpMethod!=='POST')return response('method',405);
 const auth=event.headers?.authorization||event.headers?.Authorization||'';
 if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth)||auth.length>5000)return response('unauthorized',401);
 let uid,id;try{if((event.body||'').length>500)return response('invalid',400);({uid,id}=JSON.parse(event.body||'{}'))}catch{return response('invalid',400)}
 if(!validId(uid)||!validId(id))return response('invalid',400);
 try{
  const verified=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+API_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:auth.slice(7)}),signal:timeout()});
  if(!verified.ok)return response('unauthorized',401);
  const actor=(await verified.json()).users?.[0];if(actor?.localId!==ADMIN||actor.disabled)return response('unauthorized',403);
  const key=process.env.RESEND_API_KEY,from=process.env.REVIEW_EMAIL_FROM;
  if(uid.startsWith('manual-')||uid==='demo'||uid.startsWith('demo-'))return response('no-account');
  if(!key||!from)return response('not-configured');
  const url=BASE+'customers/'+encodeURIComponent(uid)+'/requests/'+encodeURIComponent(id),headers={Authorization:auth,'Content-Type':'application/json'};
  const read=await fetch(url,{headers,signal:timeout()});if(!read.ok)return response('not-found',404);
  const doc=await read.json(),fields=doc.fields||{};
  if(fields.status?.stringValue!=='Concluído')return response('not-completed',409);
  if(int(fields.reviewEmailSentAt))return response('sent');
  const email=fields.email?.stringValue||'';
  if(!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)||email.length>120||email.endsWith('.invalid'))return response('invalid-email');
  const now=Date.now(),attempt=int(fields.reviewEmailAttemptAt),age=now-attempt;
  if(attempt&&age<120000)return response('processing');
  // No automatic resend if the provider's 24h idempotency window may have expired.
  if(attempt&&age>23*3600000)return response('uncertain');
  const patch=async(fields,precondition)=>{
   const params=new URLSearchParams();Object.keys(fields).forEach(k=>params.append('updateMask.fieldPaths',k));if(precondition)params.set('currentDocument.updateTime',precondition);
   return fetch(url+'?'+params,{method:'PATCH',headers,body:JSON.stringify({fields}),signal:timeout()});
  };
  const claim=await patch({reviewEmailAttemptAt:{integerValue:String(attempt||now)}},doc.updateTime);
  if(!claim.ok)return response('processing');
  const payload={from,to:[email],...makeEmail(fields.name?.stringValue)};
  const send=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'catizani-review/'+createHash('sha256').update(uid+'/'+id).digest('hex')},body:JSON.stringify(payload),signal:timeout()});
  if(!send.ok){if([400,401,403,422,429].includes(send.status))await patch({reviewEmailAttemptAt:{integerValue:'0'}});return response('error')}
  const sent=await send.json();
  const saved=await patch({reviewEmailSentAt:{integerValue:String(Date.now())},reviewEmailProviderId:{stringValue:String(sent.id||'').slice(0,120)}});
  return response(saved.ok?'sent':'processing');
 }catch{return response('error',502)}
}
