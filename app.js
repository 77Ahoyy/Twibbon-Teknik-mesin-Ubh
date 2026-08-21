/**
 * Himpunan Masyarakat Mahasiswa Jurusan Teknik Mesin, Universitas Bung Hatta
 * Aplikasi Pemasang Foto Twibbon PKKMB 2026
 * Web Created by KIFLI (Instagram: @zalkii.syhrll6)
 * Mobile Optimized for Android & iPhone
 */

(function () {
  'use strict';

  // --- Constants & Config ---
  const OFFICIAL_GEAR_CENTER = { x: 573, y: 560, radius: 262 };
  const BASE_WIDTH = 819;
  const BASE_HEIGHT = 1024;
  const MOVE_STEP = 14; // pixels per step

  // --- State Management ---
  const state = {
    theme: localStorage.getItem('twibbon_theme') || 'dark',
    twibbonImg: null,
    userImg: null,
    twibbonSrc: 'assets/twibbon_transparent.png',
    
    // User Photo Transform State
    photo: {
      x: OFFICIAL_GEAR_CENTER.x,
      y: OFFICIAL_GEAR_CENTER.y,
      scale: 1.0,
      baseScale: 1.0,
      rotation: 0, // in degrees
      flipH: 1,    // 1 or -1
      flipV: 1,    // 1 or -1
    },

    // Pending Photo for Mobile Confirmation Modal
    pendingFile: null,

    // Export Options
    exportFormat: 'png',
    exportScale: 2,
    currentExportBlob: null,
    currentExportFilename: ''
  };

  // --- DOM Elements ---
  const canvas = document.getElementById('twibbonCanvas');
  const ctx = canvas.getContext('2d');

  // Sliders & Value Displays
  const zoomSlider = document.getElementById('zoomSlider');
  const zoomValue = document.getElementById('zoomValue');
  const rotateSlider = document.getElementById('rotateSlider');
  const rotateValue = document.getElementById('rotateValue');

  // Inputs
  const userPhotoInput = document.getElementById('userPhotoInput');
  const captionName = document.getElementById('captionName');
  const captionAddress = document.getElementById('captionAddress');
  const captionMotivation = document.getElementById('captionMotivation');
  const captionTextArea = document.getElementById('captionTextArea');

  // Buttons
  const btnSamplePhoto = document.getElementById('btnSamplePhoto');
  const btnCenterPhoto = document.getElementById('btnCenterPhoto');
  const btnFitCircle = document.getElementById('btnFitCircle');
  const btnFlipH = document.getElementById('btnFlipH');
  const btnZoomMinus = document.getElementById('btnZoomMinus');
  const btnZoomPlus = document.getElementById('btnZoomPlus');
  const btnRotateReset = document.getElementById('btnRotateReset');
  const btnRotate90 = document.getElementById('btnRotate90');
  const btnCopyCaption = document.getElementById('btnCopyCaption');
  const btnCopyImage = document.getElementById('copyImageBtn');
  const downloadTwibbonBtn = document.getElementById('downloadTwibbonBtn');
  const exportFormatSelect = document.getElementById('exportFormatSelect');
  const exportScaleSelect = document.getElementById('exportScaleSelect');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const helpModalBtn = document.getElementById('helpModalBtn');
  const helpModal = document.getElementById('helpModal');
  const btnCloseHelpModal = document.getElementById('btnCloseHelpModal');
  const btnDismissHelp = document.getElementById('btnDismissHelp');
  const toastContainer = document.getElementById('toastContainer');

  // D-Pad Directional Buttons
  const btnMoveUp = document.getElementById('btnMoveUp');
  const btnMoveDown = document.getElementById('btnMoveDown');
  const btnMoveLeft = document.getElementById('btnMoveLeft');
  const btnMoveRight = document.getElementById('btnMoveRight');

  // Canvas Float Buttons
  const canvasZoomInBtn = document.getElementById('canvasZoomInBtn');
  const canvasZoomOutBtn = document.getElementById('canvasZoomOutBtn');
  const canvasCenterBtn = document.getElementById('canvasCenterBtn');
  const canvasRotateLeftBtn = document.getElementById('canvasRotateLeftBtn');
  const canvasRotateRightBtn = document.getElementById('canvasRotateRightBtn');
  const canvasFlipHBtn = document.getElementById('canvasFlipHBtn');

  // Photo Selection Confirmation Modal
  const photoConfirmModal = document.getElementById('photoConfirmModal');
  const photoConfirmPreviewImg = document.getElementById('photoConfirmPreviewImg');
  const photoConfirmFileName = document.getElementById('photoConfirmFileName');
  const btnClosePhotoConfirm = document.getElementById('btnClosePhotoConfirm');
  const btnCancelPhotoConfirm = document.getElementById('btnCancelPhotoConfirm');
  const btnAcceptPhotoConfirm = document.getElementById('btnAcceptPhotoConfirm');

  // Download Modal Elements
  const downloadModal = document.getElementById('downloadModal');
  const btnCloseDownloadModal = document.getElementById('btnCloseDownloadModal');
  const downloadResultImg = document.getElementById('downloadResultImg');
  const btnDirectDownloadLink = document.getElementById('btnDirectDownloadLink');
  const btnShareNative = document.getElementById('btnShareNative');

  // --- Initialization ---
  function init() {
    applyTheme(state.theme);
    setupTabs();
    setupDPadControls();
    setupControls();
    setupModalEvents();
    setupKeyboardControls();
    setupMobileFileInputs();
    updateCaption();

    // Auto-show Help Modal on page entrance so guide is immediately visible
    setTimeout(() => {
      helpModal.classList.add('open');
    }, 300);

    // Load initial twibbon and default sample male student photo
    loadTwibbon(state.twibbonSrc, function () {
      loadSampleStudentPhoto();
    });
  }

  // --- Theme Handler ---
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('twibbon_theme', theme);
  }

  // --- Tab Navigation ---
  function setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
      button.addEventListener('click', () => {
        const targetId = button.getAttribute('data-tab');

        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));

        button.classList.add('active');
        const targetContent = document.getElementById(targetId);
        if (targetContent) {
          targetContent.classList.add('active');
        }
      });
    });
  }

  // --- Load Twibbon Frame ---
  function loadTwibbon(src, callback) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      state.twibbonImg = img;
      canvas.width = img.naturalWidth || BASE_WIDTH;
      canvas.height = img.naturalHeight || BASE_HEIGHT;
      document.getElementById('canvasResolutionBadge').textContent = `${canvas.width} × ${canvas.height} px`;
      renderCanvas();
      if (typeof callback === 'function') callback();
    };
    img.onerror = function () {
      showToast('Gagal memuat bingkai Twibbon.', 'error');
    };
    img.src = src;
  }

  // --- Mobile Friendly File Input Handlers (Shows Confirmation Modal First) ---
  function setupMobileFileInputs() {
    userPhotoInput.addEventListener('change', function () {
      if (this.files && this.files.length > 0) {
        const file = this.files[0];
        state.pendingFile = file;

        // Show photo preview in confirmation modal
        let tempPreviewUrl = null;
        try {
          tempPreviewUrl = URL.createObjectURL(file);
        } catch (e) {
          console.warn('URL.createObjectURL fallback', e);
        }

        if (tempPreviewUrl) {
          photoConfirmPreviewImg.src = tempPreviewUrl;
          photoConfirmFileName.textContent = file.name || 'Foto Mahasiswa Terpilih';
          photoConfirmModal.classList.add('open');
        } else {
          // Fallback FileReader for preview
          const reader = new FileReader();
          reader.onload = function (e) {
            photoConfirmPreviewImg.src = e.target.result;
            photoConfirmFileName.textContent = file.name || 'Foto Mahasiswa Terpilih';
            photoConfirmModal.classList.add('open');
          };
          reader.readAsDataURL(file);
        }
      }
    });

    // Accept Photo (Tombol Centang ✓)
    btnAcceptPhotoConfirm.addEventListener('click', function () {
      if (state.pendingFile) {
        photoConfirmModal.classList.remove('open');
        processAndLoadPhoto(state.pendingFile);
        showToast('✓ Foto berhasil dikonfirmasi dan dipasang!', 'success');
        state.pendingFile = null;
      }
    });

    // Cancel / Pilih Ulang
    btnCancelPhotoConfirm.addEventListener('click', function () {
      photoConfirmModal.classList.remove('open');
      state.pendingFile = null;
      userPhotoInput.value = '';
      setTimeout(() => {
        userPhotoInput.click();
      }, 150);
    });

    btnClosePhotoConfirm.addEventListener('click', function () {
      photoConfirmModal.classList.remove('open');
      state.pendingFile = null;
      userPhotoInput.value = '';
    });
  }

  // --- Process & Load Photo with Safety Limits for Mobile ---
  function processAndLoadPhoto(fileOrUrl) {
    if (!fileOrUrl) return;

    if (typeof fileOrUrl === 'string') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        state.userImg = img;
        fitPhotoToCircle();
        renderCanvas();
      };
      img.onerror = function () {
        showToast('Gagal memuat foto.', 'error');
      };
      img.src = fileOrUrl;
      return;
    }

    const file = fileOrUrl;
    let objectUrl = null;
    try {
      objectUrl = URL.createObjectURL(file);
    } catch (err) {
      console.warn('URL.createObjectURL fallback', err);
    }

    if (objectUrl) {
      const img = new Image();
      img.onload = function () {
        const maxDim = 2560;
        if (img.naturalWidth > maxDim || img.naturalHeight > maxDim) {
          const scale = maxDim / Math.max(img.naturalWidth, img.naturalHeight);
          const offCanvas = document.createElement('canvas');
          offCanvas.width = Math.round(img.naturalWidth * scale);
          offCanvas.height = Math.round(img.naturalHeight * scale);
          const offCtx = offCanvas.getContext('2d');
          offCtx.drawImage(img, 0, 0, offCanvas.width, offCanvas.height);

          const scaledImg = new Image();
          scaledImg.onload = function () {
            state.userImg = scaledImg;
            fitPhotoToCircle();
            renderCanvas();
            URL.revokeObjectURL(objectUrl);
          };
          scaledImg.src = offCanvas.toDataURL('image/jpeg', 0.92);
        } else {
          state.userImg = img;
          fitPhotoToCircle();
          renderCanvas();
        }
      };
      img.onerror = function () {
        fallbackFileReader(file);
      };
      img.src = objectUrl;
    } else {
      fallbackFileReader(file);
    }

    try { userPhotoInput.value = ''; } catch(e) {}
  }

  function fallbackFileReader(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        state.userImg = img;
        fitPhotoToCircle();
        renderCanvas();
      };
      img.onerror = function () {
        showToast('Format foto tidak didukung.', 'error');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function loadSampleStudentPhoto() {
    processAndLoadPhoto('assets/sample_student.jpg');
  }

  // --- Fit & Transform Calculations ---
  function fitPhotoToCircle() {
    if (!state.userImg) return;
    
    const circle = OFFICIAL_GEAR_CENTER;
    state.photo.x = circle.x;
    state.photo.y = circle.y;
    
    const targetSize = circle.radius * 2.18;
    const minDim = Math.min(state.userImg.naturalWidth, state.userImg.naturalHeight);
    state.photo.baseScale = targetSize / minDim;
    state.photo.scale = 1.0;
    state.photo.rotation = 0;
    state.photo.flipH = 1;
    state.photo.flipV = 1;

    updateControlDisplays();
    renderCanvas();
  }

  function centerPhoto() {
    state.photo.x = OFFICIAL_GEAR_CENTER.x;
    state.photo.y = OFFICIAL_GEAR_CENTER.y;
    renderCanvas();
    showToast('Posisi foto dikembalikan ke tengah gear.', 'info');
  }

  function movePhoto(dx, dy) {
    if (!state.userImg) return;
    state.photo.x += dx;
    state.photo.y += dy;
    renderCanvas();
  }

  function updateControlDisplays() {
    const zoomPercent = Math.round(state.photo.scale * 100);
    if (zoomSlider) zoomSlider.value = zoomPercent;
    if (zoomValue) zoomValue.textContent = `${zoomPercent}%`;

    if (rotateSlider) rotateSlider.value = state.photo.rotation;
    if (rotateValue) rotateValue.textContent = `${state.photo.rotation}°`;
  }

  // --- Canvas Rendering Pipeline (Clean Frame & Photo) ---
  function renderCanvas() {
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Render User Photo (Bottom Layer)
    if (state.userImg) {
      ctx.save();

      // Apply Transformations
      ctx.translate(state.photo.x, state.photo.y);
      ctx.rotate((state.photo.rotation * Math.PI) / 180);
      ctx.scale(state.photo.flipH, state.photo.flipV);

      const totalScale = state.photo.baseScale * state.photo.scale;
      const drawWidth = state.userImg.naturalWidth * totalScale;
      const drawHeight = state.userImg.naturalHeight * totalScale;

      ctx.drawImage(state.userImg, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
      ctx.restore();
    }

    // 2. Render Twibbon Frame (Top Layer)
    if (state.twibbonImg) {
      ctx.save();
      ctx.filter = 'none';
      ctx.drawImage(state.twibbonImg, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }

  // --- D-Pad Directional Controls ---
  function setupDPadControls() {
    attachHoldRepeat(btnMoveUp, 0, -MOVE_STEP);
    attachHoldRepeat(btnMoveDown, 0, MOVE_STEP);
    attachHoldRepeat(btnMoveLeft, -MOVE_STEP, 0);
    attachHoldRepeat(btnMoveRight, MOVE_STEP, 0);

    function attachHoldRepeat(buttonElement, dx, dy) {
      if (!buttonElement) return;

      let intervalId = null;
      let timeoutId = null;

      function startMove(e) {
        if (e.cancelable) e.preventDefault();
        buttonElement.classList.add('active');
        movePhoto(dx, dy);

        timeoutId = setTimeout(() => {
          intervalId = setInterval(() => {
            movePhoto(dx, dy);
          }, 50);
        }, 200);
      }

      function stopMove() {
        buttonElement.classList.remove('active');
        clearTimeout(timeoutId);
        clearInterval(intervalId);
      }

      buttonElement.addEventListener('mousedown', startMove);
      buttonElement.addEventListener('mouseup', stopMove);
      buttonElement.addEventListener('mouseleave', stopMove);

      buttonElement.addEventListener('touchstart', startMove, { passive: false });
      buttonElement.addEventListener('touchend', stopMove);
      buttonElement.addEventListener('touchcancel', stopMove);
    }
  }

  // --- Keyboard Arrow Key Shortcuts ---
  function setupKeyboardControls() {
    window.addEventListener('keydown', function (e) {
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        movePhoto(0, -MOVE_STEP);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        movePhoto(0, MOVE_STEP);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        movePhoto(-MOVE_STEP, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        movePhoto(MOVE_STEP, 0);
      } else if (e.key === '+' || e.key === '=') {
        adjustZoom(0.05);
      } else if (e.key === '-' || e.key === '_') {
        adjustZoom(-0.05);
      }
    });
  }

  // --- UI Controls Setup ---
  function setupControls() {
    if (btnSamplePhoto) {
      btnSamplePhoto.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        loadSampleStudentPhoto();
        showToast('Foto demo mahasiswa dimuat.', 'info');
      });
    }

    // Zoom Slider & Buttons
    if (zoomSlider) {
      zoomSlider.addEventListener('input', function () {
        state.photo.scale = this.value / 100;
        zoomValue.textContent = `${this.value}%`;
        renderCanvas();
      });
    }

    if (btnZoomMinus) btnZoomMinus.addEventListener('click', () => adjustZoom(-0.1));
    if (btnZoomPlus) btnZoomPlus.addEventListener('click', () => adjustZoom(0.1));
    if (canvasZoomOutBtn) canvasZoomOutBtn.addEventListener('click', () => adjustZoom(-0.1));
    if (canvasZoomInBtn) canvasZoomInBtn.addEventListener('click', () => adjustZoom(0.1));

    function adjustZoom(delta) {
      state.photo.scale = Math.max(0.2, Math.min(3.0, state.photo.scale + delta));
      updateControlDisplays();
      renderCanvas();
    }

    // Rotation Slider & Buttons
    if (rotateSlider) {
      rotateSlider.addEventListener('input', function () {
        state.photo.rotation = parseInt(this.value, 10);
        rotateValue.textContent = `${this.value}°`;
        renderCanvas();
      });
    }

    if (btnRotateReset) {
      btnRotateReset.addEventListener('click', () => {
        state.photo.rotation = 0;
        updateControlDisplays();
        renderCanvas();
      });
    }

    if (btnRotate90) {
      btnRotate90.addEventListener('click', () => {
        state.photo.rotation = (state.photo.rotation + 90) % 360;
        if (state.photo.rotation > 180) state.photo.rotation -= 360;
        updateControlDisplays();
        renderCanvas();
      });
    }

    if (canvasRotateLeftBtn) {
      canvasRotateLeftBtn.addEventListener('click', () => {
        state.photo.rotation = (state.photo.rotation - 90);
        if (state.photo.rotation < -180) state.photo.rotation += 360;
        updateControlDisplays();
        renderCanvas();
      });
    }

    if (canvasRotateRightBtn) {
      canvasRotateRightBtn.addEventListener('click', () => {
        state.photo.rotation = (state.photo.rotation + 90);
        if (state.photo.rotation > 180) state.photo.rotation -= 360;
        updateControlDisplays();
        renderCanvas();
      });
    }

    // Quick Actions
    if (btnCenterPhoto) btnCenterPhoto.addEventListener('click', centerPhoto);
    if (canvasCenterBtn) canvasCenterBtn.addEventListener('click', centerPhoto);
    if (btnFitCircle) btnFitCircle.addEventListener('click', fitPhotoToCircle);

    if (btnFlipH) btnFlipH.addEventListener('click', toggleFlipH);
    if (canvasFlipHBtn) canvasFlipHBtn.addEventListener('click', toggleFlipH);

    function toggleFlipH() {
      state.photo.flipH *= -1;
      renderCanvas();
      showToast(state.photo.flipH === -1 ? 'Foto dicerminkan horizontal' : 'Foto normal', 'info');
    }

    // Caption Customizer Listeners
    if (captionName) captionName.addEventListener('input', updateCaption);
    if (captionAddress) captionAddress.addEventListener('input', updateCaption);
    if (captionMotivation) captionMotivation.addEventListener('input', updateCaption);
    if (btnCopyCaption) btnCopyCaption.addEventListener('click', copyCaptionToClipboard);

    // Export Options
    if (exportFormatSelect) {
      exportFormatSelect.addEventListener('change', function () {
        state.exportFormat = this.value;
      });
    }

    if (exportScaleSelect) {
      exportScaleSelect.addEventListener('change', function () {
        state.exportScale = parseFloat(this.value);
      });
    }

    // Download and Copy Buttons
    if (downloadTwibbonBtn) downloadTwibbonBtn.addEventListener('click', executeDownload);
    if (btnCopyImage) btnCopyImage.addEventListener('click', copyImageToClipboard);

    // Native Web Share Button (if supported by mobile browser)
    if (navigator.share && btnShareNative) {
      btnShareNative.style.display = 'inline-flex';
      btnShareNative.addEventListener('click', sharePhotoNative);
    }

    // Theme Toggle
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme);
      });
    }
  }

  // --- Caption Generator ---
  function updateCaption() {
    const name = captionName ? captionName.value.trim() || '[Nama Lengkap Mahasiswa]' : '[Nama Lengkap Mahasiswa]';
    const address = captionAddress ? captionAddress.value.trim() || '[Alamat Asal / Asal Daerah]' : '[Alamat Asal / Asal Daerah]';
    const motivationInput = captionMotivation ? captionMotivation.value.trim() : '';

    // Permanent Motivation Prefix with user input
    let motivationText = 'Motivasi saya masuk teknik mesin adalah ';
    if (motivationInput) {
      motivationText += motivationInput;
    } else {
      motivationText += '[tuliskan kelanjutan motivasi kamu di sini]';
    }

    const text = `I'M READY FOR PKKMB TEKNIK MESIN UBH 2026 ⚙️🔥
"Solidarity Forever || Teknik Mesin 26 || STRONG!"

Halo semuanya! 👋
Saya ${name}, berasal dari ${address}, bangga dan siap menjadi bagian dari keluarga besar Jurusan Teknik Mesin, Universitas Bung Hatta angkatan 2026!

"${motivationText}"

Salam Solidarity Forever! ⚙️✊
Teknik Mesin 26: STRONG!

@himpunan_mesin_ubh

#TeknikMesin26UBH #HMMJTM #PKKMB2026 #pkkmbuniversitasbunghatta #UniversitasBungHatta #SolidarityForever #MesinStrong`;

    if (captionTextArea) captionTextArea.value = text;
  }

  function copyCaptionToClipboard() {
    if (!captionTextArea) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(captionTextArea.value).then(() => {
        showToast('Caption Instagram berhasil disalin ke clipboard!', 'success');
      }).catch(() => {
        fallbackCopyText(captionTextArea);
      });
    } else {
      fallbackCopyText(captionTextArea);
    }
  }

  function fallbackCopyText(textArea) {
    textArea.select();
    document.execCommand('copy');
    showToast('Caption berhasil disalin!', 'success');
  }

  // --- High Resolution Export & Mobile Safe Download ---
  function executeDownload() {
    const exportScale = state.exportScale || 1;
    const format = state.exportFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
    const fileExt = state.exportFormat === 'jpeg' ? 'jpg' : 'png';

    // Create high-res export canvas
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width * exportScale;
    exportCanvas.height = canvas.height * exportScale;
    const expCtx = exportCanvas.getContext('2d');

    // Scale context
    expCtx.scale(exportScale, exportScale);

    // 1. Draw User Photo with same transformations
    if (state.userImg) {
      expCtx.save();
      expCtx.translate(state.photo.x, state.photo.y);
      expCtx.rotate((state.photo.rotation * Math.PI) / 180);
      expCtx.scale(state.photo.flipH, state.photo.flipV);

      const totalScale = state.photo.baseScale * state.photo.scale;
      const drawWidth = state.userImg.naturalWidth * totalScale;
      const drawHeight = state.userImg.naturalHeight * totalScale;

      expCtx.drawImage(state.userImg, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
      expCtx.restore();
    }

    // 2. Draw Twibbon Frame
    if (state.twibbonImg) {
      expCtx.save();
      expCtx.filter = 'none';
      expCtx.drawImage(state.twibbonImg, 0, 0, canvas.width, canvas.height);
      expCtx.restore();
    }

    // Generate filename
    let cleanName = ((captionName ? captionName.value : '') || 'Mahasiswa').replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `Twibbon_PKKMB_TeknikMesin_UBH_2026_${cleanName}.${fileExt}`;
    state.currentExportFilename = filename;

    // Export via Blob for 100% mobile compatibility
    exportCanvas.toBlob(function (blob) {
      if (!blob) {
        showToast('Gagal memproses gambar untuk diunduh.', 'error');
        return;
      }

      state.currentExportBlob = blob;
      const blobUrl = URL.createObjectURL(blob);

      if (downloadResultImg) downloadResultImg.src = blobUrl;
      if (btnDirectDownloadLink) {
        btnDirectDownloadLink.href = blobUrl;
        btnDirectDownloadLink.download = filename;
      }

      // Open download modal for mobile users
      if (downloadModal) downloadModal.classList.add('open');

      // Attempt programmatic trigger for desktop
      try {
        const link = document.createElement('a');
        link.download = filename;
        link.href = blobUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err) {
        console.log('Direct programmatic download handled via modal.', err);
      }

      showToast(`Foto Twibbon (${exportCanvas.width}×${exportCanvas.height}px) siap disimpan!`, 'success');
    }, format, 0.95);
  }

  // --- Native Web Share for Mobile ---
  function sharePhotoNative() {
    if (!state.currentExportBlob) return;

    const file = new File([state.currentExportBlob], state.currentExportFilename, {
      type: state.currentExportBlob.type
    });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({
        files: [file],
        title: 'Twibbon PKKMB Teknik Mesin UBH 2026',
        text: 'Twibbon PKKMB 2026 - Himpunan Masyarakat Mahasiswa Jurusan Teknik Mesin, Universitas Bung Hatta'
      }).catch((err) => {
        console.log('Share dismissed or failed', err);
      });
    } else {
      showToast('Tekan & tahan gambar untuk menyimpan ke Galeri HP.', 'info');
    }
  }

  // --- Copy Image to Clipboard ---
  function copyImageToClipboard() {
    if (!navigator.clipboard || !window.ClipboardItem) {
      showToast('Fitur salin gambar langsung belum didukung di browser ini. Silakan gunakan tombol Unduh.', 'info');
      return;
    }

    canvas.toBlob(function (blob) {
      if (!blob) {
        showToast('Gagal memproses gambar.', 'error');
        return;
      }
      try {
        const item = new ClipboardItem({ 'image/png': blob });
        navigator.clipboard.write([item]).then(() => {
          showToast('Gambar Twibbon berhasil disalin ke Clipboard! Siap di-paste.', 'success');
        }).catch(err => {
          console.error(err);
          showToast('Izin salin gambar ditolak oleh browser.', 'error');
        });
      } catch (err) {
        console.error(err);
        showToast('Gagal menyalin gambar.', 'error');
      }
    }, 'image/png');
  }

  // --- Modal Events ---
  function setupModalEvents() {
    if (helpModalBtn && helpModal) helpModalBtn.addEventListener('click', () => helpModal.classList.add('open'));
    if (btnCloseHelpModal && helpModal) btnCloseHelpModal.addEventListener('click', () => helpModal.classList.remove('open'));
    if (btnDismissHelp && helpModal) btnDismissHelp.addEventListener('click', () => helpModal.classList.remove('open'));
    if (helpModal) {
      helpModal.addEventListener('click', (e) => {
        if (e.target === helpModal) helpModal.classList.remove('open');
      });
    }

    if (btnCloseDownloadModal && downloadModal) btnCloseDownloadModal.addEventListener('click', () => downloadModal.classList.remove('open'));
    if (downloadModal) {
      downloadModal.addEventListener('click', (e) => {
        if (e.target === downloadModal) downloadModal.classList.remove('open');
      });
    }
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';
    if (type === 'error') {
      iconSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
    } else if (type === 'info') {
      iconSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
    }

    toast.innerHTML = `${iconSvg}<span>${message}</span>`;
    if (toastContainer) toastContainer.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
  }

  // --- Run on Load ---
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
