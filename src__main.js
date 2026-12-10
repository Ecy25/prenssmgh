import {Capacitor,CapacitorHttp} from "@capacitor/core";
import {App} from "@capacitor/app";
import {PushNotifications} from "@capacitor/push-notifications";
import {LocalNotifications} from "@capacitor/local-notifications";
import {Browser} from "@capacitor/browser";
import {Filesystem,Directory} from "@capacitor/filesystem";
import {FileOpener} from "@capacitor-community/file-opener";
import {TextToSpeech} from "@capacitor-community/text-to-speech";
import {initializeApp,getApps,getApp} from "firebase/app";
import {getAuth,signInAnonymously} from "firebase/auth";
import {getFirestore,initializeFirestore,persistentLocalCache,persistentSingleTabManager,enableNetwork,collection,doc,setDoc,addDoc,deleteDoc,updateDoc,deleteField,getDoc,getDocs,onSnapshot,query,orderBy,limit} from "firebase/firestore";
import FB from "./fbconfig.js";

const $=s=>document.querySelector(s);
const NATIVE=Capacitor.isNativePlatform();
const BUILD=typeof __BUILD__!=="undefined"?Number(__BUILD__)||0:0;
let CFG,S,R=[],M=[],A=[],P={},ST={},UP=[],unread=0,me="",meName="",active=true,db=null,fbReady=false,fbBusy=false,fbErr="",synced=false,dmOn=false,firstM=true,firstA=true,profOnce=false,D=null;
const IM=()=>CFG.photos.concat(R);
const nu=t=>String(t).toLocaleLowerCase("tr").replace(/[ıİ]/g,"i").replace(/ş/g,"s").replace(/ğ/g,"g").replace(/ü/g,"u").replace(/ö/g,"o").replace(/ç/g,"c").replace(/[^a-z0-9]/g,"");
const fmt=t=>isFinite(t)?Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0"):"0:00";
const ovSync=()=>{const o=$("#dm").classList.contains("show")||$("#lb").style.display==="flex"||$("#set").style.display==="flex"||$("#panel").style.display==="flex";document.body.classList.toggle("ov",o)};
const show=id=>{$(id).style.display="flex";ovSync()},hide=id=>{$(id).style.display="none";ovSync()};
const isAdm=()=>me===nu("ecy2525");
const nameOf=f=>f===nu("ecy2525")?"ecy2525":(S?S.name:f);
const fdate=d=>new Date(d+"T00:00:00").toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric"});
const tfmt=ts=>new Date(ts).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"});
const dkey=ts=>{const d=new Date(ts);return d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate()};
const dlabel=ts=>{const d=new Date(ts);return dkey(ts)===dkey(Date.now())?"Bugün":dkey(ts)===dkey(Date.now()-864e5)?"Dün":d.toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric"})};
const pref={n:1,s:1,v:1,lite:0,am:1,au:1,fs:1};try{Object.assign(pref,JSON.parse(localStorage.getItem("pr_pref")||"{}"))}catch(e){}
const savePref=()=>{try{localStorage.setItem("pr_pref",JSON.stringify(pref))}catch(e){}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const kb=n=>n>=1048576?(n/1048576).toFixed(1)+" MB":Math.round(n/1024)+" KB";

/* ---------- tema ---------- */
const TH={pal:"pembe",mode:"auto"};try{Object.assign(TH,JSON.parse(localStorage.getItem("pr_theme")||"{}"))}catch(e){}
const PALS=[["pembe","Pembe","#ff4f8b","#ffd6e8"],["lav","Lavanta","#a26bff","#e2d4ff"],["seftali","Şeftali","#ff7a59","#ffd9c4"],["okyanus","Okyanus","#3aa0ff","#cfe8ff"]];
function applyTheme(){const r=document.documentElement;r.dataset.pal=TH.pal;if(TH.mode==="auto")delete r.dataset.theme;else r.dataset.theme=TH.mode;
 try{localStorage.setItem("pr_theme",JSON.stringify(TH))}catch(e){}
 document.querySelectorAll("#thP button").forEach(b=>b.classList.toggle("on",b.dataset.p===TH.pal));
 document.querySelectorAll("#thM button").forEach(b=>b.classList.toggle("on",b.dataset.m===TH.mode))}
PALS.forEach(([k,n,a,b])=>{const x=document.createElement("button");x.dataset.p=k;x.title=n;x.style.background=`linear-gradient(135deg,${a},${b})`;const s=document.createElement("span");s.textContent=n;x.appendChild(s);x.onclick=()=>{TH.pal=k;applyTheme()};$("#thP").appendChild(x)});
document.querySelectorAll("#thM button").forEach(b=>b.onclick=()=>{TH.mode=b.dataset.m;applyTheme()});
applyTheme();

/* ---------- yerel HTTP (CORS'suz) ---------- */
async function http(method,url,headers,data){
 if(NATIVE){const r=await CapacitorHttp.request({method,url,headers:headers||{},data,connectTimeout:10000,readTimeout:15000});
  let d=r.data;if(typeof d==="string"){try{d=JSON.parse(d)}catch(e){}}
  if(r.status>=400){const e=new Error((d&&d.error&&(d.error.status||d.error.message||d.error))||("HTTP "+r.status));e.status=r.status;throw e}return d}
 const isForm=/urlencoded/.test((headers||{})["Content-Type"]||"");
 const r=await fetch(url,{method,headers,body:data==null?undefined:isForm?new URLSearchParams(data):JSON.stringify(data)});
 const d=await r.json().catch(()=>({}));if(!r.ok){const e=new Error((d.error&&(d.error.status||d.error.message||d.error))||("HTTP "+r.status));e.status=r.status;throw e}return d}
const withTO=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error("zaman aşımı")),ms))]);

/* ---------- Firebase hata metni ---------- */
function fbMsg(){if(fbReady)return"";const c=fbErr||"";
 if(/operation-not-allowed|admin-restricted/.test(c))return"Firebase'de Anonim giriş kapalı: Authentication → Sign-in method → Anonymous'u etkinleştir.";
 if(/network|unavailable/.test(c)||!navigator.onLine)return"İnternet bağlantısı yok. Bağlanınca otomatik denenecek.";
 if(/api-key|invalid-api/.test(c))return"google-services.json hatalı (API anahtarı). Dosyayı yeniden yükleyip APK'yı tekrar derle.";
 if(/permission|unauth/.test(c))return"Firestore kuralları yayınlanmamış olabilir (firestore.rules).";
 return c?"Bağlantı hatası: "+c:"Bağlanıyor…"}
function syncErr(e){const c=(e&&e.code)||"";if(/permission/.test(c)){$("#dmNote").textContent="Firestore kuralları yayınlanmamış (firestore.rules → Yayınla)."}}

/* ---------- içerik ---------- */
let gSig="",nSig="",cv=[];
function renderGal(){const L=IM(),sig=L.map(m=>(m.id||m.src.slice(-24))+"|"+(m.n||0)+"|"+(m.cap||"")+"|"+(m.date||"")).join("~");if(sig===gSig)return;gSig=sig;
 const g=$("#gal");g.innerHTML="";
 L.forEach((im,i)=>{const c=document.createElement("div");c.className="pol rv";c.style.setProperty("--r",((i*37)%7-3)+"deg");
  const p=new Image();p.decoding="async";p.loading="lazy";p.src=im.th||im.src||"";if(!im.src&&!im.th)photoSrc(im).then(u=>{if(u)p.src=u}).catch(()=>{});p.alt=im.cap||"Anımız";
  const sh=document.createElement("div");sh.className="sh";
  const t=document.createElement("b");t.textContent=im.cap||"";const d=document.createElement("small");d.textContent=im.date?fdate(im.date):"";
  c.append(p,sh,t,d);c.onclick=()=>openLb(i);g.appendChild(c)});
 $("#galE").textContent=L.length?"":"Henüz fotoğraf yok… yakında burası anılarla dolacak 💗";reveal();applyIcon()}
function renderTop(){$("#name").textContent=S.name;$("#msg").textContent=S.msg;
 const ns=JSON.stringify(S.notes||[]);if(ns!==nSig){nSig=ns;const n=$("#notes");n.innerHTML="";(S.notes||[]).forEach(t=>{const d=document.createElement("div");d.className="note rv";d.textContent=t;n.appendChild(d)});reveal()}
 tick()}
function render(){renderTop();renderGal()}
function tick(){const c=$("#cnt"),l=$("#cntl");if(!S||!S.start){if(cv.length){c.innerHTML="";l.textContent="";cv=[]}return}
 if(!cv.length){c.innerHTML="";["gün","saat","dakika","saniye"].forEach(x=>{const d=document.createElement("div"),b=document.createElement("b"),s=document.createElement("span");s.textContent=x;d.append(b,s);c.appendChild(d);cv.push(b)});l.textContent="Seninle geçen her an çok değerli 💖"}
 let ms=Date.now()-new Date(S.start+"T00:00:00");if(ms<0)ms=0;
 [Math.floor(ms/864e5),Math.floor(ms/36e5)%24,Math.floor(ms/6e4)%60,Math.floor(ms/1e3)%60].forEach((v,i)=>{if(cv[i].textContent!=v)cv[i].textContent=v})}
setInterval(()=>{if(active&&!document.hidden)tick()},1000);
let hc=0;
function heart(force){if(!force&&(!active||document.hidden||hc>=6||pref.lite||document.body.classList.contains("ov")))return;hc++;
 const e=document.createElement("div");e.className="h";e.textContent=["💖","💗","💕","🌸","✨"][Math.random()*5|0];e.style.left=Math.random()*100+"%";e.style.fontSize=12+Math.random()*22+"px";e.style.animationDuration=7+Math.random()*7+"s";
 $("#hearts").appendChild(e);e.addEventListener("animationend",()=>{e.remove();hc--})}
