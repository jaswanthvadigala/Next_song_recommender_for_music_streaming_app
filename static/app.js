/* Next Song frontend - talks to the Flask API (/api/...) */
const $ = (s) => document.querySelector(s);
const api = (path) => fetch(path).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

const state = { current: null, history: [], coverCache: {} };

/* ---------- helpers ---------- */
const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = (s) => s.replace(/[^\p{L}\p{N} ]/gu, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "♪";
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function coverEl(song) {
  const h = hue(song.artist + song.song);
  const el = document.createElement("div");
  el.className = "cover shimmer";
  el.dataset.id = song.id;
  el.style.background = `linear-gradient(135deg,hsl(${h} 65% 42%),hsl(${(h + 55) % 360} 70% 28%))`;
  el.innerHTML = `<span class="ph">${esc(initials(song.song))}</span>`;
  return el;
}

/* Fetch cover art for every .cover on the page that is still waiting. */
async function loadCovers(root = document) {
  const els = [...root.querySelectorAll(".cover[data-id]")].filter((e) => !e.dataset.done);
  const need = [...new Set(els.map((e) => e.dataset.id).filter((id) => !(id in state.coverCache)))];
  for (let i = 0; i < need.length; i += 12) {
    try {
      Object.assign(state.coverCache, await api(`/api/covers?ids=${need.slice(i, i + 12).join(",")}`));
    } catch { need.slice(i, i + 12).forEach((id) => (state.coverCache[id] = null)); }
  }
  els.forEach((el) => {
    el.dataset.done = 1;
    el.classList.remove("shimmer");
    const url = state.coverCache[el.dataset.id];
    if (!url) return; // keep the gradient placeholder
    const img = new Image();
    img.alt = "";
    img.onload = () => { el.appendChild(img); requestAnimationFrame(() => img.classList.add("loaded")); };
    img.src = url;
  });
}

function card(song, i, { showScore = false } = {}) {
  const c = document.createElement("div");
  c.className = "card";
  c.style.animationDelay = `${i * 60}ms`;
  c.tabIndex = 0;
  c.append(coverEl(song));
  if (showScore) {
    const rank = document.createElement("div");
    rank.className = "rank"; rank.textContent = `#${i + 1}`;
    c.append(rank);
  }
  c.insertAdjacentHTML("beforeend", `<div class="t" title="${esc(song.song)}">${esc(song.song)}</div><div class="a">${esc(song.artist)}</div>`);
  if (showScore) {
    const pct = Math.min(100, Math.round(song.score * 100 * 2.2)); // visual scale: lyric overlap is naturally low
    c.insertAdjacentHTML("beforeend",
      `<div class="match"><div class="bar"><i data-w="${pct}"></i></div><small>Similarity ${(song.score * 100).toFixed(1)}%</small></div>`);
  }
  c.onclick = () => select(song.id);
  c.onkeydown = (e) => { if (e.key === "Enter") select(song.id); };
  return c;
}

/* ---------- landing ---------- */
async function loadRandom() {
  const grid = $("#randomGrid");
  grid.innerHTML = "";
  try {
    const songs = await api("/api/random?n=12");
    songs.forEach((s, i) => grid.append(card(s, i)));
    loadCovers(grid);
  } catch { grid.innerHTML = `<div class="err">Can't reach the backend. Is <code>python app.py</code> running?</div>`; }
}

/* ---------- select a song and show recommendations ---------- */
async function select(id, { push = true } = {}) {
  closeSuggest();
  $("#landing").hidden = true;
  $("#result").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
  const grid = $("#recGrid");
  grid.innerHTML = `<div class="err">Finding similar songs…</div>`;

  try {
    const n = $("#topN").value, skip = $("#noSameArtist").checked;
    const data = await api(`/api/recommend/${id}?n=${n}&exclude_same_artist=${skip}`);
    state.current = data.song;
    $("#songSelect").value = data.song.id;
    if (push) history.pushState({ id }, "", `#/song/${id}`);

    // selected song panel
    const nowCover = $("#nowCover");
    nowCover.innerHTML = "";
    nowCover.append(coverEl(data.song));
    $("#nowTitle").textContent = data.song.song;
    $("#nowArtist").textContent = data.song.artist;
    $("#nowLyrics").textContent = data.song.lyrics;
    $("#nowLyrics").classList.remove("open");
    $("#toggleLyrics").textContent = "Show more lyrics";
    $("#bgGlow").style.background =
      `radial-gradient(900px 500px at 15% -10%,hsla(${hue(data.song.artist + data.song.song)} 80% 55% / .32),transparent 60%),` +
      `radial-gradient(700px 500px at 95% 0%,rgba(30,215,96,.14),transparent 60%)`;
    document.title = `${data.song.song} · Next Song`;

    // recommendations
    grid.innerHTML = "";
    data.recommendations.forEach((s, i) => grid.append(card(s, i, { showScore: true })));
    requestAnimationFrame(() => grid.querySelectorAll(".bar i").forEach((b) => (b.style.width = b.dataset.w + "%")));
    loadCovers($("#result"));

    // trail
    state.history = state.history.filter((h) => h.id !== data.song.id);
    state.history.unshift({ id: data.song.id, song: data.song.song, artist: data.song.artist });
    state.history = state.history.slice(0, 12);
    renderTrail();
  } catch {
    grid.innerHTML = `<div class="err">Something went wrong talking to the backend.</div>`;
  }
}

function renderTrail() {
  const t = $("#trail");
  t.innerHTML = "";
  state.history.forEach((h) => {
    const p = document.createElement("div");
    p.className = "pill";
    p.append(coverEl(h));
    p.insertAdjacentHTML("beforeend", `<span>${esc(h.song)} · ${esc(h.artist)}</span>`);
    p.onclick = () => select(h.id);
    t.append(p);
  });
  $("#historyWrap").hidden = state.history.length < 2;
  loadCovers(t);
}

function goHome() {
  $("#result").hidden = true;
  $("#landing").hidden = false;
  document.title = "Next Song · Lyrics-based recommender";
  $("#q").value = "";
  history.pushState({}, "", location.pathname);
}

/* ---------- search with autocomplete ---------- */
let timer, active = -1, results = [];
const box = $("#suggest");
function closeSuggest() { box.hidden = true; active = -1; }
function paintActive() { [...box.children].forEach((c, i) => c.classList.toggle("active", i === active)); }

$("#q").addEventListener("input", (e) => {
  clearTimeout(timer);
  const q = e.target.value.trim();
  if (!q) return closeSuggest();
  timer = setTimeout(async () => {
    try { results = await api(`/api/search?q=${encodeURIComponent(q)}&limit=8`); } catch { results = []; }
    box.innerHTML = "";
    if (!results.length) box.innerHTML = `<div class="sg-empty">No songs found for “${esc(q)}”</div>`;
    results.forEach((s) => {
      const d = document.createElement("div");
      d.className = "sg-item";
      const cv = coverEl(s); cv.style.cssText += ";width:40px;border-radius:8px;flex:none;box-shadow:none";
      cv.querySelector(".ph").style.fontSize = "14px";
      d.append(cv);
      d.insertAdjacentHTML("beforeend", `<div><div class="t">${esc(s.song)}</div><div class="a">${esc(s.artist)}</div></div>`);
      d.onmousedown = (ev) => { ev.preventDefault(); $("#q").value = s.song; select(s.id); };
      box.append(d);
    });
    box.hidden = false; active = -1;
    if (results.length) loadCovers(box);
  }, 160);
});
$("#q").addEventListener("keydown", (e) => {
  if (box.hidden || !results.length) return;
  if (e.key === "ArrowDown") { active = (active + 1) % results.length; paintActive(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { active = (active - 1 + results.length) % results.length; paintActive(); e.preventDefault(); }
  else if (e.key === "Enter") { const s = results[Math.max(active, 0)]; $("#q").value = s.song; select(s.id); }
  else if (e.key === "Escape") closeSuggest();
});
$("#q").addEventListener("blur", () => setTimeout(closeSuggest, 120));

/* ---------- dropdown with the whole dataset ---------- */
async function loadDropdown() {
  const sel = $("#songSelect");
  try {
    const songs = await api("/api/songs");
    const frag = document.createDocumentFragment();
    const first = document.createElement("option");
    first.value = ""; first.textContent = `Select a song (${songs.length.toLocaleString()})…`;
    frag.append(first);
    songs.forEach(([id, song, artist]) => {
      const o = document.createElement("option");
      o.value = id; o.textContent = `${song} — ${artist}`;
      frag.append(o);
    });
    sel.innerHTML = ""; sel.append(frag);
    if (state.current) sel.value = state.current.id;
  } catch { sel.innerHTML = `<option value="">Could not load songs</option>`; }
}
$("#songSelect").onchange = (e) => { if (e.target.value) select(+e.target.value); };

/* ---------- wiring ---------- */
$("#shuffle").onclick = loadRandom;
$(".brand").onclick = goHome;
$("#topN").onchange = () => state.current && select(state.current.id, { push: false });
$("#noSameArtist").onchange = () => state.current && select(state.current.id, { push: false });
$("#clearHist").onclick = () => { state.history = state.history.slice(0, 1); renderTrail(); };
$("#toggleLyrics").onclick = () => {
  const l = $("#nowLyrics"), open = l.classList.toggle("open");
  $("#toggleLyrics").textContent = open ? "Show less" : "Show more lyrics";
};
window.addEventListener("popstate", () => {
  const m = location.hash.match(/#\/song\/(\d+)/);
  m ? select(+m[1], { push: false }) : (state.current = null, $("#result").hidden = true, $("#landing").hidden = false);
});

api("/api/stats").then((s) => ($("#stats").textContent = `${s.songs.toLocaleString()} songs · ${s.artists.toLocaleString()} artists`)).catch(() => {});
loadRandom();
loadDropdown();
const m = location.hash.match(/#\/song\/(\d+)/);
if (m) select(+m[1], { push: false });