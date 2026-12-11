# Putting Roshan's Game Library online (free)

The library is already a PWA: it has a manifest, a service worker (offline play), icons and an
"Install" button. It only needs to be served over **https**, which every host below does for free.
All paths are relative, so it works at the top of a site *or* inside a sub-folder (GitHub Pages).

## Option 1 – Netlify Drop (easiest, no account needed to try)
1. Open https://app.netlify.com/drop
2. Drag the whole `roshangame` folder onto the page.
3. You get a link like `https://something.netlify.app`. Open it on the tablet.
   (Sign up for a free account to keep the link permanently and rename it.)

## Option 2 – Cloudflare Pages / GitHub Pages
- **GitHub Pages:** create a repository, upload the folder contents, then Settings → Pages →
  deploy from the `main` branch. Link: `https://<username>.github.io/<repo>/`
- **Cloudflare Pages:** "Upload assets", drag the folder. Link: `https://<name>.pages.dev`

## Playing on your own computer
Double-click **`play-on-this-computer.bat`** (needs Python). It opens the library at http://localhost:8123/ .
Opening the files inside the Claude app's file preview does **not** work – that preview is a static snapshot that can't
run the games' scripts (you'd see "RL is not defined"). Use the launcher, the live link, or a normal browser instead.

## Install on the tablet
- **Android (Chrome):** open the link → tap **Install** on the home page (or ⋮ → *Install app*).
- **iPad (Safari):** open the link → Share button → **Add to Home Screen**.
After installing, the library opens full screen from its icon and works without Wi-Fi.
(Open the app once while online so every game gets saved for offline use.)

## Photos – please read
Files in the `photos` folder (`roshan.jpg`, `aykiz.jpg`) are uploaded with everything else, so
**anyone with the link can see them**. If you'd rather not share them, delete the `photos` folder
before uploading – the games then show cartoon faces instead.

## Updating later
Upload the changed folder again (same site). The app fetches the newest files whenever the tablet
is online. If a change doesn't show, close and reopen the app once.
In `sw.js`, change `roshan-library-v15` to `v16` (and so on) to force every device to refresh.
