// Episode videos. Each <video data-base> has <base>_external.mp4 and <base>_cameras.mp4 (+ .jpg posters);
// data-view sets a different initial view (e.g. "left"). Each group can switch between external view and policy cameras.
const SPEED = 2;
const VIEWS = [["external", "External view"], ["cameras", "Policy cameras"]];
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); });
}, { threshold: 0.35 });

function fmt(t) { const s = Math.round(t); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
function prep(v, speed) {
  Object.assign(v, { muted: true, loop: true, playsInline: true, controls: true, preload: "metadata" });
  v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
  v.addEventListener("loadedmetadata", () => { v.playbackRate = speed; });
  io.observe(v);
}
function setView(v, view, keepTime) {
  const t = v.currentTime, playing = !v.paused;
  v.dataset.cur = view;
  v.poster = `${v.dataset.base}_${view}.jpg`;
  v.src = `${v.dataset.base}_${view}.mp4`;
  if (keepTime) v.addEventListener("loadedmetadata", () => { v.currentTime = t; if (playing) v.play().catch(() => {}); }, { once: true });
}

document.querySelectorAll(".vgroup").forEach(group => {
  const videos = [...group.querySelectorAll("video[data-base]")];
  videos.forEach(v => {
    prep(v, SPEED);
    setView(v, v.dataset.view || "external", false);
    if (v.dataset.t) {  // moment shown in the paper figure
      const b = document.createElement("button");
      b.type = "button"; b.className = "jump";
      b.textContent = `Jump to the moment shown in the figure (${fmt(+v.dataset.t)})`;
      b.addEventListener("click", () => { v.currentTime = Math.max(0, +v.dataset.t - 1); v.play().catch(() => {}); });
      v.after(b);
    }
  });
  const box = group.querySelector(".viewtoggle");
  if (!box) return;
  const btns = VIEWS.map(([key, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    b.setAttribute("aria-pressed", videos.every(v => v.dataset.cur === key) ? "true" : "false");
    b.addEventListener("click", () => {
      btns.forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      group.classList.toggle("cams", key === "cameras");
      videos.forEach(v => setView(v, key, true));
    });
    box.appendChild(b); return b;
  });
});

// Single-file videos (teaser composites).
document.querySelectorAll("video[data-src]").forEach(v => {
  prep(v, +(v.dataset.speed || SPEED));
  const q = document.documentElement.dataset.v ? "?v=" + document.documentElement.dataset.v : "";  // cache-busting
  v.poster = v.dataset.src.replace(/\.mp4$/, ".jpg") + q; v.src = v.dataset.src + q;
});

// BibTeX copy
document.querySelectorAll(".copy").forEach(btn => btn.addEventListener("click", () => {
  const text = btn.parentElement.querySelector("code").innerText;
  const done = () => { btn.textContent = "Copied"; setTimeout(() => (btn.textContent = "Copy"), 1500); };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done).catch(() => {});
}));

// Figures and tables open at full resolution.
document.querySelectorAll(".fig img, .tab img").forEach(img => {
  const a = document.createElement("a");
  a.href = img.getAttribute("src"); a.target = "_blank"; a.rel = "noopener";
  img.replaceWith(a); a.appendChild(img);
});

// Captions: show the bold title only; the full text opens on demand.
document.querySelectorAll("figcaption, .caption").forEach(cap => {
  const title = cap.querySelector("b");
  if (!title || cap.firstElementChild !== title) return;
  const rest = document.createElement("span");
  rest.className = "cap-rest"; rest.hidden = true;
  while (title.nextSibling) rest.appendChild(title.nextSibling);
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "cap-toggle"; btn.textContent = "Show caption";
  btn.addEventListener("click", () => { rest.hidden = !rest.hidden; btn.textContent = rest.hidden ? "Show caption" : "Hide caption"; });
  cap.append(" ", btn, rest);
});

// Contents: built from the page's own h2/h3 headings, so the titles always match.
(() => {
  const toc = document.getElementById("toc"); if (!toc) return;
  const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const label = h => { const n = h.querySelector(".num, .snum"); const t = [...h.childNodes].filter(c => c !== n).map(c => c.textContent).join("").trim();
                       return (n ? `<span class="tn">${n.textContent}</span>` : "") + `<span>${t}</span>`; };
  const ol = document.createElement("ol");
  document.querySelectorAll("main section[id]").forEach(sec => {
    const h2 = sec.querySelector("h2"); if (!h2 || sec.id === "bibtex") return;
    const li = document.createElement("li");
    const subs = [...sec.querySelectorAll("h3")].filter(h => h.querySelector(".snum"));
    const link = `<a href="#${sec.id}">${label(h2)}</a>`;
    if (!subs.length) { li.innerHTML = link; ol.append(li); return; }
    subs.forEach(h => { if (!h.id) h.id = "sub-" + slug(h.querySelector(".snum").textContent) ; });
    li.innerHTML = `<div class="row">${link}<button class="tg" aria-expanded="false" aria-label="Show subsections"></button></div>
      <ol class="subs" hidden>${subs.map(h => `<li><a href="#${h.id}">${label(h)}</a></li>`).join("")}</ol>`;
    const b = li.querySelector(".tg"), sub = li.querySelector(".subs");
    b.addEventListener("click", () => { const o = sub.hidden; sub.hidden = !o; b.setAttribute("aria-expanded", o); });
    ol.append(li);
  });
  toc.innerHTML = '<div class="toc-h">Contents</div>'; toc.append(ol);
})();
