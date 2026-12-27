# One Last Wish of 2026 💗

A romantic, mobile-friendly surprise website built with a glassmorphism love-letter card, floating hearts, subtle sparkles, persistent backend storage, **instant email notifications**, and a **private password-protected admin inbox**.

## What's Inside

- `index.html` — The main question page (“Your last wish of 2026… does it end with ME or WITHOUT ME?”)
- `admin.html` (`/admin`) — Your private password-protected inbox to read/copy/delete responses
- `css/styles.css` — Romantic pink, blush, white & rose-gold glassmorphism design
- `js/app.js` — Floating hearts, sparkles, heart-burst animation & secure form submission
- `js/admin.js` — Secure admin login and inbox UI
- `netlify/functions/submit-wish.js` — Saves every response persistently and sends you an email
- `netlify/functions/admin-wishes.js` — Password-protected API for reading/deleting responses
- `supabase-schema.sql` — Optional Supabase table schema with RLS enabled

## Quick Deploy on Netlify (Recommended)

1. Push this folder to a **GitHub** repository (or deploy via Netlify CLI).
2. Import the repo into **Netlify** (`netlify.toml` configures everything automatically).
3. Go to **Site configuration → Environment variables** and add:
   - `ADMIN_PASSWORD` — Your secret password for `/admin`
   - `NOTIFICATION_EMAIL` — Your email address where you want every response delivered
   - `RESEND_API_KEY` — Free API key from [resend.com](https://resend.com)
4. Trigger a redeploy.
5. Share your live link with her!
   - Public page: `https://your-site.netlify.app/`
   - Your private inbox: `https://your-site.netlify.app/admin`

## Using Supabase (Optional)

By default, responses are saved automatically in **Netlify Blobs** (zero setup). If you prefer Supabase:
1. Create a Supabase project and run `supabase-schema.sql` in the SQL Editor.
2. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Netlify Environment variables.
