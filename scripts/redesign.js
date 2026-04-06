import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { rubric } from './rubric-events.js';

dotenv.config({ path: './rubric-dashboard/.env' });

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Read niche slug from pipeline config
let nicheSlug = '';
if (fs.existsSync('./pipeline_config.json')) {
    nicheSlug = JSON.parse(fs.readFileSync('./pipeline_config.json', 'utf8')).nicheSlug;
}
const sitesRoot = path.join(__dirname, '../sites');
const sitesDir = nicheSlug ? path.join(sitesRoot, nicheSlug) : sitesRoot;
if (!fs.existsSync(sitesDir)) fs.mkdirSync(sitesDir);

const logPath = path.join(sitesDir, 'build-log.md');
if (!fs.existsSync(logPath)) fs.writeFileSync(logPath, '# Build Log\n\n');

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_STUDIO_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash", systemInstruction: "You are an elite web designer with strict anti-slop rules.\nGuidelines:\n" +
"- No centered hero sections (use asymmetric/split layouts)\n" +
"- No 3 equal cards horizontally (use zig-zag or asymmetric grids)\n" +
"- No generic filler (Elevate, Seamless, Unleash), use concrete business details\n" +
"- Macro-whitespace: 5-7rem+ gaps between sections\n" +
"- Smooth animations: cubic-bezier(0.32, 0.72, 0, 1) or GSAP\n" +
"- Single-file HTML with <style> and <script>. No markdown code blocks.\n" +
"- Feature the business name, address, phone, and real-world details throughout.\n" +
"- Write copy that EXACTLY matches the business category. Industry-specific services.\n" +
"- For images: use CSS gradients as backgrounds, and for <img> tags use specific photos.unsplash.com URLs with real photo IDs (e.g. https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1600). Do NOT use source.unsplash.com which is broken. Include alt=business on every img.\n" +
"- For the Google Maps embed in Contact, use the mapAddress value provided in the prompt as the iframe src parameter.\n" +
"- ALWAYS include brand colors in CSS :root variables: --brand-primary, --brand-secondary, --brand-accent, --brand-bg, --brand-text. Use these throughout for borders, buttons, accent lines, gradients, and hover states.\n" +
"- Brand colors are NOT suggestions -- they MUST be used. Primary for headers/buttons, secondary for accents, accent for CTAs/highlights."
});

const layouts = ["L1 (Split Hero)", "L2 (Asymmetric Grid)", "L3 (Large Typography)", "L4 (Text Mask Hero)", "L5 (Editorial)"];
const palettes = ["P1 (Dark Mode Stealth)", "P2 (Industrial Orange)", "P3 (Clean Silver)", "P4 (Midnight & Neon)", "P5 (Matte Black & Gold)"];
const fonts = ["F1 (Inter/Outfit)", "F2 (Playfair/Roboto)", "F3 (Syne/DM Sans)", "F4 (Space Grotesk)", "F5 (Clash Display)"];

async function buildSite(lead, i) {
    const slug = lead.slug;
    const dir = path.join(sitesDir, slug);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);

    const layout = layouts[i % layouts.length];
    const palette = palettes[i % palettes.length];
    const font = fonts[i % fonts.length];
    const combo = `${layout} + ${palette} + ${font}`;

    console.log(`Building ${lead.name} [${combo}]...`);
    await rubric.stepAction(2, `Designing ${lead.name} — ${combo}...`);

    const categoryLine = lead.category ? `Category: ${lead.category}` : '';
    const addressLine = lead.address ? `Address: ${lead.address}` : '';
    const phoneLine = lead.phone ? `Phone: ${lead.phone}` : '';
    const ratingLine = lead.rating ? `Rating: ${lead.rating}/5 (${lead.reviewCount || 0} reviews)` : '';

    const mapAddress = lead.address
        ? lead.address.replace(/\s+/g, '+')
        : `${lead.name.replace(/\s+/g, '+')}+Brentwood+CA`;

    const brandColors = lead.brandColors || null;
    const colorsSection = brandColors ? `
Brand colors extracted from existing website (MUST use these):
  Primary: ${brandColors.primary}
  Secondary: ${brandColors.secondary}
  Background: ${brandColors.background}
  Text: ${brandColors.text}
  Accent: ${brandColors.accent}
  Style: ${brandColors.style}` : '';

    // Use actual site images if available, fallback to Unsplash
    const siteImages = (lead.siteImages && lead.siteImages.length > 0)
        ? lead.siteImages.join('\n')
        : '';

    const fallbackImages = `If no site images are available, use these Unsplash URLs (do NOT use source.unsplash.com):
https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1600&q=80
https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1600&q=80
https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1600&q=80`;

    const prompt = `Generate a highly premium, single-file HTML landing page for this local business.
Name: ${lead.name}
${categoryLine}
${addressLine}
${phoneLine}
${ratingLine}
Website: ${lead.website}
${colorsSection}

Images from the business's actual website (reuse these for the redesign):
${siteImages || 'None available (use fallback images below)'}
${!siteImages ? fallbackImages : 'Use these exact image URLs in <img src="..."> tags. Do NOT rewrite or modify them.'}

Google Maps embed URL for contact section:
  src="https://maps.google.com/maps?q=${mapAddress}&t=&z=14&ie=UTF8&iwloc=&output=embed"

CRITICAL RULES:
1. Write content that EXACTLY matches the business category (${lead.category || 'general local business'}).
2. Use real Unsplash photo URLs with specific IDs from this curated set appropriate for the category. Examples: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1600&q=80", "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1600&q=80", "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1600&q=80". Do NOT use source.unsplash.com — it is broken. Use CSS gradients as additional background elements.
3. If brand colors are provided, use them as CSS variables in :root and apply them throughout for buttons, borders, accents, hover states, and gradient overlays.
4. Include Navbar, Hero, Services, Philosophy, Contact, Footer.
5. Use GSAP from CDN for scroll animations.
6. The Google Maps iframe must use the exact src URL provided above.

Return ONLY the raw HTML string.`;

    try {
        const result = await model.generateContent(prompt);
        let html = result.response.text();
        html = html.replace(/```html/g, '').replace(/```/g, '');
        fs.writeFileSync(path.join(dir, 'index.html'), html);
        fs.appendFileSync(logPath, `- Slug: \`${slug}\` | Name: ${lead.name} | Category: ${lead.category || 'N/A'} | Combo: ${combo} | Vercel: PENDING\n`);
        console.log(`  --> Built ${slug}`);
        await rubric.stepAction(2, `${lead.name}: Built successfully.`);
    } catch (e) {
        console.error(`Failed to build ${slug}: `, e.message);
        await rubric.stepError(2, `${lead.name}: Failed to generate — ${e.message}`);
    }
}


async function run() {
    const results = JSON.parse(fs.readFileSync('./qualify_results.json', 'utf8'));
    const yesLeads = results.filter(r => r.qualifyStatus === 'YES');

    console.log(`Found ${yesLeads.length} leads to redesign.`);
    if (nicheSlug) console.log(`Niche: ${nicheSlug} → sites/${nicheSlug}/`);

    await rubric.stepStart(2, 'site-redesign');
    if (yesLeads.length === 0) {
        await rubric.stepWarn(2, 'No viable leads to redesign. All leads were NO or SKIP.');
    }

    for (let i = 0; i < yesLeads.length; i++) {
        await buildSite(yesLeads[i], i);
        await new Promise(r => setTimeout(r, 2000));
    }

    await rubric.stepComplete(2);
    console.log('Site Redesign Complete. Ready for Vercel deploy.');
}

run();
