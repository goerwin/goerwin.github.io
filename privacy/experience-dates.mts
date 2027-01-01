import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

export type ExperienceDates = {
  type: 'work' | 'education';
  startDate: string;
  endDate?: string;
};

/** In file order, which matches the `experience-<n>` ids on the CV page. */
export function getExperienceDates(rootDir: string): ExperienceDates[] {
  const file = path.join(rootDir, 'src/content/experiences.md');
  const settings = fs.readFileSync(file, 'utf-8').split(/^---$/m)[1] ?? '';

  return parse(settings).experiences;
}
