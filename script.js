// ================= CONFIG =================
// After setting up the Google Sheet (see SETUP.md), paste the Apps Script web-app URL here.
const RSVP_SHEET_URL = "https://script.google.com/macros/s/AKfycbyZ0tI-mKvD_uqm8EVnaaFFJv0fEKM-iNxKbEqPO9Hh04jEV5HtYhso-kGhL6wol16a/exec";
// Which invitation this is — shown in the RSVP sheet's "Site" column
const SITE_NAME = "General";
const WEDDING = new Date("2027-02-06T11:00:00+05:30");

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

// always start at the top: don't restore an old scroll position behind the opener
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.scrollTo(0, 0);

document.getElementById("openBtn").addEventListener("click", () => {
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  window.scrollTo(0, 0);
  opener.classList.add("gone");
  document.body.classList.remove("locked");
  document.body.classList.add("opened");
  playMusic();
  startLeaves();
});
musicBtn.addEventListener("click", () => audio.paused ? playMusic() : pauseMusic());
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !audio.paused) { audio.pause(); audio.dataset.resume = "1"; }
  else if (!document.hidden && audio.dataset.resume) { audio.play().catch(() => {}); delete audio.dataset.resume; }
});

// ================= FALLING LEAVES =================
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const leafColors = ["#C49A5A", "#B5651D", "#8E2C3A", "#D9A441", "#A0522D", "#E3C892"];
function spawnLeaf() {
  const box = document.querySelector(".leaves");
  const l = document.createElement("span");
  l.className = "leaf";
  const size = 8 + Math.random() * 12;
  const dur = 9 + Math.random() * 8;
  l.style.cssText = `left:${Math.random() * 100}vw;width:${size}px;height:${size}px;background:${leafColors[(Math.random() * leafColors.length) | 0]};` +
    `--drift:${(Math.random() - .5) * 220}px;--spin:${(Math.random() - .5) * 900}deg;animation-duration:${dur}s;opacity:${.45 + Math.random() * .4}`;
  box.appendChild(l);
  setTimeout(() => l.remove(), dur * 1000);
}
function startLeaves() {
  if (reduceMotion) return;
  for (let i = 0; i < 6; i++) setTimeout(spawnLeaf, i * 400);
  setInterval(spawnLeaf, 1600);
}

// ================= COUNTDOWN =================
const pad = n => String(n).padStart(2, "0");
function tick() {
  let diff = WEDDING - new Date();
  if (diff <= 0) {
    document.getElementById("countdown").hidden = true;
    document.getElementById("cd-done").hidden = false;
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
tick(); setInterval(tick, 1000);

// ================= REVEAL ON SCROLL =================
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

// ================= RSVP =================
const form = document.getElementById("rsvpForm");
const status = document.getElementById("formStatus");
form.addEventListener("submit", async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (!data.name.trim()) { status.textContent = "Please enter your name 🙏"; form.name.focus(); return; }
  data.site = SITE_NAME;

  // save to the shared Google Sheet
  if (RSVP_SHEET_URL) {
    fetch(RSVP_SHEET_URL, { method: "POST", mode: "no-cors", keepalive: true,
      body: new URLSearchParams({ ...data, submittedAt: new Date().toISOString() }) }).catch(() => {});
  }

  status.textContent = data.attending === "Unable to attend"
    ? "Thank you for letting us know — we'll miss you! 🤍"
    : "Thank you! We can't wait to celebrate with you 🤍";
  form.reset();
});
