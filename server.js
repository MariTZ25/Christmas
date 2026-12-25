// Servidor de Christmas: página, cuentas, rondas de preguntas y ruleta de poses.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { WebSocketServer } = require("ws");
const POSE = require("./pose");
const PORT = process.env.PORT || 3000, MAXP = 8;
const SPIN_MS = Number(process.env.SPIN_MS) || 6500;

// ===== Bancos de preguntas (edítalos aquí; cada pregunta lleva 4 opciones) =====
// En cada partida se eligen PER_BANK preguntas al azar y distintas de cada banco.
const music = [
  {p1:"Si tuvieras que poner la música para parchar en familia. ¿Cuál escogerías?", o: ["Unción Tropical", "La fania de Cristo", "Alex Zurdo", "Salsa Cristiana"]},
  {p1:"¿Qué canción podrías escuchar sin parar todo el día", o: ["Tengo un Dios que todo lo puede", "Sonríele", "Días de Elías", "Mi GPS"]},
  {p1:"¿Qué canción no puede faltar mientras decoran el árbol de Navidad en familia?", o: ["Noche de Paz", "Es navidad - Marcos Witt", "Gloria en lo Alto", "En Navidad - Unción Tropical"]},
  {p1:"Si te toca poner la música para animar la novena y que nadie se duerma, ¿cuál pones?", o: ["La Fania de Cristo - Popurrí alegre", "Gozo en Mi Alma", "Alabaré (en salsa)", "Los Peces en el Río (cumbia)"]},
  {p1:"¿Qué canción pondrías de fondo mientras están esperando las 12?", o: ["Noche de Paz", "Santo Es el Que Vive", "Qué Lindo Es Mi Cristo", "Estrella de Belén"]},
  {p1:"¿Cuál de estas pondrías a todo volumen el 25 de diciembre para celebrar en la sala?", o: ["Días de Elías", "Tengo un Dios que todo lo puede", "La Vida Es Así (Alex Zurdo)", "Te Alabaré (Marcos Witt)"]},
];

const impulsivo = [
  {p1:"Te dicen 'dame un mordisquito' al buñuelo y te lo devuelven con un hueco del tamaño de un cráter. ¿Qué haces?", o: ["Me como lo que queda de un bocado pa' no sufrir", "Finjo demencia y digo 'así venía'", "Le digo: carambaaa avise cuando empiece a comer gente", "Le regalo el plato y me voy a llorar a la cocina"]},
  {p1:"Abren la olla de la natilla y te dicen 'espera que enfríe'. ¿Tu boca qué opina?", o: ["Que el paladar se regenera, métale cuchara", "Soplo 0.2 segundos y me quemo igual", "Hago fila con cara de perrito abandonado", "Me tomo el chocolate hirviendo pa' empatar"]},
  {p1:"Están en la novena y a alguien le da un ataque de risa de la nada. ¿Qué haces tú?", o: ["Me río el doble de duro aunque no sepa ni de qué es", "Miro al techo intentando no reírme", "Me tapo la cara y hago ruidos de olla pitadora", "Le pego un codazo disimulado pa' que se calle"]},
  {p1:"Te toca lavar la loza después de la cena de Navidad y te dicen 'déjala ahí que mañana la lavamos'. ¿Tu reacción?", o: ["Salgo corriendo antes de que se arrepientan", "Los lavo ya y pongo a todos a que hagan algo también", "Lavo 3 platos y digo que se acabó el jabón", "Me hago el dormido en el mueble "]},
  {p1:"Te dan un regalo y cuando lo abres es un par de medias. ¿Cuál es tu primer pensamiento?", o: ["¡Qué elegancia, justo las que se me perdieron!", "Finjo una emoción de nivel Oscar por 5 segundos", "Miro la cara de quien me lo dio esperando a que sea broma", "Reviso si de pronto traen un billete escondido adentro"]},
  {p1:"Te dicen 'no vayas a tocar la comida que es para la cena'. ¿Cuánto duras sin pellizcar algo?", o: ["3 segundos, ya probé si le falta sal", "Me llevo una papita mientras todos miran el árbol", "Hago guardia al lado de la olla pa' que nadie más pique", "Me como un pan para echarle algo al estomago mientras tanto"]},
];

