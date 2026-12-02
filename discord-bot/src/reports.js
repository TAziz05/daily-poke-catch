// "Report a problem": players flag a question that looks wrong, or a bug. Each report holds only what the player sends
// (the question, a reason, an optional note and basic device info, plus a random device ID for spam limits), is
// posted to a private channel in Towsif's Discord server, and is deleted after 90 days.

const ORIGIN = /^https:\/\/(taziz05\.github\.io|[a-z0-9]+\.ext-twitch\.tv)$/;
const REASONS = { wrong: "The answer is wrong", outdated: "It's out of date", typo: "Typo or unclear wording", two: "More than one answer is right", link: "The source link is broken", bug: "Something's broken", other: "Something else" };
const PER_DAY = 8;

function cors(req) {
  const o = req.headers.get("origin") || "";
  return {
    "access-control-allow-origin": ORIGIN.test(o) || /^https?:\/\/localhost(:\d+)?$/.test(o) ? o : "https://taziz05.github.io",
    "access-control-allow-headers": "content-type",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}
const clip = (v, n) => (typeof v === "string" ? v : "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

let ready = false;
export async function reports(env, req, path, { db, game }) {
  const h = cors(req);
  const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...h, "content-type": "application/json", "cache-control": "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  if (path !== "/report/send" || req.method !== "POST") return out({ error: "not found" }, 404);
  const D = await db(env);
  if (!ready) {
    await D.prepare("CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, dev TEXT, kind TEXT, qid TEXT, reason TEXT, note TEXT, info TEXT, status TEXT DEFAULT 'new', resolution TEXT)").run();
    ready = true;
  }
  await D.prepare("DELETE FROM reports WHERE at < ?").bind(new Date(Date.now() - 90 * 864e5).toISOString()).run();

  const b = await req.json().catch(() => null);
  if (!b) return out({ error: "bad request" }, 400);
  const kind = b.kind === "bug" ? "bug" : "question";
  const reason = REASONS[b.reason] ? b.reason : "other";
  const dev = /^[a-z0-9-]{6,48}$/i.test(b.dev || "") ? b.dev : "anon";
  const qid = /^[A-Za-z0-9_.+-]{1,40}$/.test(b.qid || "") ? b.qid : "";
  if (kind === "question" && !qid) return out({ error: "missing question" }, 400);
  const note = clip(b.note, 500);
  const info = { q: clip(b.q, 300), a: clip(b.a, 120), mode: clip(b.mode, 30), version: clip(b.version, 20), page: clip(b.page, 40), device: clip(b.device, 120), screen: clip(b.screen, 20), src: clip(b.src, 200) };

  const since = new Date(Date.now() - 864e5).toISOString();
  const n = await D.prepare("SELECT COUNT(*) AS n FROM reports WHERE dev = ? AND at > ?").bind(dev, since).first();
  if (dev !== "anon" && n && n.n >= PER_DAY) return out({ error: "Thanks! You've sent a lot of reports today, so try again tomorrow." }, 429);
  if (qid && dev !== "anon") {
    const dup = await D.prepare("SELECT id FROM reports WHERE dev = ? AND qid = ? AND status = 'new'").bind(dev, qid).first();
    if (dup) return out({ ok: true, duplicate: true });
  }
  const at = new Date().toISOString();
  const row = await D.prepare("INSERT INTO reports (at, dev, kind, qid, reason, note, info) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id").bind(at, dev, kind, qid, reason, note, JSON.stringify(info)).first();

  if (env.REPORT_CHANNEL && env.DISCORD_BOT_TOKEN) {
    const f = (name, value, inline) => (value ? { name, value: clip(value, 1000), inline: !!inline } : null);
    const embed = {
      title: `🚩 ${kind === "bug" ? "Bug report" : "Question report"}${qid ? ` · ${qid}` : ""}`,
      color: kind === "bug" ? 0xe0443a : 0xf2c200,
      fields: [
        f("Reason", REASONS[reason], true), f("Mode", info.mode || info.page, true), f("Version", info.version, true),
        f("Question", info.q), f("Answer in the game", info.a, true), f("Source", info.src), f("Note from the player", note),
        f("Device", [info.device, info.screen].filter(Boolean).join(" · ")),
      ].filter(Boolean),
      footer: { text: `${game} · report #${row ? row.id : "?"}` },
      timestamp: at,
    };
    const send = fetch(`https://discord.com/api/v10/channels/${env.REPORT_CHANNEL}/messages`, {
      method: "POST",
      headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ embeds: [embed], allowed_mentions: { parse: [] } }),
    }).then(r => r.ok || r.text().then(t => { console.log("report post failed", r.status, t); return `discord ${r.status}: ${t.slice(0, 160)}`; })).catch(e => `discord error: ${String(e).slice(0, 160)}`);
    const res = await send;
    // keep the reason a post didn't go through, so it can be looked up later
    if (res !== true && row) await D.prepare("UPDATE reports SET resolution = ? WHERE id = ?").bind(String(res), row.id).run();
  } else if (row) {
    await D.prepare("UPDATE reports SET resolution = ? WHERE id = ?").bind(env.REPORT_CHANNEL ? "no bot token set" : "no REPORT_CHANNEL set", row.id).run();
  }
  return out({ ok: true });
}
