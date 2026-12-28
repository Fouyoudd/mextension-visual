# Mextension

40 free website effects to play with and copy. Plain HTML, CSS and JavaScript, no libraries.

- `public/` is the finished website. Upload this folder to go live.
- `src/effects.js` holds every effect. Add an entry to `EFFECTS` to add one.
- `build.mjs` makes `public/` from `src/`.
- `brand/` holds the logo files. `brand/make.py` draws them.
- `shots.mjs` takes the preview pictures (needs Playwright).

After a change:

```bash
node build.mjs
```

For a new effect, take its picture, then build:

```bash
node shots.mjs effect-id
```

## Hosting

Live at https://mextension.shop: a Cloudflare Worker with static assets named `mextension-effects`, which serves `public/`.
The test copy is the Cloudflare Pages project `mextension-test`. Build it with its own address:

```bash
SITE=https://mextension-test.pages.dev node build.mjs
```

After updating the live site, tell Bing and other IndexNow search engines what changed:

```bash
node indexnow.mjs
```
