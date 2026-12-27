window.XatParser = (() => {
  function validName(s) { return /^[A-Za-z0-9_-]{1,100}$/.test(s); }
  function validId(s) { return /^\d{1,20}$/.test(s); }
  function normalizeRoom(r) {
    if (!r || typeof r !== "object" || Array.isArray(r)) throw new Error("Each room must be an object.");
    const gn = r.gn == null ? "" : String(r.gn).trim();
    const id = r.id == null ? "" : String(r.id).trim();
    if (!gn && !id) throw new Error("Enter a group name or a numeric chat ID.");
    if (gn && !validName(gn)) throw new Error("Group names can contain only letters, numbers, underscores, and hyphens.");
    if (id && !validId(id)) throw new Error("Chat ID must contain only numbers.");
    const label = r.label == null ? "" : String(r.label).trim();
    if (label.length > 60) throw new Error("Custom labels must be 60 characters or fewer.");
    const category = r.category || "Favorite";
    if (!CATEGORIES.includes(category)) throw new Error("Choose a valid room category.");
    return {key:typeof r.key === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(r.key) ? r.key : uid(), gn, id, label, category, pinned:r.pinned !== false};
  }
  function loadRooms() {
    const raw = storageGet(KEY);
    if (raw === null) return defaults();
    try {
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return defaults();
      const seen = new Set();
      return data.map(normalizeRoom).map(r => {
        if (seen.has(r.key)) r.key = uid();
        seen.add(r.key); return r;
      });
    } catch { return defaults(); }
  }
  function saveRooms() { return storageSet(KEY, JSON.stringify(rooms)); }
  function sameRoom(a,b) {
    if (!a || !b) return false;
    if (a.gn && b.gn) return a.gn.toLowerCase() === b.gn.toLowerCase();
    return Boolean(a.id && b.id && a.id === b.id);
  }
  function displayName(r) { return r.label || r.gn || ("Chat " + r.id); }
  function embedURL(r) {
    const p = [];
    if (r.id) p.push("id=" + encodeURIComponent(r.id));
    if (r.gn) p.push("gn=" + encodeURIComponent(r.gn));
    return "https://xat.com/embed/chat.php#" + p.join("&");
  }
  function directURL(r) {
    return r.gn ? "https://xat.com/" + encodeURIComponent(r.gn) : embedURL(r);
  }
  function decodeEntities(s) {
    return s.replace(/&amp;/gi,"&").replace(/&#0*38;|&#x0*26;/gi,"&")
      .replace(/&quot;|&#34;/gi,'"').replace(/&#0*39;|&apos;/gi,"'");
  }
  function parseRoom(input) {
    let s = decodeEntities(String(input || "")).trim();
    if (!s) throw new Error("Enter a room name or paste a xat link.");
    let gn = "", id = "";
    if (validName(s)) {
      if (/^\d+$/.test(s)) id = s; else gn = s;
    } else if (/^\[chat:/i.test(s)) {
      const m = s.match(/^\[chat:\s*[^:\]]+:\s*[^:\]]+:\s*(\d+)\s*:\s*([A-Za-z0-9_-]+)\s*\]$/i);
      if (!m) throw new Error("That xat chat code isn't valid.");
      id = m[1]; gn = m[2];
    } else if (/^#?(?:id|gn)=/i.test(s)) {
      const p = new URLSearchParams(s.replace(/^#/,""));
      gn = p.get("gn") || ""; id = p.get("id") || "";
    } else {
      let candidate = s;
      if (/<iframe\b/i.test(s)) {
        const doc = new DOMParser().parseFromString(s, "text/html");
        const frame = doc.querySelector("iframe");
        candidate = frame ? (frame.getAttribute("src") || "") : "";
        if (!candidate) throw new Error("The embed code doesn't contain a chat address.");
      } else if (/</.test(s)) {
        throw new Error("Paste an official xat iframe embed code or a xat room link.");
      }
      candidate = candidate.trim();
      if (candidate.startsWith("//")) candidate = "https:" + candidate;
      else if (!/^[a-z][a-z0-9+.-]*:/i.test(candidate)) candidate = "https://" + candidate;
      let u;
      try { u = new URL(candidate); } catch { throw new Error("Paste a valid xat.com room link or embed code."); }
      if (!["https:","http:"].includes(u.protocol) || !["xat.com","www.xat.com"].includes(u.hostname.toLowerCase()) || u.username || u.password || u.port) {
        throw new Error("Use an official xat.com room link or official xat embed code.");
      }
      const path = u.pathname.replace(/\/+$/,"");
      if (/^\/(?:embed\/chat\.php|web_gear\/chat\/(?:embed\.php|chat\.swf))$/i.test(path)) {
        const q = new URLSearchParams(u.search);
        const h = new URLSearchParams(u.hash.replace(/^#/,""));
        gn = h.get("gn") || q.get("gn") || "";
        id = h.get("id") || q.get("id") || "";
      } else {
        const parts = path.split("/").filter(Boolean);
        if (parts.length !== 1) throw new Error("This link doesn't point to a specific xat chat room.");
        try { gn = decodeURIComponent(parts[0]); } catch { throw new Error("This room link isn't valid."); }
        const reserved = ["login","register","store","terms","privacy","buy","support","embed","web_gear","index.php"];
        if (reserved.includes(gn.toLowerCase())) throw new Error("This is a xat website page, not a chat room. Paste a chat room link.");
        const h = new URLSearchParams(u.hash.replace(/^#/,""));
        id = h.get("id") || u.searchParams.get("id") || "";
      }
    }
    gn = gn.trim(); id = id.trim();
    if (!gn && !id) throw new Error("No group name or chat ID was found.");
    if (gn && !validName(gn)) throw new Error("The group name contains unsupported characters.");
    if (id && !validId(id)) throw new Error("Chat ID must contain only numbers.");
    return {gn,id};
  }

return {parseRoom, validName, validId};
})();
