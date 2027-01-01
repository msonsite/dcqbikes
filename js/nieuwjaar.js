/* Nieuwjaarsgroet met confetti: elk jaar van 1 tot en met 10 januari (Belgische tijd), één keer per bezoek.
   Testen op een andere dag of opnieuw afspelen: ?nieuwjaar achter de URL. */
(function () {
  const LAST_DAY = 10;
  const DURATION = 7500;
  const FADE = 600;

  const date = {};
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Brussels", year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(new Date()).forEach((part) => { date[part.type] = Number(part.value); });
  const KEY = "dcq_nieuwjaar_" + date.year;

  const preview = new URLSearchParams(location.search).has("nieuwjaar");
  if (!preview) {
    if (date.month !== 1 || date.day > LAST_DAY) return;
    try {
      if (sessionStorage.getItem(KEY)) return;
      sessionStorage.setItem(KEY, "1");
    } catch (e) { /* opslag geblokkeerd: gewoon tonen */ }
  }

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const style = document.createElement("style");
  style.textContent = `
    .ny { position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center;
      background: rgba(10, 10, 10, 0.86); opacity: 0; transition: opacity ${FADE}ms ease; cursor: pointer; }
    .ny.is-on { opacity: 1; }
    .ny.is-off { pointer-events: none; }
    .ny canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    .ny__text { position: relative; margin: 0; padding: 0 1.5rem; text-align: center; color: #fff;
      font-family: var(--font-display); font-weight: 700; line-height: 1.1; letter-spacing: -0.02em;
      font-size: clamp(1.9rem, 6vw, 4rem); }
    .ny__year { display: block; width: fit-content; margin: 1.4rem auto 0; padding: 0.08em 0.5em;
      background: var(--accent); font-size: 1.9em; clip-path: polygon(9% 0, 100% 0, 91% 100%, 0 100%); }
    .ny__from { display: block; margin-top: 1.6rem; font-family: var(--font-body); font-weight: 500;
      font-size: clamp(1rem, 2vw, 1.25rem); letter-spacing: 0; line-height: 1.4; }
    @media (prefers-reduced-motion: no-preference) {
      .ny.is-on .ny__text { animation: ny-pop 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
      @keyframes ny-pop { from { transform: scale(0.8); } to { transform: none; } }
    }`;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.className = "ny";
  overlay.setAttribute("role", "status");
  overlay.innerHTML =
    '<canvas aria-hidden="true"></canvas>' +
    '<p class="ny__text">Gelukkig nieuwjaar! <span class="ny__year">' + date.year + '</span>' +
    '<span class="ny__from">Veel fietsplezier gewenst van het team van DCQ Bikes</span></p>';
  document.body.appendChild(overlay);

  const canvas = overlay.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const COLORS = ["#e30613", "#ff1f2e", "#ffffff", "#f4c542", "#c9c9c4"];
  const pieces = [];
  let W = 0;
  let H = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function add(x, y, vx, vy) {
    pieces.push({
      x, y, vx, vy,
      size: 6 + Math.random() * 7,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      angle: Math.random() * 6.28,
      spin: (Math.random() - 0.5) * 9,
      flip: Math.random() * 6.28,
      round: Math.random() < 0.25,
    });
  }

  /* Schot vanuit beide onderhoeken, naar het midden toe */
  function burst() {
    const count = W < 700 ? 45 : 90;
    for (let i = 0; i < count; i++) {
      const power = H * (0.9 + Math.random() * 1.1);
      const spread = W * (0.1 + Math.random() * 0.75);
      add(0, H, spread, -power);
      add(W, H, -spread, -power);
    }
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    const drag = Math.exp(-0.9 * dt);
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.vx *= drag;
      p.vy = p.vy * drag + H * 1.1 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      p.flip += 7 * dt;
      if (p.y > H + 30 && p.vy > 0) { pieces.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.scale(1, Math.cos(p.flip));
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, 6.29);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size / 1.5);
      }
      ctx.restore();
    }
  }

  const shots = calm ? [] : [150, 1400, 2700, 4200];
  let closeAt = DURATION - FADE;
  let elapsed = 0;
  let last = null;

  function close() {
    closeAt = Math.min(closeAt, elapsed);
  }
  function onKey(e) {
    if (e.key === "Escape") close();
  }

  /* Alles loopt op requestAnimationFrame, dus in een achtergrondtab wacht het tot men kijkt */
  function frame(now) {
    const dt = last === null ? 0 : Math.min(now - last, 500);
    last = now;
    elapsed += dt;
    if (elapsed > 0 && elapsed < closeAt) overlay.classList.add("is-on");
    while (shots.length && elapsed >= shots[0]) { shots.shift(); burst(); }
    if (!calm) draw(Math.min(dt, 50) / 1000);
    if (elapsed >= closeAt) {
      overlay.classList.remove("is-on");
      overlay.classList.add("is-off");
    }
    if (elapsed >= closeAt + FADE) {
      overlay.remove();
      style.remove();
      window.removeEventListener("resize", resize);
      document.removeEventListener("keydown", onKey);
      return;
    }
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("keydown", onKey);
  overlay.addEventListener("click", close);
  window.addEventListener("wheel", close, { passive: true, once: true });
  window.addEventListener("touchmove", close, { passive: true, once: true });
  requestAnimationFrame(frame);
})();
