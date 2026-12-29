import test from 'node:test';
import assert from 'node:assert/strict';
import { interpret } from '../public/commands.js';
test('Flow local command routing', () => {
  for (const [text, task] of [
    ['PDF ke Word', 'word'],
    ['Word ke PDF', 'pdf'],
    ['foto jadi PDF A4', 'photos'],
    ['kirim ke HP', 'transfer'],
    ['kompres jadi 2 MB', 'compress'],
    ['Gabung PDF jadi 2 MB', 'merge'],
    ['jadikan ZIP', 'zip'],
    ['ganti nama file', 'rename'],
    ['counter Fanny', 'ml'],
    ['remaster lagu', 'studio'],
    ['https://instagram.com/p/test', 'extractor'],
    ['belum dikenal', undefined],
  ])
    assert.equal(interpret(text).task, task, text);
  assert.equal(interpret('gabungkan jadi 1,5 MB').size, 1.5);
  assert.ok(interpret('pdf ke word editable').edit);
});
