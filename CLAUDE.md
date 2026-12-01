# CLAUDE.md – Roshan's Game Library

A free, browser-based **game library for Roshan Ali (age 8) and his cousin/friend Aykiz Fatima (age 8)**,
made by their family. It runs on a tablet as an installable offline **PWA**. Roshan's and Aykiz's faces
(photos if present, cartoon otherwise) appear inside the games.

- **Live site:** https://sahilrms.github.io/roshan-game-library/  (GitHub Pages, branch `main`, folder `/`)
- **Repo:** https://github.com/sahilrms/roshan-game-library  (public)
- **No build step.** Plain HTML + JavaScript + canvas. No frameworks, no npm packages, no network calls.
- **Audience is a child:** keep everything friendly, no ads, no tracking, no accounts, no violence against people.

## Project layout

```
index.html            Home page: GAMES array of cards, tabs, stars/level badge, install button
sw.js                 Service worker (offline). Lists every game in GAMES; bump CACHE on every release
manifest.json         PWA manifest (name, icons, display)
HOSTING.md            How to host + install; mentions the cache version to bump
icons/                192/512 px icons + apple-touch-icon
photos/               roshan.jpg / aykiz.jpg go here. IGNORED BY GIT on purpose (child photos)
shared/lib.js         The `RL` helper object used by almost every game (see below)
shared/style.css      Look used by the non-canvas (DOM) games
games/<id>/index.html One self-contained file per game (inline <script>)
games/adventure/      The original platformer: index.html + game.js (does NOT use lib.js)
tools/check_games.py  Syntax + consistency checker  ->  python tools/check_games.py
```

## The shared helper (`shared/lib.js` → global `RL`)

| Helper | What it does |
|---|---|
| `RL.canvas(W,H,{landscape})` | Creates a letter-boxed canvas, returns `{ctx,W,H,pos,cv}`; `pos(e)` maps pointer → canvas coords |
| `RL.loop(update, draw)` | Fixed 60 Hz loop. Applies the global **speed** setting, adds the Home / Mute / Speed buttons |
| `RL.pick(cb,title)` | "Who is playing?" Roshan/Aykiz chooser. `RL.menu(title, items, cb, sub)` = generic big-button menu |
| `RL.over({id,title,sub,score,thr,retry})` | Game-over card: records best score, awards 0–3 ⭐ using `thr=[a,b,c]`, Play again / Library |
| `RL.finish(id,score,thr)` | Same scoring without the overlay. Best scores + stars live in `localStorage` key `rl_v1` |
| `RL.face(ctx,key,x,y,r)` | Draws a face (photo or cartoon) – `key` is `'roshan'` or `'aykiz'`. `RL.faceImg/faceURL` for DOM |
| `RL.beep`, `RL.sfx.*` | Synthesised sounds (no audio files). `RL.muted` is persisted |
| `RL.speed` / `RL.SPEEDS` | 0.7 / 1 / 1.3 / 1.6 game speed, saved in `localStorage` `rl_speed` |
| `RL.ready` | Promise: photos finished loading (or failed) – wait for it before using faces |
| `RL.shuffle/rand/clamp` | Small utilities |
| `RL._step(n)` | **Test hook:** runs `update()` n times so headless tests can fast-forward a game |

Canvas games call `RL.canvas` + `RL.loop` + `RL.pick/menu`. DOM games link `shared/style.css` and build their UI with
`innerHTML`; they call `RL.over` at the end. Every game should end with `RL.over(...)` so stars/best scores work.

## How to add a new game (checklist)

1. Create `games/<id>/index.html` (copy a similar game; script src is `../../shared/lib.js`).
2. Pick `thr:[one,two,three]` score thresholds so a normal good play earns 2 stars.
3. Add a card to the `GAMES` array in `index.html` (`id, name, emoji, tag, cat:'action'|'brain'|'fun', c:[color1,color2]`).
4. Add `'<id>'` to the `GAMES` list in `sw.js` **and bump `CACHE`** (e.g. `roshan-library-v13` → `v14`);
   update the version mentioned in `HOSTING.md`.
5. `python tools/check_games.py` must print `0 problem(s)`.
6. Test in a browser (see below). Commit with the attribution line from the session, then `git push origin main`
   – Pages rebuilds in about a minute.

## Gotchas learned the hard way

- **Initialise arrays before `RL.loop` starts** (`parts=[]`, `objs=[]`…). `update()` runs on the menu screen before the game starts.
- **Colour emoji inherit `fillStyle` alpha** in canvas – set `ctx.fillStyle='#000'` before `fillText(emoji)` or they look faded.
- Wrap `setPointerCapture` in `try/catch` (synthetic/test pointers throw).
- Flag emoji don't render on Windows, so Flag Quiz draws flags as SVG.
- Keyboard handlers added per round must be removed first (`window.__k… = handler`) or they stack on replay.
- Don't leave debug hooks (`window.__x`) in committed games.
- Speed setting scales the whole loop, so frame-based timers (Bubble Pop, Pet Catcher) also speed up/slow down.
- Child photos stay out of git (`.gitignore`). Hosted copies therefore show cartoon faces.
- Git on Windows prints harmless "LF will be replaced by CRLF" warnings.