setInterval(heart,1800);
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
function reveal(){document.querySelectorAll(".rv:not(.in)").forEach(e=>io.observe(e))}
document.addEventListener("pointerdown",e=>{const b=e.target.closest(".btn,.tabs button,#pl button,.send");if(!b)return;
 const r=b.getBoundingClientRect(),z=Math.max(r.width,r.height)*2,s=document.createElement("span");s.className="rp";
 s.style.cssText=`width:${z}px;height:${z}px;left:${e.clientX-r.left-z/2}px;top:${e.clientY-r.top-z/2}px`;b.appendChild(s);setTimeout(()=>s.remove(),650);
 try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}},{passive:true});
/* lightbox */
let li=0,sl=null,LBL=null;
const LB=()=>LBL||IM();
function showLb(i){const L=LB();if(!L.length)return;li=(i+L.length)%L.length;const el=$("#lb img");el.classList.add("o");
 setTimeout(async()=>{const m=L[li];try{el.src=m.src||await photoSrc(m)}catch(e){el.removeAttribute("src")}
 $("#lbc").textContent=m.cap||"";$("#lbn").textContent=(li+1)+" / "+L.length+(m.date?" · "+fdate(m.date):"");el.classList.remove("o")},220)}
function openLb(i,list){LBL=list||null;$("#lb").classList.toggle("one",LB().length<2);show("#lb");showLb(i)}
function closeLb(){hide("#lb");stopSl();LBL=null}
function stopSl(){clearInterval(sl);sl=null;$("#lbp").textContent="▶ Slayt"}
$("#lbx").onclick=closeLb;$("#lbL").onclick=e=>{e.stopPropagation();showLb(li-1)};$("#lbR").onclick=e=>{e.stopPropagation();showLb(li+1)};
$("#lbp").onclick=e=>{e.stopPropagation();if(sl)return stopSl();$("#lbp").textContent="⏸ Durdur";sl=setInterval(()=>showLb(li+1),3200)};
$("#lb").onclick=e=>{if(e.target.id==="lb")closeLb()};
let tx=0;$("#lb").addEventListener("touchstart",e=>tx=e.touches[0].clientX,{passive:true});
$("#lb").addEventListener("touchend",e=>{const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>50)showLb(li+(d<0?1:-1))});
/* fal */
let lastF=-1;
$("#falB").onclick=()=>{const f=S.fals||[],t=$("#falT");if(!f.length)return;const b=$("#ball");b.classList.add("sh");t.classList.add("o");$("#falB").disabled=true;
 setTimeout(()=>{let k;do{k=Math.random()*f.length|0}while(f.length>1&&k===lastF);lastF=k;t.textContent=f[k];t.classList.remove("o");b.classList.remove("sh");$("#falB").disabled=false;$("#falB").textContent="Bir fal daha 🔮";for(let i=0;i<6;i++)setTimeout(()=>heart(true),i*90)},900)};
$("#ball").onclick=()=>$("#falB").click();

/* ---------- şarkı deposu (Firestore parçalı + yerel önbellek) ---------- */
const CH=700000,MAXS=10*1048576;
const idb=(m,k,v)=>new Promise(res=>{try{const r=indexedDB.open("pr_media",1);r.onupgradeneeded=()=>r.result.createObjectStore("s");
 r.onerror=()=>res(null);r.onsuccess=()=>{try{const t=r.result.transaction("s",m==="get"?"readonly":"readwrite"),s=t.objectStore("s"),q=m==="get"?s.get(k):m==="put"?s.put(v,k):s.delete(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null);t.onabort=()=>res(null)}catch(e){res(null)}}}catch(e){res(null)}});
const b64blob=(parts,mime)=>{const out=[];for(const p of parts){const bin=atob(p),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);out.push(u)}return new Blob(out,{type:mime})};
const blobUrl=new Map();
async function songSrc(m){if(m.src)return m.src;if(m.url)return m.url;if(blobUrl.has(m.id))return blobUrl.get(m.id);
 let b=await idb("get",m.id);
 if(!b){if(!fbReady)throw new Error("offline");
  const ps=await Promise.all(Array.from({length:m.n},(_,i)=>getDoc(doc(db,"songs",m.id,"chunks",String(i)))));
  b=b64blob(ps.map(p=>p.data().d),m.mime||"audio/mpeg");idb("put",m.id,b)}
 const u=URL.createObjectURL(b);blobUrl.set(m.id,u);return u}
const MIMES={mp3:"audio/mpeg",m4a:"audio/mp4",aac:"audio/aac",wav:"audio/wav",ogg:"audio/ogg",opus:"audio/ogg",flac:"audio/flac",mp4:"video/mp4",webm:"video/webm"};
function readB64(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]||"");r.onerror=()=>rej(r.error);r.readAsDataURL(f)})}
async function upSong(f,pg){
 if(f.size>MAXS)throw new Error(f.name+" çok büyük ("+kb(f.size)+"). En fazla 10 MB.");
 const ext=(f.name.split(".").pop()||"").toLowerCase(),mime=f.type&&/^(audio|video)\//.test(f.type)?f.type:MIMES[ext];
 if(!mime)throw new Error(f.name+" desteklenen bir ses/video dosyası değil.");
 const b64=await readB64(f),n=Math.ceil(b64.length/CH),id=uid();
 try{for(let i=0;i<n;i++){pg(f.name+" yükleniyor… %"+Math.round(i/n*100));await setDoc(doc(db,"songs",id,"chunks",String(i)),{i,d:b64.slice(i*CH,(i+1)*CH)})}
  await setDoc(doc(db,"songs",id),{t:f.name.replace(/\.[^.]+$/,"").replace(/[_]+/g," ").slice(0,80),k:mime.startsWith("video")?"video":"audio",mime,n,size:f.size,ts:Date.now(),by:me})}
 catch(e){for(let i=0;i<n;i++)deleteDoc(doc(db,"songs",id,"chunks",String(i))).catch(()=>{});throw e}}
async function delSong(m){await deleteDoc(doc(db,"songs",m.id));if(m.n)for(let i=0;i<m.n;i++)deleteDoc(doc(db,"songs",m.id,"chunks",String(i))).catch(()=>{});idb("del",m.id);const u=blobUrl.get(m.id);if(u){blobUrl.delete(m.id)}}

/* ---------- medya oynatıcı (şarkılar + canlı radyo) ---------- */
const med=$("#med");med.preload="metadata";
let qi=0,curId="",shuf=false,rep=false,errN=0,started=false,lt=0,seeking=false,mode="song",curRad=null,RD=[],RB=null,rbQ="",rbBusy=false,ptab="s";
const SG=()=>CFG.songs.map((s,i)=>({...s,id:"s"+i})).concat(UP);
const RADS=()=>(CFG.radios||[]).map((r,i)=>({...r,id:"r"+i,def:1})).concat(RD);
function setPP(on){$("#pPlay").textContent=on?"⏸":"▶";$("#pl").classList.toggle("pp",on)}
function setMeta(t,a){try{if("mediaSession" in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:t,artist:a})}catch(e){}}
function setMode(m){mode=m;$("#pl").classList.toggle("live",m==="radio")}
async function load(i,play=true){const L=SG();if(!L.length)return;setMode("song");qi=(i+L.length)%L.length;const m=L[qi],my=++lt;curId=m.id;curRad=null;try{localStorage.setItem("pr_last",m.id)}catch(e){}
 $("#plT").textContent=m.t||"Şarkı "+(qi+1);const sub=(qi+1)+" / "+L.length+(m.k==="video"?" · video":"");$("#plS").textContent=sub;plist();rlist();
 let src;try{if(!m.src&&!m.url&&!blobUrl.has(m.id))$("#plS").textContent="Yükleniyor… ⏳";src=await songSrc(m)}catch(e){if(my!==lt)return;$("#plS").textContent="Yüklenemedi (internet?)";setPP(false);return}
 if(my!==lt)return;$("#plS").textContent=sub;med.classList.toggle("vid",m.k==="video");med.src=src;
 if(play)med.play().catch(()=>setPP(false));setMeta(m.t||"Şarkı","Prensesimm")}
const liveSub=r=>"CANLI"+(r.g?" · "+r.g:"");
function playRadio(r){const my=++lt;setMode("radio");curRad=r;curId="";errN=0;
 $("#plT").textContent=r.t;$("#plS").textContent="⏳ Bağlanıyor…";med.classList.remove("vid");med.src=r.url;
 med.play().catch(e=>{if(my===lt&&e&&e.name!=="AbortError"){$("#plS").textContent="⚠ Bu radyo şu an çalınamıyor";setPP(false)}});
 setMeta(r.t,"📻 Canlı radyo");plist();rlist()}
function next(d=1){if(mode==="radio"){const L=RADS();if(!L.length)return;const k=L.findIndex(x=>x.url===(curRad||{}).url);return playRadio(L[((k<0?0:k+d)%L.length+L.length)%L.length])}
 const L=SG();if(!L.length)return;load(shuf&&L.length>1?(qi+1+Math.random()*(L.length-1)|0):qi+d)}
function plist(){const p=$("#pList");p.innerHTML="";const L=SG();if(!L.length){p.innerHTML='<p class="empty">Henüz şarkı yok.</p>';return}
 L.forEach((m,i)=>{const d=document.createElement("div");d.className="it"+(mode==="song"&&i===qi?" on":"");const s=document.createElement("span");s.textContent=(i+1)+". "+(m.t||"Şarkı");d.append(m.k==="video"?"🎬":"🎵",s);d.onclick=()=>load(i);p.appendChild(d)})}
