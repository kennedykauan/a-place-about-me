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

  function setupAstronomySection() {
    const section = document.getElementById("ato-astro");
    const canvas = document.getElementById("astro-canvas");
    if (!section || !canvas || typeof canvas.getContext !== "function") return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 384;
    const H = 216;
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;

    const targetLabelEl = document.getElementById("astro-target-label");
    const meteorBtn = document.getElementById("meteor-btn");
    const meteorCountEl = document.getElementById("meteor-count");
    const hotspots = Array.from(section.querySelectorAll(".astro-hotspot[data-astro-target]"));
    const pills = Array.from(section.querySelectorAll(".astro-pill[data-astro-select]"));
    const panels = Array.from(section.querySelectorAll("[data-astro-panel]"));
    const stepBtns = Array.from(section.querySelectorAll("[data-astro-step]"));

    const reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ASTROS = [
      { id: "saturno", label: "SATURNO", cx: 58, cy: 68, hw: 34, hh: 24 },
      { id: "lua", label: "LUA", cx: 140, cy: 58, hw: 24, hh: 23 },
      { id: "exoplaneta", label: "EXOPLANETAS", cx: 196, cy: 30, hw: 22, hh: 20 },
      { id: "buraco-negro", label: "BURACO NEGRO", cx: 248, cy: 68, hw: 28, hh: 22 },
      { id: "nebulosa", label: "NEBULOSA", cx: 328, cy: 60, hw: 29, hh: 26 }
    ];
    const ASTRO_BY_ID = Object.fromEntries(ASTROS.map((a) => [a.id, a]));
    const ASTRO_IDS = ASTROS.map((a) => a.id);

    let selectedId = ASTRO_IDS[0];
    let hoveredId = null;
    let meteorCount = 0;

    // PRNG determinístico (Mulberry32) para cena reproduzível
    function createRng(seed) {
      let a = seed >>> 0;
      return function () {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    // Matriz Bayer 4x4 normalizada (0..15/16) para dithering pixel art autêntico
    const BAYER4 = [
      [0 / 16, 8 / 16, 2 / 16, 10 / 16],
      [12 / 16, 4 / 16, 14 / 16, 6 / 16],
      [3 / 16, 11 / 16, 1 / 16, 9 / 16],
      [15 / 16, 7 / 16, 13 / 16, 5 / 16]
    ];

    function bayer(x, y) {
      return BAYER4[y & 3][x & 3];
    }

    function pickDithered(stops, t, x, y) {
      const clamped = Math.max(0, Math.min(1, t));
      let i = 0;
      while (i < stops.length - 2 && clamped > stops[i + 1][0]) i++;
      const a = stops[i];
      const b = stops[i + 1];
      const local = (clamped - a[0]) / (b[0] - a[0] || 1);
      return local > bayer(x, y) ? b[1] : a[1];
    }

    function setPx(data, x, y, rgb) {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
      const idx = (iy * W + ix) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }

    // Contornos das colinas (fiel ao rascunho ondulado + garoto à esquerda)
    function backHillY(x) {
      return Math.round(
        175 -
          Math.sin((x - 10) * 0.022) * 8 -
          Math.cos(x * 0.045 + 1.1) * 4 -
          Math.exp(-Math.pow((x - 295) / 55, 2)) * 10
      );
    }

    function frontHillY(x) {
      // Patamar suave em x≈48 onde o garoto observa o céu, subindo suavemente no centro-esquerda
      const mainPeak = Math.exp(-Math.pow((x - 146) / 38, 2)) * 14;
      const gentleLeft = Math.exp(-Math.pow((x - 18) / 26, 2)) * 4;
      const waveRight = Math.sin((x - 185) * 0.045) * 3.5 + Math.cos(x * 0.023) * 2.5;
      const farRise = Math.exp(-Math.pow((x - 365) / 40, 2)) * 7;
      return Math.round(182 - mainPeak - gentleLeft - waveRight - farRise);
    }

    // Checa se um ponto está próximo de um dos 5 astros (evita poluir com poeira de fundo)
    function distToClosestAstro(x, y) {
      let min = Infinity;
      for (const a of ASTROS) {
        const dx = x - a.cx;
        const dy = y - a.cy;
        const d = Math.hypot(dx, dy);
        if (d < min) min = d;
      }
      return min;
    }

    // Offscreen canvas pré-renderizado uma única vez
    const baseCanvas = document.createElement("canvas");
    baseCanvas.width = W;
    baseCanvas.height = H;
    const bctx = baseCanvas.getContext("2d");
    const img = bctx.createImageData(W, H);
    const data = img.data;

    // 1. Céu crepuscular com Bayer 4x4 dithering (roxo noturno → magenta → coral → pêssego)
    const SKY_STOPS = [
      [0.0, [8, 6, 18]],
      [0.16, [18, 11, 34]],
      [0.32, [34, 17, 53]],
      [0.48, [64, 26, 72]],
      [0.62, [104, 38, 82]],
      [0.74, [152, 56, 86]],
      [0.84, [196, 80, 86]],
      [0.93, [232, 121, 90]],
      [1.0, [247, 172, 108]]
    ];

    for (let y = 0; y < H; y++) {
      const baseT = y / 194;
      for (let x = 0; x < W; x++) {
        // Leve aquecimento radial atrás do horizonte próximo ao garoto
        const glow = Math.exp(-Math.pow((x - 108) / 140, 2)) * 0.045 * Math.pow(Math.min(1, y / 194), 2);
        const col = pickDithered(SKY_STOPS, baseT + glow, x, y);
        setPx(data, x, y, col);
      }
    }

    // 2. Poeira estelar estática no céu (densa no topo, quente e esparsa perto do horizonte)
    const bgRng = createRng(42077);
    const TOP_STAR_COLORS = [
      [217, 107, 99],
      [184, 86, 115],
      [243, 166, 124],
      [255, 230, 191],
      [230, 138, 112]
    ];
    for (let i = 0; i < 240; i++) {
      const x = Math.floor(bgRng() * W);
      const yBias = Math.pow(bgRng(), 1.9);
      const y = Math.floor(yBias * 140);
      if (y >= frontHillY(x) - 6) continue;
      if (distToClosestAstro(x, y) < 22) continue;
      const col = TOP_STAR_COLORS[Math.floor(bgRng() * TOP_STAR_COLORS.length)];
      setPx(data, x, y, col);
      if (bgRng() > 0.84 && y < 70) {
        setPx(data, x + 1, y, col);
        setPx(data, x, y + 1, col);
        setPx(data, x + 1, y + 1, col);
      }
    }

    // 3. Desenhar os 5 astros pixel a pixel

    // 3a. Saturno (cx: 58, cy: 68, r: 19)
    function drawSaturn() {
      const cx = 58;
      const cy = 68;
      const r = 16;
      const cosA = Math.cos(0.28);
      const sinA = Math.sin(0.28);

      function drawRingHalf(front) {
        for (let dy = -16; dy <= 16; dy++) {
          for (let dx = -34; dx <= 34; dx++) {
            const rx = dx * cosA + dy * sinA;
            const ry = -dx * sinA + dy * cosA;
            const e = (rx * rx) / (32 * 32) + (ry * ry) / (7.6 * 7.6);
            if (e < 0.34 || e > 1.0) continue;
            if (front ? ry < 0 : ry >= 0) continue;
            // Divisão de Cassini
            if (e > 0.69 && e < 0.76) continue;
            const band = (e - 0.34) / 0.66;
            let col;
            if (band < 0.25) col = [143, 103, 81];
            else if (band < 0.56) col = [243, 217, 168];
            else if (band < 0.72) col = [216, 178, 124];
            else col = [184, 134, 98];

            // Sombra sutil do planeta sobre o anel traseiro direito
            if (!front && dx > 4 && rx > 0 && Math.abs(ry) < 5.5 && e < 0.8) {
              col = [82, 46, 62];
            }
            setPx(data, cx + dx, cy + dy, col);
          }
        }
      }

      drawRingHalf(false);

      const SAT_STOPS = [
        [0.0, [48, 25, 58]],
        [0.24, [110, 58, 78]],
        [0.52, [194, 129, 92]],
        [0.78, [223, 174, 115]],
        [1.0, [249, 224, 174]]
      ];
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > r * r) continue;
          const nx = dx / r;
          const ny = dy / r;
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          // Luz quente vindo de baixo-esquerda (horizonte)
          const light = Math.max(0, Math.min(1, (-0.38 * nx + 0.58 * ny + 0.7 * nz) * 0.85 + 0.12));
          // Faixas atmosféricas inclinadas
          const lat = -nx * 0.28 + ny * 0.96;
          const stripe = Math.sin(lat * 11.5) * 0.08 + Math.cos(lat * 21.0) * 0.03;
          const col = pickDithered(SAT_STOPS, light + stripe, cx + dx, cy + dy);
          setPx(data, cx + dx, cy + dy, col);
        }
      }

      drawRingHalf(true);
    }

    // 3b. Lua (cx: 140, cy: 58, r: 17)
    function drawMoon() {
      const cx = 140;
      const cy = 58;
      const r = 17;
      const craters = [
        { x: -6, y: -5, cr: 3.4 },
        { x: 5, y: -7, cr: 2.2 },
        { x: 3, y: 4, cr: 4.1 },
        { x: -8, y: 6, cr: 2.5 },
        { x: 10, y: 1, cr: 1.9 },
        { x: -1, y: -1, cr: 2.0 }
      ];
      const MOON_STOPS = [
        [0.0, [44, 29, 64]],
        [0.25, [104, 88, 128]],
        [0.54, [168, 152, 178]],
        [0.8, [224, 206, 210]],
        [1.0, [255, 241, 214]]
      ];
      const MARE_STOPS = [
        [0.0, [36, 23, 54]],
        [0.35, [86, 72, 108]],
        [0.68, [138, 124, 150]],
        [1.0, [202, 184, 190]]
      ];

      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > r * r) continue;
          const nx = dx / r;
          const ny = dy / r;
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          // Iluminação gibosa quente vinda da esquerda/baixo
          let light = (-0.52 * nx + 0.42 * ny + 0.72 * nz) * 0.8 + 0.14;
          const mareVal =
            Math.sin(nx * 3.8 + 0.7) * Math.cos(ny * 3.1 - 0.5) +
            Math.sin((nx + ny) * 2.7) * 0.35;
          let isMare = mareVal > 0.32;

          for (const c of craters) {
            const cd = Math.hypot(dx - c.x, dy - c.y);
            if (cd < c.cr - 0.9) {
              light -= 0.14;
              isMare = true;
            } else if (cd < c.cr + 0.25) {
              if (dx - c.x < 0 && dy - c.y > 0) light += 0.16;
              else light -= 0.1;
            }
          }

          const col = pickDithered(isMare ? MARE_STOPS : MOON_STOPS, light, cx + dx, cy + dy);
          setPx(data, cx + dx, cy + dy, col);
        }
      }
    }

    // 3c. Exoplaneta oceânico (cx: 196, cy: 30, r: 14)
    function drawExoplanet() {
      const cx = 196;
      const cy = 30;
      const r = 14;
      const EXO_STOPS = [
        [0.0, [18, 21, 51]],
        [0.24, [34, 52, 108]],
        [0.52, [46, 118, 174]],
        [0.78, [78, 182, 214]],
        [1.0, [164, 244, 255]]
      ];
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > r * r) continue;
          const nx = dx / r;
          const ny = dy / r;
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const light = Math.max(0, Math.min(1, (-0.18 * nx + 0.62 * ny + 0.72 * nz) * 0.85 + 0.12));
          const cloud =
            Math.sin(ny * 10.5 + Math.sin(nx * 3.8) * 1.1) * 0.6 +
            Math.cos(nx * 3.2 - ny * 4.5) * 0.4;
          let col = pickDithered(EXO_STOPS, light, cx + dx, cy + dy);
          if (cloud > 0.58 && light > 0.3 && Math.abs(ny) < 0.85) {
            col = light > 0.68 ? [242, 248, 255] : [176, 212, 236];
          }
          // Rim-light coral bem fino na base do horizonte
          if (ny > 0.78 && nz < 0.58 && (dx + dy) % 2 === 0) {
            col = [244, 174, 146];
          }
          setPx(data, cx + dx, cy + dy, col);
        }
      }
    }

    // 3d. Buraco Negro estilo Gargantua (cx: 248, cy: 68)
    function drawBlackHole() {
      const cx = 248;
      const cy = 68;
      const coreR = 9;
      const cosA = Math.cos(0.11);
      const sinA = Math.sin(0.11);

      const DISK_STOPS = [
        [0.0, [118, 40, 74]],
        [0.28, [206, 86, 74]],
        [0.62, [247, 168, 92]],
        [0.9, [255, 224, 148]],
        [1.0, [255, 248, 224]]
      ];

      // Halo gravitacional superior/inferior (lente gravitacional)
      for (let dy = -16; dy <= 16; dy++) {
        for (let dx = -16; dx <= 16; dx++) {
          const d = Math.hypot(dx, dy);
          if (d >= coreR + 0.5 && d <= coreR + 4.8) {
            const intensity = 1 - (d - coreR - 0.5) / 4.3;
            const verticalBoost = Math.abs(dy) / (d || 1);
            const t = intensity * (0.65 + verticalBoost * 0.45);
            if (t > 0.28) {
              setPx(data, cx + dx, cy + dy, pickDithered(DISK_STOPS, t, cx + dx, cy + dy));
            }
          }
        }
      }

      // Metade traseira do disco de acreção
      for (let dy = -14; dy <= 14; dy++) {
        for (let dx = -28; dx <= 28; dx++) {
          const rx = dx * cosA + dy * sinA;
          const ry = -dx * sinA + dy * cosA;
          const e = (rx * rx) / (26 * 26) + (ry * ry) / (4.4 * 4.4);
          if (ry >= 0 || e > 1.0 || e < 0.14) continue;
          const radial = 1 - Math.sqrt(e);
          const doppler = rx < 0 ? 0.18 : -0.06;
          setPx(data, cx + dx, cy + dy, pickDithered(DISK_STOPS, radial * 0.95 + doppler + 0.12, cx + dx, cy + dy));
        }
      }

      // Horizonte de eventos (negro absoluto) + anel de fótons de 1px
      for (let dy = -coreR - 1; dy <= coreR + 1; dy++) {
        for (let dx = -coreR - 1; dx <= coreR + 1; dx++) {
          const d = Math.hypot(dx, dy);
          if (d <= coreR) {
            setPx(data, cx + dx, cy + dy, [5, 3, 10]);
          } else if (d <= coreR + 1.05) {
            setPx(data, cx + dx, cy + dy, (dx < 0 ? [255, 240, 198] : [247, 178, 102]));
          }
        }
      }

      // Metade frontal do disco de acreção cortando o horizonte de eventos
      for (let dy = -14; dy <= 14; dy++) {
        for (let dx = -28; dx <= 28; dx++) {
          const rx = dx * cosA + dy * sinA;
          const ry = -dx * sinA + dy * cosA;
          const e = (rx * rx) / (26 * 26) + (ry * ry) / (4.2 * 4.2);
          if (ry < 0 || e > 1.0 || e < 0.08) continue;
          const radial = 1 - Math.sqrt(e);
          const centerBand = 1 - Math.abs(ry) / 4.2;
          const doppler = rx < 0 ? 0.16 : -0.08;
          const t = radial * 0.55 + centerBand * 0.55 + doppler;
          setPx(data, cx + dx, cy + dy, pickDithered(DISK_STOPS, t, cx + dx, cy + dy));
        }
      }
    }

    // 3e. Nebulosa planetária (inspirada na Nebulosa da Hélice) em cx: 328, cy: 60
    function drawNebula() {
      const cx = 328;
      const cy = 60;
      const OUTER_STOPS = [
        [0.0, [48, 20, 56]],
        [0.32, [118, 42, 88]],
        [0.62, [196, 76, 98]],
        [0.85, [238, 130, 96]],
        [1.0, [252, 192, 132]]
      ];
      const INNER_STOPS = [
        [0.0, [42, 48, 92]],
        [0.4, [82, 162, 192]],
        [0.75, [154, 228, 232]],
        [1.0, [218, 186, 238]]
      ];

      for (let dy = -26; dy <= 26; dy++) {
        for (let dx = -28; dx <= 28; dx++) {
          const ex = dx * 0.92 + dy * 0.18;
          const ey = -dx * 0.16 + dy * 1.06;
          const ang = Math.atan2(ey, ex);
          const wobble = Math.sin(ang * 3 + 0.6) * 0.9 + Math.cos(ang * 5 - 1.1) * 0.55;
          const d = Math.hypot(ex, ey) + wobble;

          if (d > 25.0) continue;

          if (d >= 11.5 && d <= 25.0) {
            const ringPos = 1 - Math.abs(d - 18.0) / 7.0;
            const knot = Math.sin(ang * 9 + d * 0.35) * 0.12 + Math.cos(ang * 13) * 0.06;
            const t = ringPos + knot;
            if (t > 0.18 && t > bayer(cx + dx, cy + dy) * 0.78) {
              setPx(data, cx + dx, cy + dy, pickDithered(OUTER_STOPS, t, cx + dx, cy + dy));
            }
          }
          if (d >= 5.5 && d <= 14.5) {
            const innerPos = 1 - Math.abs(d - 10.2) / 4.6;
            const t = innerPos + Math.cos(ang * 6 - 0.4) * 0.1;
            if (t > 0.22 && t > bayer(cx + dx, cy + dy) * 0.72) {
              setPx(data, cx + dx, cy + dy, pickDithered(INNER_STOPS, t, cx + dx, cy + dy));
            }
          }
        }
      }

      // Centro profundo e anã branca brilhante
      setPx(data, cx, cy, [255, 255, 255]);
      setPx(data, cx - 1, cy, [255, 232, 184]);
      setPx(data, cx + 1, cy, [255, 232, 184]);
      setPx(data, cx, cy - 1, [255, 232, 184]);
      setPx(data, cx, cy + 1, [255, 232, 184]);
    }

    drawSaturn();
    drawMoon();
    drawExoplanet();
    drawBlackHole();
    drawNebula();

    // 4. Colinas onduladas em 2 planos (silhueta escura + rim-light sutil do horizonte)
    for (let x = 0; x < W; x++) {
      const by = backHillY(x);
      for (let y = by; y < H; y++) {
        setPx(data, x, y, y === by ? [54, 24, 58] : [26, 13, 38]);
      }

      const fy = frontHillY(x);
      for (let y = fy; y < H; y++) {
        if (y === fy) {
          setPx(data, x, y, x % 3 === 0 ? [150, 60, 80] : [76, 30, 62]);
        } else {
          setPx(data, x, y, [9, 7, 18]);
        }
      }
    }

    bctx.putImageData(img, 0, 0);

    // 5. Elementos animados determinísticos
    const animRng = createRng(90013);

    // Estrelas cintilantes (tanto no topo quanto esparsas douradas perto do horizonte)
    const twinkleStars = [];
    for (let i = 0; i < 62; i++) {
      const isLow = i < 24;
      const x = Math.floor(8 + animRng() * (W - 16));
      const y = isLow
        ? Math.floor(96 + animRng() * 72)
        : Math.floor(6 + animRng() * 98);
      if (y >= frontHillY(x) - 8) continue;
      if (distToClosestAstro(x, y) < 23) continue;
      twinkleStars.push({
        x,
        y,
        phase: animRng() * Math.PI * 2,
        speed: 1.2 + animRng() * 2.2,
        cross: isLow ? animRng() > 0.58 : animRng() > 0.85,
        color: isLow
          ? animRng() > 0.35
            ? "#ffe29f"
            : "#fff6dd"
          : animRng() > 0.45
            ? "#f7b286"
            : "#ffe8c8"
      });
    }

    // Estrelinhas dentro da nebulosa
    const nebulaStars = [
      { dx: -14, dy: -6, p: 0.4 },
      { dx: 11, dy: 8, p: 2.1 },
      { dx: -7, dy: 12, p: 3.7 },
      { dx: 15, dy: -10, p: 5.0 }
    ];

    // Relva pixelada oscilando ao vento ao longo de frontHillY(x)
    const grassBlades = [];
    for (let x = 2; x < W - 2; x += 3) {
      if (x >= 40 && x <= 57) continue; // espaço livre imediato aos pés do garoto
      if (animRng() < 0.28) continue;
      grassBlades.push({
        x: x + Math.floor(animRng() * 2),
        y: frontHillY(x),
        h: 2 + Math.floor(animRng() * 5),
        lean: animRng() > 0.5 ? 1 : -1,
        phase: x * 0.08 + animRng() * 1.4,
        lit: animRng() > 0.65
      });
    }

    // Sprite em pixel art do garoto em silhueta olhando para o céu (com rim-light quente)
    // S = silhueta #06040d | R = rim-light coral #ea7d5c | H = brilho dourado #ffd59a
    const BOY_SPRITE_A = [
      "....H..H........",
      "...HSSSHH.......",
      "..HSSSSSSRH.....",
      "..SSSSSSSSSR....",
      "..SSSSSSSSSRH...",
      "...SSSSSSSSRH...",
      "...SSSSSSSSRH...",
      "....SSSSSSSR....",
      ".....SSSSSR.....",
      "....HSSSSRH.....",
      "...RSSSSSSSR....",
      "...RSSSSSSSR....",
      "..RSSSSSSSSSR...",
      "..RSSSSSSSSSR...",
      "..RSSSSSSSSSR...",
      "..RSSSSSSSSSR...",
      "..RSSSSSSSSSR...",
      "..RSSSSSSSSSR...",
      "..RSSSSSSSSSR...",
      "..RSSSSSSSSSR...",
      "..R.SSSSSSSS.R..",
      "....SSSSSSSS....",
      "....SSSSSSSS....",
      "...SSSS..SSSS...",
      "...SSS...SSSS...",
      "...SSS...SSSS...",
      "...SSS...SSSS...",
      "...SSS....SSS...",
      "...SSS....SSS...",
      "...SS.....SSS...",
      "...SS.....SSS...",
      "..SSS.....SSSS.."
    ];
    const BOY_SPRITE_B = BOY_SPRITE_A.slice();
    BOY_SPRITE_B[0] = "...H..H.........";
    BOY_SPRITE_B[1] = "..HSSSSHH.......";

    function drawBoy(timeSec) {
      const sprite = Math.floor(timeSec / 1.8) % 2 === 0 ? BOY_SPRITE_A : BOY_SPRITE_B;
      const ox = 40;
      const oy = frontHillY(48) - sprite.length + 1;
      for (let r = 0; r < sprite.length; r++) {
        const row = sprite[r];
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch === ".") continue;
          if (ch === "S") ctx.fillStyle = "#06040d";
          else if (ch === "R") ctx.fillStyle = "#ea7d5c";
          else ctx.fillStyle = "#ffd59a";
          ctx.fillRect(ox + c, oy + r, 1, 1);
        }
      }
    }

    // Estrelas cadentes (meteoros)
    const meteors = [];
    let nextAutoMeteor = 3.6;

    function spawnMeteor(manual) {
      const startX = manual
        ? Math.floor(40 + Math.random() * 210)
        : Math.floor(20 + Math.random() * 240);
      const startY = Math.floor(6 + Math.random() * 44);
      const len = manual ? 18 + Math.floor(Math.random() * 8) : 14 + Math.floor(Math.random() * 6);
      meteors.push({
        x: startX,
        y: startY,
        vx: 118 + Math.random() * 52,
        vy: 50 + Math.random() * 26,
        len,
        life: 0,
        maxLife: 0.72 + Math.random() * 0.28
      });
    }

    function drawBracket(astro, color, pulseOffset) {
      const left = Math.round(astro.cx - astro.hw - pulseOffset);
      const right = Math.round(astro.cx + astro.hw + pulseOffset);
      const top = Math.round(astro.cy - astro.hh - pulseOffset);
      const bottom = Math.round(astro.cy + astro.hh + pulseOffset);
      const arm = 4;

      ctx.fillStyle = color;
      // Top-left
      ctx.fillRect(left, top, arm, 1);
      ctx.fillRect(left, top, 1, arm);
      // Top-right
      ctx.fillRect(right - arm + 1, top, arm, 1);
      ctx.fillRect(right, top, 1, arm);
      // Bottom-left
      ctx.fillRect(left, bottom, arm, 1);
      ctx.fillRect(left, bottom - arm + 1, 1, arm);
      // Bottom-right
      ctx.fillRect(right - arm + 1, bottom, arm, 1);
      ctx.fillRect(right, bottom - arm + 1, 1, arm);
    }

    function drawStarCross(x, y, size, coreCol, haloCol) {
      ctx.fillStyle = haloCol;
      ctx.fillRect(x - size, y, size * 2 + 1, 1);
      ctx.fillRect(x, y - size, 1, size * 2 + 1);
      ctx.fillStyle = coreCol;
      ctx.fillRect(x, y, 1, 1);
    }

    function renderFrame(timeSec, dt) {
      ctx.drawImage(baseCanvas, 0, 0);

      // Estrelas cintilantes
      for (const s of twinkleStars) {
        const wave = Math.sin(timeSec * s.speed + s.phase);
        if (wave < -0.55) continue;
        if (s.cross && wave > 0.52) {
          drawStarCross(s.x, s.y, wave > 0.86 ? 2 : 1, "#fffaf0", s.color);
        } else {
          ctx.fillStyle = wave > 0.2 ? "#fff6dd" : s.color;
          ctx.fillRect(s.x, s.y, 1, 1);
        }
      }

      // Micro-animação: Saturno (brilhos nos anéis)
      const satPhase = (timeSec * 0.45) % 1;
      const sx1 = Math.round(58 + Math.cos(satPhase * Math.PI * 2) * 28);
      const sy1 = Math.round(68 + Math.sin(satPhase * Math.PI * 2) * 6);
      if (sy1 >= 68) {
        ctx.fillStyle = "#fff8dc";
        ctx.fillRect(sx1, sy1, 1, 1);
      }

      // Micro-animação: Lua (brilho na borda iluminada)
      if (Math.sin(timeSec * 1.4) > 0.35) {
        ctx.fillStyle = "#fffaf0";
        ctx.fillRect(126, 65, 1, 1);
      }

      // Micro-animação: Exoplaneta (pequena lua orbitando)
      const moonAng = timeSec * 0.85;
      const mx = Math.round(196 + Math.cos(moonAng) * 20);
      const my = Math.round(30 + Math.sin(moonAng) * 5.5);
      const moonInFront = Math.sin(moonAng) >= 0;
      const behindPlanet = !moonInFront && Math.hypot(mx - 196, my - 30) < 14.5;
      if (!behindPlanet) {
        ctx.fillStyle = "#d8f0ff";
        ctx.fillRect(mx, my, 2, 2);
        ctx.fillStyle = "#5c8cb8";
        ctx.fillRect(mx + 1, my + 1, 1, 1);
      }

      // Micro-animação: Buraco Negro (pontos quentes no disco de acreção)
      for (let i = 0; i < 3; i++) {
        const bhAng = timeSec * 1.9 + i * 2.1;
        const bx = Math.round(248 + Math.cos(bhAng) * 18);
        const by = Math.round(68 + Math.sin(bhAng) * 3.1 - (bx - 248) * 0.1);
        const inFront = Math.sin(bhAng) >= 0;
        if (inFront || Math.hypot(bx - 248, by - 68) > 10.5) {
          ctx.fillStyle = i === 0 ? "#fff9e6" : "#ffd98e";
          ctx.fillRect(bx, by, 1, 1);
        }
      }

      // Micro-animação: Nebulosa (pulsação da anã branca e estrelas internas)
      const nebPulse = Math.sin(timeSec * 1.8);
      drawStarCross(328, 60, nebPulse > 0.35 ? 2 : 1, "#ffffff", "#ffe6b0");
      for (const ns of nebulaStars) {
        if (Math.sin(timeSec * 2.0 + ns.p) > 0.25) {
          ctx.fillStyle = "#fff4d2";
          ctx.fillRect(328 + ns.dx, 60 + ns.dy, 1, 1);
        }
      }

      // Meteoros / estrelas cadentes
      if (!reducedMotion && dt > 0) {
        nextAutoMeteor -= dt;
        if (nextAutoMeteor <= 0) {
          spawnMeteor(false);
          nextAutoMeteor = 4.2 + Math.random() * 3.4;
        }
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const progress = m.life / m.maxLife;
        if (progress >= 1 || m.x > W + 24 || m.y > H) {
          meteors.splice(i, 1);
          continue;
        }

        const dirLen = Math.hypot(m.vx, m.vy) || 1;
        const dx = m.vx / dirLen;
        const dy = m.vy / dirLen;
        for (let t = 0; t < m.len; t++) {
          const px = Math.round(m.x - dx * t);
          const py = Math.round(m.y - dy * t);
          if (py >= frontHillY(px) - 2) continue;
          if (t < 2) ctx.fillStyle = "#fffaf0";
          else if (t < 6) ctx.fillStyle = "#ffd98e";
          else if (t < 11) ctx.fillStyle = "#ea765b";
          else ctx.fillStyle = "#7b2e5a";
          ctx.fillRect(px, py, 1, 1);
        }
      }

      // Relva oscilando suavemente ao vento
      for (const g of grassBlades) {
        const sway = Math.round(Math.sin(timeSec * 1.6 + g.phase) * 0.7);
        for (let s = 1; s <= g.h; s++) {
          const gx = g.x + (s > g.h - 2 ? g.lean + sway : 0);
          const gy = g.y - s;
          ctx.fillStyle = g.lit && s === g.h ? "#5e2948" : "#090712";
          ctx.fillRect(gx, gy, 1, 1);
        }
      }

      // Garoto em silhueta
      drawBoy(timeSec);

      // Retículos de hover e seleção
      if (hoveredId && hoveredId !== selectedId && ASTRO_BY_ID[hoveredId]) {
        drawBracket(ASTRO_BY_ID[hoveredId], "rgba(248, 238, 244, 0.75)", 0);
      }
      if (ASTRO_BY_ID[selectedId]) {
        const pulse = reducedMotion ? 0 : Math.sin(timeSec * 3.0) > 0.25 ? 1 : 0;
        drawBracket(ASTRO_BY_ID[selectedId], "#ffd98e", pulse);
      }
    }

    // Sincronização de seleção entre hotspots, pílulas, HUD e fichas
    function selectAstro(id) {
      if (!ASTRO_BY_ID[id]) return;
      selectedId = id;
      hotspots.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.astroTarget === id));
      });
      pills.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.astroSelect === id));
      });
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.astroPanel !== id;
      });
      if (targetLabelEl) {
        targetLabelEl.textContent = ASTRO_BY_ID[id].label;
      }
      if (reducedMotion || !isVisible) {
        renderFrame(0, 0);
      }
    }

    hotspots.forEach((btn) => {
      const id = btn.dataset.astroTarget;
      btn.addEventListener("click", () => selectAstro(id));
      btn.addEventListener("mouseenter", () => {
        hoveredId = id;
        if (reducedMotion) renderFrame(0, 0);
      });
      btn.addEventListener("mouseleave", () => {
        hoveredId = null;
        if (reducedMotion) renderFrame(0, 0);
      });
      btn.addEventListener("focus", () => {
        hoveredId = id;
        if (reducedMotion) renderFrame(0, 0);
      });
      btn.addEventListener("blur", () => {
        hoveredId = null;
        if (reducedMotion) renderFrame(0, 0);
      });
    });

    pills.forEach((btn) => {
      const id = btn.dataset.astroSelect;
      btn.addEventListener("click", () => selectAstro(id));
      btn.addEventListener("mouseenter", () => {
        hoveredId = id;
        if (reducedMotion) renderFrame(0, 0);
      });
      btn.addEventListener("mouseleave", () => {
        hoveredId = null;
        if (reducedMotion) renderFrame(0, 0);
      });
    });

    stepBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const delta = parseInt(btn.dataset.astroStep || "1", 10);
        const idx = ASTRO_IDS.indexOf(selectedId);
        const nextIdx = (idx + delta + ASTRO_IDS.length) % ASTRO_IDS.length;
        selectAstro(ASTRO_IDS[nextIdx]);
      });
    });

    if (meteorBtn) {
      meteorBtn.addEventListener("click", () => {
        meteorCount += 1;
        if (meteorCountEl) meteorCountEl.textContent = String(meteorCount);
        meteorBtn.setAttribute(
          "aria-label",
          "Disparar estrela cadente no céu (" +
            meteorCount +
            (meteorCount === 1 ? " disparada)" : " disparadas)")
        );
        meteorBtn.classList.remove("is-popping");
        void meteorBtn.offsetWidth;
        meteorBtn.classList.add("is-popping");
        if (!reducedMotion) {
          spawnMeteor(true);
        }
      });
    }

    // Loop de animação limitado a ~12 FPS para visual autêntico de pixel art
    let rafId = null;
    let isVisible = true;
    let lastNow = 0;
    let accumulator = 0;
    let elapsedSec = 0;
    const FRAME_STEP = 1 / 12;

    function tick(now) {
      if (!isVisible) {
        rafId = null;
        return;
      }
      const rawDt = Math.min(0.1, lastNow ? (now - lastNow) / 1000 : FRAME_STEP);
      lastNow = now;
      accumulator += rawDt;

      if (accumulator >= FRAME_STEP) {
        const step = accumulator;
        accumulator = 0;
        elapsedSec += step;
        renderFrame(elapsedSec, step);
      }
      rafId = window.requestAnimationFrame(tick);
    }

    function start() {
      if (reducedMotion || rafId !== null || !isVisible) return;
      lastNow = 0;
      rafId = window.requestAnimationFrame(tick);
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    selectAstro(selectedId);
    renderFrame(0, 0);

    if (!reducedMotion && typeof IntersectionObserver === "function") {
      const io = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
          if (isVisible) start();
          else stop();
        },
        { threshold: 0.05 }
      );
      io.observe(section);
    } else {
      start();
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
    setupAstronomySection();
    setupGalleryLightbox();
    setupCopyLink();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
