import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { after, before, test } from 'node:test';
import puppeteer, { type Browser } from 'puppeteer-core';

const outDir = path.join(process.cwd(), 'out');
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
};

// Like GitHub Pages: /project/name opens project/name.html.
const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost');
  const base = path.join(outDir, decodeURIComponent(pathname));
  const file = [base, `${base}.html`, path.join(base, 'index.html')].find(
    (it) => fs.statSync(it, { throwIfNoEntry: false })?.isFile(),
  );
  if (!file) return res.writeHead(404).end();

  res.setHeader('content-type', types[path.extname(file)] ?? 'text/plain');
  fs.createReadStream(file).pipe(res);
});

let browser: Browser;

before(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  browser = await puppeteer.launch({
    channel: 'chrome',
    args: process.env.CI ? ['--no-sandbox', '--disable-setuid-sandbox'] : [],
  });
});

after(async () => {
  await browser.close();
  server.close();
});

for (const way of ['the back button', 'the link to the home page']) {
  test(`the project list stays open after coming back with ${way}`, async () => {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    const { port } = server.address() as AddressInfo;
    await page.goto(`http://127.0.0.1:${port}`, { waitUntil: 'networkidle0' });

    const isOpen = () => page.$eval('details', (it) => it.open);
    assert.equal(await isOpen(), false);

    await page.click('summary');
    await page.click('details a:last-of-type');
    await page.waitForSelector('.project-content');

    if (way === 'the back button') await page.goBack();
    else await page.click('main > a[href="/"]');

    await page.waitForSelector('details');
    assert.equal(await isOpen(), true);
    await context.close();
  });
}
