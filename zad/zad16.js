/* ZAD 1.6 additions. Preserves 1.5 design/identity; no fake backend claims. */
(function(){
"use strict";
const BUILD16="1.6";
let currentView=(location.hash||"#home").slice(1)||"home";
let exitPresses=0, exitTimer=null, suppressCentreClick=false, centreTimer=null;
const origGo=go;
go=function(view,push=true){currentView=view;if(view!=="home"){exitPresses=0;$("#exitHint")?.classList.add("hidden")}origGo(view,push);updateCentre();if(view==="home")requestAnimationFrame(updateDots)};
/* Home: three swipe windows */
const pager=$("#homePager"), dots=$$("[data-panel-go]");
function updateDots(){if(!pager)return;const w=pager.clientWidth||1;const i=Math.min(2,Math.max(0,Math.round(Math.abs(pager.scrollLeft)/w)));dots.forEach((d,j)=>d.classList.toggle("active",j===i))}
pager?.addEventListener("scroll",()=>requestAnimationFrame(updateDots),{passive:true});
dots.forEach(d=>d.onclick=()=>{const p=$$(".home-panel")[+d.dataset.panelGo];p?.scrollIntoView({behavior:"smooth",inline:"start",block:"nearest"})});
updateDots();
/* Centre slot: selected section, count in adhkar/istighfar, long-press home */
const centre=$("#centreSlot"), centreLabel=$("#centreLabel"), centreImg=$("#centreImg");
const viewNames={home:"الرئيسية",quran:"القرآن",adhkar:"عدّ الذكر",istighfar:"الاستغفار",prayer:"الصلاة",community:"المجتمع",reciters:"القرّاء",khatma:"الختمة",friday:"الجمعة",lessons:"الدروس",nafas:"نَفَس",support:"الدعم",settings:"الإعدادات",about:"ما معنى زاد؟"};
function updateCentre(){if(!centre)return;centreLabel.textContent=viewNames[currentView]||"الرئيسية";centre.classList.toggle("counting",currentView==="adhkar"||currentView==="istighfar");centreImg.style.display=currentView==="home"?"":"none";centre.setAttribute("aria-label",currentView==="adhkar"?"عدّ الذكر، ضغطة طويلة للرئيسية":currentView==="istighfar"?"عدّ الاستغفار، ضغطة طويلة للرئيسية":"الرئيسية")}
centre?.addEventListener("pointerdown",()=>{suppressCentreClick=false;centreTimer=setTimeout(()=>{suppressCentreClick=true;go("home");toast("الرئيسية")},600)});
["pointerup","pointerleave","pointercancel"].forEach(ev=>centre?.addEventListener(ev,()=>clearTimeout(centreTimer)));
centre?.addEventListener("click",()=>{if(suppressCentreClick){suppressCentreClick=false;return}if(currentView==="adhkar"){$("#adhkarCountBtn")?.click();return}if(currentView==="istighfar"){$("#istighfarBtn")?.click();return}go("home")});
updateCentre();
/* Back page-by-page is history-based in app.js; at home root: 2 presses show exit, 3rd exits where the shell allows it. */
try{history.replaceState({view:"home",guard:true},"","#home");history.pushState({view:currentView},"","#"+currentView)}catch(e){}
window.addEventListener("popstate",e=>{
  const target=e.state?.view||"home";
  if(currentView==="home"&&target==="home"){
    exitPresses++;
    if(exitPresses>=3){exitPresses=0;$("#exitHint")?.classList.add("hidden");
      if(window.ZadNative?.exitApp){window.ZadNative.exitApp();return}
      window.close();setTimeout(()=>toast("المتصفح لا يسمح بإغلاق التطبيق من هنا؛ أغلقه من زر الهاتف. في APK يعمل الخروج من التطبيق."),150);return}
    if(exitPresses===2)$("#exitHint")?.classList.remove("hidden");else toast("اضغط الرجوع مرتين أخريين للخروج");
    clearTimeout(exitTimer);exitTimer=setTimeout(()=>{exitPresses=0;$("#exitHint")?.classList.add("hidden")},3500);
    try{history.pushState({view:"home"},"","#home")}catch(err){}
    return;
  }
  currentView=target;setTimeout(updateCentre,0);
},true);
/* Focus / enlarge (adhkar, istighfar, Quran) */
function addFocusExit(){if($(".focus-exit"))return;const b=document.createElement("button");b.className="focus-exit";b.textContent="إنهاء التكبير";b.onclick=()=>{document.body.classList.remove("focus-mode");b.remove();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};$("main").prepend(b)}
function focusMode(){document.body.classList.add("focus-mode");addFocusExit();const el=document.documentElement;if(el.requestFullscreen)el.requestFullscreen().catch(()=>{});window.scrollTo({top:0})}
$("#focusAdhkar")?.addEventListener("click",focusMode);
$("#focusIstighfar")?.addEventListener("click",focusMode);
$("#focusQuran")?.addEventListener("click",focusMode);
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement){document.body.classList.remove("focus-mode");$(".focus-exit")?.remove()}});
/* QR in drawer (generated locally; encodes the current published URL) */
function renderQR(){const box=$("#qrBox");if(!box||typeof qrcode==="undefined")return;const url=location.href.split("#")[0];
  if(!/^https?:/.test(url)){$("#qrNote").textContent="رمز QR يظهر بعد نشر زاد على رابط؛ الرابط المحلي لا يفتح على هاتف آخر.";box.innerHTML="";return}
  try{const qr=qrcode(0,"M");qr.addData(url);qr.make();box.innerHTML=qr.createImgTag(4,8);box.querySelector("img").alt="رمز QR لرابط زاد"}catch(e){$("#qrNote").textContent="تعذر إنشاء رمز QR الآن؛ استعمل نسخ الرابط."}}
