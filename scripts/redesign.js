import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config({ path: './rubric-dashboard/.env' });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sitesDir = path.join(__dirname, '../sites');
if (!fs.existsSync(sitesDir)) fs.mkdirSync(sitesDir);

const logPath = path.join(sitesDir, 'build-log.md');
if (!fs.existsSync(logPath)) fs.writeFileSync(logPath, '# Build Log\n\n');

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_STUDIO_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash", systemInstruction: `You are an elite, world-class web designer with strict anti-slop rules.
Guidelines:
- No centered hero sections (use asymmetric/split layouts)
- No 3 equal cards horizontally (use zig-zag or asymmetric grids)
- No generic filler ("Elevate", "Seamless", "Unleash"), use concrete business details
- Macro-whitespace: 5-7rem+ gaps between sections
- Smooth animations: cubic-bezier(0.32, 0.72, 0, 1) or GSAP
- Single-file HTML output with <style> and <script>.
- Do not output markdown code blocks, just raw HTML string.
- The business is an auto mechanic/auto repair shop.`});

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
    
    const prompt = `Generate a highly premium, single-file HTML landing page for this local auto mechanic business. 
Name: ${lead.name}
Website: ${lead.website}
Combo requested: ${combo}
Include Navbar, Hero, Services, Philosophy, Contact, Footer.
Use GSAP from CDN for scroll animations. 
Use Unsplash source images for mechanics (e.g. source.unsplash.com/1600x900/?mechanic,car-repair).
Return ONLY the raw HTML string.`;

try {
    const result = await model.generateContent(prompt);
    let html = result.response.text();
    html = html.replace(/```html/g, '').replace(/```/g, '');
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    fs.appendFileSync(logPath, `- Slug: ${slug} | Name: ${lead.name} | Combo: ${combo} | Vercel: PENDING\n`);
    console.log(`  --> Built ${slug}`);
} catch(e) {
    console.error(`Failed to build ${slug}: `, e.message);
}
}


async function run() {
    const results = JSON.parse(fs.readFileSync('./qualify_results.json', 'utf8'));
    const yesLeads = results.filter(r => r.qualifyStatus === 'YES');
    
    console.log(`Found ${yesLeads.length} leads to redesign.`);
    
    for (let i = 0; i < yesLeads.length; i++) {
        await buildSite(yesLeads[i], i);
        await new Promise(r => setTimeout(r, 2000));
    }
    
    console.log('Site Redesign Complete. Ready for Vercel deploy.');
}

run();
