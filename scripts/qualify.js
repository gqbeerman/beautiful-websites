import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config({ path: './rubric-dashboard/.env' });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotsDir = path.join(__dirname, '../screenshots');
if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir);

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_STUDIO_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

function toSlug(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function fileToGenerativePart(filePath, mimeType) {
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
            mimeType
        },
    };
}

async function run() {
    const leads = JSON.parse(fs.readFileSync('./scrape_results.json', 'utf8'));
    const logPath = './sites/build-log.md';
    let builtSlugs = new Set();
    if (fs.existsSync(logPath)) {
        const logContent = fs.readFileSync(logPath, 'utf8');
        const matches = [...logContent.matchAll(/Slug:\s*`([^`]+)`/g)];
        matches.forEach(m => builtSlugs.add(m[1]));
    }
    
    console.log(`Loaded ${leads.length} leads.`);
    const browser = await chromium.launch();
    
    const qualifyResults = [];
    
    // We will limit to first 10 viable sites for speed during demonstration,
    // or process them all if needed. To avoid blowing past rate limits, 
    // let's process max 10 for this test run.
    const limit = Math.min(leads.length, 10);
    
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
        
        if (!lead.website) {
            qualifyResults.push({ ...lead, qualifyStatus: 'NO', qualifyReason: 'No website listed.', slug });
            continue;
        }

        try {
            const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
            const page = await context.newPage();
            // Wait up to 10 seconds per page to avoid getting stuck
            await page.goto(lead.website, { waitUntil: 'load', timeout: 10000 });
            await page.screenshot({ path: screenshotPath });
            await context.close();
            
            // Now qualify with Gemini
            const prompt = `You are a professional web designer. Visually assess this landing page screenshot.
Look for: outdated design, generic templates, poor typography, clashing colors, bad layout.
If the site looks outdated, cheap, or generic, return YES (it needs a redesign).
If the site looks highly custom, modern, high-end, and extremely well-designed, return NO (does not need a redesign).
Respond ONLY in this exact format:
STATUS: YES or NO
REASON: one sentence reason`;

            const imagePart = await fileToGenerativePart(screenshotPath, "image/png");
            const result = await model.generateContent([prompt, imagePart]);
            const text = result.response.text();
            
            let statusMatch = text.match(/STATUS:\s*(YES|NO)/i);
            let reasonMatch = text.match(/REASON:\s*(.*)/i);
            
            let status = statusMatch ? statusMatch[1].toUpperCase() : 'NO';
            let reason = reasonMatch ? reasonMatch[1] : 'Could not parse response';
            
            qualifyResults.push({ ...lead, slug, screenshotPath, qualifyStatus: status, qualifyReason: reason });
            console.log(`   --> ${status}: ${reason}`);
            
            // Small delay to prevent rate limit
            await new Promise(r => setTimeout(r, 1000));
            
        } catch (e) {
            console.log(`   --> Failed to load or qualify: ${e.message.split('\\n')[0]}`);
            qualifyResults.push({ ...lead, slug, qualifyStatus: 'NO', qualifyReason: 'Website failed to load or timeout', screenshotPath: null });
        }
    }

    await browser.close();
    fs.writeFileSync('./qualify_results.json', JSON.stringify(qualifyResults, null, 2));
    
    // Summary
    const yesLeads = qualifyResults.filter(l => l.qualifyStatus === 'YES');
    console.log(`\n=== QUALIFY COMPLETE ===`);
    console.log(`Total assessed: ${limit}`);
    console.log(`YES (Need design): ${yesLeads.length}`);
    console.log(`NO/SKIP (Good/Failed): ${limit - yesLeads.length}`);
}
run();
