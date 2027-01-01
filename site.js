// 한국어/영어 전환: ?lang=en 또는 ?lang=ko > 저장된 선택 > 브라우저 언어 순
(function () {
  var root = document.documentElement;
  try { if (localStorage.getItem('signed')) root.classList.add('signed'); } catch (e) {} // 로그인 상태를 확인할 때까지 로그인 버튼을 감춘다
  var q = new URLSearchParams(location.search).get('lang');
  var saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  var browser = (navigator.language || '').toLowerCase().indexOf('ko') === 0 ? 'ko' : 'en';
  var lang = q || saved || browser;

  function set(l) {
    l = l === 'en' ? 'en' : 'ko';
    root.classList.remove('lang-ko', 'lang-en');
    root.classList.add('lang-' + l);
    root.lang = l;
    var t = root.getAttribute('data-title-' + l);
    if (t) document.title = t;
    document.querySelectorAll('[data-ph-' + l + ']').forEach(function (el) { el.placeholder = el.getAttribute('data-ph-' + l); });
  }
  set(lang);
  document.addEventListener('DOMContentLoaded', function () { set(root.lang); });

  document.addEventListener('click', function (e) { // 언어 버튼
    if (!e.target.closest || !e.target.closest('.lang-btn')) return;
    var next = root.lang === 'ko' ? 'en' : 'ko';
    try { localStorage.setItem('lang', next); } catch (err) {}
    set(next);
  });
})();
