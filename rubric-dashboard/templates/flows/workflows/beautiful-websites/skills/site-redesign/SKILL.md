# Site Redesign

## Purpose
Generate premium single-file HTML/CSS/JS websites for qualified leads, guided by high-end design taste principles.

## Taste Integration
The skills `high-end-visual-design` and `design-taste-frontend` are loaded globally — their anti-pattern guards and premium conventions apply alongside this skill. Key rules to enforce:

**Anti-slop (CRITICAL):**
- No centered hero sections — use asymmetric or split layouts.
- No 3 equal cards horizontally — use zig-zag or asymmetric grid.
- No generic content, no "Jane Doe", no fake numbers, no filler words ("Elevate", "Seamless", "Unleash").
- No neon glows or auto-box-shadows — use inner borders or tinted shadows.

**Quality patterns:**
- Macro-whitespace — generous section gaps (5–7rem+). Let the design breathe.
- Custom cubic-bezier transitions — `cubic-bezier(0.32, 0.72, 0, 1)`. No linear/ease-in-out.
- Magnetic hover on CTAs with `active` scale-down.
- Staggered GSAP reveals on section entry.

## Input
- `qualify_results.json` (YES leads only)

## Process
1. Read current website content for each YES lead
2. Check `sites/build-log.md` to avoid repeating a design combo
3. Pick a unique palette (P1–P10) + font (F1–F10) + layout (L1–L5) combination
4. Search Unsplash for 2–3 relevant business photos, verify each loads (200 status)
5. Generate complete `index.html` with 6 sections: Navbar, Hero, Services, Philosophy, Contact, Footer
6. Include GSAP ScrollTrigger animations, noise texture overlay, magnetic button hover
7. Enforce taste anti-slop rules and quality patterns
8. Save to `sites/{business-slug}/index.html` and log combo to build-log

## Optional Enhancement: Cinematic Modules

30 cinematic modules are cloned at the project root: `cinematic-site-components/`.

**When to use:** Apply 1–3 modules from this library ONLY when they make sense for the brand or when the user explicitly requests it. Never force cinematic modules into a site where they don't fit.

**How to use:**
1. Start the local server: `cd cinematic-site-components && npx serve -p 3457`
2. Fetch a module: `curl -sL http://localhost:3457/{module-name}` (no `.html`)
3. Read its CSS + JS, extract the code, adapt colors to the site's design system
4. Inline the adapted module into the single `index.html`

**Module library reference (30 modules):**

| Scroll-Driven | Cursor & Hover | Click & Tap | Ambient & Auto |
|---|---|---|---|
| text-mask | cursor-reactive | view-transitions | text-scramble |
| sticky-stack | accordion-slider | particle-button | kinetic-marquee |
| zoom-parallax | cursor-reveal | odometer | mesh-gradient |
| horizontal-scroll | image-trail | coverflow | circular-text |
| sticky-cards | flip-cards | dynamic-island | glitch-effect |
| svg-draw | magnetic-grid | dock-nav | typewriter |
| curtain-reveal | spotlight-border |  | gradient-stroke |
| split-scroll | drag-pan |  |  |
| color-shift |  |  |  |

## Output
- `sites/{business-slug}/index.html` per YES lead
- Updated `sites/build-log.md` with design combo used and any cinematic modules used
