// Teacher-selected files, served with the game; no third-party player or account.
const VIDEOS = /*VIDEO_DATA*/;
const VIDEO_KEY = 'din-rotasi-videos-v1';
let videoGrade = 'all', selectedVideoId = VIDEOS[0]?.id || null, activeVideo = null;
let videoProgress = readVideoProgress();

function readVideoProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(VIDEO_KEY));
    const result = {};
    for (const video of VIDEOS) {
      const item = raw?.[video.id];
      if (item && Number.isFinite(item.time) && item.time >= 0) {
        result[video.id] = {time: Math.min(item.time, video.duration), completed: item.completed === true};
      }
    }
    return result;
  } catch { return {}; }
}

function videoTime(seconds) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}

function saveVideoPosition(player, completed = false) {
  if (!player || !Number.isFinite(player.currentTime)) return;
  const id = player.dataset.videoId;
  const video = VIDEOS.find(item => item.id === id);
  if (!video) return;
  videoProgress[id] = {
    time: completed ? 0 : Math.min(Math.max(0, player.currentTime), video.duration),
    completed: completed || videoProgress[id]?.completed === true
  };
  try { localStorage.setItem(VIDEO_KEY, JSON.stringify(videoProgress)); } catch { /* Playback works without storage. */ }
}

function releaseVideoPlayer() {
  if (!activeVideo) return;
  const player = activeVideo;
  activeVideo = null;
  // With preload="none", leaving an unopened video must not erase its saved position.
  if (player.readyState > 0) saveVideoPosition(player, player.ended);
  player.pause();
  player.removeAttribute('src');
  player.load();
}

function videoHomeCard() {
  if (!VIDEOS.length) return '';
  return `<button class="video-home-card" data-action="videos"><span class="video-home-icon">${icon('play')}</span><span><small>KONU VİDEOLARI</small><strong>Önce izle, sonra soru çöz.</strong><span>${VIDEOS.length} video · Kendi hızında tekrar</span></span><span class="video-home-arrow">${icon('arrow')}</span></button>`;
}

