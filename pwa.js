(function(){
"use strict";
var ICON="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#070b18"/><rect x="28" y="28" width="456" height="456" rx="96" fill="#7c5cff"/><g transform="translate(96,96) scale(13.333)"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g></svg>');
var man={name:"TeenCall — مكالمات الطلاب والأصدقاء",short_name:"TeenCall",lang:"ar",dir:"rtl",start_url:"./",scope:"./",display:"standalone",orientation:"portrait",background_color:"#070b18",theme_color:"#070b18",icons:[{src:ICON,sizes:"any",type:"image/svg+xml",purpose:"any"},{src:ICON,sizes:"any",type:"image/svg+xml",purpose:"maskable"}]};
var ml=document.createElement("link");ml.rel="manifest";ml.href=URL.createObjectURL(new Blob([JSON.stringify(man)],{type:"application/manifest+json"}));document.head.appendChild(ml);
var ai=document.createElement("link");ai.rel="apple-touch-icon";ai.href=ICON;document.head.appendChild(ai);
var deferred=null,installed=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true,isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent),btns=[];
function mkBtn(){var b=document.createElement("button");b.className="btn lime";b.style.marginTop="12px";b.onclick=onInstall;btns.push(b);return b;}
function renderBtns(){btns.forEach(function(b){if(installed){b.textContent="✔ التطبيق مثبت على جهازك";b.disabled=true;b.style.opacity=".75";}else{b.textContent="📲 تثبيت التطبيق على الشاشة الرئيسية";b.disabled=false;b.style.opacity="1";}});}
function modal(title,lines){var s=document.createElement("div");s.className="scrim";var m=document.createElement("div");m.className="modal";m.style.textAlign="right";var h=document.createElement("h3");h.textContent=title;m.appendChild(h);lines.forEach(function(t,i){var p=document.createElement("p");p.style.margin="0 0 10px";p.textContent=(i+1)+". "+t;m.appendChild(p);});var c=document.createElement("button");c.className="btn ghost sm";c.textContent="إغلاق";c.onclick=function(){s.remove();};m.appendChild(c);s.appendChild(m);s.onclick=function(e){if(e.target===s)s.remove();};document.body.appendChild(s);}
async function onInstall(){
  if(installed)return;
  if(deferred){deferred.prompt();var r=await deferred.userChoice;deferred=null;renderBtns();probe();toast(r.outcome==="accepted"?"جارٍ التثبيت على شاشتك الرئيسية…":"أُلغي التثبيت — يمكنك التثبيت لاحقاً.","info");return;}
  if(isIOS){modal("التثبيت على آيفون / آيباد",["اضغط زر المشاركة في المتصفح (مربع يخرج منه سهم).","اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).","اضغط «إضافة» — ستجد أيقونة TeenCall بين تطبيقاتك."]);}
  else{modal("التثبيت من قائمة المتصفح",["افتح قائمة المتصفح (ثلاث نقاط ⋮ أو ).","اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».","أكّد الإضافة — ستجد أيقونة TeenCall بين تطبيقاتك."]);}
}
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e;renderBtns();probe();});
window.addEventListener("appinstalled",function(){installed=true;deferred=null;renderBtns();probe();toast("تم تثبيت TeenCall على شاشتك الرئيسية 🎉","ok");});
window.addEventListener("offline",function(){toast("أنت بدون إنترنت — الواجهة محفوظة، والمكالمات تحتاج اتصالاً.","warn");probe();});
window.addEventListener("online",function(){toast("عاد الاتصال بالإنترنت ✔","ok");probe();});
function row(label,ok,note){return '<div class="item"><div class="meta"><b>'+label+'</b><span>'+note+'</span></div><span class="badge'+(ok?'':' demo')+'">'+(ok?'✔':'✖')+'</span></div>';}
window.probe=function(){
  var h=document.getElementById("health");if(!h)return;
  function base(){var s="";s+=row("الاتصال بالإنترنت",navigator.onLine,navigator.onLine?"متصل":"بدون إنترنت — الواجهة تعمل والمكالمات لا");s+=row("مكتبة الاتصال PeerJS",!!window.Peer,window.Peer?"محمّلة وجاهزة":"تُحمَّل تلقائياً عند ضغط دخول");s+=row("التثبيت على الشاشة الرئيسية",installed,installed?"مثبت ويعمل بملء الشاشة":(deferred?"جاهز — اضغط زر التثبيت الأخضر":"متاح من قائمة المتصفح أو زر التثبيت"));return s;}
  h.innerHTML=base()+row("جارٍ فحص الملفات…",true,"style.css / app.js / call.js / sw.js");
  var files=[["style.css","ورقة الألوان والتصميم"],["app.js","العقل: الدخول والأصدقاء والسجل"],["call.js","المكالمات: صوت وفيديو وأزرار التحكم"],["sw.js","ذاكرة العمل بدون إنترنت (اختياري)"]];
  var pending=files.length,res={};
  files.forEach(function(f){
    fetch(f[0],{method:"HEAD",cache:"no-store"}).then(function(r){res[f[0]]=r.ok;}).catch(function(){res[f[0]]=false;}).finally(function(){
      pending--;if(pending>0)return;
      var s=base();
      files.forEach(function(f){var ok=res[f[0]];s+=row(f[0],ok,ok?f[1]:(f[0]==="sw.js"?"غير موجود — اختياري ولا يمنع شيئاً":"ناقص أو تالف — أنشئه أو استبدله في المستودع"));});
      h.innerHTML=s;
      if(res["app.js"]){fetch("app.js",{cache:"no-store"}).then(function(r){return r.text();}).then(function(t){
        var fixed=t.indexOf("onclick=function(){deviceCheck();}")>-1;
        h.innerHTML=s+row("نسخة app.js",fixed,fixed?"مصححة — زر الدخول مربوط ✔":"قديمة — استبدلها بالنسخة المصححة وإلا ظل زر الدخول ميتاً");
      }).catch(function(){});}
    });
  });
};
function inject(){var l=document.querySelector("#lobby .card");if(l)l.appendChild(mkBtn());var hm=document.querySelector("#home .card");if(hm)hm.appendChild(mkBtn());renderBtns();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",inject);else inject();
if("serviceWorker" in navigator){fetch("sw.js",{method:"HEAD",cache:"no-store"}).then(function(r){if(r.ok)navigator.serviceWorker.register("./sw.js").catch(function(){});}).catch(function(){});}
})();
