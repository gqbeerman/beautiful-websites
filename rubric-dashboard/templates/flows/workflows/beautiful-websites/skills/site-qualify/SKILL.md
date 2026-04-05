# Site Qualify

## Purpose
Screenshot each business website with Playwright, then visually assess to return a binary YES/NO on whether it needs redesigning.

## Input
- `scrape_results.json` from the Apify Scrape step

## Process
1. Check `sites/build-log.md` to deduplicate against previous runs — skip any lead already in the build log
2. Run Playwright screenshot for each lead via `scripts/screenshot.js`
3. Read screenshots as images and apply qualification criteria:
   - YES: outdated design, poor typography, no CTA, template look, no mobile responsiveness
   - NO: custom high-end design, quality photography, distinctive typography, strong brand personality
4. Return YES/NO/SKIP with one-line reason per lead

## Output
- `qualify_results.json` — each lead with qualify status, reason, and screenshot path
- Screenshots saved to `screenshots/{slug}.png`
