import React, { useMemo, useState } from 'react';
import { displayZone, galleryCapacities, zones } from '../zones.js';

const shortNames = ['食器', '酒器', '茶器'];

export default function GalleryDirectory({ rows, actions }) {
  const [selected, setSelected] = useState(0);
  const [query, setQuery] = useState('');
  const groups = useMemo(() => {
    const result = zones.map(() => []);
    for (const item of rows) {
      const index = zones.indexOf(displayZone(item.zone));
      result[index < 0 ? 0 : index].push(item);
    }
    for (const group of result) group.sort((a, b) => (a.slotOrder || 0) - (b.slotOrder || 0) || a.id - b.id);
    return result;
  }, [rows]);
  const needle = query.trim().toLocaleLowerCase();
  const visible = groups[selected].filter(item =>
    [item.title, item.creator].some(value => (value || '').toLocaleLowerCase().includes(needle)));

  function selectZone(index) {
    setSelected(index);
    setQuery('');
  }

  return <div id="blocker" className="directory-overlay">
    <section className="gallery-directory" role="dialog" aria-modal="true" aria-labelledby="directoryTitle">
      <nav className="directory-sidebar" aria-label="展區分類">
        <h2>展區</h2>
        {zones.map((zone, index) => <button type="button" key={zone}
          className={selected === index ? 'zone-choice selected' : 'zone-choice'}
          aria-pressed={selected === index} onClick={() => selectZone(index)}>
          <span className={'zone-icon zone-color-' + index} aria-hidden="true" />
          <span>{zone}</span>
          <small>{groups[index].length}</small>
        </button>)}
      </nav>
      <div className="directory-content">
        <header className="directory-header">
          <div className="directory-eyebrow">宋代的飲食</div>
          <h1 id="directoryTitle">{shortNames[selected]}</h1>
          <p>{groups[selected].length} 件展品 · 規劃 {galleryCapacities[selected]} 個展位</p>
          <input type="search" value={query} onChange={event => setQuery(event.target.value)}
            placeholder="搜尋展品名稱或作者" aria-label="搜尋此展區展品" />
        </header>
        <div className="directory-entries">
          {visible.length ? visible.map(item => <article className="directory-entry" key={item.id}>
            {item.imagePath && <img src={item.imagePath} alt="" />}
            <div className="entry-info">
              <h2>{item.title}</h2>
              <p>{[item.creator, item.creationYear].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="entry-actions">
              <button type="button" onClick={() => actions.current?.openExhibitDetail(item.id)}>鑑賞</button>
              <button type="button" className="go-to" onClick={() => actions.current?.teleportToExhibit(item.id)}>前往</button>
            </div>
          </article>) : <p className="directory-empty">{needle ? '找不到符合搜尋的展品。' : '此展區尚無已上架展品。'}</p>}
        </div>
        <footer className="directory-footer">
          <a href="/admin">策展後台</a>
          <button id="startBtn" type="button" onClick={() => actions.current?.teleportToZone(selected)}>
            進入{shortNames[selected]}展間
          </button>
        </footer>
      </div>
    </section>
  </div>;
}
