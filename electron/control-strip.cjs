const { ipcRenderer } = require("electron");

// Fills in the screen control strip (control-strip.html) from what main.cjs sends, and answers with its buttons. The
// page has no script of its own: this is all of it, and nothing here reaches a web page.
let ticking = null;

// The page describes who asks; only plain colours reach this page's style, falling back to the avatar's neutral grey.
const colour = (value, fallback) => (/^#[0-9a-f]{6}$/i.test(value) ? value : fallback);

function showAvatar({ photo, initials, colors }) {
  const avatar = document.querySelector(".avatar");
  const [top, bottom, text] = Array.isArray(colors) ? colors : [];
  avatar.replaceChildren(String(initials ?? ""));
  avatar.style.background = `linear-gradient(${colour(top, "#e4e4e7")}, ${colour(bottom, "#d4d4d8")})`;
  avatar.style.color = colour(text, "#18181b");
  if (!photo) return;
  const image = new Image();
  image.alt = "";
  image.src = photo;
  // An avatar that doesn't load keeps the initials.
  image.onload = () => avatar.replaceChildren(image);
}

// "01:12", as the call strip counts.
const elapsed = (since) => {
  const seconds = Math.max(0, Math.floor((Date.now() - since) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};

// The request first, then the control it became; who it is stays the same.
ipcRenderer.on("control-strip:state", (_event, { phase, person, since }) => {
  if (!document.body.dataset.phase) {
    document.querySelector("#name").textContent = String(person.name);
    showAvatar(person);
  }
  document.body.dataset.phase = phase;
  clearInterval(ticking);
  if (phase !== "active") return;
  const counter = document.querySelector("#since");
  counter.textContent = elapsed(since);
  ticking = setInterval(() => (counter.textContent = elapsed(since)), 1000);
});

window.addEventListener("DOMContentLoaded", () => {
  document.querySelector("#deny").addEventListener("click", () => ipcRenderer.send("control-strip:answer", false));
  document.querySelector("#allow").addEventListener("click", () => ipcRenderer.send("control-strip:answer", true));
  document.querySelector("#take-back").addEventListener("click", () => ipcRenderer.send("control-strip:take-back"));
  // The window is as big as what is drawn, so the screen around it stays clickable.
  new ResizeObserver(() => {
    const { width, height } = document.body.getBoundingClientRect();
    if (width && height) ipcRenderer.send("control-strip:size", Math.ceil(width), Math.ceil(height));
  }).observe(document.body);
});