renderQR();
$("#copyLinkBtn")?.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(location.href.split("#")[0]);toast("نُسخ رابط زاد")}catch(e){toast("تعذر النسخ الآن")}});
/* Adhkar expanded: morning 24 / evening 23, prescribed counts, source+grade beside each.
   Quran texts are taken from the bundled Uthmani text, never retyped. */
const kursi=surahs[1].ayahs[254];
const surahText=n=>surahs[n-1].ayahs.join(" ");
const morning24=[
[kursi,1,"آية الكرسي، البقرة 255؛ فضلها في مسلم 810 — صحيح"],
[surahText(112),3,"سورة الإخلاص؛ أبو داود 5082، الترمذي 3575 — حسن صحيح"],
[surahText(113),3,"سورة الفلق؛ أبو داود 5082، الترمذي 3575 — حسن صحيح"],
[surahText(114),3,"سورة الناس؛ أبو داود 5082، الترمذي 3575 — حسن صحيح"],
["أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.",1,"مسلم 2723 — صحيح"],
["اللهم بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النشور.",1,"الترمذي 3391 — حسن"],
["اللهم إني أصبحت أشهدك، وأشهد حملة عرشك، وملائكتك، وجميع خلقك، أنك أنت الله لا إله إلا أنت وحدك لا شريك لك، وأن محمدًا عبدك ورسولك.",4,"أبو داود 5069 — حسن"],
["اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك علي، وأبوء لك بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت.",1,"البخاري 6306 — صحيح"],
["اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري، لا إله إلا أنت. اللهم إني أعوذ بك من الكفر والفقر، وأعوذ بك من عذاب القبر، لا إله إلا أنت.",3,"أبو داود 5090، الترمذي 3488 — حسن"],
["حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم.",7,"أبو داود 5081 — مختلف في درجته"],
["بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم.",3,"أبو داود 5088، الترمذي 3388 — حسن صحيح"],
["رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد صلى الله عليه وسلم نبيًا.",3,"أبو داود 5072 — صحيح"],
["يا حي يا قيوم، برحمتك أستغيث، أصلح لي شأني كله، ولا تكلني إلى نفسي طرفة عين.",1,"الترمذي 3524 — حسن"],
["أصبحنا على فطرة الإسلام، وعلى كلمة الإخلاص، وعلى دين نبينا محمد صلى الله عليه وسلم، وعلى ملة أبينا إبراهيم حنيفًا مسلمًا وما كان من المشركين.",1,"أحمد 15360 — صحيح"],
["سبحان الله وبحمده.",100,"مسلم 2692 — صحيح"],
["لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.",10,"البخاري 3293، مسلم 2691 — صحيح"],
["أستغفر الله وأتوب إليه.",100,"البخاري 6307، مسلم 2702 — صحيح"],
["اللهم صل وسلم على نبينا محمد.",10,"الطبراني — مختلف في درجته"],
["اللهم إني أسألك علمًا نافعًا، ورزقًا طيبًا، وعملًا متقبلًا.",1,"ابن ماجه 925 — حسن"],
["أعوذ بكلمات الله التامات من شر ما خلق.",3,"مسلم 2709 — صحيح"],
["اللهم عالم الغيب والشهادة، فاطر السماوات والأرض، رب كل شيء ومليكه، أشهد أن لا إله إلا أنت، أعوذ بك من شر نفسي، ومن شر الشيطان وشركه، وأن أقترف على نفسي سوءًا أو أجره إلى مسلم.",1,"أبو داود 5067، الترمذي 3392 — حسن صحيح"],
["اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل، والبخل والجبن، وضلع الدين وغلبة الرجال.",1,"البخاري 6369 — صحيح"],
["سبحان الله وبحمده، عدد خلقه، ورضا نفسه، وزنة عرشه، ومداد كلماته.",3,"مسلم 2726 — صحيح"],
["لا حول ولا قوة إلا بالله.",1,"البخاري 4205، مسلم 2704 — صحيح"]];
const evening23=morning24.map(x=>[...x]);
evening23[4]=["أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.",1,"مسلم 2723 — صحيح"];
evening23[5]=["اللهم بك أمسينا، وبك أصبحنا، وبك نحيا، وبك نموت، وإليك المصير.",1,"الترمذي 3391 — حسن"];
evening23[6]=["اللهم إني أمسيت أشهدك، وأشهد حملة عرشك، وملائكتك، وجميع خلقك، أنك أنت الله لا إله إلا أنت وحدك لا شريك لك، وأن محمدًا عبدك ورسولك.",4,"أبو داود 5069 — حسن"];
evening23[13]=["أمسينا على فطرة الإسلام، وعلى كلمة الإخلاص، وعلى دين نبينا محمد صلى الله عليه وسلم، وعلى ملة أبينا إبراهيم حنيفًا مسلمًا وما كان من المشركين.",1,"أحمد 15360 — صحيح"];
evening23.splice(18,1); /* evening has no morning knowledge dua: 23 */
adhkarSets["الصباح"]=morning24; adhkarSets["المساء"]=evening23;
loadAdhkar(); renderAdhkar();
/* Completed dhikr does not return until its next time/day: remove restart, undo current only */
document.addEventListener("click",e=>{
  if(e.target.id==="adhkarUndo"&&adhkarCount===0){e.stopImmediatePropagation();e.preventDefault();toast("التراجع للذكر الحالي فقط؛ ما أتممته لا يعود حتى وقته التالي")}
  if(e.target.id==="adhkarRestart"){e.stopImmediatePropagation();e.preventDefault();toast("أتممتها اليوم؛ تعود في وقتها التالي")}
},true);
new MutationObserver(()=>{const r=$("#adhkarRestart");if(r){const p=document.createElement("p");p.className="muted";p.textContent="أتممت أذكار هذا الوقت. تعود في وقتها التالي، ولا إعادة في نفس الوقت.";r.replaceWith(p)}}).observe($("#adhkarBox"),{childList:true,subtree:true});
function renderAdhkarFull(){const box=$("#adhkarFull");const set=adhkarSets[adhkarSet];
  box.innerHTML=`<h2>كل أذكار ${adhkarSet} (${set.length})</h2>`+set.map((x,i)=>`<article class="card"><p class="muted">${i<adhkarIndex?"أُتم":i===adhkarIndex?"الحالي":"التالي"} • العدد المطلوب: ${x[1]}</p><p>${escapeHtml(x[0])}</p><button class="source-dot" data-source="${escapeHtml(x[2])}" aria-label="المصدر">◉</button> <small>${escapeHtml(x[2])}</small></article>`).join("")}
