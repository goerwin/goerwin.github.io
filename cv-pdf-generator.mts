import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer, { type Page } from 'puppeteer-core';
import {
  createPrivateFile,
  type PrivateDetails,
  privateFile,
  readPrivateDetails,
} from './privacy/details.mts';
import { getExperienceDates } from './privacy/experience-dates.mts';
import { getDateRange } from './src/utils/date.ts';

const rootDir = path.join(process.cwd());
const outDir = path.join(rootDir, 'out');
const pdfName = 'Erwin_Gaitan_CV.pdf';
const fullPdfPath = path.join(os.homedir(), 'Documents/CV', pdfName);

/** Adds what the public CV leaves out: phone, email and degree dates. */
async function addPrivateDetails(tab: Page, details: PrivateDetails) {
  const dates = getExperienceDates(rootDir)
    .map((it, index) => ({
      type: it.type,
      id: `experience-${index}`,
      text: getDateRange(it.startDate, it.endDate),
    }))
    .filter((it) => it.type === 'education');

  await tab.evaluate(
    ({ phone, email }, dates) => {
      const name = document.querySelector('.cv-container-header-info > h2');
      if (!name) throw new Error('The CV has no name to put the details under');

      const link = (href: string, text: string) => {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = text;
        return a;
      };

      const phoneLine = document.createElement('p');
      const label = document.createElement('b');
      label.textContent = 'Phone: ';
      phoneLine.append(label, link(`tel:${phone.replace(/\s/g, '')}`, phone));

      const emailLine = document.createElement('p');
      emailLine.style.fontWeight = 'bold';
      emailLine.append(link(`mailto:${email}`, email));

      name.after(phoneLine, emailLine);

      for (const { id, text } of dates) {
        const box = document.getElementById(id);
        if (!box) throw new Error(`The CV has no ${id} to put the dates in`);

        const line = document.createElement('p');
        line.textContent = text;
        box.append(line);
      }
    },
    details,
    dates,
  );
}

async function generatePdf(pdfPath: string, details?: PrivateDetails) {
  const browser = await puppeteer.launch({
    channel: 'chrome',
    headless: true,
    args: process.env.CI ? ['--no-sandbox', '--disable-setuid-sandbox'] : [],
  });

  try {
    const tab = await browser.newPage();
    const cvHtml = fs.readFileSync(path.join(outDir, 'cv.html'), {
      encoding: 'utf-8',
    });

    await tab.setContent(cvHtml);
    if (details) await addPrivateDetails(tab, details);

    fs.mkdirSync(path.dirname(pdfPath), { recursive: true });
    await tab.pdf({
      tagged: false,
      path: pdfPath,
      format: 'Letter',
      printBackground: true,
      margin: { top: '0.5cm', bottom: '0.5cm' },
    });
  } finally {
    await browser.close();
  }
}

async function generateFullPdf() {
  if (process.env.CI) {
    throw new Error('The full CV has private details, so it never runs in CI');
  }

  const created = createPrivateFile();
  const details = readPrivateDetails();

  if (!details) {
    console.error(
      `${created ? 'I created this file for you' : 'This file is not filled in yet'}. Add your phone and email, then run the command again:\n\n  ${pathToFileURL(privateFile)}\n`,
    );
    process.exitCode = 1;
    return;
  }

  execFileSync('pnpm', ['run', 'build'], { stdio: 'inherit' });
  await generatePdf(fullPdfPath, details);
  console.log(
    `\nFull CV ready, only on this Mac:\n\n  ${pathToFileURL(fullPdfPath)}\n`,
  );
}

if (process.argv.includes('--full')) {
  await generateFullPdf();
} else {
  await generatePdf(path.join(outDir, pdfName));
  console.log('PDF Generated!');
}
