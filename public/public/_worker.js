const hex = b => Array.from(new Uint8Array(b), n => n.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(16)));
const text = (t, status) => new Response(t, { status });
async function hash(pw, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  // 무료 요금제의 CPU 제한에 맞춘 반복 횟수
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 10000 }, key, 256));
}

async function api(req, db, path) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS ac_users (name TEXT PRIMARY KEY, id TEXT, nick TEXT, salt TEXT, hash TEXT, fails INTEGER DEFAULT 0, until INTEGER DEFAULT 0)"),
    db.prepare("CREATE TABLE IF NOT EXISTS ac_sessions (token TEXT PRIMARY KEY, id TEXT, nick TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS ac_decos (id TEXT PRIMARY KEY, uid TEXT, item TEXT, x REAL, y REAL, nick TEXT, msg TEXT, at INTEGER, UNIQUE(uid, item))")
  ]);

  if (path === "/api/login" && req.method === "POST") {
    const b = await req.json().catch(() => null);
    const nick = String(b?.nick || "").trim(), pw = String(b?.pw || "");
    if (!nick || nick.length > 12 || pw.length < 4 || pw.length > 50) return text("bad input", 400);
    const name = nick.toLowerCase();
    const find = () => db.prepare("SELECT * FROM ac_users WHERE name=?").bind(name).first();
    let u = await find();
    if (!u) {
      const salt = random();
      await db.prepare("INSERT OR IGNORE INTO ac_users (name,id,nick,salt,hash) VALUES (?,?,?,?,?)")
        .bind(name, random(), nick, salt, await hash(pw, salt)).run();
      u = await find();
    }
    if (u.until > Date.now()) return text("locked", 429);
    if (await hash(pw, u.salt) !== u.hash) {
      const fails = u.fails + 1;
      await db.prepare("UPDATE ac_users SET fails=?, until=? WHERE name=?")
        .bind(fails >= 10 ? 0 : fails, fails >= 10 ? Date.now() + 600000 : 0, name).run();
      return text("wrong password", 401);
    }
    const token = random();
    await db.batch([
      db.prepare("UPDATE ac_users SET fails=0 WHERE name=?").bind(name),
      db.prepare("INSERT INTO ac_sessions VALUES (?,?,?)").bind(token, u.id, u.nick)
    ]);
    return Response.json({ token, id: u.id, nick: u.nick });
  }

  const me = await db.prepare("SELECT id,nick FROM ac_sessions WHERE token=?").bind(req.headers.get("x-token") || "").first();
  if (!me) return text("login required", 401);

  if (path === "/api/tree" && req.method === "GET") {
    const { results } = await db.prepare("SELECT * FROM ac_decos ORDER BY at").all();
    return Response.json(results.map(d => ({ ...d, uid: d.uid === me.id ? me.id : "" })));
  }
  if (path === "/api/tree" && req.method === "POST") {
    const b = await req.json().catch(() => null);
    if (!b || !/^o[0-7]\|2[0-5]-\d$/.test(b.item)) return text("bad item", 400);
    const pos = v => Math.min(100, Math.max(0, Number(v) || 0));
    const id = random();
    const r = await db.prepare("INSERT OR IGNORE INTO ac_decos VALUES (?,?,?,?,?,?,?,?)")
      .bind(id, me.id, b.item, pos(b.x), pos(b.y), me.nick, b.msg ? String(b.msg).slice(0, 200) : null, Date.now()).run();
    return r.meta.changes ? Response.json({ id }) : text("used", 409);
  }
  if (path.startsWith("/api/tree/") && req.method === "DELETE") {
    const r = await db.prepare("DELETE FROM ac_decos WHERE id=? AND uid=?").bind(path.slice(10), me.id).run();
    return r.meta.changes ? Response.json({ ok: true }) : text("forbidden", 403);
  }
  return text("not found", 404);
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (!env.DB) return text("no DB binding", 503);
    try { return await api(req, env.DB, pathname); }
    catch (e) { console.error(e); return text("server error", 500); }
  }
};