$("#adhkarFullBtn")?.addEventListener("click",e=>{const box=$("#adhkarFull");const open=box.classList.toggle("hidden")===false;e.target.setAttribute("aria-expanded",String(open));e.target.textContent=open?"إخفاء كل الأذكار":"عرض كل الأذكار";if(open)renderAdhkarFull()});
document.addEventListener("click",e=>{if(e.target.closest("[data-adhkar]")||e.target.id==="adhkarCountBtn")setTimeout(()=>{if(!$("#adhkarFull").classList.contains("hidden"))renderAdhkarFull()},0)});
/* Suggest morning/evening by the chosen city's prayer times (never locks the other set) */
function adhkarTimeNote(){const el=$("#adhkarTimeNote");if(!el)return;let msg="أذكار الصباح بعد الفجر، وأذكار المساء قبل المغرب بحسب مدينة المواقيت المختارة.";
  try{const t=prayerData?.timings;if(t){const now=new Date(),mins=now.getHours()*60+now.getMinutes();const toMin=s=>{const[a,b]=s.slice(0,5).split(":").map(Number);return a*60+b};
    if(mins>=toMin(t.Fajr)&&mins<toMin(t.Sunrise))msg="الآن وقت أذكار الصباح في "+city.name+" (بعد الفجر).";
    else if(mins>=toMin(t.Asr)&&mins<toMin(t.Maghrib))msg="الآن وقت أذكار المساء في "+city.name+" (قبل المغرب)."}}catch(e){}
  el.textContent=msg}
setInterval(adhkarTimeNote,60000);adhkarTimeNote();
/* Quran mushaf: 604 pages from bundled text + page-start metadata */
const flatAyahs=[]; surahs.forEach(s=>s.ayahs.forEach((text,i)=>flatAyahs.push({surah:s.number,name:s.name,ayah:i+1,text})));
const pageStarts=(window.QURAN_PAGE_STARTS||[]).map(([sn,an])=>flatAyahs.findIndex(x=>x.surah===sn&&x.ayah===an));
let mushafMode=false, mushafPage=store.get("mushafPage",1);
function renderMushafPage(n){mushafPage=Math.min(604,Math.max(1,+n||1));store.set("mushafPage",mushafPage);
  const start=pageStarts[mushafPage-1], end=mushafPage<604?pageStarts[mushafPage]:flatAyahs.length;
  const marks=store.get("bookmarks",[]);let html="",lastSurah=0;
  for(let i=start;i<end;i++){const x=flatAyahs[i];if(x.surah!==lastSurah){html+=`<div class="surah-heading">سورة ${escapeHtml(x.name)}</div>`;lastSurah=x.surah}
    html+=`<p class="ayah" id="ayah-${x.ayah}" data-surah-ayah="${x.surah}:${x.ayah}">${x.text} <span class="ayah-num">﴿${x.ayah}﴾</span><button class="bookmark" data-bookmark="${x.surah}:${x.ayah}" title="علامة">${marks.includes(x.surah+":"+x.ayah)?"◆":"☆"}</button></p>`}
  currentSurah=surahs[flatAyahs[start].surah-1];
  $("#surahList").classList.add("hidden");$("#reader").classList.remove("hidden");$("#reader").classList.add("mushaf");
  $("#readerTitle").textContent="المصحف — صفحة "+mushafPage+" من 604";$("#ayahs").innerHTML=html;
  $("#mushafNav").classList.remove("hidden");$("#mushafLabel").textContent="صفحة "+mushafPage+" / 604";$("#mushafPage").value=mushafPage;
  store.set("lastRead",{surah:flatAyahs[start].surah,ayah:flatAyahs[start].ayah,name:flatAyahs[start].name,page:mushafPage});
  updateReaderDownload();window.scrollTo({top:0})}
