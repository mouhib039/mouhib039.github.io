/* زاد — نموذج تفاعلي 0.1
   كل ما يظهر هنا حقيقي أو معلن صراحة أنه غير مبني. لا بيانات دينية وهمية. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- storage ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('zad2_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('zad2_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function today() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 2600);
  }

  /* ---------- XP (real actions only) ---------- */
  function xpAdd(n) {
    var total = store.get('xpTotal', 0) + n;
    var days = store.get('xpDays', {});
    days[today()] = (days[today()] || 0) + n;
    store.set('xpTotal', total);
    store.set('xpDays', days);
    renderProfile();
  }
  function xpToday() { return store.get('xpDays', {})[today()] || 0; }
  function xpWeek() {
    var days = store.get('xpDays', {}), sum = 0, d = new Date();
    for (var i = 0; i < 7; i++) {
      var p = function (n) { return String(n).padStart(2, '0'); };
      var k = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
      sum += days[k] || 0;
      d.setDate(d.getDate() - 1);
    }
    return sum;
  }
  function levelOf(xp) { return 1 + Math.floor(xp / 100); }

  /* ---------- navigation ---------- */
  var currentView = 'home';
  var stack = [];
  var NAV_VIEWS = { quran: 1, prayer: 1, home: 1, adhkar: 1, community: 1 };

  function go(view, opts) {
    var el = $('[data-view="' + view + '"]');
    if (!el) return;
    if (!opts || !opts.back) stack.push(currentView);
    currentView = view;
    $$('.view').forEach(function (v) { v.classList.toggle('active', v === el); });
    window.scrollTo(0, 0);
    $$('.bottom-nav button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-go') === view);
    });
    if (view === 'quran' && !$('#surahList').childElementCount) renderSurahs();
    if (view === 'adhkar') renderAdhkar();
    if (view === 'prayer') { renderPrayer(); renderQibla(); }
    if (view === 'recitation') renderReciters();
    if (view === 'profile') renderProfile();
    if (view === 'tasbih') renderIstighfar();
    closeDrawer();
  }
  function back() {
    if ($('#drawer').classList.contains('hidden') === false) { closeDrawer(); return; }
    if (currentView !== 'home') { go('home', { back: true }); return; }
    toast('اضغط مرة أخرى للخروج');
  }
  window.addEventListener('popstate', function () { go('home', { back: true }); });

  /* ---------- tiles ---------- */
  var TILES = [
    [['prayer', 'i-mosque', 'الصلاة', 'المواقيت والقبلة'], ['times', 'i-clock', 'مواقيت الصلاة', 'اليوم من Aladhan'], ['quran', 'i-book', 'القرآن', '١١٤ سورة دون اتصال'], ['adhkar', 'i-beads', 'الأذكار', 'بمصادرها'], ['tasbih', 'i-hand', 'التسبيح والاستغفار', 'عدّاد حقيقي']],
    [['recitation', 'i-headphones', 'التلاوة الصوتية', 'عشرة قرّاء'], ['knowledge', 'i-cap', 'العلم والمعرفة', 'غير مبني بعد'], ['stories', 'i-scroll', 'القصص', 'غير مبني بعد'], ['community', 'i-people', 'مجتمع زاد', 'غير موصول'], ['nafas', 'i-breath', 'نَفَس', 'غير مبني بعد']],
    [['friday', 'i-calendar', 'الجمعة', 'غير مبني بعد'], ['khatma', 'i-mushaf', 'الختمة القرآنية', 'غير مبني بعد'], ['achievements', 'i-trophy', 'الإنجازات', 'غير مبني بعد'], ['support', 'i-heart', 'دعم زاد', 'غير مفعّل'], ['saved', 'i-bookmark', 'المحفوظات', 'غير مبني بعد']]
  ];
  function tileHTML(t) {
    return '<button class="tile" data-go="' + t[0] + '">' +
      '<svg class="icon" aria-hidden="true"><use href="#' + t[1] + '"/></svg>' +
      '<span>' + t[2] + '</span><small>' + t[3] + '</small></button>';
  }
  ['#tiles1', '#tiles2', '#tiles3'].forEach(function (sel, i) {
    $(sel).innerHTML = TILES[i].map(tileHTML).join('');
  });

  /* ---------- drawer ---------- */
  var DRAWER = [
    ['profile', 'i-person', 'الملف الشخصي'],
    ['settings', 'i-gear', 'الإعدادات'],
    ['notifications', 'i-bell', 'التنبيهات'],
    ['appearance', 'i-contrast', 'المظهر والخلفيات'],
    ['help', 'i-help', 'المساعدة والدعم'],
    ['share', 'i-share', 'مشاركة زاد'],
    ['about', 'i-info', 'حول التطبيق'],
    ['logout', 'i-exit', 'تسجيل الخروج']
  ];
  $('#drawerNav').innerHTML = DRAWER.map(function (d) {
    return '<button data-drawer="' + d[0] + '"><svg class="icon" aria-hidden="true"><use href="#' + d[1] + '"/></svg><span>' + d[2] + '</span></button>';
  }).join('');

  function openDrawer() {
    $('#drawer').classList.remove('hidden');
    $('#scrim').classList.remove('hidden');
    $('#menuBtn').setAttribute('aria-expanded', 'true');
    renderProfile();
  }
  function closeDrawer() {
    $('#drawer').classList.add('hidden');
    $('#scrim').classList.add('hidden');
    $('#menuBtn').setAttribute('aria-expanded', 'false');
  }
  $('#menuBtn').onclick = openDrawer;
  $('#drawerClose').onclick = closeDrawer;
  $('#scrim').onclick = closeDrawer;
  $('#drawerNav').onclick = function (e) {
    var b = e.target.closest('[data-drawer]');
    if (!b) return;
    var id = b.getAttribute('data-drawer');
    if (id === 'share') { shareApp(); return; }
    go(id);
  };
  function shareApp() {
    var url = location.href;
    if (navigator.share) {
      navigator.share({ title: 'زاد — رفيقك في طريق الخير', url: url }).catch(function () {});
    } else {
      navigator.clipboard && navigator.clipboard.writeText(url).then(function () { toast('نُسخ الرابط'); }, function () { toast(url); });
    }
  }

  /* ---------- pager ---------- */
  var pager = $('#pager');
  function setDot(i) {
    $$('#dots .dot').forEach(function (d, j) { d.classList.toggle('active', i === j); });
  }
  pager.addEventListener('scroll', function () {
    var i = Math.round(Math.abs(pager.scrollLeft) / pager.clientWidth);
    setDot(i);
  }, { passive: true });
  $('#dots').onclick = function (e) {
    var b = e.target.closest('[data-panel-go]');
    if (!b) return;
    var dir = getComputedStyle(pager).direction === 'rtl' ? -1 : 1;
    pager.scrollTo({ left: dir * pager.clientWidth * (+b.getAttribute('data-panel-go')), behavior: 'smooth' });
  };

  /* ---------- cities + prayer ---------- */
  var CITIES = [
    ['مكناس', 33.8935, -5.5473], ['مراكش', 31.6295, -7.9811], ['الدار البيضاء', 33.5731, -7.5898],
    ['الرباط', 34.0209, -6.8416], ['فاس', 34.0331, -5.0003], ['طنجة', 35.7595, -5.834],
    ['أكادير', 30.4278, -9.5981], ['وجدة', 34.6814, -1.9086], ['تطوان', 35.5785, -5.3684], ['آسفي', 32.2994, -9.2372]
  ];
  var city = store.get('city', { name: CITIES[0][0], lat: CITIES[0][1], lon: CITIES[0][2], temp: true });
  var prayerData = null;

  $('#citySel').innerHTML = CITIES.map(function (c) {
    return '<option value="' + c[0] + '">' + c[0] + '</option>';
  }).join('');
  $('#citySel').value = city.name;
  $('#citySel').onchange = function (e) {
    var c = CITIES.filter(function (x) { return x[0] === e.target.value; })[0];
    if (!c) return;
    city = { name: c[0], lat: c[1], lon: c[2], temp: false };
    store.set('city', city);
    loadPrayer();
  };
  $('#gpsBtn').onclick = function () {
    if (!navigator.geolocation) { toast('الموقع غير متاح على هذا الجهاز'); return; }
    toast('جارٍ تحديد موقعك…');
    navigator.geolocation.getCurrentPosition(function (pos) {
      city = { name: 'موقعي', lat: pos.coords.latitude, lon: pos.coords.longitude, temp: false };
      store.set('city', city);
      loadPrayer();
    }, function () { toast('لم يُسمح بالموقع؛ بقيت مدينتك المحفوظة'); }, { enableHighAccuracy: true, timeout: 12000 });
  };

  var PRAYERS = [['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']];

  function loadPrayer() {
    var url = 'https://api.aladhan.com/v1/timings?latitude=' + city.lat + '&longitude=' + city.lon + '&method=21';
    $('#heroNext').textContent = 'جارٍ جلب المواقيت…';
    fetch(url).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (j) {
        prayerData = { timings: j.data.timings, date: j.data.date.gregorian.date, hijri: j.data.date.hijri.day + ' ' + j.data.date.hijri.month.ar + ' ' + j.data.date.hijri.year };
        store.set('prayerCache', prayerData);
        renderPrayer();
      })
      .catch(function () {
        var cached = store.get('prayerCache', null);
        prayerData = cached;
        renderPrayer(true);
      });
  }
  function nextPrayer() {
    if (!prayerData) return null;
    var now = new Date();
    for (var i = 0; i < PRAYERS.length; i++) {
      var k = PRAYERS[i][0];
      if (k === 'Sunrise') continue;
      var hm = prayerData.timings[k].slice(0, 5).split(':');
      var t = new Date(now); t.setHours(+hm[0], +hm[1], 0, 0);
      if (t > now) return { name: PRAYERS[i][1], time: t, raw: prayerData.timings[k].slice(0, 5) };
    }
    var f = prayerData.timings.Fajr.slice(0, 5).split(':');
    var t2 = new Date(now); t2.setDate(t2.getDate() + 1); t2.setHours(+f[0], +f[1], 0, 0);
    return { name: 'الفجر', time: t2, raw: prayerData.timings.Fajr.slice(0, 5) };
  }
  function renderPrayer(failed) {
    var n = nextPrayer();
    $('#heroCity').textContent = 'أوقات الصلاة في ' + city.name + (city.temp ? ' (افتراضية حتى تختار مدينتك)' : '');
    $('#heroNext').textContent = n ? 'الصلاة القادمة: ' + n.name + ' ' + n.raw : (failed ? 'تعذر جلب المواقيت' : 'جارٍ جلب المواقيت…');
    $('#heroNote').textContent = prayerData ? ('المصدر: Aladhan بطريقة «المغرب» — ' + prayerData.date) : (failed ? 'تحقق من الاتصال ثم أعد المحاولة' : '');

    $('#prayerCity').textContent = city.name;
    if (!prayerData) {
      $('#prayerTimes').innerHTML = '<p class="muted">' + (failed ? 'تعذر جلب المواقيت الآن؛ تحقق من الاتصال.' : 'جارٍ التحميل…') + '</p>';
      $('#prayerSource').textContent = '';
      return;
    }
    $('#prayerTimes').innerHTML = PRAYERS.map(function (p) {
      var on = n && n.name === p[1];
      return '<div class="time' + (on ? ' next' : '') + '"><span>' + p[1] + '</span><b dir="ltr">' + prayerData.timings[p[0]].slice(0, 5) + '</b></div>';
    }).join('');
    $('#prayerSource').textContent = 'المصدر: Aladhan، طريقة حساب «المغرب»، بتاريخ ' + prayerData.date + '. تحقق منها مع مسجد مدينتك عند الاختلاف.';
    renderQibla();
  }
  function qiblaBearing(lat, lon) {
    var ka = 21.4225 * Math.PI / 180, ko = 39.8262 * Math.PI / 180, la = lat * Math.PI / 180, d = ko - lon * Math.PI / 180;
    return (Math.atan2(Math.sin(d), Math.cos(la) * Math.tan(ka) - Math.sin(la) * Math.cos(d)) * 180 / Math.PI + 360) % 360;
  }
  function renderQibla() {
    var el = $('#qiblaText');
    if (!el) return;
    el.textContent = 'اتجاه القبلة من ' + city.name + ': ' + Math.round(qiblaBearing(city.lat, city.lon)) + '° من الشمال الحقيقي (حسابًا، لا بوصلة).';
  }

  /* ---------- quran ---------- */
  var QURAN = window.QURAN_DATA || [];
  function renderSurahs(filter) {
    var f = (filter || '').trim();
    var list = QURAN.filter(function (s) { return !f || s.name.indexOf(f) > -1 || String(s.n) === f; });
    $('#surahList').innerHTML = list.map(function (s) {
      return '<button class="list-item" data-surah="' + s.n + '"><span>' + s.n + '. ' + s.name + '</span><small class="muted">' + s.ayahs.length + ' آية</small></button>';
    }).join('') || '<p class="muted">لا توجد سورة بهذا الاسم.</p>';
  }
  $('#quranSearch').oninput = function (e) { renderSurahs(e.target.value); };
  $('#surahList').onclick = function (e) {
    var b = e.target.closest('[data-surah]');
    if (!b) return;
    openSurah(+b.getAttribute('data-surah'));
  };
  function openSurah(n) {
    var s = QURAN.filter(function (x) { return x.n === n; })[0];
    if (!s) return;
    $('#readerTitle').textContent = s.name + ' — ' + s.ayahs.length + ' آية';
    $('#ayahs').innerHTML = s.ayahs.map(function (a, i) {
      return '<p class="ayah">' + a + '<span class="ayah-num">﴿' + (i + 1) + '﴾</span></p>';
    }).join('');
    $('#reader').classList.remove('hidden');
    $('#reader').scrollIntoView({ behavior: 'smooth' });
    xpAdd(5);
  }
  $('#readerBack').onclick = function () { $('#reader').classList.add('hidden'); };

  /* ---------- adhkar ---------- */
  var ADHKAR = window.ZAD_ADHKAR || {};
  var adhkarSet = 'الصباح', adhkarIndex = 0, adhkarCount = 0;
  function progressKey() { return 'adhkar_' + today() + '_' + adhkarSet; }
  function saveAdhkar() { store.set(progressKey(), { i: adhkarIndex, c: adhkarCount }); }
  function loadAdhkar() {
    var p = store.get(progressKey(), null);
    adhkarIndex = p ? p.i : 0; adhkarCount = p ? p.c : 0;
  }
  function renderAdhkar() {
    if (!$('#adhkarChips').childElementCount) {
      $('#adhkarChips').innerHTML = Object.keys(ADHKAR).map(function (k) {
        return '<button data-set="' + k + '">' + k + '</button>';
      }).join('');
    }
    $$('#adhkarChips button').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-set') === adhkarSet); });
    var set = ADHKAR[adhkarSet] || [];
    var box = $('#adhkarCard');
    if (!set.length) { box.innerHTML = '<p class="muted">لا أذكار في هذه المجموعة.</p>'; return; }
    if (adhkarIndex >= set.length) {
      box.innerHTML = '<h2>أتممت أذكار ' + adhkarSet + '</h2><p class="muted">تعود في وقتها التالي. لا إعادة في نفس الوقت.</p>';
      return;
    }
    var item = set[adhkarIndex];
    box.innerHTML = '<p class="muted">' + (adhkarIndex + 1) + ' من ' + set.length + '</p>' +
      '<p class="dhikr">' + item[0] + '</p>' +
      '<span class="source">' + item[2] + '</span>' +
      '<p class="count-progress">' + adhkarCount + ' / ' + item[1] + '</p>' +
      '<button class="count-circle" id="adhkarCount">اضغط<br>للعد</button>';
    $('#adhkarCount').onclick = function () {
      adhkarCount++;
      if (navigator.vibrate) navigator.vibrate(15);
      if (adhkarCount >= item[1]) {
        adhkarCount = 0; adhkarIndex++;
        saveAdhkar();
        xpAdd(10);
        renderAdhkar();
        toast(adhkarIndex >= set.length ? 'أتممت أذكار ' + adhkarSet : 'أحسنت، انتقلت إلى الذكر التالي');
        return;
      }
      saveAdhkar(); renderAdhkar();
    };
  }
  $('#adhkarChips').onclick = function (e) {
    var b = e.target.closest('[data-set]');
    if (!b) return;
    adhkarSet = b.getAttribute('data-set');
    loadAdhkar(); renderAdhkar();
  };

  /* ---------- istighfar ---------- */
  function renderIstighfar() {
    $('#istTotal').textContent = store.get('istTotal', 0);
    $('#istToday').textContent = store.get('istToday_' + today(), 0);
  }
  $('#istBtn').onclick = function () {
    var total = store.get('istTotal', 0) + 1;
    var day = store.get('istToday_' + today(), 0) + 1;
    store.set('istTotal', total);
    store.set('istToday_' + today(), day);
    if (navigator.vibrate) navigator.vibrate(15);
    if (total % 1000 === 0) {
      $('#istMsg').textContent = 'بلغت ' + total + ' استغفارًا. قال النبي ﷺ: «طوبى لمن وجد في صحيفته استغفارًا كثيرًا» — ابن ماجه 3818، صحيح.';
    }
    renderIstighfar();
    xpAdd(1);
  };

  /* ---------- reciters ---------- */
  var RECITERS = window.ZAD_RECITERS || [];
  var audio = new Audio();
  audio.preload = 'none';
  function renderReciters() {
    if ($('#reciterList').childElementCount) return;
    $('#reciterList').innerHTML = RECITERS.map(function (r, i) {
      return '<div class="list-item"><span>' + r[1] + '</span><button data-reciter="' + i + '" aria-label="تشغيل ' + r[1] + '"><svg class="icon"><use href="#i-play"/></svg></button></div>';
    }).join('');
  }
  $('#reciterList').onclick = function (e) {
    var b = e.target.closest('[data-reciter]');
    if (!b) return;
    var r = RECITERS[+b.getAttribute('data-reciter')];
    if (!r) return;
    var url = 'https://cdn.mp3quran.net/audio/' + r[2] + '/001.mp3';
    audio.src = url;
    audio.play().then(function () {
      $('#miniTitle').textContent = r[1] + ' — الفاتحة';
      $('#mini').classList.remove('hidden');
    }).catch(function () { toast('تعذر تشغيل الصوت الآن'); });
  };
  $('#miniStop').onclick = function () { audio.pause(); $('#mini').classList.add('hidden'); };
  audio.onended = function () { $('#mini').classList.add('hidden'); };

  /* ---------- profile ---------- */
  function renderProfile() {
    var name = store.get('name', '');
    var kind = store.get('avatar', 'letter');
    var xp = store.get('xpTotal', 0);
    var lvl = levelOf(xp);
    var inLevel = xp % 100;
    var av = kind === 'man' ? '♂' : kind === 'woman' ? '♀' : (name.trim() ? name.trim()[0] : 'ز');
    ['#avatarView', '#drawerAvatar'].forEach(function (s) { var el = $(s); if (el) el.textContent = av; });
    $('#drawerName').textContent = name.trim() || 'زائر';
    $('#drawerLevel').textContent = 'المستوى ' + lvl;
    $('#levelBadge').textContent = 'المستوى ' + lvl;
    $('#xpTotal').innerHTML = '<span class="num" dir="ltr">' + xp + ' XP</span>';
    var t = xpToday(), w = xpWeek();
    $('#xpTodayBar').style.width = Math.min(100, t / 50 * 100) + '%';
    $('#xpWeekBar').style.width = Math.min(100, w / 300 * 100) + '%';
    $('#xpTodayText').innerHTML = 'اليوم: <span class="num" dir="ltr">' + t + ' XP</span> من هدف 50';
    $('#xpWeekText').innerHTML = 'آخر سبعة أيام: <span class="num" dir="ltr">' + w + ' XP</span> من هدف 300';
    if ($('#displayName').value !== name) $('#displayName').value = name;
    $('#avatarKind').value = kind;
  }
  $('#displayName').oninput = function (e) {
    store.set('name', e.target.value);
    renderProfile();
  };
  $('#avatarKind').onchange = function (e) { store.set('avatar', e.target.value); renderProfile(); };

  /* ---------- settings + appearance ---------- */
  $('#fontRange').value = store.get('font', 17);
  document.body.style.fontSize = store.get('font', 17) + 'px';
  $('#fontRange').oninput = function (e) {
    document.body.style.fontSize = e.target.value + 'px';
    store.set('font', +e.target.value);
  };
  $('#notifyToggle').checked = store.get('notify', true);
  $('#notifyToggle').onchange = function (e) { store.set('notify', e.target.checked); };
  var dark = store.get('dark', false);
  document.body.classList.toggle('dark', dark);
  $('#darkToggle').checked = dark;
  $('#darkToggle').onchange = function (e) {
    store.set('dark', e.target.checked);
    document.body.classList.toggle('dark', e.target.checked);
  };

  /* ---------- global click routing ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go]');
    if (t) { go(t.getAttribute('data-go')); }
  });

  /* ---------- boot ---------- */
  renderProfile();
  loadPrayer();
  go('home');
  window.ZAD = { go: go, version: '0.1' };
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
})();
