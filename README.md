# Onboard

A private, read-only dashboard gateway on Cloudflare Workers. The public repository contains the edge code and tests. The dashboard build, API credentials, operator identity and records stay outside Git.

## Deployment

Use Node.js 22, install dependencies with `npm install`, then run `npm test`. Check the target account and private KV namespace in wrangler.jsonc before `npm run deploy`. Configure OWNER_EMAIL through Wrangler secrets. Set Cloudflare Access to protect all production traffic, allowing only that individual email. Preview URLs are disabled.

Every request must have a Cloudflare-authenticated identity matching OWNER_EMAIL. Unauthenticated clients receive a locked page or a denial. No caller-supplied identity headers are trusted. Keep the Access policy in place even when redeploying. The route must remain on the configured hostname.

## Private data contract

The operator publishes a private build into the PRIVATE binding under ui:/index.html and ui:/assets/* using the Cloudflare API. A separate local publisher supplies the five allowlisted live:* keys with JSON envelopes containing a millisecond timestamp (at) and a read-only payload (data). Refreshes must preserve the actual observation time. The Worker denies stale or missing data. No public upload or control route exists.

Run a signed-out check on / and /api/summary after deployment. Before opening access, confirm the owner can sign in and a second identity cannot. No authentication token, local environment file, private UI bundle or API response belongs in Git.