$("#mushafToggle")?.addEventListener("click",e=>{mushafMode=!mushafMode;e.target.setAttribute("aria-pressed",String(mushafMode));
  if(mushafMode)renderMushafPage(mushafPage);else{$("#reader").classList.add("hidden");$("#reader").classList.remove("mushaf");$("#mushafNav").classList.add("hidden");$("#surahList").classList.remove("hidden");renderSurahs()}});
$("#mushafGo")?.addEventListener("click",()=>{mushafMode=true;$("#mushafToggle").setAttribute("aria-pressed","true");renderMushafPage($("#mushafPage").value)});
$("#mushafPrev")?.addEventListener("click",()=>renderMushafPage(mushafPage-1));
$("#mushafNext")?.addEventListener("click",()=>renderMushafPage(mushafPage+1));
$("#readerBack")?.addEventListener("click",()=>{mushafMode=false;$("#mushafToggle")?.setAttribute("aria-pressed","false");$("#reader").classList.remove("mushaf");$("#mushafNav")?.classList.add("hidden")});
/* Continuous recitation: full-surah file, then next surah until the user stops */
let playingSurah=null, userStoppedAudio=false;
const origPlaySurah=playSurah;
playSurah=async function(ed,n,title){userStoppedAudio=false;playingSurah={ed,n};return origPlaySurah(ed,n,title)};
audio.addEventListener("ended",()=>{if(userStoppedAudio||!playingSurah||playingSurah.n>=114)return;
  const next=playingSurah.n+1,ed=playingSurah.ed;const r=reciters.find(x=>x[0]===ed);
  playSurah(ed,next,`سورة ${surahs[next-1].name} — ${r?r[1]:""}`)});
$("#miniStop")?.addEventListener("click",()=>{userStoppedAudio=true;playingSurah=null});
/* Reciters: initials (no rights-unverified photos), honest local counts stay */
const origRenderReciters=renderReciters;
renderReciters=async function(){await origRenderReciters();
  $$("#reciterList .list-item").forEach((el,i)=>{if(el.querySelector(".reciter-initial"))return;
    const name=reciters[i][1].replace(/\(.*?\)/g,"").trim();const ini=name.split(" ").slice(0,2).map(w=>w[0]).join("");
    const s=document.createElement("span");s.className="reciter-initial";s.textContent=ini;s.setAttribute("aria-hidden","true");el.prepend(s)})};
renderReciters();
/* Friday: Thu Maghrib -> Fri Maghrib window, 6 sourced tasks, Kahf, salawat counter */
function fridayInfo(){const now=new Date();const d=new Date(now);d.setHours(0,0,0,0);
  const maghrib=(()=>{try{const[a,b]=prayerData.timings.Maghrib.slice(0,5).split(":").map(Number);const t=new Date(now);t.setHours(a,b,0,0);return t}catch(e){const t=new Date(now);t.setHours(18,0,0,0);return t}})();
  const day=now.getDay();let fridayDate=new Date(d),active=false;
  if(day===5&&now<maghrib){active=true}
  else if(day===4&&now>=maghrib){active=true;fridayDate.setDate(d.getDate()+1)}
  else{const add=(5-day+7)%7||7;fridayDate.setDate(d.getDate()+add)}
  const key=fridayDate.getFullYear()+"-"+String(fridayDate.getMonth()+1).padStart(2,"0")+"-"+String(fridayDate.getDate()).padStart(2,"0");return{active,key,date:fridayDate}}
function fridayState(){return store.get("fridayWeek_"+fridayInfo().key,{})}
const origRenderFriday=renderFriday;
renderFriday=function(){const info=fridayInfo(),done=fridayState(),salawat=store.get("salawat_"+info.key,0);
  const doneCount=friday.filter((t,i)=>done[i]).length;
  const html=`<article class="card"><h2>يوم الجمعة ${info.active?"(الآن)":""}</h2>
  <p class="muted">${info.active?"من مغرب الخميس إلى مغرب الجمعة.":"يظهر بمهامه من مغرب الخميس إلى مغرب الجمعة؛ هذه معاينة لمهام الجمعة القادمة."} أنجزت ${doneCount} من 6.</p>
  <div class="friday-grid">${friday.map((t,i)=>`<button class="list-item" data-friday16="${i}"><span><b>${done[i]?"✓":"○"} ${t[0]}</b><small>${t[1]}</small></span></button>`).join("")}</div>
  <div class="toolbar"><button class="kahfRead">قراءة سورة الكهف</button><button class="kahfListen">استماع الكهف</button></div>
  <p>الصلاة على النبي ﷺ هذا الأسبوع: <b>${salawat}</b> <button class="salawatBtn">اللهم صل وسلم على نبينا محمد +1</button></p>
  <label><input type="checkbox" class="fridayReminder" ${store.get("fridayReminder",true)?"checked":""}> تذكير صباح الجمعة داخل التطبيق</label></article>`;
  $("#fridayTasks").innerHTML=html;const home=$("#homeFriday");if(home)home.innerHTML=html;
  $$("[data-friday16]").forEach(b=>b.onclick=()=>{const st=fridayState();st[b.dataset.friday16]=!st[b.dataset.friday16];store.set("fridayWeek_"+fridayInfo().key,st);renderFriday();renderWorship()});
  $$(".kahfRead").forEach(b=>b.onclick=()=>{go("quran");openSurah(18,1)});
  $$(".kahfListen").forEach(b=>b.onclick=()=>{const ed=$("#readerReciter").value;playSurah(ed,18,"سورة الكهف")});
  $$(".salawatBtn").forEach(b=>b.onclick=()=>{store.set("salawat_"+fridayInfo().key,store.get("salawat_"+fridayInfo().key,0)+1);renderFriday();renderWorship()});
  $$(".fridayReminder").forEach(c=>c.onchange=e=>store.set("fridayReminder",e.target.checked))};
