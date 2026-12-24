import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';

const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const business=read('../dist-v4/business.js'),app=read('../dist-v4/app.js');
const css=read('../dist-v4/style.css');
const source=app.slice(0,app.lastIndexOf('\nrender();if(DEMO)'));
function create({blocked=false,demo=false,policy=true}={}){
 const listeners={},events=[],memory=new Map(),toastNode={textContent:'',classList:{add(){},remove(){}}};
 const dummy={addEventListener(){},querySelector(){return null},querySelectorAll(){return []},open:false,innerHTML:''};
 const submit={disabled:false};
 const form={id:'booking-form',querySelector:()=>submit,fields:{name:'Cliente Teste',email:'teste@example.invalid',phone:'31999990000',modality:'Presencial',preferredPayment:'Pix',notes:'',...(policy?{policyRead:'on'}:{})}};
 const document={
  getElementById:id=>id==='booking-form'?form:id==='coupon-field'?{value:''}:id==='toast'?toastNode:dummy,
  querySelector:()=>dummy,querySelectorAll:()=>[],addEventListener:(name,fn)=>listeners[name]=fn,
 };
 const storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)};
 const tab={closed:false,opener:{},document:{body:{style:{}}},close(){this.closed=true;events.push('close')},location:{replace(url){events.push('redirect');this.url=url}}};
 const location={hash:'#agenda',assign(){throw Error('Main window navigation is forbidden')},replace(){throw Error('Main window navigation is forbidden')}};
 let resolveSave,rejectSave;
 const window={CB_FIREBASE_CONFIG:demo?null:{projectId:'test'},matchMedia:()=>({matches:false}),addEventListener(){},scrollTo(){},open(url,target){events.push('open');assert.equal(url,'about:blank');assert.equal(target,'_blank');return blocked?null:tab;},location};
 const ctx=vm.createContext({console,URL,URLSearchParams,Date,Math,crypto:webcrypto,document,location,window,sessionStorage:storage,localStorage:storage,FormData:class{constructor(f){this.data=f.fields}get(k){return this.data[k]??null}has(k){return Object.hasOwn(this.data,k)}},setTimeout(){},clearTimeout(){},setInterval(){},mockSave(request){events.push('save');ctx.saved=request;return new Promise((yes,no)=>{resolveSave=yes;rejectSave=no})}});
 const run=s=>vm.runInContext(s,ctx);
 run(business);run(source);
 const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+7);
 ctx.date=run('CB.day('+tomorrow.getTime()+')');
 run(`user={uid:'test-uid',name:'Cliente Teste',email:'teste@example.invalid'};authReady=true;bookingsReady=true;profileReady=true;cart=[101];selectedDate=date;selectedTime='10:00';stage=2;page='agenda';agendaMode='new';business=CB.settings({days:[0,1,2,3,4,5,6],start:'09:00',end:'18:00',breakStart:'',breakEnd:'',advance:0});backend={createRequest:mockSave};render=()=>{document.getElementById('app').innerHTML=agenda()};`);
 return {ctx,run,events,tab,submit,toastNode,html:()=>dummy.innerHTML,start:()=>listeners.submit({target:form,preventDefault(){}}),resolve:()=>resolveSave(),reject:()=>rejectSave(Error('test write failure'))};
}
const service=create();
const catalog=service.run('CB.catalog([])');
assert.equal(catalog.find(s=>s.id===101).img,'social');
assert.equal(catalog.find(s=>s.id===106).img,'editorial');
assert.equal(new Set(catalog.map(s=>s.img)).size,catalog.length);
assert.equal(service.run("CB.catalog([{id:101,img:'editorial',price:90,duration:60}]).find(s=>s.id===101).img"),'social');
assert.equal(service.run("CB.catalog([{id:101,img:'editorial',photo:'https://example.com/custom.webp',price:90,duration:60}]).find(s=>s.id===101).photo"),'https://example.com/custom.webp');
assert.equal(service.run("CB.catalog([{id:106,img:'editorial',price:120,duration:75}]).find(s=>s.id===106).img"),'editorial');
assert.match(service.run('card(items.find(s=>s.id===101))'),/service-img social/);
assert.match(css,/\.photo\.social:before\{background-image:url\("assets\/maquiagem-social\.webp"\)\}/);
assert.match(css,/\.two-col \.checkout-coupon \.btn,\.checkout-coupon \.btn\{[^}]*min-width:max-content[^}]*white-space:nowrap[^}]*overflow-wrap:normal/);
assert.match(css,/\.checkout-coupon input\{flex:1 1 112px;width:0;min-width:0/);
// Successful write: open blank tab within the submit gesture; don't navigate it yet.
const ok=create(), pending=ok.start();
assert.deepEqual(ok.events,['open','save']);
assert.equal(ok.tab.opener,null);
assert.equal(ok.submit.disabled,true);
assert.equal(ok.run('stage'),2);
assert.equal(ok.tab.location.url,undefined);
await ok.start(); // Prevent duplicate writes while the first submission is pending.
assert.deepEqual(ok.events,['open','save']);
ok.resolve();await pending;
assert.deepEqual(ok.events,['open','save','redirect']);
assert.equal(ok.run('stage'),3);assert.equal(ok.run('lastBooking.id'),ok.ctx.saved.id);
assert.equal(ok.run('cart.length'),0);
assert.equal(new URL(ok.tab.location.url).hostname,'wa.me');
assert.match(new URL(ok.tab.location.url).searchParams.get('text'),/Maquiagem social/);
assert.match(ok.html(),/Solicitação recebida!/);
assert.match(ok.html(),/target="_blank" rel="noopener noreferrer"/);
// Pop-up blocked: the request is still saved and the confirmation has a usable direct link.
const blocked=create({blocked:true}),blockedPending=blocked.start();blocked.resolve();await blockedPending;
assert.deepEqual(blocked.events,['open','save']);
assert.equal(blocked.run('stage'),3);
assert.match(blocked.html(),/Abrir WhatsApp/);
assert.match(blocked.toastNode.textContent,/Solicitação recebida/);
// Failure: close the unused tab, don't redirect, preserve checkout, allow retry.
const failed=create(),failedPending=failed.start();failed.reject();await failedPending;
assert.deepEqual(failed.events,['open','save','close']);
assert.equal(failed.run('stage'),2);assert.equal(failed.run('cart.length'),1);assert.equal(failed.submit.disabled,false);
assert.match(failed.toastNode.textContent,/Não foi possível/);
// User closes the waiting tab: the confirmation still contains a retry link.
const closed=create(),closedPending=closed.start();closed.tab.closed=true;closed.resolve();await closedPending;
assert.equal(closed.run('stage'),3);assert.match(closed.html(),/Abrir WhatsApp/);
assert.deepEqual(closed.events,['open','save']);
// Validation problems must not open a tab or write a request.
const invalid=create({policy:false});await invalid.start();assert.deepEqual(invalid.events,[]);
// Demo mode must not open a real WhatsApp conversation.
const demo=create({demo:true});await demo.start();assert.deepEqual(demo.events,[]);assert.equal(demo.run('stage'),3);
assert.match(demo.html(),/Mensagem pronta \(demonstração\)/);
console.log('V6.8.3: unique catalog assets, legacy reference, coupon CSS, checkout + WhatsApp tab, blocked/closed popup, duplicate, failed write, validation and demo paths passed (mocked DOM).');