/* radyo listesi */
function radEl(r,fav){const d=document.createElement("div");d.className="it rd"+(curRad&&curRad.url===r.url?" on":"");
 const ic=document.createElement("div");ic.className="ri";if(r.fav){const im=new Image();im.referrerPolicy="no-referrer";im.loading="lazy";im.src=r.fav;im.onerror=()=>{im.remove();ic.textContent="📻"};ic.appendChild(im)}else ic.textContent="📻";
 const tx=document.createElement("span");const b=document.createElement("b");b.textContent=r.t;const sm=document.createElement("small");sm.textContent=r.g||"";tx.append(b,sm);
 d.append(ic,tx);if(curRad&&curRad.url===r.url){const l=document.createElement("i");l.className="lv";d.appendChild(l)}
 const has=RADS().some(x=>x.url===r.url);
 if(fav&&!r.def&&(isAdm()||r.by===me)){const x=document.createElement("button");x.className="st";x.textContent="✕";x.title="Listeden çıkar";x.onclick=async e=>{e.stopPropagation();if(!confirm(r.t+" listeden çıkarılsın mı?"))return;try{await deleteDoc(doc(db,"radios",r.id))}catch(y){toast("⚠ Silinemedi","")}};d.appendChild(x)}
 if(!fav){const x=document.createElement("button");x.className="st";x.textContent=has?"💖":"🤍";x.title="Bizim radyolarımıza ekle";x.onclick=async e=>{e.stopPropagation();if(has)return;if(!fbReady)return toast("İnternet gerekli",fbMsg());
  try{await setDoc(doc(db,"radios",uid()),{t:r.t.slice(0,60),url:r.url,g:(r.g||"").slice(0,40),fav:r.fav||"",ts:Date.now(),by:me});toast("💖 Eklendi",r.t+" artık ikinizin listesinde")}catch(y){toast("⚠ Eklenemedi",y.code||"")}};d.appendChild(x)}
 d.onclick=()=>playRadio(r);return d}
function rlist(){const box=$("#rList");if(!box)return;box.innerHTML="";
 const h1=document.createElement("div");h1.className="rh";h1.textContent="💖 Bizim radyolarımız";box.appendChild(h1);
 RADS().forEach(r=>box.appendChild(radEl(r,true)));
 const h2=document.createElement("div");h2.className="rh";h2.textContent=rbQ?"🔍 “"+rbQ+"” sonuçları":"🇹🇷 Türkiye'de en çok dinlenenler";box.appendChild(h2);
 if(rbBusy){const p=document.createElement("p");p.className="empty";p.textContent="Radyolar yükleniyor… ⏳";box.appendChild(p);return}
 if(RB===null){const p=document.createElement("p");p.className="empty";p.textContent="Liste alınamadı. İnternetini kontrol edip tekrar ara.";box.appendChild(p);return}
 if(!RB.length){const p=document.createElement("p");p.className="empty";p.textContent="Sonuç yok 🙈";box.appendChild(p);return}
 RB.forEach(r=>box.appendChild(radEl(r,false)))}
const RBH=["de1","nl1","at1","de2","fi1"].map(h=>"https://"+h+".api.radio-browser.info");
async function rbLoad(q){rbQ=q||"";rbBusy=true;rlist();
 const p="/json/stations/search?hidebroken=true&order=clickcount&reverse=true&limit=40&"+(rbQ?"name="+encodeURIComponent(rbQ):"countrycode=TR");
 let out=null;for(const h of RBH){try{const d=await withTO(http("GET",h+p,{"User-Agent":"Prensesimm/1.0"}),9000);if(Array.isArray(d)){out=d;break}}catch(e){}}
 const seen=new Set();RB=out&&out.map(s=>({t:(s.name||"").trim(),url:s.url_resolved||s.url,fav:/^https:/.test(s.favicon||"")?s.favicon:"",g:[s.codec,s.bitrate?s.bitrate+" kbps":"",(s.tags||"").split(",")[0]].filter(Boolean).join(" · ")}))
  .filter(s=>s.t&&/^https?:/.test(s.url)&&!seen.has(s.url)&&seen.add(s.url));
 rbBusy=false;rlist()}
function setPtab(t){ptab=t;document.querySelectorAll("#ptab button").forEach(b=>b.classList.toggle("on",b.dataset.p===t));$("#pList").hidden=t!=="s";$("#rBox").hidden=t!=="r";if(t==="r"){rlist();if(RB===null&&!rbBusy)rbLoad("")}}
document.querySelectorAll("#ptab button").forEach(b=>b.onclick=()=>setPtab(b.dataset.p));
$("#rGo").onclick=()=>rbLoad($("#rQ").value.trim());$("#rQ").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();$("#rGo").click()}};
$("#pRadio").onclick=()=>{if(!$("#pl").classList.contains("open"))$("#pOpen").click();setPtab("r")};
let songsReady=false,startT=null;
function pickStart(){const L=SG();if(!L.length)return 0;let last="";try{last=localStorage.getItem("pr_last")||""}catch(e){}
 const k=L.findIndex(x=>x.id===last);return k<0?0:(k+1)%L.length}
function startMedia(){if(started)return;
 if(!songsReady){if(!startT)startT=setTimeout(()=>{songsReady=true;startMedia()},2500);return}
 started=true;$("#pl").style.display="block";med.volume=.7;plist();if(SG().length)load(pickStart(),!!pref.am)}
function songsChanged(){songsReady=true;const L=SG();if(started){const k=L.findIndex(x=>x.id===curId);if(k>=0)qi=k;plist();if(mode==="song"&&L.length)$("#plS").textContent=(qi+1)+" / "+L.length;else if(mode==="song"&&!L.length)med.pause()}else if(me)startMedia();if($("#panel").style.display==="flex")fillSongs()}
med.onplay=()=>setPP(true);med.onpause=()=>setPP(false);
med.onplaying=()=>{if(mode==="radio"&&curRad)$("#plS").textContent=liveSub(curRad)};
med.onwaiting=()=>{if(mode==="radio")$("#plS").textContent="⏳ Arabelleğe alınıyor…"};
med.onended=()=>{if(mode==="radio"){if(curRad)setTimeout(()=>{if(mode==="radio"&&curRad)playRadio(curRad)},1500);return}if(rep){med.currentTime=0;med.play()}else next()};
med.onerror=()=>{if(!med.getAttribute("src"))return;if(mode==="radio"){$("#plS").textContent="⚠ Bu radyo şu an çalınamıyor";setPP(false);return}if(++errN<SG().length)next();else setPP(false)};med.onloadeddata=()=>errN=0;
med.ontimeupdate=()=>{if(mode==="radio"||!$("#pl").classList.contains("open")||seeking)return;$("#pCur").textContent=fmt(med.currentTime);$("#pDur").textContent=fmt(med.duration);if(med.duration)$("#pSeek").value=med.currentTime/med.duration*1000};
$("#pSeek").onpointerdown=()=>seeking=true;$("#pSeek").onpointerup=()=>seeking=false;
$("#pSeek").oninput=e=>{if(med.duration&&isFinite(med.duration)){med.currentTime=e.target.value/1000*med.duration;$("#pCur").textContent=fmt(med.currentTime)}};
$("#pVol").oninput=e=>med.volume=e.target.value/100;
$("#pPlay").onclick=()=>{if(!med.getAttribute("src")){if(SG().length)return load(qi);return $("#pRadio").click()}
 if(mode==="radio"&&curRad){if(med.paused)playRadio(curRad);else{med.pause()}return}med.paused?med.play().catch(()=>{}):med.pause()};
$("#pNext").onclick=()=>next(1);$("#pPrev").onclick=()=>{if(mode==="song"&&med.currentTime>3)med.currentTime=0;else next(-1)};
$("#pOpen").onclick=()=>{const o=$("#pl").classList.toggle("open");$("#pOpen").textContent=o?"⌃":"⌄";if(o)med.ontimeupdate()};
$("#pShuf").onclick=e=>{shuf=!shuf;e.currentTarget.classList.toggle("on",shuf)};$("#pRep").onclick=e=>{rep=!rep;e.currentTarget.classList.toggle("on",rep)};
try{if("mediaSession" in navigator){navigator.mediaSession.setActionHandler("nexttrack",()=>next(1));navigator.mediaSession.setActionHandler("previoustrack",()=>next(-1))}}catch(e){}
/* arka plan resimleri */
function bgFlash(){const L=IM();if(pref.lite||!me||!L.length||document.hidden||document.body.classList.contains("ov"))return;const u=L[Math.random()*L.length|0].src,i=new Image();i.decoding="async";i.src=u;
 const go=()=>{if(document.hidden)return;const el=$("#bgi");el.style.backgroundImage='url("'+u+'")';el.classList.add("on");setTimeout(()=>el.classList.remove("on"),5500)};
 (i.decode?i.decode():Promise.reject()).then(go,go)}
setTimeout(bgFlash,7000);setInterval(bgFlash,24000);

