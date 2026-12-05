/**
 * Official @forge/manifest validation + Runs-on-Atlassian zero-egress + Teamwork Graph scope gate.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FileValidator,
  getTeamworkGraphScopes
} from '@forge/manifest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const manifestFile = path.join(root, 'manifest.yml');

const validator = new FileValidator();
const result = await validator.validate(manifestFile);

if (!result.success || (result.errors && result.errors.length > 0)) {
  console.error('Manifest validation FAILED:', JSON.stringify(result.errors, null, 2));
  process.exit(1);
}

const manifestText = fs.readFileSync(manifestFile, 'utf8');
const twgCatalog = getTeamworkGraphScopes();
const declaredScopes = (manifestText.match(/^\s*-\s+([a-z0-9:._-]+)\s*$/gm) || []).map((line) =>
  line.replace(/^\s*-\s+/, '').trim()
);
const matchedTwgScopes = declaredScopes.filter((s) => twgCatalog.has(s));

if (matchedTwgScopes.length === 0) {
  console.error('Manifest FAILED Teamwork Graph scope check: 0 official read:graph:* scopes found.');
  process.exit(1);
}

if (/^\s*external\s*:/m.test(manifestText)) {
  console.error('Manifest FAILED Runs-on-Atlassian zero-egress check: permissions.external found.');
  process.exit(1);
}

console.log(
  `Manifest VALID (0 errors) | Teamwork Graph scopes: ${matchedTwgScopes.length} | External egress: 0 (Runs on Atlassian Eligible)`
);
