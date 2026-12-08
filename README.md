# kzshxmportfolio
Kushim Sun Rey's Portfolio

Live at https://kzshxm.vercel.app


A static site (no build step) plus three small Vercel functions:

| Path | What it is |
|---|---|
| `index.html` | The portfolio |
| `work/` | Loadline, Shift Relay and the B3RC Work Record demos |
| `media/`, `gallery/`, `img/` | Films, storyboard frames, images |
| `api/intake.js` | Saves the contact-form request (and emails it, if set up) |
| `api/board.js` | Guestbook: read and post |
| `api/event.js` | Cookie-free funnel counters |
| `resume.html`, `resume/` | Two-page résumé and its PDF |
| `api/admin.js` | Owner-only: read requests, remove posts (needs `ADMIN_TOKEN`) |
| `admin.html` | Your private desk at `/admin` |

The site works without the backend, but until storage is connected the form falls back to “Copy as email” and the board shows as offline.

---

## 1. Put it online

### Option A — keep the address kzshxm.vercel.app (replaces the current site)

1. Install Node.js 18 or newer from nodejs.org.
2. Open a terminal **in this folder** and run:
   ```
   npx vercel login
   npx vercel link
   ```
   When asked, choose your account, answer **Yes** to “Link to existing project?”, and pick the project that serves **kzshxm.vercel.app**.
3. Deploy:
   ```
   npx vercel --prod
   ```
4. If that project is connected to a GitHub repo, the next push to that repo would bring the old site back. In Vercel, open the project → **Settings → Git** and disconnect the repo, or replace the repo’s files with this folder.

### Option B — a fresh project first (keeps the current site untouched)

Run `npx vercel login`, then `npx vercel --prod` in this folder, and answer **No** to “Link to existing project?”. Vercel gives you a new address to review before you switch.

> Size: this folder is about 97 MB. The Vercel Hobby plan caps CLI uploads at 100 MB, so don’t add large files without removing others. Deploying from GitHub (import the repo in Vercel) avoids that cap.

## 2. Turn on the form, the guestbook and the funnel counters (about 5 minutes)

1. In Vercel, open the project → **Storage** → **Create** → choose **Upstash for Redis** (free tier) → connect it to this project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.
2. Project → **Settings → Environment Variables** → add:
   - `ADMIN_TOKEN` — a long random password (24+ characters). This opens `/admin`.
3. Redeploy: `npx vercel --prod` (or **Deployments → Redeploy**).
4. Visit `https://kzshxm.vercel.app/admin`, enter the token: you’ll see the funnel counters, every request (with the case it came from) and every guestbook post, and can remove posts.
5. Project → **Analytics** → **Enable** (Vercel Web Analytics, free on Hobby). The page already loads its script; this adds page views and referrers in the Vercel dashboard.

Until step 1 is done, the guestbook stays hidden and the form offers “Copy as email” instead of sending.

### What gets counted

`/api/event` keeps cookie-free counters in the same Redis store, one count per visitor session: visits, case opens, demo opens, film plays, résumé opens, inquiries started and inquiries sent. Each is split by item (which case, which film) and by traffic source (`utm_source`, `?ref=` or the referring site). Tag the links you share, for example `https://kzshxm.vercel.app/?utm_source=linkedin` or `/resume?utm_source=application`, to see which channel brings people who write.

### Deep links worth sharing

- `/#inquire-loadline` (or any case id: `odwira`, `room-tone`, `one-breath`, `resume`…) opens the form already set to that topic.
- `/work/loadline#autobuild` opens the planner and runs Auto-build on the sample flight (pending 3 → 1).
- `/resume` is the two-page résumé; `/resume/Troy_Bacon_Resume.pdf` is the same as a PDF.

### Optional: get each request by email

1. Create a free account at resend.com **using kzshxm@gmail.com**, then create an API key.
2. Add the environment variable `RESEND_API_KEY` with that key and redeploy.

Requests are then emailed to kzshxm@gmail.com with the sender’s address as reply-to. Without this step they still save, and you read them at `/admin`. To send from your own domain later, verify it in Resend and set `NOTIFY_FROM` (for example `KZSHXM <hello@yourdomain.com>`).

