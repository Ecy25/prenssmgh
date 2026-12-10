import {Capacitor} from "@capacitor/core";
import {App} from "@capacitor/app";
import {PushNotifications} from "@capacitor/push-notifications";
import {LocalNotifications} from "@capacitor/local-notifications";
import {initializeApp} from "firebase/app";
import {getAuth,signInAnonymously} from "firebase/auth";
import {getFirestore,collection,doc,setDoc,addDoc,deleteDoc,onSnapshot,query,orderBy,limit} from "firebase/firestore";
import FB from "./fbconfig.js";

const $=s=>document.querySelector(s);
const NATIVE=Capacitor.isNativePlatform();
let CFG,S,R=[],M=[],A=[],P={},unread=0,me="",meName="",active=true,db=null,fbReady=false,dmOn=false,firstM=true,firstA=true,profOnce=false,D=null;
const IM=()=>CFG.photos.concat(R);
const nu=t=>String(t).toLocaleLowerCase("tr").replace(/[ıİ]/g,"i").replace(/ş/g,"s").replace(/ğ/g,"g").replace(/ü/g,"u").replace(/ö/g,"o").replace(/ç/g,"c").replace(/[^a-z0-9]/g,"");
const fmt=t=>isFinite(t)?Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0"):"0:00";
const show=id=>$(id).style.display="flex",hide=id=>$(id).style.display="none";
const isAdm=()=>me===nu("ecy2525");
const nameOf=f=>f===nu("ecy2525")?"ecy2525":(S?S.name:f);
const fdate=d=>new Date(d+"T00:00:00").toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric"});
const pref={n:1,s:1,v:1};try{Object.assign(pref,JSON.parse(localStorage.getItem("pr_pref")||"{}"))}catch(e){}
const savePref=()=>{try{localStorage.setItem("pr_pref",JSON.stringify(pref))}catch(e){}};

/* ---------- içerik ---------- */
function render(){
 $("#name").textContent=S.name;$("#msg").textContent=S.msg;
 const g=$("#gal");g.innerHTML="";
 IM().forEach((im,i)=>{const c=document.createElement("div");c.className="pol rv";c.style.setProperty("--r",((i*37)%7-3)+"deg");
  const p=new Image();p.src=im.src;p.alt=im.cap||"Anımız";p.loading="lazy";
  const sh=document.createElement("div");sh.className="sh";
  const t=document.createElement("b");t.textContent=im.cap||"";const d=document.createElement("small");d.textContent=im.date?fdate(im.date):"";
  c.append(p,sh,t,d);c.onclick=()=>openLb(i);g.appendChild(c)});
 $("#galE").textContent=IM().length?"":"Henüz fotoğraf yok… yakında burası anılarla dolacak 💗";
 const n=$("#notes");n.innerHTML="";(S.notes||[]).forEach(t=>{const d=document.createElement("div");d.className="note rv";d.textContent=t;n.appendChild(d)});
 tick();reveal();
}
function tick(){const c=$("#cnt"),l=$("#cntl");if(!S||!S.start){c.innerHTML="";l.textContent="";return}
 let ms=Date.now()-new Date(S.start+"T00:00:00");if(ms<0)ms=0;
 const d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60,s=Math.floor(ms/1e3)%60;
 c.innerHTML=[[d,"gün"],[h,"saat"],[m,"dakika"],[s,"saniye"]].map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join("");l.textContent="Seninle geçen her an çok değerli 💖"}
setInterval(tick,2000); // 1000ms -> 2000ms (Performans için yavaşlatıldı)
function heart(){const e=document.createElement("div");e.className="h";e.textContent=["💖","💗","💕","🌸","✨"][Math.random()*5|0];e.style.left=Math.random()*100+"%";e.style.fontSize=12+Math.random()*24+"px";e.style.animationDuration=6+Math.random()*7+"s";$("#hearts").appendChild(e);setTimeout(()=>e.remove(),14000)}

// Kalp animasyonunu yavaşlat ve arka planda durdur
let heartTimer = setInterval(heart, 1200); 
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearInterval(heartTimer);
  } else {
    clearInterval(heartTimer);
    heartTimer = setInterval(heart, 1200);
  }
});

