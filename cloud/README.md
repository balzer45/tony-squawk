# Tony Squawk Cloud Sync (Cloudflare Workers + D1)

Free, always-on cloud sync with username/password login for desktop, browser, and mobile LAN party phones.

## One-time setup (~2 minutes, $0 free tier)

1. **Sign in to Cloudflare** (free account, no credit card needed for Workers Free + D1 Free):
   ```powershell
   cd cloud
   npx wrangler login
   ```
2. **Create the D1 database and apply the schema:**
   ```powershell
   npx wrangler d1 create tony-squawk-cloud
   ```
   Copy the `database_id` printed by Wrangler into `cloud/wrangler.toml`, then run:
   ```powershell
   npx wrangler d1 execute tony-squawk-cloud --remote --file=schema.sql
   ```
3. **Set a random token signing secret and deploy:**
   ```powershell
   npx wrangler secret put TOKEN_SECRET
   npx wrangler deploy
   ```
   (Enter any long random string when prompted for `TOKEN_SECRET`.)
4. **Point Tony Squawk at your Worker:**
   Copy the `https://tony-squawk-cloud.<your-subdomain>.workers.dev` URL printed by `wrangler deploy` into `data/cloud.json`:
   ```json
   { "url": "https://tony-squawk-cloud.<your-subdomain>.workers.dev" }
   ```
   Every desktop, browser, and LAN mobile device will automatically use that URL (players can also change it in the Cloud Sync dialog).
