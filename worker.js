export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json"
    };

    if (url.pathname === "/search") {
      const q = url.searchParams.get("q") || "";
      let results = [];

      // 1. Jalur Utama: Lagu Pop Original (JioSaavn Mirrors)
      const popMirrors = [
        "https://jiosavan-api-with-playlist.vercel.app/api/search/songs?query=",
        "https://saavn.dev/api/search/songs?query="
      ];

      for (const m of popMirrors) {
        try {
          const r = await fetch(m + encodeURIComponent(q), {
            headers: { "User-Agent": "Mozilla/5.0" }
          });
          const j = await r.json();
          const list = j?.data?.results || [];
          if (list.length > 0) {
            const popTracks = list.map(s => ({
              id: "pop_" + s.id,
              title: s.name,
              artist: s.artists?.primary?.[0]?.name || "Pop Artist",
              artwork: s.image?.[s.image.length - 1]?.url || "",
              streamUrl: s.downloadUrl?.[s.downloadUrl.length - 1]?.url || "",
              duration: Number(s.duration || 210)
            })).filter(t => t.streamUrl);
            results.push(...popTracks);
            break;
          }
        } catch (e) {}
      }

      // 2. Jalur Kedua: Lagu Remix, DJ & Indie (Audius)
      try {
        const audiusHost = "https://discoveryprovider.audius.co/v1/tracks";
        const r2 = await fetch(`${audiusHost}/search?query=${encodeURIComponent(q)}&app_name=AryaMusic`);
        const j2 = await r2.json();
        const remixTracks = (j2.data || []).slice(0, 10).map(t => ({
          id: "aud_" + t.id,
          title: t.title,
          artist: t.user?.name || "Artist",
          artwork: t.artwork?.["480x480"] || "",
          streamUrl: `${audiusHost}/${t.id}/stream?app_name=AryaMusic`,
          duration: Number(t.duration || 180)
        }));
        results.push(...remixTracks);
      } catch (e) {}

      return new Response(JSON.stringify({ results }), { headers: cors });
    }

    return new Response(JSON.stringify({ status: "Arya Hybrid Proxy OK" }), { headers: cors });
  }
};
