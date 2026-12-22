# Labo Ghosty

Labo Ghosty is a deliberately vulnerable training site for the 10-day OWASP Top 10:2025 course by Ghosty. The UI is in Haitian Creole (Kreyòl Ayisyen). Code, identifiers and comments are in English.

> **Labo edikatif. Sit sa a vilnerab dapre konsepsyon. Pa antre vrè done pèsonèl.**
> All data is fake and every vulnerability is simulated and harmless. Never enter real personal data.

## What is simulated

| Area | How it is simulated |
| --- | --- |
| SQL injection (A05) | A tiny hand-written evaluator (`functions/_lib/minisql.js`). No database, no SQL engine, no `eval`, no `new Function`. |
| XSS (A05-c3) | Runs only inside an `<iframe sandbox="allow-scripts allow-modals">` (never `allow-same-origin`). Comments live in the visitor's own `localStorage`. |
| Supply chain (A03) | Fake `package.json`, fake advisories, a fake `<head>`. Nothing is loaded from the network. |
| SSRF | Explained in text only. Not implemented. |
| Updates (A08-c2) | A JSON manifest is accepted; its `url` is never fetched. |
| Payments (A10-c2) | A fake verification function that throws for card numbers ending in `0000`. |
| State | Functions are stateless. Progress (`ghosty_progress`) and logs (`ghosty_logs`) live in the visitor's browser. The only server-side "state" is an HMAC-signed cookie (`ghosty_attempts`). |
| Network | Functions make **no** outbound requests. |

## Project layout

```
public/            static site (Cloudflare Pages output directory)
functions/         Pages Functions (at the REPOSITORY ROOT, outside public/)
instructor/        INSTRUCTOR.md (never deployed)
wrangler.toml
```

`functions/` must stay at the repository root. File-based routing: `functions/api/a01/profile.js` becomes `/api/a01/profile`. Helper modules in `functions/_lib/` export no `onRequest*` handler, so they do not become routes.

The `src/`, `index.html` (root copy of `public/index.html`), `package.json` and Vite files are only the project scaffold used by the preview tool. Cloudflare Pages does not need them. The real site is `public/` plus `functions/`.

## Run locally

```bash
npx wrangler pages dev public
```

Then open the URL printed by Wrangler (usually http://localhost:8788). Wrangler picks up the `functions/` folder automatically.

Opening the HTML files without Wrangler only shows the static pages. The API routes need Pages Functions.

## Deploy to Cloudflare Pages

### Option 1: Git integration

1. Push this repository to GitHub or GitLab.
2. In the Cloudflare dashboard go to **Workers & Pages → Create → Pages → Connect to Git** and pick the repository.
3. Build settings: framework preset **None**, build command **empty**, build output directory **`public`**. The production site is already in `public/`; `npm run build` builds the preview scaffold, not this Pages site.
4. Do not set a custom deploy command. Save and deploy; the Pages Git integration publishes the output directory and detects the `functions/` folder at the repository root.

If the log says `Executing user deploy command: npx wrangler deploy`, remove that custom command. `wrangler deploy` targets Workers and fails for this Pages project. For a manual CLI deployment, use the `wrangler pages deploy` command below instead.

### Option 2: Wrangler (direct upload)

```bash
npx wrangler login
npx wrangler pages deploy public --project-name labo-ghosty
```

Run this command from the repository root. Wrangler finds `functions/` next to `public/`. It is not inside `public/`.

## Set `LAB_SECRET` (optional)

`LAB_SECRET` is only used to HMAC-sign the `ghosty_attempts` cookie in A07-c2. If it is missing, a hard-coded fake fallback is used, so the lab works with no configuration.

- Dashboard: **Pages project → Settings → Variables and Secrets → Add** `LAB_SECRET`.
- Wrangler: `npx wrangler pages secret put LAB_SECRET --project-name labo-ghosty`
- Local: create a `.dev.vars` file at the repository root containing `LAB_SECRET=some-fake-value`.

## Sharing progress (client-only, no backend change)

`public/progres.html` includes a **"Pataje pwogrè ou"** panel powered by `public/assets/js/share.js` and a locally vendored QR encoder (`public/assets/js/qrcode.min.js`, qrcode-generator 1.4.4, MIT, loaded with SRI). No Pages Function, API route, database or outbound request is involved, so `functions/` can stay untouched in production.

- The 31 challenge results are encoded as a 31-bit hex mask in the URL **fragment** (`/progres.html#g1=...`). Browsers never send fragments to the server, so no progress data reaches the backend.
- Clicking **"Fè badj pou pataje"** draws a 1200×630 PNG card with the module breakdown and a QR code pointing to a read-only badge URL; the user can download the PNG, copy the image, or copy the link.
- The badge view only shows counts; it never writes to `localStorage`, and no flag (`GHOSTY{...}`), log or cookie value is ever included in the image or the QR.

## Assets

Put your logo at `public/assets/logo.png`. A placeholder reproducing the Ghosty mark is included. Replace it with the official file.

## Decisions made where the specification was ambiguous

- **OWASP links** use the format given in the brief: `https://top10.owasp.org/2025/<slug>/`.
- **A03-c2**: the brief says only one script has an `integrity` attribute, so two lines lack it. The learner selects **all** the lines that lack SRI (multi-select).
- **A04-c2** has no server trigger. The flag is inside a Base64 token on purpose. The text answer (20+ characters) is checked on the client, as in the brief.
- **A05-c3** detects the XSS on the client (`postMessage`). Anyone can call `/api/a05/xss-complete` directly. This is documented as acceptable.
- **A06 and A08**: besides the normal controls there is an editable "request JSON" box or "advanced tools" panel. It simulates request tampering for learners on phones who have no DevTools.
- **A07-c2**: the failed-attempt counter increments only when the request carries `challenge: "c2"`. Otherwise the enumeration exercise (c1) would solve c2 by accident.
- **A07-c3**: the session cookie deliberately has no `HttpOnly`, no `SameSite` and a one-year `Max-Age`. It also has no `Secure` flag, so it works on `http://localhost`. `Secure` is not part of the checklist but appears in the fix.
- **A09 logs**: the viewer shows sample lines when the visitor has no logs yet, clearly labelled as examples.
- **Verification** compares the submitted flag with the server-side table in `functions/_lib/common.js`.

## Instructor guide

The instructor guide lists challenge solutions and flags. It is intentionally kept out of this public repository; maintain it in a private copy.
