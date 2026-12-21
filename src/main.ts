import { RT, requestAppFullscreen } from './core/runtime';

async function revealStartOverlay(fade = true): Promise<void> {
  const overlay = document.getElementById('overlay');
  if (!overlay) return;
  if (fade) {
    overlay.classList.add('fading-in');
  }
  overlay.classList.remove('hidden');
  if (fade) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.classList.remove('fading-in');
      });
    });
  }
}

function createLoaderController() {
  const wrap = document.getElementById('boot-loader');
  const bar = document.getElementById('boot-loader-bar');
  const pctEl = document.getElementById('boot-loader-pct');
  const stepEl = document.getElementById('boot-loader-step');
  let cur = 6;
  let target = 28;
  let timer: number | null = null;
  let hideTimer: number | null = null;

  const paint = (v: number) => {
    const rounded = Math.max(0, Math.min(100, Math.round(v)));
    if (bar) bar.style.width = `${rounded}%`;
    if (pctEl) pctEl.textContent = `${rounded}%`;
  };

  const clearTimers = () => {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    if (hideTimer !== null) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }
  };

  const ensureTick = () => {
    if (timer !== null) return;
    timer = window.setInterval(() => {
      if (cur < target) {
        cur = Math.min(target, cur + Math.max(1, (target - cur) * 0.22));
        paint(cur);
      }
    }, 60);
  };

  return {
    show(initialPct: number, msg: string, autoTarget?: number, instant = false) {
      if (hideTimer !== null) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
      cur = initialPct;
      target = autoTarget ?? initialPct;
      if (stepEl) stepEl.textContent = msg;
      paint(cur);
      if (wrap) {
        wrap.classList.toggle('instant', instant);
        wrap.classList.add('active');
      }
      ensureTick();
    },
    setProgress(pct: number, msg?: string) {
      if (hideTimer !== null) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
      target = Math.max(target, Math.min(100, pct));
      if (pct >= 100) cur = 100;
      else cur = Math.max(cur, Math.min(target, pct * 0.6 + cur * 0.4));
      if (msg && stepEl) stepEl.textContent = msg;
      paint(cur);
      ensureTick();
    },
    hideAfterComplete() {
      target = 100;
      cur = 100;
      paint(100);
      if (stepEl) stepEl.textContent = 'Siap!';
      clearTimers();
      hideTimer = window.setTimeout(() => {
        hideTimer = null;
        wrap?.classList.remove('active', 'instant');
      }, 220);
    }
  };
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

function installEarlyFullscreenController(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const onFsChange = () => {
    if (document.fullscreenElement || (document as any).webkitFullscreenElement) {
      RT.hasEnteredFullscreen = true;
    }
  };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);

  const onEarlyGesture = (e: Event) => {
    if (RT.hasEnteredFullscreen) return;
    if (e.type === 'keydown') {
      const code = (e as KeyboardEvent).code;
      if (code === 'Escape' || code === 'F11') return;
    }
    void requestAppFullscreen(true);
  };

  window.addEventListener('pointerdown', onEarlyGesture, { capture: true, passive: true });
  window.addEventListener('click', onEarlyGesture, { capture: true, passive: true });
  window.addEventListener('keydown', onEarlyGesture, { capture: true });
}

async function bootApp(): Promise<void> {
  if (typeof document !== 'undefined' && document.body?.classList) {
    document.body.classList.toggle('is-mobile', !!RT.isMobileDevice);
  }
  if (RT.isMobileDevice && typeof document !== 'undefined') {
    const skipIntroBtn = document.getElementById('intro-skip-btn');
    if (skipIntroBtn) skipIntroBtn.textContent = 'Lewati Intro ▸';
    const getUpBtn = document.getElementById('btn-get-up');
    if (getUpBtn) getUpBtn.textContent = '🦴 Bangkit Lagi';
    const kdSub = document.querySelector('#knockdown-overlay .kd-sub');
    if (kdSub) kdSub.textContent = 'Geser layar untuk melihat posisi hantu sebelum bangkit dan lari!';
    const closeMapBtn = document.getElementById('btn-close-map');
    if (closeMapBtn) closeMapBtn.textContent = 'Tutup Peta';
    const closeInvBtn = document.getElementById('btn-inv-close');
    if (closeInvBtn) closeInvBtn.textContent = 'Tutup ✕';
    const closePuzBtn = document.getElementById('btn-puzzle-close');
    if (closePuzBtn) closePuzBtn.textContent = 'Tutup';
    const closeDocBtn = document.getElementById('btn-doc-close');
    if (closeDocBtn) closeDocBtn.textContent = 'Selesai Membaca';
    const docSaved = document.querySelector('.doc-saved-pill');
    if (docSaved) docSaved.textContent = '🎒 Otomatis tersimpan ke Tas';
    const mapHint = document.getElementById('map-dev-hint');
    if (mapHint) mapHint.innerHTML = 'Pakai tombol <strong>Perbesar / Perkecil</strong>, seret untuk geser, atau tap bioma untuk menyorot. Panah cyan-emas = <strong>Posisi Kamu</strong>.';
    const btnMap = document.getElementById('btn-map');
    if (btnMap) btnMap.innerHTML = '🗺️ PETA';
    const btnInv = document.getElementById('btn-inventory');
    if (btnInv) btnInv.innerHTML = '🎒 TAS';
    const btnMenu = document.getElementById('btn-menu');
    if (btnMenu) btnMenu.innerHTML = '⚙️ MENU';
  }
  installEarlyFullscreenController();
  void requestAppFullscreen(true);

  const loader = createLoaderController();
  loader.show(10, 'Memuat modul sinematik & grafis 3D...', 56, true);
  await nextFrame();

  const { playIntroCinematic, hideIntroCurtain } = await import('./core/intro-cinematic');
  loader.setProgress(86, 'Menghidupkan kabut malam Jalur Selatan...');
  await nextFrame();

  await playIntroCinematic({
    keepBlackCurtainOnResolve: true,
    onFirstFrameReady: () => {
      loader.hideAfterComplete();
    }
  });

  loader.show(16, 'Memuat peta jalur & data sektor 3D...', 58, true);
  hideIntroCurtain(true);
  await nextFrame();

  const [{ initPhysicsAndLoop }] = await Promise.all([
    import('./core/physics-loop'),
    import('./core/runtime')
  ]);
  loader.setProgress(84, 'Membangun medan hutan & kendaraan...');
  await nextFrame();
  initPhysicsAndLoop();
  loader.hideAfterComplete();

  await revealStartOverlay(true);
  if (!RT.isMobileDevice && !RT.manualQualityChosen && (RT.qualityMode === 'low' || RT.qualityMode === 'medium')) {
    const fpsText = RT.perfDetect?.introAvgFps > 0 ? `${Math.round(RT.perfDetect.introAvgFps)} FPS` : 'GPU hemat daya';
    const tierName = RT.qualityMode === 'low' ? 'Low (Prosedural)' : 'Medium (Prosedural)';
    RT.hooks.showToast(`⚡ Performa (${fpsText}) — Grafik ${tierName} aktif otomatis`);
  }

  const replayBtn = document.getElementById('btn-replay-intro');
  if (replayBtn) {
    replayBtn.addEventListener('click', async () => {
      const overlay = document.getElementById('overlay');
      RT.isPaused = true;
      if (overlay) overlay.classList.add('hidden');
      const introMod = await import('./core/intro-cinematic');
      await introMod.playIntroCinematic({ keepBlackCurtainOnResolve: false });
      await revealStartOverlay(true);
      RT.isPaused = true;
      RT.needsPausedRender = true;
    });
  }
}

void bootApp();
