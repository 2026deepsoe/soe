// ============ STATE ============
const state = {
  stream: null,
  facingMode: 'environment',
  mode: 'photo', // 'photo' | 'video'
  mediaRecorder: null,
  recordedChunks: [],
  recordingStartTime: 0,
  recordingInterval: null,
  logoDataUrl: null,
  address: '',
  showDatetime: true,
  logoSize: 48,
  currentBlob: null,
  currentType: null,
  isRecording: false,
};

// ============ ELEMENTS ============
const $ = (id) => document.getElementById(id);
const video = $('video');
const loading = $('loading');
const errorMsg = $('errorMsg');
const errorText = $('errorText');
const shutterBtn = $('shutterBtn');
const switchBtn = $('switchBtn');
const modeBtn = $('modeBtn');
const modeIcon = $('modeIcon');
const modeLabel = $('modeLabel');
const recIndicator = $('recIndicator');
const recTime = $('recTime');
const settingsBtn = $('settingsBtn');
const settingsModal = $('settingsModal');
const closeSettings = $('closeSettings');
const saveSettings = $('saveSettings');
const logoInput = $('logoInput');
const logoThumb = $('logoThumb');
const removeLogo = $('removeLogo');
const addressInput = $('addressInput');
const getLocationBtn = $('getLocationBtn');
const clearAddress = $('clearAddress');
const logoSize = $('logoSize');
const sizeLabel = $('sizeLabel');
const toggleDatetime = $('toggleDatetime');
const logoPreview = $('logoPreview');
const logoImg = $('logoImg');
const addressPreview = $('addressPreview');
const datetimePreview = $('datetimePreview');
const previewModal = $('previewModal');
const previewContent = $('previewContent');
const closePreview = $('closePreview');
const downloadBtn = $('downloadBtn');
const shareBtn = $('shareBtn');
const toast = $('toast');

// ============ INIT ============
function loadSettings() {
  const saved = JSON.parse(localStorage.getItem('cameraStampSettings') || '{}');
  state.logoDataUrl = saved.logoDataUrl || null;
  state.address = saved.address || '';
  state.showDatetime = saved.showDatetime !== false;
  state.logoSize = saved.logoSize || 48;
  
  addressInput.value = state.address;
  logoSize.value = state.logoSize;
  sizeLabel.textContent = state.logoSize + 'px';
  
  if (state.logoDataUrl) {
    logoImg.src = state.logoDataUrl;
    logoPreview.classList.remove('hidden');
    logoPreview.style.width = state.logoSize + 'px';
    logoPreview.style.height = state.logoSize + 'px';
    logoThumb.innerHTML = `<img src="${state.logoDataUrl}" class="w-full h-full object-contain p-1">`;
    removeLogo.classList.remove('hidden');
  }
  
  updateStampPreview();
  updateDatetimeToggle();
}

function saveSettingsToStorage() {
  localStorage.setItem('cameraStampSettings', JSON.stringify({
    logoDataUrl: state.logoDataUrl,
    address: state.address,
    showDatetime: state.showDatetime,
    logoSize: state.logoSize,
  }));
}

function updateStampPreview() {
  if (state.address) {
    addressPreview.textContent = state.address;
  } else {
    addressPreview.textContent = 'Alamat belum diatur';
  }
  updateDateTime();
}

