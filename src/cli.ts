import { readFileSync } from 'node:fs';
import { normalizeAIError } from './index.js';
import type { RawErrorInput } from './providers/types.js';

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('ai-error-norm v1.0.0\nUsage: ai-error-norm <error.json>   (or pipe JSON via stdin)');
  process.exit(0);
}
if (argv.includes('--version') || argv.includes('-v')) { console.log('1.0.0'); process.exit(0); }
const raw = JSON.parse(argv[0] ? readFileSync(argv[0], 'utf8') : readFileSync(0, 'utf8')) as RawErrorInput;
console.log(JSON.stringify(normalizeAIError(raw), null, 2));