/* ---------- bildirim ---------- */
let bc=null,tT=null;
document.addEventListener("visibilitychange",()=>{if(!NATIVE){active=!document.hidden;if(active)resume()}});
if(NATIVE)App.addListener("appStateChange",s=>{active=s.isActive;if(active)resume()});
function resume(){ping();markRead();if(!fbReady)initFb()}
function beep(){try{bc=bc||new (window.AudioContext||window.webkitAudioContext)();bc.resume();[880,1320].forEach((f,i)=>{const o=bc.createOscillator(),g=bc.createGain(),t=bc.currentTime+i*.14;o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.2,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g).connect(bc.destination);o.start(t);o.stop(t+.3)})}catch(e){}}
function toast(t,b,g){const el=$("#toast");el.classList.toggle("gold",!!g);el.innerHTML="";const x=document.createElement("b");x.textContent=t;const y=document.createElement("span");y.textContent=b;el.append(x,y);el.classList.add("on");clearTimeout(tT);tT=setTimeout(()=>el.classList.remove("on"),4500)}
$("#toast").onclick=()=>{$("#toast").classList.remove("on");openDM()};
async function sysNotify(t,b,ann){try{if(NATIVE)await LocalNotifications.schedule({notifications:[{id:Date.now()%2147483000,title:t,body:b,channelId:ann?"duyuru":"msg",...(ann?{sound:"duyuru.wav"}:{}),smallIcon:"ic_stat_heart",iconColor:ann?"#F5B942":"#FF4F8B"}]});else if("Notification" in window&&Notification.permission==="granted")new Notification(t,{body:b})}catch(e){}}
const pushOn=()=>NATIVE&&!!SA&&!!pushTok&&!!pref.n;
let annTtsAt=0;
async function annSound(text){const now=Date.now();if(now-annTtsAt<2500)return;annTtsAt=now;
 try{bc=bc||new (window.AudioContext||window.webkitAudioContext)();bc.resume();[784,988,1319].forEach((f,i)=>{const o=bc.createOscillator(),g=bc.createGain(),t=bc.currentTime+i*.16;o.type="triangle";o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.25,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g).connect(bc.destination);o.start(t);o.stop(t+.55)})}catch(e){}
 const spoken="Yeni duyuru. Mesaja bak. "+(text||"");
 if(NATIVE){try{await TextToSpeech.speak({text:spoken,lang:"tr-TR",rate:.92,pitch:1.05,volume:1});return}catch(e){}}
 try{if("speechSynthesis" in window){const u=new SpeechSynthesisUtterance(spoken);u.lang="tr-TR";u.rate=.92;u.pitch=1.05;u.volume=.9;setTimeout(()=>{try{speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}},700)}}catch(e){}}
function notify(t,b,ann){toast(t,ann?"Mesaja bak 💛 — "+b:b,ann);if(pref.s)ann?annSound(b):beep();if(pref.v)try{navigator.vibrate&&navigator.vibrate(ann?[200,80,200,80,300]:[120,60,120])}catch(e){}
 if(!active&&pref.n&&!pushOn())sysNotify(t,b,ann)}
async function askPerm(){try{if(NATIVE){await LocalNotifications.requestPermissions();const p=await PushNotifications.requestPermissions();if(p.receive==="granted")await PushNotifications.register()}
 else if("Notification" in window&&Notification.permission==="default")await Notification.requestPermission()}catch(e){}}

