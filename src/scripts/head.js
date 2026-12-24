// Inlined in <head>, runs before first paint. Plain ES5 so it can never fail to parse.
(function () {
  var root = document.documentElement;

  // Registered here because pagereveal fires before first paint: a page reached through a view
  // transition must not replay the entrance animation of the morph targets.
  addEventListener('pagereveal', function (event) {
    if (event.viewTransition) root.classList.add('from-page');
  });
  var prefixes = { en: '', uk: '/uk', 'uk-Latn': '/uk-latn' };
  var asks = { en: 'en', uk: 'uk', ua: 'uk', ukr: 'uk', 'uk-latn': 'uk-Latn', lat: 'uk-Latn', latn: 'uk-Latn' };

  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }

  var theme = read('theme');
  if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);

  if (!root.hasAttribute('data-localized')) return;
  var here = root.getAttribute('lang');
  var url = new URL(location.href);
  var own = Object.prototype.hasOwnProperty;
  var key = (url.searchParams.get('lang') || '').toLowerCase();
  var asked = own.call(asks, key) ? asks[key] : null;
  var want = asked || (here === 'en' ? read('lang') : here);
  if (!own.call(prefixes, want)) want = 'en';
  save('lang', want);
  var given = url.searchParams.has('lang');
  url.searchParams.delete('lang');
  var rest = url.search + url.hash;
  // A path starting with // would be read as another host, so both writes below start with one slash.
  if (want !== here) location.replace(prefixes[want] + '/' + url.pathname.replace(/^\/+(uk(-latn)?(?=\/))?\/*/, '') + rest);
  else if (given) history.replaceState(history.state, '', url.pathname.replace(/^\/+/, '/') + rest);
})();
