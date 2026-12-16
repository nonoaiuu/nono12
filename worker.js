const SHORT_ID_CHARS = "23456789abcdefghjkmnpqrstuvwxyz";
const MAX_BODY_BYTES = 780 * 1024; // ~780KB total JSON limit (safe inside D1 1MB row limit)
const MAX_PHOTOS = 6;
const MAX_PHOTO_CHARS = 180 * 1024; // ~135KB binary JPEG per photo
const MAX_STROKES = 48;
const MAX_POINTS_TOTAL = 2400;
const TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days auto-expiry
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX = 15; // max 15 shares per IP per hour

const ALLOWED_THEMES = new Set(["christmas", "wood", "cake"]);
const ALLOWED_WRITERS = new Set(["bubu", "yier"]);
const ALLOWED_STYLES = new Set(["clear", "frost", "gold", "sakura", "aurora", "candy"]);

function jsonResp(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      ...extraHeaders,
    },
  });
}

function genShortId(len = 8) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += SHORT_ID_CHARS[bytes[i] % SHORT_ID_CHARS.length];
  }
  return out;
}

async function sha256Short(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const arr = new Uint8Array(buf);
  let hex = "";
  for (let i = 0; i < 8; i++) hex += arr[i].toString(16).padStart(2, "0");
  return hex;
}

function sanitizePayload(raw) {
  if (!raw || typeof raw !== "object") {
    return { error: "无效的数据格式" };
  }

  const theme = ALLOWED_THEMES.has(raw.theme) ? raw.theme : "christmas";
  const writer = ALLOWED_WRITERS.has(raw.writer) ? raw.writer : "bubu";
  const message =
    typeof raw.message === "string" ? raw.message.trim().slice(0, 60) : "";
  const from =
    typeof raw.from === "string" ? raw.from.trim().slice(0, 20) : "";

  // Validate photos (strictly JPEG/WebP data URLs only — zero HTML/SVG/JS XSS risk)
  const photos = [];
  if (Array.isArray(raw.photos)) {
    if (raw.photos.length > MAX_PHOTOS) {
      return { error: `最多支持分享 ${MAX_PHOTOS} 张照片` };
    }
    for (const p of raw.photos) {
      if (typeof p !== "string") return { error: "照片数据格式异常" };
      if (!/^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p)) {
        return { error: "仅支持压缩后的 JPEG/WebP 照片" };
      }
      if (p.length > MAX_PHOTO_CHARS) {
        return { error: "单张照片体积过大，请重试" };
      }
      photos.push(p);
    }
  }

  // Validate optional handwritten mist strokes (UV coordinates + brush style)
  const strokes = [];
  let totalPts = 0;
  if (Array.isArray(raw.strokes)) {
    for (const s of raw.strokes.slice(0, MAX_STROKES)) {
      if (!s || !Array.isArray(s.points) || s.points.length < 2) continue;
      const pts = [];
      for (const pt of s.points) {
        if (totalPts >= MAX_POINTS_TOTAL) break;
        if (!Array.isArray(pt) || pt.length < 2) continue;
        const x = Number(pt[0]);
        const y = Number(pt[1]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        if (x < 0 || x > 1 || y < 0 || y > 1) continue;
        pts.push([Math.round(x * 10000) / 10000, Math.round(y * 10000) / 10000]);
        totalPts++;
      }
      if (pts.length >= 2) {
        strokes.push({
          width: Math.max(1, Math.min(8, Number(s.width) || 4)),
          style: ALLOWED_STYLES.has(s.style) ? s.style : "clear",
          radius: Math.max(0.005, Math.min(0.05, Number(s.radius) || 0.016)),
          points: pts,
        });
      }
    }
  }

  if (!photos.length && !strokes.length && !message) {
    return { error: "请至少上传照片、写一句寄语或在玻璃上画点内容再分享哦" };
  }

  return {
    data: {
      v: 1,
      theme,
      writer,
      from,
      message,
      photos,
      strokes,
    },
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/") && request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
        },
      });
    }

    // 1. POST /api/share -> create a new 7-day gift share in D1
    if (url.pathname === "/api/share" && request.method === "POST") {
      try {
        const contentLen = Number(request.headers.get("content-length") || 0);
        if (contentLen > MAX_BODY_BYTES) {
          return jsonResp({ error: "分享内容体积超出上限，请减少照片数量" }, 413);
        }
        const text = await request.text();
        if (text.length > MAX_BODY_BYTES) {
          return jsonResp({ error: "分享内容体积超出上限，请减少照片数量" }, 413);
        }

        let raw;
        try {
          raw = JSON.parse(text);
        } catch {
          return jsonResp({ error: "请求 JSON 解析失败" }, 400);
        }

        const checked = sanitizePayload(raw);
        if (checked.error) {
          return jsonResp({ error: checked.error }, 400);
        }

        const now = Date.now();
        const ip =
          request.headers.get("cf-connecting-ip") ||
          request.headers.get("x-forwarded-for") ||
          "local";
        const ipHash = await sha256Short(ip + ":yierbubu_v1");

        // Opportunistic cleanup of expired rows
        await env.SHARES_DB.prepare("DELETE FROM shares WHERE expires_at < ?")
          .bind(now)
          .run();

        // Simple per-IP hourly rate limit
        const countRow = await env.SHARES_DB.prepare(
          "SELECT COUNT(*) AS cnt FROM shares WHERE ip_hash = ? AND created_at > ?"
        )
          .bind(ipHash, now - RATE_LIMIT_WINDOW_MS)
          .first();
        if (countRow && Number(countRow.cnt) >= RATE_LIMIT_MAX) {
          return jsonResp({ error: "创建太频繁啦，请稍后再试~" }, 429);
        }

        const payloadStr = JSON.stringify(checked.data);
        const expiresAt = now + TTL_MS;
        let id = "";
        for (let attempt = 0; attempt < 5; attempt++) {
          const candidate = genShortId(8);
          try {
            await env.SHARES_DB.prepare(
              "INSERT INTO shares (id, payload, ip_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)"
            )
              .bind(candidate, payloadStr, ipHash, now, expiresAt)
              .run();
            id = candidate;
            break;
          } catch {
            // Collision retry
          }
        }
        if (!id) {
          return jsonResp({ error: "生成短码失败，请重试" }, 500);
        }

        return jsonResp(
          {
            id,
            url: `${url.origin}/globe?s=${id}`,
            expiresAt,
          },
          201
        );
      } catch (err) {
        return jsonResp({ error: "服务暂时开小差，请稍后重试" }, 500);
      }
    }

    // 2. GET /api/share/:id -> read gift share payload from D1
    if (url.pathname.startsWith("/api/share/") && request.method === "GET") {
      const id = url.pathname.slice("/api/share/".length).trim();
      if (!/^[a-z0-9]{6,12}$/.test(id)) {
        return jsonResp({ error: "分享口令无效" }, 400);
      }

      const row = await env.SHARES_DB.prepare(
        "SELECT payload, created_at, expires_at FROM shares WHERE id = ?"
      )
        .bind(id)
        .first();

      if (!row || Number(row.expires_at) < Date.now()) {
        return jsonResp({ error: "这份圣诞水晶球礼物已过期或不存在" }, 404);
      }

      return new Response(row.payload, {
        status: 200,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "public, max-age=3600",
        },
      });
    }

    // 3. All other requests pass straight through to static assets (./dist)
    return env.ASSETS.fetch(request);
  },
};