const sociabilidad = [
  {p1:"Llegan a la casa donde va a ser la novena y todavía no ha empezado. ¿Qué haces mientras tanto?", o: ["Me pongo a conversar con todo el que va llegando", "Me siento con la gente que ya conozco y ahí me quedo", "Ayudo en la cocina pa' tener algo que hacer", "Me quedo mirando el árbol o el celular mientras tanto"]},
  {p1:"Se sientan a comer y quedaste al lado de un familiar con el que casi no hablas. ¿Qué pasa?", o: ["Le saco tema y terminamos hablando toda la noche", "Le pregunto cómo ha estado y ahí se queda la charla", "Nos sonreímos mientras comemos en silencio", "Me concentro en el plato como si fuera examen"]},
  {p1:"En el grupo de la familia proponen armar un amigo secreto o intercambio de regalos. ¿Tu reacción?", o: ["¡De una! Y me ofrezco a organizar el sorteo", "Participo con gusto pero sin complicarme mucho", "Me parece el juego más huesero", "Digo que sí pa' no quedar mal, pero me da pereza buscar regalo"]},
  {p1:"Acaba la comida y todos se quedan en la sala echando cuento. ¿Tú qué haces?", o: ["Me quedo sentado con ellos", "Rato después me cambio de silla a hablar con otro grupo", "Me quedo un ratico pero ya voy pensando en irme a descansar", "Apenas termino de comer busco la forma de despedirme"]},
  {p1:"Están tomando fotos navideñas y te llaman para salir en la grupal. ¿Qué harías?", o: ["Me meto de primero al centro y hago pose", "Me hago a un ladito pero sonriendo normal", "Me toca que me llamen dos veces pa' pararme", "Digo 'no, yo mejor la tomo'"]},
  {p1:"Es 25 de diciembre y te invitan al recalentado con gente que casi no ves. ¿Qué decides?", o: ["Voy de una, entre más gente mejor", "Voy un rato a saludar y probar la comida", "Depende de si va alguien de confianza", "Me quedo en la casa descansando en pijama"]}
];

const BANCOS = [music, impulsivo, sociabilidad], PER_BANK = 2;
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// 2 preguntas de cada banco, en el orden: música, impulsividad, sociabilidad.
// Primero salen las que ningún jugador de la sala ha visto. Si ya no quedan, vuelven las más antiguas.
const clave = t => t.toLowerCase().replace(/[^a-záéíóúüñ0-9]/g, "");
// Si una pregunta quedó escrita dos veces en los bancos, solo cuenta una.
const sinRepetir = BANCOS.map((b, i) => { const antes = new Set(BANCOS.slice(0, i).flat().map(x => clave(x.p1))); return [...new Map(b.map(x => [clave(x.p1), x])).values()].filter(x => !antes.has(clave(x.p1))); });
const pickQuestions = users => sinRepetir.flatMap(b => shuffle(b).map(x => {
  const veces = users.map(u => (DB.users[u].seen || {})[x.p1] || 0);
  return { x, n: veces.filter(Boolean).length, last: Math.max(0, ...veces) };
}).sort((a, c) => a.n - c.n || a.last - c.last).slice(0, PER_BANK).map(({ x }) => ({ q: x.p1, o: x.o })));