## Testing approach (no test framework)

- Static: `python tools/check_games.py` (syntax of every inline script + home/cache/folder consistency).
- Browser: serve the folder (`python -m http.server 8123`, or the `roshan-game` entry in `.claude/launch.json`),
  open `http://localhost:8123/games/<id>/`, choose the pick/menu option, then use `RL._step(n)` plus synthetic
  `PointerEvent`/`KeyboardEvent` to drive the game and read `window.onerror` output. The preview pane is throttled
  when hidden, so fast-forward with `RL._step` instead of waiting.
- Real-device testing on the tablet has **not** been done yet (see Future tasks).

## What has been done (46 games + library features)

**Library features**
- Home page with category tabs (All / Action / Brain / Fun), game cards, best scores, NEW ribbon, ⭐ total and level badge.
- Installable offline PWA (manifest, service worker, icons, install button) hosted on GitHub Pages.
- Shared scoring: best scores + stars + levels; mute button; **game speed** button (🐢🚶🐇🚀) in all real-time games.
- Mobile/tablet support: pointer/touch controls, on-screen buttons where needed, landscape prompt, fullscreen on first tap.
- Faces of Roshan & Aykiz used as characters/pieces; cartoon fallback when photos are missing.
- Visual polish in Adventure (parallax, 3D-style shading, squash & stretch, shadows).

**Games**
- *Action / arcade:* Roshan's Adventure (platformer, 3 levels, 2-player), Jungle Commando (Contra-style), Metro Runner
  (Subway-Surfers-style 3-lane runner), Jungle Run, Space Defender, Fruit Slicer, Bubble Pop, Car Race, Snake,
  Block Stack (Tetris), Maze Chase (Pac-Man-style, random mazes), Flappy Flyer, Brick Breaker, Dino Dash, Pong & Air Hockey.
- *Sports:* Sports Stars (penalties + cricket), Hoops, Mini Golf, Archery, Slingshot Smash.
- *Brain / puzzle / learning:* Math Monsters, Memory Match, Word Hunt (5×5–12×12 word search), Word Builder (Boggle-style),
  Photo Puzzle, Quiz Time, Tic Tac Toe (3/4/5), Candy Match, 2048 (3/4/5), Connect Four, Minesweeper Jr., Simon Says,
  Word Balloons (hangman + spelling bee with speech), Sudoku Jr. (4/6/9), Checkers, Typing Race, Clock Master,
  Flag Quiz, Times Tables.
- *Fun / board / creative:* Ludo, Snakes & Ladders, Carrom, Pet Catcher, Fishing Frenzy, Music Studio (piano, sound pads,
  beats, songs with Learn mode), Drawing Pad.

## Future tasks (backlog – tick when done)

Priority order. Ask the user before starting big items.

- [ ] **Test on Roshan's real tablet** and collect "what felt wrong" (touch size, choppiness, sound level, browser-bar overlap).
- [ ] **Separate profiles** for Roshan and Aykiz (own stars, best scores, favourites, level); "Who's playing?" at app start.
- [ ] **Home page upgrades:** search box, ⭐ favourites, "Recently played" row, random "Play something new", more categories
      (Two-player, Learning, Sports).
- [ ] **Pause button + "leave game?" confirmation** in every real-time game; short **tutorial** screen for each game.
- [ ] **Rewards:** badges/achievements, daily challenge, unlockable stickers/avatars, per-game local high-score table.
- [ ] **Parent controls:** screen-time timer with warnings, hide games, simple PIN.
- [ ] Save progress where it matters (Adventure level reached, Slingshot level, Mini Golf hole).
- [ ] Recorded music/sound effects instead of only synthesised beeps (keep offline + small).
- [ ] Better physics for Carrom, Slingshot Smash and Mini Golf (currently simplified).
- [ ] Add **Chess** (Checkers exists), a harder Boggle mode with a larger dictionary, more levels for short games.
- [ ] Optional online two-player (would need a server – discuss privacy first).
- [ ] Add Aykiz's photo to the hosted copy *only if the family agrees* the photos can be public.
- [ ] Engineering: extract a shared game kit to cut copy-pasted code; add automated browser tests that smoke-play every game;
      consider a "lite" mode (no shadows/particles) for slow tablets; make Slow speed smoother.
- [ ] Portrait-friendly layouts for the canvas games (currently they ask for landscape).

## Working agreements with the user

- Reply in plain, friendly language (the owner is a parent, not a developer). Explain what changed and what was *not* tested.
- Don't push, delete, or make the repo private/public without being asked; the repo is public, so never commit photos or
  personal data. The git user email comes from the user's own git config – never put it into files.
- Commit messages end with the attribution line provided by the session. After each release, confirm the Pages build
  (`gh api repos/sahilrms/roshan-game-library/pages --jq .status` → `built`) and spot-check a couple of live URLs.
- When asked "add game X": follow the checklist above, test it, update this file's "done" list, then push.