function updateDateTime() {
  if (!state.showDatetime) {
    datetimePreview.style.display = 'none';
    return;
  }
  datetimePreview.style.display = 'block';
  const now = new Date();
  datetimePreview.textContent = now.toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function updateDatetimeToggle() {
  if (state.showDatetime) {
    toggleDatetime.classList.remove('bg-white/20');
    toggleDatetime.classList.add('bg-primary');
    toggleDatetime.querySelector('span').classList.remove('left-0.5');
    toggleDatetime.querySelector('span').classList.add('right-0.5');
  } else {
    toggleDatetime.classList.remove('bg-primary');
    toggleDatetime.classList.add('bg-white/20');
    toggleDatetime.querySelector('span').classList.remove('right-0.5');
    toggleDatetime.querySelector('span').classList.add('left-0.5');
  }
}

// ============ CAMERA ============
async function startCamera() {
  loading.classList.remove('hidden');
  errorMsg.classList.add('hidden');
  
  try {
    if (state.stream) {
      state.stream.getTracks().forEach(t => t.stop());
    }
    
    const constraints = {
      video: {
        facingMode: state.facingMode,
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
      audio: state.mode === 'video',
    };
    
    state.stream = await navigator.mediaDevices.getUserMedia(constraints);
    video.srcObject = state.stream;
    await video.play();
    loading.classList.add('hidden');
  } catch (err) {
    console.error('Camera error:', err);
    loading.classList.add('hidden');
    errorMsg.classList.remove('hidden');
    if (err.name === 'NotAllowedError') {
      errorText.textContent = 'Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser.';
    } else if (err.name === 'NotFoundError') {
      errorText.textContent = 'Kamera tidak ditemukan.';
    } else {
      errorText.textContent = 'Error: ' + err.message;
    }
  }
}

// ============ STAMP DRAWING ============
async function drawStampOnCanvas(ctx, width, height) {
  const padding = Math.round(width * 0.03);
  const baseFontSize = Math.max(14, Math.round(width * 0.022));
  const addressFontSize = Math.max(14, Math.round(width * 0.024));
  const dateFontSize = Math.max(11, Math.round(width * 0.018));
  const logoSize = state.logoSize * (width / 500);
  
  // Calculate positions (bottom-left)
  const logoX = padding;
  const logoY = height - padding - logoSize;
  
  let textStartX = padding;
  
  // Draw logo
  if (state.logoDataUrl) {
    try {
      const img = await loadImage(state.logoDataUrl);
      // Draw rounded background
      const bgPadding = logoSize * 0.15;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, logoX - bgPadding, logoY - bgPadding, logoSize + bgPadding*2, logoSize + bgPadding*2, logoSize * 0.15);
      ctx.fill();
      ctx.restore();
      
      // Draw logo (contain)
      const ratio = Math.min(logoSize / img.width, logoSize / img.height);
      const drawW = img.width * ratio;
      const drawH = img.height * ratio;
      const drawX = logoX + (logoSize - drawW) / 2;
      const drawY = logoY + (logoSize - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      
      textStartX = logoX + logoSize + padding * 0.6;
    } catch (e) {
      console.error('Logo draw error:', e);
    }
  }
  
  // Draw text background
  if (state.address || state.showDatetime) {
    const textLines = [];
    if (state.address) textLines.push({ text: state.address, size: addressFontSize, weight: 'bold', color: '#ffffff' });
    if (state.showDatetime) {
      const now = new Date();
      textLines.push({
        text: now.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        size: dateFontSize, weight: 'normal', color: '#e5e7eb'
      });
    }
    
    // Measure max width
    ctx.save();
    let maxTextW = 0;
    let totalH = 0;
    textLines.forEach(line => {
      ctx.font = `${line.weight} ${line.size}px Inter, sans-serif`;
      const w = ctx.measureText(line.text).width;
      if (w > maxTextW) maxTextW = w;
      totalH += line.size * 1.3;
    });
    
    const bgX = textStartX - padding * 0.4;
    const bgY = height - padding - totalH - padding * 0.4;
    const bgW = Math.min(maxTextW + padding * 0.8, width - bgX - padding);
    const bgH = totalH + padding * 0.8;
    
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    roundRect(ctx, bgX, bgY, bgW, bgH, 8);
    ctx.fill();
    ctx.restore();
    
    // Draw text
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    let currentY = bgY + padding * 0.4;
    textLines.forEach(line => {
      ctx.font = `${line.weight} ${line.size}px Inter, sans-serif`;
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, textStartX, currentY, bgW - padding * 0.8);
      currentY += line.size * 1.3;
    });
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// ============ TAKE PHOTO ============
async function takePhoto() {
  if (!video.videoWidth) return;
  
  shutterBtn.disabled = true;
  
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  
  // Draw video
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  
  // Draw stamp
  await drawStampOnCanvas(ctx, canvas.width, canvas.height);
  
  // Convert to blob
  canvas.toBlob((blob) => {
    state.currentBlob = blob;
    state.currentType = 'photo';
    showPreview(blob, 'image');
    shutterBtn.disabled = false;
  }, 'image/jpeg', 0.92);
}

// ============ RECORD VIDEO ============
function startRecording() {
  if (!state.stream) return;
  
  state.recordedChunks = [];
  state.recordingStartTime = Date.now();
  
  const mimeTypes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  let mimeType = '';
  for (const m of mimeTypes) {
    if (MediaRecorder.isTypeSupported(m)) { mimeType = m; break; }
  }
  
  try {
    state.mediaRecorder = new MediaRecorder(state.stream, { mimeType });
  } catch (e) {
    toastMsg('Browser tidak mendukung rekaman video');
    return;
  }
  
  state.mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) state.recordedChunks.push(e.data);
  };
  
  state.mediaRecorder.onstop = async () => {
    const blob = new Blob(state.recordedChunks, { type: mimeType });
    await processVideoWithStamp(blob);
  };
  
  state.mediaRecorder.start(1000);
  state.isRecording = true;
  
  recIndicator.classList.remove('hidden');
  shutterBtn.classList.remove('bg-white');
  shutterBtn.classList.add('bg-red-500');
  shutterBtn.innerHTML = '<div class="w-8 h-8 rounded-md bg-white"></div>';
  
  state.recordingInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - state.recordingStartTime) / 1000);
    const min = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const sec = String(elapsed % 60).padStart(2, '0');
    recTime.textContent = `${min}:${sec}`;
  }, 500);
}

