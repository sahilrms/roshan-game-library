/* Service worker: lets Roshan's Game Library work offline once it has been opened.
   Network first (so updates arrive when online), cache as the fallback. */
const CACHE = 'roshan-library-v13';
const GAMES = ['adventure', 'typing', 'clock', 'flags', 'tables', 'hoops', 'golf', 'archery', 'slingshot', 'fishing', 'sudoku', 'checkers', 'carrom', 'match3', 'g2048', 'connect4', 'mines', 'simon', 'hangman', 'blocks', 'maze', 'flappy', 'breakout', 'dino', 'pong', 'snake', 'space', 'runner', 'metro', 'commando', 'fruit', 'bubble', 'race', 'sports', 'math', 'memory',
  'wordsearch', 'wordbuilder', 'puzzle', 'quiz', 'tictactoe', 'ludo', 'snakes', 'pet', 'drawing', 'music'];
const CORE = ['./', 'index.html', 'manifest.json', 'shared/lib.js', 'shared/style.css', 'games/adventure/game.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'photos/roshan.jpg', 'photos/aykiz.jpg', 'photos/roshan.png', 'photos/aykiz.png']
  .concat(GAMES.map(g => 'games/' + g + '/index.html'));

self.addEventListener('install', e => {
  // addAll would fail the whole install if one file is missing, so add each one separately
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));   // also keeps the photos for offline
      }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});
