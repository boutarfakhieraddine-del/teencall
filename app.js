var $=function(id){return document.getElementById(id);};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
var store={get:function(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
var ICON={phone:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z"/></svg>',vid:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m23 7-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',trash:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>'};
var peer=null,myName="",myId="",stream=null,remoteStream=null,call=null,pending=null;
var mode="idle",videoCall=false,swapped=false,facing="user",secs=0,timerInt=null,ringInt=null,outTimeout=null,joined=false,detailContact=null;
var prefs=store.get("tc_prefs",{quality:"vga",mirror:true,motion:false,sound:true});
var contacts=store.get("tc_contacts",null),recents=store.get("tc_recents",[]);
if(!contacts){contacts=[{name:"sara-26",at:Date.now()-86400000,demo:true},{name:"omar-26",at:Date.now()-172800000,demo:true}];store.set("tc_contacts",contacts);store.set("tc_seeded",true);}
var Q={qvga:{width:{ideal:320},height:{ideal:240}},vga:{width:{ideal:640},height:{ideal:480}},hd:{width:{ideal:1280},height:{ideal:720}}};
var actx=null,master=null;
function audio(){if(!actx){try{actx=new (window.AudioContext||window.webkitAudioContext)();master=actx.createGain();master.gain.value=prefs.sound?1:0;master.connect(actx.destination);}catch(e){}}if(actx&&actx.state==="suspended"){actx.resume().catch(function(){});}return actx;}
function beep(f,d,type,g,when){var c=audio();if(!c||!master)return;var t=c.currentTime+(when||0);var o=c.createOscillator(),v=c.createGain();o.type=type||"sine";o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g||.12,t+.02);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v);v.connect(master);o.start(t);o.stop(t+d+.05);}
var sfx={connect:function(){beep(523,.14,"sine",.12);beep(659,.14,"sine",.12,.12);beep(784,.2,"sine",.12,.24);},end:function(){beep(392,.12,"sine",.1);beep(262,.2,"sine",.1,.12);},tap:function(){beep(880,.05,"triangle",.05);}};
function ringStop(){if(ringInt){clearInterval(ringInt);ringInt=null;}}
function ringStart(kind){ringStop();if(kind==="in"){ringInt=setInterval(function(){beep(880,.18,"sine",.14);beep(660,.18,"sine",.14,.22);},1400);beep(880,.18,"sine",.14);beep(660,.18,"sine",.14,.22);}else{ringInt=setInterval(function(){beep(440,.35,"sine",.07);},2200);beep(440,.35,"sine",.07);}}
function toast(msg,type,action){var t=document.createElement("div");t.className="toast "+(type||"info");t.innerHTML='<span class="tdot"></span><span>'+esc(msg)+'</span>';if(action){var b=document.createElement("button");b.textContent=action.label;b.onclick=function(){action.fn();t.remove();};t.appendChild(b);}$("toasts").appendChild(t);setTimeout(function(){t.style.opacity="0";t.style.transition="opacity .4s";setTimeout(function(){t.remove();},420);},action?6000:3600);}
function setLog(msg,type){var l=$("joinLog");l.textContent=msg;l.className="hint"+(type?" "+type:"");}
function setConn(state){var p=$("connPill");p.className="pill "+(state==="on"?"on":state==="mid"?"mid":state==="off"?"off":"");$("connText").textContent=state==="on"?"متصل":state==="mid"?"يعاود الاتصال…":state==="off"?"انقطع الاتصال":"غير متصل";}
function slug(v){return String(v||"").trim().toLowerCase().replace(/\s+/g,"-").replace(/[^a-z0-9\-_]/g,"").replace(/^-+|-+$/g,"").slice(0,20);}
function fmt(s){return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
function ago(t){var m=Math.floor((Date.now()-t)/60000);if(m<1)return"الآن";if(m<60)return"قبل "+m+" د";var h=Math.floor(m/60);if(h<24)return"قبل "+h+" س";return"قبل "+Math.floor(h/24)+" ي";}
function initial(n){return (n||"؟").charAt(0).toUpperCase();}
function showScreen(which){$("lobby").hidden=which!=="lobby";$("home").hidden=which!=="home";}
function loadScript(src){return new Promise(function(res,rej){var s=document.createElement("script");s.src=src;s.onload=function(){res();};s.onerror=function(){rej(new Error("cdn"));};document.head.appendChild(s);setTimeout(function(){rej(new Error("timeout"));},9000);});}
async function loadPeer(){
  if(window.Peer)return;
  var cdns=["https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js","https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js","https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js"];
  for(var i=0;i<cdns.length;i++){setLog("يحمّل مكتبة الاتصال… ("+cdns[i].split("/")[2]+")","mid");try{await loadScript(cdns[i]);if(window.Peer)return;}catch(e){}}
  throw new Error("lib");
}
async function join(){
  var name=slug($("nameInput").value);
  if(!name){setLog("اكتب اسماً بأحرف إنجليزية وأرقام أولاً (مثل ali-26).","err");$("nameInput").focus();return;}
  audio();sfx.tap();
  $("joinBtn").disabled=true;$("joinBtn").textContent="…يتصل";
  try{await loadPeer();}catch(e){setLog("تعذر تحميل مكتبة الاتصال — تحقق من الإنترنت ثم اضغط دخول مرة أخرى.","err");toast("تعذر تحميل مكتبة الاتصال.","err");$("joinBtn").disabled=false;$("joinBtn").textContent="دخول 🚀";return;}
  setLog("يتصل بخادم الإشارات المجاني…","mid");
  initPeer(name);
}
function initPeer(name){
  myName=name;setConn("mid");
  peer=new Peer("tc26-"+name,{config:{iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"}]}});
  peer.on("open",function(id){myId=id;joined=true;setConn("on");showScreen("home");
    $("whoName").textContent=myName;$("whoId").textContent=myId;$("avatarInit").textContent=initial(myName);
    $("diag").textContent="متصل بخادم الإشارات · معرفك: "+myId+" · الحالة: جاهز للمكالمات";
    $("joinBtn").disabled=false;$("joinBtn").textContent="دخول 🚀";$("banner").hidden=true;
    renderContacts();renderRecents();sfx.connect();toast("تم الاتصال! معرفك جاهز للمشاركة.","ok");});
  peer.on("disconnected",function(){setConn("mid");setTimeout(function(){try{if(peer&&!peer.destroyed)peer.reconnect();}catch(e){}},1500);});
  peer.on("close",function(){setConn("off");if(joined){$("bannerMsg").textContent="انقطع الاتصال بخادم الإشارات."; $("banner").hidden=false;}});
  peer.on("error",function(e){
    var t=e.type||"";
    if(t==="unavailable-id"){var sug=myName+"-"+Math.floor(10+Math.random()*89);setLog("الاسم «"+myName+"» مستخدم الآن — جرّب: "+sug,"err");toast("الاسم مستخدم.","warn",{label:"استخدام "+sug,fn:function(){$("nameInput").value=sug;showScreen("lobby");joined=false;$("nameInput").focus();}});try{peer.destroy();}catch(_){}setConn("off");$("joinBtn").disabled=false;$("joinBtn").textContent="دخول 🚀";return;}
    if(t==="peer-unavailable"){if(mode==="out")finish("لم يرد — صديقك غير متصل الآن.","warn","لم يرد");return;}
    if(t==="network"||t==="server-error"||t==="socket-error"){setConn("mid");setLog("مشكلة شبكة مع خادم الإشارات — يعاود المحاولة…","mid");$("bannerMsg").textContent="مشكلة شبكة مع خادم الإشارات — يعاود المحاولة…";$("banner").hidden=false;return;}
    if(t==="browser-incompatible"){setLog("متصفحك لا يدعم WebRTC — استخدم Chrome أو Safari حديثاً.","err");toast("متصفحك لا يدعم WebRTC.","err");return;}
    setLog("خطأ اتصال: "+t,"err");toast("خطأ اتصال: "+t,"err");
  });
  peer.on("call",function(c){handleIncoming(c);});
}
function renderContacts(){
  var q=slug($("cSearch").value)||"";
  var list=contacts.filter(function(c){return !q||c.name.indexOf(q)>-1;});
  if($("cSort").value==="name")list.sort(function(a,b){return a.name.localeCompare(b.name);});else list.sort(function(a,b){return b.at-a.at;});
  $("cList").innerHTML="";$("cEmpty").hidden=list.length>0;
  list.forEach(function(c){
    var last=recents.find(function(r){return r.name===c.name;});
    var it=document.createElement("div");it.className="item";
    it.innerHTML='<div class="avatar">'+esc(initial(c.name))+'</div><div class="meta"><button class="namebtn">'+esc(c.name)+(c.demo?' <span class="badge demo">مثال</span>':'')+'</button><span>'+(last?("آخر مكالمة "+ago(last.at)):(c.demo?"جهّز هاتفاً ثانياً بهذا الاسم لتجربة الاتصال":"لم تتصل به بعد"))+'</span></div><div class="acts"><button class="mini" title="اتصال صوتي">'+ICON.phone+'</button><button class="mini v" title="اتصال فيديو">'+ICON.vid+'</button><button class="mini d" title="حذف">'+ICON.trash+'</button></div>';
    it.querySelector(".namebtn").onclick=function(){openDetail(c);};
    var btns=it.querySelectorAll(".mini");
    btns[0].onclick=function(){startCall(c.name,false);};
    btns[1].onclick=function(){startCall(c.name,true);};
    btns[2].onclick=function(){removeContact(c);};
    $("cList").appendChild(it);
  });
}
function removeContact(c){
  var idx=contacts.indexOf(c);if(idx<0)return;
  contacts.splice(idx,1);store.set("tc_contacts",contacts);renderContacts();if(detailContact===c)$("detailOverlay").hidden=true;
  toast("حُذف «"+c.name+"».","warn",{label:"تراجع",fn:function(){contacts.splice(Math.min(idx,contacts.length),0,c);store.set("tc_contacts",contacts);renderContacts();}});
}
function openDetail(c){
  detailContact=c;
  $("dAvatar").textContent=initial(c.name);$("dName").textContent=c.name;
  $("dTag").textContent=c.demo?"جهة مثال للتجربة":"صديق";
  $("dId").textContent="tc26-"+c.name;$("dAdded").textContent=ago(c.at);
  var last=recents.find(function(r){return r.name===c.name;});
  $("dLast").textContent=last?(ago(last.at)+" · "+last.status):"لا توجد";
  $("detailOverlay").hidden=false;
}
function renderRecents(){
  var f=$("rFilter").value;
  var list=recents.filter(function(r){return f==="all"||(f==="audio"&&!r.video)||(f==="video"&&r.video)||(f==="missed"&&r.status!=="مكتملة");});
  $("rList").innerHTML="";$("rEmpty").hidden=list.length>0;$("rClear").hidden=recents.length===0;
  list.forEach(function(r){
    var it=document.createElement("div");it.className="item";
    var dirIcon=r.dir==="in"?"📥":"";var st=r.status==="مكتملة"?"var(--lime)":r.status==="لم يرد"?"var(--amber)":"var(--red)";
    it.innerHTML='<div class="avatar" style="background:var(--surface2);border:1px solid var(--line);color:var(--cyan)">'+(r.video?ICON.vid:ICON.phone)+'</div><div class="meta"><b>'+dirIcon+" "+esc(r.name)+'</b><span>'+ago(r.at)+" · "+(r.video?"فيديو":"صوت")+' · <span style="color:'+st+'">'+esc(r.status)+'</span>'+(r.dur?" · "+fmt(r.dur):"")+'</span></div><button class="mini v" title="معاودة الاتصال">'+ICON.phone+'</button>';
    it.querySelector(".mini").onclick=function(){startCall(r.name,r.video);};
    $("rList").appendChild(it);
  });
}
function applyPrefs(){
  $("qualitySel").value=prefs.quality;
  $("mirrorTgl").setAttribute("aria-checked",String(prefs.mirror));
  $("motionTgl").setAttribute("aria-checked",String(prefs.motion));
  document.body.classList.toggle("no-motion",prefs.motion);
  $("pipVideo").className=prefs.mirror?"":"nomirror";
  $("icoVol").hidden=!prefs.sound;$("icoVolOff").hidden=prefs.sound;
  $("soundBtn").setAttribute("aria-pressed",String(prefs.sound));
  if(master)master.gain.value=prefs.sound?1:0;
  store.set("tc_prefs",prefs);
}
$("dClose").onclick=function(){$("detailOverlay").hidden=true;};
$("detailOverlay").onclick=function(e){if(e.target===$("detailOverlay"))$("detailOverlay").hidden=true;};
$("dAudio").onclick=function(){$("detailOverlay").hidden=true;if(detailContact)startCall(detailContact.name,false);};
$("dVideo").onclick=function(){$("detailOverlay").hidden=true;if(detailContact)startCall(detailContact.name,true);};
$("dDelete").onclick=function(){if(detailContact)removeContact(detailContact);};
$("cAdd").onclick=function(){var n=slug($("cName").value);if(!n)return toast("اكتب معرفاً صحيحاً (إنجليزي/أرقام).","warn");
  if(n===myName)return toast("هذا معرفك أنت!","warn");
  if(contacts.some(function(c){return c.name===n;}))return toast("الصديق موجود بالفعل.","warn");
  contacts.unshift({name:n,at:Date.now()});store.set("tc_contacts",contacts);$("cName").value="";renderContacts();sfx.tap();toast("أُضيف «"+n+"» — اتصل به متى كان متصلاً.","ok");};
$("cSearch").oninput=renderContacts;$("cSort").onchange=renderContacts;
$("rFilter").onchange=renderRecents;
$("rClear").onclick=function(){var old=recents.slice();recents=[];store.set("tc_recents",recents);renderRecents();
  toast("مُسح السجل.","warn",{label:"تراجع",fn:function(){recents=old;store.set("tc_recents",recents);renderRecents();}});};
$("copyBtn").onclick=async function(){try{await navigator.clipboard.writeText(myId);toast("نُسخ المعرف — أرسله لصديقك.","ok");}catch(e){toast("انسخ المعرف يدوياً: "+myId,"info");}};
$("shareBtn").onclick=async function(){var url=location.href.split("#")[0].split("?")[0];var text="انضم إليّ في TeenCall: "+url+" — معرفي: "+myId;
  if(navigator.share){try{await navigator.share({title:"TeenCall",text:text,url:url});}catch(e){}}
  else{try{await navigator.clipboard.writeText(text);toast("نُسخت الدعوة كاملة.","ok");}catch(e){toast(text,"info");}}};
$("lobbyCopyBtn").onclick=async function(){var url=location.href.split("#")[0].split("?")[0];try{await navigator.clipboard.writeText(url);toast("نُسخ رابط التطبيق — أرسله لصديقك ليفتحه من هاتفه.","ok");}catch(e){toast(url,"info");}};
$("checkBtn").onclick=function(){deviceCheck();};
$("lobbyCheckBtn").onclick=function(){deviceCheck();};
$("qualitySel").onchange=function(e){prefs.quality=e.target.value;applyPrefs();toast("الجودة الجديدة تُطبق على المكالمة القادمة.","info");};
$("mirrorTgl").onclick=function(){prefs.mirror=!prefs.mirror;applyPrefs();};
$("motionTgl").onclick=function(){prefs.motion=!prefs.motion;applyPrefs();};
$("soundBtn").onclick=function(){audio();prefs.sound=!prefs.sound;applyPrefs();if(prefs.sound)sfx.tap();toast(prefs.sound?"الأصوات مفعّلة.":"تم كتم كل الأصوات.","info");};
$("joinBtn").onclick=function(){join();};
$("nameInput").addEventListener("keydown",function(e){if(e.key==="Enter")join();});
$("nameInput").addEventListener("input",function(){setLog("جاهز. اكتب اسمك واضغط دخول — أو افحص الكاميرا والمايك أولاً بدون اتصال.","");});
$("bannerRetry").onclick=function(){$("banner").hidden=true;if(peer&&joined){try{peer.destroy();}catch(_){}initPeer(myName);}else{location.reload();}};
window.addEventListener("pagehide",function(){ringStop();if(timerInt)clearInterval(timerInt);stopStream();try{if(peer)peer.destroy();}catch(_){}});
if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)prefs.motion=true;
applyPrefs();renderContacts();renderRecents();setConn("off");