/* ---------- kapalıyken bildirim (Firebase Cloud Messaging) ---------- */
let SA=null,gt=null,pushTok="",pushErr="",openDmLater=false;
function saveTok(){if(db&&fbReady&&me&&pushTok&&pref.n)setDoc(doc(db,"tokens",me),{token:pushTok,ts:Date.now()}).catch(()=>{})}
if(NATIVE){
 const ch={id:"msg",name:"Mesajlar",description:"Yeni mesaj ve duyurular",importance:5,visibility:1,vibration:true,lights:true,lightColor:"#FF4F8B"};
 PushNotifications.createChannel(ch).catch(()=>{});LocalNotifications.createChannel(ch).catch(()=>{});
 const ch2={id:"duyuru",name:"Duyurular",description:"Duyuru bildirimleri (Mesaja bak)",importance:5,visibility:1,vibration:true,lights:true,lightColor:"#F5B942",sound:"duyuru.wav"};
 PushNotifications.createChannel(ch2).catch(()=>{});LocalNotifications.createChannel(ch2).catch(()=>{});
 PushNotifications.addListener("registration",t=>{pushTok=t.value;saveTok()});
 PushNotifications.addListener("registrationError",e=>{pushErr=(e&&e.error)||"kayıt hatası"});
 PushNotifications.addListener("pushNotificationReceived",n=>{const d=n.data||{};if(d.k==="ann"||String(n.title||"").includes("Duyuru")){const text=n.body||d.body||d.text||"Yeni duyuru";if(pref.s)annSound(String(text).replace(/^Mesaja bak\s*💛\s*[-—]\s*/,""))}});
 PushNotifications.addListener("pushNotificationActionPerformed",()=>{if(me&&S)openDM();else openDmLater=true});
 LocalNotifications.addListener("localNotificationActionPerformed",()=>{if(me&&S)openDM();else openDmLater=true});
}
const b64u=s=>btoa(s).replace(/=+$/,"").replace(/\+/g,"-").replace(/\//g,"_");
const encJ=o=>b64u(unescape(encodeURIComponent(JSON.stringify(o))));
async function gToken(){if(gt&&gt.k===SA.email&&gt.exp>Date.now()+6e4)return gt.t;
 const der=Uint8Array.from(atob(SA.key.replace(/-----[^-]+-----/g,"").replace(/\s+/g,"")),c=>c.charCodeAt(0));
 const k=await crypto.subtle.importKey("pkcs8",der,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const now=Math.floor(Date.now()/1000),un=encJ({alg:"RS256",typ:"JWT"})+"."+encJ({iss:SA.email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600});
 const sig=b64u(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",k,new TextEncoder().encode(un)))));
 const r=await http("POST","https://oauth2.googleapis.com/token",{"Content-Type":"application/x-www-form-urlencoded"},{grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:un+"."+sig});
 if(!r||!r.access_token)throw new Error("Google oturum anahtarı alınamadı");gt={k:SA.email,t:r.access_token,exp:Date.now()+(r.expires_in||3600)*1000};return gt.t}
async function sendPush(title,body,self,ann){if(!SA||!fbReady||!db)return 0;let n=0;
 try{const s=await getDocs(collection(db,"tokens"));const ts=s.docs.filter(d=>self||d.id!==me).map(d=>({id:d.id,t:(d.data()||{}).token})).filter(x=>x.t);if(!ts.length)return 0;
  const at=await gToken();
  for(const x of ts){try{await http("POST","https://fcm.googleapis.com/v1/projects/"+SA.project+"/messages:send",{"Content-Type":"application/json",Authorization:"Bearer "+at},
    {message:{token:x.t,notification:{title,body:String(body||"").slice(0,200)},data:{k:ann?"ann":"dm",title:String(title||""),body:String(body||"").slice(0,200)},android:{priority:"HIGH",notification:{channel_id:ann?"duyuru":"msg",sound:ann?"duyuru.wav":"default",icon:"ic_stat_heart",color:ann?"#F5B942":"#FF4F8B"}}}});n++;pushErr=""}
   catch(e){if(e.status===404||/UNREGISTERED|NOT_FOUND|INVALID_ARGUMENT/.test(e.message))deleteDoc(doc(db,"tokens",x.id)).catch(()=>{});else pushErr=e.message}}}
 catch(e){pushErr=e.message||"hata"}return n}

/* ---------- mesajlaşma ---------- */
const seenGet=()=>{try{return +localStorage.getItem("pr_seen")||0}catch(e){return 0}},seenSet=()=>{try{localStorage.setItem("pr_seen",Date.now())}catch(e){}};
const othr=()=>S.users.map(nu).find(u=>u!==me)||"";
const dmShown=()=>$("#dm").classList.contains("show");
function avEl(u){const p=P[u]||{},d=document.createElement("div");d.className="av";if(p.pic){const i=new Image();i.src=p.pic;d.appendChild(i)}else d.textContent=(p.name||nameOf(u)||"?").charAt(0).toUpperCase();return d}
/* durum: çevrimiçi / yazıyor / görüldü */
function ping(x){if(!fbReady||!me||!db)return;setDoc(doc(db,"status",me),{u:me,seen:Date.now(),...(x||{})},{merge:true}).catch(()=>{})}
setInterval(()=>{if(active&&!document.hidden)ping()},45000);
let lastRd=0;
function markRead(){if(!dmShown()||!active||!fbReady)return;const n=Date.now();if(n-lastRd<1500)return;lastRd=n;seenSet();ping({read:n})}
function stLine(){const o=ST[othr()]||{},n=Date.now();let t,on=0;
 if(o.typ&&n-o.typ<6000){t="yazıyor…";on=1}else if(o.seen&&n-o.seen<100000){t="çevrimiçi";on=1}else if(o.seen)t="son görülme "+(dkey(o.seen)===dkey(n)?"":dlabel(o.seen)+" ")+tfmt(o.seen);else t="anlık mesajlaşma";
 $("#dmSt").textContent=t;$("#dmDot").classList.toggle("off",!on)}
setInterval(()=>{if(dmShown())stLine()},4000);
function hdr(){const o=othr(),a=$("#dmAv");a.innerHTML="";a.appendChild(avEl(o));$("#dmTt").textContent=(P[o]||{}).name||nameOf(o)||"Mesajlar";const m=$("#myAv");if(m){m.innerHTML="";m.appendChild(avEl(me))}stLine()}
function badge(){const b=$("#dmBd");b.textContent=unread>99?"99+":unread;b.style.display=unread?"flex":"none"}
function note(t){$("#dmNote").textContent=t;$("#dmNote").style.display=t?"block":"none"}
function netNote(){note(!navigator.onLine?"📡 İnternet yok — mesajların bağlanınca gönderilir.":(!fbReady?fbMsg():""))}
addEventListener("online",()=>{if(db)enableNetwork(db).catch(()=>{});netNote();if(!fbReady)initFb()});addEventListener("offline",netNote);
function incoming(t,b,ann){if(dmShown()&&active){markRead();return}unread++;badge();notify(t,b,ann)}
function openDM(){const d=$("#dm");d.style.display="flex";unread=0;badge();stick=true;requestAnimationFrame(()=>{d.classList.add("show");ovSync()});seenSet();dmRender();markRead();netNote()}
function closeDM(){$("#dm").classList.remove("show");closeMenu();$("#dmEmo").classList.remove("on");$("#dmI").blur();ovSync()}
$("#dmB").onclick=openDM;$("#dmX").onclick=closeDM;
const rows=new Map();let stick=true;
function rowEl(d,gf,gl,oth){
 const mine=d.k==="m"&&d.from===me,el=document.createElement("div");
 if(d.k==="a"){el.className="dmb an";const t=document.createElement("span");t.textContent="📣 "+d.text;const s=document.createElement("small");s.textContent="Duyuru · "+tfmt(d.ts);el.append(t,s);if(isAdm())el.onclick=()=>openMenu(d);return el}
 el.className="dmr "+(mine?"me":"ot")+(gf?"":" g");const b=document.createElement("div");b.className="dmb "+(mine?"me":"ot");
 if(d.img){const im=new Image();im.className="pic";im.src=d.img;im.onload=()=>{if(stick)$("#dmMsgs").scrollTop=1e9};im.onclick=e=>{e.stopPropagation();openLb(0,[{src:d.img,cap:d.text||"",date:""}])};b.appendChild(im)}
 if(d.text){const t=document.createElement("span");t.textContent=d.text;b.appendChild(t)}
 const rx=d.rx||{},ks=Object.keys(rx);if(ks.length){const r=document.createElement("div");r.className="rx";const c={};ks.forEach(u=>c[rx[u]]=(c[rx[u]]||0)+1);Object.keys(c).forEach(e=>{const s=document.createElement("span");s.textContent=e+(c[e]>1?" "+c[e]:"");r.appendChild(s)});b.appendChild(r)}
 const s=document.createElement("small");s.textContent=tfmt(d.ts);
 if(mine){const k=document.createElement("i");k.className="tk";k.textContent=d._p?"🕓":(oth.read&&oth.read>=d.ts?"✓✓":"✓");if(k.textContent==="✓✓")k.classList.add("rd");s.append(" ",k)}
 b.appendChild(s);b.onclick=()=>openMenu(d);
 if(mine)el.append(b);else{const av=gl?avEl(d.from):document.createElement("div");if(!gl)av.className="av sp";el.append(av,b)}
 return el}
function dmRender(){const box=$("#dmMsgs"),al=S.users.map(nu);
 const all=M.filter(d=>al.includes(d.from)).map(d=>({...d,k:"m"})).concat(A.map(d=>({...d,k:"a"}))).sort((a,b)=>a.ts-b.ts);
 stick=!box.childElementCount||box.scrollHeight-box.scrollTop-box.clientHeight<160;
 const oth=ST[othr()]||{},frag=document.createDocumentFragment(),keep=new Set();let lastMine=false;
 if(M.length>=lim){const mb=document.createElement("button");mb.className="more";mb.textContent="⬆ Eski mesajları yükle";mb.onclick=()=>{lim+=100;skipN=true;subMsgs()};frag.appendChild(mb)}
 if(!all.length){const e=document.createElement("div");e.className="dmempty";e.textContent="Henüz mesaj yok. İlk mesajı sen yaz 💌";frag.appendChild(e)}
 all.forEach((d,i)=>{const pv=all[i-1],nx=all[i+1];
  if(!pv||dkey(pv.ts)!==dkey(d.ts)){const s=document.createElement("div");s.className="sep";const t=document.createElement("span");t.textContent=dlabel(d.ts);s.appendChild(t);frag.appendChild(s)}
  const gf=!pv||pv.k!==d.k||pv.from!==d.from||d.ts-pv.ts>3e5||dkey(pv.ts)!==dkey(d.ts),gl=!nx||nx.k!==d.k||nx.from!==d.from||nx.ts-d.ts>3e5||dkey(nx.ts)!==dkey(d.ts);
  const key=d.k+(d.id||d.ts+d.from),p=P[d.from]||{},mine=d.k==="m"&&d.from===me;
  const sig=[d.text,d.img?d.img.length:0,JSON.stringify(d.rx||{}),d._p?1:0,gf,gl,mine?(oth.read&&oth.read>=d.ts?2:1):0,p.name,p.pic?p.pic.length:0].join("|");
  let r=rows.get(key);if(!r||r.s!==sig){r={s:sig,e:rowEl(d,gf,gl,oth)};rows.set(key,r)}
  keep.add(key);frag.appendChild(r.e);lastMine=mine});
 rows.forEach((v,k)=>{if(!keep.has(k))rows.delete(k)});
 const st=box.scrollTop;box.innerHTML="";box.appendChild(frag);
 if(stick||lastMine)requestAnimationFrame(()=>box.scrollTop=box.scrollHeight);else box.scrollTop=st}
/* mesaj menüsü: tepki / kopyala / sil */
const EMO=["❤️","😂","😍","😮","😢","👍"];
function openMenu(d){menuD=d;const m=$("#dmMenu"),r=m.querySelector(".rxr");r.innerHTML="";
 const isM=d.k==="m";r.style.display=isM?"flex":"none";
 if(isM)EMO.forEach(e=>{const b=document.createElement("button");b.textContent=e;if((d.rx||{})[me]===e)b.classList.add("on");b.onclick=()=>react(d,e);r.appendChild(b)});
 m.querySelector('[data-a="copy"]').style.display=d.text?"block":"none";
 m.querySelector('[data-a="del"]').style.display=(isAdm()||(isM&&d.from===me))?"block":"none";
 m.classList.add("on")}
function closeMenu(){$("#dmMenu").classList.remove("on");menuD=null}
let menuD=null;
async function react(d,e){closeMenu();if(!fbReady)return;try{await updateDoc(doc(db,"msgs",d.id),{["rx."+me]:(d.rx||{})[me]===e?deleteField():e})}catch(x){note("Tepki gönderilemedi")}}
$("#dmMenu").onclick=e=>{if(e.target.id==="dmMenu")closeMenu()};
$("#dmMenu").querySelectorAll("button[data-a]").forEach(b=>b.onclick=async()=>{const d=menuD,a=b.dataset.a;closeMenu();if(!d)return;
 if(a==="copy"){try{await navigator.clipboard.writeText(d.text);toast("📋 Kopyalandı","")}catch(e){const t=document.createElement("textarea");t.value=d.text;document.body.appendChild(t);t.select();try{document.execCommand("copy");toast("📋 Kopyalandı","")}catch(x){}t.remove()}}
 else if(a==="del"&&confirm("Bu mesaj silinsin mi?")){try{await deleteDoc(doc(db,d.k==="a"?"ann":"msgs",d.id))}catch(e){note("Silinemedi")}}});
/* emoji paneli */
const EP="😀😁😂🤣😊😍🥰😘😚😋😜🤗🤭🥺😢😭😡😴🤔😎🥳😇🙈💋💌💘💖💗💓💞💕❤️🧡💛💚💙💜🤍🔥✨🌹🌸🎁🍫🎶👑🌙⭐🙏👍👏🫶🤝🍀☕🍕".match(/\p{Extended_Pictographic}(\uFE0F|\u200D\p{Extended_Pictographic})*/gu)||[];
EP.forEach(e=>{const b=document.createElement("button");b.textContent=e;b.onclick=()=>{const t=$("#dmI"),s=t.selectionStart||t.value.length;t.value=t.value.slice(0,s)+e+t.value.slice(t.selectionEnd||s);t.focus();t.selectionStart=t.selectionEnd=s+e.length;grow()};$("#dmEmo").appendChild(b)});
$("#dmE").onclick=()=>$("#dmEmo").classList.toggle("on");
function grow(){const t=$("#dmI");t.style.height="auto";t.style.height=Math.min(t.scrollHeight,110)+"px"}
let lastTyp=0;
$("#dmI").oninput=()=>{grow();const n=Date.now();if(n-lastTyp>2500&&$("#dmI").value){lastTyp=n;ping({typ:n})}};
async function dmSend(a){const el=$("#dmI"),t=el.value.trim();if(!t||!db||!fbReady)return;el.value="";grow();el.focus();$("#dmEmo").classList.remove("on");stick=true;
 try{await addDoc(collection(db,a?"ann":"msgs"),{from:me,text:t.slice(0,2000),ts:Date.now()});seenSet();lastTyp=0;ping({typ:0});sendPush(a?"📣 Duyuru":"💌 "+myName(),a?"Mesaja bak 💛 — "+t:t,false,a)}catch(e){if(!el.value)el.value=t;grow();note("Gönderilemedi 💔 "+(e.code||"internet?"))}}
$("#dmS").onclick=()=>dmSend(false);$("#dmAnn").onclick=()=>dmSend(true);
$("#dmI").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&matchMedia("(pointer:fine)").matches){e.preventDefault();dmSend(false)}};
$("#dmImg").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;if(!fbReady)return note(fbMsg()||"İnternet gerekli");
 try{note("📷 Fotoğraf gönderiliyor…");const r=await shr(f,900,{q:.72});await addDoc(collection(db,"msgs"),{from:me,text:"",img:r.src,ts:Date.now()});seenSet();stick=true;netNote();sendPush("💌 "+myName(),"📷 Fotoğraf")}catch(x){note("Fotoğraf gönderilemedi (desteklenmeyen biçim?)")}};
