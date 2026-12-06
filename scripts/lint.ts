import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Ajv } from 'ajv';

const ajv = new Ajv({ allErrors: true, strict: false, unicodeRegExp: false });
const review = JSON.parse(readFileSync('review-manifest.json', 'utf8')) as { modules: { name: string }[] };
if (JSON.stringify(review.modules.map(({ name }) => name).sort()) !== JSON.stringify(readdirSync('modules').sort())) {
  throw new Error('The review manifest must list every module exactly once.');
}
for (const name of readdirSync('schemas').filter((file) => file.endsWith('.json'))) {
  ajv.addSchema(JSON.parse(readFileSync(join('schemas', name), 'utf8')), name);
}

const components = [
  ['base/communication.json', 'base.json'],
  ...readdirSync('connections').flatMap((name) => [
    [`connections/${name}/communication.json`, 'api.json'],
    [`connections/${name}/parameters.json`, 'parameters.json'],
  ]),
  ...readdirSync('modules').flatMap((name) => [
    [`modules/${name}/communication.json`, 'api.json'],
    [`modules/${name}/parameters.json`, 'parameters.json'],
    [`modules/${name}/interface.json`, 'parameters.json'],
  ]),
];

let failures = 0;
for (const [file, schema] of components) {
  const validate = ajv.getSchema(schema);
  if (!validate) throw new Error(`Missing editor schema: ${schema}`);
  if (!validate(JSON.parse(readFileSync(file, 'utf8')))) {
    failures += 1;
    console.error(`${file}: ${ajv.errorsText(validate.errors, { separator: '; ' })}`);
  }
}
console.log(`Editor schemas: ${components.length} component sections, ${failures} invalid.`);
console.log('IML execution, app metadata and remote connection bindings require Make runtime QA.');
process.exitCode = failures === 0 ? 0 : 1;