renderFriday();
if(new Date().getDay()===5&&store.get("fridayReminder",true)&&store.get("fridayReminded")!==today()){store.set("fridayReminded",today());setTimeout(()=>toast("يوم الجمعة: سورة الكهف والصلاة على النبي ﷺ"),1200)}
/* Points proposal 830: transparent breakdown, earned/remaining, grade + encouragement */
function points830(){const h=habits(),prayers=worship.filter(w=>h[w[0]]).length;
  const adhkarDone=set=>{const v=store.get("adhkarProgress_"+today()+"_"+set,{i:0});return v.i>=(adhkarSets[set]?.length||1)};
  const parts=[["الصلوات الخمس",prayers*100,500],["أذكار الصباح",adhkarDone("الصباح")?80:0,80],["أذكار المساء",adhkarDone("المساء")?80:0,80],
    ["الاستغفار (حتى 100)",Math.min(100,store.get("istighfarToday_"+today(),0)),100],
    ["ورد الختمة",store.get("khatmaDone_"+today(),false)?50:0,50],
    ["مهام الجمعة والصلاة على النبي",Math.round((friday.filter((t,i)=>fridayState()[i]).length/6)*15+Math.min(5,store.get("salawat_"+fridayInfo().key,0)/20)),20]];
  const earned=parts.reduce((a,p)=>a+p[1],0);return{parts,earned,total:830,remaining:830-earned}}
const origRenderWorship=renderWorship;
renderWorship=function(){origRenderWorship();const p=points830();
  const grade=p.earned>=664?"مجتهد":p.earned>=415?"حاول":"تقصير";
  const msg=grade==="مجتهد"?"ما شاء الله، يوم عامر بالعبادة. حافظ على الثبات بهدوء.":grade==="حاول"?"أحسنت، أكمل ما بقي خطوة واحدة في كل مرة.":"لا بأس، ابدأ الآن بأقرب عبادة: صلاة أو ذكر قصير، وسيتغير يومك.";
  $("#pointsLabel").textContent="نقاط اليوم: "+frac(p.earned,830);
  $("#reviewBar").style.width=(p.earned/830*100)+"%";
  $("#reviewText").innerHTML=`<b>${grade}</b> — أحرزت ${p.earned} من 830، وبقي ${p.remaining}. ${msg}
   <span class="points-breakdown">${p.parts.map(x=>`<div><span>${x[0]}</span><b>${frac(x[1],x[2])}</b></div>`).join("")}</span>
   <small class="muted">توزيع النقاط مقترح داخل زاد للتحفيز فقط، وليس حكمًا شرعيًا على قبول العبادة.</small>`;
  const hk=$("#homeKhatma");if(hk)hk.textContent=$("#khatmaText")?.textContent||"";
  const pr=$("#profileReview");if(pr)pr.innerHTML=$("#reviewText").innerHTML};
renderWorship();
/* Per-prayer alerts + qibla direction words + prayer icons by time */
const alertNames=[["Fajr","الفجر"],["Dhuhr","الظهر"],["Asr","العصر"],["Maghrib","المغرب"],["Isha","العشاء"]];
function renderPrayerAlerts(){const box=$("#prayerAlerts");if(!box)return;const a=store.get("prayerAlerts",{});
  box.innerHTML="<h3>تنبيه كل صلاة</h3>"+alertNames.map(([k,n])=>`<label class="alert-row"><span>${n}</span><input type="checkbox" data-alert="${k}" ${a[k]===false?"":"checked"}></label>`).join("")+
  `<p class="muted">في المتصفح يعمل التنبيه والتطبيق مفتوح أو في الخلفية بحسب النظام. في APK تُرسل المواقيت والاختيارات للتنبيه الأصلي.</p>`;
  $$("[data-alert]").forEach(c=>c.onchange=e=>{const v=store.get("prayerAlerts",{});v[e.target.dataset.alert]=e.target.checked;store.set("prayerAlerts",v);sendNativePrayers()})}
function sendNativePrayers(){try{window.ZadNative?.schedulePrayers(JSON.stringify({city:city.name,date:prayerData?.date||"",timings:prayerData?.timings||{},alerts:store.get("prayerAlerts",{}),adhan:$("#adhanSel")?.value||"a1"}))}catch(e){}}
renderPrayerAlerts();setInterval(sendNativePrayers,60000);
let lastAlertKey="";
setInterval(()=>{try{if(!prayerData||!store.get("notify",true))return;const now=new Date();
  const hh=String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
  for(const[k,n]of alertNames){if(store.get("prayerAlerts",{})[k]===false)continue;
    if(prayerData.timings[k]?.slice(0,5)===hh&&lastAlertKey!==today()+k){lastAlertKey=today()+k;notify("حان وقت صلاة "+n,"أقم صلاتك في "+city.name)}}}catch(e){}},20000);
