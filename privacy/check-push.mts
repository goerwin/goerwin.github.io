import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { privateFile, readPrivateDetails } from './details.mts';
import { getExactRules, scanFolder, scanText } from './scan.mts';

const details = readPrivateDetails();

if (!details) {
  console.log(
    `Skipped the private details check, fill in this file to use it: ${pathToFileURL(privateFile)}`,
  );
  process.exit(0);
}

const rules = getExactRules(details);
const problems: string[] = [];

// Git sends one line per pushed ref: <local ref> <local commit> <remote ref> <remote commit>
for (const line of fs.readFileSync(0, 'utf-8').split('\n').filter(Boolean)) {
  const commit = line.split(' ')[1] ?? '';
  if (/^0+$/.test(commit)) continue; // deletes a branch, sends nothing

  // Messages and changes of the commits GitHub doesn't have yet. Removed lines are
  // left out, so taking a private detail out of a file is allowed.
  const added = execFileSync(
    'git',
    [
      'log',
      '-p',
      '-U0',
      '-m',
      '--first-parent',
      '--format=%B',
      commit,
      '--not',
      '--remotes',
    ],
    { encoding: 'utf-8', maxBuffer: 512 * 1024 * 1024 },
  )
    .split('\n')
    .filter((it) => !it.startsWith('-'))
    .join('\n');

  problems.push(...scanText(added, 'commits to push', rules));
}

const outDir = path.join(process.cwd(), 'out');
if (fs.existsSync(outDir)) {
  const found = await scanFolder(outDir, rules);
  problems.push(...found.map((it) => `out/${it}`));
}

if (problems.length > 0) {
  console.error('Push stopped, private details found:');
  console.error(problems.map((it) => `- ${it}`).join('\n'));
  process.exit(1);
}
