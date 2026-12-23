// O SDK modular é carregado apenas quando há um projeto Firebase configurado.
const SDK='https://www.gstatic.com/firebasejs/11.10.0/';
export async function connect(config,{onUser,onData,onError,onPublic}){
  const [appSdk,authSdk,dbSdk]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
  const app=appSdk.initializeApp(config),auth=authSdk.getAuth(app),db=dbSdk.getFirestore(app);
  const userRef=uid=>dbSdk.doc(db,'customers',uid), privateRef=uid=>dbSdk.doc(db,'customers',uid,'private','profile'), requestsRef=uid=>dbSdk.collection(db,'customers',uid,'requests');
  const current=()=>{if(!auth.currentUser)throw new Error('Sessão necessária.');return auth.currentUser.uid;};
  // Dados públicos sem PII. Não dependem de sessão de cliente.
  if(onPublic){
    const listen=(ref,key,map)=>dbSdk.onSnapshot(ref,s=>onPublic(key,map(s)),()=>onPublic('unavailable',true));
    for(const key of ['services','promotions','feedbacks'])listen(['feedbacks'].includes(key)?dbSdk.query(dbSdk.collection(db,key),dbSdk.where('active','==',true)):dbSdk.collection(db,key),key,s=>s.docs.map(d=>({...d.data(),id:key==='services'?Number(d.id):d.id})));
    // Load album covers immediately and the additional photos as separate authorised documents.
    let albumGeneration=0;
    dbSdk.onSnapshot(dbSdk.query(dbSdk.collection(db,'portfolio'),dbSdk.where('active','==',true)),snap=>{
      const generation=++albumGeneration,albums=snap.docs.map(d=>({...d.data(),id:d.id}));
      onPublic('portfolio',albums);
      Promise.all(albums.map(async album=>{if(!Array.isArray(album.photoIds)||!album.photoIds.length)return album;try{const children=await dbSdk.getDocs(dbSdk.collection(db,'portfolio',album.id,'photos'));const map=new Map(children.docs.map(d=>[d.id,d.data().photo]));return {...album,photos:album.photoIds.map(id=>map.get(id)).filter(v=>CB.galleryPhoto(v))}}catch{return album}})).then(full=>{if(generation===albumGeneration)onPublic('portfolio',full)});
    },()=>onPublic('unavailable',true));
    listen(dbSdk.doc(db,'public','settings'),'settings',s=>s.exists()?s.data():{});
    listen(dbSdk.doc(db,'public','content'),'content',s=>s.exists()?s.data():{});
    listen(dbSdk.collection(db,'scheduleDays'),'scheduleDays',s=>Object.fromEntries(s.docs.map(d=>[d.id,d.data().intervals||[]])));
  }
  let unsubscribe=[], generation=0, profile={name:'',phone:''}, privateProfile={cpf:'',address:''}, bookings=[], reviews=[], bookingsReady=false, profileLoaded=false, privateLoaded=false;
  function clear(){generation++;unsubscribe.forEach(f=>f());unsubscribe=[];profile={name:'',phone:''};privateProfile={cpf:'',address:''};bookings=[];reviews=[];bookingsReady=false;profileLoaded=false;privateLoaded=false;}
  await authSdk.setPersistence(auth,authSdk.browserSessionPersistence);
  authSdk.onAuthStateChanged(auth,u=>{
    clear();
    if(!u){onUser(null);return}
    const token=generation;
    onUser({uid:u.uid,name:u.displayName||'',email:u.email||''});
    // A conta administrativa não carrega dados de clientes pelo site público.
    if(CBAuthSecurity.isAdmin(u)){onData([],{},true,[],true);return}
    const live=()=>token===generation&&auth.currentUser?.uid===u.uid;
    const publish=()=>{if(live())onData(bookings,{...profile,...privateProfile},bookingsReady,reviews,profileLoaded&&privateLoaded)};
    const watch=(ref,apply)=>unsubscribe.push(dbSdk.onSnapshot(ref,snap=>{if(!live())return;apply(snap);publish()},()=>{if(live())onError()}));
    watch(userRef(u.uid),snap=>{const v=snap.exists()?snap.data():{};profile={name:v.name||u.displayName||'',phone:v.phone||'',email:u.email||''};profileLoaded=true});
    watch(privateRef(u.uid),snap=>{const v=snap.exists()?snap.data():{};privateProfile={cpf:v.cpf||'',address:v.address||''};privateLoaded=true});
    watch(dbSdk.query(requestsRef(u.uid),dbSdk.orderBy('createdAt','asc')),snap=>{bookings=snap.docs.map(d=>({...d.data(),id:d.id}));bookingsReady=true});
    watch(dbSdk.collection(db,'customers',u.uid,'reviews'),snap=>{reviews=snap.docs.map(d=>({...d.data(),id:d.id}))});
  });
  return{
    login:(email,password,register)=>CBAuthSecurity.login(()=>register?authSdk.createUserWithEmailAndPassword(auth,email,password):authSdk.signInWithEmailAndPassword(auth,email,password)),
    reset:email=>CBAuthSecurity.reset(()=>authSdk.sendPasswordResetEmail(auth,email)),
    logout:()=>authSdk.signOut(auth),
    saveProfile:async data=>{const uid=current(),batch=dbSdk.writeBatch(db);batch.set(userRef(uid),{name:data.name,phone:data.phone,email:auth.currentUser.email||''},{merge:true});batch.set(privateRef(uid),{cpf:data.cpf,address:data.address});await batch.commit()},
    createRequest:async request=>{const uid=current(), batch=dbSdk.writeBatch(db);batch.set(dbSdk.doc(requestsRef(uid),request.id),{...request,status:'Pendente'});batch.set(userRef(uid),{name:request.name,phone:request.phone,email:request.email},{merge:true});await batch.commit();},
    submitReview:(id,review)=>dbSdk.setDoc(dbSdk.doc(db,'customers',current(),'reviews',id),review),
    cancel:id=>dbSdk.updateDoc(dbSdk.doc(requestsRef(current()),id),{status:'Cancelado'})
  }
}