## 3. Using a custom domain later

Add the domain in Vercel → **Settings → Domains**, then replace `https://kzshxm.vercel.app/` in three places: the `<head>` of `index.html` (canonical and share-image tags), `robots.txt` and `sitemap.xml`.

## Built-in protections

- Hidden honeypot field on both forms quietly drops bots.
- Rate limits per visitor: 4 requests an hour on the form, 5 posts per 10 minutes on the guestbook, 200 counter events an hour.
- Board posts: 600 characters max, one link max; everything is shown as plain text.
- `/admin` is hidden from search engines and needs the token for every call.

## Editing content

The glitch overlay is `media/glitch-overlay.mp4` (the VHS and glitch textures blended into one 5-second loop). Its strength is the `--vhs` value in `index.html` (default .36); set `.vhs{display:none}` to switch it off. It never loads for visitors who prefer reduced motion or use data saver.

### Interactive pieces

- **Room Tone X-ray** (`#xray` on the home page): the six seconds from 0:03.5 to 0:09.5, with picture, room tone and the recorder-and-cup layer on separate lanes. The two audio layers in `media/xray/` (MP3) were separated from the finished mix by spectral subtraction against the room's own noise profile; added together they rebuild the mix exactly. If you ever export the real session stems, drop them in with the same names.
- **Loadline X-ray** (`work/loadline.html`): any shipment that isn't loaded gets a "Why is it out?" button showing, position by position, the rule that blocks it and the closest miss. `#autobuild` runs Auto-build and opens it on the shipment that stays out.
- **Hypercoded research page** (`research/hypercoded.html`, also `/research/hypercoded`): the research case study with the tunable signal-detection radar, a six-slider sketch of the High-Resolution Profile Assessment (scored with the assessment's own rules, nothing stored), the three-language switcher and the SIGNAL CHILDREN cast. Images live in `research/img/` as WebP. The radar's curves are in `model()`; they're illustrative, and the page says so.
- **CHOPS Vol. 001** (`chops/the-architecture-of-becoming.html`): the conversation archive with Keon “HD” Kennedy. Quotes, hot takes and chapters live in the `Q`, `P` and `A` arrays; set a quote's `who` to `K`, `HD` or `B` (both, when the speaker isn't confirmed). Any quote can be linked as `#q-<id>`. Video plays from Google Drive (`V` maps chapter titles to Drive file IDs); the clips must be shared as "Anyone with the link: Viewer" in Drive for the player to show them. Future volumes can copy this page.
- **45-second tours**: `/#tour-ops`, `/#tour-campaign`, `/#tour-film`. Shared links open on a Play cover so sound can start. Scenes are listed in `CUTS` in `index.html`: change a clip, its start time (`at`) or length (`d`) there. Plays are counted as `tour_play` in the admin funnel.

Everything lives in `index.html`; the résumé is `resume.html`. If you edit it, regenerate the PDF by printing the page to PDF (Letter, no margins, background graphics on) and replacing `resume/Troy_Bacon_Resume.pdf`. Each list (roles, archive, films, storyboards, case studies) is a plain array in the script at the bottom; edit the text there and redeploy.

## Shisanya Global Solutions (client web build)

Tile and case `sgs` on the home page, linking to https://sgsglobal.vercel.app. Images in img/sgs/ are screenshots of the live site taken December 2026. The SGS site sends X-Frame-Options: DENY and frame-ancestors 'none', so it cannot be embedded; the case links out instead.

## Page structure (December 2026)

Six chapters, labelled on each opening heading with `data-chap`: 01 Start here (#start), 02 Work (#work), 03 Studio (#motion, #xray, #gallery), 04 About (#practice, #origin), 05 Experience (#record, #field, #archive, #toolkit), 06 Work together (#engage, #contact). The work grid is grouped by `data-g` (client, software, creative, research) with a `.wg` header per group; the filter chips show one group at a time. Top nav: Work, Studio, About, Experience, Résumé, Contact.
