import React, { useEffect, useState } from 'react';
import { zones } from './zones.js';

export default function CuratorialEditor() {
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/curation', { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('無法讀取策展文字');
      return response.json();
    }).then(setForm).catch(error => { if (error.name !== 'AbortError') setMessage(error.message); });
    return () => controller.abort();
  }, []);
  function updateColumn(index, key, value) {
    setForm(current => ({ ...current, columns: current.columns.map((col, i) =>
      i === index ? { ...col, [key]: value } : col) }));
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/curation', { method: 'PUT',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '儲存失敗');
      setForm(result); setMessage('策展文字已儲存，重新進入展廳即可看到更新。');
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <section className="curation-editor admin-card">
    <details>
      <summary>展覽總說與中央介紹柱</summary>
      {message && <p role="status" className="admin-message">{message}</p>}
      {form && <form className="admin-form" onSubmit={save}>
        <fieldset><legend>入口展覽總說</legend>
          <label>標題<input required maxLength={60} value={form.overviewTitle}
            onChange={e => setForm({ ...form, overviewTitle: e.target.value })} /></label>
          <label>總說內文（依序呈現於左牆、後牆、右牆）<textarea maxLength={12000} rows={10} value={form.overviewText}
            onChange={e => setForm({ ...form, overviewText: e.target.value })} /></label>
        </fieldset>
        {form.columns.map((col, index) => <fieldset key={zones[index]}><legend>{zones[index]}中央介紹柱</legend>
          <label>標題<input required maxLength={60} value={col.title}
            onChange={e => updateColumn(index, 'title', e.target.value)} /></label>
          <label>介紹內文（依序呈現於柱子前、右、後、左四面）<textarea maxLength={1200} rows={5} value={col.text}
            onChange={e => updateColumn(index, 'text', e.target.value)} /></label>
        </fieldset>)}
        <button type="submit" disabled={busy}>儲存策展文字</button>
      </form>}
    </details>
  </section>;
}
