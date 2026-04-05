# Vercel Deploy

## Purpose
Deploy all generated sites to Vercel for free hosting with live URLs, ready for outreach.

## Input
- `sites/` folder with `index.html` per business

## Process
1. Enumerate all subfolders in `sites/` that contain an `index.html`
2. Deploy each with `vercel deploy --yes --prod sites/{slug}`
3. Wait 10 seconds between deploys (Vercel rate-limit safety)
4. Capture live URL from deploy output
5. Append each entry to `sites/build-log.md`
6. Print final summary table with old site, qualify status, and Vercel URL

## Output
- Live `https://{slug}.vercel.app` URL per deployed site
- Updated build log with deploy URLs
