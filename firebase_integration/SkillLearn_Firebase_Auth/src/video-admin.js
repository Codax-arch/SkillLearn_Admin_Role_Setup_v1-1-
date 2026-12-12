(function () {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const form = $('#localVideoForm');
  const status = $('#videoAdminStatus');
  const list = $('#localVideoAssets');
  const course = $('#videoCourse');
  const lesson = $('#videoLesson');
  const videoFile = $('#videoFile');
  const captionFile = $('#captionFile');
  const downloadApproved = $('#downloadApproved');
  const publishVideo = $('#publishVideo');
  const maxBytes = 800 * 1024 * 1024;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function showStatus(message, error = false) {
    status.hidden = false; status.textContent = message;
    status.style.background = error ? 'rgba(190,60,60,.12)' : 'rgba(40,150,100,.1)';
  }
  function validVideo(file) {
    if (!file) return 'Choose a video file first.';
    const allowed = ['video/mp4','video/webm','video/ogg'];
    if (!allowed.includes(file.type) && !/\.(mp4|webm|ogv|ogg)$/i.test(file.name)) return 'Use an MP4, WebM or Ogg video file.';
    if (file.size > maxBytes) return 'This free local prototype supports files up to 800 MB. Choose a smaller test video.';
    return '';
  }
  async function refreshList() {
    try {
      const records = await window.SkillLearnLocalVideos.list();
      if (!records.length) { list.innerHTML = '<div class="local-empty">No local videos yet. Add a small test video above to try the lesson player.</div>'; return; }
      records.sort((a,b) => String(a.courseName).localeCompare(String(b.courseName)) || String(a.lessonTitle).localeCompare(String(b.lessonTitle)));
      list.innerHTML = records.map(record => `<article class="local-asset-row"><div><strong>${esc(record.lessonTitle)}</strong><p>${esc(record.courseName)} · ${esc(record.videoName || 'Video file')} · ${record.published ? 'Published locally' : 'Draft'} · ${record.downloadApproved ? 'Downloads approved' : 'Downloads blocked'}</p><span class="local-badge">${record.published ? 'PUBLISHED' : 'DRAFT'}</span></div><button class="btn btn-ghost" type="button" data-delete-video="${esc(record.key)}"><i class="fa-solid fa-trash"></i> Remove</button></article>`).join('');
      list.querySelectorAll('[data-delete-video]').forEach(button => button.addEventListener('click', async () => {
        if (!window.confirm('Remove this video from this browser? Keep your original file if you may need it again.')) return;
        try { await window.SkillLearnLocalVideos.remove(button.dataset.deleteVideo); await refreshList(); showStatus('Local video removed.'); }
        catch (error) { showStatus(error.message || 'Could not remove this video.', true); }
      }));
    } catch (error) { list.innerHTML = '<div class="local-empty">Local storage could not be opened. Try a current browser and run SkillLearn from localhost or a local development server.</div>'; }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const file = videoFile.files[0];
    const problem = validVideo(file);
    if (problem) { showStatus(problem, true); return; }
    if (captionFile.files[0] && !/\.vtt$/i.test(captionFile.files[0].name)) { showStatus('Captions must be a WebVTT (.vtt) file.', true); return; }
    const courseName = course.value.trim();
    const lessonTitle = lesson.value.trim();
    if (!courseName || !lessonTitle) { showStatus('Choose a course and enter the exact lesson title.', true); return; }
    const key = window.SkillLearnLocalVideos.keyFor(courseName, lessonTitle);
    try {
      await window.SkillLearnLocalVideos.save({
        key, courseName, lessonTitle, videoBlob: file, videoName: file.name, videoType: file.type || 'video/mp4',
        captionBlob: captionFile.files[0] || null, captionLanguage: ($('#captionLanguage').value.trim() || 'en'),
        captionLabel: ($('#captionLabel').value.trim() || 'Captions'),
        videoNotes: ($('#videoOnlyNotes').value || '').trim(),
        downloadApproved: downloadApproved.checked,
        published: publishVideo.checked, updatedAt: new Date().toISOString()
      });
      showStatus(publishVideo.checked ? 'Saved and published locally. Open this course in Video mode to test playback.' : 'Saved as a local draft. It will not play until you publish it.');
      await refreshList();
    } catch (error) {
      showStatus(error.message || 'Could not save this file. Check available browser storage and try a smaller test video.', true);
    }
  });
  $('#clearVideoForm').addEventListener('click', () => { form.reset(); $('#captionLanguage').value = 'en'; $('#captionLabel').value = 'English'; status.hidden = true; });
  refreshList();
})();
