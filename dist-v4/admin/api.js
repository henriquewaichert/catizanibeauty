const ADMIN_UID=CBAuthSecurity.ADMIN_UID;
const SDK='https://www.gstatic.com/firebasejs/11.10.0/';
const clone=o=>JSON.parse(JSON.stringify(o));
const reserved=b=>CB.reserved(b);
const checkDeposit=b=>{if(CB.confirmed(b)&&Number(b.paidAmount||0)<CB.deposit(b.price))throw Error("Registre pelo menos 50% do valor recebido antes de confirmar.");};
const validToken=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
const tokenKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
const eventKey=async(uid,id)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(uid+'/'+id))),x=>x.toString(16).padStart(2,'0')).join('');
// Nenhuma informação financeira, telefone, e-mail ou endereço entra na assinatura.
const calendarEvent=(b,id)=>{if(!CB.confirmed(b))return null;const date=String(b.date||''),time=String(b.time||''),duration=Math.round(Number(b.duration));if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(CB.minutes(time))||!Number.isInteger(duration)||duration<1||duration>600)return null;return{id,date,time,duration,firstName:String(b.name||'Cliente').trim().split(/\s+/)[0].slice(0,60),service:(Array.isArray(b.services)?b.services.join(' + '):'Maquiagem').slice(0,160),modality:CB.modality(b.modality)||'A definir',updatedAt:Math.trunc(Number.isFinite(Number(b.updatedAt||b.createdAt))?Number(b.updatedAt||b.createdAt):Date.now())};};
const demoKey='cb-admin-v6-demo';
function seed(){
 const now=CB.day(),next=new Date();next.setDate(next.getDate()+1);const tomorrow=CB.day(next);
 const example=(id,uid,name,date,time,status,service,paid=0,source='Site')=>({id,uid,name,date,time,status,services:[service.name],serviceIds:[service.id],duration:service.duration,price:service.price,paidAmount:paid,paymentDate:paid?date:'',paymentMethod:paid?'Pix':'',phone:'31999990000',email:'cliente@exemplo.invalid',notes:'',source,modality:'A definir',createdAt:Date.now()});
 const records=[example('demo1','demo-a','Mariana Alves',now,'10:00','Confirmado',CB.catalog()[0],55),example('demo2','demo-b','Beatriz Lima',now,'14:00','Pendente',CB.catalog()[2]),example('demo3','demo-c','Isabela Rocha',tomorrow,'09:30','Aguardando sinal',CB.catalog()[1],0,'WhatsApp'),example('demo4','demo-d','Camila Souza',now,'16:00','Concluído',CB.catalog()[3],150,'Instagram')];
 return {bookings:records,customers:records.map(b=>({uid:b.uid,name:b.name,phone:''})),services:[],settings:{},payment:{pixKey:'CHAVE-DEMONSTRATIVA',pixHolder:'Samara Catizani de Sá',pixBank:'Mercado Pago (demonstração)'},promotions:[],portfolio:CB.portfolioDefaults.map(p=>({...p})),feedbacks:CB.feedbackDefaults.map(p=>({...p})),reviews:[],content:{initialized:true},entries:[]};
}
function demoApi(onAuth,onChange,onError){
 let data;try{data=JSON.parse(localStorage.getItem(demoKey))||seed()}catch{data=seed()}
 if(!Array.isArray(data.feedbacks))data.feedbacks=[];
 if(!Array.isArray(data.reviews))data.reviews=[];
 if(!data.content?.initialized){data.portfolio=[...data.portfolio,...CB.portfolioDefaults.filter(p=>!data.portfolio.some(x=>x.id===p.id))];data.feedbacks=[...data.feedbacks,...CB.feedbackDefaults.filter(p=>!data.feedbacks.some(x=>x.id===p.id))];data.content={initialized:true};}
 if(!data.payment)data.payment=seed().payment;
 data.bookings=data.bookings.map(b=>b.uid&&b.uid!=='demo'&&b.id.startsWith('demo')?{...b,phone:b.phone||'31999990000',email:b.email||'cliente@exemplo.invalid'}:b);
 try{const pending=JSON.parse(localStorage.getItem('cb-demo-pending')||'[]');for(const b of pending)if(!data.bookings.some(x=>x.id===b.id))data.bookings.push(b);localStorage.removeItem('cb-demo-pending')}catch{}
 let user=null;
 if(typeof window!=='undefined')window.addEventListener('storage',e=>{if(e.key===demoKey&&e.newValue){try{data=JSON.parse(e.newValue);if(user)onChange(clone(data))}catch{}}});
 const publish=()=>{try{localStorage.setItem(demoKey,JSON.stringify(data))}catch{};onChange(clone(data))};
 const up=(key,id,record)=>{const a=data[key],i=a.findIndex(v=>String(v.id??v.uid)===String(id));if(i<0)a.push(record);else a[i]=record;publish()};
 queueMicrotask(()=>onAuth(null));
 return {demo:true,login:async()=>{user={uid:ADMIN_UID,email:'admin@exemplo.invalid'};onAuth(user);publish()},logout:async()=>{user=null;onAuth(null)},reset:async()=>{},save:async(type,id,record)=>up(type,id,{...record,id}),remove:async(type,id)=>{data[type]=data[type].filter(x=>String(x.id)!==String(id));publish()},loadPortfolioPhotos:async id=>data.portfolio.find(x=>x.id===id)?.photos||[],savePortfolio:async(record,photos)=>up('portfolio',record.id,{...record,photos,photoIds:photos.map((_,i)=>'p'+i)}),sendReviewInvite:async()=>({state:'demo'}),saveSettings:async (values,payment)=>{const {address,...publicValues}=values;const oldAddress=data.settings?.address||address||'';data.settings={...publicValues,specialDays:CB.settings(data.settings).specialDays};data.payment={...data.payment,...(oldAddress&&!data.payment?.studioAddress?{studioAddress:oldAddress}:{}),...(payment||{})};publish()},saveSpecialDay:async(date,hours,expected)=>{const next=CB.specialDayChange(data.settings,date,hours,expected);if(data.bookings.some(b=>reserved(b)&&b.date===date&&!CB.within(date,b.time,b.duration,next)))throw Error('Esta alteração conflita com um atendimento reservado. Remarque-o primeiro.');data.settings={...data.settings,specialDays:next.specialDays,blocked:next.blocked};publish()},saveCustomer:async(uid,values)=>up('customers',uid,{...values,uid}),moderateReview:async(uid,id,status)=>{const r=data.reviews.find(x=>x.uid===uid&&x.id===id);if(!r)throw Error('Avaliação não encontrada.');r.status=status;const target='review-'+uid+'-'+id;data.feedbacks=data.feedbacks.filter(p=>p.id!==target);if(status==='Aprovado')data.feedbacks.push({id:target,name:r.name,comment:r.comment,rating:r.rating,order:0,active:true,illustrative:false,source:'customer'});publish()},saveBooking:async b=>{checkDeposit(b);const current=data.bookings.find(x=>x.id===b.id&&x.uid===b.uid);if(current&&b.expectedStatus&&current.status!==b.expectedStatus)throw Error('O status mudou. Reabra o agendamento.');delete b.expectedStatus;if(reserved(b)){if(!CB.within(b.date,b.time,b.duration,CB.settings(data.settings)))throw Error('Horário fora da disponibilidade configurada.');const start=CB.minutes(b.time);if(data.bookings.some(o=>o.id!==b.id&&reserved(o)&&o.date===b.date&&start<CB.minutes(o.time)+o.duration&&start+b.duration>CB.minutes(o.time)))throw Error('Já existe um atendimento reservado nesse horário.')}if(CB.confirmed(b)&&b.modality==='Presencial'&&String(data.payment?.studioAddress||'').trim()){b.studioAddress=String(data.payment.studioAddress);b.studioMaps=CB.mapLink(data.payment,CB.settings(data.settings));}else{b.studioAddress='';b.studioMaps='';}up('bookings',b.id,b)},};
}
export async function createApi(config,onAuth,onChange,onError){
 if(!config)return demoApi(onAuth,onChange,onError);
 const [a,h,f]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
 const app=a.initializeApp(config),auth=h.getAuth(app),db=f.getFirestore(app);
 const col=k=>f.collection(db,k),doc=(...p)=>f.doc(db,...p);
 let data={},unsubs=[];
 const authorized=()=>{if(auth.currentUser?.uid!==ADMIN_UID)throw Error('Acesso administrativo não autorizado.');};
 const subscribe=(ref,key,map)=>unsubs.push(f.onSnapshot(ref,s=>{data[key]=map(s);onChange({...data})},err=>onError('Não foi possível carregar '+key+'. Confira se as regras V6.8 foram publicadas.')));
 await h.setPersistence(auth,h.browserSessionPersistence);
 h.onAuthStateChanged(auth,u=>{
  unsubs.forEach(x=>x());unsubs=[];data={};
  if(!u){onAuth(null);return}
  if(u.uid!==ADMIN_UID){onAuth(null);onError('Esta conta não tem permissão administrativa.');h.signOut(auth).catch(()=>{});return}
  onAuth({uid:u.uid,email:u.email});
  subscribe(f.collectionGroup(db,'requests'),'bookings',s=>s.docs.map(d=>({...d.data(),id:d.id,uid:d.ref.parent.parent.id})));
  subscribe(f.collectionGroup(db,'reviews'),'reviews',s=>s.docs.map(d=>({...d.data(),id:d.id,uid:d.ref.parent.parent.id})));
  subscribe(doc('public','content'),'content',s=>s.exists()?s.data():{});
  subscribe(col('customers'),'customers',s=>s.docs.map(d=>({...d.data(),uid:d.id})));
  for(const key of ['services','promotions','portfolio','feedbacks','entries'])subscribe(col(key),key,s=>s.docs.map(d=>({...d.data(),id:key==='services'?Number(d.id):d.id})));
  subscribe(doc('public','settings'),'settings',s=>s.exists()?s.data():{});
  subscribe(doc('private','payment'),'payment',s=>s.exists()?s.data():{});
  subscribe(doc('private','calendar'),'calendar',s=>s.exists()?s.data():{});
  initializeContent().catch(()=>onError('Não foi possível inicializar as referências do portfólio. Confira as regras V6.8.'));
  syncStudioLocations().catch(()=>onError('Não foi possível atualizar endereços dos agendamentos existentes.'));
 });
 // Referências iniciais com IDs fixos e marcador persistente: excluir não faz reaparecer.
 async function initializeContent(){authorized();const mark=doc('public','content');await f.runTransaction(db,async tx=>{const current=await tx.get(mark);if(current.exists()&&current.data().initialized)return;const seeds=[...CB.portfolioDefaults.map(p=>['portfolio',p]),...CB.feedbackDefaults.map(p=>['feedbacks',p])];const snaps=await Promise.all(seeds.map(([type,p])=>tx.get(doc(type,p.id))));for(let i=0;i<seeds.length;i++){if(!snaps[i].exists()){const [type,p]=seeds[i];tx.set(doc(type,p.id),p);}}tx.set(mark,{initialized:true},{merge:true});});}
 const paidConfirmed=b=>CB.confirmed(b)&&Number(b.paidAmount||0)>=CB.deposit(b.price);
 const studioFor=(b,p,s)=>paidConfirmed(b)&&b.modality==='Presencial'&&String(p.studioAddress||'').trim()?{studioAddress:String(p.studioAddress).trim().slice(0,500),studioMaps:CB.mapLink(p,CB.settings(s))}:{studioAddress:'',studioMaps:''};
 async function syncStudioLocations(){authorized();const p=await f.getDocFromServer(doc('private','payment'));if(!p.exists()||!String(p.data().studioAddress||'').trim())return;const all=await f.getDocsFromServer(f.collectionGroup(db,'requests'));const missing=all.docs.filter(d=>{const b=d.data();return paidConfirmed(b)&&b.modality==='Presencial'&&!b.studioAddress});for(let i=0;i<missing.length;i+=40){await f.runTransaction(db,async tx=>{const [privateSettings,publicSettings,...docs]=await Promise.all([tx.get(doc('private','payment')),tx.get(doc('public','settings')),...missing.slice(i,i+40).map(d=>tx.get(d.ref))]);for(const d of docs){if(!d.exists())continue;const b=d.data();if(paidConfirmed(b)&&b.modality==='Presencial'&&!b.studioAddress){const location=studioFor(b,privateSettings.exists()?privateSettings.data():{},publicSettings.exists()?publicSettings.data():{});if(location.studioAddress)tx.update(d.ref,location);}}});}}
 async function moderateReview(uid,id,status){authorized();if(!['Aprovado','Recusado'].includes(status))throw Error('Decisão inválida.');const ref=doc('customers',uid,'reviews',id),publicId='review-'+await eventKey(uid,id),publicRef=doc('feedbacks',publicId);await f.runTransaction(db,async tx=>{const r=await tx.get(ref);if(!r.exists())throw Error('Avaliação não encontrada.');const v=r.data(),booking=await tx.get(doc('customers',uid,'requests',id));if(status==='Aprovado'&&(!booking.exists()||booking.data().status!=='Concluído'||v.consent!==true))throw Error('Apenas avaliações autorizadas de atendimentos concluídos podem ser publicadas.');tx.update(ref,{status});if(status==='Aprovado')tx.set(publicRef,{id:publicId,name:String(v.name).slice(0,70),comment:String(v.comment).slice(0,1500),rating:Number(v.rating),order:0,active:true,illustrative:false,source:'customer'});else tx.delete(publicRef);});}
 const calendarRef=doc('private','calendar'),eventRef=(token,id)=>doc('calendarSubscriptions',token,'events',id);
 const clearFeed=async token=>{if(!validToken(token))return;const snap=await f.getDocsFromServer(f.collection(db,'calendarSubscriptions',token,'events'));for(let i=0;i<snap.docs.length;i+=350){const batch=f.writeBatch(db);for(const d of snap.docs.slice(i,i+350))batch.delete(d.ref);await batch.commit();}};
 // Ativa primeiro a escrita transacional, depois importa registros existentes e libera a leitura.
 // Se esta operação for interrompida, o mesmo token pode ser retomado sem duplicar eventos.
 const activateCalendar=async (rotate=false)=>{
   authorized();let previous='';
   const token=await f.runTransaction(db,async tx=>{const snap=await tx.get(calendarRef),old=snap.exists()?snap.data():{};if(old.enabled&&validToken(old.token)&&!rotate)return old.token;previous=old.token||'';const next=tokenKey();tx.set(calendarRef,{token:next,enabled:true,ready:false,createdAt:Date.now()});return next});
   const snap=await f.getDocsFromServer(f.collectionGroup(db,'requests'));
   const targets=await Promise.all(snap.docs.filter(d=>CB.confirmed(d.data())).map(async d=>({ref:d.ref,id:await eventKey(d.ref.parent.parent.id,d.id)})));
   for(let i=0;i<targets.length;i+=50){const group=targets.slice(i,i+50);await f.runTransaction(db,async tx=>{const cfg=await tx.get(calendarRef);if(!cfg.exists()||cfg.data().token!==token||!cfg.data().enabled)throw Error('A assinatura foi alterada. Tente novamente.');const latest=await Promise.all(group.map(x=>tx.get(x.ref)));for(let j=0;j<group.length;j++){const e=latest[j].exists()?calendarEvent(latest[j].data(),group[j].id):null;if(e)tx.set(eventRef(token,group[j].id),e);else tx.delete(eventRef(token,group[j].id));}});}
   await f.runTransaction(db,async tx=>{const cfg=await tx.get(calendarRef);if(!cfg.exists()||cfg.data().token!==token||!cfg.data().enabled)throw Error('A assinatura foi alterada. Tente novamente.');tx.update(calendarRef,{ready:true});});
   if(previous&&previous!==token)try{await clearFeed(previous)}catch{/* acesso antigo já revogado */}
   return token;
 };
 const deactivateCalendar=async()=>{authorized();const token=await f.runTransaction(db,async tx=>{const snap=await tx.get(calendarRef),old=snap.exists()?snap.data():{};tx.set(calendarRef,{enabled:false,ready:false,token:''});return old.token;});if(token)try{await clearFeed(token)}catch{/* regras já revogaram o acesso */}};
 return {demo:false,activateCalendar,deactivateCalendar,moderateReview,syncStudioLocations,login:(email,pw)=>CBAuthSecurity.login(()=>h.signInWithEmailAndPassword(auth,email,pw)),logout:()=>h.signOut(auth),reset:email=>CBAuthSecurity.reset(()=>h.sendPasswordResetEmail(auth,email)),
  loadPortfolioPhotos:async id=>{authorized();const [parent,children]=await Promise.all([f.getDocFromServer(doc('portfolio',id)),f.getDocsFromServer(f.collection(db,'portfolio',id,'photos'))]);const byId=new Map(children.docs.map(d=>[d.id,d.data().photo]));return (parent.data()?.photoIds||[]).map(id=>byId.get(id)).filter(v=>CB.galleryPhoto(v));},
  savePortfolio:async(record,photos)=>{authorized();if(photos.length>7||!CB.galleryPhoto(record.photo)||photos.some(p=>!CB.galleryPhoto(p)))throw Error('Confira as fotos do álbum (máximo 8).');const id=record.id,ref=doc('portfolio',id),children=await f.getDocsFromServer(f.collection(db,'portfolio',id,'photos')),batch=f.writeBatch(db);const photoIds=photos.map((_,i)=>'p'+(i+1));for(const d of children.docs)if(!photoIds.includes(d.id))batch.delete(d.ref);for(let i=0;i<photos.length;i++)batch.set(doc('portfolio',id,'photos',photoIds[i]),{photo:photos[i]});batch.set(ref,{...record,photoIds});await batch.commit();},
  sendReviewInvite:async(uid,id)=>{authorized();try{const token=await auth.currentUser.getIdToken();const response=await fetch('/.netlify/functions/review-invite',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({uid,id})});const result=await response.json();return {state:result.state||'error'};}catch{return {state:'error'}}},
  save:async(type,id,record)=>{authorized();if(!['services','promotions','portfolio','feedbacks','entries'].includes(type))throw Error('Coleção inválida.');await f.setDoc(doc(type,String(id)),record)},
  remove:async(type,id)=>{authorized();if(!['promotions','portfolio','feedbacks','entries'].includes(type))throw Error('Não permitido.');if(type==='portfolio'){const children=await f.getDocsFromServer(f.collection(db,'portfolio',String(id),'photos')),batch=f.writeBatch(db);for(const child of children.docs)batch.delete(child.ref);batch.delete(doc(type,String(id)));await batch.commit()}else await f.deleteDoc(doc(type,String(id)))},
  saveSettings:async (v,payment)=>{authorized();const {address,...publicValues}=v,publicRef=doc('public','settings'),privateRef=doc('private','payment');await f.runTransaction(db,async tx=>{const [old,pr]=await Promise.all([tx.get(publicRef),tx.get(privateRef)]),oldAddress=String(old.exists()?old.data().address||'':address||'').trim(),privateValues=pr.exists()?pr.data():{};const migration=oldAddress&&!privateValues.studioAddress?{studioAddress:oldAddress}:{};tx.set(publicRef,{...publicValues,specialDays:CB.settings(old.exists()?old.data():{}).specialDays});if(payment||Object.keys(migration).length)tx.set(privateRef,{...migration,...(payment||{})},{merge:true})});if(payment)try{await syncStudioLocations()}catch{onError('Configurações salvas. Não foi possível atualizar os endereços anteriores.')}},
  saveSpecialDay:async(date,hours,expected)=>{authorized();if(!CB.isDate(date))throw Error('Selecione uma data válida.');const ref=doc('public','settings'),dayRef=doc('scheduleDays',date);await f.runTransaction(db,async tx=>{const [old,slots]=await Promise.all([tx.get(ref),tx.get(dayRef)]),next=CB.specialDayChange(old.exists()?old.data():{},date,hours,expected),reservedSlots=slots.exists()?slots.data().intervals||[]:[];if(reservedSlots.some(i=>!CB.within(date,CB.time(i.start),i.end-i.start,next)))throw Error('Esta alteração conflita com um atendimento reservado. Remarque-o primeiro.');const patch={specialDays:next.specialDays,blocked:next.blocked};if(old.exists())tx.update(ref,patch);else tx.set(ref,patch);})},
  saveCustomer:async(uid,v)=>{authorized();await f.setDoc(doc('customers',uid),v,{merge:true})},
  saveBooking:async b=>{
   authorized();checkDeposit(b);const {uid,...value}=b,ref=doc('customers',uid,'requests',b.id),slotId=await eventKey(uid,b.id);
   await f.runTransaction(db,async tx=>{
    const current=await tx.get(ref),old=current.exists()?current.data():null;
    if(old&&b.expectedStatus&&old.status!==b.expectedStatus)throw Error('O status mudou. Reabra o agendamento antes de salvar.');
    delete value.expectedStatus;
    // Preserve delivery tracking even if the editor was opened before the request.
    for(const key of ['reviewEmailSentAt','reviewEmailAttemptAt','reviewEmailProviderId']){delete value[key];if(old&&Object.hasOwn(old,key))value[key]=old[key];}
    const days=[...new Set([reserved(old)?old.date:null,reserved(b)?b.date:null].filter(Boolean))];
    const snapshots=[];for(const date of days)snapshots.push(await tx.get(doc('scheduleDays',date)));
    const setting=reserved(b)?await tx.get(doc('public','settings')):null;
    const calendar=CB.confirmed(b)||CB.confirmed(old)?await tx.get(calendarRef):null;
    const studio=paidConfirmed(b)&&b.modality==='Presencial'?await tx.get(doc('private','payment')):null;
    if(reserved(b)&&!CB.within(b.date,b.time,b.duration,CB.settings(setting?.exists()?setting.data():{})))throw Error('Horário fora da disponibilidade configurada.');
    for(let i=0;i<days.length;i++){const date=days[i],oldSlots=snapshots[i].exists()?snapshots[i].data().intervals||[]:[],intervals=oldSlots.filter(s=>s.id!==slotId);
      if(reserved(b)&&b.date===date){const start=CB.minutes(b.time),end=start+b.duration;if(CB.overlaps(intervals,slotId,start,end))throw Error('Já existe um atendimento reservado nesse horário.');intervals.push({id:slotId,start,end})}
      tx.set(doc('scheduleDays',date),{intervals});
    }
    Object.assign(value,studioFor(b,studio?.exists()?studio.data():{},setting?.exists()?setting.data():{}));
    if(b.modality!=='Domiciliar')value.domicileAddress='';
    tx.set(ref,value);
    const cal=calendar?.exists()?calendar.data():{};if(cal.enabled&&validToken(cal.token)){const projection=calendarEvent(b,slotId);if(projection)tx.set(eventRef(cal.token,slotId),projection);else tx.delete(eventRef(cal.token,slotId));}
   });
  }};
}
