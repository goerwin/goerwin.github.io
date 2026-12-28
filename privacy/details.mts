import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Lives outside the repo, so neither Git nor the public build can pick it up.
export const privateFile = path.join(
  os.homedir(),
  '.config/goerwin-cv/private.json',
);

export type PrivateDetails = { phone: string; email: string };

const emptyDetails: PrivateDetails = { phone: '', email: '' };

/** Returns null when the file is missing or not filled in yet. */
export function readPrivateDetails(file = privateFile): PrivateDetails | null {
  if (!fs.existsSync(file)) return null;

  let details: Partial<PrivateDetails>;
  try {
    details = JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch {
    // The parser's own message can quote the file, so it's not shown.
    throw new Error(`This file is not valid JSON: ${pathToFileURL(file)}`);
  }

  const phone = String(details?.phone ?? '').trim();
  const email = String(details?.email ?? '').trim();
  return phone && email ? { phone, email } : null;
}

/** Creates the file with empty values. Never touches one that exists. */
export function createPrivateFile(file = privateFile) {
  if (fs.existsSync(file)) return false;

  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, `${JSON.stringify(emptyDetails, null, 2)}\n`, {
    mode: 0o600,
  });
  return true;
}
