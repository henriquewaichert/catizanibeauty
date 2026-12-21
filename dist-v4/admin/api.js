const ADMIN_UID='EiNig0MQdaSJaj9MQIni9c777cB2';
const SDK='https://www.gstatic.com/firebasejs/11.10.0/';
const clone=o=>JSON.parse(JSON.stringify(o));
const reserved=b=>CB.reserved(b);
const checkDeposit=b=>{if(CB.confirmed(b)&&Number(b.paidAmount||0)<CB.deposit(b.price))throw Error("Registre pelo menos 50% do valor recebido antes de confirmar.");};
const demoKey='cb-admin-v6-demo';
function seed(){
 const now=CB.day(),next=new Date();next.setDate(next.getDate()+1);const tomorrow=CB.day(next);
 const example=(id,uid,name,date,time,status,service,paid=0,source='Site')=>({id,uid,name,date,time,status,services:[service.name],serviceIds:[service.id],duration:service.duration,price:service.price,paidAmount:paid,paymentDate:paid?date:'',paymentMethod:paid?'Pix':'',phone:'31999990000',email:'cliente@exemplo.invalid',notes:'',source,modality:'A definir',createdAt:Date.now()});
 const records=[example('demo1','demo-a','Mariana Alves',now,'10:00','Confirmado',CB.catalog()[0],55),example('demo2','demo-b','Beatriz Lima',now,'14:00','Pendente',CB.catalog()[2]),example('demo3','demo-c','Isabela Rocha',tomorrow,'09:30','Aguardando sinal',CB.catalog()[1],0,'WhatsApp'),example('demo4','demo-d','Camila Souza',now,'16:00','Concluído',CB.catalog()[3],150,'Instagram')];
 return {bookings:records,customers:records.map(b=>({uid:b.uid,name:b.name,phone:''})),services:[],settings:{},payment:{pixKey:'CHAVE-DEMONSTRATIVA',pixHolder:'Samara Catizani de Sá',pixBank:'Mercado Pago (demonstração)'},promotions:[],portfolio:[],entries:[]};
}
function demoApi(onAuth,onChange,onError){
 let data;try{data=JSON.parse(localStorage.getItem(demoKey))||seed()}catch{data=seed()}
 if(!data.payment)data.payment=seed().payment;
 data.bookings=data.bookings.map(b=>b.uid&&b.uid!=='demo'&&b.id.startsWith('demo')?{...b,phone:b.phone||'31999990000',email:b.email||'cliente@exemplo.invalid'}:b);
 try{const pending=JSON.parse(localStorage.getItem('cb-demo-pending')||'[]');for(const b of pending)if(!data.bookings.some(x=>x.id===b.id))data.bookings.push(b);localStorage.removeItem('cb-demo-pending')}catch{}
 let user=null;
 if(typeof window!=='undefined')window.addEventListener('storage',e=>{if(e.key===demoKey&&e.newValue){try{data=JSON.parse(e.newValue);if(user)onChange(clone(data))}catch{}}});
 const publish=()=>{try{localStorage.setItem(demoKey,JSON.stringify(data))}catch{};onChange(clone(data))};
 const up=(key,id,record)=>{const a=data[key],i=a.findIndex(v=>String(v.id??v.uid)===String(id));if(i<0)a.push(record);else a[i]=record;publish()};
 queueMicrotask(()=>onAuth(null));
 return {demo:true,login:async()=>{user={uid:ADMIN_UID,email:'catzanis@gmail.com'};onAuth(user);publish()},logout:async()=>{user=null;onAuth(null)},reset:async()=>{},save:async(type,id,record)=>up(type,id,{...record,id}),remove:async(type,id)=>{data[type]=data[type].filter(x=>String(x.id)!==String(id));publish()},saveSettings:async (values,payment)=>{const {address,...publicValues}=values;const oldAddress=data.settings?.address||address||'';data.settings=publicValues;data.payment={...data.payment,...(oldAddress&&!data.payment?.studioAddress?{studioAddress:oldAddress}:{}),...(payment||{})};publish()},saveCustomer:async(uid,values)=>up('customers',uid,{...values,uid}),saveBooking:async b=>{checkDeposit(b);const current=data.bookings.find(x=>x.id===b.id&&x.uid===b.uid);if(current&&b.expectedStatus&&current.status!==b.expectedStatus)throw Error('O status mudou. Reabra o agendamento.');delete b.expectedStatus;if(reserved(b)){if(!CB.within(b.date,b.time,b.duration,CB.settings(data.settings)))throw Error('Horário fora da disponibilidade configurada.');const start=CB.minutes(b.time);if(data.bookings.some(o=>o.id!==b.id&&reserved(o)&&o.date===b.date&&start<CB.minutes(o.time)+o.duration&&start+b.duration>CB.minutes(o.time)))throw Error('Já existe um atendimento reservado nesse horário.')}up('bookings',b.id,b)},};
}
export async function createApi(config,onAuth,onChange,onError){
 if(!config)return demoApi(onAuth,onChange,onError);
 const [a,h,f]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
 const app=a.initializeApp(config),auth=h.getAuth(app),db=f.getFirestore(app);
 const col=k=>f.collection(db,k),doc=(...p)=>f.doc(db,...p);
 let data={},unsubs=[];
 const authorized=()=>{if(auth.currentUser?.uid!==ADMIN_UID)throw Error('Acesso administrativo não autorizado.');};
 const subscribe=(ref,key,map)=>unsubs.push(f.onSnapshot(ref,s=>{data[key]=map(s);onChange({...data})},err=>onError('Não foi possível carregar '+key+'. Confira se as regras V6.1 foram publicadas.')));
 await h.setPersistence(auth,h.browserSessionPersistence);
 h.onAuthStateChanged(auth,u=>{
  unsubs.forEach(x=>x());unsubs=[];data={};
  if(!u){onAuth(null);return}
  if(u.uid!==ADMIN_UID){onAuth(null);onError('Esta conta não tem permissão administrativa.');h.signOut(auth).catch(()=>{});return}
  onAuth({uid:u.uid,email:u.email});
  subscribe(f.collectionGroup(db,'requests'),'bookings',s=>s.docs.map(d=>({...d.data(),id:d.id,uid:d.ref.parent.parent.id})));
  subscribe(col('customers'),'customers',s=>s.docs.map(d=>({...d.data(),uid:d.id})));
  for(const key of ['services','promotions','portfolio','entries'])subscribe(col(key),key,s=>s.docs.map(d=>({...d.data(),id:key==='services'?Number(d.id):d.id})));
  subscribe(doc('public','settings'),'settings',s=>s.exists()?s.data():{});
  subscribe(doc('private','payment'),'payment',s=>s.exists()?s.data():{});
 });
 return {demo:false,login:(email,pw)=>h.signInWithEmailAndPassword(auth,email,pw),logout:()=>h.signOut(auth),reset:email=>h.sendPasswordResetEmail(auth,email),
  save:async(type,id,record)=>{authorized();if(!['services','promotions','portfolio','entries'].includes(type))throw Error('Coleção inválida.');await f.setDoc(doc(type,String(id)),record)},
  remove:async(type,id)=>{authorized();if(!['promotions','portfolio','entries'].includes(type))throw Error('Não permitido.');await f.deleteDoc(doc(type,String(id)))},
  saveSettings:async (v,payment)=>{authorized();const {address,...publicValues}=v,publicRef=doc('public','settings'),privateRef=doc('private','payment');await f.runTransaction(db,async tx=>{const [old,pr]=await Promise.all([tx.get(publicRef),tx.get(privateRef)]),oldAddress=String(old.exists()?old.data().address||'':address||'').trim(),privateValues=pr.exists()?pr.data():{};const migration=oldAddress&&!privateValues.studioAddress?{studioAddress:oldAddress}:{};tx.set(publicRef,publicValues);if(payment||Object.keys(migration).length)tx.set(privateRef,{...migration,...(payment||{})},{merge:true})})},
  saveCustomer:async(uid,v)=>{authorized();await f.setDoc(doc('customers',uid),v,{merge:true})},
  saveBooking:async b=>{
   authorized();checkDeposit(b);const {uid,...value}=b,ref=doc('customers',uid,'requests',b.id),slotId=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(uid+'/'+b.id))),x=>x.toString(16).padStart(2,'0')).join('');
   await f.runTransaction(db,async tx=>{
    const current=await tx.get(ref),old=current.exists()?current.data():null;
    if(old&&b.expectedStatus&&old.status!==b.expectedStatus)throw Error('O status mudou. Reabra o agendamento antes de salvar.');
    delete value.expectedStatus;
    const days=[...new Set([reserved(old)?old.date:null,reserved(b)?b.date:null].filter(Boolean))];
    const snapshots=[];for(const date of days)snapshots.push(await tx.get(doc('scheduleDays',date)));
    const setting=reserved(b)?await tx.get(doc('public','settings')):null;
    if(reserved(b)&&!CB.within(b.date,b.time,b.duration,CB.settings(setting?.exists()?setting.data():{})))throw Error('Horário fora da disponibilidade configurada.');
    for(let i=0;i<days.length;i++){const date=days[i],oldSlots=snapshots[i].exists()?snapshots[i].data().intervals||[]:[],intervals=oldSlots.filter(s=>s.id!==slotId);
      if(reserved(b)&&b.date===date){const start=CB.minutes(b.time),end=start+b.duration;if(CB.overlaps(intervals,slotId,start,end))throw Error('Já existe um atendimento reservado nesse horário.');intervals.push({id:slotId,start,end})}
      tx.set(doc('scheduleDays',date),{intervals});
    }
    tx.set(ref,value);
   });
  }};
}
