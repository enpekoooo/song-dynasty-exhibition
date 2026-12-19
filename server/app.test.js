import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, copyFileSync, readdirSync, unlinkSync, rmdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp, root } from './app.js';

test('original SQLite data and exhibit CRUD with image upload', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'song-gallery-test-'));
  const dbPath = path.join(dir, 'test.db');
  const uploads = path.join(dir, 'uploads');
  copyFileSync(path.join(root, 'exhibition.db'), dbPath);
  const { app, close } = createApp({ dbPath, uploadDir: uploads });
  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2QAAAAASUVORK5CYII=', 'base64');
  try {
    const original = await (await fetch(base + '/api/exhibits')).json();
    assert.ok(Array.isArray(original));
    for (const item of original) assert.equal((await fetch(base + '/api/exhibits/' + item.id)).status, 200);
    const form = new FormData();
    for (const [key, value] of Object.entries({
      title: '測試展品', creator: '', creationYear: '宋', zone: '第一展區－起源與脈絡',
      slotOrder: '2', description: '測試解說'
    })) form.append(key, value);
    form.append('imageFile', new Blob([png], { type: 'image/png' }), 'test.png');
    form.append('imageFile2', new Blob([png], { type: 'image/png' }), 'second.png');
    const created = await fetch(base + '/api/exhibits', { method: 'POST', body: form });
    assert.equal(created.status, 201);
    const item = await created.json();
    assert.equal(item.creator, '');
    assert.match(item.imagePath, /^\/uploads\//);
    assert.match(item.imagePath2, /^\/uploads\//);
    assert.deepEqual(Buffer.from(await (await fetch(base + item.imagePath2)).arrayBuffer()), png);
    assert.deepEqual(Buffer.from(await (await fetch(base + item.imagePath)).arrayBuffer()), png);
    const edit = new FormData();
    for (const key of ['title','creator','creationYear','zone','slotOrder','description']) edit.append(key, String(item[key]));
    edit.set('title', '已修改');
    const updated = await fetch(base + '/api/exhibits/' + item.id, { method: 'PUT', body: edit });
    assert.equal(updated.status, 200);
    const result = await updated.json();
    assert.equal(result.title, '已修改');
    assert.equal(result.imagePath, item.imagePath);
    assert.equal(result.imagePath2, item.imagePath2);
    edit.append('clearImage2', 'true');
    const cleared = await (await fetch(base + '/api/exhibits/' + item.id, { method: 'PUT', body: edit })).json();
    assert.equal(cleared.imagePath2, '');
    assert.equal((await fetch(base + '/api/exhibits/' + item.id, { method: 'DELETE' })).status, 204);
    assert.equal((await fetch(base + '/api/exhibits/' + item.id)).status, 404);
    assert.deepEqual(await (await fetch(base + '/api/exhibits')).json(), original);
    const curation = await (await fetch(base + '/api/curation')).json();
    curation.overviewTitle = '測試總說';
    curation.overviewText = '宋代飲食文化。'.repeat(200);
    curation.columns[1].text = '更新酒器介紹';
    const put = body => fetch(base + '/api/curation', { method: 'PUT',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal((await put(curation)).status, 200);
    assert.deepEqual(await (await fetch(base + '/api/curation')).json(), curation);
    assert.equal((await put({ ...curation, columns: [] })).status, 400);
  } finally {
    await new Promise(resolve => server.close(resolve));
    close();
    for (const name of readdirSync(uploads)) unlinkSync(path.join(uploads, name));
    rmdirSync(uploads);
    unlinkSync(dbPath);
    rmdirSync(dir);
  }
});
