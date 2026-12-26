import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Compiler } from 'inkjs/full';

const inkPath = resolve('src/data/dialogues/opening.ink');
const outPath = resolve('src/data/dialogues/opening.json');

const source = readFileSync(inkPath, 'utf-8');
const compiler = new Compiler(source, {
  errorHandler: (message, errorType) => {
    console.error(`[Ink ${errorType}] ${message}`);
  },
});

const story = compiler.Compile();
const json = story.ToJson();
if (!json) {
  throw new Error('Failed to compile opening.ink to JSON.');
}

writeFileSync(outPath, json, 'utf-8');
console.log(`Compiled ${inkPath} -> ${outPath} (${json.length} bytes)`);
