# Going live on zerconda.com

Two steps need your own logins. Everything else is already in this repository.

## 1. Online accounts (Supabase, free tier)

1. Go to https://supabase.com, sign up, and click **New project** (name it `zerconda`; pick the region closest to your players; save the database password somewhere safe).
2. When it finishes, open **SQL Editor → New query**, paste everything from `supabase/setup.sql`, and click **Run**.
3. Open **Authentication → URL Configuration** and set **Site URL** to `https://zerconda.com` (until the domain moves, use `https://nonasbrandon-commits.github.io/zerconda-assets/`). Add both under **Redirect URLs**.
4. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key. Send both to Claude (the anon key is designed to be public), or paste them into `site/zerconda-config.js`.

That switches on real sign-up, log-in, password reset and cloud saves of each player's character. The existing Admin login is separate and unchanged.

## 2. Point zerconda.com at this site (GoDaddy)

This moves zerconda.com off Airo. The Airo site stops being shown once the DNS change spreads (usually within an hour).

1. GoDaddy → **My Products → zerconda.com → DNS**.
2. Delete the existing **A** records for `@` (they point at Airo).
3. Add four **A** records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`.
4. Change the **CNAME** for `www` to `nonasbrandon-commits.github.io`.
5. Tell Claude it's done. Claude then adds the `CNAME` file and turns on HTTPS for the site (in GitHub, **Settings → Pages → Custom domain** and **Enforce HTTPS**).

Do step 5 only after the DNS change. Adding the custom domain first would redirect the GitHub address to zerconda.com while that still points at Airo, and the game Airo serves loads its files from the GitHub address.