const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
function reveal(){
  const doReveal = () => document.querySelectorAll(".rv:not(.in)").forEach(e=>io.observe(e));
  if (window.requestIdleCallback) {
    requestIdleCallback(doReveal, { timeout: 1000 });
  } else {
    setTimeout(doReveal, 100);
  }
}
document.addEventListener("pointerdown",e=>{const b=e.target.closest(".btn,.tabs button,#pl button,.send");if(!b)return;
 const r=b.getBoundingClientRect(),z=Math.max(r.width,r.height)*2,s=document.createElement("span");s.className="rp";
 s.style.cssText=`width:${z}px;height:${z}px;left:${e.clientX-r.left-z/2}px;top:${e.clientY-r.top-z/2}px`;b.appendChild(s);setTimeout(()=>s.remove(),650);
 try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}});
/* lightbox */
let li=0,sl=null;
function showLb(i){const L=IM();if(!L.length)return;li=(i+L.length)%L.length;const el=$("#lb img");el.classList.add("o");
 setTimeout(()=>{const m=L[li];el.src=m.src;$("#lbc").textContent=m.cap||"";$("#lbn").textContent=(li+1)+" / "+L.length+(m.date?" · "+fdate(m.date):"");el.classList.remove("o")},220)}
function openLb(i){$("#lb").style.display="flex";showLb(i)}
function closeLb(){$("#lb").style.display="none";stopSl()}
function stopSl(){clearInterval(sl);sl=null;$("#lbp").textContent="▶ Slayt"}
$("#lbx").onclick=closeLb;$("#lbL").onclick=e=>{e.stopPropagation();showLb(li-1)};$("#lbR").onclick=e=>{e.stopPropagation();showLb(li+1)};
$("#lbp").onclick=e=>{e.stopPropagation();if(sl)return stopSl();$("#lbp").textContent="⏸ Durdur";sl=setInterval(()=>showLb(li+1),3200)};
$("#lb").onclick=e=>{if(e.target.id==="lb")closeLb()};
let tx=0;$("#lb").addEventListener("touchstart",e=>tx=e.touches[0].clientX,{passive:true});
$("#lb").addEventListener("touchend",e=>{const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>50)showLb(li+(d<0?1:-1))});
/* fal */
let lastF=-1;
$("#falB").onclick=()=>{const f=S.fals||[],t=$("#falT");if(!f.length)return;const b=$("#ball");b.classList.add("sh");t.classList.add("o");$("#falB").disabled=true;
 setTimeout(()=>{let k;do{k=Math.random()*f.length|0}while(f.length>1&&k===lastF);lastF=k;t.textContent=f[k];t.classList.remove("o");b.classList.remove("sh");$("#falB").disabled=false;$("#falB").textContent="Bir fal daha 🔮";for(let i=0;i<8;i++)setTimeout(heart,i*90)},900)};
$("#ball").onclick=()=>$("#falB").click();

/* ---------- medya oynatıcı ---------- */
const med=$("#med");let qi=0,shuf=false,rep=false,errN=0,started=false;
function setPP(on){$("#pPlay").textContent=on?"⏸":"▶";$("#pl").classList.toggle("pp",on)}
function load(i,play=true){const L=CFG.songs;if(!L.length)return;qi=(i+L.length)%L.length;const m=L[qi];
 med.src=m.src;med.classList.toggle("vid",m.k==="video");$("#plT").textContent=m.t||"Şarkı "+(qi+1);$("#plS").textContent=(qi+1)+" / "+L.length+(m.k==="video"?" · video":"");
 if(play)med.play().catch(()=>setPP(false));plist()}
