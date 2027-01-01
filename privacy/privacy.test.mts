import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import puppeteer from 'puppeteer-core';
import { getExperienceDates } from './experience-dates.mts';
import { getExactRules, getPublicRules, scanFolder } from './scan.mts';

// All made up.
const fake = { phone: '+57 300 000 0000', email: 'someone@example.com' };

const rootDir = process.cwd();
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-privacy-'));
after(() => fs.rmSync(tempDir, { recursive: true }));

const publicRules = getPublicRules([
  { type: 'work', startDate: '2012-06-15', endDate: '2014-04-15' },
  { type: 'education', startDate: '2008-01-15', endDate: '2012-12-15' },
]);

function makeHome(details?: object) {
  const home = fs.mkdtempSync(path.join(tempDir, 'home-'));
  const file = path.join(home, '.config/goerwin-cv/private.json');

  if (details) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(details));
  }
  return { home, file };
}

async function scanFile(name: string, content: string, rules = publicRules) {
  const dir = fs.mkdtempSync(path.join(tempDir, 'site-'));
  fs.writeFileSync(path.join(dir, name), content);
  return scanFolder(dir, rules);
}

for (const [detail, content] of [
  ['an email address', fake.email],
  ['a phone or email link', '<a href="tel:123">call</a>'],
  ['a phone or email link', '<a href="mailto:x">write</a>'],
  ['a phone number', fake.phone],
  ['a private label', '<b>Phone: </b>'],
  ['a private label', '<b>Birthdate: </b>'],
  ['a job or degree date', 'June 2012 - Present'],
  ['a job or degree date', '"key":"Koombea-Fri Jun 15 2012 00:00:00"'],
  ['a job or degree date', '2014-04-15'],
  ['a job or degree date', 'Jan 2008 - Dec 2012'],
] as const) {
  test(`the site check finds ${detail} in: ${content}`, async () => {
    for (const name of ['cv.html', 'cv.txt', 'chunk.js']) {
      const problems = await scanFile(name, content);
      assert.ok(problems.includes(`${name}: ${detail}`), problems.join());
    }
  });
}

test('the site check accepts short job dates', async () => {
  assert.deepEqual(await scanFile('index.html', 'Jun 2012 - Apr 2014'), []);
});

test('the site check accepts a CV without private details', async () => {
  const text =
    'Erwin, engineer since 2012. linkedin.com/in/goerwin. react@19.3.1';
  assert.deepEqual(await scanFile('cv.html', text), []);
});

test('the checks read the text and links of a PDF', async () => {
  const dir = fs.mkdtempSync(path.join(tempDir, 'pdf-'));
  const browser = await puppeteer.launch({
    channel: 'chrome',
    args: process.env.CI ? ['--no-sandbox', '--disable-setuid-sandbox'] : [],
  });
  const tab = await browser.newPage();
  await tab.setContent(
    `<p>Phone: ${fake.phone}</p><p>${fake.email}</p><p>June 2012</p><a href="tel:1">call</a>`,
  );
  await tab.pdf({ path: path.join(dir, 'cv.pdf') });
  await browser.close();

  assert.equal((await scanFolder(dir, publicRules)).length, 5);
  assert.deepEqual(await scanFolder(dir, getExactRules(fake)), [
    'cv.pdf: your phone',
    'cv.pdf: your email',
  ]);
});

test('the exact check finds the phone however it is written', async () => {
  for (const phone of ['3000000000', '(300) 000-0000', '+57-300-000-0000']) {
    const problems = await scanFile('cv.html', phone, getExactRules(fake));
    assert.deepEqual(problems, ['cv.html: your phone']);
  }
});

test('the experience dates are read from the content file', () => {
  const dates = getExperienceDates(rootDir);
  assert.ok(dates.length > 0);
  assert.ok(dates.every((it) => !Number.isNaN(Date.parse(it.startDate))));
});

function runFullCv(home: string, ci = '') {
  return spawnSync('node', ['./cv-pdf-generator.mts', '--full'], {
    cwd: rootDir,
    env: { ...process.env, HOME: home, CI: ci },
    encoding: 'utf-8',
  });
}

test('the full CV command creates the missing file, links to it and keeps it', () => {
  const { home, file } = makeHome();

  const first = runFullCv(home);
  assert.equal(first.status, 1);
  assert.match(first.stderr, /I created this file for you/);
  assert.ok(first.stderr.includes(`file://${file}`));
  assert.equal(fs.statSync(file).mode & 0o777, 0o600);

  const halfFilled = JSON.stringify({ phone: fake.phone, email: '' });
  fs.writeFileSync(file, halfFilled);

  const second = runFullCv(home);
  assert.equal(second.status, 1);
  assert.match(second.stderr, /not filled in yet/);
  assert.equal(fs.readFileSync(file, 'utf-8'), halfFilled);
});

test('the full CV command refuses to run in CI', () => {
  const { home } = makeHome(fake);
  const result = runFullCv(home, 'true');

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /never runs in CI/);
  assert.ok(!fs.existsSync(path.join(home, 'Documents')));
});

test('the push check stops new private details, but lets them be removed', () => {
  const repo = fs.mkdtempSync(path.join(tempDir, 'repo-'));
  const { home } = makeHome(fake);

  const git = (...args: string[]) => {
    const identity = [
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@test.invalid',
    ];
    const result = spawnSync('git', [...identity, ...args], {
      cwd: repo,
      encoding: 'utf-8',
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const commit = (content: string, message: string) => {
    fs.writeFileSync(path.join(repo, 'info.md'), content);
    git('add', '.');
    git('commit', '--no-verify', '-m', message);
  };
  const check = () =>
    spawnSync('node', [path.join(rootDir, 'privacy/check-push.mts')], {
      cwd: repo,
      env: { ...process.env, HOME: home },
      input: `refs/heads/main ${git('rev-parse', 'HEAD')} refs/heads/main ${'0'.repeat(40)}\n`,
      encoding: 'utf-8',
    });
  const markAsPushed = () =>
    git('update-ref', 'refs/remotes/origin/main', 'HEAD');

  git('init', '-q');
  commit(`phone: ${fake.phone}\nname: Erwin\n`, 'first');

  const blocked = check();
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /commits to push: your phone/);
  assert.ok(!blocked.stderr.includes(fake.phone));

  markAsPushed();
  commit('name: Erwin\n', 'remove the phone');
  assert.equal(check().status, 0);

  commit('name: Erwin G\n', `write to ${fake.email}`);
  assert.match(check().stderr, /commits to push: your email/);
});