function stopRecording() {
  if (!state.mediaRecorder || state.mediaRecorder.state === 'inactive') return;
  state.mediaRecorder.stop();
  state.isRecording = false;
  
  clearInterval(state.recordingInterval);
  recIndicator.classList.add('hidden');
  shutterBtn.classList.add('bg-white');
  shutterBtn.classList.remove('bg-red-500');
  shutterBtn.innerHTML = '<div class="w-16 h-16 rounded-full border-4 border-dark/20"></div>';
}

// Process video: draw stamp overlay on video frames
async function processVideoWithStamp(videoBlob) {
  toastMsg('Memproses video...');
  
  const url = URL.createObjectURL(videoBlob);
  const tempVideo = document.createElement('video');
  tempVideo.src = url;
  tempVideo.muted = true;
  tempVideo.playsInline = true;
  
  await new Promise(res => { tempVideo.onloadedmetadata = res; });
  
  const canvas = document.createElement('canvas');
  canvas.width = tempVideo.videoWidth;
  canvas.height = tempVideo.videoHeight;
  const ctx = canvas.getContext('2d');
  
  // Draw first frame + stamp for static preview
  ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
  await drawStampOnCanvas(ctx, canvas.width, canvas.height);
  
  // Create stream from canvas
  const canvasStream = canvas.captureStream(30);
  
  // Add audio from original video
  try {
    const audioCtx = new AudioContext();
    const source = audioCtx.createMediaElementSource(tempVideo);
    const dest = audioCtx.createMediaStreamDestination();
    source.connect(dest);
    dest.stream.getAudioTracks().forEach(t => canvasStream.addTrack(t));
    tempVideo.play();
  } catch (e) {
    console.warn('Audio merge failed:', e);
  }
  
  // Record canvas stream
  const mimeTypes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  let mimeType = mimeTypes.find(m => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  
  const recorder = new MediaRecorder(canvasStream, { mimeType });
  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
  
  const done = new Promise(res => { recorder.onstop = res; });
  
  recorder.start(100);
  tempVideo.currentTime = 0;
  await tempVideo.play();
  
  const drawLoop = () => {
    if (tempVideo.paused || tempVideo.ended) return;
    ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
    drawStampOnCanvas(ctx, canvas.width, canvas.height);
    requestAnimationFrame(drawLoop);
  };
  drawLoop();
  
  await new Promise(res => { tempVideo.onended = res; });
  recorder.stop();
  await done;
  
  URL.revokeObjectURL(url);
  
  const finalBlob = new Blob(chunks, { type: mimeType });
  state.currentBlob = finalBlob;
  state.currentType = 'video';
  showPreview(finalBlob, 'video');
}

// ============ PREVIEW ============
function showPreview(blob, type) {
  const url = URL.createObjectURL(blob);
  previewContent.innerHTML = '';
  
  if (type === 'image') {
    const img = document.createElement('img');
    img.src = url;
    img.className = 'max-w-full max-h-[70vh] rounded-xl object-contain';
    previewContent.appendChild(img);
  } else {
    const vid = document.createElement('video');
    vid.src = url;
    vid.controls = true;
    vid.autoplay = true;
    vid.loop = true;
    vid.className = 'max-w-full max-h-[70vh] rounded-xl';
    previewContent.appendChild(vid);
  }
  
  previewModal.classList.remove('hidden');
}

// ============ DOWNLOAD & SHARE ============
function downloadMedia() {
  if (!state.currentBlob) return;
  const ext = state.currentType === 'photo' ? 'jpg' : 'webm';
  const filename = `camera-stamp-${Date.now()}.${ext}`;
  const url = URL.createObjectURL(state.currentBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toastMsg('Berhasil didownload!');
}

async function shareMedia() {
  if (!state.currentBlob) return;
  const ext = state.currentType === 'photo' ? 'jpg' : 'webm';
  const file = new File([state.currentBlob], `camera-stamp.${ext}`, { type: state.currentBlob.type });
  
  if (navigator.share && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Camera Stamp' });
    } catch (e) {
      if (e.name !== 'AbortError') toastMsg('Gagal share');
    }
  } else {
    toastMsg('Share tidak didukung, gunakan Download');
  }
}

// ============ TOAST ============
function toastMsg(msg) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 2500);
}