// ===== Almacenamiento =====
// Por defecto guarda en un archivo (DATA_DIR). Si defines UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN,
// guarda en esa base de datos gratuita, que sobrevive a reinicios de Render.
const DATA = process.env.DATA_DIR || path.join(__dirname, "data");
const UP = process.env.UPSTASH_REDIS_REST_URL, UT = process.env.UPSTASH_REDIS_REST_TOKEN;
const FILE = path.join(DATA, "store.json");
let DB = { users: {}, sess: {} };
const dirtyU = new Set(); let dirtyS = false, flushing = false;
async function rcmd(a) {
  const res = await fetch(UP, { method: "POST", headers: { Authorization: "Bearer " + UT, "Content-Type": "application/json" }, body: JSON.stringify(a) });
  const j = await res.json(); if (j.error) throw new Error(j.error); return j.result;
}
async function load() {
  if (UP && UT) {
    const keys = await rcmd(["KEYS", "xmas:u:*"]);
    for (let i = 0; i < keys.length; i += 50) {
      const part = keys.slice(i, i + 50), vals = await rcmd(["MGET", ...part]);
      part.forEach((k, j) => { try { DB.users[k.slice(7)] = JSON.parse(vals[j]); } catch {} });
    }
    try { DB.sess = JSON.parse(await rcmd(["GET", "xmas:sess"]) || "{}"); } catch {}
    console.log("Datos cargados de Upstash:", Object.keys(DB.users).length, "usuarios");
  } else {
    fs.mkdirSync(DATA, { recursive: true });
    try { DB = Object.assign(DB, JSON.parse(fs.readFileSync(FILE, "utf8"))); } catch {}
    console.log("Datos en archivo:", FILE, "-", Object.keys(DB.users).length, "usuarios");
  }
}
function persist(u, sess) {
  if (u) dirtyU.add(u); if (sess) dirtyS = true;
  if (flushing) return; flushing = true;
  setTimeout(async () => {
    flushing = false;
    const us = [...dirtyU], s = dirtyS; dirtyU.clear(); dirtyS = false;
    try {
      if (UP && UT) {
        for (const x of us) await rcmd(["SET", "xmas:u:" + x, JSON.stringify(DB.users[x])]);
        if (s || us.length) await rcmd(["SET", "xmas:sess", JSON.stringify(DB.sess)]);
      } else {
        fs.writeFileSync(FILE + ".tmp", JSON.stringify(DB)); fs.renameSync(FILE + ".tmp", FILE);
      }
    } catch (e) { console.error("Error guardando:", e.message); us.forEach(x => dirtyU.add(x)); dirtyS = dirtyS || s; }
  }, 700);
}

// ===== Cuentas =====
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const hashPw = (p, salt) => crypto.scryptSync(p, salt, 32).toString("hex");
const UN = /^[a-z0-9_.]{3,20}$/, EM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const online = new Map(), fails = new Map();
const throttled = ip => { const f = fails.get(ip); return f && f.n >= 8 && Date.now() - f.t < 600000; };
const failed = ip => { const f = fails.get(ip) || { n: 0, t: 0 }; if (Date.now() - f.t > 600000) f.n = 0; f.n++; f.t = Date.now(); fails.set(ip, f); };
const mePub = u => { const x = DB.users[u]; return { u, name: x.name, bio: x.bio, email: x.email, linked: x.linked, coins: x.coins, games: x.games, friends: x.friends, inbox: x.inbox.slice(0, 50), sent: x.sent.slice(0, 50) }; };
const toUser = (u, o) => { const m = JSON.stringify(o); (online.get(u) || []).forEach(w => { if (w.readyState === 1) w.send(m); }); };
const pushMe = u => { if (DB.users[u]) toUser(u, { t: "me", me: mePub(u) }); };
const clean = (s, n) => String(s == null ? "" : s).trim().slice(0, n);

// ===== Servidor web =====
const PUB = path.join(__dirname, "public");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf" };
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
const wss = new WebSocketServer({ server: srv, maxPayload: 300 * 1024 });
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = map => { let c; do { c = ""; for (let i = 0; i < 5; i++) c += ALPHA[crypto.randomInt(ALPHA.length)]; } while (map.has(c)); return c; };

