// O SDK modular é carregado apenas quando há um projeto Firebase configurado.
const SDK='https://www.gstatic.com/firebasejs/11.10.0/';
export async function connect(config,{onUser,onData,onError,onPublic}){
  const [appSdk,authSdk,dbSdk]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
  const app=appSdk.initializeApp(config),auth=authSdk.getAuth(app),db=dbSdk.getFirestore(app);
  const userRef=uid=>dbSdk.doc(db,'customers',uid), requestsRef=uid=>dbSdk.collection(db,'customers',uid,'requests');
  const current=()=>{if(!auth.currentUser)throw new Error('Sessão necessária.');return auth.currentUser.uid;};
  // Dados públicos sem PII. Não dependem de sessão de cliente.
  if(onPublic){
    const listen=(ref,key,map)=>dbSdk.onSnapshot(ref,s=>onPublic(key,map(s)),()=>onPublic('unavailable',true));
    for(const key of ['services','promotions','portfolio','feedbacks'])listen(['portfolio','feedbacks'].includes(key)?dbSdk.query(dbSdk.collection(db,key),dbSdk.where('active','==',true)):dbSdk.collection(db,key),key,s=>s.docs.map(d=>({...d.data(),id:key==='services'?Number(d.id):d.id})));
    listen(dbSdk.doc(db,'public','settings'),'settings',s=>s.exists()?s.data():{});
    listen(dbSdk.doc(db,'public','content'),'content',s=>s.exists()?s.data():{});
    listen(dbSdk.collection(db,'scheduleDays'),'scheduleDays',s=>Object.fromEntries(s.docs.map(d=>[d.id,d.data().intervals||[]])));
  }
  let unsubscribe=[], profile={name:'',phone:''}, bookings=[], reviews=[], bookingsReady=false;
  function clear(){unsubscribe.forEach(f=>f());unsubscribe=[];profile={name:'',phone:''};bookings=[];reviews=[];bookingsReady=false;}
  await authSdk.setPersistence(auth,authSdk.browserSessionPersistence);
  authSdk.onAuthStateChanged(auth,u=>{
    clear();
    if(!u){onUser(null);return}
    onUser({uid:u.uid,name:u.displayName||'',email:u.email||''});
    unsubscribe.push(dbSdk.onSnapshot(userRef(u.uid),snap=>{profile=snap.exists()?snap.data():{name:u.displayName||'',phone:''};onData(bookings,profile,bookingsReady,reviews)},onError));
    unsubscribe.push(dbSdk.onSnapshot(dbSdk.query(requestsRef(u.uid),dbSdk.orderBy('createdAt','asc')),snap=>{bookings=snap.docs.map(d=>({...d.data(),id:d.id}));bookingsReady=true;onData(bookings,profile,bookingsReady,reviews)},onError));
    unsubscribe.push(dbSdk.onSnapshot(dbSdk.collection(db,'customers',u.uid,'reviews'),snap=>{reviews=snap.docs.map(d=>({...d.data(),id:d.id}));onData(bookings,profile,bookingsReady,reviews)},onError));
  });
  return{
    login:(email,password,register)=>register?authSdk.createUserWithEmailAndPassword(auth,email,password):authSdk.signInWithEmailAndPassword(auth,email,password),
    reset:email=>authSdk.sendPasswordResetEmail(auth,email),
    logout:()=>authSdk.signOut(auth),
    saveProfile:data=>dbSdk.setDoc(userRef(current()),data,{merge:true}),
    createRequest:async request=>{const uid=current(), batch=dbSdk.writeBatch(db);batch.set(dbSdk.doc(requestsRef(uid),request.id),{...request,status:'Pendente'});batch.set(userRef(uid),{name:request.name,phone:request.phone,email:request.email},{merge:true});await batch.commit();},
    submitReview:(id,review)=>dbSdk.setDoc(dbSdk.doc(db,'customers',current(),'reviews',id),review),
    cancel:id=>dbSdk.updateDoc(dbSdk.doc(requestsRef(current()),id),{status:'Cancelado'})
  }
}