const myName=()=>(P[me]||{}).name||meName||nameOf(me);
let uM=null,uA=null,lim=150,skipN=false;
function subMsgs(){if(uM)uM();let f=true;const seen=seenGet()||Date.now(),cb=()=>{if(dmShown()){dmRender();markRead()}};
 uM=onSnapshot(query(collection(db,"msgs"),orderBy("ts","desc"),limit(lim)),s=>{const w=s.docChanges();M=s.docs.map(x=>({id:x.id,...x.data(),_p:x.metadata.hasPendingWrites}));
  if(f){f=false;if(firstM){firstM=false;const n=M.filter(d=>d.from!==me&&d.ts>seen).length;if(n){unread=n;badge();notify("💌 Okunmamış mesaj",n+" yeni mesajın var")}}}
  else w.forEach(c=>{if(c.type==="added"){const d=c.doc.data();if(d.from!==me)incoming("💌 "+((P[d.from]||{}).name||nameOf(d.from)),d.text||"📷 Fotoğraf")}});cb()},syncErr)}
function dmStart(){if(dmOn)return;$("#dmB").style.display="flex";$("#setB").style.display="flex";$("#dmAnn").style.display=isAdm()?"flex":"none";hdr();
 if(!fbReady){netNote();return}
 dmOn=true;netNote();const seen=seenGet()||Date.now(),cb=()=>{if(dmShown()){dmRender();markRead()}};ping();
 onSnapshot(collection(db,"profiles"),s=>{P={};s.docs.forEach(x=>{const d=x.data();if(d&&d.u)P[d.u]=d});hdr();rows.clear();if(dmShown())dmRender();
  if(!profOnce&&!s.metadata.fromCache){profOnce=true;const my=meName||nameOf(me);if(!P[me]||P[me].name!==my)setDoc(doc(db,"profiles",me),{u:me,name:my,pic:(P[me]||{}).pic||""}).catch(()=>{})}},syncErr);
 onSnapshot(collection(db,"status"),s=>{ST={};s.docs.forEach(x=>ST[x.id]=x.data());stLine();if(dmShown())dmRender()},()=>{});
 subMsgs();saveTok();if(openDmLater){openDmLater=false;openDM()}
 onSnapshot(query(collection(db,"ann"),orderBy("ts","desc"),limit(50)),s=>{const w=s.docChanges();A=s.docs.map(x=>({id:x.id,...x.data()}));
  if(firstA){firstA=false;const n=A.filter(d=>d.from!==me&&d.ts>seen).length;if(n){unread+=n;badge();notify("📣 Duyuru",A[0].text,1)}}
  else w.forEach(c=>{if(c.type==="added"){const d=c.doc.data();if(d.from!==me)incoming("📣 Duyuru",d.text,1)}});cb()},syncErr)}
/* ayarlar + profil */
function setSync(){$("#sN").checked=!!pref.n;$("#sS").checked=!!pref.s;$("#sV").checked=!!pref.v;$("#sFx").checked=!!pref.lite;$("#sAm").checked=!!pref.am;$("#sAu").checked=!!pref.au;
 document.querySelectorAll("#sFs button").forEach(b=>b.classList.toggle("on",+b.dataset.v===+pref.fs));connSync()}
function connSync(){const c=$("#sConn"),p=$("#sPush");
 if(c){c.textContent=fbReady?"Bağlı":(fbMsg()||"Bağlanıyor…");c.className="val "+(fbReady?"ok":"bad")}
 $("#sRetry").style.display=fbReady?"none":"inline-block";
 if(p){const ok=NATIVE&&SA&&pushTok&&!pushErr;p.textContent=!NATIVE?"Yalnızca telefonda":!SA?"Kurulmadı":!pushTok?"Kayıt bekleniyor":ok?"Açık":"Hata: "+pushErr;p.className="val "+(ok?"ok":"bad")}}
$("#sRetry").onclick=()=>{fbErr="";$("#sConn").textContent="⏳ Bağlanıyor…";initFb()};
$("#setB").onclick=()=>{hdr();setSync();fillIcons();$("#myNm").textContent=meName||nameOf(me)||"";updUi();checkUpdate(false);$("#sErr").textContent="";show("#set")};$("#sClose").onclick=()=>hide("#set");
$("#sS").onchange=e=>{pref.s=e.target.checked?1:0;savePref()};$("#sV").onchange=e=>{pref.v=e.target.checked?1:0;savePref()};
$("#sN").onchange=async e=>{pref.n=e.target.checked?1:0;savePref();if(pref.n){await askPerm();saveTok()}else if(db&&me)deleteDoc(doc(db,"tokens",me)).catch(()=>{});connSync()};
/* ek ayarlar */
function applyPrefs(){document.body.classList.toggle("lite",!!pref.lite);document.documentElement.dataset.fs=pref.fs}
const bindPref=(id,k)=>$(id).onchange=e=>{pref[k]=e.target.checked?1:0;savePref();applyPrefs()};
bindPref("#sFx","lite");bindPref("#sAm","am");bindPref("#sAu","au");
document.querySelectorAll("#sFs button").forEach(b=>b.onclick=()=>{pref.fs=+b.dataset.v;savePref();applyPrefs();setSync()});
$("#sTest2").onclick=()=>{toast("📣 Duyuru","Mesaja bak 💛 — Deneme duyurusu",1);if(pref.s)annSound("Deneme duyurusu")};
applyPrefs();
$("#sOut").onclick=()=>{if(!confirm("Çıkış yapılsın mı?"))return;try{localStorage.removeItem("pr_u")}catch(e){}location.reload()};
$("#sTest").onclick=()=>{toast("🔔 Deneme","Bildirimler çalışıyor 💖");if(pref.s)beep();if(pref.v)try{navigator.vibrate&&navigator.vibrate([120,60,120])}catch(e){}sysNotify("🔔 Deneme","Bildirimler çalışıyor 💖")};
const PCH=500000,MAXP=20*1048576;
const photoBlobUrl=new Map();
async function photoSrc(m){
 if(m.src)return m.src;if(!m.n||!db)return "";
 if(photoBlobUrl.has(m.id))return photoBlobUrl.get(m.id);
 let b=await idb("get","photo:"+m.id);
 if(!b){
  const ps=await Promise.all(Array.from({length:m.n},(_,i)=>getDoc(doc(db,"photos",m.id,"chunks",String(i)))));
  const parts=ps.map(p=>p.exists()&&p.data().d?p.data().d:"");
  if(parts.some(p=>!p))throw new Error("Fotoğraf parçaları eksik");
  b=b64blob(parts,"image/jpeg");await idb("put","photo:"+m.id,b);
 }
 const u=URL.createObjectURL(b);photoBlobUrl.set(m.id,u);return u}
async function upPhoto(f,pg){
 if(f.size>MAXP)throw new Error(f.name+" çok büyük ("+kb(f.size)+"). En fazla 20 MB.");
 const ext=(f.name.split(".").pop()||"").toLowerCase();
 if(!/^image\/(jpeg|png|webp)/i.test(f.type||"")&&!["jpg","jpeg","png","webp"].includes(ext))throw new Error(f.name+" JPG, PNG veya WEBP olmalı.");
 pg("Fotoğraf hazırlanıyor…");
 const r=await shr(f,900,{q:.68,th:1});
 const id=uid(),full=r.src.split(",")[1]||"",n=Math.ceil(full.length/PCH);
 try{
  if(n===1){await addDoc(collection(db,"photos"),{src:r.src,th:r.th,cap:"",date:new Date(f.lastModified||Date.now()).toISOString().slice(0,10),ts:Date.now(),size:f.size})}
  else{
   for(let i=0;i<n;i++){pg("Fotoğraf yükleniyor… %"+Math.round((i+1)/n*100));await setDoc(doc(db,"photos",id,"chunks",String(i)),{i,d:full.slice(i*PCH,(i+1)*PCH)})}
   await setDoc(doc(db,"photos",id),{src:"",th:r.th,cap:"",date:new Date(f.lastModified||Date.now()).toISOString().slice(0,10),ts:Date.now(),n,size:f.size,mime:"image/jpeg",by:me});
  }
 }catch(e){for(let i=0;i<n;i++)deleteDoc(doc(db,"photos",id,"chunks",String(i))).catch(()=>{});throw e}}
/* görseli küçült: {src, th} (th = kare küçük resim) */
function shr(f,n,q){return new Promise((res,rej)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{try{
 const draw=(w,h,sx,sy,sw,sh)=>{const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(i,sx,sy,sw,sh,0,0,w,h);return c};
 let c;if(q.sq){const z=Math.min(i.width,i.height),s=Math.min(n,z);c=draw(s,s,(i.width-z)/2,(i.height-z)/2,z,z)}
 else{const r=Math.min(1,n/Math.max(i.width,i.height));c=draw(Math.round(i.width*r),Math.round(i.height*r),0,0,i.width,i.height)}
 let qq=q.q,src=c.toDataURL("image/jpeg",qq);while(src.length>680000&&qq>.28){qq-=.08;src=c.toDataURL("image/jpeg",qq)}
 let th;if(q.th){const z=Math.min(i.width,i.height);th=draw(320,320,(i.width-z)/2,(i.height-z)/2,z,z).toDataURL("image/jpeg",.7)}
 URL.revokeObjectURL(u);res({src,th})}catch(e){rej(e)}};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error("img"))};i.src=u})}
$("#fPic").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;if(!fbReady){$("#sErr").textContent=fbMsg()||"Profil için internet gerekli.";return}
 try{const r=await shr(f,160,{sq:1,q:.82});await setDoc(doc(db,"profiles",me),{u:me,name:meName||nameOf(me),pic:r.src});$("#sErr").textContent=""}catch(x){$("#sErr").textContent="Fotoğraf kaydedilemedi."}};