// ============ EVENT LISTENERS ============
shutterBtn.addEventListener('click', () => {
  if (state.mode === 'photo') {
    takePhoto();
  } else {
    if (state.isRecording) stopRecording();
    else startRecording();
  }
});

switchBtn.addEventListener('click', () => {
  state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
  startCamera();
});

modeBtn.addEventListener('click', () => {
  if (state.isRecording) return;
  state.mode = state.mode === 'photo' ? 'video' : 'photo';
  if (state.mode === 'video') {
    modeIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>';
    modeLabel.textContent = 'Mode Video • Tap untuk rekam';
    modeBtn.classList.add('bg-red-500/30');
    startCamera();
  } else {
    modeIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>';
    modeLabel.textContent = 'Tap tombol kanan untuk mode video';
    modeBtn.classList.remove('bg-red-500/30');
    startCamera();
  }
});

// Settings
settingsBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
closeSettings.addEventListener('click', () => settingsModal.classList.add('hidden'));

logoInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      // Resize logo to max 256px
      const maxSize = 256;
      let w = img.width, h = img.height;
      if (w > maxSize || h > maxSize) {
        const ratio = Math.min(maxSize / w, maxSize / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      state.logoDataUrl = c.toDataURL('image/png');
      
      logoThumb.innerHTML = `<img src="${state.logoDataUrl}" class="w-full h-full object-contain p-1">`;
      removeLogo.classList.remove('hidden');
      logoImg.src = state.logoDataUrl;
      logoPreview.classList.remove('hidden');
      toastMsg('Logo ditambahkan');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

removeLogo.addEventListener('click', () => {
  state.logoDataUrl = null;
  logoPreview.classList.add('hidden');
  logoThumb.innerHTML = '<span class="text-2xl opacity-50">🖼️</span>';
  removeLogo.classList.add('hidden');
  logoInput.value = '';
});

getLocationBtn.addEventListener('click', () => {
  if (!navigator.geolocation) return toastMsg('Geolocation tidak didukung');
  getLocationBtn.textContent = 'Mencari...';
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const { latitude, longitude } = pos.coords;
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`);
        const data = await res.json();
        addressInput.value = data.display_name || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
      } catch (e) {
        addressInput.value = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
      }
      getLocationBtn.innerHTML = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg> Lokasi Saya';
    },
    () => {
      toastMsg('Gagal mendapatkan lokasi');
      getLocationBtn.innerHTML = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg> Lokasi Saya';
    }
  );
});

clearAddress.addEventListener('click', () => { addressInput.value = ''; });

logoSize.addEventListener('input', (e) => {
  sizeLabel.textContent = e.target.value + 'px';
});

toggleDatetime.addEventListener('click', () => {
  state.showDatetime = !state.showDatetime;
  updateDatetimeToggle();
});

saveSettings.addEventListener('click', () => {
  state.address = addressInput.value.trim();
  state.logoSize = parseInt(logoSize.value);
  saveSettingsToStorage();
  updateStampPreview();
  
  logoPreview.style.width = state.logoSize + 'px';
  logoPreview.style.height = state.logoSize + 'px';
  
  settingsModal.classList.add('hidden');
  toastMsg('Pengaturan disimpan!');
});

// Preview
closePreview.addEventListener('click', () => {
  previewModal.classList.add('hidden');
  previewContent.innerHTML = '';
  if (state.currentBlob) URL.revokeObjectURL(URL.createObjectURL(state.currentBlob));
});
downloadBtn.addEventListener('click', downloadMedia);
shareBtn.addEventListener('click', shareMedia);

// Update datetime every 30s
setInterval(updateDateTime, 30000);

// ============ START ============
loadSettings();
startCamera();