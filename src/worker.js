import { DurableObject } from "cloudflare:workers";

export class Tree extends DurableObject {
  async fetch(req) {
    const uid = req.headers.get("x-uid") || "";
    if (!/^[0-9a-f]{32}$/.test(uid)) return new Response("bad uid", { status: 400 });
    const s = this.ctx.storage;
    const all = await s.list({ prefix: "d:" });

    if (req.method === "GET") {
      // 다른 사람의 uid는 내보내지 않음
      return Response.json([...all.values()].map(d => ({ ...d, uid: d.uid === uid ? uid : "" })));
    }
    if (req.method === "POST") {
      const b = await req.json().catch(() => null);
      if (!b || !/^o[0-7]\|2[0-5]-\d$/.test(b.item)) return new Response("bad item", { status: 400 });
      if ([...all.values()].some(d => d.uid === uid && d.item === b.item)) return new Response("used", { status: 409 });
      if (all.size >= 1000) return new Response("full", { status: 409 });
      const pos = v => Math.min(100, Math.max(0, Number(v) || 0));
      const id = crypto.randomUUID();
      const d = { id, uid, item: b.item, x: pos(b.x), y: pos(b.y), nick: String(b.nick || "").slice(0, 12), at: Date.now() };
      if (b.msg) d.msg = String(b.msg).slice(0, 200);
      await s.put("d:" + id, d);
      return Response.json({ id });
    }
    if (req.method === "DELETE") {
      const key = "d:" + decodeURIComponent(new URL(req.url).pathname.split("/").pop());
      if (all.get(key)?.uid !== uid) return new Response("forbidden", { status: 403 });
      await s.delete(key);
      return Response.json({ ok: true });
    }
    return new Response("method not allowed", { status: 405 });
  }
}

export default {
  fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === "/api/tree" || pathname.startsWith("/api/tree/"))
      return env.TREE.get(env.TREE.idFromName("main")).fetch(req);
    return env.ASSETS.fetch(req);
  }
};
