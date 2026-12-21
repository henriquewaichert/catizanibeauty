// O SDK modular é carregado apenas quando há um projeto Firebase configurado.
const SDK='https://www.gstatic.com/firebasejs/11.10.0/';
export async function connect(config,{onUser,onData,onError}){
  const [appSdk,authSdk,dbSdk]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
  const app=appSdk.initializeApp(config),auth=authSdk.getAuth(app),db=dbSdk.getFirestore(app);
  const userRef=uid=>dbSdk.doc(db,'customers',uid), requestsRef=uid=>dbSdk.collection(db,'customers',uid,'requests');
  const current=()=>{if(!auth.currentUser)throw new Error('Sessão necessária.');return auth.currentUser.uid;};
  let unsubscribe=[], profile={name:'',phone:''}, bookings=[];
  function clear(){unsubscribe.forEach(f=>f());unsubscribe=[];profile={name:'',phone:''};bookings=[];}
  await authSdk.setPersistence(auth,authSdk.browserSessionPersistence);
  authSdk.onAuthStateChanged(auth,u=>{
    clear();
    if(!u){onUser(null);return}
    onUser({uid:u.uid,name:u.displayName||'',email:u.email||''});
    unsubscribe.push(dbSdk.onSnapshot(userRef(u.uid),snap=>{profile=snap.exists()?snap.data():{name:u.displayName||'',phone:''};onData(bookings,profile)},onError));
    unsubscribe.push(dbSdk.onSnapshot(dbSdk.query(requestsRef(u.uid),dbSdk.orderBy('createdAt','asc')),snap=>{bookings=snap.docs.map(d=>({...d.data(),id:d.id}));onData(bookings,profile)},onError));
  });
  return{
    login:(email,password,register)=>register?authSdk.createUserWithEmailAndPassword(auth,email,password):authSdk.signInWithEmailAndPassword(auth,email,password),
    reset:email=>authSdk.sendPasswordResetEmail(auth,email),
    logout:()=>authSdk.signOut(auth),
    saveProfile:data=>dbSdk.setDoc(userRef(current()),data,{merge:true}),
    createRequest:request=>dbSdk.setDoc(dbSdk.doc(requestsRef(current()),request.id),{...request,status:'Pendente'}),
    cancel:id=>dbSdk.updateDoc(dbSdk.doc(requestsRef(current()),id),{status:'Cancelado'})
  }
}
