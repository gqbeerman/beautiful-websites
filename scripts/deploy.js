import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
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

// Load qualify results for original website URLs
let qualifyMap = {};
if (fs.existsSync('./qualify_results.json')) {
    const results = JSON.parse(fs.readFileSync('./qualify_results.json', 'utf8'));
    for (const r of results) {
        qualifyMap[r.slug] = r.website || '';
    }
}

async function deploySites() {
  const folders = fs.readdirSync(sitesDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory() && fs.existsSync(path.join(sitesDir, dirent.name, 'index.html')))
    .map(dirent => dirent.name);

  console.log(`Found ${folders.length} sites to deploy${nicheSlug ? ` from ${nicheSlug}` : ''}.`);

  const logPath = path.join(sitesDir, 'build-log.md');
  if (!fs.existsSync(logPath)) {
    console.log('No build log found.');
    return;
  }
  let buildLog = fs.readFileSync(logPath, 'utf8');
  let resultsTable = [];

  await rubric.stepStart(3, 'vercel-deploy');
  if (folders.length === 0) {
    await rubric.stepWarn(3, 'No sites to deploy. All leads were NO or SKIP.');
    await rubric.stepComplete(3);
    await rubric.workflowComplete();
    console.log('No sites to deploy.');
    return;
  }
  await rubric.stepAction(3, `Deploying ${folders.length} sites to Vercel...`);

  for (const slug of folders) {
    console.log(`Deploying ${slug}...`);
    await rubric.stepAction(3, `Uploading ${slug} to Vercel...`);
    try {
      const sitePath = path.join(sitesDir, slug);
      const cmd = `npx vercel@latest --token ${process.env.VERCEL_TOKEN} --yes --prod --scope team_ls32WXO8pOQT78MasnZdnJNW`;

      const output = execSync(cmd, { cwd: sitePath, encoding: 'utf8', stdio: 'pipe' });

      const urlRegex = /https:\/\/[a-zA-Z0-9-]+\.vercel\.app/g;
      const matches = [...output.matchAll(urlRegex)];
      let url = 'URL_NOT_FOUND';
      if (matches.length > 0) {
          url = matches[matches.length - 1][0];
      } else {
          url = output.trim().split('\n').pop().trim();
      }

      console.log(`Deployed -> ${url}`);
      await rubric.stepAction(3, `${slug} deployed: ${url}`);

      // Match build log lines: "- Slug: \`slug\` | ... | Vercel: PENDING"
      const lines = buildLog.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('Vercel: PENDING')) {
          // Parse the slug from backticks
          const slugMatch = lines[i].match(/`([^`]+)`/);
          if (slugMatch && slugMatch[1] === slug) {
            lines[i] = lines[i].replace('Vercel: PENDING', `Vercel: ${url}`);
            resultsTable.push({
              slug,
              oldWebsite: qualifyMap[slug] || 'N/A',
              url,
              logLine: lines[i]
            });
          }
        }
      }
      buildLog = lines.join('\n');

      // Wait 10 seconds per requirements
      console.log('Waiting 10s before next deploy...');
      await new Promise(r => setTimeout(r, 10000));
    } catch (e) {
      console.error(`Failed to deploy ${slug}`);
      await rubric.stepError(3, `${slug}: Deploy failed — ${e.message.split('\n')[0]}`);
      if (e.stdout) console.log(e.stdout.toString('utf8'));
      if (e.stderr) console.error(e.stderr.toString('utf8'));
    }
  }

  fs.writeFileSync(logPath, buildLog);
  console.log('\n--- Final Deploy Summary ---');
  resultsTable.forEach(r => console.log(`${r.slug}\n  Old: ${r.oldWebsite}\n  New: ${r.url}\n`));
  await rubric.stepComplete(3);
  await rubric.workflowComplete();
  console.log('Deploy phase complete.');
}

deploySites();
