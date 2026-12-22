// Proteção de interface compartilhada pelo site e pelo painel.
// O Firebase Auth continua sendo a proteção real do servidor.
(function(g){
  'use strict';
  const ADMIN_UID='EiNig0MQdaSJaj9MQIni9c777cB2';
  const KEY='cb-auth-guard-v1', WINDOW=15*60*1000, MAX=5, RESET_WAIT=60*1000;
  let memory={attempts:0,firstAt:0,blockedUntil:0,resetUntil:0}, loginBusy=false, resetBusy=false;
  function read(){
    try { const stored=JSON.parse(g.localStorage.getItem(KEY)||'null'); if(stored&&typeof stored==='object')memory={attempts:Math.max(0,Number(stored.attempts)||0),firstAt:Number(stored.firstAt)||0,blockedUntil:Number(stored.blockedUntil)||0,resetUntil:Number(stored.resetUntil)||0}; } catch{}
    if(memory.blockedUntil<=Date.now()&&Date.now()-memory.firstAt>=WINDOW){memory.attempts=0;memory.firstAt=0;memory.blockedUntil=0;}
    return {...memory};
  }
  function write(s){memory={...s};try{g.localStorage.setItem(KEY,JSON.stringify(memory))}catch{}}
  const error=(message)=>Object.assign(new Error(message),{code:'cb/auth-guard'});
  const waitMessage=ms=>'Muitas tentativas. Tente novamente em '+Math.max(1,Math.ceil(ms/60000))+' min.';
  const remaining=()=>Math.max(0,read().blockedUntil-Date.now());
  const credentialErrors=new Set(['auth/invalid-credential','auth/invalid-login-credentials','auth/wrong-password','auth/user-not-found','auth/user-disabled','auth/invalid-email','auth/email-already-in-use','auth/weak-password','auth/password-does-not-meet-requirements']);
  async function login(action){
    if(loginBusy)throw error('Aguarde a tentativa de acesso em andamento.');
    const wait=remaining();if(wait)throw error(waitMessage(wait));
    loginBusy=true;
    try{
      const value=await action(),s=read();write({...s,attempts:0,firstAt:0,blockedUntil:0});return value;
    }catch(e){
      const now=Date.now(),s=read();
      if(e?.code==='auth/too-many-requests'){s.blockedUntil=now+WINDOW;write(s);throw error(waitMessage(WINDOW))}
      if(credentialErrors.has(e?.code)){
        if(!s.firstAt||now-s.firstAt>=WINDOW){s.firstAt=now;s.attempts=0;}
        s.attempts++;
        if(s.attempts>=MAX){s.blockedUntil=now+WINDOW;write(s);throw error(waitMessage(WINDOW))}
        write(s);
        throw error('Não foi possível acessar a conta. Confira os dados e tente novamente. Restam '+(MAX-s.attempts)+' tentativa(s).');
      }
      throw error('Não foi possível acessar a conta. Confira os dados e a conexão.');
    }finally{loginBusy=false}
  }
  async function reset(action){
    const now=Date.now(),s=read();if(resetBusy||s.resetUntil>now)throw error('Aguarde antes de solicitar outro e-mail de recuperação.');
    resetBusy=true;write({...s,resetUntil:now+RESET_WAIT});
    try{await action()}catch(e){if(!['auth/user-not-found','auth/user-disabled'].includes(e?.code))throw error(e?.code==='auth/too-many-requests'?'Muitas solicitações. Tente novamente mais tarde.':'Não foi possível solicitar a recuperação. Verifique a conexão e tente novamente.')}finally{resetBusy=false}
  }
  const message=(e,fallback)=>e?.code==='cb/auth-guard'?e.message:fallback;
  g.CBAuthSecurity=Object.freeze({ADMIN_UID,isAdmin:u=>!!u&&u.uid===ADMIN_UID,login,reset,remaining,message});
})(globalThis);
