import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const review = JSON.parse(readFileSync('review-manifest.json', 'utf8')) as {
  modules: { name: string }[];
};
const files = [
  'README.md', 'docs/make-review.md', 'app.json', 'review-manifest.json',
  'base/communication.json', 'connections/truelist/communication.json',
  'connections/truelist/parameters.json',
  ...review.modules.flatMap(({ name }) => {
    if (!/^[a-z-]+$/.test(name)) throw new Error('Invalid module directory in review manifest.');
    return ['communication', 'parameters', 'interface'].map((section) => `modules/${name}/${section}.json`);
  }),
].sort();
const manifest = files.map((file) => {
  if (!lstatSync(file).isFile()) throw new Error(`Source must be a regular file: ${file}`);
  return { file, sha256: createHash('sha256').update(readFileSync(file)).digest('hex') };
});
const fingerprint = createHash('sha256').update(JSON.stringify(manifest)).digest('hex').slice(0, 12);
mkdirSync('dist', { recursive: true });
const archive = resolve(`dist/truelist-make-review-${fingerprint}.zip`);
if (!existsSync(archive)) execFileSync('zip', ['-X', '-q', archive, ...files]);
execFileSync('unzip', ['-t', archive], { stdio: 'pipe' });
const members = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' }).trim().split('\n').sort();
if (JSON.stringify(members) !== JSON.stringify(files)) throw new Error('Archive contents differ from the source allowlist.');
for (const { file, sha256 } of manifest) {
  const bytes = execFileSync('unzip', ['-p', archive, file]);
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error(`Archive checksum mismatch: ${file}`);
}
writeFileSync(`${archive}.manifest.json`, JSON.stringify({ archive: archive.split('/').pop(), files: manifest }, null, 2) + '\n');
console.log(`Packaged ${files.length} source files; verified every archive member and SHA-256 checksum.`);
console.log(`Archive: dist/${archive.split('/').pop()}`);
console.log('This is a source review bundle, not a Make import file or a published app.');