function next(d=1){const L=CFG.songs;if(!L.length)return;load(shuf&&L.length>1?(qi+1+Math.random()*(L.length-1)|0):qi+d)}
function plist(){const p=$("#pList");p.innerHTML="";CFG.songs.forEach((m,i)=>{const d=document.createElement("div");d.className="it"+(i===qi?" on":"");const s=document.createElement("span");s.textContent=(i+1)+". "+(m.t||"Şarkı");d.append(m.k==="video"?"🎬":"🎵",s);d.onclick=()=>load(i);p.appendChild(d)})}
function startMedia(){if(started||!CFG.songs.length)return;started=true;$("#pl").style.display="block";med.volume=.7;load(0)}
med.onplay=()=>setPP(true);med.onpause=()=>setPP(false);
med.onended=()=>{if(rep){med.currentTime=0;med.play()}else next()};
med.onerror=()=>{if(++errN<CFG.songs.length)next();else setPP(false)};med.onloadeddata=()=>errN=0;
med.ontimeupdate=()=>{$("#pCur").textContent=fmt(med.currentTime);$("#pDur").textContent=fmt(med.duration);if(med.duration)$("#pSeek").value=med.currentTime/med.duration*1000};
$("#pSeek").oninput=e=>{if(med.duration)med.currentTime=e.target.value/1000*med.duration};
$("#pVol").oninput=e=>med.volume=e.target.value/100;
$("#pPlay").onclick=()=>{med.paused?med.play().catch(()=>{}):med.pause()};
$("#pNext").onclick=()=>next(1);$("#pPrev").onclick=()=>{if(med.currentTime>3)med.currentTime=0;else next(-1)};
$("#pOpen").onclick=()=>{const o=$("#pl").classList.toggle("open");$("#pOpen").textContent=o?"⌃":"⌄"};
$("#pShuf").onclick=e=>{shuf=!shuf;e.currentTarget.classList.toggle("on",shuf)};$("#pRep").onclick=e=>{rep=!rep;e.currentTarget.classList.toggle("on",rep)};
/* arka plan resimleri */
function bgFlash(){const L=IM();if(!me||!L.length)return;const el=$("#bgi");el.style.backgroundImage='url("'+L[Math.random()*L.length|0].src+'")';el.classList.add("on");setTimeout(()=>el.classList.remove("on"),5500)}
setTimeout(bgFlash,7000);setInterval(bgFlash,24000);

/* ---------- bildirim ---------- */
let bc=null,tT=null;
if(NATIVE)App.addListener("appStateChange",s=>active=s.isActive);
document.addEventListener("visibilitychange",()=>{if(!NATIVE)active=!document.hidden});
function beep(){try{bc=bc||new (window.AudioContext||window.webkitAudioContext)();bc.resume();[880,1320].forEach((f,i)=>{const o=bc.createOscillator(),g=bc.createGain(),t=bc.currentTime+i*.14;o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.2,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g).connect(bc.destination);o.start(t);o.stop(t+.3)})}catch(e){}}
function toast(t,b){const el=$("#toast");el.innerHTML="";const x=document.createElement("b");x.textContent=t;const y=document.createElement("span");y.textContent=b;el.append(x,y);el.classList.add("on");clearTimeout(tT);tT=setTimeout(()=>el.classList.remove("on"),4500)}
$("#toast").onclick=()=>{$("#toast").classList.remove("on");openDM()};
async function sysNotify(t,b){try{if(NATIVE)await LocalNotifications.schedule({notifications:[{id:Date.now()%2147483000,title:t,body:b}]});else if("Notification" in window&&Notification.permission==="granted")new Notification(t,{body:b})}catch(e){}}
function notify(t,b){toast(t,b);if(pref.s)beep();if(pref.v)try{navigator.vibrate&&navigator.vibrate([120,60,120])}catch(e){}
 if(!active&&pref.n&&!(NATIVE&&CFG.push))sysNotify(t,b)}
async function askPerm(){try{if(NATIVE){await LocalNotifications.requestPermissions();if(CFG.push){const p=await PushNotifications.requestPermissions();if(p.receive==="granted"){await PushNotifications.register()}}}
 else if("Notification" in window&&Notification.permission==="default")await Notification.requestPermission()}catch(e){}}
if(NATIVE)PushNotifications.addListener("registration",t=>{if(db&&me)setDoc(doc(db,"tokens",me),{token:t.value,ts:Date.now()}).catch(()=>{})});

