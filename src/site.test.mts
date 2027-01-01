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
  '.svg': 'image/svg+xml',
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

async function openPage(pathname = '/') {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const { port } = server.address() as AddressInfo;
  await page.goto(`http://127.0.0.1:${port}${pathname}`, {
    waitUntil: 'networkidle0',
  });
  return page;
}

for (const way of ['the back button', 'the link to the home page']) {
  test(`the project list stays open after coming back with ${way}`, async () => {
    const page = await openPage();

    const isOpen = () => page.$eval('details', (it) => it.open);
    assert.equal(await isOpen(), false);

    await page.click('summary');
    await page.click('details a:last-of-type');
    await page.waitForSelector('.project-content');

    if (way === 'the back button') await page.goBack();
    else await page.click('main > a[href="/"]');

    await page.waitForSelector('details');
    assert.equal(await isOpen(), true);
    await page.browserContext().close();
  });
}

test('no page is wider than a small phone, even with big text', async () => {
  const pages = fs
    .globSync('**/*.html', { cwd: outDir })
    .map((it) => `/${it.replace(/(index)?\.html$/, '')}`)
    .filter((it) => !it.startsWith('/projects')); // these only redirect
  assert.ok(pages.length > 15);

  const page = await openPage();
  await page.setViewport({ width: 280, height: 700 });
  const tooWide: string[] = [];

  for (const pathname of pages) {
    await page.goto(new URL(pathname, page.url()).href);
    for (const textSize of ['100%', '200%']) {
      const extra = await page.evaluate((size) => {
        document.documentElement.style.fontSize = size;
        return document.documentElement.scrollWidth - innerWidth;
      }, textSize);
      if (extra > 0) tooWide.push(`${pathname} at ${textSize} by ${extra}px`);
    }
  }

  assert.deepEqual(tooWide, []);
  await page.browserContext().close();
});

test('the arrow keys move the project images one by one', async () => {
  const page = await openPage('/project/lovely-(pegadacerta)');
  const images = await page.$('[aria-label="Images"]');
  assert.ok(images);

  // Safari only lets the keyboard reach it with a tabindex.
  assert.equal(await images.evaluate((it) => it.getAttribute('tabindex')), '0');

  await images.focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(
    (it) => {
      const second = it.children[1]?.getBoundingClientRect().left ?? 0;
      return Math.abs(second - it.getBoundingClientRect().left) < 2;
    },
    { timeout: 3000 },
    images,
  );
  await page.browserContext().close();
});

test('the page leaves the right space for an image before it loads', async () => {
  const page = await openPage('/project/paymentez');
  const ratios = await page.$eval('main img', (it) => [
    Number(it.getAttribute('width')) / Number(it.getAttribute('height')),
    it.naturalWidth / it.naturalHeight,
  ]);
  assert.equal(ratios[0], ratios[1]);
  await page.browserContext().close();
});

test('the browser can show every icon made from the logo', async () => {
  const page = await openPage();
  const sizes = await page.$$eval('link[rel$="icon"]', (links) =>
    Promise.all(
      links.map(async (link) => {
        const image = new Image();
        image.src = (link as HTMLLinkElement).href;
        await image.decode();
        return image.naturalWidth;
      }),
    ),
  );
  assert.deepEqual(sizes, [48, 86, 180]);
  await page.browserContext().close();
});

test('pages print dark text on a device in dark mode', async () => {
  const page = await openPage();
  await page.emulateMediaFeatures([
    { name: 'prefers-color-scheme', value: 'dark' },
  ]);
  const color = () =>
    page.evaluate(() => getComputedStyle(document.body).color);

  assert.equal(await color(), 'rgb(236, 235, 233)');
  await page.emulateMediaType('print');
  assert.equal(await color(), 'rgb(27, 27, 28)');
  await page.browserContext().close();
});

test('the old addresses of the project list go to the home page', async () => {
  for (const pathname of ['/projects', '/projects/2']) {
    const page = await openPage(pathname);
    await page.waitForFunction(() => location.pathname === '/', {
      timeout: 5000,
    });
    await page.browserContext().close();
  }
});
