var ICON2={mic:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4"/></svg>',micOff:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2l20 20M9 9v3a3 3 0 0 0 5.1 2.1M15 9V5a3 3 0 0 0-5.9-.7M5 10v1a7 7 0 0 0 11 5.7M19 10v1a7 7 0 0 1-.6 2.8M12 18v4"/></svg>',cam:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m23 7-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',camOff:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2l20 20M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5 0h4a2 2 0 0 1 2 2v4l7-5v11"/></svg>'};
async function getMedia(video){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast("متصفحك لا يدعم الكاميرا/المايك — استخدم Chrome أو Safari حديثاً عبر رابط https.","err");throw new Error("unsupported");}
  try{return await navigator.mediaDevices.getUserMedia({audio:true,video:video?Object.assign({facingMode:facing},Q[prefs.quality]):false});}
  catch(e){var map={NotAllowedError:"اسمح بالكاميرا والمايكروفون من إعدادات المتصفح ثم أعد المحاولة.",NotFoundError:"لا توجد كاميرا/مايكروفون على هذا الجهاز.",NotReadableError:"الكاميرا مستخدمة من تطبيق آخر — أغلقه وأعد المحاولة.",SecurityError:"الكاميرا تعمل فقط عبر رابط https الآمن."};toast(map[e.name]||"تعذر الوصول للكاميرا/المايك: "+e.name,"err");throw e;}
}
function stopStream(){if(stream){stream.getTracks().forEach(function(t){t.stop();});stream=null;}remoteStream=null;}
function showCallUI(name,isVideo,isCheck){
  showScreen("none");$("callScreen").hidden=false;
  $("callName").textContent=name;
  var b=$("callBadge");b.textContent=isCheck?"🪞 وضع الفحص":(isVideo?"🎥 فيديو":"🎙 صوت");b.className="badge"+(isCheck?" check":"");
  $("waitNote").hidden=false;$("callTimer").textContent="00:00";secs=0;
  if(timerInt)clearInterval(timerInt);timerInt=setInterval(function(){secs++;$("callTimer").textContent=fmt(secs);},1000);
  $("camBtn").hidden=!isVideo;$("flipBtn").hidden=!isVideo;
  $("muteBtn").setAttribute("aria-pressed","false");$("muteBtn").innerHTML=ICON2.mic;
  $("camBtn").setAttribute("aria-pressed","false");$("camBtn").innerHTML=ICON2.cam;
  swapped=false;
  $("pipVideo").className=prefs.mirror?"":"nomirror";
  $("pipVideo").srcObject=stream;$("mainVideo").srcObject=null;
}
function wire(c){
  c.on("stream",function(rs){remoteStream=rs;if(!swapped)$("mainVideo").srcObject=rs;$("waitNote").hidden=true;
    if(mode==="out"){mode="call";$("outOverlay").hidden=true;ringStop();if(outTimeout){clearTimeout(outTimeout);outTimeout=null;}$("pipVideo").srcObject=stream;sfx.connect();}});
  c.on("close",function(){if(mode==="call"||mode==="out")finish("انتهت المكالمة.","info","مكتملة");});
  c.on("error",function(){if(mode==="call"||mode==="out")finish("حدث خطأ في الاتصال.","err","خطأ");});
}
function handleIncoming(c){
  if(mode!=="idle"){try{c.close();}catch(_){}toast("وصلتك مكالمة وأنت مشغول — تم رفضها تلقائياً.","warn");return;}
  pending=c;mode="in";videoCall=!!(c.metadata&&c.metadata.video);
  var cn=(c.metadata&&c.metadata.name)||c.peer.replace("tc26-","");
  $("inName").textContent=cn;$("inAvatar").textContent=initial(cn);
  $("inType").textContent=videoCall?"🎥 مكالمة فيديو واردة…":"🎙 مكالمة صوتية واردة…";
  $("inOverlay").hidden=false;ringStart("in");
  c.on("close",function(){if(mode==="in"){mode="idle";pending=null;$("inOverlay").hidden=true;ringStop();toast("ألغى المتصل المكالمة.","info");}});
}
async function startCall(friendName,isVideo){
  if(!joined)return toast("ادخل باسمك أولاً ثم اتصل.","warn");
  if(mode!=="idle")return toast("أنت في مكالمة بالفعل.","warn");
  var f=slug(friendName);if(!f)return toast("اكتب معرف الصديق أولاً.","warn");
  if(f===myName)return toast("لا يمكنك الاتصال بنفسك — جرّب «فحص الجهاز».","warn");
  audio();sfx.tap();mode="out";videoCall=isVideo;
  $("outName").textContent=f;$("outAvatar").textContent=initial(f);
  $("outType").textContent=isVideo?"🎥 يرن الآن… مكالمة فيديو":"🎙 يرررن الآن… مكالمة صوتية";
  $("outOverlay").hidden=false;ringStart("out");
  try{stream=await getMedia(isVideo);}catch(e){mode="idle";$("outOverlay").hidden=true;ringStop();return;}
  showCallUI(f,isVideo,false);$("outOverlay").hidden=false;
  call=peer.call("tc26-"+f,stream,{metadata:{video:isVideo,name:myName}});
  if(!call){finish("تعذر بدء المكالمة.","err","خطأ");return;}
  wire(call);
  outTimeout=setTimeout(function(){if(mode==="out"){try{call.close();}catch(_){}finish("لا يوجد رد بعد 35 ثانية.","warn","لم يرد");}},35000);
}
async function accept(){
  if(!pending)return;audio();sfx.tap();ringStop();
  var c=pending;pending=null;var cn=$("inName").textContent;
  $("inOverlay").hidden=true;
  try{stream=await getMedia(videoCall);}catch(e){mode="idle";try{c.close();}catch(_){}return;}
  mode="call";call=c;showCallUI(cn,videoCall,false);c.answer(stream);wire(c);sfx.connect();
}
function decline(){if(pending){try{pending.close();}catch(_){}}pending=null;mode="idle";$("inOverlay").hidden=true;ringStop();sfx.end();}
function finish(msg,type,status){
  if(mode==="idle")return;
  var wasCheck=mode==="check",name=$("callName").textContent,dir=mode==="in"?"in":"out",dur=secs;
  ringStop();if(timerInt){clearInterval(timerInt);timerInt=null;}if(outTimeout){clearTimeout(outTimeout);outTimeout=null;}
  try{if(call)call.close();}catch(_){}call=null;pending=null;stopStream();
  $("mainVideo").srcObject=null;$("pipVideo").srcObject=null;
  $("callScreen").hidden=true;$("outOverlay").hidden=true;$("inOverlay").hidden=true;
  mode="idle";showScreen(joined?"home":"lobby");
  if(!wasCheck&&status){recents.unshift({name:name,dir:dir,video:videoCall,at:Date.now(),dur:dur,status:status});recents=recents.slice(0,30);store.set("tc_recents",recents);renderRecents();}
  if(msg)toast(msg+(dur&&!wasCheck?" ("+fmt(dur)+")":""),type||"info");
  sfx.end();
}
async function deviceCheck(){
  if(mode!=="idle")return toast("أنت في مكالمة بالفعل.","warn");
  audio();sfx.tap();mode="check";videoCall=true;
  try{stream=await getMedia(true);}catch(e){mode="idle";return;}
  showCallUI("أنت — فحص الجهاز",true,true);
  $("mainVideo").srcObject=stream;$("waitNote").hidden=true;
  toast("وضع الفحص: ترى وتسمع نفسك فقط — جرّب الكتم وتبديل الكاميرا ثم الإنهاء.","info");
}
$("muteBtn").onclick=function(){if(!stream)return;var t=stream.getAudioTracks()[0];if(!t)return;t.enabled=!t.enabled;$("muteBtn").setAttribute("aria-pressed",String(!t.enabled));$("muteBtn").innerHTML=t.enabled?ICON2.mic:ICON2.micOff;sfx.tap();};
$("camBtn").onclick=function(){if(!stream)return;var t=stream.getVideoTracks()[0];if(!t)return;t.enabled=!t.enabled;$("camBtn").setAttribute("aria-pressed",String(!t.enabled));$("camBtn").innerHTML=t.enabled?ICON2.cam:ICON2.camOff;sfx.tap();};
$("flipBtn").onclick=async function(){
  if(!stream)return;var old=stream.getVideoTracks()[0];if(!old)return;
  facing=facing==="user"?"environment":"user";
  try{
    var ns=await navigator.mediaDevices.getUserMedia({video:Object.assign({facingMode:facing},Q[prefs.quality]),audio:false});
    var nt=ns.getVideoTracks()[0];
    if(call&&call.peerConnection){var sender=call.peerConnection.getSenders().find(function(s){return s.track&&s.track.kind==="video";});if(sender)await sender.replaceTrack(nt);}
    old.stop();stream.removeTrack(old);stream.addTrack(nt);
    $("pipVideo").srcObject=stream;if(mode==="check"||swapped)$("mainVideo").srcObject=stream;
    sfx.tap();
  }catch(e){facing=facing==="user"?"environment":"user";toast("تبديل الكاميرا غير متاح على هذا الجهاز.","warn");}
};
$("hangBtn").onclick=function(){var wasCheck=mode==="check";finish(wasCheck?"انتهى فحص الجهاز.":"أنهيت المكالمة.","info",wasCheck?null:"مكتملة");};
$("pipWrap").onclick=function(){if(!remoteStream&&mode!=="check")return;swapped=!swapped;var a=swapped?stream:(remoteStream||stream),b=swapped?(remoteStream||stream):stream;$("mainVideo").srcObject=a;$("pipVideo").srcObject=b;sfx.tap();};
$("outCancel").onclick=function(){try{if(call)call.close();}catch(_){}finish("ألغيت المكالمة.","info","ملغاة");};
$("inAccept").onclick=accept;$("inDecline").onclick=decline;
window.__TC_OK=4;
$("verBadge").textContent="الإصدار 4 · السكربت يعمل ✔";
$("verBadge").className="hint ok";
$("banner").hidden=true;
