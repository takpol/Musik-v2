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
      "https://jiosavan-api-with-playlist.vercel.app/api/search/songs?query=",
      "https://saavn.dev/api/search/songs?query="
    ];

    const moodMap = {
      "Semua": {
        pop: ["Pop Indonesia Hits", "Global Top Hits", "Tulus Mahalini Lyodra", "Alan Walker Taylor Swift"],
        remix: ["DJ Remix Viral TikTok", "Electronic Dance Mix", "Slowed Reverb Remix"]
      },
      "Pop Hits": {
        pop: ["Pop Indonesia Hits", "Mahalini Tulus Lyodra", "Top Global Pop"],
        remix: ["Pop Remix Mix", "Top Hits Remix"]
      },
      "Sedih": {
        pop: ["Lagu Galau Indonesia", "Nadin Amizah Fiersa Besari", "Sad Pop Ballad"],
        remix: ["Sad Lofi Remix", "Slowed Reverb Sad Mix"]
      },
      "Senang": {
        pop: ["Pop Ceria Indonesia", "Upbeat Pop Hits", "Bruno Mars Dua Lipa"],
        remix: ["Party DJ Mix", "Happy Dance Remix"]
      },
      "Remix": {
        pop: ["Alan Walker Marshmello", "EDM Vocal Hits"],
        remix: ["DJ Remix Viral TikTok", "Bass Boosted Club Mix", "Breakbeat Remix"]
      }
    };

    async function fetchWithTimeout(resource, options = {}, timeoutMs = 6000) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        return await fetch(resource, { ...options, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
    }

    async function fetchPop(query, limit = 10, sourceType = "pop") {
      for (const m of popMirrors) {
        try {
          const r = await fetchWithTimeout(`${m}${encodeURIComponent(query)}&limit=${limit}`, {
            headers: { "User-Agent": "Mozilla/5.0" }
          });
          const j = await r.json();
          const list = j?.data?.results || [];
          if (list.length > 0) {
            return list.map(s => ({
              id: (sourceType === "remix" ? "rmx_" : "pop_") + s.id,
              title: s.name,
              artist: s.artists?.primary?.[0]?.name || "Popular Artist",
              artwork: s.image?.[s.image.length - 1]?.url || "",
              streamUrl: s.downloadUrl?.[s.downloadUrl.length - 1]?.url || "",
              duration: Number(s.duration || 210),
              source: sourceType,
              tag: sourceType === "remix" ? "REMIX" : "POP"
            })).filter(t => t.streamUrl);
          }
        } catch (e) {}
      }
      return [];
    }

    function dedupe(tracks) {
      return Array.from(new Map(tracks.map(item => [item.id, item])).values());
    }

    // 1. Jalur Pencarian Lagu Pop & Remix
    if (url.pathname === "/search") {
      const q = (url.searchParams.get("q") || "").trim();
      if (!q) {
        return new Response(JSON.stringify({ results: [], pop: [], remix: [] }), { headers: cors });
      }
      const [popList, remixList] = await Promise.all([
        fetchPop(q, 15, "pop"),
        fetchPop(`${q} remix`, 10, "remix")
      ]);
      const popUnique = dedupe(popList);
      const remixUnique = dedupe(remixList);
      const merged = [];
      const maxLen = Math.max(popUnique.length, remixUnique.length);
      for (let i = 0; i < maxLen; i++) {
        if (popUnique[i]) merged.push(popUnique[i]);
        if (remixUnique[i]) merged.push(remixUnique[i]);
      }
      return new Response(JSON.stringify({
        results: merged,
        pop: popUnique,
        remix: remixUnique
      }), { headers: cors });
    }

    // 2. Jalur Otomatis Beranda & Filter Mood
    if (url.pathname === "/trending" || url.pathname === "/home" || url.pathname === "/") {
      const category = url.searchParams.get("category") || "Semua";
      const cfg = moodMap[category] || moodMap["Semua"];
      const popQueries = [...cfg.pop].sort(() => 0.5 - Math.random()).slice(0, 2);
      const remixQueries = [...cfg.remix].sort(() => 0.5 - Math.random()).slice(0, 2);

      const [popBatches, remixBatches] = await Promise.all([
        Promise.all(popQueries.map(cat => fetchPop(cat, 8, "pop"))),
        Promise.all(remixQueries.map(cat => fetchPop(cat, 6, "remix")))
      ]);

      const popUnique = dedupe(popBatches.flat().sort(() => 0.5 - Math.random()));
      const remixUnique = dedupe(remixBatches.flat().sort(() => 0.5 - Math.random()));
      const merged = dedupe([...popUnique, ...remixUnique].sort(() => 0.5 - Math.random()));

      return new Response(JSON.stringify({
        results: merged,
        pop: popUnique,
        remix: remixUnique
      }), { headers: cors });
    }

    return new Response(JSON.stringify({ results: [], pop: [], remix: [] }), { headers: cors });
  }
};
