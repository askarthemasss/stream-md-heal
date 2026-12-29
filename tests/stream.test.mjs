import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createMarkdownHealStream } from '../dist/index.mjs';

const require = createRequire(import.meta.url);

async function collectMarkdownPreviews(chunks, transform) {
  const source = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
  const previews = [];
  for await (const preview of source.pipeThrough(transform)) previews.push(preview);
  return previews;
}

test('Web TransformStream emits full previews and heals raw prefixes', async () => {
  const previews = await collectMarkdownPreviews(
    ['Hello **wo', 'rld**!', '\nRun `npm', ' test`'],
    createMarkdownHealStream(),
  );
  assert.deepEqual(previews, [
    'Hello **wo**',
    'Hello **world**!',
    'Hello **world**!\nRun `npm`',
    'Hello **world**!\nRun `npm test`',
  ]);
});

test('Web TransformStream supports custom healers and independent streams', async () => {
  const uppercase = { name: 'uppercase', description: 'Uppercase', heal: (text) => text.toUpperCase() };
  assert.deepEqual(await collectMarkdownPreviews(['a', 'b'], createMarkdownHealStream([uppercase])), ['A', 'AB']);
  assert.deepEqual(await collectMarkdownPreviews(['x'], createMarkdownHealStream([])), ['x']);
  assert.deepEqual(await collectMarkdownPreviews([], createMarkdownHealStream()), []);
});

test('Web TransformStream is available from the CJS build', async () => {
  const cjs = require('../dist/index.cjs');
  assert.deepEqual(await collectMarkdownPreviews(['**foo', '**'], cjs.createMarkdownHealStream()), ['**foo**', '**foo**']);
});