/* ---------- mesajlaşma ---------- */
const seenGet=()=>{try{return +localStorage.getItem("pr_seen")||0}catch(e){return 0}},seenSet=()=>{try{localStorage.setItem("pr_seen",Date.now())}catch(e){}};
function avEl(u){const p=P[u]||{},d=document.createElement("div");d.className="av";if(p.pic){const i=new Image();i.src=p.pic;d.appendChild(i)}else d.textContent=(p.name||nameOf(u)||"?").charAt(0).toUpperCase();return d}
function dmRender(){const box=$("#dmMsgs"),al=S.users.map(nu),all=M.filter(d=>al.includes(d.from)).map(d=>({...d,k:"m"})).concat(A.map(d=>({...d,k:"a"}))).sort((a,b)=>a.ts-b.ts);box.innerHTML="";
 all.forEach(d=>{const tm=new Date(d.ts).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"});
  if(d.k==="a"){const e=document.createElement("div");e.className="dmb an";const t=document.createElement("span");t.textContent="📣 "+d.text;const s=document.createElement("small");s.textContent="Duyuru · "+tm;e.append(t,s);box.appendChild(e);return}
  const mine=d.from===me,r=document.createElement("div");r.className="dmr "+(mine?"me":"ot");const e=document.createElement("div");e.className="dmb "+(mine?"me":"ot");
  const t=document.createElement("span");t.textContent=d.text;const s=document.createElement("small");s.textContent=((P[d.from]||{}).name||nameOf(d.from))+" · "+tm;e.append(t,s);r.append(avEl(d.from),e);box.appendChild(r)});
 box.scrollTop=1e9}
function hdr(){const o=S.users.map(nu).find(u=>u!==me)||"",a=$("#dmAv");a.innerHTML="";a.appendChild(avEl(o));$("#dmTt").textContent=(P[o]||{}).name||nameOf(o)||"Mesajlar";const m=$("#myAv");if(m){m.innerHTML="";m.appendChild(avEl(me))}}
function badge(){const b=$("#dmBd");b.textContent=unread;b.style.display=unread?"flex":"none"}
function incoming(t,b){if($("#dm").classList.contains("show")&&active){seenSet();return}unread++;badge();notify(t,b)}
function openDM(){const d=$("#dm");d.style.display="flex";requestAnimationFrame(()=>d.classList.toggle("show"));unread=0;badge();seenSet();dmRender()}
$("#dmB").onclick=openDM;$("#dmX").onclick=()=>$("#dm").classList.remove("show");
async function dmSend(a){const t=$("#dmI").value.trim();if(!t||!db)return;$("#dmI").value="";try{await addDoc(collection(db,a?"ann":"msgs"),{from:me,text:t.slice(0,1000),ts:Date.now()});seenSet()}catch(e){$("#dmNote").textContent="Gönderilemedi 💔 (internet?)"}}
$("#dmS").onclick=()=>dmSend(false);$("#dmAnn").onclick=()=>dmSend(true);$("#dmI").onkeydown=e=>{if(e.key==="Enter")dmSend(false)};
function dmStart(){if(dmOn)return;$("#dmB").style.display="flex";$("#setB").style.display="flex";$("#dmAnn").style.display=isAdm()?"flex":"none";hdr();
 if(!fbReady){$("#dmNote").textContent="Bağlanıyor… (mesajlaşma için internet gerekli)";return}
 dmOn=true;$("#dmNote").textContent="";$("#dmI").disabled=false;
 const seen=seenGet(),cb=()=>{if($("#dm").classList.contains("show"))dmRender()};
 onSnapshot(collection(db,"profiles"),s=>{P={};s.docs.forEach(x=>{const d=x.data();if(d&&d.u)P[d.u]=d});hdr();cb();
  if(!profOnce&&!s.metadata.fromCache){profOnce=true;const my=meName||nameOf(me);if(!P[me]||P[me].name!==my)setDoc(doc(db,"profiles",me),{u:me,name:my,pic:(P[me]||{}).pic||""}).catch(()=>{})}});
 onSnapshot(query(collection(db,"msgs"),orderBy("ts","desc"),limit(150)),s=>{const w=s.docChanges();M=s.docs.map(x=>x.data());
  if(firstM){firstM=false;const n=M.filter(d=>d.from!==me&&d.ts>seen).length;if(n){unread=n;badge();notify("💌 Okunmamış mesaj",n+" yeni mesajın var")}}
  else w.forEach(c=>{if(c.type==="added"){const d=c.doc.data();if(d.from!==me)incoming("💌 "+((P[d.from]||{}).name||nameOf(d.from)),d.text)}});cb()});
 onSnapshot(query(collection(db,"ann"),orderBy("ts","desc"),limit(50)),s=>{const w=s.docChanges();A=s.docs.map(x=>x.data());
  if(firstA){firstA=false;const n=A.filter(d=>d.from!==me&&d.ts>seen).length;if(n){unread+=n;badge();notify("📣 Duyuru",A[0].text)}}
  else w.forEach(c=>{if(c.type==="added"){const d=c.doc.data();if(d.from!==me)incoming("📣 Duyuru",d.text)}});cb()})}