// ===== Rondas de preguntas =====
const rooms = new Map();
const live = r => r.order.filter(i => !r.p[i].gone);
function pub(r) {
  const L = live(r);
  const o = {
    code: r.code, host: r.host, status: r.status, q: r.q, questions: r.qs,
    players: r.order.map(i => ({ id: i, name: r.p[i].name, guess: r.p[i].guess })),
    answered: L.filter(i => r.ans[i]["q" + r.q] !== undefined).length, total: L.length
  };
  if (r.status === "done") o.answers = r.ans;
  return o;
}
function bc(r) {
  const m = JSON.stringify({ t: "state", s: pub(r) });
  live(r).forEach(i => { const w = r.p[i].ws; if (w.readyState === 1) w.send(m); });
}
function startQ(r) {
  // Se anota como vista apenas aparece en pantalla.
  live(r).forEach(u => { const x = DB.users[u]; if (x) { (x.seen || (x.seen = {}))[r.qs[r.q].q] = Date.now(); persist(u); } });
  r.status = "q"; bc(r); } // sin reloj: check() avanza cuando todos responden
function nextQ(r) {
  if (r.status !== "q") return;
  clearTimeout(r.tm);
  if (r.q + 1 >= r.qs.length) {
    r.status = "done";
    live(r).forEach(u => { const x = DB.users[u]; if (x) { x.coins += 10; x.games.push(Date.now()); persist(u); pushMe(u); } });
    setTimeout(() => rooms.delete(r.code), 10 * 60 * 1000); bc(r);
  } else { r.q++; startQ(r); }
}
function check(r) {
  const L = live(r);
  if (r.status === "guess" && L.length && L.every(i => r.p[i].guess)) { r.q = 0; startQ(r); }
  else if (r.status === "q" && L.length && L.every(i => r.ans[i]["q" + r.q] !== undefined)) nextQ(r);
  else bc(r);
}

// ===== Ruleta de poses =====
const rrooms = new Map();
const rlive = r => r.order.filter(i => !r.p[i].gone);
function rpub(r) {
  const o = {
    code: r.code, host: r.host, status: r.status, victim: r.victim, slots: r.slots, pose: POSE,
    players: r.order.map(u => ({ id: u, name: r.p[u].name, spent: r.p[u].spent, pick: r.p[u].pick, ready: r.p[u].ready, gone: r.p[u].gone }))
  };
  return o;
}
function rbc(r) {
  const m = JSON.stringify({ t: "rstate", s: rpub(r) });
  r.order.forEach(u => { const p = r.p[u]; if (!p.gone && p.ws.readyState === 1) p.ws.send(m); });
}
// La compra no tiene límite de tiempo: termina cuando todos los compradores marcan "Listo".
function rbuyPhase(r) { r.status = "buy"; clearTimeout(r.tm); rcheck(r); }
function rcheck(r) {
  if (r.status === "buy" && rlive(r).every(u => u === r.victim || r.p[u].ready)) rdone(r);
  else rbc(r);
}
function rdone(r) {
  if (r.status !== "buy") return;
  clearTimeout(r.tm); r.status = "done";
  r.order.forEach(u => {
    const s = r.p[u].spent, x = DB.users[u];
    if (s > 0 && x) { x.coins = Math.max(0, x.coins - s); persist(u); pushMe(u); }
    r.p[u].spent = 0; r.p[u].pick = null; r.p[u].ready = false;
  });
  rbc(r);
}

