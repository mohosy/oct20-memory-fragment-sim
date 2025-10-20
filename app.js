const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const statsEl = document.getElementById("stats");
const logEl = document.getElementById("log");

const TOTAL = 240;
let blocks = [];
let nextId = 1;

function log(msg) {
  logEl.textContent = `[${new Date().toLocaleTimeString()}] ${msg}\n` + logEl.textContent;
  logEl.textContent = logEl.textContent.split("\n").slice(0, 9).join("\n");
}

function reset() {
  blocks = [{ start: 0, size: TOTAL, id: null, color: null }];
  nextId = 1;
  logEl.textContent = "";
  log("reset memory");
  draw();
}

function allocate() {
  const req = 8 + Math.floor(Math.random() * 45);
  const index = blocks.findIndex((b) => b.id === null && b.size >= req);

  if (index === -1) {
    log(`alloc ${req} failed (no contiguous block)`);
    draw();
    return;
  }

  const hole = blocks[index];
  const alloc = {
    start: hole.start,
    size: req,
    id: nextId++,
    color: `hsl(${Math.floor(Math.random() * 360)}, 72%, 62%)`
  };

  const remain = hole.size - req;
  const after = remain > 0 ? [{ start: hole.start + req, size: remain, id: null, color: null }] : [];
  blocks.splice(index, 1, alloc, ...after);

  log(`alloc id=${alloc.id} size=${req}`);
  draw();
}

function freeRandom() {
  const used = blocks.filter((b) => b.id !== null);
  if (!used.length) {
    log("free skipped (nothing allocated)");
    return;
  }

  const pick = used[Math.floor(Math.random() * used.length)];
  const idx = blocks.findIndex((b) => b.id === pick.id);
  blocks[idx] = { start: pick.start, size: pick.size, id: null, color: null };
  log(`free id=${pick.id}`);
  mergeHoles();
  draw();
}

function mergeHoles() {
  const merged = [];
  for (const b of blocks) {
    const prev = merged[merged.length - 1];
    if (prev && prev.id === null && b.id === null) {
      prev.size += b.size;
    } else {
      merged.push({ ...b });
    }
  }
  blocks = merged;
}

function compact() {
  const used = blocks.filter((b) => b.id !== null).map((b) => ({ ...b }));
  let cursor = 0;
  used.forEach((b) => {
    b.start = cursor;
    cursor += b.size;
  });
  const free = TOTAL - cursor;
  blocks = [...used, { start: cursor, size: free, id: null, color: null }];
  log("compact memory");
  draw();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const scale = canvas.width / TOTAL;

  blocks.forEach((b) => {
    const x = b.start * scale;
    const w = b.size * scale;
    ctx.fillStyle = b.id ? b.color : "#3d3f51";
    ctx.fillRect(x, 40, w, 140);
    ctx.strokeStyle = "#14151d";
    ctx.strokeRect(x, 40, w, 140);

    ctx.fillStyle = "#f4f0ff";
    ctx.font = "12px monospace";
    const label = b.id ? `#${b.id} (${b.size})` : `free (${b.size})`;
    if (w > 48) ctx.fillText(label, x + 4, 120);
  });

  const usedSize = blocks.filter((b) => b.id !== null).reduce((a, b) => a + b.size, 0);
  const holes = blocks.filter((b) => b.id === null);
  const usedPct = (usedSize / TOTAL) * 100;
  statsEl.textContent = `Used: ${usedPct.toFixed(1)}% | Fragments: ${holes.length}`;
}

document.getElementById("alloc").addEventListener("click", allocate);
document.getElementById("free").addEventListener("click", freeRandom);
document.getElementById("compact").addEventListener("click", compact);
document.getElementById("reset").addEventListener("click", reset);

reset();