/* ayarlar + profil */
function setSync(){$("#sN").checked=!!pref.n;$("#sS").checked=!!pref.s;$("#sV").checked=!!pref.v}
$("#setB").onclick=()=>{hdr();setSync();$("#sErr").textContent="";show("#set")};$("#sClose").onclick=()=>hide("#set");
$("#sS").onchange=e=>{pref.s=e.target.checked?1:0;savePref()};$("#sV").onchange=e=>{pref.v=e.target.checked?1:0;savePref()};
$("#sN").onchange=async e=>{pref.n=e.target.checked?1:0;savePref();if(pref.n)await askPerm()};
$("#sTest").onclick=()=>{toast("🔔 Deneme","Bildirimler çalışıyor 💖");if(pref.s)beep();if(pref.v)try{navigator.vibrate&&navigator.vibrate([120,60,120])}catch(e){}sysNotify("🔔 Deneme","Bildirimler çalışıyor 💖")};
function shr(f,n,q){return new Promise((res,rej)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const c=document.createElement("canvas");
 if(q.sq){const z=Math.min(i.width,i.height);c.width=c.height=Math.min(n,z);c.getContext("2d").drawImage(i,(i.width-z)/2,(i.height-z)/2,z,z,0,0,c.width,c.height)}
 else{const r=Math.min(1,n/Math.max(i.width,i.height));c.width=i.width*r;c.height=i.height*r;c.getContext("2d").drawImage(i,0,0,c.width,c.height)}
 URL.revokeObjectURL(u);res(c.toDataURL("image/jpeg",q.q))};i.onerror=rej;i.src=u})}
$("#fPic").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;if(!fbReady){$("#sErr").textContent="Profil için internet gerekli.";return}
 try{const pic=await shr(f,160,{sq:1,q:.82});await setDoc(doc(db,"profiles",me),{u:me,name:meName||nameOf(me),pic});$("#sErr").textContent=""}catch(x){$("#sErr").textContent="Fotoğraf kaydedilemedi."}};

/* ---------- yönetim ---------- */
$("#adm").onclick=()=>{D={name:S.name,msg:S.msg,start:S.start||"",notes:[...(S.notes||[])],fals:[...(S.fals||[])],users:[...S.users],caps:{}};fillPanel();show("#panel")};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>hide("#panel"));
function fillPanel(){$("#fName").value=D.name;$("#fMsg").value=D.msg;$("#fDate").value=D.start;$("#fNotes").value=D.notes.join("\n");$("#fFal").value=D.fals.join("\n");$("#fUsers").value=D.users.join("\n");$("#perr").textContent="";
 const t=$("#pcs");t.innerHTML="";if(!R.length)t.innerHTML='<p class="empty">Panelden eklenmiş fotoğraf yok.</p>';
 R.forEach(m=>{const d=document.createElement("div");d.className="pc";const im=new Image();im.src=m.src;const w=document.createElement("div");
  const c=document.createElement("input");c.placeholder="Altyazı";c.value=D.caps[m.id]??m.cap??"";c.oninput=()=>D.caps[m.id]=c.value;
  const ac=document.createElement("div");ac.className="ac";const b=document.createElement("button");b.textContent="🗑 Sil";b.onclick=async()=>{await deleteDoc(doc(db,"photos",m.id))};ac.appendChild(b);w.append(c,ac);d.append(im,w);t.appendChild(d)})}
