/*
  PulsePlay
  - Loads media from library.json
  - Supports audio and video playback
  - Works on GitHub Pages with no backend
*/

const state = {
  library: null,
  currentType: 'audio',
  currentIndex: 0,
  filteredAudio: [],
  filteredVideo: [],
  repeat: false,
  shuffle: false,
  currentMedia: null,
};

const elements = {
  mediaStage: document.getElementById('mediaStage'),
  audioGrid: document.getElementById('audioGrid'),
  videoGrid: document.getElementById('videoGrid'),
  audioCount: document.getElementById('audioCount'),
  videoCount: document.getElementById('videoCount'),
  searchInput: document.getElementById('searchInput'),
  statusMessage: document.getElementById('statusMessage'),
  currentTitle: document.getElementById('currentTitle'),
  currentDescription: document.getElementById('currentDescription'),
  playerThumb: document.getElementById('playerThumb'),
  playerTypeLabel: document.getElementById('playerTypeLabel'),
  playerTitle: document.getElementById('playerTitle'),
  playerDescription: document.getElementById('playerDescription'),
  audioPlayer: document.getElementById('audioPlayer'),
  videoPlayer: document.getElementById('videoPlayer'),
  playBtn: document.getElementById('playBtn'),
  prevBtn: document.getElementById('prevBtn'),
  nextBtn: document.getElementById('nextBtn'),
  repeatBtn: document.getElementById('repeatBtn'),
  shuffleBtn: document.getElementById('shuffleBtn'),
  fullscreenBtn: document.getElementById('fullscreenBtn'),
  progressBar: document.getElementById('progressBar'),
  volumeBar: document.getElementById('volumeBar'),
  timeLabel: document.getElementById('timeLabel'),
  volumeLabel: document.getElementById('volumeLabel'),
};

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

function setStatus(message, isError = false) {
  elements.statusMessage.textContent = message;
  elements.statusMessage.style.background = isError
    ? 'rgba(248, 113, 113, 0.12)'
    : 'rgba(34, 211, 238, 0.12)';
}

function safeThumbnail(item) {
  return item.thumbnail && item.thumbnail.trim() ? item.thumbnail : 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80';
}

function createCard(item, type, index) {
  const card = document.createElement('article');
  card.className = `media-card ${state.currentType === type && state.currentIndex === index ? 'active' : ''}`;
  card.innerHTML = `
    <img src="${safeThumbnail(item)}" alt="${item.title}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80';" />
    <div>
      <h4>${item.title}</h4>
      <p>${item.description || 'No description provided.'}</p>
    </div>
    <span class="badge">${type === 'audio' ? 'Audio' : 'Video'}</span>
  `;

  card.addEventListener('click', () => playMedia(type, index));
  return card;
}

function renderLibrary() {
  if (!state.library) return;

  const audioItems = state.library.audio || [];
  const videoItems = state.library.video || [];

  state.filteredAudio = audioItems.filter(item => matchesSearch(item));
  state.filteredVideo = videoItems.filter(item => matchesSearch(item));

  elements.audioGrid.innerHTML = '';
  elements.videoGrid.innerHTML = '';

  elements.audioCount.textContent = `${state.filteredAudio.length} tracks`;
  elements.videoCount.textContent = `${state.filteredVideo.length} videos`;

  state.filteredAudio.forEach((item, index) => elements.audioGrid.appendChild(createCard(item, 'audio', index)));
  state.filteredVideo.forEach((item, index) => elements.videoGrid.appendChild(createCard(item, 'video', index)));
}

function matchesSearch(item) {
  const term = elements.searchInput.value.trim().toLowerCase();
  if (!term) return true;
  return `${item.title} ${item.description || ''}`.toLowerCase().includes(term);
}

function updateCurrentLabel(item, type) {
  elements.currentTitle.textContent = item?.title || 'Select a track or video';
  elements.currentDescription.textContent = item?.description || 'Your library loads directly from library.json.';
  elements.playerTitle.textContent = item?.title || 'Choose something to play';
  elements.playerDescription.textContent = item?.description || 'The player updates automatically from your JSON library.';
  elements.playerTypeLabel.textContent = type === 'audio' ? 'Audio' : 'Video';
  if (item?.thumbnail) elements.playerThumb.src = item.thumbnail;
}

function pauseCurrentMedia() {
  elements.audioPlayer.pause();
  elements.videoPlayer.pause();
  elements.playBtn.textContent = '▶';
}

function playMedia(type, index) {
  const list = type === 'audio' ? state.filteredAudio : state.filteredVideo;
  if (!list.length) return;

  const item = list[index];
  if (!item || !item.file) {
    setStatus('This media file is unavailable.', true);
    return;
  }

  pauseCurrentMedia();
  state.currentType = type;
  state.currentIndex = index;
  state.currentMedia = item;

  updateCurrentLabel(item, type);
  renderLibrary();

  if (type === 'audio') {
    elements.mediaStage.classList.remove('video-mode');
    elements.playerThumb.style.display = 'block';
    elements.audioPlayer.style.display = 'block';
    elements.videoPlayer.style.display = 'none';
    elements.audioPlayer.src = item.file;
    elements.audioPlayer.load();
    elements.audioPlayer.play().catch(() => setStatus('Playback was blocked. Click play again.', true));
    elements.playBtn.textContent = '❚❚';
  } else {
    elements.mediaStage.classList.add('video-mode');
    elements.playerThumb.style.display = 'none';
    elements.audioPlayer.style.display = 'none';
    elements.videoPlayer.style.display = 'block';
    elements.videoPlayer.src = item.file;
    elements.videoPlayer.load();
    elements.videoPlayer.play().catch(() => setStatus('Video playback was blocked. Click play again.', true));
    elements.playBtn.textContent = '❚❚';
  }

  setStatus(`Now playing: ${item.title}`, false);
}

