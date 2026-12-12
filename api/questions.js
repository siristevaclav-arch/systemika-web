const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = "kolo-otazek";

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error("redis " + r.status);
  return (await r.json()).result;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_ || !TOKEN) return res.status(500).json({ error: "Databaze neni pripojena" });
  try {
    if (req.method === "GET") {
      const v = await redis(["GET", KEY]);
      return res.status(200).json(v ? JSON.parse(v) : null);
    }
    if (req.method === "POST") {
      const pw = process.env.ADMIN_PASSWORD;
      if (!pw || req.headers["x-admin-password"] !== pw) return res.status(401).json({ error: "bad password" });
      const b = req.body;
      const ok = b && b.w1 && b.w2 && Array.isArray(b.w1.cells) && Array.isArray(b.w2.cells);
      if (!ok || JSON.stringify(b).length > 500000) return res.status(400).json({ error: "bad data" });
      await redis(["SET", KEY, JSON.stringify(b)]);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).end();
  } catch (e) {
    return res.status(500).json({ error: "server" });
  }
};
