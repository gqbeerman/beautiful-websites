import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { rubric } from './rubric-events.js';

dotenv.config({ path: './rubric-dashboard/.env' });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotsDir = path.join(__dirname, '../screenshots');
if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir);

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_STUDIO_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

function toSlug(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

async function fileToGenerativePart(filePath, mimeType) {
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(filePath))
                .toString("base64"),
            mimeType
        },
    };
}

async function extractSiteImages(page) {
    try {
        const images = await page.evaluate(() => {
            const imgs = Array.from(document.querySelectorAll('img'));
            const urls = [];
            for (const img of imgs) {
                const src = (img.src || img.dataset.src || img.dataset.lazySrc || '');
                const w = img.naturalWidth || 0;
                // Only large/hero-ish images, skip tiny icons and logos
                if (src && w >= 400 &&
                    !src.includes('data:') &&
                    !src.match(/\.(svg|png|ico|gif)$/i) &&
                    (src.includes('.jpg') || src.includes('.jpeg') || src.includes('.webp') || src.includes('unsplash') || src.includes('cloudinary') || src.includes('imgix'))) {
                    urls.push(src);
                }
            }
            // Also check CSS background images on large elements
            const selectors = ['header', '.hero', '#hero', '.banner', '.hero-section'];
            for (const sel of selectors) {
                const el = document.querySelector(sel);
                if (el) {
                    const bg = getComputedStyle(el).backgroundImage;
                    const match = bg.match(/url\(["']?(.+?)["']?\)/);
                    if (match) urls.push(match[1]);
                }
            }
            return [...new Set(urls)].slice(0, 8);
        });
        return images;
    } catch (_) {
        return [];
    }
}

async function extractBrandInfo(lead, screenshotPath) {
    if (!screenshotPath || !fs.existsSync(screenshotPath)) {
        return null;
    }

    try {
        const prompt = `Analyze this website screenshot and identify the brand design elements.
The business is: ${lead.name} (${lead.category || 'local business'})

Respond in this exact format:
PRIMARY: #hexcode
SECONDARY: #hexcode
BACKGROUND: #hexcode
TEXT: #hexcode
ACCENT: #hexcode
STYLE: one-line description of the design style and vibe`;

        const imagePart = await fileToGenerativePart(screenshotPath, 'image/png');
        const result = await model.generateContent([prompt, imagePart]);
        const text = result.response.text();

        const primary = (text.match(/PRIMARY:\s*(#[0-9a-fA-F]{6})/i) || [])[1] || '';
        const secondary = (text.match(/SECONDARY:\s*(#[0-9a-fA-F]{6})/i) || [])[1] || '';
        const background = (text.match(/BACKGROUND:\s*(#[0-9a-fA-F]{6})/i) || [])[1] || '';
        const textColor = (text.match(/TEXT:\s*(#[0-9a-fA-F]{6})/i) || [])[1] || '';
        const accent = (text.match(/ACCENT:\s*(#[0-9a-fA-F]{6})/i) || [])[1] || '';
        const style = (text.match(/STYLE:\s*(.*)$/im) || [])[1] || '';

        console.log(`   Brand: ${primary}, ${secondary}${accent ? ', ' + accent : ''} [${style}]`);

        return {
            primary, secondary, background, text: textColor, accent, style
        };
    } catch (e) {
        console.log(`   Could not extract brand colors: ${e.message.split('\n')[0]}`);
        return null;
    }
}

async function run() {
    const leads = JSON.parse(fs.readFileSync('./scrape_results.json', 'utf8'));
    let nicheSlug = '';
    if (fs.existsSync('./pipeline_config.json')) {
        nicheSlug = JSON.parse(fs.readFileSync('./pipeline_config.json', 'utf8')).nicheSlug;
    }
    const sitesRoot = path.join(__dirname, '../sites');
    const sitesDir = nicheSlug ? path.join(sitesRoot, nicheSlug) : sitesRoot;
    const logPath = path.join(sitesDir, 'build-log.md');

    let builtSlugs = new Set();
    if (fs.existsSync(logPath)) {
        const logContent = fs.readFileSync(logPath, 'utf8');
        const matches = [...logContent.matchAll(/Slug:\s*`([^`]+)`/g)];
        matches.forEach(m => builtSlugs.add(m[1]));
    }

    console.log(`Loaded ${leads.length} leads.`);
    const browser = await chromium.launch();

    const qualifyResults = [];

    const limit = Math.min(leads.length, 10);

    await rubric.stepStart(1, 'site-qualify');
    await rubric.stepAction(1, `Screenshotting and qualifying up to ${limit} leads...`);

    for (let i = 0; i < limit; i++) {
        const lead = leads[i];
        const slug = toSlug(lead.name);
        if (builtSlugs.has(slug)) {
            console.log(`Skipping ${lead.name} (already built)`);
            qualifyResults.push({ ...lead, qualifyStatus: 'SKIP', qualifyReason: 'Already built', slug });
            continue;
        }

        let screenshotPath = path.join(screenshotsDir, `${slug}.png`);
        console.log(`Reviewing [${i+1}/${limit}]: ${lead.name} - ${lead.website}`);
        await rubric.stepAction(1, `[${i+1}/${limit}] Reviewing ${lead.name}...`);

        if (!lead.website) {
            await rubric.stepAction(1, `${lead.name}: No website found, skipping.`);
            qualifyResults.push({ ...lead, qualifyStatus: 'NO', qualifyReason: 'No website listed.', slug });
            continue;
        }

        try {
            const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
            const page = await context.newPage();
            await page.goto(lead.website, { waitUntil: 'load', timeout: 10000 });

            // Extract hero/significant images from the page
            const siteImages = await extractSiteImages(page);

            await page.screenshot({ path: screenshotPath });
            await context.close();

            // Qualify with Gemini
            const qualPrompt = `You are a professional web designer. Visually assess this landing page screenshot.
Look for: outdated design, generic templates, poor typography, clashing colors, bad layout.
If the site looks outdated, cheap, or generic, return YES (it needs a redesign).
If the site looks highly custom, modern, high-end, and extremely well-designed, return NO (does not need a redesign).
Respond ONLY in this exact format:
STATUS: YES or NO
REASON: one sentence reason`;

            const imagePart = await fileToGenerativePart(screenshotPath, 'image/png');

            // Run qualify and brand extraction in parallel from the same screenshot
            const [qualResult, brandInfo] = await Promise.all([
                model.generateContent([qualPrompt, imagePart]),
                extractBrandInfo(lead, screenshotPath)
            ]);

            const qualText = qualResult.response.text();
            let statusMatch = qualText.match(/STATUS:\s*(YES|NO)/i);
            let reasonMatch = qualText.match(/REASON:\s*(.*)/i);
            let status = statusMatch ? statusMatch[1].toUpperCase() : 'NO';
            let reason = reasonMatch ? reasonMatch[1] : 'Could not parse response';

            qualifyResults.push({
                ...lead, slug, screenshotPath,
                qualifyStatus: status,
                qualifyReason: reason,
                brandColors: brandInfo,
                siteImages: siteImages
            });
            console.log(`   --> ${status}: ${reason}`);
            await rubric.stepAction(1, `${lead.name}: ${status} - ${reason}`);

            await new Promise(r => setTimeout(r, 1000));

        } catch (e) {
            const msg = e.message.split('\\n')[0];
            console.log(`   --> Failed: ${msg}`);
            await rubric.stepWarn(1, `${lead.name}: Failed - ${msg}`);
            qualifyResults.push({
                ...lead, slug, qualifyStatus: 'NO',
                qualifyReason: 'Website failed to load or timeout',
                screenshotPath: null, brandColors: null, siteImages: []
            });
        }
    }

    await browser.close();
    fs.writeFileSync('./qualify_results.json', JSON.stringify(qualifyResults, null, 2));

    const yesLeads = qualifyResults.filter(l => l.qualifyStatus === 'YES');
    await rubric.stepComplete(1);
    console.log(`\n=== QUALIFY COMPLETE ===`);
    console.log(`Total assessed: ${limit}`);
    console.log(`YES (Need design): ${yesLeads.length}`);
    console.log(`NO/SKIP (Good/Failed): ${limit - yesLeads.length}`);
}

run();
