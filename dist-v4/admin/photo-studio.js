/* Optional on-device background replacement. No face generation or colour filter. */
const root='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const model='https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite';
let engine;
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const deadline=(p,ms)=>{let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('O editor de fundo não carregou a tempo.')),ms)})]).finally(()=>clearTimeout(timer))};
async function getEngine(){
 if(!engine)engine=deadline((async()=>{const {FilesetResolver,ImageSegmenter}=await import(root+'/vision_bundle.mjs');const vision=await FilesetResolver.forVisionTasks(root+'/wasm');return ImageSegmenter.createFromOptions(vision,{baseOptions:{modelAssetPath:model,delegate:'CPU'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false})})(),25000).catch(e=>{engine=null;throw e});
 return engine;
}
const readData=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});
async function decode(file){const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();return img}finally{URL.revokeObjectURL(url)}}
function fit(img){
 const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)throw Error('Imagem inválida.');
 const scale=Math.min(1,2400/Math.max(w,h)),c=canvas(Math.round(w*scale),Math.round(h*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return c;
}
function encode(src){let c=src;for(let step=0;step<6;step++){for(const q of [.94,.88,.82,.74]){let data=c.toDataURL('image/webp',q);if(!data.startsWith('data:image/webp;'))data=c.toDataURL('image/jpeg',q);if(data.length<=740000)return data}const next=canvas(Math.round(c.width*.85),Math.round(c.height*.85));next.getContext('2d').drawImage(c,0,0,next.width,next.height);c=next}throw Error('Não foi possível preparar a imagem. Envie um arquivo menor.')}
async function replaceBackground(src){
 const seg=await getEngine();
 // Read the confidence mask synchronously while the SDK owns its memory.
 let mask;seg.segment(src,result=>{const m=result.confidenceMasks?.[1];if(!m)throw Error('Não foi possível identificar a pessoa.');mask={w:m.width,h:m.height,values:new Float32Array(m.getAsFloat32Array())}});
 if(!mask||!mask.w||!mask.h)throw Error('Recorte indisponível.');
 const matte=canvas(mask.w,mask.h),mc=matte.getContext('2d'),pixels=mc.createImageData(mask.w,mask.h);
 let person=0;
 for(let i=0;i<mask.values.length;i++){
 // Conservative threshold: fully retain pixels likely belonging to person.
 const p=mask.values[i];if(p>.55)person++;
 const a=Math.max(0,Math.min(1,(p-.06)/.40));pixels.data[i*4+3]=Math.round(a*a*(3-2*a)*255);
 }
 if(person<mask.values.length*.025||person>mask.values.length*.98)throw Error('Não foi possível separar o fundo com segurança.');
 mc.putImageData(pixels,0,0);
 const fg=canvas(src.width,src.height),fc=fg.getContext('2d');fc.drawImage(src,0,0);fc.globalCompositeOperation='destination-in';fc.imageSmoothingQuality='high';fc.drawImage(matte,0,0,fg.width,fg.height);
 const out=canvas(src.width,src.height),ctx=out.getContext('2d');const g=ctx.createRadialGradient(out.width*.42,out.height*.28,0,out.width*.42,out.height*.28,Math.max(out.width,out.height)*.82);g.addColorStop(0,'#e8beb7');g.addColorStop(.60,'#d7a29e');g.addColorStop(1,'#b98485');ctx.fillStyle=g;ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(fg,0,0);return out;
}
export async function preparePhoto(file,studio){
 if(file.size>20*1024*1024||!(/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)||(!file.type&&/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name))))throw Error('Selecione uma foto JPG, PNG, WebP ou HEIC de até 20 MB.');
 let img;try{img=await decode(file)}catch{throw Error('O aparelho não abriu esta imagem. Converta para JPG ou WebP e tente novamente.')}const src=fit(img);
 // Retain exact file bytes when possible (the source photos supplied already fit).
 const raw=await readData(file);const original=raw.length<=740000&&/^data:image\/(jpeg|png|webp);base64,/.test(raw)?raw:encode(src);
 if(!studio)return {original,edited:'',photo:original};
 try{const edited=encode(await replaceBackground(src));return {original,edited,photo:edited}}
 catch{return {original,edited:'',photo:original,failed:true}}
}