function qiblaWord(){const b=qiblaBearing();const words=["شمال","شمال شرق","شرق","جنوب شرق","جنوب","جنوب غرب","غرب","شمال غرب"];return words[Math.round(b/45)%8]}
setInterval(()=>{const el=$("#qiblaText");if(el&&el.textContent&&!el.textContent.includes("الاتجاه بالكلمات"))el.textContent+=" الاتجاه بالكلمات: "+qiblaWord()+"."},1500);
const prayerIcons={fajr:"☼",dhuhr:"☀",asr:"☀",maghrib:"◑",isha:"☾"};
new MutationObserver(()=>{$$("[data-habit]").forEach(b=>{const s=b.querySelector("span");if(s&&prayerIcons[b.dataset.habit])s.textContent=prayerIcons[b.dataset.habit]})}).observe($("#worshipTiles"),{childList:true});
renderWorship();
/* Knowledge: sourced basics, calendar, scholars honestly separated; no automated fatwas */
function renderKnowledge(){const box=$("#knowledgeBox");if(!box)return;
  let hijri="";try{hijri=new Intl.DateTimeFormat("ar-SA-u-ca-islamic",{day:"numeric",month:"long",year:"numeric"}).format(new Date())}catch(e){}
  const topics=[
   ["الطهارة","«الطهور شطر الإيمان»","مسلم 223 — صحيح","الوضوء شرط لصحة الصلاة عند القدرة؛ تفاصيل المسائل الخلافية تُسأل عنها أهل العلم."],
   ["الصلاة","«بني الإسلام على خمس: شهادة أن لا إله إلا الله وأن محمدًا رسول الله، وإقام الصلاة، وإيتاء الزكاة، والحج، وصوم رمضان»","البخاري 8، مسلم 16 — صحيح","الصلوات الخمس أصل يوم المسلم، ومواقيتها بحسب مدينة المستخدم في قسم الصلاة."],
   ["الصوم","﴿يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ﴾","سورة البقرة 183","أحكام الأعذار والقضاء تختلف بحسب الحال؛ لا فتوى آلية في زاد."],
   ["الزكاة","﴿وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ﴾","سورة البقرة 43","نصاب كل مال وحوله يُتحقق منه من مصدر موثوق أو عالم، ولا يحسبه التطبيق كفتوى."],
   ["بر الوالدين","﴿وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا﴾","سورة الإسراء 23","كلمة طيبة وخدمة و دعاء لهما من أعظم أبواب الخير اليومية."],
   ["حسن الخلق","«إنما بعثت لأتمم مكارم الأخلاق»","أحمد 8952 — صحيح","الصدق والأمانة وكف الأذى عبادة تظهر في التعامل كل يوم."]];
  box.innerHTML=`<article class="card"><h2>التقويم</h2><p>اليوم: ${new Date().toLocaleDateString("ar-MA",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}${hijri?"<br>هجريًا تقريبًا: "+escapeHtml(hijri):""}</p><p class="muted">التاريخ الهجري قد يختلف بيوم بحسب رؤية الهلال في بلدك.</p></article>
  <h2>المعرفة الإسلامية بالمصادر</h2><div class="knowledge-grid">${topics.map(t=>`<article class="card"><h3>${t[0]}</h3><p>${t[1]} <button class="source-dot" data-source="${escapeHtml(t[2])}" aria-label="المصدر">◉</button></p><small>${escapeHtml(t[2])}</small><p>${t[3]}</p></article>`).join("")}</div>
  <article class="card"><h2>الدروس الصوتية</h2><h3>الشيخ فريد الأنصاري</h3><p class="muted">قسمه الصوتي وحده كما طلبت؛ الروابط لا تُعرض حتى تُربط من مصدر رسمي موثق، حتى لا تُنسب إليه مادة غير مؤكدة.</p>
  <h3>علماء آخرون</h3><p class="muted">ابن باز وابن عثيمين والألباني: دروسهم تُضاف بالمصدر الرسمي فقط، وهي قيد الربط الآن. لا روابط وهمية.</p></article>`}
