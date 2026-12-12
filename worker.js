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

    const popMirrors = [
      ["https:/", "jiosavan-api-with-playlist.vercel.app", "api", "search", "songs?query="].join("/"),
      ["https:/", "saavn.dev", "api", "search", "songs?query="].join("/")
    ];

    async function fetchPop(query, limit = 10) {
      for (const m of popMirrors) {
        try {
          const r = await fetch(`${m}${encodeURIComponent(query)}&limit=${limit}`, {
            headers: { "User-Agent": "Mozilla/5.0" }
          });
          const j = await r.json();
          const list = j?.data?.results || [];
          if (list.length > 0) {
            return list.map(s => ({
              id: "pop_" + s.id,
              title: s.name,
              artist: s.artists?.primary?.[0]?.name || "Popular Artist",
              artwork: s.image?.[s.image.length - 1]?.url || "",
              streamUrl: s.downloadUrl?.[s.downloadUrl.length - 1]?.url || "",
              duration: Number(s.duration || 210)
            })).filter(t => t.streamUrl);
          }
        } catch (e) {}
      }
      return [];
    }

    // 1. Jalur Pencarian Lagu Pop
    if (url.pathname === "/search") {
      const q = url.searchParams.get("q") || "";
      const results = await fetchPop(q, 20);
      return new Response(JSON.stringify({ results }), { headers: cors });
    }

    // 2. Jalur Otomatis Beranda (Campuran Lagu Populer)
    if (url.pathname === "/trending" || url.pathname === "/home" || url.pathname === "/") {
      const categories = [
        "Pop Indonesia Hits",
        "Global Top Hits",
        "Tulus Mahalini Lyodra",
        "Alan Walker Taylor Swift",
        "Kpop Viral Hits",
        "DJ Remix Viral TikTok"
      ];
      const pick = categories.sort(() => 0.5 - Math.random()).slice(0, 3);
      const batches = await Promise.all(pick.map(cat => fetchPop(cat, 8)));
      const merged = batches.flat().sort(() => 0.5 - Math.random());
      const unique = Array.from(new Map(merged.map(item => [item.id, item])).values());
      return new Response(JSON.stringify({ results: unique }), { headers: cors });
    }

    return new Response(JSON.stringify({ results: [] }), { headers: cors });
  }
};
