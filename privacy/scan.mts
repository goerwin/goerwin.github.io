import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PrivateDetails } from './details.mts';
import type { ExperienceDates } from './experience-dates.mts';

export type Rule = { name: string; pattern: RegExp };

const textFiles = /\.(html|txt|js|css|json|xml|svg|map|webmanifest)$/;

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Rules that need no private value, so they can run on GitHub. */
export function getPublicRules(experiences: ExperienceDates[]): Rule[] {
  const dates = experiences.flatMap(({ type, startDate, endDate }) =>
    [startDate, endDate]
      .filter((it) => it !== undefined)
      .flatMap((it) => {
        const date = new Date(it);
        const month = date.toLocaleString('en', {
          month: 'long',
          timeZone: 'UTC',
        });
        const day = String(date.getUTCDate()).padStart(2, '0');
        const year = date.getUTCFullYear();
        const shortDate = `${month.slice(0, 3)} ${year}`;

        // The site shows the short dates of jobs, like "Jun 2012".
        return [
          date.toISOString().slice(0, 10),
          `${month} ${year}`,
          shortDate,
          `${month.slice(0, 3)} ${day} ${year}`,
        ].filter((text) => type === 'education' || text !== shortDate);
      }),
  );

  return [
    {
      name: 'an email address',
      pattern: /[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}\b/i,
    },
    { name: 'a phone or email link', pattern: /\b(tel|mailto):[\w+]/i },
    {
      name: 'a phone number',
      pattern: /\+\d{1,3}[ .-]?\(?\d{2,4}\)?[ .-]?\d{3}[ .-]?\d{2,4}\b/,
    },
    { name: 'a private label', pattern: /\b(Phone|Birthdate|Birthplace)\b/ },
    {
      name: 'a job or degree date',
      pattern: new RegExp(`\\b(${dates.join('|')})`),
    },
  ];
}

/** Rules with the real values. Only for this Mac. */
export function getExactRules({ phone, email }: PrivateDetails): Rule[] {
  // The last 10 digits, so it's found with or without country code or separators.
  const digits = phone.replace(/\D/g, '').slice(-10).split('');

  return [
    { name: 'your phone', pattern: new RegExp(digits.join('[\\s().-]*')) },
    { name: 'your email', pattern: new RegExp(escapeRegExp(email), 'i') },
  ];
}

export async function getPdfText(file: string) {
  const task = getDocument({
    data: new Uint8Array(fs.readFileSync(file)),
    verbosity: 0,
  });
  const pdf = await task.promise;
  const parts = [JSON.stringify((await pdf.getMetadata()).info)];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const { items } = await page.getTextContent();
    const links = await page.getAnnotations();

    parts.push(
      items
        .map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : '') : ''))
        .join(''),
      ...links.map((it) => String(it.unsafeUrl ?? it.url ?? '')),
    );
  }

  await task.destroy();
  return parts.join('\n');
}

/** Lists what was found and where. Never includes the value itself. */
export function scanText(text: string, where: string, rules: Rule[]) {
  return rules
    .filter((rule) => rule.pattern.test(text))
    .map((rule) => `${where}: ${rule.name}`);
}

export async function scanFolder(dir: string, rules: Rule[]) {
  const problems: string[] = [];
  const files = fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((it) => it.isFile())
    .map((it) => path.join(it.parentPath, it.name));

  for (const file of files) {
    const isPdf = file.endsWith('.pdf');
    if (!isPdf && !textFiles.test(file)) continue;

    const text = isPdf
      ? await getPdfText(file)
      : fs.readFileSync(file, 'utf-8');
    problems.push(...scanText(text, path.relative(dir, file), rules));
  }

  return problems;
}
