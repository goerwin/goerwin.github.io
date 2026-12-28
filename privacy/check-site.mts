import path from 'node:path';
import { getExperienceDates } from './experience-dates.mts';
import { getPublicRules, scanFolder } from './scan.mts';

const rootDir = process.cwd();
const problems = await scanFolder(
  path.join(rootDir, 'out'),
  getPublicRules(getExperienceDates(rootDir)),
);

if (problems.length > 0) {
  console.error('Private details found in the public site:');
  console.error(problems.map((it) => `- ${it}`).join('\n'));
  process.exit(1);
}

console.log('No private details in the public site.');