/* ---------- yönetim ---------- */
$("#adm").onclick=()=>{D={name:S.name,msg:S.msg,start:S.start||"",notes:[...(S.notes||[])],fals:[...(S.fals||[])],users:[...S.users],ed:{}};fillPanel();fillSongs();keyStat();show("#panel")};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>hide("#panel"));
function fillPanel(){$("#fName").value=D.name;$("#fMsg").value=D.msg;$("#fDate").value=D.start;$("#fNotes").value=D.notes.join("\n");$("#fFal").value=D.fals.join("\n");$("#fUsers").value=D.users.join("\n");$("#perr").textContent=fbReady?"":fbMsg();
 const t=$("#pcs");t.innerHTML="";if(!R.length)t.innerHTML='<p class="empty">Panelden eklenmiş fotoğraf yok.</p>';
 R.forEach(m=>{const d=document.createElement("div");d.className="pc";const im=new Image();im.src=m.th||m.src||"";if(!im.src&&!m.n)photoSrc(m).then(u=>{if(u)im.src=u}).catch(()=>{});const w=document.createElement("div");
  const ed=()=>D.ed[m.id]=D.ed[m.id]||{cap:m.cap||"",date:m.date||""};
  const c=document.createElement("input");c.placeholder="Altyazı";c.value=(D.ed[m.id]||{}).cap??m.cap??"";c.oninput=()=>ed().cap=c.value;
  const dt=document.createElement("input");dt.type="date";dt.value=(D.ed[m.id]||{}).date??m.date??"";dt.oninput=()=>ed().date=dt.value;
  const ac=document.createElement("div");ac.className="ac";const b=document.createElement("button");b.textContent="🗑 Sil";b.onclick=async()=>{if(!confirm("Fotoğraf silinsin mi?"))return;try{await deleteDoc(doc(db,"photos",m.id));if(m.n)for(let i=0;i<m.n;i++)deleteDoc(doc(db,"photos",m.id,"chunks",String(i))).catch(()=>{});await idb("del","photo:"+m.id);const u=photoBlobUrl.get(m.id);if(u){URL.revokeObjectURL(u);photoBlobUrl.delete(m.id)}}catch(x){$("#perr").textContent="Silinemedi: "+(x.code||"hata")}};ac.appendChild(b);w.append(c,dt,ac);d.append(im,w);t.appendChild(d)})}
function fillSongs(){const t=$("#sgl");t.innerHTML="";
 CFG.songs.forEach(m=>{const d=document.createElement("div");d.className="sgr";const s=document.createElement("span");s.textContent="🎵 "+(m.t||"Şarkı");const g=document.createElement("small");g.textContent="uygulama içinde";d.append(s,g);t.appendChild(d)});
 if(!UP.length&&!CFG.songs.length)t.innerHTML='<p class="empty">Henüz şarkı yok.</p>';
 UP.forEach(m=>{const d=document.createElement("div");d.className="sgr";const i=document.createElement("input");i.value=m.t||"";i.onchange=()=>updateDoc(doc(db,"songs",m.id),{t:i.value.trim()||m.t}).catch(()=>{});
  const g=document.createElement("small");g.textContent=(m.k==="video"?"🎬 ":"🎵 ")+(m.size?kb(m.size):"bağlantı");
  const b=document.createElement("button");b.textContent="🗑";b.onclick=async()=>{if(!confirm("Şarkı silinsin mi?"))return;try{await delSong(m)}catch(x){$("#sgP").textContent="Silinemedi: "+(x.code||"hata")}};d.append(i,g,b);t.appendChild(d)})}
document.querySelectorAll(".tabs button[data-t]").forEach(b=>b.onclick=()=>{b.parentNode.querySelectorAll("button").forEach(x=>x.classList.remove("on"));document.querySelectorAll("#panel .tp").forEach(x=>x.classList.remove("on"));b.classList.add("on");$("#"+b.dataset.t).classList.add("on")});
$("#fImgPick").onclick=e=>{e.preventDefault();e.stopPropagation();$("#fImg").click()};
$("#fSongPick").onclick=e=>{e.preventDefault();e.stopPropagation();$("#fSong").click()};
$("#fImg").onchange=async e=>{const fs=[...e.target.files];e.target.value="";const pe=$("#perr"),pick=$("#fImgPick");pick.disabled=true;pe.textContent=fs.length+" fotoğraf seçildi…";if(!fs.length){pick.disabled=false;return}if(!fbReady){pick.disabled=false;pe.textContent=fbMsg()||"İnternet gerekli.";return}
 let ok=0,bad=[];for(let k=0;k<fs.length;k++){const f=fs[k];const pg=t=>pe.textContent=t;
  try{await upPhoto(f,t=>pg("Fotoğraf "+(k+1)+"/"+fs.length+" — "+t));ok++}catch(x){bad.push(f.name+": "+(x.message||x.code||"yüklenemedi"))}}
 pick.disabled=false;pe.textContent=bad.length?(ok+" yüklendi.\n⚠ "+bad.join("\n")):"✅ "+ok+" fotoğraf eklendi"};
$("#fSong").onchange=async e=>{const fs=[...e.target.files];e.target.value="";const pg=t=>$("#sgP").textContent=t,pick=$("#fSongPick");pick.disabled=true;pg(fs.length+" dosya seçildi…");if(!fs.length){pick.disabled=false;return}if(!fbReady){pick.disabled=false;return pg(fbMsg()||"İnternet gerekli.");}if(!navigator.onLine){pick.disabled=false;return pg("İnternet yok.");
 }
 let ok=0,bad=[];for(let k=0;k<fs.length;k++){const f=fs[k];try{await upSong(f,t=>pg("Dosya "+(k+1)+"/"+fs.length+" — "+t));ok++}catch(x){bad.push(f.name+": "+(x.message||x.code||"yüklenemedi"))}}
 pick.disabled=false;pg(bad.length?(ok+" yüklendi.\n⚠ "+bad.join("\n")):"✅ "+ok+" şarkı eklendi")};
