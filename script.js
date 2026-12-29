// ================= CONFIG =================
// Same shared Google Sheet as the Friends and Family sites (see ../SETUP-RSVP.md)
const RSVP_SHEET_URL = "https://script.google.com/macros/s/AKfycbyZ0tI-mKvD_uqm8EVnaaFFJv0fEKM-iNxKbEqPO9Hh04jEV5HtYhso-kGhL6wol16a/exec";
// Which invitation this is — shown in the RSVP sheet's "Site" column
const SITE_NAME = "General";
const WEDDING = new Date("2027-02-06T11:00:00+05:30");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ================= STARRY SKY =================
const sky = document.getElementById("sky");
const ctx = sky.getContext("2d");
let stars = [], sparks = [], W = 0, H = 0, DPR = 1;
function sizeSky() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  sky.width = W * DPR; sky.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const n = Math.round(Math.min(260, (W * H) / 4500));
  stars = Array.from({ length: n }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    r: Math.random() < .08 ? 1.2 + Math.random() * 1.2 : .3 + Math.random() * .8,
    a: Math.random() * Math.PI * 2, s: .004 + Math.random() * .018, v: .02 + Math.random() * .06
  }));
}
function drawSky() {
  ctx.clearRect(0, 0, W, H);
  for (const st of stars) {
    st.a += st.s;
    st.y -= st.v; if (st.y < -4) { st.y = H + 4; st.x = Math.random() * W; }
    const o = .35 + .65 * Math.abs(Math.sin(st.a));
    ctx.globalAlpha = o;
    ctx.fillStyle = "#fff8ea";
    ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
    if (st.r > 1.2) {
      ctx.globalAlpha = o * .18;
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r * 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.x += p.vx; p.y += p.vy; p.vy += .02; p.life -= .016;
    if (p.life <= 0) { sparks.splice(i, 1); continue; }
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(drawSky);
}
function sparkle(x, y, n = 18) {
  if (reduceMotion) return;
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2, sp = .6 + Math.random() * 2.4;
    sparks.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: .6 + Math.random() * 1.6,
      life: .6 + Math.random() * .6, c: Math.random() < .5 ? "#fff3d6" : "#d8bf8a" });
  }
}
sizeSky();
addEventListener("resize", sizeSky);
drawSky();
document.addEventListener("pointerdown", e => sparkle(e.clientX, e.clientY));

// ================= OPENER + MUSIC =================
const opener = document.getElementById("opener");
const audio = document.getElementById("bgm");
const musicBtn = document.getElementById("musicBtn");

function fadeTo(target, ms = 1500) {
  const start = audio.volume, t0 = performance.now();
  return new Promise(res => {
    (function step(t) {
      const k = Math.min(1, (t - t0) / ms);
      audio.volume = start + (target - start) * k;
      k < 1 ? requestAnimationFrame(step) : res();
    })(t0);
  });
}
async function playMusic() {
  try {
    audio.volume = 0;
    await audio.play();
    musicBtn.classList.add("playing");
    fadeTo(1, 2500);
  } catch (e) { /* autoplay blocked — user can tap the button */ }
}
async function pauseMusic() {
  await fadeTo(0, 600);
  audio.pause();
  musicBtn.classList.remove("playing");
}

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.scrollTo(0, 0);

function openInvite() {
  if (opener.classList.contains("gone")) return;
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  window.scrollTo(0, 0);
  opener.classList.add("gone");
  document.body.classList.remove("locked");
  document.body.classList.add("opened");
  sparkle(innerWidth / 2, innerHeight / 2, 60);
  playMusic();
}
opener.addEventListener("click", openInvite);
musicBtn.addEventListener("click", () => audio.paused ? playMusic() : pauseMusic());
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !audio.paused) { audio.pause(); audio.dataset.resume = "1"; }
  else if (!document.hidden && audio.dataset.resume) { audio.play().catch(() => {}); delete audio.dataset.resume; }
});

// ================= COUNTDOWN =================
const pad = n => String(n).padStart(2, "0");
let cdTimer;
function tick() {
  let diff = WEDDING - new Date();
  if (diff <= 0) {
    document.getElementById("countdown").hidden = true;
    document.getElementById("cd-done").hidden = false;
    clearInterval(cdTimer);
    return;
  }
  const d = Math.floor(diff / 864e5); diff -= d * 864e5;
  const h = Math.floor(diff / 36e5); diff -= h * 36e5;
  const m = Math.floor(diff / 6e4); diff -= m * 6e4;
  const s = Math.floor(diff / 1e3);
  document.getElementById("cd-d").textContent = d;
  document.getElementById("cd-h").textContent = pad(h);
  document.getElementById("cd-m").textContent = pad(m);
  document.getElementById("cd-s").textContent = pad(s);
}
tick(); cdTimer = setInterval(tick, 1000);

// ================= REVEAL ON SCROLL =================
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

// ================= RSVP (Google Sheet only) =================
const form = document.getElementById("rsvpForm");
const status = document.getElementById("formStatus");
const submitBtn = form.querySelector("button[type=submit]");
form.addEventListener("submit", async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (!data.name.trim()) { status.textContent = "Please enter your name 🙏"; form.name.focus(); return; }
  data.site = SITE_NAME;

  submitBtn.disabled = true;
  status.textContent = "Sending…";
  try {
    await fetch(RSVP_SHEET_URL, { method: "POST", mode: "no-cors", keepalive: true,
      body: new URLSearchParams({ ...data, submittedAt: new Date().toISOString() }) });
    status.textContent = data.attending === "Unable to attend"
      ? "Thank you for letting us know — you'll be missed! 🤍"
      : "Thank you! We can't wait to celebrate with you 🤍";
    form.reset();
    const r = submitBtn.getBoundingClientRect();
    sparkle(r.left + r.width / 2, r.top, 40);
  } catch (err) {
    status.textContent = "Couldn't send — please check your internet and try again.";
  } finally {
    submitBtn.disabled = false;
  }
});
