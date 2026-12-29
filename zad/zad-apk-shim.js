/* ZAD APK 2.16 (build 90) local layer: the internal v113 bundle expects Space
   server actions at ./actions. Inside the APK there is no server, so
   this shim answers those actions from on-device storage, keeps the
   external Quran/prayer/audio APIs direct, and bridges prayer times
   to the native adhan alarms. Community data stays on this device. */
(function () {
  "use strict";
  /* The bundle checks this flag and explicitly skips service
     worker registration inside the APK (Manus review fix): every
     file is bundled and served locally, so no worker is needed
     and navigator.serviceWorker is never touched here. */
  window.__ZAD_APK__ = true;
  window.__ZAD_BUILD__ = 90;
  var KEY = "zad-apk-state-v1";
  var DEFAULT_SETTINGS = {
    theme: "dark", language: "ar", fontSize: 26, uiFontScale: 1,
    reciter: "ar.alafasy", muezzin: "ali-mala", cityName: "مكناس",
    cityChosen: false, lat: 33.8935, lng: -5.5473, method: 21, school: 0,
    notify: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true },
    reminders: { morning: true, evening: true },
    istighfarReminderEnabled: true, istighfarReminderTime: "21:00",
    notifyVibrate: true, adhanStopOnTouch: true,
    dailyTopPostsEnabled: true, fridayReminderEnabled: true,
    openingMessageEnabled: true, kindMessageEnabled: true,
    followedPostsNotifyEnabled: true, commentNotifyEnabled: true,
    khatmaDays: 60, khatmaStartDate: null, khatmaProgressPages: 0,
    khatmaLastCompletedDate: null, khatmaLastAmount: 0,
    khatmaReminderEnabled: true, khatmaReminderTime: "20:00"
  };
  var VOICES = {"reciterBases": [{"code": "abdulbasit-abdulsamad", "base": "https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/"}, {"code": "mahmoud-husary", "base": "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/"}, {"code": "muhammad-minshawi", "base": "https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/"}, {"code": "abdulrahman-sudais", "base": "https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/"}, {"code": "maher-muaiqly", "base": "https://cdn.mp3quran.net/audio/maher-muaiqly/r1/"}, {"code": "mishary-alafasy", "base": "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/"}, {"code": "nasser-qatami", "base": "https://cdn.mp3quran.net/audio/nasser-qatami/r1/"}, {"code": "yasser-dosari", "base": "https://cdn.mp3quran.net/audio/yasser-dosari/r1/"}, {"code": "badr-turki", "base": "https://cdn.mp3quran.net/audio/badr-turki/r1/"}, {"code": "saad-ghamdi", "base": "https://cdn.mp3quran.net/audio/saad-ghamdi/r1/"}, {"code": "laayoun-kouchi", "base": "https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/"}, {"code": "alaa-aqel", "base": "https://archive.org/download/AlaaAql/"}], "lessons": [{"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "31:18", "title": "روح إقامة الصلاة", "series": "سلسلة بصائر القرآن", "url": "https://archive.org/download/Bassa2irQuran/%D8%B1%D9%88%D8%AD%20%D8%A5%D9%82%D8%A7%D9%85%D8%A9%20%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9.mp3", "sourceUrl": "https://archive.org/details/Bassa2irQuran"}, {"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "36:04", "title": "إياك نعبد (1)", "series": "سلسلة بصائر القرآن", "url": "https://archive.org/download/Bassa2irQuran/%D8%A5%D9%8A%D8%A7%D9%83%20%D9%86%D8%B9%D8%A8%D8%AF%201.mp3", "sourceUrl": "https://archive.org/details/Bassa2irQuran"}, {"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "36:27", "title": "وإياك نستعين", "series": "سلسلة بصائر القرآن", "url": "https://archive.org/download/Bassa2irQuran/%D9%88%D8%A5%D9%8A%D8%A7%D9%83%20%D9%86%D8%B3%D8%AA%D8%B9%D9%8A%D9%86.mp3", "sourceUrl": "https://archive.org/details/Bassa2irQuran"}, {"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "32:34", "title": "يتلونه حق تلاوته", "series": "سلسلة بصائر القرآن", "url": "https://archive.org/download/Bassa2irQuran/%D9%8A%D8%AA%D9%84%D9%88%D9%86%D9%87%20%D8%AD%D9%82%20%D8%AA%D9%84%D8%A7%D9%88%D8%AA%D9%87.mp3", "sourceUrl": "https://archive.org/details/Bassa2irQuran"}, {"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "33:07", "title": "مقدمة عامة عن سورة البقرة", "series": "سلسلة بصائر القرآن", "url": "https://archive.org/download/Bassa2irQuran/%D9%85%D9%82%D8%AF%D9%85%D8%A9%20%D8%B9%D8%A7%D9%85%D8%A9%20%D8%B9%D9%86%20%D8%B3%D9%88%D8%B1%D8%A9%20%D8%A7%D9%84%D8%A8%D9%82%D8%B1%D8%A9.mp3", "sourceUrl": "https://archive.org/details/Bassa2irQuran"}, {"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "36:44", "title": "نعمة الهداية", "series": "سلسلة بصائر القرآن", "url": "https://archive.org/download/Bassa2irQuran/%D9%86%D8%B9%D9%85%D8%A9%20%D8%A7%D9%84%D9%87%D8%AF%D8%A7%D9%8A%D8%A9.mp3", "sourceUrl": "https://archive.org/details/Bassa2irQuran"}, {"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "36:49", "title": "آداب الذكر", "series": "سلسلة أصول الذكر", "url": "https://archive.org/download/OssolDikr_FaridL2anssari/%D8%A2%D8%AF%D8%A7%D8%A8%20%D8%A7%D9%84%D8%B0%D9%83%D8%B1.mp3", "sourceUrl": "https://archive.org/details/OssolDikr_FaridL2anssari"}, {"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "32:32", "title": "ذكر الله بالتسبيح والحمد", "series": "سلسلة أصول الذكر", "url": "https://archive.org/download/OssolDikr_FaridL2anssari/%D8%B0%D9%83%D8%B1%20%D8%A7%D9%84%D9%84%D9%87%20%D8%A8%D8%A7%D9%84%D8%AA%D8%B3%D8%A8%D9%8A%D8%AD%20%D9%88%D8%A7%D9%84%D8%AD%D9%85%D8%AF.mp3", "sourceUrl": "https://archive.org/details/OssolDikr_FaridL2anssari"}, {"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "5:48", "title": "قناديل الصلاة — الحلقة 1", "series": "كتاب مسموع من كتابه", "url": "https://archive.org/download/fa_ks_ep_13/fa_ks_ep_01.mp3", "sourceUrl": "https://archive.org/details/fa_ks_ep_13"}, {"scholar": "فريد الأنصاري", "sourceName": "أرشيف الإنترنت", "startAt": 0, "duration": "15:26", "title": "قناديل الصلاة — الحلقة 2", "series": "كتاب مسموع من كتابه", "url": "https://archive.org/download/fa_ks_ep_13/fa_ks_ep_02.mp3", "sourceUrl": "https://archive.org/details/fa_ks_ep_13"}, {"startAt": 0, "duration": "", "title": "فوائد الذكر", "series": "محاضرات عبر الهاتف", "url": "https://files.zadapps.info/binbaz.org.sa/sawtyaat/dros%26mohadrat/mo7adrat_phone/mo7adrat_phone03.mp3", "scholar": "ابن باز", "sourceName": "الموقع الرسمي لابن باز", "sourceUrl": "https://binbaz.org.sa/audios/1823/%D9%81%D9%88%D8%A7%D8%A6%D8%AF-%D8%A7%D9%84%D8%B0%D9%83%D8%B1"}, {"startAt": 0, "duration": "", "title": "أهمية التوبة وفضلها", "series": "التعليقات على ندوات الجامع الكبير", "url": "https://files.zadapps.info/binbaz.org.sa/sawtyaat/dros%26mohadrat/ta3lqat_%20jame3_kabeer/ahmyat_tawba.mp3", "scholar": "ابن باز", "sourceName": "الموقع الرسمي لابن باز", "sourceUrl": "https://binbaz.org.sa/audios/1001/%D8%A7%D9%87%D9%85%D9%8A%D8%A9-%D8%A7%D9%84%D8%AA%D9%88%D8%A8%D8%A9-%D9%88%D9%81%D8%B6%D9%84%D9%87%D8%A7"}, {"startAt": 0, "duration": "", "title": "في ذكر الصلاة على النبي ﷺ", "series": "شرح الوابل الصيب — الدرس 16", "url": "https://files.zadapps.info/binbaz.org.sa/sawtyaat/shroh_alkotob/wabel_sayiab/%D8%A7%D9%84%D8%AF%D8%B1%D8%B3%20%D8%A7%D9%84%D8%B3%D8%A7%D8%AF%D8%B3%20%D8%B9%D8%B4%D8%B1%20%D9%85%D9%86%20%D8%B4%D8%B1%D8%AD%20%D8%A7%D9%84%D9%88%D8%A7%D8%A8%D9%84%20%D8%A7%D9%84%D8%B5%D9%8A%D8%A8%20%D9%88%D8%B1%D8%A7%D9%81%D8%B9%20%D8%A7%D9%84%D9%83%D9%84%D9%85%20%D8%A7%D9%84%D8%B7%D9%8A%D8%A8%20%D9%84%D9%84%D8%A5%D9%85%D8%A7%D9%85%20%D8%A7%D8%A8%D9%86%20%D8%A7%D9%84%D9%82%D9%8A%D9%85%20%D9%84%D9%84%D8%B9%D9%84%D8%A7%D9%85%D8%A9%20%D8%A7%D8%A8%D9%86%20%D8%A8%D8%A7%D8%B2%20%D8%B1%D8%AD%D9%85%D9%87%D9%85%20%D8%A7%D9%84%D9%84%D9%87%20-%20Part.mp3", "scholar": "ابن باز", "sourceName": "الموقع الرسمي لابن باز", "sourceUrl": "https://binbaz.org.sa/audios/3864/16-%D8%A7%D9%84%D9%81%D8%B5%D9%84-%D8%A7%D9%84%D8%AE%D8%A7%D9%85%D8%B3-%D8%B9%D8%B4%D8%B1-%D9%81%D9%8A-%D8%B0%D9%83%D8%B1-%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D9%86%D8%A8%D9%8A-%D8%B5%D9%84%D9%89-%D8%A7%D9%84%D9%84%D9%87-%D8%B9%D9%84%D9%8A%D9%87-%D9%88%D8%B3%D9%84%D9%85"}, {"startAt": 0, "duration": "", "title": "كيفية دفع الوسواس في الصلاة", "series": "لقاء الباب المفتوح [186]", "url": "https://sounds.binothaimeen.net/storage/uploads/ftawamp3/od_186_23.mp3", "scholar": "ابن عثيمين", "sourceName": "الموقع الرسمي لابن عثيمين", "sourceUrl": "https://binothaimeen.net/ar/voice_library/lessonDetails/%D9%84%D9%82%D8%A7%D8%A1%20%D8%A7%D9%84%D8%A8%D8%A7%D8%A8%20%D8%A7%D9%84%D9%85%D9%81%D8%AA%D9%88%D8%AD%20%5B186%5D/%D9%83%D9%8A%D9%81%D9%8A%D8%A9%20%D8%AF%D9%81%D8%B9%20%D8%A7%D9%84%D9%88%D8%B3%D9%88%D8%A7%D8%B3%20%D9%81%D9%8A%20%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9/fb2a5bf0-b024-4d0e-b7e3-8c2ae4e6e87e"}, {"startAt": 0, "duration": "", "title": "مشروعية قراءة سورة تبارك كل ليلة", "series": "لقاء الباب المفتوح [5]", "url": "https://sounds.binothaimeen.net/storage/uploads/ftawamp3/od_005_16.mp3", "scholar": "ابن عثيمين", "sourceName": "الموقع الرسمي لابن عثيمين", "sourceUrl": "https://binothaimeen.net/ar/voice_library/lessonDetails/%D9%84%D9%82%D8%A7%D8%A1%20%D8%A7%D9%84%D8%A8%D8%A7%D8%A8%20%D8%A7%D9%84%D9%85%D9%81%D8%AA%D9%88%D8%AD%20%5B5%5D/%D9%85%D8%B4%D8%B1%D9%88%D8%B9%D9%8A%D8%A9%20%D9%82%D8%B1%D8%A7%D8%A1%D8%A9%20%D8%B3%D9%88%D8%B1%D8%A9%20(%D8%AA%D8%A8%D8%A7%D8%B1%D9%83)%20%D9%83%D9%84%20%D9%84%D9%8A%D9%84%D8%A9/3a785e65-7c7b-4412-b3d7-eee3df30bff7"}, {"startAt": 0, "duration": "", "title": "الطهارة إلى الحج — 6", "series": "مختصر بلوغ المرام", "url": "https://sounds.binothaimeen.net/storage/uploads/uploadbin//othaimeen_E/04%20mukhtasar_albuloogh/altahara_ila_alhaj/altahara_ila_alhaj_mukhtasar_albuloogh_othaimeen_E_06.mp3", "scholar": "ابن عثيمين", "sourceName": "الموقع الرسمي لابن عثيمين", "sourceUrl": "https://binothaimeen.net/ar/voice_library/lessonDetails/%D8%A7%D9%84%D8%B7%D9%87%D8%A7%D8%B1%D8%A9%20%D8%A5%D9%84%D9%89%20%D8%A7%D9%84%D8%AD%D8%AC/%D8%A7%D9%84%D8%B7%D9%87%D8%A7%D8%B1%D8%A9%20%D8%A5%D9%84%D9%89%20%D8%A7%D9%84%D8%AD%D8%AC%20-%206/fc49150a-3794-4a79-b0c9-3080aca44775"}, {"startAt": 622, "duration": "", "title": "فضل طلب العلم الشرعي والإخلاص فيه", "series": "سلسلة الهدى والنور — شريط 17", "url": "https://www.al-albany.com/audios/mp3/1/017.mp3", "scholar": "الألباني", "sourceName": "بوابة تراث الإمام الألباني", "sourceUrl": "https://www.al-albany.com/audios/content/3997/%D9%85%D8%A7-%D8%B5%D8%AD%D8%A9-%D8%AD%D8%AF%D9%8A%D8%AB-%D9%84%D9%84%D8%A3%D9%86%D8%A8%D9%8A%D8%A7%D8%A1-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D8%B9%D9%84%D9%85%D8%A7%D8%A1-%D9%81%D8%B6%D9%84-%D8%AF%D8%B1%D8%AC%D8%AA%D9%8A%D9%86-%D9%88%D9%84%D9%84%D8%B9%D9%84%D9%85%D8%A7%D8%A1-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D8%B4%D9%87%D8%AF%D8%A7%D8%A1-%D9%81%D8%B6%D9%84-%D8%AF%D8%B1%D8%AC%D8%A9-%D9%88%D9%85%D8%A7-%D9%81%D8%B6%D9%84-%D8%B7%D9%84%D8%A8-%D8%A7%D9%84%D8%B9%D9%84%D9%85-%D8%A7%D9%84%D8%B4%D8%B1%D8%B9%D9%8A"}, {"startAt": 338, "duration": "", "title": "لا تؤذِ غيرك برفع الصوت بالقرآن والذكر", "series": "سلسلة الهدى والنور — شريط 220", "url": "https://www.al-albany.com/audios/mp3/1/220.mp3", "scholar": "الألباني", "sourceName": "بوابة تراث الإمام الألباني", "sourceUrl": "https://www.al-albany.com/audios/content/6115/%D9%87%D9%84-%D9%8A%D8%AC%D9%88%D8%B2-%D8%A5%D9%8A%D8%B0%D8%A7%D8%A1-%D8%A7%D9%84%D8%BA%D9%8A%D8%B1-%D8%A8%D8%A7%D9%84%D8%AE%D9%8A%D8%B1-%D9%83%D9%82%D8%B1%D8%A7%D8%A1%D8%A9-%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86-%D8%A8%D8%B5%D9%88%D8%AA-%D9%85%D8%B1%D8%AA%D9%81%D8%B9-%D8%A3%D9%88-%D8%A7%D9%84%D8%B0%D9%83%D8%B1-%D8%A8%D8%B9%D8%AF-%D8%B5%D9%84%D8%A7%D8%A9-%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D8%A9"}, {"startAt": 1315, "duration": "", "title": "الصلاة على النبي ﷺ إذا ذكره الخطيب يوم الجمعة", "series": "سلسلة الهدى والنور — شريط 756", "url": "https://www.al-albany.com/audios/mp3/1/756.mp3", "scholar": "الألباني", "sourceName": "بوابة تراث الإمام الألباني", "sourceUrl": "https://www.al-albany.com/audios/content/7288/%D9%88%D9%87%D9%84-%D8%AA%D8%AC%D8%A8-%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D9%86%D8%A8%D9%8A-%D8%B5%D9%84%D9%89-%D8%A7%D9%84%D9%84%D9%87-%D8%B9%D9%84%D9%8A%D9%87-%D9%88%D8%B3%D9%84%D9%85-%D8%A5%D8%B0%D8%A7-%D8%B0%D9%83%D8%B1%D9%87-%D8%A7%D9%84%D8%AE%D8%B7%D9%8A%D8%A8-%D9%8A%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D9%85%D8%B9%D8%A9"}], "islamwebUrl": "https://audio.islamweb.net/audio/lectures/1338/%D8%A8%D8%B5%D8%A7%D8%A6%D8%B1-%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86?lg=1298"};
  var ADHAN_ASSETS = {"ali-mala": "asset:assets/ali-mala-qyjp2knr.mp3", "mansour-zahrani": "asset:assets/mansour-zahrani-2s267wvy.mp3", "mishary-alafasy": "asset:assets/mishary-alafasy-27ms7kdn.mp3", "ahmad-nafees": "asset:assets/ahmad-nafees-2hcaxwpp.mp3", "muhammad-refaat": "asset:assets/muhammad-refaat-47dtenvc.mp3", "abdulbasit": "asset:assets/abdulbasit-ywa0jdwf.mp3", "omar-kazabri": "asset:assets/omar-kazabri-62q99bgj.mp3", "naji-qazaz": "asset:assets/naji-qazaz-jfgy3jh3.mp3", "abdulrazaq-saleh": "asset:assets/abdulrazaq-saleh-8m62312n.mp3", "abu-yasser-jazairi": "asset:assets/abu-yasser-jazairi-e6nmm5yx.mp3"};
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { settings: null, displayName: null, avatarGender: null,
      lastRead: null, bookmarks: [], favorites: [], habits: [],
      plays: {}, posts: [], comments: [], support: [], reports: [],
      nextId: 1, lastTimings: null };
  }
  var storageWarned = false;
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); }
    catch (e) {
      /* Manus review fix: never lose progress silently. If the
         device storage is full, tell the user once, clearly. */
      if (storageWarned) return;
      storageWarned = true;
      try {
        var bar = document.createElement("div");
        bar.setAttribute("role", "alert");
        bar.dir = "rtl";
        bar.style.cssText = "position:fixed;inset-inline:12px;bottom:96px;z-index:99999;background:#7D5638;color:#F0E5D5;border:1px solid #5A4430;border-radius:16px;padding:12px 14px;font-family:sans-serif;font-size:14px;line-height:1.7;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.45)";
        bar.textContent = "تعذر حفظ تقدمك: مساحة تخزين الهاتف ممتلئة. حرّر بعض المساحة ثم أعد المحاولة حتى لا يضيع تقدمك.";
        var close = document.createElement("button");
        close.textContent = "✕";
        close.setAttribute("aria-label", "إغلاق تنبيه امتلاء التخزين");
        close.style.cssText = "margin-inline-start:10px;background:transparent;border:0;color:#F0E5D5;font-size:16px;cursor:pointer";
        close.onclick = function () { bar.remove(); };
        bar.appendChild(close);
        (document.body || document.documentElement).appendChild(bar);
      } catch (e2) {}
    }
  }
  function settingsOf(s) {
    var out = {}, k;
    for (k in DEFAULT_SETTINGS) out[k] = DEFAULT_SETTINGS[k];
    if (s.settings) for (k in s.settings) out[k] = s.settings[k];
    if (out.theme === "system") out.theme = "dark";
    return out;
  }
  function scheduleNative(s) {
    try {
      if (!window.ZadNative || !window.ZadNative.schedulePrayers) return;
      if (!s.lastTimings || !s.lastTimings.Fajr) return;
      var st = settingsOf(s);
      if (!st.cityChosen) return;
      window.ZadNative.schedulePrayers(JSON.stringify({
        city: st.cityName, date: "", timings: s.lastTimings,
        alerts: st.notify || {}, notify: true,
        adhan: st.muezzin || "",
        adhanUrl: ADHAN_ASSETS[st.muezzin] || "",
        /* Adhkar + khatma as a phone notification even while the
           app is closed (native alarms): morning after Fajr,
           evening after Asr, khatma at the chosen time. */
        reminders: st.reminders || { morning: true, evening: true },
        khatmaEnabled: st.khatmaReminderEnabled !== false,
        khatmaTime: st.khatmaReminderTime || "20:00",
        khatmaLastCompleted: st.khatmaLastCompletedDate || "",
        kindMessageEnabled: st.kindMessageEnabled !== false
      }));
    } catch (e) {}
  }
  function postShape(s, p) {
    var comments = s.comments.filter(function (c) { return c.postId === p.id; });
    return { id: p.id, authorName: p.authorName,
      authorAvatarGender: p.authorAvatarGender || null,
      category: p.category || "general", title: p.title || "",
      body: p.body, imageUrl: p.imageUrl || null, hidden: !!p.hidden,
      mine: true, authorFollowed: false, createdAt: p.createdAt,
      updatedAt: p.updatedAt || null,
      likeCount: p.liked ? 1 : 0, liked: !!p.liked,
      duaCount: p.duaed ? 1 : 0, duaed: !!p.duaed,
      saved: !!p.saved, commentCount: comments.length,
      saveCount: p.saved ? 1 : 0 };
  }
  /* Native playback engine (2.14): leaving the app cut the reading
     because the sound lived in the WebView. Inside the APK every
     Audio the bundle creates is this stand-in backed by the native
     MediaPlayer service (own :audio process, Spotify-style top
     player), so recitation continues after exiting/locking until
     ❌ إنهاء. Only the element that pressed play talks to native;
     preloaded ayah elements stay inert. Offline blob: audio (a
     downloaded surah) cannot cross to native, so it falls back to
     a real element — honest limit: that one can still be cut by
     exiting, streamed recitation cannot. */
  var nativeActiveAudio = null;
  var nativePreloadForSrc = "";
  var nativePreloadSrc = "";
  /* Continuous recitation queue (2.15): Mourad reported «زاد ميقرى
     غير سورة وحدة وكيطفى». The queue lived only in the WebView, so
     leaving/locking (or the page being frozen) ended it at the
     surah boundary. Now, when a reciter surah file starts, the
     shim tells the native service the queue (base + surah number)
     and the service itself advances surah after surah — inside the
     app, outside it and with the screen locked — until ❌ إنهاء,
     stopping cleanly after An-Nas (114), never wrapping to 1.
     Only exact reciter-base files queue; lessons/adhan never do. */
  var nativeAdvanced = null;
  function queueFor(src) {
    var bases = (VOICES && VOICES.reciterBases) || [];
    for (var i = 0; i < bases.length; i++) {
      var base = bases[i].base;
      if (src && src.indexOf(base) === 0) {
        var m = /^(\d{3})\.mp3$/.exec(src.slice(base.length));
        if (m) {
          var n = parseInt(m[1], 10);
          if (n >= 1 && n <= 114) return { base: base, surah: n };
        }
      }
    }
    return null;
  }
  function ZadAudio(src) {
    this._src = src || "";
    this._paused = true;
    this._ended = false;
    this._currentTime = 0;
    this._duration = NaN;
    this._rate = 1;
    this._muted = false;
    this._volume = 1;
    this.preload = "";
    this.loop = false;
    this.readyState = 0;
    this.error = null;
    this._listeners = {};
    this._bufferedEnd = 0;
    /* The bundle's background keeper treats this like a real
       element (isConnected/setAttribute/style/appendChild): report
       connected so it never tries to append a non-node and throws. */
    this.isConnected = true;
    this.style = {};
    this.tabIndex = -1;
    this._real = null;
    this._playResolve = null;
    this._playReject = null;
    this._lastPos = 0;
    this._lastPosAt = 0;
    var self = this;
    ["play", "pause", "ended", "timeupdate", "loadedmetadata",
     "durationchange", "error", "seeked", "playing", "waiting",
     "canplay", "loadstart"].forEach(function (ev) {
      self["on" + ev] = null;
    });
  }
  ZadAudio.prototype.addEventListener = function (type, fn) {
    (this._listeners[type] = this._listeners[type] || []).push(fn);
  };
  ZadAudio.prototype.setAttribute = function () {};
  ZadAudio.prototype.getAttribute = function () { return null; };
  Object.defineProperty(ZadAudio.prototype, "buffered", {
    get: function () {
      var end = this._bufferedEnd || 0;
      return { length: end > 0 ? 1 : 0,
        start: function () { return 0; },
        end: function () { return end; } };
    }
  });
  ZadAudio.prototype.removeEventListener = function (type, fn) {
    var list = this._listeners[type] || [];
    this._listeners[type] = list.filter(function (f) { return f !== fn; });
  };
  ZadAudio.prototype._emit = function (type) {
    var ev = { type: type, target: this, currentTarget: this };
    var list = (this._listeners[type] || []).slice();
    for (var i = 0; i < list.length; i++) {
      try { list[i].call(this, ev); } catch (e) {}
    }
    var handler = this["on" + type];
    if (typeof handler === "function") {
      try { handler.call(this, ev); } catch (e) {}
    }
    if (type === "play" || type === "pause" || type === "ended") {
      try { document.dispatchEvent(new Event(type)); } catch (e) {}
    }
  };
  ZadAudio.prototype._isBlob = function () {
    return /^blob:|^data:/.test(this._src || "");
  };
  ZadAudio.prototype._realEl = function () {
    if (!this._real) {
      var RealAudio = window.__zadRealAudio;
      this._real = new RealAudio();
      var self = this;
      ["play", "pause", "ended", "timeupdate", "loadedmetadata",
       "durationchange", "error", "seeked", "playing"].forEach(function (ev) {
        self._real.addEventListener(ev, function () {
          if (ev === "ended") { self._ended = true; self._paused = true; }
          if (ev === "play") { self._paused = false; self._ended = false; }
          if (ev === "pause") self._paused = true;
          self._emit(ev);
        });
      });
    }
    return this._real;
  };
  Object.defineProperty(ZadAudio.prototype, "src", {
    get: function () { return this._src; },
    set: function (v) {
      if ((v || "") !== this._src) {
        /* Real-element semantics: a new source starts at 0. Without
           this, the same-element hand-over started the next surah
           at the previous surah's end position and it stopped. */
        this._currentTime = 0;
        this._lastPos = 0;
        this._lastPosAt = 0;
        this._duration = NaN;
        this._bufferedEnd = 0;
        this.error = null;
      }
      this._src = v || "";
      this._ended = false;
      this.readyState = 0;
      if (this._real) this._real.src = this._src;
    }
  });
  Object.defineProperty(ZadAudio.prototype, "currentSrc", {
    get: function () { return this._src; }
  });
  Object.defineProperty(ZadAudio.prototype, "paused", {
    get: function () {
      return this._real && this._isBlob() ? this._real.paused : this._paused;
    }
  });
  Object.defineProperty(ZadAudio.prototype, "ended", {
    get: function () { return this._ended; }
  });
  Object.defineProperty(ZadAudio.prototype, "duration", {
    get: function () {
      return this._real && this._isBlob() ? this._real.duration : this._duration;
    }
  });
  Object.defineProperty(ZadAudio.prototype, "currentTime", {
    get: function () {
      if (this._real && this._isBlob()) return this._real.currentTime;
      if (this === nativeActiveAudio && !this._paused && this._lastPosAt) {
        var t = this._lastPos
          + (Date.now() - this._lastPosAt) / 1000 * this._rate;
        if (isFinite(this._duration)) t = Math.min(t, this._duration);
        return t;
      }
      return this._currentTime;
    },
    set: function (v) {
      this._currentTime = Number(v) || 0;
      this._lastPos = this._currentTime;
      this._lastPosAt = Date.now();
      if (this._ended && this._currentTime < (this._duration || Infinity)) {
        this._ended = false;
      }
      if (this._real && this._isBlob()) {
        try { this._real.currentTime = this._currentTime; } catch (e) {}
      } else if (this === nativeActiveAudio && window.ZadNative) {
        try { window.ZadNative.nativeSeek(this._currentTime); } catch (e) {}
      }
    }
  });
  Object.defineProperty(ZadAudio.prototype, "playbackRate", {
    get: function () { return this._rate; },
    set: function (v) {
      this._rate = Number(v) || 1;
      if (this._real) this._real.playbackRate = this._rate;
      if (this === nativeActiveAudio && window.ZadNative) {
        try { window.ZadNative.nativeSetRate(this._rate); } catch (e) {}
      }
    }
  });
  Object.defineProperty(ZadAudio.prototype, "muted", {
    get: function () { return this._muted; },
    set: function (v) {
      this._muted = !!v;
      if (this._real) this._real.muted = this._muted;
      if (this === nativeActiveAudio && window.ZadNative) {
        try { window.ZadNative.nativeSetMuted(this._muted); } catch (e) {}
      }
    }
  });
  Object.defineProperty(ZadAudio.prototype, "volume", {
    get: function () { return this._volume; },
    set: function (v) {
      this._volume = Number(v);
      if (this._real) this._real.volume = this._volume;
    }
  });
  ZadAudio.prototype.removeAttribute = function (name) {
    if (name === "src") {
      this._src = "";
      if (this._real) this._real.removeAttribute("src");
    }
  };
  ZadAudio.prototype.load = function () {
    this._ended = false;
    if (this._isBlob()) {
      var r = this._realEl();
      if (r.src !== this._src) r.src = this._src;
      r.load();
      return;
    }
    if (this === nativeActiveAudio && this._src && window.ZadNative) {
      try {
        window.ZadNative.nativeLoad(this._src, this._currentTime || 0,
          this._rate, this._muted);
      } catch (e) {}
    } else if (this._src && window.ZadNative
        && window.ZadNative.nativePreload) {
      /* Actual native preload of the next ayah/surah. The app
         prepares several ayahs ahead; only the first prepared
         file after the active one is the true next, so preload
         that one and ignore the rest — preloading everything
         would steal bandwidth from the words playing now. */
      var activeSrc = nativeActiveAudio ? nativeActiveAudio._src : "";
      if (this._src !== activeSrc
          && nativePreloadForSrc !== activeSrc) {
        nativePreloadForSrc = activeSrc;
        nativePreloadSrc = this._src;
        try { window.ZadNative.nativePreload(this._src); } catch (e) {}
      }
    }
  };
  ZadAudio.prototype.play = function () {
    var self = this;
    if (!this._src) return Promise.resolve();
    if (this._isBlob()) {
      var r = this._realEl();
      if (r.src !== this._src) r.src = this._src;
      r.muted = this._muted;
      r.playbackRate = this._rate;
      nativeActiveAudio = this;
      return r.play();
    }
    /* Muted unlock trick (adhan warm-up): no native sound needed,
       and no top-player notification flash for silence. */
    if (this._muted) {
      this._paused = false;
      this._emit("play");
      return Promise.resolve();
    }
    nativeActiveAudio = this;
    if (nativePreloadSrc === this._src) {
      nativePreloadForSrc = "";
      nativePreloadSrc = "";
    }
    this._paused = false;
    this.error = null;
    /* The native queue already advanced into this surah while the
       page was frozen: adopt it at its real position instead of
       restarting it from 0. */
    var adoptAdvanced = !!(nativeAdvanced
      && nativeAdvanced.url === this._src);
    if (adoptAdvanced) {
      this._currentTime = nativeAdvanced.pos
        + (Date.now() - nativeAdvanced.at) / 1000;
      nativeAdvanced = null;
    } else if (this._ended
        || (isFinite(this._duration) && this._duration > 0
            && this._currentTime >= this._duration)) {
      this._currentTime = 0;
    }
    this._ended = false;
    this._lastPos = this._currentTime || 0;
    this._lastPosAt = Date.now();
    var promise = new Promise(function (resolve, reject) {
      self._playResolve = resolve;
      self._playReject = reject;
      setTimeout(function () {
        if (self._playResolve === resolve) {
          self._playResolve = null; self._playReject = null; resolve();
        }
      }, 8000);
    });
    try {
      if (adoptAdvanced && window.ZadNative.nativeResume) {
        window.ZadNative.nativeResume();
      } else {
        var q = queueFor(this._src);
        if (q && window.ZadNative.nativeQueue) {
          window.ZadNative.nativeQueue(q.base, q.surah);
        } else if (window.ZadNative.nativeQueue) {
          window.ZadNative.nativeQueue("", 0);
        }
        window.ZadNative.nativePlay(this._src, this._currentTime || 0,
          this._rate, this._muted);
      }
    } catch (e) {
      this._paused = true;
      if (this._playReject) this._playReject(e);
    }
    this._emit("play");
    return promise;
  };
  ZadAudio.prototype.pause = function () {
    if (this._real && this._isBlob()) { this._real.pause(); return; }
    var wasPlaying = !this._paused;
    this._currentTime = this.currentTime;
    this._paused = true;
    if (this === nativeActiveAudio && window.ZadNative && !this._muted
        && !(nativeAdvanced && nativeAdvanced.url === this._src)) {
      try { window.ZadNative.nativePause(); } catch (e) {}
    }
    if (wasPlaying) this._emit("pause");
  };
  window.__zadNativeAudio = function (event, pos, dur, url, title) {
    var a = nativeActiveAudio;
    if (event === "advanced" && url) {
      /* Native queue crossed into the next surah by itself. Tell
         the page exactly like a normal end-of-surah so its queue,
         mini player and title follow; play() then adopts the
         already-playing file instead of restarting it. If the page
         does not take over (frozen/unmounted), keep this element
         as the active one so events and the top player stay true,
         and the native queue keeps advancing regardless. */
      nativeAdvanced = { url: url, pos: isFinite(pos) ? pos : 0,
        at: Date.now() };
      if (mediaMeta && title) mediaMeta.title = title;
      mediaActive = true;
      if (a && !a._isBlob()) {
        a._src = url;
        a._duration = isFinite(dur) && dur > 0 ? dur : NaN;
        a._currentTime = nativeAdvanced.pos;
        a._lastPos = nativeAdvanced.pos;
        a._lastPosAt = Date.now();
        a._bufferedEnd = 0;
        a._paused = true;
        a._ended = true;
        a._emit("ended");
        if (nativeActiveAudio === a) { a._ended = false; a._paused = false; }
      }
      sendMediaState();
      return;
    }
    if (!a || a._isBlob()) return;
    if (isFinite(dur) && dur > 0) a._duration = dur;
    if (isFinite(pos) && a._duration > 0) {
      a._bufferedEnd = Math.max(a._bufferedEnd || 0,
        Math.min(a._duration, pos + 20));
    }
    if (isFinite(pos)) {
      a._currentTime = pos;
      a._lastPos = pos;
      a._lastPosAt = Date.now();
    }
    if (event === "loadedmetadata" || event === "durationchange") {
      a.readyState = 4;
      a._emit(event);
      return;
    }
    if (event === "playing" || event === "play") {
      a._paused = false;
      a._ended = false;
      if (a._playResolve) {
        var resolve = a._playResolve;
        a._playResolve = null; a._playReject = null; resolve();
      }
      a._emit(event);
      return;
    }
    if (event === "pause") {
      var was = !a._paused;
      a._paused = true;
      if (was) a._emit("pause");
      return;
    }
    if (event === "ended") {
      a._paused = true;
      a._ended = true;
      a._emit("ended");
      return;
    }
    if (event === "waiting" || event === "stalled") {
      /* Buffering/reconnecting in the native service: freeze the
         position, keep the player in its playing state, and let
         it resume by itself from the same place. Never surface
         this as a pause or an error to the app. */
      a._paused = false;
      a._lastPos = a._currentTime;
      a._lastPosAt = 0;
      a._emit("waiting");
      return;
    }
    if (event === "error") {
      a._paused = true;
      a.error = { code: 4 };
      if (a._playReject) {
        var reject = a._playReject;
        a._playResolve = null; a._playReject = null;
        reject(new Error("native audio error"));
      }
      a._emit("error");
      return;
    }
    a._emit(event);
  };
  window.__zadActiveAudio = function () { return nativeActiveAudio; };
  try {
    if (window.ZadNative && window.ZadNative.nativePlay) {
      window.__zadRealAudio = window.Audio;
      window.Audio = ZadAudio;
    }
  } catch (e) {}
  /* Spotify-style phone player bridge (APK only): the web bundle
     already registers Media Session metadata/handlers for the
     browser player. Capture them here so the native foreground
     service can show the same title/reciter with prev, play/pause,
     next and ❌ stop in the notification shade and on the lock
     screen, and route those taps back to the app's own handlers.
     If this WebView has no Media Session at all, provide a storing
     stand-in so the bundle still registers its handlers. */
  var mediaHandlers = {}, mediaMeta = null, mediaActive = false;
  try {
    if (typeof window.MediaMetadata !== "function") {
      window.MediaMetadata = function (init) {
        init = init || {};
        this.title = init.title || ""; this.artist = init.artist || "";
        this.album = init.album || ""; this.artwork = init.artwork || [];
      };
    }
    var fakeMs = null;
    if (!("mediaSession" in navigator) || !navigator.mediaSession) {
      fakeMs = { playbackState: "none",
        setPositionState: function () {} };
      var fakeMeta = null;
      Object.defineProperty(fakeMs, "metadata", {
        configurable: true, enumerable: true,
        get: function () { return fakeMeta; },
        set: function (v) { fakeMeta = v; mediaMeta = v;
          if (v) mediaActive = true; } });
      fakeMs.setActionHandler = function (action, handler) {
        if (handler) mediaHandlers[action] = handler;
        else delete mediaHandlers[action];
      };
      Object.defineProperty(window.navigator, "mediaSession", {
        configurable: true, get: function () { return fakeMs; } });
    }
    if (!fakeMs) {
    var msProto = Object.getPrototypeOf(navigator.mediaSession);
    var origSetHandler = msProto.setActionHandler;
    msProto.setActionHandler = function (action, handler) {
      if (handler) mediaHandlers[action] = handler;
      else delete mediaHandlers[action];
      try { return origSetHandler.call(this, action, handler); }
      catch (e) { return undefined; }
    };
    var metaDesc = Object.getOwnPropertyDescriptor(msProto, "metadata");
    if (metaDesc && metaDesc.set && metaDesc.configurable) {
      Object.defineProperty(msProto, "metadata", {
        configurable: true, enumerable: metaDesc.enumerable,
        get: metaDesc.get,
        set: function (v) {
          mediaMeta = v; if (v) mediaActive = true;
          return metaDesc.set.call(this, v);
        } });
    } else {
      /* Non-configurable metadata: poll reads it below, and the
         play event still marks the player active. */
    }
    }
  } catch (e) {}
  function currentAudio() {
    if (nativeActiveAudio) return nativeActiveAudio;
    var els = document.querySelectorAll("audio,video"), i, last = null;
    for (i = 0; i < els.length; i++) {
      if (!els[i].paused && !els[i].ended) return els[i];
      if (els[i].src || els[i].currentSrc) last = els[i];
    }
    return last;
  }
  function mediaSnapshot() {
    var meta = mediaMeta;
    try {
      if (!meta && navigator.mediaSession) meta = navigator.mediaSession.metadata;
    } catch (e) {}
    var a = currentAudio();
    var playing = !!(a && !a.paused && !a.ended);
    return JSON.stringify({
      active: !!(mediaActive && meta && (meta.title || meta.artist)),
      title: meta ? String(meta.title || "زاد") : "زاد",
      artist: meta ? String(meta.artist || "") : "",
      playing: playing,
      duration: a && isFinite(a.duration) ? a.duration : 0,
      position: a && isFinite(a.currentTime) ? a.currentTime : 0
    });
  }
  function sendMediaState() {
    try {
      if (window.ZadNative && window.ZadNative.mediaState)
        window.ZadNative.mediaState(mediaSnapshot());
    } catch (e) {}
  }
  window.__zadMediaAction = function (action, value) {
    try {
      if (action === "stop") {
        mediaActive = false;
        nativeAdvanced = null;
        try {
          if (window.ZadNative && window.ZadNative.nativeStop)
            window.ZadNative.nativeStop();
        } catch (e) {}
        if (mediaHandlers.stop) mediaHandlers.stop({});
        else { var a0 = currentAudio(); if (a0) a0.pause(); }
        sendMediaState(); return;
      }
      if (action === "play" && mediaHandlers.play) mediaHandlers.play({});
      else if (action === "pause" && mediaHandlers.pause) mediaHandlers.pause({});
      else if (action === "nexttrack" || action === "previoustrack") {
        if (mediaHandlers[action]) mediaHandlers[action]({});
        else {
          /* Voices section registers no next/prev handler; its
             controls live in the full player. Open it, tap the
             surah button, and close it again — in the background
             this is invisible, and the mini player stays as it was. */
          var label = action === "nexttrack" ? "السورة التالية" : "السورة السابقة";
          var btn = document.querySelector('[aria-label="' + label + '"]');
          if (btn) btn.click();
          else {
            var expand = document.querySelector(
              '[aria-label^="تكبير المشغّل"]');
            if (expand) {
              expand.click();
              setTimeout(function () {
                var b2 = document.querySelector(
                  '[aria-label="' + label + '"]');
                if (b2) b2.click();
                setTimeout(function () {
                  var close = document.querySelector(
                    '[aria-label^="تصغير الشاشة الكاملة"]');
                  if (close) close.click();
                  sendMediaState();
                }, 80);
              }, 80);
            }
          }
        }
      }
      else if (action === "seekto" && mediaHandlers.seekto)
        mediaHandlers.seekto({ seekTime: Number(value) || 0 });
      else {
        var a = currentAudio();
        if (a && action === "play") a.play();
        if (a && action === "pause") a.pause();
      }
    } catch (e) {}
    setTimeout(sendMediaState, 150);
  };
  document.addEventListener("play", function () {
    mediaActive = true; setTimeout(sendMediaState, 100);
  }, true);
  document.addEventListener("pause", function () {
    setTimeout(sendMediaState, 100);
  }, true);
  document.addEventListener("loadedmetadata", function () {
    setTimeout(sendMediaState, 100);
  }, true);
  document.addEventListener("durationchange", function () {
    setTimeout(sendMediaState, 100);
  }, true);
  setInterval(sendMediaState, 2000);
  var __zadErr = "";
  window.addEventListener("error", function (e) {
    __zadErr = String((e && e.message) || "error");
  }, true);
  setTimeout(function () {
    var r = document.querySelector("[data-generated-space-root]");
    /* The shell ships a loading child inside the root, so checking
       firstChild never fired. The real app replaces it with the
       .hatch-space-root element; if that never appears the bundle
       failed to start and the loading text would hang forever. */
    if (r && !r.querySelector(".hatch-space-root")) {
      r.innerHTML = '<div dir="rtl" style="font-family:sans-serif;background:#1E1710;color:#F0E5D5;min-height:100vh;padding:32px 20px;text-align:center">'
        + '<h2>زاد / ZAD</h2><p>الإصدار 2.16 · بناء 90</p><p>تعذر فتح التطبيق. اضغط إعادة المحاولة.</p>'
        + '<p style="opacity:.7;font-size:12px;direction:ltr">' + __zadErr.replace(/[<>&]/g, "") + '</p>'
        + '<button onclick="location.reload()" style="background:#7D5638;color:#F0E5D5;border:0;border-radius:12px;padding:12px 28px;font-size:16px">إعادة المحاولة</button></div>';
    }
  }, 8000);
  var origFetch = window.fetch.bind(window);
  async function directJson(url) {
    var r = await origFetch(url);
    if (!r.ok) throw new Error("تعذر الاتصال الآن.");
    return r.json();
  }
  async function handle(action, args) {
    args = args || {};
    var s = load();
    switch (action) {
      case "createDeviceIdentity": {
        var rnd = function () {
          return Math.random().toString(36).slice(2) +
            Date.now().toString(36);
        };
        return { id: "apk-" + rnd(), secret: rnd() + rnd() };
      }
      case "getState":
        return { displayName: s.displayName, avatarGender: s.avatarGender,
          isOwner: false, signedIn: true, viewerKind: "member",
          deviceValid: true, settings: settingsOf(s),
          lastRead: s.lastRead, bookmarks: s.bookmarks,
          favorites: s.favorites, habits: s.habits };
      case "saveProfile":
        s.displayName = String(args.displayName || "").trim();
        if (args.avatarGender !== undefined) s.avatarGender = args.avatarGender;
        save(s);
        return { displayName: s.displayName, avatarGender: s.avatarGender };
      case "signOutCommunity":
        s.displayName = null; save(s); return { ok: true };
      case "saveAvatarGender":
        s.avatarGender = args.avatarGender; save(s);
        return { avatarGender: s.avatarGender, saved: !!s.displayName };
      case "saveSettings":
        s.settings = args.settings; save(s); scheduleNative(s);
        return { ok: true };
      case "setLastRead":
        s.lastRead = { surah: args.surah, ayah: args.ayah,
          surahName: args.surahName }; save(s); return { ok: true };
      case "toggleBookmark": {
        var i = s.bookmarks.findIndex(function (b) {
          return b.surah === args.surah && b.ayah === args.ayah; });
        if (i >= 0) { s.bookmarks.splice(i, 1); save(s);
          return { bookmarked: false }; }
        s.bookmarks.push({ surah: args.surah, ayah: args.ayah,
          surahName: args.surahName }); save(s);
        return { bookmarked: true };
      }
      case "toggleFavorite": {
        var j = s.favorites.indexOf(args.itemKey);
        if (j >= 0) { s.favorites.splice(j, 1); save(s);
          return { favorite: false }; }
        s.favorites.push(args.itemKey); save(s);
        return { favorite: true };
      }
      case "toggleHabit": {
        var h = s.habits.find(function (x) {
          return x.date === args.date && x.habitKey === args.habitKey; });
        if (h) h.done = !!args.done;
        else s.habits.push({ date: args.date, habitKey: args.habitKey,
          done: !!args.done });
        save(s); scheduleNative(s); return { ok: true };
      }
      case "deleteMyData":
        try { localStorage.removeItem(KEY); } catch (e) {}
        return { ok: true };
      case "getVoicesAudio": return VOICES;
      case "getReciterPlays":
        return { plays: Object.keys(s.plays).map(function (code) {
          return { code: code, plays: s.plays[code] }; }) };
      case "recordReciterPlay":
        s.plays[args.code] = (s.plays[args.code] || 0) + 1; save(s);
        return { code: args.code, plays: s.plays[args.code] };
      case "getSurahAudio": {
        var folders = { "saad-alghamdi": "Ghamadi_40kbps",
          "nasser-alqatami": "Nasser_Alqatami_128kbps" };
        var audio = {}, ayah;
        if (folders[args.reciter]) {
          var s3 = String(args.number).padStart(3, "0");
          for (ayah = 1; ayah <= args.ayahCount; ayah++) {
            audio[String(ayah)] = "https://everyayah.com/data/" +
              folders[args.reciter] + "/" + s3 +
              String(ayah).padStart(3, "0") + ".mp3";
          }
          return { audioByAyah: audio };
        }
        var json = await directJson(
          "https://api.alquran.cloud/v1/surah/" + args.number + "/" +
          encodeURIComponent(args.reciter));
        ((json.data && json.data.ayahs) || []).forEach(function (a) {
          if (a.audio) audio[String(a.numberInSurah)] = String(a.audio);
        });
        return { audioByAyah: audio };
      }
      case "getChapterAudio": {
        var ids = { "ar.alafasy": 7, "ar.abdulbasitmurattal": 2,
          "ar.husary": 6, "ar.minshawi": 9, "ar.abdurrahmaansudais": 3,
          "ar.saoodshuraym": 10, "ar.shaatree": 4,
          "ar.yasseraldossari": 97 };
        var id = ids[args.reciter];
        if (!id) return { available: false, audioUrl: null, timings: [] };
        var cj = await directJson(
          "https://api.quran.com/api/v4/chapter_recitations/" + id +
          "/" + args.number + "?segments=true");
        var file = cj.audio_file || {};
        var timings = (file.timestamps || []).map(function (t) {
          return { ayah: Number(String(t.verse_key || "").split(":")[1]),
            fromMs: Number(t.timestamp_from), toMs: Number(t.timestamp_to) };
        }).filter(function (t) {
          return Number.isInteger(t.ayah) && t.ayah >= 1 &&
            isFinite(t.fromMs) && isFinite(t.toMs) && t.toMs > t.fromMs;
        }).sort(function (a, b) { return a.ayah - b.ayah; });
        var ok = typeof file.audio_url === "string" &&
          /^https:\/\/download\.quranicaudio\.com\//.test(file.audio_url) &&
          timings.length > 0 &&
          timings.every(function (t, idx) { return t.ayah === idx + 1; });
        return ok ? { available: true, audioUrl: file.audio_url, timings: timings }
          : { available: false, audioUrl: null, timings: [] };
      }
      case "listPosts": {
        var posts = s.posts.filter(function (p) { return !p.hidden; });
        if (args.savedOnly) posts = posts.filter(function (p) { return p.saved; });
        if (args.followedOnly) posts = [];
        return { posts: posts.slice().reverse().map(function (p) {
          return postShape(s, p); }) };
      }
      case "getHomeCommunityHighlights": {
        var hp = s.posts.filter(function (p) { return !p.hidden; })
          .slice().reverse().slice(0, 3);
        return { totalPosts: s.posts.length,
          posts: hp.map(function (p) { return postShape(s, p); }) };
      }
      case "getDailyTopPosts":
        return { posts: s.posts.filter(function (p) { return !p.hidden; })
          .slice().reverse().slice(0, 4)
          .map(function (p) { return postShape(s, p); }) };
      case "createPost": {
        var np = { id: s.nextId++, authorName: s.displayName || "مستخدم زاد",
          authorAvatarGender: s.avatarGender, category: "general",
          title: "", body: String(args.body || ""),
          imageUrl: args.image && args.image.dataBase64
            ? "data:image/jpeg;base64," + args.image.dataBase64 : null,
          hidden: false, createdAt: new Date().toISOString(),
          updatedAt: null, liked: false, duaed: false, saved: false };
        s.posts.push(np); save(s); return { id: np.id };
      }
      case "editPost": {
        var ep = s.posts.find(function (p) { return p.id === args.postId; });
        if (ep) { ep.body = String(args.body || "");
          ep.updatedAt = new Date().toISOString(); save(s); }
        return { ok: true };
      }
      case "deletePost":
        s.posts = s.posts.filter(function (p) { return p.id !== args.postId; });
        s.comments = s.comments.filter(function (c) {
          return c.postId !== args.postId; });
        save(s); return { ok: true };
      case "toggleLike": case "toggleDua": case "toggleSave": {
        var tp = s.posts.find(function (p) { return p.id === args.postId; });
        if (!tp) throw new Error("المنشور غير موجود.");
        if (action === "toggleLike") { tp.liked = !tp.liked; save(s);
          return { liked: tp.liked }; }
        if (action === "toggleDua") { tp.duaed = !tp.duaed; save(s);
          return { duaed: tp.duaed }; }
        tp.saved = !tp.saved; save(s); return { saved: tp.saved };
      }
      case "listComments":
        return { comments: s.comments
          .filter(function (c) { return c.postId === args.postId; })
          .map(function (c) { return { id: c.id, authorName: c.authorName,
            authorAvatarGender: c.authorAvatarGender || null, body: c.body,
            mine: true, createdAt: c.createdAt }; }) };
      case "addComment":
        s.comments.push({ id: s.nextId++, postId: args.postId,
          authorName: s.displayName || "مستخدم زاد",
          authorAvatarGender: s.avatarGender,
          body: String(args.body || ""),
          createdAt: new Date().toISOString() });
        save(s); return { ok: true };
      case "reportPost":
        s.reports.push({ id: s.nextId++, postId: args.postId,
          postTitle: "", reason: String(args.reason || ""),
          status: "open", createdAt: new Date().toISOString() });
        save(s); return { ok: true };
      case "getMemberProfile": {
        var mine = s.posts.filter(function (p) { return !p.hidden; });
        return { name: s.displayName || "مستخدم زاد",
          avatarGender: s.avatarGender, mine: true, followed: false,
          postCount: mine.length,
          posts: mine.slice().reverse().map(function (p) {
            return postShape(s, p); }) };
      }
      case "toggleFollow":
        return { followed: false, authorName: s.displayName || "مستخدم زاد" };
      case "listFollowing": return { following: [] };
      case "getFollowUpdates": return { newCount: 0, latest: null };
      case "markFollowedSeen": return { ok: true };
      case "getCommentUpdates": return { comments: [] };
      case "listReports": return { reports: s.reports };
      case "resolveReport":
        s.reports = s.reports.filter(function (r) {
          return r.id !== args.reportId; });
        save(s); return { ok: true };
      case "moderatePost": {
        var mp = s.posts.find(function (p) { return p.id === args.postId; });
        if (mp) { mp.hidden = !!args.hidden; save(s); }
        return { ok: true };
      }
      case "submitSupport":
        s.support.push({ id: s.nextId++, kind: args.kind,
          authorName: s.displayName, body: String(args.body || ""),
          createdAt: new Date().toISOString() });
        save(s); return { ok: true };
      case "listSupport": return { messages: s.support.slice().reverse() };
      case "nafasGetMemory": return { summary: s.nafasMemory || null };
      case "nafasDeleteMemory":
        delete s.nafasMemory; save(s); return { ok: true };
      case "nafasChat": {
        var text = (args.messages || []).map(function (m) {
          return m.text || ""; }).join(" ");
        if (/انتحار|أقتل نفسي|اقتل نفسي|أؤذي نفسي|اوذي نفسي|لا أريد العيش|لا اريد العيش/.test(text)) {
          return { reply: "سلامتك أهم شيء الآن. تواصل فورًا مع شخص قريب تثق به أو مختص، أو خدمات الطوارئ في بلدك عند الخطر، ولا تبقَ وحدك مع هذا الثقل.",
            suggestion: "none", surah: null, crisis: true };
        }
        throw new Error("تعذر الرد الآن في نسخة APK. كلامك باقٍ هنا، وحاول مجددًا لاحقًا.");
      }
      case "nafasEndSession":
        return { summary: "جلسة قصيرة هادئة. مرحبًا بك في أي وقت تحتاج فيه من يسمعك.",
          step: "خذ دقيقة تنفس ببطء، واشرب كوب ماء.",
          memorySaved: false, crisis: false };
      default:
        /* Prayer times, city search/reverse and tafsir have direct
           fallbacks in the app itself; failing here triggers them. */
        throw new Error("تعذر إتمام العملية الآن.");
    }
  }
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input
      : (input && input.url) || "";
    if (url.indexOf("/actions") >= 0 || /actions$/.test(url)) {
      var readBody = (init && typeof init.body === "string")
        ? Promise.resolve(init.body)
        : (input && typeof input.clone === "function"
            ? input.clone().text().catch(function () { return "{}"; })
            : Promise.resolve("{}"));
      return readBody.then(function (raw) {
        var body = {};
        try { body = JSON.parse(raw || "{}"); } catch (e) {}
        return handle(body.action, body.args);
      }).then(function (data) {
        return new Response(JSON.stringify({ data: data }),
          { status: 200, headers: { "content-type": "application/json" } });
      }, function (err) {
        return new Response(JSON.stringify({
          error: { message: String(err && err.message || err) } }),
          { status: 400, headers: { "content-type": "application/json" } });
      });
    }
    var p = origFetch(input, init);
    if (url.indexOf("api.aladhan.com/v1/timings/") >= 0) {
      p.then(function (r) {
        try {
          r.clone().json().then(function (j) {
            var t = j && j.data && j.data.timings;
            if (t && t.Fajr) {
              var s = load(); s.lastTimings = t; save(s); scheduleNative(s);
            }
          }).catch(function () {});
        } catch (e) {}
      }).catch(function () {});
    }
    return p;
  };
  window.__zadBack = function () { try { window.history.back(); } catch (e) {} };
  try {
    window.close = function () {
      try { window.ZadNative.exitApp(); } catch (e) {}
    };
  } catch (e) {}
  /* Re-arm native adhan alarms from the last known timings on open. */
  try { scheduleNative(load()); } catch (e) {}
})();
