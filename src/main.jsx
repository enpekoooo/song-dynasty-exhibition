import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import GalleryShell from './gallery/GalleryShell.jsx';
import { mountGallery } from './gallery/gallery.js';
import { mountMagnifier } from './gallery/magnifier.js';
import Admin from './Admin.jsx';
import './styles/main.css';
import './styles/base.css';
import './styles/song-gallery.css';
import './styles/admin.css';
import './styles/glass.css';
import './styles/directory.css';

async function getGalleryData(signal) {
  const [exhibits, curation] = await Promise.all([
    fetch('/api/exhibits', { signal }), fetch('/api/curation', { signal })
  ]);
  if (!exhibits.ok || !curation.ok) throw new Error('無法讀取展廳資料');
  return { rows: await exhibits.json(), curation: await curation.json() };
}

function Gallery({ rows, curation }) {
  const actions = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let gallery, stopMagnifier;
    try {
      gallery = mountGallery(rows, THREE, PointerLockControls, curation);
      actions.current = gallery;
      stopMagnifier = mountMagnifier();
    } catch (err) {
      console.error(err);
      setError('無法啟動 3D 展廳，請確認瀏覽器支援 WebGL。');
    }
    return () => {
      actions.current = null;
      stopMagnifier?.();
      gallery?.dispose();
    };
  }, [rows, curation]);
  return <>
    <GalleryShell actions={actions} rows={rows} />
    {error && <div className="gallery-error" role="alert">{error} <a href="/admin">前往管理後台</a></div>}
  </>;
}

function GalleryPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getGalleryData(controller.signal).then(setData).catch(err => {
      if (err.name !== 'AbortError') setError(err.message);
    });
    return () => controller.abort();
  }, [attempt]);
  if (error) return <div className="page-message" role="alert">{error} <button onClick={() => { setError(''); setAttempt(attempt + 1); }}>重試</button></div>;
  if (!data) return <div className="page-message">正在載入典藏展廳…</div>;
  return <Gallery rows={data.rows} curation={data.curation} />;
}

createRoot(document.getElementById('root')).render(
  window.location.pathname === '/admin' ? <Admin /> : <GalleryPage />
);
