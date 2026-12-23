/* zshSnap Production Website — 60fps Scroll Choreography, Real Cinetic Video Theater & Tactile Interactions */
(function () {
  const DEFAULT_META = {
    version: '1.0.3',
    tag: 'v1.0.3',
    repo: 'Khalilzhang0825/zshSnap',
    dmgFilename: 'zshSnap-v1.0.3.dmg',
    dmgUrl: 'https://github.com/Khalilzhang0825/zshSnap/releases/latest/download/zshSnap-v1.0.3.dmg',
    releasesUrl: 'https://github.com/Khalilzhang0825/zshSnap/releases/latest',
    issuesUrl: 'https://github.com/Khalilzhang0825/zshSnap/issues',
    promoVideo: 'assets/launch-film.mp4'
  };

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutQuint = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 5);

  let releaseMeta = { ...DEFAULT_META };

  /* =========================================================
   * 1. RELEASE METADATA + LIVE GITHUB ENRICHMENT (Q7 fallback)
   * ========================================================= */
  function applyReleaseMeta(meta) {
    releaseMeta = { ...releaseMeta, ...meta };
    const repoUrl = `https://github.com/${releaseMeta.repo}`;
    document.querySelectorAll('[data-version-text]').forEach((el) => {
      el.textContent = releaseMeta.tag;
    });
    document.querySelectorAll('[data-dmg-name]').forEach((el) => {
      el.textContent = releaseMeta.dmgFilename;
    });
    document.querySelectorAll('[data-download-btn]').forEach((a) => {
      a.setAttribute('href', releaseMeta.dmgUrl);
    });
    document.querySelectorAll('[data-github-btn]').forEach((a) => {
      a.setAttribute('href', repoUrl);
    });
    document.querySelectorAll('[data-releases-link]').forEach((a) => {
      a.setAttribute('href', releaseMeta.releasesUrl);
    });
    document.querySelectorAll('[data-issues-link]').forEach((a) => {
      a.setAttribute('href', releaseMeta.issuesUrl);
    });
  }

  function hydrateReleaseAndStars() {
    applyReleaseMeta(DEFAULT_META);

    if (location.protocol.startsWith('http')) {
      fetch('release.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => { if (data) applyReleaseMeta(data); })
        .catch((err) => console.debug('Static release.json fallback:', err));
    }

    const CACHE_KEY = 'zshsnap_gh_public_v1';
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached && Date.now() - cached.ts < 10 * 60 * 1000) {
        if (typeof cached.stars === 'number') showStars(cached.stars);
        if (cached.tag && cached.dmgUrl) applyReleaseMeta(cached);
        return;
      }
    } catch (err) {
      console.debug('Local cache unavailable:', err);
    }

    const repo = releaseMeta.repo;
    Promise.all([
      fetch(`https://api.github.com/repos/${repo}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch((err) => { console.debug('GitHub repo fetch skipped:', err); return null; }),
      fetch(`https://api.github.com/repos/${repo}/releases/latest`)
        .then((r) => (r.ok ? r.json() : null))
        .catch((err) => { console.debug('GitHub latest release fetch skipped:', err); return null; })
    ]).then(([repoData, relData]) => {
      const next = { ts: Date.now() };
      if (repoData && typeof repoData.stargazers_count === 'number') {
        next.stars = repoData.stargazers_count;
        showStars(next.stars);
      }
      if (relData && relData.tag_name) {
        const dmgAsset = (relData.assets || []).find((a) => a.name && a.name.endsWith('.dmg'));
        next.tag = relData.tag_name;
        if (dmgAsset) {
          next.dmgFilename = dmgAsset.name;
          next.dmgUrl = dmgAsset.browser_download_url;
        }
        applyReleaseMeta(next);
      }
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(next));
      } catch (err) {
        console.debug('Skip caching GitHub response:', err);
      }
    });
  }

  function showStars(count) {
    if (typeof count !== 'number' || count < 10) return;
    document.querySelectorAll('[data-star-count]').forEach((el) => {
      el.textContent = count.toLocaleString();
      el.hidden = false;
    });
  }

  /* =========================================================
   * 2. HERO REAL CINETIC LAUNCH FILM PLAYER
   * ========================================================= */
  function initHeroFilm() {
    const root = document.querySelector('[data-hero-film]');
    if (!root) return;
    const video = root.querySelector('video[data-film-video]');
    const playBtn = root.querySelector('[data-film-play]');
    const muteBtn = root.querySelector('[data-film-mute]');
    const timeEl = root.querySelector('[data-film-time]');
    const fillEl = root.querySelector('[data-film-fill]');
    const trackEl = root.querySelector('[data-film-track]');
    const chapterBtns = Array.from(root.querySelectorAll('[data-film-chapter]'));
    if (!video) return;

    const starts = chapterBtns.map((b) => Number(b.dataset.filmChapter) || 0);
    const fmt = (s) => `00:${String(Math.floor(s || 0)).padStart(2, '0')}`;

    function syncPlay() {
      if (playBtn) playBtn.textContent = video.paused ? '▶ 播放短片' : '❚❚ 暂停';
    }
    function syncMute() {
      if (muteBtn) muteBtn.textContent = video.muted ? '开启配乐' : '静音';
    }
    function syncProgress() {
      const dur = video.duration || 28.0;
      const cur = video.currentTime || 0;
      if (fillEl) fillEl.style.width = `${clamp((cur / dur) * 100, 0, 100).toFixed(2)}%`;
      if (timeEl) timeEl.textContent = `${fmt(cur)} / ${fmt(dur)}`;
      let activeIdx = 0;
      starts.forEach((st, i) => { if (cur >= st - 0.15) activeIdx = i; });
      chapterBtns.forEach((b, i) => b.classList.toggle('is-active', i === activeIdx));
    }

    if (REDUCED) {
      video.pause();
    } else {
      video.play().catch((err) => console.debug('Autoplay deferred:', err));
    }
    syncPlay();
    syncMute();

    video.addEventListener('timeupdate', syncProgress);
    video.addEventListener('play', syncPlay);
    video.addEventListener('pause', syncPlay);
    video.addEventListener('loadedmetadata', syncProgress);

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (video.paused) video.play().catch((err) => console.debug('Play blocked:', err));
        else video.pause();
      });
    }
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        video.muted = !video.muted;
        if (!video.muted && video.paused) {
          video.play().catch((err) => console.debug('Unmuted play blocked:', err));
        }
        syncMute();
      });
    }
    if (trackEl) {
      trackEl.addEventListener('pointerdown', (e) => {
        const r = trackEl.getBoundingClientRect();
        const ratio = clamp((e.clientX - r.left) / r.width, 0, 1);
        video.currentTime = ratio * (video.duration || 28.0);
        syncProgress();
      });
    }
    chapterBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        video.currentTime = starts[idx] || 0;
        video.play().catch((err) => console.debug('Chapter play blocked:', err));
        syncProgress();
      });
    });
  }

  /* =========================================================
   * 3. 60FPS SCROLL CHOREOGRAPHY + 4-CLIP VIDEO STORYTELLING
   * ========================================================= */
  function initScrollChoreography() {
    const progressEl = document.querySelector('[data-scroll-progress]');
    const heroUnfold = document.querySelector('[data-hero-unfold]');
    const heroCopy = document.querySelector('[data-hero-copy]');
    const parallaxEls = Array.from(document.querySelectorAll('[data-parallax]'));

    const scrubBlocks = Array.from(document.querySelectorAll('[data-scrub-text]')).map((el) => {
      const raw = el.textContent.trim();
      const chunks = raw.split(/(\s+|[，。、；：！？—])/g).filter(Boolean);
      el.innerHTML = chunks
        .map((c) => (/^\s+$/.test(c) ? c : `<span class="scrub-word">${c}</span>`))
        .join('');
      return { el, words: Array.from(el.querySelectorAll('.scrub-word')) };
    });

    const storySection = document.querySelector('[data-scrollytelling]');
    const storySteps = storySection ? Array.from(storySection.querySelectorAll('[data-story-step]')) : [];
    const storyClips = storySection ? Array.from(storySection.querySelectorAll('[data-story-clip]')) : [];
    const storyMeter = storySection?.querySelector('[data-story-meter]');
    const storyTitle = storySection?.querySelector('[data-story-live-title]');

    const STEP_TITLES = [
      '01 · 极速选区、吸附与放大镜',
      '02 · 微信风格 8 工具矢量标注',
      '03 · 双向手动长截图 + 长图编辑',
      '04 · 跨应用置顶悬浮贴图 Pin'
    ];
    let currentAct = 0;

    function setStoryAct(idx) {
      if (idx === currentAct) return;
      currentAct = idx;
      storySteps.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      storyClips.forEach((v, i) => {
        const active = i === idx;
        v.classList.toggle('is-active', active);
        if (active) {
          v.currentTime = 0;
          if (!REDUCED) v.play().catch((err) => console.debug('Clip play deferred:', err));
        } else {
          v.pause();
        }
      });
      if (storyTitle) storyTitle.textContent = STEP_TITLES[idx] || '';
    }

    storySteps.forEach((step, idx) => {
      step.addEventListener('click', () => {
        setStoryAct(idx);
        if (!storySection) return;
        const rect = storySection.getBoundingClientRect();
        const sectionTop = window.scrollY + rect.top;
        const scrollable = Math.max(1, storySection.offsetHeight - window.innerHeight);
        window.scrollTo({ top: sectionTop + scrollable * ((idx + 0.35) / 4), behavior: 'smooth' });
      });
    });

    let smoothY = window.scrollY;
    function tick() {
      const targetY = window.scrollY;
      smoothY = REDUCED ? targetY : lerp(smoothY, targetY, 0.14);
      const vh = window.innerHeight || 800;
      const docH = Math.max(1, document.documentElement.scrollHeight - vh);

      if (progressEl) progressEl.style.transform = `scaleX(${clamp(smoothY / docH, 0, 1).toFixed(4)})`;

      if (heroUnfold && !REDUCED) {
        const pHero = clamp(smoothY / 420, 0, 1);
        const rotX = lerp(8.5, 0, easeOutQuint(pHero));
        const sc = lerp(0.945, 1.0, easeOutQuint(pHero));
        const ty = lerp(12, 0, easeOutQuint(pHero));
        heroUnfold.style.transform = `perspective(1500px) translateY(${ty.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      }
      if (heroCopy && !REDUCED) {
        const pCopy = clamp(smoothY / 480, 0, 1);
        heroCopy.style.transform = `translateY(${(pCopy * 24).toFixed(1)}px)`;
        heroCopy.style.opacity = `${(1 - pCopy * 0.5).toFixed(3)}`;
      }

      scrubBlocks.forEach(({ el, words }) => {
        const r = el.getBoundingClientRect();
        const prog = clamp((vh * 0.82 - r.top) / (vh * 0.56), 0, 1);
        const activeCount = Math.floor(prog * (words.length + 1));
        words.forEach((w, idx) => w.classList.toggle('is-lit', idx < activeCount));
      });

      if (!REDUCED) {
        parallaxEls.forEach((el) => {
          const speed = Number(el.dataset.parallax) || 18;
          const r = el.getBoundingClientRect();
          const offset = (r.top + r.height / 2 - vh / 2) / vh;
          el.style.transform = `translate3d(0, ${(offset * speed).toFixed(1)}px, 0)`;
        });
      }

      if (storySection) {
        const r = storySection.getBoundingClientRect();
        const scrollable = Math.max(1, storySection.offsetHeight - vh);
        const prog = clamp(-r.top / scrollable, 0, 0.999);
        if (storyMeter) storyMeter.style.width = `${(prog * 100).toFixed(1)}%`;
        const nextAct = clamp(Math.floor(prog * 4), 0, 3);
        if (nextAct !== currentAct) setStoryAct(nextAct);
      }

      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* =========================================================
   * 4. DUAL-PIN PHYSICS SANDBOX + SHORTCUT CONFLICT SIMULATOR
   * ========================================================= */
  function initDualPinSandbox() {
    const stage = document.querySelector('[data-pin-sandbox]');
    const toggleAllBtn = document.querySelector('[data-pin-toggle-all]');
    if (!stage) return;
    const pins = Array.from(stage.querySelectorAll('[data-pin-obj]'));
    let zTop = 5;
    let cleared = false;

    pins.forEach((pin, idx) => {
      const scaleOut = pin.querySelector('[data-pin-scale]');
      const alphaIn = pin.querySelector('[data-pin-alpha]');
      let x = idx === 0 ? 28 : 230;
      let y = idx === 0 ? 24 : 74;
      let vx = 0, vy = 0, scale = 1, drag = false, gx = 0, gy = 0, lx = 0, ly = 0, lt = 0;

      function clampPin() {
        const sr = stage.getBoundingClientRect();
        const maxX = Math.max(10, sr.width - (pin.offsetWidth || 220) - 10);
        const maxY = Math.max(10, sr.height - (pin.offsetHeight || 130) - 10);
        if (x < 10) { x = 10; vx *= -0.35; }
        if (x > maxX) { x = maxX; vx *= -0.35; }
        if (y < 10) { y = 10; vy *= -0.35; }
        if (y > maxY) { y = maxY; vy *= -0.35; }
      }
      function step() {
        if (!drag && (Math.abs(vx) > 0.1 || Math.abs(vy) > 0.1)) {
          x += vx; y += vy; vx *= 0.88; vy *= 0.88; clampPin();
        }
        if (!pin.classList.contains('is-hidden')) {
          pin.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(2)})`;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);

      pin.addEventListener('pointerdown', (e) => {
        pin.style.zIndex = String(++zTop);
        if (e.target.closest('input, button')) return;
        drag = true; vx = 0; vy = 0;
        pin.setPointerCapture(e.pointerId);
        pin.classList.add('is-dragging');
        const sr = stage.getBoundingClientRect();
        gx = e.clientX - sr.left - x; gy = e.clientY - sr.top - y;
        lx = e.clientX; ly = e.clientY; lt = performance.now();
      });
      pin.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const sr = stage.getBoundingClientRect();
        x = e.clientX - sr.left - gx; y = e.clientY - sr.top - gy;
        const now = performance.now(), dt = Math.max(8, now - lt);
        vx = ((e.clientX - lx) / dt) * 14; vy = ((e.clientY - ly) / dt) * 14;
        lx = e.clientX; ly = e.clientY; lt = now;
        clampPin();
      });
      const end = () => { drag = false; pin.classList.remove('is-dragging'); };
      pin.addEventListener('pointerup', end);
      pin.addEventListener('pointercancel', end);
      pin.addEventListener('wheel', (e) => {
        e.preventDefault();
        scale = clamp(scale + (e.deltaY < 0 ? 0.06 : -0.06), 0.72, 1.32);
        if (scaleOut) scaleOut.textContent = `${Math.round(scale * 100)}%`;
      }, { passive: false });
      if (alphaIn) alphaIn.addEventListener('input', () => { pin.style.opacity = alphaIn.value; });
    });

    if (toggleAllBtn) {
      toggleAllBtn.addEventListener('click', () => {
        cleared = !cleared;
        stage.classList.toggle('is-cleared', cleared);
        pins.forEach((p) => p.classList.toggle('is-hidden', cleared));
        toggleAllBtn.textContent = cleared ? '恢复 2 张贴图' : '关闭全部贴图 (2)';
      });
    }
  }

  function initConflictSimulator() {
    const sim = document.querySelector('[data-conflict-sim]');
    if (!sim) return;
    const badge = sim.querySelector('[data-conflict-badge]');
    const desc = sim.querySelector('[data-conflict-desc]');
    const btn = sim.querySelector('[data-conflict-btn]');
    const keyOut = document.querySelector('[data-active-capture-key]');
    let resolved = false;

    if (btn) {
      btn.addEventListener('click', () => {
        resolved = !resolved;
        sim.classList.toggle('is-resolved', resolved);
        if (badge) badge.textContent = resolved ? '✓ 已避让微信' : '检测到微信运行';
        if (desc) desc.textContent = resolved ? '已切换至 ⌥⇧A，与微信零冲突' : '微信默认占用 ⌃⌘A 截屏';
        if (keyOut) keyOut.textContent = resolved ? '⌥ ⇧ A' : '⌃ ⌘ A';
        btn.textContent = resolved ? '恢复默认快捷键 ⌃⌘A' : '一键改用 ⌥⇧A 避让冲突';
      });
    }
  }

  /* =========================================================
   * 5. MAGNETIC BUTTONS, STAR BURST, SHUTTER TRIGGER & TOAST
   * ========================================================= */
  function initMicroInteractions() {
    if (!REDUCED) {
      document.querySelectorAll('[data-magnetic]').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          const dx = ((e.clientX - r.left) / r.width - 0.5) * 9;
          const dy = ((e.clientY - r.top) / r.height - 0.5) * 7;
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
      });

      document.querySelectorAll('[data-github-btn]').forEach((btn) => {
        let lastBurst = 0;
        btn.addEventListener('pointerenter', (e) => {
          const now = performance.now();
          if (now - lastBurst < 280) return;
          lastBurst = now;
          const cx = e.clientX, cy = e.clientY;
          for (let i = 0; i < 8; i++) {
            const sp = document.createElement('span');
            sp.textContent = i % 2 === 0 ? '★' : '✦';
            const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
            const dist = 22 + Math.random() * 24;
            sp.style.cssText = `
              position:fixed; left:${cx}px; top:${cy}px; pointer-events:none; z-index:9999;
              font-size:${9 + Math.random() * 5}px; color:${i % 2 === 0 ? '#f7bd2f' : '#b47eee'};
              transform:translate(-50%,-50%) scale(0.4); opacity:1;
              transition:transform 520ms cubic-bezier(0.22,1,0.36,1), opacity 520ms ease-out;
            `;
            document.body.appendChild(sp);
            requestAnimationFrame(() => {
              sp.style.transform = `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px)) scale(1.1)`;
              sp.style.opacity = '0';
            });
            setTimeout(() => sp.remove(), 560);
          }
        });
      });
    }

    document.querySelectorAll('[data-shutter-trigger]').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.classList.add('is-pressed');
        setTimeout(() => btn.classList.remove('is-pressed'), 200);
        if (!REDUCED) {
          const flash = document.createElement('div');
          flash.style.cssText = `
            position:fixed; inset:0; z-index:9998; pointer-events:none;
            border:4px solid #2563eb; background:rgba(37,99,235,0.08);
            opacity:1; transition:opacity 420ms cubic-bezier(0.22,1,0.36,1);
          `;
          document.body.appendChild(flash);
          requestAnimationFrame(() => setTimeout(() => { flash.style.opacity = '0'; }, 90));
          setTimeout(() => flash.remove(), 540);
        }
        document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    const toast = document.querySelector('[data-dl-toast]');
    const toastClose = toast?.querySelector('[data-dl-toast-close]');
    let toastTimer = null;

    document.querySelectorAll('[data-download-btn]').forEach((a) => {
      a.addEventListener('click', () => {
        const guide = document.querySelector('[data-install-guide]');
        if (guide) {
          guide.classList.add('is-highlighted');
          setTimeout(() => guide.classList.remove('is-highlighted'), 2400);
        }
        if (toast) {
          toast.classList.add('is-open');
          clearTimeout(toastTimer);
          toastTimer = setTimeout(() => toast.classList.remove('is-open'), 10000);
        }
      });
    });
    if (toastClose && toast) {
      toastClose.addEventListener('click', () => toast.classList.remove('is-open'));
    }

    document.querySelectorAll('[data-copy-cmd]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cmd = btn.dataset.copyCmd || 'xattr -cr /Applications/zshSnap.app';
        try {
          await navigator.clipboard.writeText(cmd);
        } catch (err) {
          console.debug('Clipboard fallback:', err);
          const ta = document.createElement('textarea');
          ta.value = cmd; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        }
        const orig = btn.textContent;
        btn.textContent = '✓ 已复制';
        btn.classList.add('is-copied');
        setTimeout(() => { btn.textContent = orig; btn.classList.remove('is-copied'); }, 1800);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateReleaseAndStars();
    initHeroFilm();
    initScrollChoreography();
    initDualPinSandbox();
    initConflictSimulator();
    initMicroInteractions();
  });
})();
