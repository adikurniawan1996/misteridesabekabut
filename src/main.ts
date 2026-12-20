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

async function bootApp(): Promise<void> {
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

  const [{ initPhysicsAndLoop }, { RT }] = await Promise.all([
    import('./core/physics-loop'),
    import('./core/runtime')
  ]);
  loader.setProgress(84, 'Membangun medan hutan & kendaraan...');
  await nextFrame();
  initPhysicsAndLoop();
  loader.hideAfterComplete();

  await revealStartOverlay(true);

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
