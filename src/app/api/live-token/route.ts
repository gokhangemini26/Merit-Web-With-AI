import { GoogleGenAI } from "@google/genai";

// Yapay zekâ danışmanı için tek kullanımlık, kısa ömürlü Live API token'ı üretir.
// Asıl GEMINI_API_KEY sadece sunucuda kalır, tarayıcıya hiç gönderilmez.
export const LIVE_MODEL = "gemini-2.0-flash-exp";

export async function POST(req: Request) {
  // Başka sitelerin bu adresi kullanıp token almasını zorlaştırmak için basit köken kontrolü.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return Response.json({ error: "İzin verilmeyen kaynak" }, { status: 403 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY sunucu ortam değişkeni tanımlı değil");
    return Response.json({ error: "Sunucu ayarı eksik" }, { status: 500 });
  }

  try {
    // Ephemeral token'lar sadece v1alpha sürümünde destekleniyor.
    const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1alpha" } });
    const now = Date.now();
    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime: new Date(now + 15 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
        liveConnectConstraints: { model: LIVE_MODEL },
      },
    });
    return Response.json({ token: token.name, model: LIVE_MODEL });
  } catch (error) {
    console.error("Live token error:", error);
    return Response.json({ error: "Canlı oturum başlatılamadı" }, { status: 502 });
  }
}
