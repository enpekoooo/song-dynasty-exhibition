import React, { useEffect, useState } from 'react';

import { zones, displayZone } from './zones.js';
import CuratorialEditor from './CuratorialEditor.jsx';
const blank = () => ({ title: '', creator: '', creationYear: '', zone: zones[0], slotOrder: 1, description: '' });

async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || '操作失敗，請稍後重試');
  }
  return response.status === 204 ? null : response.json();
}

export default function Admin() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [file, setFile] = useState(null);
  const [file2, setFile2] = useState(null);
  const [clearImage2, setClearImage2] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('');
  const refresh = async () => setItems(await request('/api/exhibits'));
  useEffect(() => { refresh().catch(error => setMessage(error.message)); }, []);
  function reset() {
    setEditing(null); setForm(blank()); setFile(null); setFile2(null); setClearImage2(false); setFileKey(key => key + 1);
  }
  function edit(item) {
    setEditing(item.id);
    setForm({ ...blank(), ...item, zone: displayZone(item.zone) });
    setFile(null); setFileKey(key => key + 1); setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const data = new FormData();
      for (const key of Object.keys(blank())) data.append(key, form[key] ?? '');
      if ([file, file2].some(f => f && f.size > 20 * 1024 * 1024)) throw new Error('每張圖片上限為 20 MB');
      if (file) data.append('imageFile', file);
      if (file2) data.append('imageFile2', file2);
      if (clearImage2 && !file2) data.append('clearImage2', 'true');
      await request(editing ? '/api/exhibits/' + editing : '/api/exhibits', {
        method: editing ? 'PUT' : 'POST', body: data
      });
      setMessage(editing ? '展品已更新' : '展品已新增');
      reset(); await refresh();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  async function remove(item) {
    if (!window.confirm('確定刪除「' + item.title + '」嗎？')) return;
    setBusy(true); setMessage('');
    try {
      await request('/api/exhibits/' + item.id, { method: 'DELETE' });
      if (editing === item.id) reset();
      await refresh(); setMessage('展品已刪除');
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  return <div className="admin-page">
    <header className="admin-header">
      <div><p className="admin-eyebrow">澄懷 · 宋韻典藏</p><h1>策展後台管理</h1></div>
      <a href="/">返回 3D 展廳 ↗</a>
    </header>
    <CuratorialEditor />
    <main className="admin-grid">
      <section className="admin-card">
        <h2>{editing ? '修改展品' : '新增展品'}</h2>
        {message && <p className="admin-message" role="status">{message}</p>}
        <form onSubmit={save} className="admin-form">
          <label>展品名稱<input name="title" value={form.title} onChange={change} required maxLength={255} /></label>
          <label>作者（選填）<input name="creator" value={form.creator} onChange={change} maxLength={255} /></label>
          <label>創作年份／材質<input name="creationYear" value={form.creationYear || ''} onChange={change} maxLength={255} /></label>
          <label>展區<select name="zone" value={form.zone} onChange={change}>
            {!zones.includes(form.zone) && <option>{form.zone}</option>}
            {zones.map(zone => <option key={zone}>{zone}</option>)}
          </select></label>
          <label>展位編號<input name="slotOrder" type="number" min="1" max="50" required value={form.slotOrder ?? 1} onChange={change} /></label>
          <label>第一張圖片（主圖，每張上限 20 MB） {editing && '（留空保留原圖）'}
            <input key={fileKey} type="file" accept="image/jpeg,image/png,image/webp,image/gif" required={!editing} onChange={e => setFile(e.target.files[0] || null)} />
          </label>
          <label>第二張圖片（選填，每張上限 20 MB）
            <input key={'second-' + fileKey} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => setFile2(e.target.files[0] || null)} />
          </label>
          {editing && form.imagePath2 && <label><span><input type="checkbox" checked={clearImage2} onChange={e => setClearImage2(e.target.checked)} /> 移除原有第二張圖片</span></label>}
          <label>展品解說<textarea name="description" rows="7" value={form.description || ''} onChange={change} /></label>
          <button disabled={busy} type="submit">{editing ? '儲存修改' : '新增並上架'}</button>
          {editing && <button type="button" className="secondary" onClick={reset}>取消修改</button>}
        </form>
      </section>
      <section className="admin-card">
        <h2>館藏與展位</h2>
        <p>目前共 {items.length} 件。修改展區與展位請選擇「修改」。</p>
        <input className="admin-search" placeholder="搜尋名稱或作者" value={filter} onChange={e => setFilter(e.target.value)} />
        <div className="admin-list">
          {items.filter(item => ((item.title || '') + (item.creator || '')).toLowerCase().includes(filter.toLowerCase())).map(item =>
            <article className="admin-item" key={item.id}>
              <img src={item.imagePath} alt="" />
              <div><h3>{item.title}</h3><p>{[item.creator, item.creationYear].filter(Boolean).join(' · ')}</p><p>{displayZone(item.zone)} · #{item.slotOrder}</p></div>
              <div className="admin-buttons">
                <button disabled={busy} onClick={() => edit(item)}>修改</button>
                <button disabled={busy} className="secondary" onClick={() => remove(item)}>刪除</button>
              </div>
            </article>
          )}
          {!items.length && <p>尚無展品，請從表單新增。</p>}
        </div>
      </section>
    </main>
  </div>;
}
