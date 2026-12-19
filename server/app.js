import express from 'express';
import multer from 'multer';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdirSync, writeFileSync, unlinkSync, existsSync, copyFileSync, cpSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultCuration } from '../src/curation.js';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const columns = 'id, title, creator, creation_year AS creationYear, zone, slot_order AS slotOrder, description, image_path AS imagePath, image_path_2 AS imagePath2';
const zones = ['第一展區－起源與脈絡', '第二展區－工藝與技法', '第三展區－當代對話'];
zones.push('第一展間－食器', '第二展間－酒器', '第三展間－茶器');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024, files: 2, fields: 8 } });

function imageExtension(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return '.jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return '.png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return '.webp';
  if (buffer.length >= 6 && ['GIF87a','GIF89a'].includes(buffer.toString('ascii', 0, 6))) return '.gif';
  return null;
}

export function createApp({ dbPath, uploadDir, production = false, adminPassword = process.env.ADMIN_PASSWORD } = {}) {
  const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : root;
  mkdirSync(dataDir, { recursive: true });
  // Seed a new persistent volume once. Existing hosted data is retained on redeploy.
  if (!dbPath && dataDir !== root && !existsSync(path.join(dataDir, 'exhibition.db')) && existsSync(path.join(root, 'exhibition.db')))
    copyFileSync(path.join(root, 'exhibition.db'), path.join(dataDir, 'exhibition.db'));
  if (!uploadDir && dataDir !== root && !existsSync(path.join(dataDir, 'uploads')) && existsSync(path.join(root, 'uploads')))
    cpSync(path.join(root, 'uploads'), path.join(dataDir, 'uploads'), { recursive: true });
  dbPath ||= path.join(dataDir, 'exhibition.db');
  uploadDir ||= path.join(dataDir, 'uploads');
  mkdirSync(uploadDir, { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS exhibits (
      id integer primary key, creation_year varchar(255), creator varchar(255),
      description TEXT, image_path varchar(255), title varchar(255), zone varchar(255), slot_order integer
    );
    CREATE TABLE IF NOT EXISTS curation_settings (
      id integer primary key CHECK (id = 1), content TEXT NOT NULL
    );`);
  if (!db.prepare('PRAGMA table_info(exhibits)').all().some(column => column.name === 'image_path_2'))
    db.exec('ALTER TABLE exhibits ADD COLUMN image_path_2 TEXT');
  const all = db.prepare(`SELECT ${columns} FROM exhibits ORDER BY zone, slot_order, id`);
  const one = db.prepare(`SELECT ${columns} FROM exhibits WHERE id = ?`);
  const insert = db.prepare('INSERT INTO exhibits (title, creator, creation_year, zone, slot_order, description, image_path, image_path_2) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const update = db.prepare('UPDATE exhibits SET title=?, creator=?, creation_year=?, zone=?, slot_order=?, description=?, image_path=?, image_path_2=? WHERE id=?');
  const remove = db.prepare('DELETE FROM exhibits WHERE id=?');
  const app = express();
  app.disable('x-powered-by');
  const readOnly = production && !!process.env.PORT && !process.env.DATA_DIR;
  if (readOnly) app.use((req, res, next) => {
    if (req.path === '/admin' || (req.path.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)))
      return res.status(403).json({ error: '免費展示模式為唯讀，請在本機策展後重新部署。' });
    next();
  });
  if (production && process.env.PORT && !readOnly && !adminPassword)
    throw new Error('Hosted production requires ADMIN_PASSWORD');
  if (adminPassword) {
    const expected = Buffer.from('admin:' + adminPassword);
    app.use((req, res, next) => {
      const protectedRoute = req.path === '/admin' || (req.path.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method));
      if (!protectedRoute) return next();
      const header = req.get('authorization') || '';
      const supplied = header.startsWith('Basic ') ? Buffer.from(header.slice(6), 'base64') : Buffer.alloc(0);
      if (supplied.length === expected.length && timingSafeEqual(supplied, expected)) return next();
      res.set('WWW-Authenticate', 'Basic realm="Gallery admin", charset="UTF-8"');
      return res.status(401).json({ error: '請登入策展後台' });
    });
  }
  app.use(express.json({ limit: '128kb' }));
  app.use('/uploads', express.static(uploadDir, { dotfiles: 'deny', setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff') }));
  const readCuration = db.prepare('SELECT content FROM curation_settings WHERE id = 1');
  const saveCuration = db.prepare('INSERT INTO curation_settings (id, content) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET content=excluded.content');
  app.get('/api/curation', (_req, res) => {
    const saved = readCuration.get();
    res.json(saved ? JSON.parse(saved.content) : defaultCuration);
  });
  app.put('/api/curation', (req, res) => {
    const body = req.body || {};
    const valid = (value, max, required = false) => typeof value === 'string'
      && value.length <= max && (!required || value.trim().length > 0);
    if (!valid(body.overviewTitle, 60, true) || !valid(body.overviewText, 12000)
      || !Array.isArray(body.columns) || body.columns.length !== 3
      || body.columns.some(col => !col || !valid(col.title, 60, true) || !valid(col.text, 1200))) {
      return res.status(400).json({ error: '請填寫總說及介紹柱標題，標題上限 60 字，總說上限 12000 字，介紹柱上限 1200 字' });
    }
    const content = { overviewTitle: body.overviewTitle.trim(), overviewText: body.overviewText.trim(),
      columns: body.columns.map(col => ({ title: col.title.trim(), text: col.text.trim() })) };
    saveCuration.run(JSON.stringify(content));
    res.json(content);
  });
  app.get('/api/exhibits', (_req, res) => res.json(all.all()));
  app.get('/api/exhibits/:id', (req, res) => {
    const item = /^\d+$/.test(req.params.id) && one.get(Number(req.params.id));
    return item ? res.json(item) : res.status(404).json({ error: '找不到展品' });
  });

  function save(req, res, editing) {
    const id = Number(req.params.id);
    const existing = editing && /^\d+$/.test(req.params.id) ? one.get(id) : null;
    if (editing && !existing) return res.status(404).json({ error: '找不到展品' });
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const creator = String(body.creator || '').trim();
    const creationYear = String(body.creationYear || '').trim();
    const zone = String(body.zone || '').trim();
    const description = String(body.description || '');
    const slot = Number(body.slotOrder);
    if (!title || !zone || title.length > 255 || creator.length > 255 || creationYear.length > 255 ||
        (!zones.includes(zone) && zone !== existing?.zone) || !Number.isInteger(slot) || slot < 1 || slot > 50) {
      return res.status(400).json({ error: '請填寫名稱、展區及 1–50 的展位編號' });
    }
    let imagePath = existing?.imagePath || '';
    let imagePath2 = req.body?.clearImage2 === 'true' ? '' : existing?.imagePath2 || '';
    const files = req.files || {};
    const incoming = [files.imageFile?.[0], files.imageFile2?.[0]];
    const extensions = incoming.map(file => file ? imageExtension(file.buffer) : null);
    if (incoming.some((file, i) => file && !extensions[i]))
      return res.status(400).json({ error: '圖片格式須為 JPG、PNG、WebP 或 GIF' });
    if (!imagePath && !incoming[0]) return res.status(400).json({ error: '新增展品時請上傳第一張圖片' });
    const savedPaths = [];
    try {
      incoming.forEach((file, i) => {
        if (!file) return;
        const name = randomUUID() + extensions[i];
        const destination = path.join(uploadDir, name);
        writeFileSync(destination, file.buffer, { flag: 'wx' });
        savedPaths.push(destination);
        if (i === 0) imagePath = '/uploads/' + name;
        else imagePath2 = '/uploads/' + name;
      });
      const values = [title, creator, creationYear, zone, slot, description, imagePath, imagePath2];
      let resultId = id;
      if (editing) update.run(...values, id);
      else resultId = Number(insert.run(...values).lastInsertRowid);
      return res.status(editing ? 200 : 201).json(one.get(resultId));
    } catch (error) {
      for (const savedPath of savedPaths) if (existsSync(savedPath)) unlinkSync(savedPath);
      throw error;
    }
  }
  app.post('/api/exhibits', upload.fields([{ name: 'imageFile', maxCount: 1 }, { name: 'imageFile2', maxCount: 1 }]), (req, res) => save(req, res, false));
  app.put('/api/exhibits/:id', upload.fields([{ name: 'imageFile', maxCount: 1 }, { name: 'imageFile2', maxCount: 1 }]), (req, res) => save(req, res, true));
  app.delete('/api/exhibits/:id', (req, res) => {
    if (!/^\d+$/.test(req.params.id) || !remove.run(Number(req.params.id)).changes)
      return res.status(404).json({ error: '找不到展品' });
    // Keep uploaded originals so that other records and backups remain usable.
    res.status(204).end();
  });
  if (production) {
    const dist = path.join(root, 'dist');
    app.use(express.static(dist));
    app.get(['/', '/admin'], (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API 路由不存在' }));
  app.use((error, _req, res, _next) => {
    if (error instanceof multer.MulterError) return res.status(400).json({ error: '上傳失敗，每個展位最多兩張，每張上限為 20 MB' });
    console.error(error);
    res.status(500).json({ error: '伺服器處理失敗' });
  });
  return { app, close: () => db.close() };
}