// ===== Conexiones =====
wss.on("connection", (ws, req) => {
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  let r = null, rr = null; ws.u = null;
  const send = o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const err = m => send({ t: "err", m }), aerr = m => send({ t: "autherr", m }), toast = m => send({ t: "toast", m });
  ws.isAlive = true; ws.on("pong", () => { ws.isAlive = true; });

  function join(room) { r = room; r.p[ws.u] = { name: DB.users[ws.u].name, guess: "", ws, gone: false }; r.ans[ws.u] = {}; r.order.push(ws.u); }
  function drop() {
    if (!r) return;
    const room = r, id = ws.u; r = null;
    if (!room.p[id]) return;
    if (room.status === "lobby") { delete room.p[id]; delete room.ans[id]; room.order = room.order.filter(i => i !== id); }
    else room.p[id].gone = true;
    const L = live(room);
    if (!L.length) { clearTimeout(room.tm); rooms.delete(room.code); return; }
    if (room.host === id) room.host = L[0];
    if (room.status === "guess" || room.status === "q") check(room); else bc(room);
  }
  function rjoin(room) { rr = room; rr.p[ws.u] = { name: DB.users[ws.u].name, ws, gone: false, spent: 0, pick: null, ready: false }; rr.order.push(ws.u); }
  function rdrop() {
    if (!rr) return;
    const room = rr, id = ws.u; rr = null;
    if (!room.p[id]) return;
    if (room.status === "lobby") { delete room.p[id]; room.order = room.order.filter(i => i !== id); }
    else room.p[id].gone = true;
    const L = rlive(room);
    if (!L.length) { clearTimeout(room.tm); rrooms.delete(room.code); return; }
    if (room.host === id) room.host = L[0];
    rcheck(room);
  }
  function login(u, tok) {
    if (ws.u) logoutLocal();
    ws.u = u; if (!online.has(u)) online.set(u, new Set()); online.get(u).add(ws);
    send({ t: "auth", ok: true, token: tok, me: mePub(u), photos: DB.users[u].photos });
  }
  function logoutLocal() {
    drop(); rdrop();
    const s = online.get(ws.u); if (s) { s.delete(ws); if (!s.size) online.delete(ws.u); }
    ws.u = null;
  }
  const newToken = u => { const tok = crypto.randomBytes(24).toString("hex"); DB.sess[sha(tok)] = u; persist(null, true); return tok; };

  ws.on("message", raw => {
    let d; try { d = JSON.parse(raw); } catch { return; }
    const T = d.t;
    if (T === "reg") {
      const u = clean(d.u, 40).toLowerCase(), p = String(d.p || "");
      if (!UN.test(u)) return aerr("El usuario debe tener de 3 a 20 caracteres: letras, números, punto o guion bajo.");
      if (p.length < 6 || p.length > 100) return aerr("La contraseña debe tener al menos 6 caracteres.");
      if (DB.users[u]) return aerr("Ese usuario ya existe.");
      const salt = crypto.randomBytes(16).toString("hex");
      DB.users[u] = { name: u, salt, hash: hashPw(p, salt), coins: 0, games: [], photos: [], friends: [], sent: [], bio: "", email: "", linked: false,
        inbox: [{ from: "christmas", name: "Equipo Christmas", t: "¡Bienvenido! Juega rondas para ganar monedas y úsalas en la ruleta de poses.", d: Date.now() }] };
      persist(u); return login(u, newToken(u));
    }
    if (T === "login") {
      if (throttled(ip)) return aerr("Demasiados intentos fallidos. Espera unos minutos.");
      const u = clean(d.u, 40).toLowerCase(), p = String(d.p || ""), x = DB.users[u];
      let ok = false;
      if (x) { const h = Buffer.from(hashPw(p, x.salt), "hex"), k = Buffer.from(x.hash, "hex"); ok = h.length === k.length && crypto.timingSafeEqual(h, k); }
      else hashPw(p, "0".repeat(32));
      if (!ok) { failed(ip); return aerr("Usuario o contraseña incorrectos."); }
      return login(u, newToken(u));
    }
    if (T === "resume") {
      const u = DB.sess[sha(String(d.token || ""))];
      if (!u || !DB.users[u]) return send({ t: "auth", ok: false });
      return login(u, String(d.token));
    }
    if (!ws.u) return err("Inicia sesión primero.");
    const me = DB.users[ws.u], u0 = ws.u;
    switch (T) {
      case "logout": { delete DB.sess[sha(String(d.token || ""))]; persist(null, true); logoutLocal(); break; }
      case "profile": {
        const email = clean(d.email, 80);
        if (email && !EM.test(email)) return err("Escribe un correo válido.");
        me.name = clean(d.name, 20) || me.name; me.bio = clean(d.bio, 200); me.email = email; me.linked = !!d.linked && !!email;
        persist(u0); pushMe(u0); toast(me.linked ? "Correo conectado." : "Cambios guardados."); break;
      }
      case "addfriend": {
        const f = clean(d.u, 40).toLowerCase().replace(/^@/, "");
        if (!f) return err("Escribe un usuario.");
        if (f === u0) return err("Ese eres tú.");
        if (!DB.users[f]) return err("No existe ese usuario.");
        if (me.friends.includes(f)) return err("Ya es tu amigo.");
        if (me.friends.length >= 100) return err("Llegaste al máximo de amigos.");
        me.friends.push(f); persist(u0); pushMe(u0); break;
      }
      case "rmfriend": { me.friends = me.friends.filter(x => x !== clean(d.u, 40)); persist(u0); pushMe(u0); break; }
      case "note": {
        const to = clean(d.to, 40), text = clean(d.text, 280);
        if (!me.friends.includes(to) || !DB.users[to]) return err("Solo puedes enviar notas a tus amigos.");
        if (!text) return err("Escribe algo primero.");
        const now = Date.now(), rec = DB.users[to];
        rec.inbox.unshift({ from: u0, name: me.name, t: text, d: now }); rec.inbox = rec.inbox.slice(0, 100);
        me.sent.unshift({ to, t: text, d: now }); me.sent = me.sent.slice(0, 100);
        persist(u0); persist(to); pushMe(u0); pushMe(to);
        toUser(to, { t: "toast", m: "Nueva nota de " + me.name }); toast("Nota enviada a " + to + "."); break;
      }
      case "photo": {
        const img = String(d.data || "");
        if (!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(img) || img.length > 160000) return err("La foto no es válida o es muy pesada.");
        if (me.photos.length >= 6) return err("Máximo 6 fotos.");
        me.photos.push(img); persist(u0); toUser(u0, { t: "photos", photos: me.photos }); break;
      }
      case "delphoto": { const i = Number(d.i); if (Number.isInteger(i) && me.photos[i]) { me.photos.splice(i, 1); persist(u0); toUser(u0, { t: "photos", photos: me.photos }); } break; }

      // ---- rondas de preguntas ----
      case "create": {
        if (r) return;
        if (rooms.size > 500) return err("El servidor está lleno, intenta en un rato.");
        const room = { qs: [], code: newCode(rooms), host: u0, status: "lobby", q: -1, order: [], p: {}, ans: {}, t0: 0, tm: null };
        rooms.set(room.code, room); join(room); bc(r); break;
      }
      case "join": {
        if (r) return;
        const room = rooms.get(clean(d.code, 8).toUpperCase());
        if (!room) return err("No encontré esa ronda. Revisa el código.");
        if (room.p[u0]) return err("Ya estás en esa ronda desde otro dispositivo.");
        if (room.status !== "lobby") return err("Esa ronda ya empezó.");
        if (room.order.length >= MAXP) return err("La ronda está llena.");
        join(room); bc(r); break;
      }
      case "start": if (r && r.host === u0 && r.status === "lobby" && live(r).length >= 2) { r.qs = pickQuestions(live(r)); r.status = "guess"; bc(r); } break;
      case "guess": if (r && r.status === "guess" && d.id !== u0 && r.p[d.id]) { r.p[u0].guess = d.id; check(r); } break;
      case "answer": {
        if (!r || r.status !== "q") return;
        const i = Number(d.i);
        if (Number.isInteger(i) && i >= 0 && i < 4 && r.ans[u0]["q" + r.q] === undefined) { r.ans[u0]["q" + r.q] = i; check(r); }
        break;
      }
      case "leave": drop(); break;

      // ---- ruleta de poses ----
      case "rcreate": {
        if (rr) return;
        if (rrooms.size > 300) return err("El servidor está lleno, intenta en un rato.");
        const room = { code: newCode(rrooms), host: u0, status: "lobby", victim: null, slots: {}, order: [], p: {}, t0: 0, tm: null };
        rrooms.set(room.code, room); rjoin(room); rbc(rr); break;
      }
      case "rjoin": {
        if (rr) return;
        const room = rrooms.get(clean(d.code, 8).toUpperCase());
        if (!room) return err("No encontré esa ruleta. Revisa el código.");
        if (room.p[u0]) return err("Ya estás en esa ruleta desde otro dispositivo.");
        if (room.status !== "lobby") return err("Esa ruleta ya empezó.");
        if (room.order.length >= MAXP) return err("La ruleta está llena.");
        rjoin(room); rbc(rr); break;
      }
      case "rstart": {
        if (!rr || rr.host !== u0 || rr.status !== "lobby") return;
        const L = rlive(rr); if (L.length < 2) return err("Se necesitan al menos 2 jugadores.");
        rr.victim = L[crypto.randomInt(L.length)]; rr.slots = {}; rr.status = "spin";
        const room = rr; clearTimeout(room.tm);
        room.tm = setTimeout(() => { if (room.status === "spin") rbuyPhase(room); }, SPIN_MS);
        rbc(room); break;
      }
      case "rpick": {
        if (!rr || rr.status !== "buy" || rr.victim === u0) return;
        const sl = POSE.find(s => s.id === d.slot), i = Number(d.opt);
        if (!sl || !Number.isInteger(i) || !sl.o[i]) return;
        rr.p[u0].pick = { slot: sl.id, opt: i }; rr.p[u0].ready = false; rbc(rr); break;
      }
      case "rbuy": {
        if (!rr || rr.status !== "buy") return;
        if (rr.victim === u0) return err("Tú harás la pose; los demás la compran.");
        const sl = POSE.find(s => s.id === d.slot), i = Number(d.opt), op = sl && sl.o[i];
        if (!op || !Number.isInteger(i)) return;
        const cur = rr.slots[sl.id];
        if (cur && cur.by === u0) return err("Esa parte ya es tuya.");
        const cost = cur ? Math.max(cur.paid + 5, op.p) : op.p;
        if (me.coins - rr.p[u0].spent < cost) return err("No te alcanzan las monedas (necesitas " + cost + ").");
        if (cur) { rr.p[cur.by].spent -= cur.paid; rr.p[cur.by].ready = false; }
        rr.p[u0].ready = false;
        rr.p[u0].spent += cost; rr.p[u0].pick = null;
        rr.slots[sl.id] = { opt: i, by: u0, paid: cost }; rbc(rr); break;
      }
      case "rready": {
        if (!rr || rr.status !== "buy" || rr.victim === u0) return;
        rr.p[u0].ready = true; rcheck(rr); break;
      }
      case "rnew": {
        if (!rr || rr.host !== u0 || rr.status !== "done") return;
        rr.status = "lobby"; rr.victim = null; rr.slots = {}; rr.order.forEach(u => { rr.p[u].spent = 0; rr.p[u].pick = null; rr.p[u].ready = false; });
        rbc(rr); break;
      }
      case "rleave": rdrop(); break;
    }
  });
  ws.on("close", logoutLocal);
  ws.on("error", () => {});
});

setInterval(() => wss.clients.forEach(w => { if (!w.isAlive) return w.terminate(); w.isAlive = false; w.ping(); }), 25000);
load().then(() => srv.listen(PORT, () => console.log("Christmas escuchando en http://localhost:" + PORT)))
  .catch(e => { console.error("No se pudo cargar la base de datos:", e.message); process.exit(1); });