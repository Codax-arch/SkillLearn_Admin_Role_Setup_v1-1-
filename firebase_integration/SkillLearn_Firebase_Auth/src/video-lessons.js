/* SkillLearn free/local video library for development.
 * Video and caption files stay in this browser's IndexedDB; no hosting service is used.
 * This is NOT a security boundary: production uploads and roles must be enforced by a trusted backend.
 */
(function () {
  'use strict';
  const DB_NAME = 'skilllearn-local-video-library';
  const DB_VERSION = 1;
  const STORE = 'assets';
  const objectUrls = new Set();
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('This browser does not support IndexedDB.'));
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'key' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open local video library.'));
    });
  }
  async function withStore(mode, action) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      let request;
      try { request = action(store); } catch (error) { db.close(); reject(error); return; }
      tx.oncomplete = () => { db.close(); resolve(request ? request.result : undefined); };
      tx.onerror = tx.onabort = () => { const error = tx.error || (request && request.error) || new Error('Local video storage failed.'); db.close(); reject(error); };
    });
  }
  function rememberUrl(blob) {
    if (!blob) return '';
    const url = URL.createObjectURL(blob); objectUrls.add(url); return url;
  }
  function keyFor(course, lesson) {
    const slug = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `${slug(course)}:${slug(lesson)}`;
  }
  async function save(record) { return withStore('readwrite', store => store.put(record)); }
  async function remove(key) { return withStore('readwrite', store => store.delete(key)); }
  async function list() { return withStore('readonly', store => store.getAll()); }
  async function get(key) {
    const record = await withStore('readonly', store => store.get(key));
    if (!record || !record.published) return null;
    const videoUrl = rememberUrl(record.videoBlob);
    const captionUrl = record.captionBlob ? rememberUrl(record.captionBlob) : '';
    return {
      videoUrl,
      mimeType: record.videoType || record.videoBlob?.type || 'video/mp4',
      captions: captionUrl ? [{ src: captionUrl, srclang: record.captionLanguage || 'en', label: record.captionLabel || 'Captions', default: true }] : [],
      downloadApproved: record.downloadApproved === true,
      downloadUrl: record.downloadApproved === true ? videoUrl : '',
      videoNotes: record.videoNotes || '',
      localAsset: true,
      title: record.title || record.lessonTitle
    };
  }
  window.SkillLearnLocalVideos = { keyFor, save, remove, list, get };
  window.SKILLEARN_VIDEO_LESSONS = window.SKILLEARN_VIDEO_LESSONS || {};
  window.addEventListener('pagehide', () => { objectUrls.forEach(url => URL.revokeObjectURL(url)); objectUrls.clear(); });
})();