$("#sgAdd").onclick=async()=>{const u=$("#sgU").value.trim(),t=$("#sgT").value.trim()||"Şarkı";if(!/^https?:\/\//i.test(u))return $("#sgP").textContent="Geçerli bir http(s) bağlantısı yaz.";if(!fbReady)return $("#sgP").textContent=fbMsg();
 try{await setDoc(doc(db,"songs",uid()),{t:t.slice(0,80),k:/\.(mp4|webm)(\?|$)/i.test(u)?"video":"audio",url:u,ts:Date.now(),by:me});$("#sgU").value=$("#sgT").value="";$("#sgP").textContent="✅ Eklendi"}catch(x){$("#sgP").textContent="Eklenemedi: "+(x.code||"hata")}};
$("#save").onclick=async()=>{if(!fbReady){$("#perr").textContent=fbMsg()||"İnternet gerekli.";return}
 const u=$("#fUsers").value.split("\n").map(x=>x.trim()).filter(Boolean);if(!u.length){$("#perr").textContent="En az bir kullanıcı adı olmalı.";return}
 const v={name:$("#fName").value.trim()||"Aslı",msg:$("#fMsg").value,start:$("#fDate").value,notes:$("#fNotes").value.split("\n").map(x=>x.trim()).filter(Boolean),fals:$("#fFal").value.split("\n").map(x=>x.trim()).filter(Boolean),users:u};
 try{await setDoc(doc(db,"site","main"),v);for(const id in D.ed){const m=R.find(x=>x.id===id);if(m)await updateDoc(doc(db,"photos",id),{cap:D.ed[id].cap,date:D.ed[id].date})}D.ed={};$("#perr").textContent="Kaydedildi ✅"}catch(e){$("#perr").textContent="Kaydedilemedi: "+(e.message||"hata")}};

/* bildirim anahtarı (yönetim) */
function keyStat(){const k=$("#kStat");if(!k)return;k.textContent=SA?"✅ Anahtar yüklü ("+SA.email.split("@")[0]+"). Uygulama kapalıyken de bildirim gider.":"❌ Henüz anahtar yüklenmedi.";$("#kDel").style.display=SA?"":"none";$("#kTest").style.display=SA?"":"none"}
$("#fKey").onchange=async e=>{const f=e.target.files[0];e.target.value="";const pe=$("#kP");if(!f)return;if(!fbReady)return pe.textContent=fbMsg()||"İnternet gerekli.";
 try{let j;try{j=JSON.parse(await f.text())}catch(x){throw new Error("Dosya okunamadı. Firebase'den indirdiğin .json dosyasını seç.")}
  if(j.type!=="service_account"||!j.private_key||!j.client_email)throw new Error("Bu dosya hizmet hesabı anahtarı değil (google-services.json değil, 'Yeni özel anahtar oluştur' ile inen dosya olmalı).");
  if(FB.projectId&&j.project_id!==FB.projectId)throw new Error("Bu anahtar başka bir Firebase projesine ait ("+j.project_id+").");
  pe.textContent="⏳ Kontrol ediliyor…";const cand={email:j.client_email,key:j.private_key,project:j.project_id,ts:Date.now()};const old=SA;SA=cand;gt=null;
  try{await gToken()}catch(x){SA=old;throw new Error("Anahtar Google'da doğrulanamadı: "+x.message)}
  await setDoc(doc(db,"cfg","fcm"),cand);pe.textContent="✅ Kaydedildi ve doğrulandı!"}catch(x){pe.textContent="⚠ "+(x.message||x.code||"Kaydedilemedi")}};
$("#kDel").onclick=async()=>{if(!confirm("Bildirim anahtarı kaldırılsın mı?"))return;try{await deleteDoc(doc(db,"cfg","fcm"));$("#kP").textContent="Kaldırıldı."}catch(x){$("#kP").textContent="⚠ "+(x.code||"hata")}};
$("#kTest").onclick=async()=>{const pe=$("#kP");pe.textContent="⏳ 5 saniye içinde uygulamayı kapat veya ana ekrana dön…";
 setTimeout(async()=>{const n=await sendPush("🔔 Deneme","Uygulama kapalıyken bildirim çalışıyor 💖",true);pe.textContent=n?"✅ "+n+" telefona gönderildi.":"⚠ Gönderilemedi: "+(pushErr||"kayıtlı telefon yok (iki telefonda da uygulamayı açıp bildirime izin verin)")},5000)};

/* ---------- üst simge (fotoğraflardan biri) ---------- */
const icKey=()=>{try{return localStorage.getItem("pr_ic")||""}catch(e){return ""}};
function applyIcon(){const k=icKey(),m=k&&IM().find(x=>(x.id||x.src)===k),src=m&&(m.th||m.src);
 document.querySelectorAll("img.logo.pic").forEach(i=>{if(src&&i.getAttribute("src")!==src)i.src=src});
 document.body.classList.toggle("hasic",!!src)}
function fillIcons(){const b=$("#icL");if(!b)return;b.innerHTML="";const cur=icKey();
 const mk=(key,el)=>{const x=document.createElement("button");x.type="button";x.className="icb"+(cur===key?" on":"");x.appendChild(el);
  x.onclick=()=>{try{key?localStorage.setItem("pr_ic",key):localStorage.removeItem("pr_ic")}catch(e){}applyIcon();fillIcons()};b.appendChild(x)};
 const d=document.createElement("span");d.textContent="👑";mk("",d);
 IM().forEach(m=>{const i=new Image();i.decoding="async";i.loading="lazy";i.alt="";i.src=m.th||m.src;mk(m.id||m.src,i)})}
document.querySelectorAll("svg.logo").forEach(sv=>{const i=new Image();i.className="logo pic";i.alt="";sv.after(i)});
/* ---------- güncelleme (GitHub Releases) ---------- */
const REPO="Ecy25/prenssmgh";let UPD=null,updBusy=false;
async function getText(u){if(NATIVE){const r=await CapacitorHttp.request({method:"GET",url:u,connectTimeout:10000,readTimeout:15000,responseType:"text"});if(r.status>=400)throw new Error("HTTP "+r.status);return typeof r.data==="string"?r.data:JSON.stringify(r.data)}
 const r=await fetch(u);if(!r.ok)throw new Error("HTTP "+r.status);return r.text()}
async function latestRel(){
 try{const x=await withTO(getText("https://github.com/"+REPO+"/releases.atom"),12000),m=/\/releases\/tag\/(v?[\d.]+)/.exec(x);
  if(m)return{tag:m[1],url:"https://github.com/"+REPO+"/releases/latest/download/app-debug.apk"}}catch(e){}
 const r=await withTO(http("GET","https://api.github.com/repos/"+REPO+"/releases/latest",{Accept:"application/vnd.github+json"}),12000);
 const a=(r.assets||[]).find(x=>/\.apk$/i.test(x.name));return a?{tag:r.tag_name,url:a.browser_download_url}:null}
function updUi(msg){const st=$("#uStat"),bt=$("#uGo"),v=$("#uVer");if(!st)return;if(v)v.textContent=BUILD?"1."+BUILD:"geliştirme";
 st.textContent=msg||(UPD?"Yeni sürüm hazır: "+UPD.tag:"Uygulama güncel");st.classList.toggle("new",!!UPD);bt.textContent=UPD?(NATIVE?"İndir ve kur":"Yeni sürümü aç"):"Kontrol et";bt.dataset.m=UPD?"dl":"chk";bt.disabled=updBusy}
function upBar(){if(!UPD)return;$("#upT").textContent="Yeni sürüm hazır · "+UPD.tag;$("#upGo").textContent=NATIVE?"İndir ve kur":"Yeni sürümü aç";$("#upBar").classList.add("on")}
async function updOpen(){if(!UPD||updBusy)return;updBusy=true;updUi("Güncelleme indiriliyor…");
 try{
  if(NATIVE){
   const path="Prensesimm-"+UPD.tag+".apk";
   await Filesystem.downloadFile({url:UPD.url,path,directory:Directory.Cache,progress:true,headers:{Accept:"application/vnd.android.package-archive"}});
   const stat=await Filesystem.stat({path,directory:Directory.Cache});
   if(!stat.size||stat.size<100000)throw new Error("İndirilen APK geçerli görünmüyor");
   const uri=await Filesystem.getUri({path,directory:Directory.Cache});
   await FileOpener.open({filePath:uri.uri,contentType:"application/vnd.android.package-archive",openWithDefault:true});
   updBusy=false;updUi("Kurulum açıldı — "+UPD.tag);
  }else{
   updBusy=false;Browser.open({url:UPD.url}).catch(()=>window.open(UPD.url,"_system"));updUi("Yeni sürüm indiriliyor…");
  }
 }catch(e){updBusy=false;updUi("İndirilemedi: "+(e.message||"dosya açma hatası"));Browser.open({url:UPD.url}).catch(()=>window.open(UPD.url,"_system"))}}
async function checkUpdate(silent){if(updBusy)return;updBusy=true;if(!silent)updUi("Kontrol ediliyor…");
 try{const r=await latestRel(),n=r?parseInt(String(r.tag).split(".").pop(),10)||0:0;
  UPD=r&&n>BUILD?{n,tag:r.tag,url:r.url}:null;updBusy=false;updUi(r?null:"Henüz yayınlanmış sürüm yok");if(UPD&&silent)upBar()}
 catch(e){UPD=null;updBusy=false;if(!silent)updUi("Kontrol edilemedi, internetini kontrol et")}}
$("#uGo").onclick=()=>{$("#uGo").dataset.m==="dl"?updOpen():checkUpdate(false)};$("#upGo").onclick=updOpen;$("#upX").onclick=()=>$("#upBar").classList.remove("on");

/* ---------- geri tuşu (Android) ---------- */
function back(){
 if($("#dmMenu").classList.contains("on")){closeMenu();return true}
 if($("#dmEmo").classList.contains("on")){$("#dmEmo").classList.remove("on");return true}
 if($("#lb").style.display==="flex"){closeLb();return true}
 for(const id of ["#panel","#set"])if($(id).style.display==="flex"){hide(id);return true}
 if(dmShown()){closeDM();return true}
 if($("#pl").classList.contains("open")){$("#pOpen").click();return true}
 return false}
if(NATIVE)App.addListener("backButton",()=>{if(!back()){try{App.minimizeApp()}catch(e){App.exitApp()}}});

/* ---------- giriş ---------- */
try{$("#un").value=localStorage.getItem("pr_u")||""}catch(e){}
function login(){const u=nu($("#un").value);if(!u){$("#gerr").textContent="Kullanıcı adını yaz 💗";return}
 if(!S.users.map(nu).includes(u)){$("#gerr").textContent="Bu kullanıcı adı tanımlı değil 🙈";return}
 me=u;meName=$("#un").value.trim();try{localStorage.setItem("pr_u",meName)}catch(e){}
 $("#gate").style.cssText="opacity:0;transition:opacity .6s;pointer-events:none";setTimeout(()=>$("#gate").style.display="none",650);
 $("#adm").style.display=isAdm()?"":"none";$("#dmB").style.display="flex";$("#setB").style.display="flex";
 askPerm();startMedia();dmStart();if(pref.au)setTimeout(()=>checkUpdate(true),6000)}
$("#enter").onclick=login;$("#un").onkeydown=e=>{if(e.key==="Enter")login()};

/* ---------- başlat ---------- */
function startSync(){
 onSnapshot(doc(db,"site","main"),s=>{if(s.exists()){Object.assign(S,s.data());render();if(me)hdr()}},syncErr);
 onSnapshot(query(collection(db,"photos"),orderBy("ts")),s=>{R=s.docs.map(d=>({id:d.id,...d.data()}));renderGal()},syncErr);
 onSnapshot(query(collection(db,"songs"),orderBy("ts")),s=>{UP=s.docs.map(d=>({id:d.id,...d.data()})).filter(m=>m.url||m.n);songsChanged()},syncErr);
 onSnapshot(query(collection(db,"radios"),orderBy("ts")),s=>{RD=s.docs.map(d=>({id:d.id,...d.data()})).filter(r=>r.url);rlist()},()=>{});
 onSnapshot(doc(db,"cfg","fcm"),s=>{const d=s.exists()?s.data():null;SA=d&&d.key&&d.email?d:null;gt=null;connSync();keyStat()},()=>{})}
let fbTry=0;
async function initFb(){if(fbReady||fbBusy)return;fbBusy=true;
 try{const app=getApps().length?getApp():initializeApp(FB);
  if(!db){const o={experimentalForceLongPolling:true};
   try{db=initializeFirestore(app,{...o,localCache:persistentLocalCache({tabManager:persistentSingleTabManager()})})}
   catch(e){try{db=initializeFirestore(app,o)}catch(x){db=getFirestore(app)}}}
  await Promise.race([signInAnonymously(getAuth(app)),new Promise((_,j)=>setTimeout(()=>j(new Error("zaman aşımı")),15000))]);fbReady=true;fbErr="";fbTry=0;
  if(!synced){synced=true;startSync()}
  if(me)dmStart();netNote();connSync()}
 catch(e){fbReady=false;fbErr=(e&&(e.code||e.message))||"hata";setTimeout(initFb,Math.min(3000*++fbTry,30000));netNote();connSync()}
 finally{fbBusy=false}}
fetch("media.json").then(r=>r.json()).then(c=>{CFG=c;S={...c.site};S.users=S.users||["ecy2525","asli"];render();initFb();
 try{const u=localStorage.getItem("pr_u");if(u&&S.users.map(nu).includes(nu(u))){$("#gate").style.transition="none";login()}}catch(e){}});
