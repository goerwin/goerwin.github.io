import { readFile } from 'node:fs/promises';
import path from 'node:path';

const rootDir = path.join(process.cwd());
const publicDir = path.join(rootDir, 'public');
const srcDir = path.join(rootDir, 'src');

export async function getResetStyles() {
  return readFile(path.join(srcDir, 'app/cv/reset.css'), 'utf-8');
}

export async function getStyles() {
  return readFile(path.join(srcDir, 'app/cv/styles.css'), 'utf-8');
}

export async function getImageDataUrl(publicPath: string, type: string) {
  const file = await readFile(path.join(publicDir, publicPath));
  return `${type};base64,${file.toString('base64')}`;
}
