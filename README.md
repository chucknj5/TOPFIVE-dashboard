# Lyneer SSG Dashboards — Netlify Deploy (all 6, one site)

One Netlify site hosting all six dashboards, linked from a single landing page,
all sharing one proxy function for SmartSuite API calls.

## What's in here
- `index.html` — landing page linking to all six dashboards
- `eos_performance.html`
- `maersk_staffing.html`
- `sojo_dashboard.html`
- `cainiao_dashboard.html`
- `jd_dashboard.html`
- `lifetime_brands_dashboard.html`
- `netlify.toml` — tells Netlify where the serverless function lives
- `netlify/functions/smartsuite-proxy.mjs` — one shared server-side proxy used by all six dashboards (server-to-server calls aren't subject to browser CORS restrictions)

## Deploy via GitHub + Netlify

1. **Create a GitHub repo** (e.g. `lyneer-dashboards`)

2. **Push everything, preserving the folder structure**
   ```bash
   cd all_dashboards_deploy
   git init
   git add .
   git commit -m "All Lyneer SSG dashboards"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/lyneer-dashboards.git
   git push -u origin main
   ```
   (Command line is strongly recommended over the web uploader here, since it preserves the `netlify/functions/` folder automatically — with 6 dashboards it's not worth doing the manual "type the nested filename" trick more than once.)

3. **Connect Netlify to the repo**
   - app.netlify.com → **Add new site → Import an existing project → GitHub**
   - If the repo doesn't show up in the list: go to github.com/settings/installations → find **Netlify** → **Configure** → make sure the repo is checked under "repository access" → go back and refresh Netlify's import screen
   - Select the repo, leave build settings as default, **Deploy site**

4. **Test it**
   - Open the live URL — you'll land on the dashboard picker page
   - Click into each dashboard, hit **Sync**, confirm data loads

## Notes
- All six dashboards call the *same* `/.netlify/functions/smartsuite-proxy` — one Function serves every page on this site, so there's nothing extra to configure per-dashboard.
- **Setup:** in Netlify > Project configuration > Environment variables, set `SMARTSUITE_TOKEN` (the SmartSuite key) and `SITE_PASSWORD` (the login password), then redeploy. Never put the key in these files.
- The site asks for a password before any page loads (`netlify/edge-functions/site-password.js`). Any username works.
- Only the SmartSuite tables listed in `smartsuite-proxy.mjs` can be read. Add a table ID there if a dashboard needs a new one.
- These six HTML files are the **Netlify versions** (wired to the proxy) — they won't work if you just double-click them locally outside of a real Netlify deployment, since there's no Function to call. Keep your existing local copies (the ones that call `app.smartsuite.com` directly) for offline/local use.
- Updating a dashboard later: edit the relevant `.html` file, `git add . && git commit -m "update" && git push` — Netlify auto-redeploys on every push.
