/**
 * SETS Challenge — DS 102 Mini-game
 * Modes: identification, operations, venn drag-drop, timed challenge
 */

(function () {
  "use strict";

  const THEME_KEY = "ds102-sets-theme";
  const HIGHSCORE_KEY = "ds102-sets-highscore";
  const LEVEL_KEY = "ds102-sets-game-level";

  const MAX_LIVES = 3;
  const TIMED_SECONDS = 60;
  const QUESTIONS_PER_RUN = 8;
  const VENN_ROUNDS = 4;

  const MODE_LABELS = {
    identify: "Set Identification",
    operations: "Operations Challenge",
    venn: "Venn Drag & Drop",
    timed: "Timed Challenge",
  };

  /* ------------------------------------------------------------------ state */
  const state = {
    mode: null,
    score: 0,
    lives: MAX_LIVES,
    streak: 0,
    multiplier: 1,
    level: 1,
    questionIndex: 0,
    totalQuestions: QUESTIONS_PER_RUN,
    currentQuestion: null,
    timerId: null,
    timeLeft: TIMED_SECONDS,
    vennPlacements: {},
    answered: false,
  };

  /* ------------------------------------------------------------------ DOM */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const views = {
    hub: $("#view-hub"),
    play: $("#view-play"),
    gameover: $("#view-gameover"),
  };

  const hud = {
    wrap: $("#header-stats"),
    score: $("#hud-score"),
    timer: $("#hud-timer"),
    timerWrap: $("#hud-timer-wrap"),
    multiplier: $("#hud-multiplier"),
    streakWrap: $("#hud-streak-wrap"),
    lives: $("#hud-lives"),
  };

  const play = {
    label: $("#play-mode-label"),
    stage: $("#play-stage"),
    content: $("#play-content"),
    actions: $("#play-actions"),
    feedback: $("#feedback-banner"),
  };

  /* ------------------------------------------------------------------ storage */
  function loadNumber(key, fallback) {
    try {
      const v = parseInt(localStorage.getItem(key), 10);
      return Number.isFinite(v) ? v : fallback;
    } catch {
      return fallback;
    }
  }

  function saveNumber(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (_) {}
  }

  function getHighScore() {
    return loadNumber(HIGHSCORE_KEY, 0);
  }

  function maybeSetHighScore(score) {
    const best = getHighScore();
    if (score > best) {
      saveNumber(HIGHSCORE_KEY, score);
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ theme (sync with main site) */
  function applyTheme(theme) {
    const valid = ["default", "dark", "light"];
    const chosen = valid.includes(theme) ? theme : "default";
    document.documentElement.setAttribute("data-theme", chosen);
    $$(".theme-btn").forEach((btn) => {
      const active = btn.dataset.theme === chosen;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    try {
      localStorage.setItem(THEME_KEY, chosen);
    } catch (_) {}
  }

  function initTheme() {
    let saved = "default";
    try {
      saved = localStorage.getItem(THEME_KEY) || "default";
    } catch (_) {}
    applyTheme(saved);

    const panel = $(".game-theme-panel");
    $("#theme-fab")?.addEventListener("click", (e) => {
      e.stopPropagation();
      panel?.classList.toggle("is-open");
    });
    $$(".theme-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyTheme(btn.dataset.theme));
    });
    document.addEventListener("click", (e) => {
      if (!panel?.contains(e.target)) panel?.classList.remove("is-open");
    });
  }

  /* ------------------------------------------------------------------ sound placeholders */
  function playSound(type) {
    const map = {
      correct: $("#sfx-correct"),
      wrong: $("#sfx-wrong"),
      tick: $("#sfx-tick"),
    };
    const el = map[type];
    /* Connect MP3 paths when available, e.g. el.src = 'audio/correct.mp3' */
    if (el?.src) {
      el.currentTime = 0;
      el.play().catch(() => {});
    }
  }

  /* ------------------------------------------------------------------ confetti */
  let confettiFrame = null;
  const confettiParticles = [];

  function burstConfetti() {
    const canvas = $("#confetti-canvas");
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3dffc8";
    const colors = [accent, "#6b8cff", "#ffffff"];

    for (let i = 0; i < 48; i++) {
      confettiParticles.push({
        x: canvas.width / 2,
        y: canvas.height * 0.4,
        vx: (Math.random() - 0.5) * 10,
        vy: Math.random() * -12 - 4,
        r: Math.random() * 5 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
      });
    }

    if (confettiFrame) cancelAnimationFrame(confettiFrame);

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      confettiParticles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        p.life -= 0.018;
        if (p.life <= 0) return;
        alive = true;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.r, p.r * 0.6);
      });
      ctx.globalAlpha = 1;
      if (alive) confettiFrame = requestAnimationFrame(draw);
      else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiFrame = null;
        confettiParticles.length = 0;
      }
    }
    draw();
  }

  /* ------------------------------------------------------------------ views */
  function showView(name) {
    Object.entries(views).forEach(([key, el]) => {
      if (!el) return;
      const active = key === name;
      el.classList.toggle("is-active", active);
      el.hidden = !active;
    });
  }

  function updateHub() {
    state.level = loadNumber(LEVEL_KEY, 1);
    $("#hub-highscore").textContent = String(getHighScore());
    $("#hub-level").textContent = String(state.level);
    const pct = Math.min(100, state.level * 10);
    $("#hub-progress-fill").style.width = `${pct}%`;
    const bar = $("#hub-progress-bar");
    if (bar) bar.setAttribute("aria-valuenow", String(state.level));
  }

  /* ------------------------------------------------------------------ HUD */
  function renderLives() {
    if (!hud.lives) return;
    hud.lives.innerHTML = "";
    for (let i = 0; i < MAX_LIVES; i++) {
      const span = document.createElement("span");
      span.className = "heart" + (i >= state.lives ? " is-lost" : "");
      span.textContent = "♥";
      span.setAttribute("aria-hidden", "true");
      hud.lives.appendChild(span);
    }
    hud.lives.setAttribute("aria-label", `${state.lives} lives remaining`);
  }

  function updateHud() {
    if (hud.score) hud.score.textContent = String(state.score);
    if (hud.multiplier) hud.multiplier.textContent = String(state.multiplier);
    renderLives();

    const timed = state.mode === "timed";
    if (hud.timerWrap) hud.timerWrap.hidden = !timed;
    if (hud.streakWrap) hud.streakWrap.hidden = !timed;
    if (hud.timer) {
      hud.timer.textContent = String(state.timeLeft);
      hud.timerWrap?.classList.toggle("is-low", state.timeLeft <= 10);
    }
  }

  function showHud(show) {
    if (hud.wrap) hud.wrap.hidden = !show;
    updateHud();
  }

  /* ------------------------------------------------------------------ question generators */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function setToString(s) {
    if (!s.size) return "∅";
    return "{" + [...s].sort((a, b) => a - b).join(", ") + "}";
  }

  function generateIdentifyQuestion() {
    const pool = [
      {
        prompt: "Which type of set has no elements?",
        answer: "Empty Set",
        options: ["Finite Set", "Empty Set", "Universal Set", "Subset"],
      },
      {
        prompt: "ℕ = {1, 2, 3, …} is an example of:",
        answer: "Infinite Set",
        options: ["Finite Set", "Infinite Set", "Empty Set", "Singleton Set"],
      },
      {
        prompt: "A = {2, 4, 6} can be listed completely. This is a:",
        answer: "Finite Set",
        options: ["Infinite Set", "Finite Set", "Universal Set", "Power Set"],
      },
      {
        prompt: "If every element of A is in B, then A is a:",
        answer: "Subset",
        options: ["Universal Set", "Subset", "Complement", "Union"],
      },
      {
        prompt: "Sets with exactly the same elements are:",
        answer: "Equal Sets",
        options: ["Equivalent Sets", "Equal Sets", "Disjoint Sets", "Proper Subsets"],
      },
      {
        prompt: "Sets with the same number of elements (cardinality) are:",
        answer: "Equivalent Sets",
        options: ["Equal Sets", "Equivalent Sets", "Empty Set", "Universal Set"],
      },
      {
        prompt: "The set containing all objects under discussion is the:",
        answer: "Universal Set",
        options: ["Empty Set", "Power Set", "Universal Set", "Subset"],
      },
      {
        prompt: "{7} is a set with exactly one element — a:",
        answer: "Singleton Set",
        options: ["Empty Set", "Singleton Set", "Infinite Set", "Universal Set"],
      },
    ];
    const diff = Math.min(state.level - 1, pool.length - 1);
    const q = pool[randInt(0, pool.length - 1)];
    return {
      type: "mc",
      prompt: q.prompt,
      answer: q.answer,
      options: shuffle(q.options),
    };
  }

  function generateOperationsQuestion() {
    const size = Math.min(3 + Math.floor(state.level / 2), 5);
    const universe = new Set();
    while (universe.size < size + 2) {
      universe.add(randInt(1, 9));
    }
    const uArr = [...universe];
    const aArr = shuffle(uArr).slice(0, randInt(2, size));
    const bArr = shuffle(uArr).slice(0, randInt(2, size));
    const A = new Set(aArr);
    const B = new Set(bArr);
    const U = new Set(uArr);

    const ops = [
      {
        label: "A ∪ B",
        compute: () => new Set([...A, ...B]),
      },
      {
        label: "A ∩ B",
        compute: () => new Set([...A].filter((x) => B.has(x))),
      },
      {
        label: "A − B",
        compute: () => new Set([...A].filter((x) => !B.has(x))),
      },
      {
        label: "A′ (complement in U)",
        compute: () => new Set([...U].filter((x) => !A.has(x))),
      },
    ];
    const op = ops[randInt(0, ops.length - 1)];
    const result = op.compute();
    const correct = setToString(result);

    const wrong = new Set();
    while (wrong.size < 3) {
      const fake = new Set(shuffle(uArr).slice(0, randInt(0, uArr.length)));
      const s = setToString(fake);
      if (s !== correct) wrong.add(s);
    }

    return {
      type: "mc",
      prompt: `Given U = ${setToString(U)}, A = ${setToString(A)}, B = ${setToString(B)}. Find:`,
      sub: op.label,
      answer: correct,
      options: shuffle([correct, ...wrong]),
      display: `A = ${setToString(A)}\nB = ${setToString(B)}`,
    };
  }

  function generateVennRound() {
    /* Build consistent A/B sets so labels always match correct zones */
    const aOnly = [randInt(1, 9), randInt(10, 18)];
    const bOnly = [randInt(19, 27)];
    const both = [randInt(28, 36)];
    const A = new Set([...aOnly, ...both]);
    const B = new Set([...bOnly, ...both]);

    const pools = {
      a: aOnly.map((value) => ({ value, zone: "a" })),
      b: bOnly.map((value) => ({ value, zone: "b" })),
      both: both.map((value) => ({ value, zone: "both" })),
    };

    const count = Math.min(5, 3 + Math.min(state.level, 2));
    const picked = [pools.a[0], pools.b[0], pools.both[0]].filter(Boolean);
    const extras = shuffle([
      ...pools.a.slice(1),
      ...pools.b.slice(1),
      ...pools.both.slice(1),
    ]);
    while (picked.length < count && extras.length) {
      picked.push(extras.pop());
    }

    const fmt = (s) => [...s].sort((x, y) => x - y).join(", ");

    return {
      type: "venn",
      prompt: "Place each value in the correct region.",
      items: shuffle(picked),
      setsLabel: `A = {${fmt(A)}}  ·  B = {${fmt(B)}}`,
    };
  }

  function nextQuestion() {
    if (state.mode === "identify") return generateIdentifyQuestion();
    if (state.mode === "operations") return generateOperationsQuestion();
    if (state.mode === "venn") return generateVennRound();
    if (state.mode === "timed") {
      return Math.random() < 0.5 ? generateIdentifyQuestion() : generateOperationsQuestion();
    }
    return generateIdentifyQuestion();
  }

  /* ------------------------------------------------------------------ feedback & scoring */
  function clearFeedback() {
    if (play.feedback) {
      play.feedback.textContent = "";
      play.feedback.className = "feedback-banner";
    }
    play.stage?.classList.remove("is-correct", "is-wrong");
  }

  function showFeedback(ok, message) {
    if (play.feedback) {
      play.feedback.textContent = message;
      play.feedback.className = "feedback-banner " + (ok ? "is-correct" : "is-wrong");
    }
    play.stage?.classList.add(ok ? "is-correct" : "is-wrong");
    playSound(ok ? "correct" : "wrong");
    if (ok) burstConfetti();
  }

  function addScore(base) {
    const points = Math.round(base * state.multiplier);
    state.score += points;
    updateHud();
    return points;
  }

  function onCorrect(message) {
    state.streak += 1;
    if (state.mode === "timed") {
      state.multiplier = Math.min(5, 1 + Math.floor(state.streak / 3));
    }
    const pts = addScore(100 + state.level * 10);
    showFeedback(true, message || `Correct! +${pts} points`);
    levelUpMaybe();
  }

  function onWrong(message) {
    state.streak = 0;
    state.multiplier = 1;
    if (state.mode !== "timed") {
      state.lives -= 1;
    }
    showFeedback(false, message || "Not quite — try the next one.");
    updateHud();
    if (state.lives <= 0 && state.mode !== "timed") {
      setTimeout(endGame, 900);
    }
  }

  function levelUpMaybe() {
    if (state.streak > 0 && state.streak % 4 === 0) {
      state.level = Math.min(10, state.level + 1);
      saveNumber(LEVEL_KEY, state.level);
    }
  }

  /* ------------------------------------------------------------------ render MC question */
  function renderMultipleChoice(q) {
    clearFeedback();
    state.answered = false;

    const sub = q.sub ? `<p class="question-set" style="margin-top:0.5rem">${q.sub}</p>` : "";
    const display = q.display ? `<p class="question-set">${q.display.replace(/\n/g, "<br>")}</p>` : "";

    play.content.innerHTML = `
      <p class="question-prompt">${q.prompt}</p>
      ${sub}
      ${display}
      <div class="answer-grid" id="answer-grid"></div>
    `;

    const grid = $("#answer-grid", play.content);
    q.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "answer-btn";
      btn.textContent = opt;
      btn.addEventListener("click", () => handleMcAnswer(btn, opt, q.answer));
      grid.appendChild(btn);
    });

    play.actions.innerHTML = "";
    if (state.mode !== "timed") {
      const skip = document.createElement("button");
      skip.type = "button";
      skip.className = "btn btn-ghost btn-sm";
      skip.textContent = "Skip (−1 life)";
      skip.addEventListener("click", () => {
        if (state.answered) return;
        state.answered = true;
        onWrong("Skipped.");
        setTimeout(advanceRound, 700);
      });
      play.actions.appendChild(skip);
    }
  }

  function handleMcAnswer(btn, chosen, correct) {
    if (state.answered) return;
    state.answered = true;
    $$(".answer-btn", play.content).forEach((b) => (b.disabled = true));

    const ok = chosen === correct;
    btn.classList.add(ok ? "is-correct-pick" : "is-wrong-pick");
    if (!ok) {
      $$(".answer-btn", play.content).forEach((b) => {
        if (b.textContent === correct) b.classList.add("is-correct-pick");
      });
    }

    if (ok) onCorrect();
    else onWrong(`Answer: ${correct}`);

    setTimeout(advanceRound, ok ? 650 : 1100);
  }

  /* ------------------------------------------------------------------ venn drag-drop (column zones + tap fallback) */
  let vennDrag = null;
  let vennSelectedChip = null;
  let vennSuppressChipClick = false;

  function renderVenn(q) {
    clearFeedback();
    state.answered = false;
    state.vennPlacements = {};
    vennSelectedChip = null;
    teardownVennDrag();

    play.content.innerHTML = `
      <p class="question-prompt">${q.prompt}</p>
      <p class="question-set">${q.setsLabel}</p>
      <p class="venn-hint">Drag a number into a region, or <strong>tap a number</strong> then <strong>tap a region</strong>.</p>
      <p class="venn-progress" id="venn-progress-text" aria-live="polite"></p>
      <div class="venn-game" id="venn-game">
        <figure class="venn-visual" aria-hidden="true">
          <div class="venn-visual-diagram">
            <div class="venn-visual-u">
              <span class="venn-visual-u-label">U</span>
            </div>
            <div class="venn-visual-circle venn-visual-circle--a">A</div>
            <div class="venn-visual-circle venn-visual-circle--b">B</div>
          </div>
          <figcaption class="venn-visual-caption">Universal set U — regions below are parts of A and B</figcaption>
        </figure>
        <div class="venn-zones" role="group" aria-label="Venn diagram drop regions">
          <div class="venn-zone" data-zone="a" tabindex="0" role="button" aria-label="A only region">
            <span class="venn-zone-title">A only</span>
            <span class="venn-zone-sub">∈ A, ∉ B</span>
            <div class="venn-zone-slots" data-zone="a"></div>
          </div>
          <div class="venn-zone venn-zone--both" data-zone="both" tabindex="0" role="button" aria-label="Intersection A and B">
            <span class="venn-zone-title">A ∩ B</span>
            <span class="venn-zone-sub">∈ A and ∈ B</span>
            <div class="venn-zone-slots" data-zone="both"></div>
          </div>
          <div class="venn-zone" data-zone="b" tabindex="0" role="button" aria-label="B only region">
            <span class="venn-zone-title">B only</span>
            <span class="venn-zone-sub">∈ B, ∉ A</span>
            <div class="venn-zone-slots" data-zone="b"></div>
          </div>
        </div>
        <div class="chip-tray-wrap">
          <span class="chip-tray-label">Numbers to place</span>
          <div class="chip-tray" id="chip-tray" role="list"></div>
        </div>
      </div>
    `;

    const tray = $("#chip-tray", play.content);
    q.items.forEach((item) => {
      const chip = createVennChip(item);
      tray.appendChild(chip);
    });

    $$(".venn-zone", play.content).forEach((zone) => {
      zone.addEventListener("click", () => onVennZoneTap(zone.dataset.zone));
      zone.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onVennZoneTap(zone.dataset.zone);
        }
      });
    });

    play.actions.innerHTML = "";
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "btn btn-ghost btn-sm";
    reset.textContent = "Reset board";
    reset.addEventListener("click", () => resetVennBoard(q));

    const check = document.createElement("button");
    check.type = "button";
    check.className = "btn btn-primary";
    check.textContent = "Check placement";
    check.addEventListener("click", () => validateVenn(q));

    play.actions.appendChild(reset);
    play.actions.appendChild(check);
    updateVennProgress();
  }

  function createVennChip(item) {
    const chip = document.createElement("div");
    chip.className = "drag-chip";
    chip.setAttribute("role", "listitem");
    chip.setAttribute("tabindex", "0");
    chip.textContent = String(item.value);
    chip.dataset.value = String(item.value);
    chip.dataset.correctZone = item.zone;
    chip.setAttribute("aria-grabbed", "false");
    chip.setAttribute("aria-label", `Value ${item.value}`);

    chip.addEventListener("pointerdown", (e) => onVennChipPointerDown(e, chip));
    chip.addEventListener("click", (e) => {
      e.stopPropagation();
      onVennChipTap(chip);
    });
    chip.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onVennChipTap(chip);
      }
    });

    return chip;
  }

  function onVennChipTap(chip) {
    if (state.answered) return;
    if (vennDrag) return;
    if (vennSuppressChipClick) return;

    const val = chip.dataset.value;
    if (vennSelectedChip === chip) {
      vennSelectedChip = null;
      chip.classList.remove("is-selected");
      return;
    }

    $$(".drag-chip", play.content).forEach((c) => c.classList.remove("is-selected"));
    vennSelectedChip = chip;
    chip.classList.add("is-selected");
    setVennHint(`Selected ${val}. Tap a region to place it.`);
  }

  function setVennHint(message) {
    if (!play.feedback) return;
    play.feedback.textContent = message;
    play.feedback.className = "feedback-banner is-hint";
  }

  function onVennZoneTap(zoneKey) {
    if (state.answered || !vennSelectedChip) return;
    assignChipToZone(vennSelectedChip, zoneKey);
    vennSelectedChip.classList.remove("is-selected");
    vennSelectedChip = null;
    clearFeedback();
    updateVennProgress();
  }

  function onVennChipPointerDown(e, chip) {
    if (state.answered || e.button !== 0) return;
    e.preventDefault();

    const rect = chip.getBoundingClientRect();
    const ghost = chip.cloneNode(true);
    ghost.classList.add("drag-chip--ghost");
    document.body.appendChild(ghost);

    vennDrag = {
      pointerId: e.pointerId,
      chip,
      ghost,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
    };

    chip.classList.add("is-dragging");
    chip.setAttribute("aria-grabbed", "true");
    positionVennGhost(e.clientX, e.clientY);

    document.addEventListener("pointermove", onVennDocMove);
    document.addEventListener("pointerup", onVennDocUp);
    document.addEventListener("pointercancel", onVennDocUp);
  }

  function onVennDocMove(e) {
    if (!vennDrag || e.pointerId !== vennDrag.pointerId) return;
    e.preventDefault();
    positionVennGhost(e.clientX, e.clientY);
    highlightVennZone(findVennZoneAt(e.clientX, e.clientY));
  }

  function onVennDocUp(e) {
    if (!vennDrag || e.pointerId !== vennDrag.pointerId) return;

    const zoneEl = findVennZoneAt(e.clientX, e.clientY);
    if (zoneEl) {
      assignChipToZone(vennDrag.chip, zoneEl.dataset.zone);
      if (vennSelectedChip === vennDrag.chip) {
        vennSelectedChip.classList.remove("is-selected");
        vennSelectedChip = null;
      }
    }

    vennSuppressChipClick = true;
    setTimeout(() => {
      vennSuppressChipClick = false;
    }, 300);

    teardownVennDrag();
    updateVennProgress();
  }

  function positionVennGhost(x, y) {
    if (!vennDrag?.ghost) return;
    vennDrag.ghost.style.left = `${x - vennDrag.offsetX}px`;
    vennDrag.ghost.style.top = `${y - vennDrag.offsetY}px`;
  }

  function findVennZoneAt(x, y) {
    if (!vennDrag?.ghost) return null;
    vennDrag.ghost.style.visibility = "hidden";
    const target = document.elementFromPoint(x, y);
    vennDrag.ghost.style.visibility = "visible";
    return target?.closest(".venn-zone") || null;
  }

  function highlightVennZone(zoneEl) {
    $$(".venn-zone", play.content).forEach((z) => {
      z.classList.toggle("is-over", z === zoneEl);
    });
  }

  function teardownVennDrag() {
    if (!vennDrag) return;

    vennDrag.chip.classList.remove("is-dragging");
    vennDrag.chip.setAttribute("aria-grabbed", "false");
    vennDrag.ghost?.remove();

    document.removeEventListener("pointermove", onVennDocMove);
    document.removeEventListener("pointerup", onVennDocUp);
    document.removeEventListener("pointercancel", onVennDocUp);

    highlightVennZone(null);
    vennDrag = null;
  }

  function assignChipToZone(chip, zoneKey) {
    const val = parseInt(chip.dataset.value, 10);
    const prev = state.vennPlacements[val];

    if (prev === zoneKey && chip.parentElement?.classList.contains("venn-zone-slots")) {
      return;
    }

    state.vennPlacements[val] = zoneKey;

    const slots = $(`.venn-zone-slots[data-zone="${zoneKey}"]`, play.content);
    if (!slots) return;

    chip.classList.remove("is-selected", "is-dragging");
    chip.classList.add("is-placed");
    slots.appendChild(chip);

    $$(".venn-zone", play.content).forEach((z) => {
      const s = $(".venn-zone-slots", z);
      const empty = !s?.children.length;
      z.classList.toggle("is-filled", !empty);
    });
  }

  function returnChipToTray(chip) {
    const tray = $("#chip-tray", play.content);
    if (!tray || !chip) return;
    chip.classList.remove("is-placed", "is-selected", "is-dragging");
    tray.appendChild(chip);
    const val = parseInt(chip.dataset.value, 10);
    delete state.vennPlacements[val];
  }

  function resetVennBoard(q) {
    if (state.answered) return;
    teardownVennDrag();
    vennSelectedChip = null;
    state.vennPlacements = {};
    clearFeedback();

    const tray = $("#chip-tray", play.content);
    if (!tray) return;
    tray.innerHTML = "";

    q.items.forEach((item) => {
      tray.appendChild(createVennChip(item));
    });

    $$(".venn-zone", play.content).forEach((z) => {
      z.classList.remove("is-filled", "is-over");
      const slots = $(".venn-zone-slots", z);
      if (slots) slots.innerHTML = "";
    });

    updateVennProgress();
  }

  function updateVennProgress() {
    const trayCount = $$("#chip-tray .drag-chip", play.content).length;
    const placed = $$(".venn-zone-slots .drag-chip", play.content).length;
    const total = trayCount + placed;
    const bar = $("#venn-progress-text", play.content);
    if (bar) bar.textContent = `${placed} of ${total} placed`;
  }

  function validateVenn(q) {
    if (state.answered) return;

    const trayLeft = $$("#chip-tray .drag-chip", play.content).length;
    if (trayLeft > 0) {
      showFeedback(false, `Place all numbers first (${trayLeft} remaining in the tray).`);
      return;
    }

    let allCorrect = true;
    const wrong = [];

    q.items.forEach((item) => {
      const placed = state.vennPlacements[item.value];
      if (placed !== item.zone) {
        allCorrect = false;
        const labels = { a: "A only", b: "B only", both: "A ∩ B" };
        wrong.push(`${item.value} → ${labels[item.zone]}`);
      }
    });

    state.answered = true;

    if (allCorrect) {
      onCorrect("Perfect Venn placement!");
    } else {
      onWrong(`Check: ${wrong.slice(0, 3).join("; ")}`);
    }

    $$(".drag-chip", play.content).forEach((chip) => {
      const val = parseInt(chip.dataset.value, 10);
      const item = q.items.find((i) => i.value === val);
      if (!item) return;
      const zone = state.vennPlacements[val];
      chip.classList.toggle("is-correct-zone", zone === item.zone);
      chip.classList.toggle("is-wrong-zone", zone !== item.zone);
    });

    setTimeout(advanceRound, 1200);
  }

  /* ------------------------------------------------------------------ round flow */
  function renderCurrentQuestion() {
    const q = state.currentQuestion;
    if (!q) return;
    if (q.type === "venn") renderVenn(q);
    else renderMultipleChoice(q);
  }

  function advanceRound() {
    clearFeedback();
    state.questionIndex += 1;

    const limit = state.mode === "venn" ? VENN_ROUNDS : state.totalQuestions;

    if (state.mode === "timed") {
      if (state.timeLeft <= 0) {
        endGame();
        return;
      }
      state.currentQuestion = nextQuestion();
      renderCurrentQuestion();
      return;
    }

    if (state.questionIndex >= limit || state.lives <= 0) {
      endGame();
      return;
    }

    state.currentQuestion = nextQuestion();
    renderCurrentQuestion();
  }

  function startMode(mode) {
    state.mode = mode;
    state.score = 0;
    state.lives = MAX_LIVES;
    state.streak = 0;
    state.multiplier = 1;
    state.questionIndex = 0;
    state.timeLeft = TIMED_SECONDS;
    state.level = loadNumber(LEVEL_KEY, 1);
    state.answered = false;
    stopTimer();

    if (play.label) play.label.textContent = MODE_LABELS[mode] || mode;

    showView("play");
    showHud(true);

    if (mode === "timed") {
      state.totalQuestions = 999;
      startTimer();
    } else if (mode === "venn") {
      state.totalQuestions = VENN_ROUNDS;
    } else {
      state.totalQuestions = QUESTIONS_PER_RUN + Math.min(state.level, 3);
    }

    state.currentQuestion = nextQuestion();
    renderCurrentQuestion();
    updateHud();
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    state.timerId = setInterval(() => {
      state.timeLeft -= 1;
      if (state.timeLeft % 5 === 0) playSound("tick");
      updateHud();
      if (state.timeLeft <= 0) {
        stopTimer();
        endGame();
      }
    }, 1000);
  }

  function endGame() {
    stopTimer();
    state.answered = true;
    const isNewBest = maybeSetHighScore(state.score);
    saveNumber(LEVEL_KEY, state.level);

    $("#gameover-title").textContent =
      state.lives > 0 || state.mode === "timed" ? "Run Complete!" : "Game Over";
    $("#gameover-score").textContent = String(state.score);
    $("#gameover-high").textContent = `High score: ${getHighScore()}${isNewBest ? " — New record!" : ""}`;
    $("#gameover-stats").textContent = `Streak best: ${state.streak} · Level ${state.level} · Mode: ${MODE_LABELS[state.mode]}`;

    showHud(false);
    showView("gameover");
    updateHub();
  }

  function quitToHub() {
    stopTimer();
    teardownVennDrag();
    vennSelectedChip = null;
    clearFeedback();
    showHud(false);
    showView("hub");
    updateHub();
  }

  /* ------------------------------------------------------------------ init */
  function bindHub() {
    $$(".mode-card").forEach((card) => {
      card.addEventListener("click", () => startMode(card.dataset.mode));
    });
  }

  function bindControls() {
    $("#btn-quit")?.addEventListener("click", quitToHub);
    $("#btn-restart")?.addEventListener("click", () => {
      if (state.mode) startMode(state.mode);
      else quitToHub();
    });
    $("#btn-menu")?.addEventListener("click", quitToHub);
  }

  function init() {
    initTheme();
    updateHub();
    bindHub();
    bindControls();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
