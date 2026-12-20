// Servidor de Christmas: sirve la página y gestiona las rondas por WebSocket.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { WebSocketServer } = require("ws");
const PORT = process.env.PORT || 3000, QT = 10, MAXP = 8;

// ===== Preguntas (edítalas aquí; cada una lleva 4 opciones) =====
const QS = [
  { q: "Si tuvieras que poner la música para parchar en familia. ¿Cuál escogerías?", o: ["Unción Tropical", "La fania de Cristo", "Alex Zurdo", "Salsa Cristiana"] },
  { q: "¿Qué no puede faltar en la cena de Navidad?", o: ["Buñuelos", "Natilla", "Lechona", "Tamales"] },
  { q: "¿Cuándo abres los regalos?", o: ["A medianoche", "Al amanecer", "Después de la cena", "Días después"] },
  { q: "¿Cuál es tu plan ideal de diciembre?", o: ["Novenas en familia", "Viaje a la playa", "Maratón de películas", "Fiesta con amigos"] },
  { q: "¿Quién arma el árbol y el pesebre en tu casa?", o: ["Yo", "Mamá", "Todos juntos", "Ya viene armado"] }
];

const PUB = path.join(__dirname, "public");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => {
  let u;
  try { u = decodeURIComponent((q.url || "/").split("?")[0]); } catch { r.writeHead(400); return r.end(); }
  if (u === "/") u = "/index.html";
  const f = path.join(PUB, path.normalize(u));
  if (!f.startsWith(PUB)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); return r.end("No encontrado"); }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    r.end(d);
  });
});

const wss = new WebSocketServer({ server: srv });
const rooms = new Map();
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => { let c; do { c = ""; for (let i = 0; i < 5; i++) c += ALPHA[crypto.randomInt(ALPHA.length)]; } while (rooms.has(c)); return c; };
const live = r => r.order.filter(i => !r.p[i].gone);

function pub(r) {
  const L = live(r);
  const o = {
    code: r.code, host: r.host, status: r.status, q: r.q, questions: QS,
    players: r.order.map(i => ({ id: i, name: r.p[i].name, guess: r.p[i].guess })),
    answered: L.filter(i => r.ans[i]["q" + r.q] !== undefined).length, total: L.length
  };
  if (r.status === "q") o.left = Math.max(0, QT * 1000 - (Date.now() - r.t0));
  if (r.status === "done") o.answers = r.ans;
  return o;
}
function bc(r) {
  const m = JSON.stringify({ t: "state", s: pub(r) });
  live(r).forEach(i => { const w = r.p[i].ws; if (w.readyState === 1) w.send(m); });
}
function startQ(r) { r.status = "q"; r.t0 = Date.now(); clearTimeout(r.tm); r.tm = setTimeout(() => nextQ(r), QT * 1000 + 300); bc(r); }
function nextQ(r) {
  if (r.status !== "q") return;
  clearTimeout(r.tm);
  if (r.q + 1 >= QS.length) { r.status = "done"; setTimeout(() => rooms.delete(r.code), 10 * 60 * 1000); bc(r); }
  else { r.q++; startQ(r); }
}
function check(r) {
  const L = live(r);
  if (r.status === "guess" && L.length && L.every(i => r.p[i].guess)) { r.q = 0; startQ(r); }
  else if (r.status === "q" && L.length && L.every(i => r.ans[i]["q" + r.q] !== undefined)) nextQ(r);
  else bc(r);
}

wss.on("connection", ws => {
  const id = crypto.randomBytes(4).toString("hex");
  let r = null;
  const send = o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const err = m => send({ t: "err", m });
  ws.isAlive = true; ws.on("pong", () => { ws.isAlive = true; });
  send({ t: "hello", id });

  function join(room, name) { r = room; r.p[id] = { name, guess: "", ws, gone: false }; r.ans[id] = {}; r.order.push(id); }
  function drop() {
    if (!r) return;
    const room = r; r = null;
    if (!room.p[id]) return;
    if (room.status === "lobby") { delete room.p[id]; delete room.ans[id]; room.order = room.order.filter(i => i !== id); }
    else room.p[id].gone = true;
    const L = live(room);
    if (!L.length) { clearTimeout(room.tm); rooms.delete(room.code); return; }
    if (room.host === id) room.host = L[0];
    if (room.status === "guess" || room.status === "q") check(room); else bc(room);
  }

  ws.on("message", raw => {
    if (raw.length > 2000) return;
    let d; try { d = JSON.parse(raw); } catch { return; }
    const name = String(d.name || "").trim().slice(0, 20);
    if (d.t === "create" && !r) {
      if (!name) return err("Escribe tu nombre.");
      if (rooms.size > 500) return err("El servidor está lleno, intenta en un rato.");
      const room = { code: newCode(), host: id, status: "lobby", q: -1, order: [], p: {}, ans: {}, t0: 0, tm: null };
      rooms.set(room.code, room); join(room, name); bc(r);
    } else if (d.t === "join" && !r) {
      const room = rooms.get(String(d.code || "").toUpperCase());
      if (!name) return err("Escribe tu nombre.");
      if (!room) return err("No encontré esa ronda. Revisa el código.");
      if (room.status !== "lobby") return err("Esa ronda ya empezó.");
      if (room.order.length >= MAXP) return err("La ronda está llena.");
      join(room, name); bc(r);
    } else if (!r) return;
    else if (d.t === "start" && r.host === id && r.status === "lobby" && live(r).length >= 2) { r.status = "guess"; bc(r); }
    else if (d.t === "guess" && r.status === "guess" && d.id !== id && r.p[d.id]) { r.p[id].guess = d.id; check(r); }
    else if (d.t === "answer" && r.status === "q") {
      const i = Number(d.i);
      if (Number.isInteger(i) && i >= 0 && i < 4 && r.ans[id]["q" + r.q] === undefined) { r.ans[id]["q" + r.q] = i; check(r); }
    } else if (d.t === "leave") drop();
  });
  ws.on("close", drop);
  ws.on("error", () => {});
});

setInterval(() => wss.clients.forEach(w => { if (!w.isAlive) return w.terminate(); w.isAlive = false; w.ping(); }), 25000);
srv.listen(PORT, () => console.log("Christmas escuchando en http://localhost:" + PORT));
