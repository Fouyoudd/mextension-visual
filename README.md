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

## Going live on Cloudflare Pages

Connect this repository and use build command `node build.mjs` and output folder `public`.
