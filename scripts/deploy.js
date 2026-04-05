import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config({ path: './rubric-dashboard/.env' });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sitesDir = path.join(__dirname, '../sites');

async function deploySites() {
  const folders = fs.readdirSync(sitesDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory() && fs.existsSync(path.join(sitesDir, dirent.name, 'index.html')))
    .map(dirent => dirent.name);

  console.log(`Found ${folders.length} sites to deploy.`);

  const logPath = path.join(sitesDir, 'build-log.md');
  let buildLog = fs.readFileSync(logPath, 'utf8');
  let resultsTable = [];

  for (const slug of folders) {
    console.log(`Deploying ${slug}...`);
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
      
      const lines = buildLog.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes(`Slug: ${slug}`)) {
          lines[i] = lines[i].replace('Vercel: PENDING', `Vercel: ${url}`);
          resultsTable.push({ slug, url, logLine: lines[i] });
        }
      }
      buildLog = lines.join('\n');
      
      // Wait 10 seconds per requirements
      console.log('Waiting 10s before next deploy...');
      await new Promise(r => setTimeout(r, 10000));
    } catch (e) {
      console.error(`Failed to deploy ${slug}`);
      if (e.stdout) console.log(e.stdout.toString('utf8'));
      if (e.stderr) console.error(e.stderr.toString('utf8'));
    }
  }

  fs.writeFileSync(logPath, buildLog);
  console.log('\n--- Final Deploy Summary ---');
  resultsTable.forEach(r => console.log(`${r.slug} -> ${r.url}`));
  console.log('Deploy phase complete.');
}

deploySites();