function toggleFullscreen() {
  const video = elements.videoPlayer;
  if (!video || !video.src) return;

  if (!document.fullscreenElement) {
    video.requestFullscreen().catch(() => setStatus('Fullscreen is not available for this browser.', true));
  } else {
    document.exitFullscreen();
  }
}

function togglePlayback() {
  const player = state.currentType === 'audio' ? elements.audioPlayer : elements.videoPlayer;
  if (!player.src) return;

  if (player.paused) {
    player.play().catch(() => setStatus('Playback failed. Try another file.', true));
    elements.playBtn.textContent = '❚❚';
  } else {
    player.pause();
    elements.playBtn.textContent = '▶';
  }
}

function nextMedia() {
  const list = state.currentType === 'audio' ? state.filteredAudio : state.filteredVideo;
  if (!list.length) return;

  let nextIndex = state.currentIndex + 1;
  if (state.shuffle) {
    nextIndex = Math.floor(Math.random() * list.length);
  } else if (nextIndex >= list.length) {
    nextIndex = 0;
  }

  playMedia(state.currentType, nextIndex);
}

function prevMedia() {
  const list = state.currentType === 'audio' ? state.filteredAudio : state.filteredVideo;
  if (!list.length) return;

  let prevIndex = state.currentIndex - 1;
  if (state.shuffle) {
    prevIndex = Math.floor(Math.random() * list.length);
  } else if (prevIndex < 0) {
    prevIndex = list.length - 1;
  }

  playMedia(state.currentType, prevIndex);
}

function updateTimeUI() {
  const player = state.currentType === 'audio' ? elements.audioPlayer : elements.videoPlayer;
  const duration = player.duration || 0;
  const currentTime = player.currentTime || 0;
  elements.timeLabel.textContent = `${formatTime(currentTime)} / ${formatTime(duration)}`;
  elements.progressBar.max = String(duration || 100);
  elements.progressBar.value = String(currentTime || 0);
}

function handleRepeatToggle() {
  state.repeat = !state.repeat;
  elements.repeatBtn.style.background = state.repeat ? 'rgba(74, 222, 128, 0.14)' : 'rgba(15, 23, 42, 0.88)';
  setStatus(state.repeat ? 'Repeat enabled.' : 'Repeat disabled.');
}

function handleShuffleToggle() {
  state.shuffle = !state.shuffle;
  elements.shuffleBtn.style.background = state.shuffle ? 'rgba(34, 211, 238, 0.14)' : 'rgba(15, 23, 42, 0.88)';
  setStatus(state.shuffle ? 'Shuffle enabled.' : 'Shuffle disabled.');
}

function attachEvents() {
  elements.playBtn.addEventListener('click', togglePlayback);
  elements.fullscreenBtn.addEventListener('click', toggleFullscreen);
  elements.prevBtn.addEventListener('click', prevMedia);
  elements.nextBtn.addEventListener('click', nextMedia);
  elements.repeatBtn.addEventListener('click', handleRepeatToggle);
  elements.shuffleBtn.addEventListener('click', handleShuffleToggle);
  elements.progressBar.addEventListener('input', (event) => {
    const player = state.currentType === 'audio' ? elements.audioPlayer : elements.videoPlayer;
    player.currentTime = Number(event.target.value);
  });
  elements.volumeBar.addEventListener('input', (event) => {
    const value = Number(event.target.value);
    elements.audioPlayer.volume = value;
    elements.videoPlayer.volume = value;
    elements.volumeLabel.textContent = `${Math.round(value * 100)}%`;
  });
  elements.searchInput.addEventListener('input', renderLibrary);

  elements.audioPlayer.addEventListener('timeupdate', updateTimeUI);
  elements.videoPlayer.addEventListener('timeupdate', updateTimeUI);
  elements.audioPlayer.addEventListener('loadedmetadata', updateTimeUI);
  elements.videoPlayer.addEventListener('loadedmetadata', updateTimeUI);
  elements.audioPlayer.addEventListener('ended', () => {
    if (state.repeat) {
      elements.audioPlayer.currentTime = 0;
      elements.audioPlayer.play();
    } else {
      nextMedia();
    }
  });
  elements.videoPlayer.addEventListener('ended', () => {
    if (state.repeat) {
      elements.videoPlayer.currentTime = 0;
      elements.videoPlayer.play();
    } else {
      nextMedia();
    }
  });

  document.querySelectorAll('.nav-tab').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      setStatus(`Viewing ${button.dataset.view} library.`);
    });
  });
}

async function loadLibrary() {
  setStatus('Loading library…');
  try {
    const response = await fetch('library.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    state.library = data;
    renderLibrary();
    setStatus('Library loaded successfully.');
  } catch (error) {
    console.error(error);
    setStatus('Could not load library.json. Make sure it exists and is valid JSON.', true);
    elements.audioGrid.innerHTML = '<p class="subtle">Library failed to load.</p>';
    elements.videoGrid.innerHTML = '<p class="subtle">Library failed to load.</p>';
  }
}

attachEvents();
loadLibrary();