function showVideos(id = null) {
  releaseVideoPlayer();
  stopTimer(); game = null; matching = null; page = 'videos';
  if (id && VIDEOS.some(video => video.id === id)) selectedVideoId = id;
  const visible = VIDEOS.filter(video => videoGrade === 'all' || String(video.grade) === videoGrade);
  const selected = visible.find(video => video.id === selectedVideoId) || visible[0];
  selectedVideoId = selected?.id || null;
  const saved = selected ? videoProgress[selected.id] : null;
  setView(`${introduction('İzle, sonra pekiştir.', 'Konu anlatımını izle, ardından ilgili soru turuyla tekrar et.', 'KONU VİDEOLARI', `${VIDEOS.length} VİDEO`)}
    <div class="grade-filters video-filters" role="group" aria-label="Video sınıfı">${[['all','Tüm videolar'],['9','9. sınıf'],['10','10. sınıf']].map(([grade,label]) => `<button class="filter ${videoGrade === grade ? 'active' : ''}" data-action="video-grade" data-grade="${grade}" aria-pressed="${videoGrade === grade}">${label}</button>`).join('')}</div>
    ${selected ? `<div class="video-layout"><section class="panel video-player-panel" aria-labelledby="video-title"><div class="video-heading"><span class="topic-tag">${selected.grade}. sınıf · ${selected.unit}. ünite</span><span>${esc(selected.program)} · ${videoTime(selected.duration)}</span></div><h2 id="video-title">${esc(selected.title)}</h2><p class="video-description">${esc(selected.description)}</p>
      <video id="lesson-video" data-video-id="${esc(selected.id)}" src="${esc(selected.src)}" poster="${esc(selected.poster)}" controls playsinline preload="none" aria-label="${esc(selected.title)} konu anlatımı"><a href="${esc(selected.src)}">Videoyu aç</a></video>
      <p id="video-error" class="notice hidden" role="status">Video açılamadı. İnternet bağlantını kontrol edip tekrar deneyebilir veya <a href="${esc(selected.src)}" target="_blank" rel="noopener">videoyu ayrı açabilirsin ↗</a>.</p>
      <div class="video-controls"><p id="video-status" role="status">${saved?.completed ? 'Bu videoyu tamamladın. Dilersen yeniden izleyebilirsin.' : saved?.time >= 5 ? `Oynattığında ${videoTime(saved.time)} noktasından devam eder.` : 'Hazır olduğunda oynat. İstediğin yerde durdurup tekrar edebilirsin.'}</p><label for="video-speed">İzleme hızı<select id="video-speed">${[0.75,1,1.25,1.5,2].map(rate => `<option value="${rate}" ${rate === 1 ? 'selected' : ''}>${String(rate).replace('.', ',')}×</option>`).join('')}</select></label></div>
      <section class="video-practice"><div><p class="eyebrow">ŞİMDİ SIRA SENDE</p><h3>İzlediklerini sorularla pekiştir.</h3><p>Videodaki konularla ilişkili TYT soru turları:</p></div><div class="video-practice-actions">${selected.relatedTopics.map(topicBy).filter(Boolean).map(topic => `<button class="secondary" data-action="video-practice" data-topic="${topic.id}">${esc(topic.title)} soruları ${icon('arrow')}</button>`).join('')}</div></section>
    </section><aside class="video-library" aria-label="Video listesi"><div class="list-heading"><strong>Video kütüphanesi</strong><span>${visible.length} video</span></div>${visible.map(video => `<button class="panel video-list-item ${video.id === selected.id ? 'selected' : ''}" data-action="watch-video" data-id="${esc(video.id)}" aria-pressed="${video.id === selected.id}"><span class="video-thumbnail"><img src="${esc(video.poster)}" alt="" loading="lazy"><span>${videoTime(video.duration)}</span></span><span class="video-list-copy"><small>${video.grade}. sınıf · ${video.unit}. ünite</small><strong>${esc(video.title)}</strong><span>${video.id === selected.id ? 'Seçili video' : 'Videoyu aç'}${videoProgress[video.id]?.completed ? ' · Tamamlandı' : ''}</span></span></button>`).join('')}<p class="video-library-note">Videoları izlemek için üyelik gerekmez. Kaldığın yer bu tarayıcıda saklanır.</p></aside></div>` : `<section class="panel empty"><h2>Bu sınıf için henüz video eklenmedi.</h2><p>Mevcut konu anlatımlarına video listesinden ulaşabilirsin.</p><button class="secondary" data-action="video-grade" data-grade="all">Tüm videolara dön ${icon('arrow')}</button></section>`}`, true);
  if (selected) attachVideoPlayer(selected);
}

function attachVideoPlayer(video) {
  const player = $('lesson-video');
  if (!player) return;
  activeVideo = player;
  let lastSaved = 0;
  player.addEventListener('loadedmetadata', () => {
    const saved = videoProgress[video.id];
    if (saved && !saved.completed && saved.time >= 5 && Number.isFinite(player.duration)) {
      player.currentTime = Math.min(saved.time, Math.max(0, player.duration - 2));
    }
  }, {once: true});
  player.addEventListener('timeupdate', () => {
    if (activeVideo === player && Date.now() - lastSaved >= 5000) { saveVideoPosition(player); lastSaved = Date.now(); }
  });
  player.addEventListener('pause', () => { if (activeVideo === player && player.readyState > 0) saveVideoPosition(player, player.ended); });
  player.addEventListener('ended', () => {
    if (activeVideo !== player) return;
    saveVideoPosition(player, true);
    $('video-status').textContent = 'Video tamamlandı. Şimdi ilgili soru turuna geçebilirsin.';
  });
  player.addEventListener('error', () => { if (activeVideo === player) $('video-error').classList.remove('hidden'); });
}

document.addEventListener('change', event => {
  if (event.target.id === 'video-speed' && activeVideo) {
    const speed = Number(event.target.value);
    if ([0.75, 1, 1.25, 1.5, 2].includes(speed)) activeVideo.playbackRate = speed;
  }
});
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  if (button.dataset.action === 'watch-video') showVideos(button.dataset.id);
  if (button.dataset.action === 'video-grade' && ['all', '9', '10'].includes(button.dataset.grade)) {
    videoGrade = button.dataset.grade; showVideos();
  }
  if (button.dataset.action === 'video-practice' && topicBy(button.dataset.topic)) startGame('learn', button.dataset.topic);
});
window.addEventListener('pagehide', () => { if (activeVideo?.readyState > 0) saveVideoPosition(activeVideo, activeVideo.ended); });