renderKnowledge();
/* NAFAS: local breathing/mood/session tools; not a doctor, no diagnosis/medication */
function renderNafasTools(){const box=$("#nafasTools");if(!box)return;
  box.innerHTML=`<article class="card nafas-tools"><h2>جلسة هادئة</h2>
  <label>مدة الجلسة <select id="nafasMinutes"><option>5</option><option selected>10</option><option>20</option></select> دقائق</label>
  <label>مزاجك الآن (1 إلى 10) <input id="nafasMoodBefore" type="range" min="1" max="10" value="5"></label>
  <div class="breath-circle" id="breathCircle">تنفس</div>
  <div class="toolbar"><button id="breathBtn">ابدأ تمرين التنفس</button><button id="nafasVoiceBtn">تحدث بصوتك</button><button id="nafasReadBtn">اقرأ آخر رد</button></div>
  <p id="nafasStatus" class="muted" role="status">التنفس: شهيق 4 ثوان، حبس 4، زفير 6. توقف إن شعرت بدوخة.</p>
  <label>مزاجك بعد الجلسة (1 إلى 10) <input id="nafasMoodAfter" type="range" min="1" max="10" value="5"></label>
  <button id="nafasSummaryBtn">ملخص الجلسة وخطوة واحدة</button><div id="nafasSummary"></div>
  <button id="nafasDelete" class="danger">حذف بيانات نَفَس من هذا الجهاز</button>
  <p class="muted">محادثة نَفَس محلية على هذا الجهاز في هذه النسخة، وليست طبيبًا نفسيًا ولا تشخّص ولا تصف دواء.</p></article>`;
  let breathing=false,breathTimer=null,sessionEnd=0;
  $("#breathBtn").onclick=()=>{breathing=!breathing;$("#breathBtn").textContent=breathing?"أوقف تمرين التنفس":"ابدأ تمرين التنفس";
    const circle=$("#breathCircle"),status=$("#nafasStatus");
    if(!breathing){clearTimeout(breathTimer);circle.classList.remove("in");circle.textContent="تنفس";return}
    sessionEnd=Date.now()+ (+$("#nafasMinutes").value)*60000;
    const phase=(label,ms,inCls)=>{if(!breathing)return;circle.textContent=label;circle.classList.toggle("in",inCls);
      status.textContent=label+" — تبقى "+Math.max(0,Math.ceil((sessionEnd-Date.now())/60000))+" دقيقة من الجلسة.";
      if(Date.now()>=sessionEnd){breathing=false;$("#breathBtn").textContent="ابدأ تمرين التنفس";status.textContent="انتهت مدة الجلسة. كيف تشعر الآن؟";return}
      breathTimer=setTimeout(()=>phase(label==="شهيق"?"احبس":label==="احبس"?"زفير":"شهيق",label==="زفير"?4000:label==="شهيق"?4000:6000,label==="زفير"),ms)};
    phase("شهيق",4000,true)};
  $("#nafasVoiceBtn").onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){toast("الإدخال الصوتي غير متاح في هذا المتصفح؛ اكتب رسالتك");return}
    const r=new SR();r.lang="ar-MA";r.onresult=e=>{$("#nafasInput").value=e.results[0][0].transcript};r.onerror=()=>toast("تعذر سماع الصوت الآن");r.start();toast("تحدث الآن…")};
  $("#nafasReadBtn").onclick=()=>{const last=$$("#nafasLog .bot").at(-1)?.textContent;if(!last||!("speechSynthesis"in window)){toast("القراءة الصوتية غير متاحة هنا");return}
    const u=new SpeechSynthesisUtterance(last);u.lang="ar";speechSynthesis.speak(u)};
  $("#nafasSummaryBtn").onclick=()=>{const before=+$("#nafasMoodBefore").value,after=+$("#nafasMoodAfter").value;
    const summary={at:new Date().toISOString(),before,after,minutes:+$("#nafasMinutes").value};
    const all=store.get("nafasSessions",[]);all.push(summary);store.set("nafasSessions",all);
    $("#nafasSummary").innerHTML=`<article class="card"><h3>ملخص الجلسة</h3><p>المزاج: من ${before} إلى ${after} من 10.</p><p><b>خطوة واحدة الآن:</b> اشرب ماء، وامش خمس دقائق أو صل ركعتين بهدوء، ثم عد إن احتجت.</p></article>`};
  $("#nafasDelete").onclick=()=>{if(confirm("حذف جلسات نَفَس المحفوظة على هذا الجهاز؟")){localStorage.removeItem("zad_nafasSessions");$("#nafasLog").innerHTML="";toast("حُذفت بيانات نَفَس المحلية")}} }
renderNafasTools();
/* Settings: version/update check, profile points review, honest limits */
function renderSettingsExtra(){const box=$("#settingsExtra");if(!box)return;
  box.innerHTML=`<h2>مراجعة عبادة اليوم في ملفك</h2><div id="profileReview"></div>
  <div class="toolbar"><button id="updateCheckBtn">التحقق من التحديث</button></div><p id="updateStatus" class="muted" role="status"></p>
  <p class="muted">حدود صريحة: المجتمع بين الهواتف يحتاج ربط Supabase، وإشعارات المجتمع الفورية تحتاج Push، والدروس الصوتية تحتاج مصادر رسمية. لا شيء من ذلك يُعرض كأنه يعمل قبل ربطه.</p>`;
  renderWorship();
  $("#updateCheckBtn").onclick=async()=>{const st=$("#updateStatus");
    if(!/^https?:/.test(location.href)){st.textContent="أنت على الإصدار "+BUILD16+" محليًا؛ التحقق من تحديث يحتاج النسخة المنشورة على رابط.";return}
    st.textContent="جارٍ التحقق…";
    try{const r=await fetch(location.href.split("#")[0],{cache:"no-store"});const t=await r.text();
      const m=t.match(/الإصدار المستقل:\s*<b[^>]*>([0-9.]+)<\/b>/);
      st.textContent=m?(m[1]===BUILD16?"أنت على آخر إصدار منشور: "+BUILD16:"يوجد إصدار منشور "+m[1]+" وأنت على "+BUILD16+"; حدّث الصفحة أو أعد تثبيت APK."):"تعذر قراءة رقم الإصدار المنشور الآن."}
    catch(e){st.textContent="تعذر التحقق الآن؛ تحقق من الاتصال."}}}
