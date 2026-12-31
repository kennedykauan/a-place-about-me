/* ============================================================================
 * INTERAÇÕES DO SITE EM 3 ATOS (ZERO DEPENDÊNCIAS, COMPATÍVEL COM file://)
 * Todo o conteúdo fica diretamente no index.html.
 * ============================================================================ */

(function () {
  "use strict";

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return mins + ":" + String(secs).padStart(2, "0");
  }

  function setupChapterNav() {
    const links = Array.from(document.querySelectorAll(".nav-link[data-nav]"));
    const sections = links
      .map((link) => document.getElementById(link.dataset.nav))
      .filter(Boolean);

    if (links.length === 0 || sections.length === 0) return;

    function setActive(id) {
      links.forEach((link) => {
        link.classList.toggle("is-active", link.dataset.nav === id);
      });
    }

    function updateActiveByScroll() {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      if (scrollY < 100) {
        setActive(sections[0].id);
        return;
      }

      const nearBottom =
        window.innerHeight + scrollY >= document.documentElement.scrollHeight - 40;
      if (nearBottom) {
        setActive(sections[sections.length - 1].id);
        return;
      }

      const marker = scrollY + 140;
      let activeId = sections[0].id;
      for (const sec of sections) {
        if (sec.offsetTop <= marker) {
          activeId = sec.id;
        }
      }
      setActive(activeId);
    }

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(() => {
            updateActiveByScroll();
            ticking = false;
          });
        }
      },
      { passive: true }
    );

    links.forEach((link) => {
      link.addEventListener("click", () => setActive(link.dataset.nav));
    });

    updateActiveByScroll();
  }

  function setupCelesteBerry() {
    const btn = document.getElementById("berry-btn");
    const countEl = document.getElementById("berry-count");
    if (!btn || !countEl) return;

    let count = 0;

    btn.addEventListener("click", () => {
      count += 1;
      countEl.textContent = String(count);
      btn.setAttribute(
        "aria-label",
        "Coletar morango de Celeste (" + count + (count === 1 ? " coletado)" : " coletados)")
      );
      btn.classList.remove("is-popping");
      void btn.offsetWidth;
      btn.classList.add("is-popping");
    });
  }

  function setupFactorioBelt() {
    const belt = document.getElementById("factorio-belt");
    const statusEl = document.getElementById("belt-status");
    if (!belt) return;

    const track = belt.querySelector(".belt-track");
    const firstList = track ? track.querySelector(".belt-items") : null;
    if (track && firstList && track.children.length === 1) {
      const clone = firstList.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    }

    belt.addEventListener("click", () => {
      const paused = belt.classList.toggle("is-paused");
      belt.setAttribute("aria-pressed", String(paused));
      if (statusEl) {
        statusEl.textContent = paused ? "PAUSADA" : "RODANDO";
      }
    });
  }

  function setupMusicPlayers() {
    const decks = Array.from(document.querySelectorAll(".vinyl-deck"));
    if (decks.length === 0) return;

    const controllers = [];

    decks.forEach((deck) => {
      const discBtn = deck.querySelector(".vinyl-disc-btn");
      const playBtn = deck.querySelector(".js-music-play");
      const playIcon = deck.querySelector(".js-play-icon");
      const playLabel = deck.querySelector(".js-play-label");
      const progressWrap = deck.querySelector(".js-audio-progress-wrap");
      const progressTrack = deck.querySelector(".js-audio-progress-track");
      const progressBar = deck.querySelector(".js-audio-progress-bar");
      const currentTimeEl = deck.querySelector(".js-audio-current-time");
      const durationEl = deck.querySelector(".js-audio-duration");
      const volToggle = deck.querySelector(".js-volume-toggle");
      const volSlider = deck.querySelector(".js-volume-slider");
      const volValue = deck.querySelector(".js-volume-value");
      const statusEl = deck.querySelector(".js-music-status");

      if (!discBtn || !playBtn) return;

      const rawSrc = (deck.dataset.audioSrc || "").trim();
      let audio = null;
      let audioUsable = false;
      let isPlaying = false;
      let lastNonZeroVolume = 0.7;

      function syncVolumeUI() {
        if (!audio) return;
        const pct = Math.round((audio.muted ? 0 : audio.volume) * 100);
        if (volSlider) {
          volSlider.value = String(pct);
          volSlider.style.setProperty("--vol-pct", pct + "%");
        }
        if (volValue) {
          volValue.textContent = pct + "%";
        }
        if (volToggle) {
          const muted = pct === 0;
          volToggle.classList.toggle("is-muted", muted);
          volToggle.setAttribute("aria-pressed", String(muted));
        }
      }

      function updateUI(statusMessage) {
        deck.classList.toggle("is-playing", isPlaying);
        discBtn.setAttribute("aria-pressed", String(isPlaying));
        playBtn.setAttribute("aria-pressed", String(isPlaying));
        if (playIcon) playIcon.textContent = isPlaying ? "❚❚" : "▶";
        if (playLabel) {
          if (audioUsable) {
            playLabel.textContent = isPlaying ? "Pausar" : "Tocar trecho";
          } else {
            playLabel.textContent = isPlaying ? "Pausar giro" : "Girar vinil";
          }
        }
        if (statusEl && typeof statusMessage === "string") {
          statusEl.textContent = statusMessage;
        }
      }

      function pauseDeck() {
        if (!isPlaying) return;
        if (audioUsable && audio) {
          audio.pause();
        }
        isPlaying = false;
        updateUI(
          audioUsable ? "pausado • toque para continuar" : "toque no disco para girar"
        );
      }

      const controller = { pause: pauseDeck };
      controllers.push(controller);

      if (rawSrc) {
        try {
          audio = new Audio(rawSrc);
          audio.preload = "metadata";
          audio.volume = lastNonZeroVolume;
          audioUsable = true;
          if (progressWrap) progressWrap.hidden = false;
          syncVolumeUI();

          if (volSlider) {
            volSlider.addEventListener("input", () => {
              const v = Math.max(0, Math.min(1, Number(volSlider.value) / 100));
              audio.volume = v;
              audio.muted = v === 0;
              if (v > 0) lastNonZeroVolume = v;
              syncVolumeUI();
            });
          }

          if (volToggle) {
            volToggle.addEventListener("click", () => {
              if (audio.muted || audio.volume === 0) {
                audio.muted = false;
                audio.volume = lastNonZeroVolume || 0.7;
              } else {
                lastNonZeroVolume = audio.volume || 0.7;
                audio.muted = true;
              }
              syncVolumeUI();
            });
          }

          if (progressTrack) {
            progressTrack.addEventListener("click", (event) => {
              if (!audio || !(audio.duration > 0)) return;
              const rect = progressTrack.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
              audio.currentTime = ratio * audio.duration;
              if (progressBar) progressBar.style.width = (ratio * 100).toFixed(2) + "%";
              if (currentTimeEl) currentTimeEl.textContent = formatTime(audio.currentTime);
            });
          }

          audio.addEventListener("loadedmetadata", () => {
            if (durationEl) durationEl.textContent = formatTime(audio.duration);
          });

          audio.addEventListener("timeupdate", () => {
            if (currentTimeEl) currentTimeEl.textContent = formatTime(audio.currentTime);
            if (progressBar && audio.duration > 0) {
              const pct = Math.min(100, (audio.currentTime / audio.duration) * 100);
              progressBar.style.width = pct.toFixed(2) + "%";
            }
          });

          audio.addEventListener("ended", () => {
            isPlaying = false;
            audio.currentTime = 0;
            if (progressBar) progressBar.style.width = "0%";
            if (currentTimeEl) currentTimeEl.textContent = "0:00";
            updateUI("trecho finalizado • toque para ouvir de novo");
          });

          audio.addEventListener("error", () => {
            audioUsable = false;
            if (progressWrap) progressWrap.hidden = true;
            updateUI("modo visual • arquivo de áudio não encontrado");
          });
        } catch (_err) {
          audioUsable = false;
        }
      }

      function pauseOthers() {
        controllers.forEach((other) => {
          if (other !== controller) other.pause();
        });
      }

      function togglePlayback() {
        if (audioUsable && audio) {
          if (isPlaying) {
            pauseDeck();
          } else {
            pauseOthers();
            const playPromise = audio.play();
            isPlaying = true;
            updateUI("tocando trecho...");
            if (playPromise && typeof playPromise.catch === "function") {
              playPromise.catch(() => {
                updateUI("girando • abra a faixa no Spotify");
              });
            }
          }
        } else if (isPlaying) {
          pauseDeck();
        } else {
          pauseOthers();
          isPlaying = true;
          updateUI("girando • equalizador ativo");
        }
      }

      discBtn.addEventListener("click", togglePlayback);
      playBtn.addEventListener("click", togglePlayback);

      updateUI(
        audioUsable
          ? "toque no disco para ouvir um trecho"
          : "toque no disco para girar"
      );
    });

    window.addEventListener("media:pause-vinyls", () => {
      controllers.forEach((ctrl) => ctrl.pause());
    });
  }

  function setupYouTubeClips() {
    const players = Array.from(document.querySelectorAll(".clip-player[data-youtube-id]"));
    if (players.length === 0) return;

    players.forEach((player) => {
      const facade = player.querySelector(".clip-facade");
      const videoId = (player.dataset.youtubeId || "").trim();
      const title = player.dataset.youtubeTitle || "Clipe oficial no YouTube";
      if (!facade || !videoId) return;

      facade.addEventListener("click", () => {
        window.dispatchEvent(new CustomEvent("media:pause-vinyls"));

        if (window.location.protocol === "file:") {
          window.open("https://youtu.be/" + encodeURIComponent(videoId), "_blank", "noopener,noreferrer");
          return;
        }

        const iframe = document.createElement("iframe");
        iframe.className = "clip-iframe";
        iframe.src =
          "https://www.youtube.com/embed/" + encodeURIComponent(videoId) + "?autoplay=1&rel=0";
        iframe.title = title;
        iframe.allow =
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        iframe.allowFullscreen = true;

        player.innerHTML = "";
        player.appendChild(iframe);
      });
    });
  }

  function attachTrimmedLoop(video, getBounds) {
    if (!video || typeof getBounds !== "function") return;

    function enforceBounds() {
      const bounds = getBounds();
      if (!bounds) return;
      if (video.currentTime < bounds.start - 0.08 || video.currentTime >= bounds.end) {
        try {
          video.currentTime = bounds.start;
        } catch (_err) {}
      }
    }

    video.addEventListener("loadedmetadata", enforceBounds);
    video.addEventListener("play", enforceBounds);
    video.addEventListener("timeupdate", enforceBounds);

    if (typeof video.requestVideoFrameCallback === "function") {
      const onFrame = () => {
        enforceBounds();
        video.requestVideoFrameCallback(onFrame);
      };
      video.requestVideoFrameCallback(onFrame);
    }
  }

  function setupTrimmedVideos() {
    const videos = Array.from(document.querySelectorAll("video[data-loop-start][data-loop-end]"));
    videos.forEach((video) => {
      const start = parseFloat(video.dataset.loopStart);
      const end = parseFloat(video.dataset.loopEnd);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
      attachTrimmedLoop(video, () => ({ start, end }));
    });
  }

  function setupGalleryLightbox() {
    const lightbox = document.getElementById("lightbox");
    const closeBtn = document.getElementById("lightbox-close");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");
    const lbImg = document.getElementById("lightbox-img");
    const lbVideo = document.getElementById("lightbox-video");
    const lbCaption = document.getElementById("lightbox-caption");
    const lbDate = document.getElementById("lightbox-date");
    const lbCounter = document.getElementById("lightbox-counter");
    const photoWrap = lightbox ? lightbox.querySelector(".lightbox-photo-wrap") : null;

    if (!lightbox || !lbImg) return;

    const reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let activeVideoBounds = null;
    if (lbVideo) {
      attachTrimmedLoop(lbVideo, () => activeVideoBounds);
    }

    const tileButtons = Array.from(document.querySelectorAll(".gallery-tile"));
    const photos = tileButtons.map((btn) => {
      const video = btn.querySelector("video");
      const source = video ? video.querySelector("source") : null;
      const img = btn.querySelector("img");
      const captionEl = btn.querySelector(".gallery-tile-caption");
      const dateEl = btn.querySelector(".gallery-tile-date");
      if (video) {
        if (reducedMotion) {
          video.removeAttribute("autoplay");
          video.pause();
        }
        const rawStart = parseFloat(video.dataset.loopStart);
        const rawEnd = parseFloat(video.dataset.loopEnd);
        return {
          type: "video",
          src: (source && source.getAttribute("src")) || video.getAttribute("src") || "",
          alt: video.getAttribute("aria-label") || "",
          caption: captionEl ? captionEl.textContent.trim() : "",
          date: dateEl ? dateEl.textContent.trim() : "",
          loopStart: Number.isFinite(rawStart) ? rawStart : null,
          loopEnd: Number.isFinite(rawEnd) ? rawEnd : null
        };
      }
      return {
        type: "image",
        src: img ? img.getAttribute("src") || "" : "",
        alt: img ? img.getAttribute("alt") || "" : "",
        caption: captionEl ? captionEl.textContent.trim() : "",
        date: dateEl ? dateEl.textContent.trim() : ""
      };
    });

    if (photos.length === 0) return;

    let currentIndex = 0;
    let lastFocused = null;
    let touchStartX = null;

    function updateLightboxSlide() {
      const item = photos[currentIndex];
      if (!item) return;

      if (item.type === "video" && lbVideo) {
        activeVideoBounds =
          Number.isFinite(item.loopStart) &&
          Number.isFinite(item.loopEnd) &&
          item.loopEnd > item.loopStart
            ? { start: item.loopStart, end: item.loopEnd }
            : null;
        if (photoWrap) photoWrap.classList.add("is-video");
        lbImg.hidden = true;
        lbImg.src = "";
        lbVideo.hidden = false;
        if (lbVideo.getAttribute("src") !== item.src) {
          lbVideo.src = item.src;
        }
        if (activeVideoBounds && lbVideo.readyState >= 1) {
          try {
            lbVideo.currentTime = activeVideoBounds.start;
          } catch (_err) {}
        }
        lbVideo.setAttribute("aria-label", item.alt || item.caption || "");
        if (!reducedMotion) {
          const p = lbVideo.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      } else {
        activeVideoBounds = null;
        if (photoWrap) photoWrap.classList.remove("is-video");
        if (lbVideo) {
          lbVideo.pause();
          lbVideo.hidden = true;
          lbVideo.removeAttribute("src");
        }
        lbImg.hidden = false;
        lbImg.src = item.src;
        lbImg.alt = item.alt || item.caption || "";
      }

      if (lbCaption) lbCaption.textContent = item.caption;
      if (lbDate) lbDate.textContent = item.date;
      if (lbCounter) lbCounter.textContent = currentIndex + 1 + " / " + photos.length;
    }

    function openLightbox(index) {
      lastFocused = tileButtons[index] || document.activeElement;
      currentIndex = index;
      updateLightboxSlide();
      lightbox.hidden = false;
      document.body.classList.add("lightbox-open");
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      activeVideoBounds = null;
      if (lbVideo) {
        lbVideo.pause();
      }
      document.body.classList.remove("lightbox-open");
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    function stepLightbox(delta) {
      currentIndex = (currentIndex + delta + photos.length) % photos.length;
      updateLightboxSlide();
    }

    tileButtons.forEach((btn, index) => {
      btn.addEventListener("click", () => openLightbox(index));
    });

    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (prevBtn) prevBtn.addEventListener("click", () => stepLightbox(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => stepLightbox(1));

    lightbox.addEventListener("click", (event) => {
      if (event.target.hasAttribute("data-close-lightbox")) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (lightbox.hidden) return;
      if (event.key === "Escape") {
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        stepLightbox(-1);
      } else if (event.key === "ArrowRight") {
        stepLightbox(1);
      }
    });

    lightbox.addEventListener(
      "touchstart",
      (event) => {
        if (event.touches.length === 1) {
          touchStartX = event.touches[0].clientX;
        }
      },
      { passive: true }
    );

    lightbox.addEventListener(
      "touchend",
      (event) => {
        if (touchStartX === null || event.changedTouches.length !== 1) return;
        const deltaX = event.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(deltaX) > 40) {
          stepLightbox(deltaX < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );

    if (photos.length <= 1) {
      if (prevBtn) prevBtn.hidden = true;
      if (nextBtn) nextBtn.hidden = true;
    }
  }

  function setupCopyLink() {
    const copyBtn = document.getElementById("copy-link-btn");
    const feedback = document.getElementById("copy-feedback");
    if (!copyBtn) return;

    let timer = null;

    function showFeedback(text) {
      if (!feedback) return;
      feedback.textContent = text;
      clearTimeout(timer);
      timer = setTimeout(() => {
        feedback.textContent = "";
      }, 2400);
    }

    copyBtn.addEventListener("click", () => {
      const url = window.location.href;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard
          .writeText(url)
          .then(() => showFeedback("link copiado!"))
          .catch(() => fallbackCopy(url));
      } else {
        fallbackCopy(url);
      }
    });

    function fallbackCopy(text) {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand("copy");
        showFeedback("link copiado!");
      } catch (_err) {
        showFeedback("copie a URL no navegador");
      }
      document.body.removeChild(temp);
    }
  }

  function setupDevCodeBackground() {
    const section = document.getElementById("ato-dev");
    const canvas = document.getElementById("dev-code-canvas");
    if (!section || !canvas || typeof canvas.getContext !== "function") return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const COLORS = {
      kw: "#c084fc",
      str: "#5ce08a",
      fn: "#78d5ff",
      num: "#f4c553",
      op: "#ff6b81",
      cm: "#64748b",
      txt: "#cbd5e1"
    };

    const SNIPPETS = [
      [["kw", "nmap "], ["num", "-sS -T4 "], ["str", "10.0.42.0/24"], ["cm", "  # syn scan"]],
      [["kw", "const "], ["txt", "tokens "], ["op", "= "], ["fn", "tokenize"], ["txt", "("], ["str", "\"prompt\""], ["txt", ");"]],
      [["op", "root@bsb"], ["txt", ":~$ "], ["kw", "ssh "], ["num", "-i "], ["str", "ed25519.key "], ["txt", "lab.local"]],
      [["kw", "async def "], ["fn", "attention"], ["txt", "(q, k, v): "], ["kw", "return "], ["txt", "softmax(q @ k.T)"]],
      [["fn", "pipeline.automate"], ["txt", "({ "], ["str", "retries"], ["txt", ": "], ["num", "3"], ["txt", ", "], ["str", "mode"], ["txt", ": "], ["str", "\"fast\""], ["txt", " });"]],
      [["kw", "openssl "], ["txt", "dgst "], ["num", "-sha256 "], ["str", "payload.bin"], ["cm", "  # verified"]],
      [["cm", "// [SEC] firewall policy: zero-trust active"]],
      [["kw", "SELECT "], ["txt", "hash, role "], ["kw", "FROM "], ["fn", "users "], ["kw", "WHERE "], ["txt", "id = "], ["num", "0x7f4a"], ["txt", ";"]],
      [["kw", "git "], ["txt", "commit "], ["num", "-m "], ["str", "\"feat: refactor pipeline\""]],
      [["kw", "import "], ["txt", "{ "], ["fn", "verifyJWT"], ["txt", " } "], ["kw", "from "], ["str", "\"@sec/auth\""]],
      [["cm", "# weights loaded: ctx=128000 temp=0.25"]],
      [["op", "[OK] "], ["fn", "scanPorts"], ["txt", "("], ["str", "\"443\""], ["txt", ") "], ["op", "=> "], ["str", "\"syn-ack 12ms\""]],
      [["txt", "0x"], ["num", "4B 45 4E 4E 45 44 59"], ["cm", "  |KENNEDY|"]],
      [["kw", "sudo "], ["fn", "systemctl "], ["txt", "status "], ["str", "sentinel.service"]]
    ];

    function snippetLength(tokens) {
      let len = 0;
      for (const pair of tokens) len += pair[1].length;
      return len;
    }

    const reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let fontSize = 13;
    let lineHeight = 22;
    let tracks = [];
    let rafId = null;
    let isVisible = true;
    let lastTime = 0;

    function randomSnippet(excludeIdx) {
      let idx = Math.floor(Math.random() * SNIPPETS.length);
      if (idx === excludeIdx) idx = (idx + 1) % SNIPPETS.length;
      return idx;
    }

    function buildTracks() {
      tracks = [];
      const cols = width >= 900 ? 3 : width >= 560 ? 2 : 1;
      const rows = Math.max(8, Math.floor((height - 28) / (lineHeight * 1.45)));
      const colWidth = width / cols;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const jitterX = (Math.random() - 0.5) * Math.min(28, colWidth * 0.12);
          const x = Math.max(14, c * colWidth + 18 + jitterX);
          const y = 24 + r * (lineHeight * 1.45) + (c % 2) * 8;
          if (y > height - 10) continue;

          const idx = (r * cols + c + Math.floor(Math.random() * SNIPPETS.length)) % SNIPPETS.length;
          const total = snippetLength(SNIPPETS[idx]);
          tracks.push({
            x,
            y,
            snippetIdx: idx,
            total,
            progress: reducedMotion ? total : Math.random() * total,
            speed: 14 + Math.random() * 18,
            phase: reducedMotion ? "hold" : "typing",
            holdLeft: 1.4 + Math.random() * 2.2,
            alpha: reducedMotion ? 0.45 + Math.random() * 0.35 : 0.78
          });
        }
      }
    }

    function resize() {
      const rect = section.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fontSize = width >= 880 ? 13 : 11.5;
      lineHeight = Math.round(fontSize * 1.7);
      ctx.font = "500 " + fontSize + 'px "JetBrains Mono", ui-monospace, monospace';
      ctx.textBaseline = "top";

      buildTracks();
      draw(0, true);
    }

    function draw(dt, staticOnly) {
      ctx.clearRect(0, 0, width, height);

      for (const tr of tracks) {
        if (!staticOnly) {
          if (tr.phase === "typing") {
            tr.progress += tr.speed * dt;
            if (tr.progress >= tr.total) {
              tr.progress = tr.total;
              tr.phase = "hold";
            }
          } else if (tr.phase === "hold") {
            tr.holdLeft -= dt;
            if (tr.holdLeft <= 0) {
              tr.phase = "fade";
            }
          } else if (tr.phase === "fade") {
            tr.alpha -= dt * 0.9;
            if (tr.alpha <= 0) {
              tr.snippetIdx = randomSnippet(tr.snippetIdx);
              tr.total = snippetLength(SNIPPETS[tr.snippetIdx]);
              tr.progress = 0;
              tr.speed = 14 + Math.random() * 18;
              tr.holdLeft = 1.4 + Math.random() * 2.2;
              tr.alpha = 0.78;
              tr.phase = "typing";
            }
          }
        }

        const tokens = SNIPPETS[tr.snippetIdx];
        let remaining = Math.floor(tr.progress);
        let cursorX = tr.x;

        ctx.globalAlpha = Math.max(0, Math.min(1, tr.alpha));
        for (const pair of tokens) {
          if (remaining <= 0) break;
          const text = pair[1].slice(0, remaining);
          ctx.fillStyle = COLORS[pair[0]] || COLORS.txt;
          ctx.fillText(text, cursorX, tr.y);
          cursorX += ctx.measureText(text).width;
          remaining -= text.length;
        }

        if (!staticOnly && tr.phase === "typing") {
          ctx.fillStyle = "#5ce08a";
          ctx.fillRect(cursorX + 1, tr.y + 1, Math.max(5, fontSize * 0.5), fontSize + 1);
        }
      }

      ctx.globalAlpha = 1;
    }

    function loop(now) {
      if (!isVisible) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
      lastTime = now;
      draw(dt, false);
      rafId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (reducedMotion || rafId !== null || !isVisible) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    resize();

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(resize);
      ro.observe(section);
    } else {
      window.addEventListener("resize", resize);
    }

    if (!reducedMotion && typeof IntersectionObserver === "function") {
      const io = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
          if (isVisible) start();
          else stop();
        },
        { threshold: 0.02 }
      );
      io.observe(section);
    } else {
      start();
    }
  }

  function setupVhsSection() {
    const section = document.getElementById("ato-tela");
    const buttons = Array.from(document.querySelectorAll("[data-set-vhs]"));
    const panels = Array.from(document.querySelectorAll("[data-vhs-panel]"));
    const channelEl = document.getElementById("vhs-channel");
    const timecodeEl = document.getElementById("vhs-timecode");
    const clips = section ? Array.from(section.querySelectorAll("video.vhs-clip")) : [];
    if (!section) return;

    const reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let currentCat = "animes";
    let isSectionVisible = false;

    const CHANNEL_LABELS = {
      animes: "CH-01 ANIMES",
      series: "CH-02 SÉRIES",
      filmes: "CH-03 FILMES"
    };

    function syncClips() {
      clips.forEach((vid) => {
        const panel = vid.closest("[data-vhs-panel]");
        const panelActive = panel && panel.dataset.vhsPanel === currentCat;
        if (reducedMotion || !isSectionVisible || !panelActive) {
          if (reducedMotion) vid.removeAttribute("autoplay");
          vid.pause();
        } else {
          const p = vid.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      });
    }

    function setCategory(cat) {
      currentCat = cat;
      buttons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.setVhs === cat));
      });
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.vhsPanel !== cat;
      });
      if (channelEl && CHANNEL_LABELS[cat]) {
        channelEl.textContent = CHANNEL_LABELS[cat];
      }
      syncClips();
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => setCategory(btn.dataset.setVhs || "animes"));
    });

    setCategory("animes");

    let totalSeconds = 42 * 60 + 18;
    let timerId = null;

    function renderTimecode() {
      if (!timecodeEl) return;
      const hrs = Math.floor(totalSeconds / 3600);
      const mins = Math.floor((totalSeconds % 3600) / 60);
      const secs = totalSeconds % 60;
      timecodeEl.textContent =
        String(hrs).padStart(2, "0") +
        ":" +
        String(mins).padStart(2, "0") +
        ":" +
        String(secs).padStart(2, "0");
    }

    function startTimer() {
      if (reducedMotion || !timecodeEl || timerId !== null) return;
      timerId = window.setInterval(() => {
        totalSeconds += 1;
        renderTimecode();
      }, 1000);
    }

    function stopTimer() {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    }

    if (timecodeEl && !reducedMotion) renderTimecode();

    if (typeof IntersectionObserver === "function") {
      const io = new IntersectionObserver(
        (entries) => {
          isSectionVisible = entries.some((entry) => entry.isIntersecting);
          if (isSectionVisible) startTimer();
          else stopTimer();
          syncClips();
        },
        { threshold: 0.05 }
      );
      io.observe(section);
    } else {
      isSectionVisible = true;
      startTimer();
      syncClips();
    }
  }

  function setupKingdomBannerVideo() {
    const video = document.querySelector(".kingdom-banner-media");
    if (!video || video.tagName !== "VIDEO") return;

    const reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      video.removeAttribute("autoplay");
      video.pause();
    } else {
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    }
  }

  function init() {
    setupChapterNav();
    setupDevCodeBackground();
    setupKingdomBannerVideo();
    setupTrimmedVideos();
    setupCelesteBerry();
    setupFactorioBelt();
    setupMusicPlayers();
    setupYouTubeClips();
    setupVhsSection();
    setupGalleryLightbox();
    setupCopyLink();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