document.querySelectorAll(".tabs button[data-t]").forEach(b=>b.onclick=()=>{b.parentNode.querySelectorAll("button").forEach(x=>x.classList.remove("on"));document.querySelectorAll("#panel .tp").forEach(x=>x.classList.remove("on"));b.classList.add("on");$("#"+b.dataset.t).classList.add("on")});
$("#fImg").onchange=async e=>{if(!fbReady){$("#perr").textContent="İnternet gerekli.";return}$("#perr").textContent="Fotoğraflar yükleniyor…";
 for(const f of e.target.files){try{await addDoc(collection(db,"photos"),{src:await shr(f,900,{q:.7}),cap:"",date:new Date(f.lastModified).toISOString().slice(0,10),ts:Date.now()})}catch(x){$("#perr").textContent="Bir fotoğraf yüklenemedi."}}e.target.value="";if($("#perr").textContent.startsWith("Fotoğraflar"))$("#perr").textContent=""};
$("#save").onclick=async()=>{if(!fbReady){$("#perr").textContent="İnternet gerekli.";return}
 const u=$("#fUsers").value.split("\n").map(x=>x.trim()).filter(Boolean);if(!u.length){$("#perr").textContent="En az bir kullanıcı adı olmalı.";return}
 const v={name:$("#fName").value.trim()||"Aslı",msg:$("#fMsg").value,start:$("#fDate").value,notes:$("#fNotes").value.split("\n").map(x=>x.trim()).filter(Boolean),fals:$("#fFal").value.split("\n").map(x=>x.trim()).filter(Boolean),users:u};
 try{await setDoc(doc(db,"site","main"),v);for(const id in D.caps){const m=R.find(x=>x.id===id);if(m)await setDoc(doc(db,"photos",id),{src:m.src,cap:D.caps[id],date:m.date||"",ts:m.ts})}$("#perr").textContent="Kaydedildi ✅"}catch(e){$("#perr").textContent="Kaydedilemedi: "+(e.message||"hata")}};

/* ---------- giriş ---------- */
try{$("#un").value=localStorage.getItem("pr_u")||""}catch(e){}
function login(){const u=nu($("#un").value);if(!u){$("#gerr").textContent="Kullanıcı adını yaz 💗";return}
 if(!S.users.map(nu).includes(u)){$("#gerr").textContent="Bu kullanıcı adı tanımlı değil 🙈";return}
 me=u;meName=$("#un").value.trim();try{localStorage.setItem("pr_u",meName)}catch(e){}
 $("#gate").style.cssText="opacity:0;transition:opacity .6s;pointer-events:none";setTimeout(()=>$("#gate").style.display="none",650);
 $("#adm").style.display=isAdm()?"":"none";$("#dmB").style.display="flex";$("#setB").style.display="flex";
 askPerm();startMedia();dmStart()}
$("#enter").onclick=login;$("#un").onkeydown=e=>{if(e.key==="Enter")login()};

/* ---------- başlat ---------- */
async function initFb(){try{const app=initializeApp(FB);db=getFirestore(app);await signInAnonymously(getAuth(app));fbReady=true;
 onSnapshot(doc(db,"site","main"),s=>{if(s.exists()){Object.assign(S,s.data());render();if(me)hdr()}});
 onSnapshot(query(collection(db,"photos"),orderBy("ts")),s=>{R=s.docs.map(d=>({id:d.id,...d.data()}));render()});
 if(me)dmStart()}catch(e){fbReady=false}}
fetch("media.json").then(r=>r.json()).then(c=>{CFG=c;S={...c.site};S.users=S.users||["ecy2525","asli"];render();initFb()});
