// 한국어/영어 전환: ?lang=en 또는 ?lang=ko > 저장된 선택 > 브라우저 언어 순
(function () {
  var root = document.documentElement;
  var q = new URLSearchParams(location.search).get('lang');
  var saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  var browser = (navigator.language || '').toLowerCase().indexOf('ko') === 0 ? 'ko' : 'en';
  var lang = q || saved || browser;

  function set(l) {
    l = l === 'en' ? 'en' : 'ko';
    root.className = 'lang-' + l;
    root.lang = l;
    var t = root.getAttribute('data-title-' + l);
    if (t) document.title = t;
  }

  set(lang);
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.lang-btn')) {
      var next = root.lang === 'ko' ? 'en' : 'ko';
      try { localStorage.setItem('lang', next); } catch (err) {}
      set(next);
    }
  });
})();
