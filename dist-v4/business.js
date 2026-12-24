'use strict';
const DEFAULT_SERVICES=[
{id:101,cat:'Social e natural',name:'Maquiagem social',price:110,duration:60,img:'social',desc:'Maquiagem elegante e versátil para diferentes ocasiões.',details:'Preparação de pele e acabamento personalizado, escolhidos de acordo com seu estilo.'},
{id:102,cat:'Social e natural',name:'Maquiagem natural',price:90,duration:45,img:'natural',desc:'Pele leve e iluminada, com tons suaves.',details:'Uma produção leve que realça os traços naturais, com acabamento delicado.'},
{id:103,cat:'Ocasiões especiais',name:'Maquiagem para festas',price:130,duration:75,img:'party',desc:'Uma produção marcante para comemorações e eventos.',details:'Maquiagem personalizada para festas, com cores e acabamento combinados à ocasião.'},
{id:104,cat:'Ocasiões especiais',name:'Maquiagem para formandas',price:150,duration:90,img:'graduate',desc:'Produção para celebrar uma conquista especial.',details:'Uma maquiagem elaborada para a cerimônia e a comemoração de formatura.'},
{id:105,cat:'Ocasiões especiais',name:'Maquiagem para madrinhas',price:150,duration:90,img:'bridesmaid',desc:'Maquiagem sofisticada, pensada para casamentos.',details:'Produção escolhida conforme o estilo da cliente, o traje e a ocasião.'},
{id:106,cat:'Ocasiões especiais',name:'Maquiagem para ensaios fotográficos',price:120,duration:75,img:'editorial',desc:'Acabamento pensado para realçar sua beleza nas fotos.',details:'Maquiagem adaptada ao conceito do ensaio e ao tipo de iluminação.'},
{id:107,cat:'Social e natural',name:'Maquiagem para pele madura',price:120,duration:60,img:'mature',desc:'Valorize seus traços com uma maquiagem suave.',details:'Preparação e acabamento personalizados, respeitando a textura e as necessidades da pele.'},
{id:108,cat:'Finalização',name:'Aplicação de cílios postiços',price:35,duration:20,img:'lashes',desc:'Realce o olhar com uma aplicação delicada.',details:'Aplicação de cílios postiços conforme a preferência de volume e acabamento.'}
];
const CB = (() => {
  const defaults={name:'Catizani Beauty',professional:'Samara Catizani',city:'Itabira, MG',address:'',whatsapp:'5531998495975',instagram:'',policy:'Horários e valores sujeitos à confirmação da profissional.',days:[1,2,3,4,5,6],start:'09:00',end:'18:00',breakStart:'12:00',breakEnd:'13:00',step:30,advance:90,blocked:[],specialDays:{}};
  const sectionDefaults={notice:true,hero:true,categories:true,featured:true,agendaCta:true,portfolio:false,feedback:true,footer:true};
  const sectionLabels={notice:'Faixa de avisos',hero:'Banner principal',categories:'Categorias de maquiagem',featured:'Serviços em destaque',agendaCta:'Chamada para agendar',portfolio:'Portfólio (página e links)',feedback:'Depoimentos',footer:'Rodapé'};
  const sections=v=>Object.fromEntries(Object.entries(sectionDefaults).map(([k,d])=>[k,typeof v?.[k]==='boolean'?v[k]:d]));
  const categories=['Social e natural','Ocasiões especiais','Finalização','Combos'];
  const assetMap={social:'maquiagem-social.webp',editorial:'beauty-0.webp',natural:'beauty-1.webp',party:'beauty-3.webp',graduate:'makeup-0.webp',bridesmaid:'makeup-1.webp',mature:'makeup-2.webp',lashes:'makeup-3.webp'};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=v=>(Number(v)||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const day=d=>{const x=new Date(d||Date.now());return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
  const dateLabel=v=>v?new Date(v+'T12:00:00').toLocaleDateString('pt-BR'):'—';
  const minutes=t=>{const m=/^(\d{2}):(\d{2})$/.exec(String(t));return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:NaN};
  const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  const portfolioDefaults=[
    {id:'ref-natural',title:'Maquiagem natural',photo:'assets/beauty-0.webp',description:'Pele leve e iluminada.',order:0,active:true,illustrative:true},
    {id:'ref-social',title:'Produção social',photo:'assets/beauty-1.webp',description:'Acabamento delicado e elegante.',order:1,active:true,illustrative:true},
    {id:'ref-festas',title:'Maquiagem para festas',photo:'assets/beauty-3.webp',description:'Uma produção para ocasiões especiais.',order:2,active:true,illustrative:true},
    {id:'ref-formaturas',title:'Maquiagem para formaturas',photo:'assets/makeup-0.webp',description:'Inspiração para celebrar grandes momentos.',order:3,active:true,illustrative:true}
  ];
  const feedbackDefaults=[
    {id:'exemplo-avaliacao-01',name:'Cliente exemplo 1',rating:5,comment:'Exemplo de como um depoimento sobre uma maquiagem leve e delicada pode aparecer no site.',order:0,active:true,illustrative:true},
    {id:'exemplo-avaliacao-02',name:'Cliente exemplo 2',rating:5,comment:'Exemplo de avaliação sobre uma produção para festa. Este texto é ilustrativo e será substituído por uma opinião real, autorizada pela cliente.',order:1,active:true,illustrative:true},
    {id:'exemplo-avaliacao-03',name:'Cliente exemplo 3',rating:4,comment:'Exemplo de um comentário mais detalhado: a cliente pode contar como foi o atendimento, descrever o acabamento da maquiagem e compartilhar sua experiência com a profissional. Este comentário é apenas uma demonstração do espaço de avaliações, não representa um atendimento real.',order:2,active:true,illustrative:true}
  ];
  const galleryPhoto=(v,admin=false)=>typeof v!=='string'||v.length>750000?'':portfolioDefaults.some(p=>p.photo===v)?(admin?'../':'')+v:(typeof v==='string'&&v.length<=750000&&/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v)?v:image(v));
  const albumPhotos=p=>[p?.photo,...(Array.isArray(p?.photos)?p.photos:[])].filter(v=>galleryPhoto(v)).filter((v,i,a)=>a.indexOf(v)===i).slice(0,8);
  const image=v=>{v=String(v||'');if(/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<260000)return v;try{const u=new URL(v);return u.protocol==='https:'?u.href:''}catch{return ''}};
  const catalog=overrides=>{const m=new Map(DEFAULT_SERVICES.map(s=>[s.id,{...s,active:true,photo:''}]));for(const s of overrides||[]){const id=Number(s.id);if(!Number.isSafeInteger(id)||id<=0)continue;const old=m.get(id)||{};m.set(id,{...old,...s,id,price:Math.max(0,Number(s.price)||0),duration:Math.min(600,Math.max(5,Number(s.duration)||60)),active:s.active!==false,img:id===101&&(!Object.hasOwn(assetMap,s.img)||s.img==='editorial')?'social':Object.hasOwn(assetMap,s.img)?s.img:old.img||'editorial',photo:image(s.photo)})}return [...m.values()]};
  // Uma data especial substitui a jornada semanal apenas naquela data.
  const isDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(new Date(v+'T12:00:00').getTime())&&day(new Date(v+'T12:00:00'))===v;
  const validHours=v=>{if(!v||typeof v!=='object')return false;const a=minutes(v.start),b=minutes(v.end),x=minutes(v.breakStart),y=minutes(v.breakEnd);return Number.isFinite(a)&&Number.isFinite(b)&&b>a&&(!v.breakStart&&!v.breakEnd||Number.isFinite(x)&&Number.isFinite(y)&&x>=a&&y<=b&&y>x&&!(x===a&&y===b))};
  const cleanHours=v=>({start:String(v.start),end:String(v.end),breakStart:String(v.breakStart||''),breakEnd:String(v.breakEnd||'')});
  const normalizeSpecialDays=v=>Object.fromEntries(Object.entries(v&&typeof v==='object'&&!Array.isArray(v)?v:{}).filter(([d,h])=>isDate(d)&&validHours(h)).map(([d,h])=>[d,cleanHours(h)]));
  const settings=s=>({...defaults,...(s||{}),whatsapp:phone(s?.whatsapp)||defaults.whatsapp,days:Array.isArray(s?.days)?s.days:defaults.days,blocked:Array.isArray(s?.blocked)?s.blocked:[],specialDays:normalizeSpecialDays(s?.specialDays),sections:sections(s?.sections)});
  const scheduleFor=(date,opts)=>{if(!isDate(date)||opts.blocked?.includes(date))return null;const special=opts.specialDays?.[date];if(validHours(special))return special;return opts.days?.includes(new Date(date+'T12:00:00').getDay())&&validHours(opts)?opts:null};
  const validDate=(date,opts)=>Boolean(scheduleFor(date,opts));
  const within=(date,start,duration,opts)=>{const h=scheduleFor(date,opts),t=minutes(start),d=Number(duration),e=t+d;return Boolean(h&&Number.isFinite(t)&&Number.isFinite(d)&&d>0&&t>=minutes(h.start)&&e<=minutes(h.end)&&(!h.breakStart||!h.breakEnd||!(t<minutes(h.breakEnd)&&e>minutes(h.breakStart))))};
  const specialDayChange=(raw,date,hours,expected)=>{if(!isDate(date))throw Error('Selecione uma data válida.');const s=settings(raw),current=s.specialDays[date]||null;if(JSON.stringify(current)!==JSON.stringify(expected||null))throw Error('Esta data especial foi alterada. Atualize a página e tente novamente.');if(hours!==null){if(date<day())throw Error('Escolha hoje ou uma data futura.');if(!validHours(hours))throw Error('Confira os horários de início, fim e intervalo.');s.specialDays[date]=cleanHours(hours);s.blocked=s.blocked.filter(d=>d!==date)}else delete s.specialDays[date];return s};
  const overlaps=(slots,id,start,end)=>slots.some(s=>s.id!==id&&start<s.end&&end>s.start);
  const cpfDigits=v=>String(v??'').replace(/\D/g,'');
  const validCPF=v=>{const n=cpfDigits(v);if(!/^\d{11}$/.test(n)||/^(\d)\1{10}$/.test(n))return false;const check=len=>{let sum=0;for(let i=0;i<len;i++)sum+=Number(n[i])*(len+1-i);const r=11-sum%11;return r>=10?0:r};return check(9)===Number(n[9])&&check(10)===Number(n[10])};
  const formatCPF=v=>{const n=cpfDigits(v).slice(0,11);return n.slice(0,3)+(n.length>3?'.'+n.slice(3,6):'')+(n.length>6?'.'+n.slice(6,9):'')+(n.length>9?'-'+n.slice(9):'')};
  const availableCoupons=(promos,today=day())=>(promos||[]).filter(p=>p.active!==false&&typeof p.code==='string'&&p.code.trim()&&['percent','fixed'].includes(p.kind)&&Number(p.value)>0&&(!p.start||p.start<=today)&&(!p.end||p.end>=today)).sort((a,b)=>String(a.end||'9999').localeCompare(String(b.end||'9999')));
  const discount=(promos,code,total,today=day())=>{const p=(promos||[]).find(p=>p.active!==false&&String(p.code).toUpperCase()===String(code||'').trim().toUpperCase()&&(!p.start||p.start<=today)&&(!p.end||p.end>=today));if(!p||total<(Number(p.min)||0))return 0;const amount=p.kind==='percent'?total*(Number(p.value)||0)/100:Number(p.value)||0;return Math.round(Math.min(total,Math.max(0,amount))*100)/100};
  const slots=(date,duration,opts,occupied=[],now=new Date())=>{const limit=new Date(now);limit.setDate(limit.getDate()+Math.min(365,Math.max(1,Number(opts.advance)||90)));const h=scheduleFor(date,opts),d=Number(duration);if(!h||date<day(now)||date>day(limit)||!Number.isFinite(d)||d<=0)return [];duration=d;const result=[];for(let t=minutes(h.start);Number.isFinite(t)&&t+duration<=minutes(h.end);t+=Math.max(15,Number(opts.step)||30)){if(date===day(now)&&t<=now.getHours()*60+now.getMinutes())continue;if(within(date,time(t),duration,opts)&&!overlaps(occupied,'',t,t+duration))result.push(time(t))}return result};
  const confirmed=b=>['Confirmado','Concluído'].includes(b?.status);
  const reserved=b=>confirmed(b)||b?.status==='Aguardando sinal';
  const deposit=v=>Math.ceil(Math.max(0,Math.round(Number(v)*100)||0)/2)/100;
  // A conclusão exige o valor final (já incluindo eventuais descontos) exatamente quitado.
  const paidInFull=b=>Number.isFinite(b?.price)&&Number.isFinite(b?.paidAmount)&&b.price>=0&&b.price<=100000&&b.paidAmount===b.price;
  const bookingPaymentError=b=>{
   if(b?.status==='Concluído'&&!paidInFull(b)){
    if(Number.isFinite(b.price)&&Number.isFinite(b.paidAmount)&&b.price>=0&&b.paidAmount>=0){
     const difference=Math.round((b.price-b.paidAmount)*100)/100;
     if(difference>0)return 'Para concluir, registre o pagamento integral. Ainda falta '+money(difference)+'.';
     if(difference<0)return 'O valor recebido excede o total. Corrija o recebimento antes de concluir.';
    }
    return 'Para concluir, o total recebido deve ser exatamente igual ao valor final do atendimento.';
   }
   if(b?.status==='Confirmado'&&(!Number.isFinite(b.price)||!Number.isFinite(b.paidAmount)||b.price<0||b.paidAmount<deposit(b.price)))return 'Para confirmar, registre o sinal recebido de pelo menos '+money(deposit(b.price))+'.';
   return '';
  };
  const linkedBooking=b=>typeof b?.uid==='string'&&b.uid.length>0&&!b.uid.startsWith('manual-');
  const reviewProfileUrl='https://catizanibeauty.com.br/#perfil';

  const phone=v=>{let n=String(v||'').replace(/\D/g,'');if(n.length===10||n.length===11)n='55'+n;return /^55[1-9][0-9](?:9[0-9]{8}|[2-5][0-9]{7})$/.test(n)?n:''};
  const wa=(number,message)=>{const n=phone(number);return n?'https://wa.me/'+n+'?text='+encodeURIComponent(message):''};
  const paymentOptions=['Pix','Dinheiro'];
  const preferredPayment=v=>paymentOptions.includes(v)?v:'';
  const modalities=['Presencial','Domiciliar'];
  const modality=v=>modalities.includes(v)?v:'';
  const modalityLabel=v=>v==='Presencial'?'Presencial (no espaço da Samara)':v==='Domiciliar'?'Domiciliar (no endereço da cliente)':'A definir com a profissional';
  const mapLink=(p,s)=>{const raw=String(p.studioMaps||'').trim();if(raw){try{const u=new URL(raw);if(u.protocol==='https:'&&['maps.app.goo.gl','maps.google.com','www.google.com','google.com','www.google.com.br','google.com.br','goo.gl'].includes(u.hostname))return u.href}catch{}}const address=String(p.studioAddress||'').trim();return address?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address+(s.city?', '+s.city:'')):'';
  };
  const locationMessage=(b,s,p)=>{if(b.modality==='Presencial'){const address=String(p.studioAddress||'').trim();return address?'\n\n*Local do atendimento:*\n'+address+(mapLink(p,s)?'\n*Localização:* '+mapLink(p,s):''):'\n\nVou te enviar o endereço do espaço por aqui.'}if(b.modality==='Domiciliar')return '\n\nO atendimento será no seu endereço. Se ainda não enviou, me passe a rua, número, bairro, cidade e ponto de referência, por favor.';return '\n\nVamos combinar o local de atendimento por aqui.'};
  const details=b=>'*Serviço:* '+(Array.isArray(b.services)?b.services.map(String).join(' + '):'Maquiagem')+'\n*Data:* '+dateLabel(b.date)+' às '+b.time+'\n*Atendimento:* '+modalityLabel(b.modality)+ (preferredPayment(b.preferredPayment)?'\n*Forma de pagamento do restante:* '+b.preferredPayment:'')+(b.coupon&&Number(b.discount)>0?'\n*Subtotal:* '+money(Number(b.price)+Number(b.discount))+'\n*Cupom:* '+b.coupon+'\n*Desconto:* - '+money(b.discount):'')+'\n*Valor total:* '+money(b.price);
  const cancellationPolicy={
   title:'Política de cancelamento e remarcação',
   early:'Com 24 horas ou mais de antecedência: cancelamento com devolução do sinal de 50% ou remarcação.',
   late:'Com menos de 24 horas, inclusive no dia do atendimento: a alternativa é remarcar e aproveitar o sinal já pago, mediante disponibilidade e confirmação. Em caso de cancelamento definitivo, o sinal não será devolvido quando a retenção for legalmente cabível.',
   rights:'Os direitos de devolução previstos em lei, incluindo o direito de arrependimento quando aplicável, são preservados.'
  };
  const policyMessage=()=>'*ATENÇÃO — CANCELAMENTO E REMARCAÇÃO*\n\n*'+cancellationPolicy.early.split(': ')[0]+':* '+cancellationPolicy.early.split(': ').slice(1).join(': ')+'\n\n*'+cancellationPolicy.late.split(': ')[0]+':* '+cancellationPolicy.late.split(': ').slice(1).join(': ')+'\n\n'+cancellationPolicy.rights;
  const bookingChangeMessage=(b,s,kind)=>'Olá, '+s.professional.split(' ')[0]+'! Meu nome é '+b.name+'. Gostaria de solicitar '+(kind==='reschedule'?'a remarcação':'o cancelamento')+' do meu agendamento.\n\n'+details(b)+'\n\n'+(kind==='reschedule'?(Number(b.paidAmount)>0?'Gostaria de aproveitar o sinal já pago. ':'')+'Quais datas e horários estão disponíveis?':(Number(b.paidAmount)>0?'Gostaria de verificar a devolução do sinal, conforme a política de cancelamento e os direitos aplicáveis.':'Peço a confirmação do cancelamento, por favor.'))+' Obrigada!';
  const requestMessage=(b,s)=>'Olá, '+s.professional.split(' ')[0]+'! Meu nome é '+b.name+'. Fiz uma solicitação de agendamento pelo site da Catizani Beauty.\n\n'+details(b)+' (estimado)\n*Sinal de 50% via Pix (após aprovação):* '+money(deposit(b.price))+'\n\nAguardo sua confirmação da disponibilidade. Obrigada!\n\n'+policyMessage();
  const adminMessage=(b,s,p={})=>{
   const hello='Olá, '+b.name+'! Tudo bem? Aqui é a '+s.professional.split(' ')[0]+', da Catizani Beauty.\n\n';
   if(b.status==='Recusado')return hello+'Recebi sua solicitação, mas infelizmente não conseguirei atender neste horário.\n\n'+details(b)+'\n\nPodemos verificar outra data ou horário? Obrigada pela compreensão!';
   if(b.status==='Cancelado')return hello+'Seu agendamento foi cancelado.\n\n'+details(b)+'\n\nSe desejar remarcar, estou à disposição!\n\nPodemos combinar a remarcação ou a devolução do sinal conforme a política informada e os direitos aplicáveis.';
   if(b.status==='Concluído'){
    if(!paidInFull(b))return hello+'Obrigada pela confiança no meu trabalho! Preciso conferir os valores registrados para finalizar o atendimento em nosso sistema.';
    const service=Array.isArray(b.services)&&b.services.length?b.services.map(String).join(' + '):'Maquiagem';
    return hello+'Muito obrigada por escolher a *Catizani Beauty*! Foi um prazer te atender e espero que tenha gostado do resultado. 💗\n\n*Atendimento concluído*\n*Serviço:* '+service+'\n*Data:* '+dateLabel(b.date)+'\n*Pagamento integral registrado:* '+money(b.paidAmount)+'\n\n'+(linkedBooking(b)?'Sua opinião é muito importante para mim! Que tal avaliar o meu trabalho?\n\nAcesse: '+reviewProfileUrl+'\nEntre na sua conta, abra *Meus agendamentos*, selecione o atendimento concluído e preencha a seção *Avalie seu atendimento*. Você também encontra o botão *Avaliar atendimento* em *Minhas avaliações*.':'Sua opinião é muito importante para mim! Se quiser, me conte por aqui o que achou da maquiagem e do atendimento.')+'\n\nObrigada pelo carinho! Espero te ver novamente.\nCom carinho, '+s.professional.split(' ')[0]+' | Catizani Beauty';
   }
   if(confirmed(b)&&Number(b.paidAmount||0)<deposit(b.price))return hello+'O atendimento está registrado, mas ainda precisamos conferir o sinal antes de enviar a confirmação final.\n\n'+details(b);
   if(confirmed(b))return hello+'Seu horário está *confirmado*!\n\n'+details(b)+'\n*Valor recebido:* '+money(b.paidAmount)+'\n*Restante:* '+money(Math.max(0,Number(b.price)-Number(b.paidAmount||0))) +locationMessage(b,s,p)+'\n\nObrigada pela confiança. Te espero!\n\n'+policyMessage();
   const due=Math.max(0,Math.round((deposit(b.price)-Number(b.paidAmount||0))*100)/100);
   return hello+'Conferi a agenda e o horário está disponível! Para garantir sua reserva, preciso do sinal de 50% via Pix. O restante pode ser pago na forma escolhida.\n\n'+details(b)+'\n*Sinal (50%):* '+money(deposit(b.price))+(Number(b.paidAmount)>0?'\n*Já recebido:* '+money(b.paidAmount)+'\n*Falta para o sinal:* '+money(due):'')+'\n*Restante no atendimento:* '+money(Math.max(0,Number(b.price)-Math.max(deposit(b.price),Number(b.paidAmount||0))))+'\n\n*Pix:* '+(p.pixKey||'[chave Pix não cadastrada]')+'\n*Titular:* '+(p.pixHolder||'[titular não cadastrado]')+(p.pixBank?'\n*Instituição:* '+p.pixBank:'')+'\n\nPor favor, envie o comprovante por aqui. Assim que eu conferir o pagamento, confirmarei seu agendamento.'+(b.modality==='Domiciliar'?'\n\nPor favor, me envie também seu endereço completo (rua, número, bairro, cidade e ponto de referência) para combinarmos o deslocamento.':b.modality==='Presencial'?'\n\nApós a confirmação do sinal, enviarei o endereço e a localização do espaço.':'')+'\n\nObrigada!\n\n'+policyMessage();
  };
  const calendarICS=(records,now=new Date())=>{
   const clean=v=>String(v??'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r/g,'');
   const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
   const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Catizani Beauty//Agenda//PT-BR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Catizani Beauty','BEGIN:VTIMEZONE','TZID:America/Sao_Paulo','BEGIN:STANDARD','DTSTART:19700101T000000','TZOFFSETFROM:-0300','TZOFFSETTO:-0300','TZNAME:BRT','END:STANDARD','END:VTIMEZONE'];
   for(const b of records||[]){
    if(b.status!=='Confirmado'||!validDateForCalendar(b.date,b.time)||!(Number(b.duration)>0&&Number(b.duration)<=600))continue;
    const start=String(b.date).replace(/-/g,'')+'T'+String(b.time).replace(':','')+'00';
    const end=new Date(b.date+'T'+b.time+':00Z');end.setUTCMinutes(end.getUTCMinutes()+Number(b.duration));
    const stable=String(b.id||'').replace(/[^a-zA-Z0-9_-]/g,'');if(!stable)continue;
    lines.push('BEGIN:VEVENT','UID:'+stable+'@catizanibeauty.netlify.app','DTSTAMP:'+stamp(now),'DTSTART;TZID=America/Sao_Paulo:'+start,'DTEND;TZID=America/Sao_Paulo:'+stamp(end).replace('Z',''),'SUMMARY:'+clean((Array.isArray(b.services)?b.services.join(' + '):'Maquiagem')+' - '+(b.name||'Cliente')),'DESCRIPTION:'+clean('Atendimento: '+modalityLabel(b.modality)),'STATUS:CONFIRMED','END:VEVENT');
   }
   lines.push('END:VCALENDAR');
   const encoder=new TextEncoder();return lines.map(line=>{let parts=[],part='',len=0;for(const c of line){const n=encoder.encode(c).length;if(len+n>75){parts.push(part);part=' ';len=1}part+=c;len+=n}parts.push(part);return parts.join('\r\n')}).join('\r\n')+'\r\n';
  };
  const validDateForCalendar=(d,t)=>/^\d{4}-\d{2}-\d{2}$/.test(String(d))&&Number.isFinite(minutes(t))&&Number.isFinite(new Date(d+'T12:00:00Z').getTime());
  return {defaults,sectionDefaults,sectionLabels,sections,categories,assetMap,portfolioDefaults,feedbackDefaults,galleryPhoto,albumPhotos,esc,money,norm,day,dateLabel,minutes,time,image,catalog,settings,isDate,validHours,scheduleFor,specialDayChange,validDate,within,overlaps,discount,cpfDigits,validCPF,formatCPF,availableCoupons,slots,confirmed,reserved,deposit,paidInFull,bookingPaymentError,linkedBooking,reviewProfileUrl,phone,wa,paymentOptions,preferredPayment,modalities,modality,modalityLabel,mapLink,cancellationPolicy,policyMessage,bookingChangeMessage,requestMessage,adminMessage,calendarICS};
})();
window.CB=CB;
