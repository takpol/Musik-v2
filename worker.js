export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    // 1. Jalur Utama: Lagu Pop Original (JioSaavn Mirrors)
    const popMirrors = [
      ["https:/", "jiosavan-api-with-playlist.vercel.app", "api", "search", "songs?query="].join("/"),
      ["https:/", "saavn.dev", "api", "search", "songs?query="].join("/")
    ];

    // 2. Jalur Kedua: Remix, DJ & Indie (Audius Discovery)
    const audiusHost = ["https:/", "discoveryprovider.audius.co"].join("/");

    function decodeEntities(str) {
      return String(str || "")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/&#039;/g, "'");
    }

    async function fetchPop(query) {
      for (const m of popMirrors) {
        try {
          const r = await fetch(m + encodeURIComponent(query), {
            headers: { "User-Agent": "Mozilla/5.0" }
          });
          const j = await r.json();
          const list = j?.data?.results || [];
          if (list.length > 0) {
            return list.map(s => ({
              id: "pop_" + s.id,
              title: decodeEntities(s.name || "Tanpa Judul"),
              artist: decodeEntities(s.artists?.primary?.[0]?.name || "Pop Artist"),
              artwork: s.image?.[s.image.length - 1]?.url || "",
              streamUrl: s.downloadUrl?.[s.downloadUrl.length - 1]?.url || "",
              duration: Number(s.duration || 210),
              source: "pop",
              tag: "POP"
            })).filter(t => t.streamUrl);
          }
        } catch (e) {}
      }
      return [];
    }

    async function fetchAudius(query, useTrending = false) {
      try {
        const endpoint = useTrending
          ? `${audiusHost}/v1/tracks/trending?app_name=AryaMusic&limit=12`
          : `${audiusHost}/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=AryaMusic&limit=12`;
        const r = await fetch(endpoint, {
          headers: { "User-Agent": "Mozilla/5.0" }
        });
        const j = await r.json();
        const list = j?.data || [];
        return list.map(t => ({
          id: "aud_" + t.id,
          title: t.title || "Remix Track",
          artist: t.user?.name || "DJ / Indie Artist",
          artwork: t.artwork?.["480x480"] || t.artwork?.["150x150"] || "",
          streamUrl: `${audiusHost}/v1/tracks/${t.id}/stream?app_name=AryaMusic`,
          duration: Number(t.duration || 180),
          source: "remix",
          tag: "REMIX"
        }));
      } catch (e) {
        return [];
      }
    }

    function mergeHybrid(popList, remixList) {
      const merged = [];
      const maxLen = Math.max(popList.length, remixList.length);
      for (let i = 0; i < maxLen; i++) {
        if (popList[i]) merged.push(popList[i]);
        if (remixList[i]) merged.push(remixList[i]);
      }
      return merged;
    }

    // Jalur Pencarian Gabungan (/search?q=...)
    if (url.pathname === "/search") {
      const q = url.searchParams.get("q") || "Pop Indonesia";
      const [pop, remix] = await Promise.all([
        fetchPop(q),
        fetchAudius(q, false)
      ]);
      const results = mergeHybrid(pop, remix);
      return new Response(JSON.stringify({ results, pop, remix }), { headers: cors });
    }

    // Jalur Otomatis Beranda / Trending / Filter Mood
    if (url.pathname === "/trending" || url.pathname === "/home" || url.pathname === "/") {
      const category = (url.searchParams.get("category") || "").toLowerCase();
      const categoryMap = {
        "pop hits": { pop: ["Pop Hits Indonesia", "Mahalini", "Tulus"], remix: ["Top Hits Remix", "Pop Remix Mix"] },
        "sedih": { pop: ["Lagu Galau Indonesia", "Fiersa Besari", "Nadin Amizah"], remix: ["Sad Lofi Remix", "Slowed Reverb Mix"] },
        "senang": { pop: ["Pop Ceria Indonesia", "Upbeat Pop Hits"], remix: ["Party DJ Mix", "Happy Dance Remix"] },
        "remix": { pop: ["Alan Walker", "Marshmello"], remix: ["DJ Remix Viral", "Club Remix"] }
      };

      const cfg = categoryMap[category] || {
        pop: ["Alan Walker", "Pop Hits 2026", "Tulus", "Mahalini", "Ed Sheeran"],
        remix: ["DJ Remix Viral", "Electronic Dance Mix", "Indila Remix"]
      };

      const popPick = cfg.pop[Math.floor(Math.random() * cfg.pop.length)];
      const remixPick = cfg.remix[Math.floor(Math.random() * cfg.remix.length)];

      const [pop, remix] = await Promise.all([
        fetchPop(popPick),
        fetchAudius(remixPick, category === "" || category === "semua")
      ]);

      const results = mergeHybrid(pop, remix);
      return new Response(JSON.stringify({ results, pop, remix }), { headers: cors });
    }

    return new Response(JSON.stringify({ results: [], pop: [], remix: [] }), { headers: cors });
  }
};