# Mextension

40 free website effects to play with, copy and download. Plain HTML, CSS and JavaScript, no build step.

- `public/` is the website: `index.html` (the page), `pics.js` (demo pictures) and `fx/` (the effects).
- `worker/index.js` is the server part. It answers `/api/email` (saves an email before a download) and `/admin` (the private list).
- `worker/summary.js` sends the owner one email a day about new people, only when there are any. The time is in `wrangler.toml`.
- `worker/schema.sql` describes the private database. Emails are never stored in this repository.
- `brand/` holds logo files.

If you add an effect, also add its name to `EFFECTS` at the top of `worker/index.js`.

## Try it on your computer

```bash
npx wrangler d1 execute mextension-emails --local --file worker/schema.sql
```

```bash
npx wrangler dev
```

## Hosting

Live: the Cloudflare Worker `mextension-effects` at https://mextension.shop. Test copy: the Pages project `mextension-test`.
After updating the live site, tell Bing and other IndexNow search engines what changed:

```bash
node indexnow.mjs
```