renderSettingsExtra();
/* Community post image (local data URL offline; Supabase Storage when linked) */
let pendingPostImage=null;
function ensureImageInput(){const body=$("#postBody");if(!body||$("#postImage"))return;
  const wrap=document.createElement("label");wrap.innerHTML='صورة المنشور (اختيارية) <input id="postImage" type="file" accept="image/*">';
  body.after(wrap);
  $("#postImage").onchange=e=>{const f=e.target.files[0];pendingPostImage=null;if(!f)return;
    if(f.size>5*1024*1024){toast("الصورة أكبر من 5 م.ب؛ اختر صورة أصغر");return}
    const img=new Image();img.onload=()=>{const scale=Math.min(1,900/img.width);const c=document.createElement("canvas");
      c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      pendingPostImage=c.toDataURL("image/jpeg",0.82);toast("أُرفقت الصورة؛ اضغط نشر")};
    img.src=URL.createObjectURL(f)}}
new MutationObserver(ensureImageInput).observe($("#profileBox"),{childList:true,subtree:true});ensureImageInput();
document.addEventListener("click",async e=>{
  if(e.target.id!=="publishBtn"||!pendingPostImage)return;
  e.stopImmediatePropagation();e.preventDefault();
  const body=$("#postBody").value.trim(),title=$("#postTitle")?.value.trim()||"";
  if(!body){toast("اكتب نص المنشور أولًا");return}
  if(commOnline){if(!requireLogin())return;
    try{await ensureSession();const path=authUser().id+"/"+Date.now()+".jpg";
      const blob=await (await fetch(pendingPostImage)).blob();
      const up=await fetch(commCfg.supabaseUrl.replace(/\/$/,"")+"/storage/v1/object/zad-post-images/"+path,
        {method:"POST",headers:{apikey:commCfg.supabaseAnonKey,Authorization:"Bearer "+authSession.access_token,"Content-Type":"image/jpeg"},body:blob});
      if(!up.ok)throw new Error("storage "+up.status);
      const imageUrl=commCfg.supabaseUrl.replace(/\/$/,"")+"/storage/v1/object/public/zad-post-images/"+path;
      await commFetch("zad_posts",{method:"POST",body:JSON.stringify({user_id:authUser().id,author:authProfile?.display_name||store.get("profileName","مستخدم زاد"),title:title||null,body,image_url:imageUrl})});
      pendingPostImage=null;toast("نُشر في مجتمع زاد مع الصورة");await loadRemote()}
    catch(err){toast("تعذر نشر الصورة الآن: "+err.message+" — تأكد أن مساحة التخزين أُنشئت بملف SQL")}
    return}
  const p=posts();p.unshift({id:Date.now(),author:store.get("profileName","زائر"),title,body,image:pendingPostImage,likes:0,dua:0,comments:[],device_id:deviceId,at:new Date().toLocaleString("ar-MA")});
  savePosts(p);pendingPostImage=null;renderCommunity();renderHomeCommunity();toast("نُشر على هذا الجهاز مع الصورة");
},true);
function decoratePosts(){const all=activePosts();
  $$("#posts article").forEach(article=>{const btn=article.querySelector("[data-id]");if(!btn)return;
    const post=all.find(x=>String(x.id)===String(btn.dataset.id));const src=post?.image_url||post?.image;
    if(src&&!article.querySelector(".post-image")){const img=document.createElement("img");img.className="post-image";img.src=src;img.alt="صورة المنشور";img.style.cssText="width:100%;border-radius:16px;margin:8px 0";article.append(img)}
    article.querySelectorAll('[data-act="delcomment"]').forEach(del=>{if(del.parentElement.querySelector('[data-act="editcomment"]'))return;
      const b=document.createElement("button");b.dataset.act="editcomment";b.dataset.id=del.dataset.id;b.textContent="تعديل التعليق";del.before(b)})})}
new MutationObserver(()=>setTimeout(decoratePosts,0)).observe($("#posts"),{childList:true,subtree:true});
/* Edit post title+body and own comments */
document.addEventListener("click",async e=>{
  const b=e.target.closest('[data-act="edit"],[data-act="editcomment"]');if(!b)return;
  e.stopImmediatePropagation();e.preventDefault();
  if(b.dataset.act==="editcomment"){
    const current=b.parentElement.textContent.trim();const v=prompt("تعديل التعليق","");if(!v?.trim())return;
    try{await commFetch("zad_comments?id=eq."+encodeURIComponent(b.dataset.id),{method:"PATCH",body:JSON.stringify({body:v.trim()})});await loadRemote()}catch(err){toast("تعذر تعديل التعليق: "+err.message)}
    return}
  const post=activePosts().find(x=>String(x.id)===String(b.dataset.id));if(!post)return;
  const title=prompt("عنوان المنشور (اتركه فارغًا إن لم ترد عنوانًا)",post.title||"");if(title===null)return;
  const body=prompt("نص المنشور",post.body||"");if(!body?.trim())return;
  if(commOnline&&remotePosts){try{await commFetch("zad_posts?id=eq."+encodeURIComponent(post.id),{method:"PATCH",body:JSON.stringify({title:title.trim()||null,body:body.trim()})});await loadRemote()}catch(err){toast("تعذر التعديل: "+err.message)}}
  else{const p=posts();const x=p.find(v=>String(v.id)===String(post.id));if(x){x.title=title.trim();x.body=body.trim();savePosts(p);renderCommunity();renderHomeCommunity()}}
},true);
})();
