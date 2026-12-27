(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const KEY = "xatpocket.rooms.v1";
  const PREF = "xatpocket.installDismissed.v1";
  const RATES = "xatpocket.rates.v1";
  const CATEGORIES = ["My Room", "Favorite", "Trade", "Community"];
  const defaults = () => [
    {key:"starter-lobby", gn:"Lobby", id:"1", label:"", category:"Community", pinned:true},
    {key:"starter-help", gn:"Help", id:"5", label:"", category:"Community", pinned:true},
    {key:"starter-trade", gn:"Trade", id:"54", label:"", category:"Trade", pinned:true}
  ];
  let rooms = loadRooms();
  let active = null;
  let editing = null;
  let filter = "All";
  let toastTimer;
  let deferredInstall = null;
  let backupMode = "export";
  let confirmCallback = null;
  let lastConversion = "xats";

  function storageGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function storageSet(k,v) {
    try { localStorage.setItem(k,v); return true; }
    catch { toast("Your browser couldn't save changes. Storage may be full or disabled."); return false; }
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,10); }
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
  function fillKnownId(r) {
    if (!r.id || !r.gn) {
      const known = rooms.find(x => sameRoom(x,r)) || defaults().find(x => sameRoom(x,r));
      if (known) return {gn:r.gn || known.gn, id:r.id || known.id};
    }
    return {gn:r.gn,id:r.id};
  }
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function toast(message) {
    const t = $("toast");
    t.textContent = message;
    // A modal dialog sits in the top layer; keep feedback visible inside it.
    const open = [...document.querySelectorAll("dialog[open]")].pop();
    (open || document.body).appendChild(t);
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }
  function sortedRooms() {
    return rooms.map((r,i)=>({r,i})).sort((a,b)=>Number(b.r.pinned)-Number(a.r.pinned) || a.i-b.i).map(x=>x.r);
  }
  function external(a, href) { a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }

  function renderRooms() {
    $("room-count").textContent = String(rooms.length);
    const filters = $("category-filters");
    filters.replaceChildren();
    for (const c of ["All",...CATEGORIES]) {
      const b = el("button","chip",c);
      b.type = "button";
      b.setAttribute("aria-pressed",String(filter === c));
      b.addEventListener("click",()=>{filter=c;renderRooms();});
      filters.append(b);
    }
    const query = $("search").value.trim().toLowerCase();
    const list = sortedRooms().filter(r =>
      (filter === "All" || r.category === filter) &&
      (!query || [r.gn,r.id,r.label,r.category].some(v=>v.toLowerCase().includes(query)))
    );
    const root = $("room-list");
    root.replaceChildren();
    if (!list.length) {
      const empty = el("div","card empty-list");
      empty.append(el("h3",null,rooms.length ? "No matching rooms" : "No saved rooms yet"));
      empty.append(el("p",null,rooms.length ? "Try another search or category." : "Add your first xat chat to get started."));
      const b = el("button","btn primary",rooms.length ? "Clear Filters" : "Add Room");
      b.type="button";
      b.addEventListener("click",()=>{
        if(rooms.length){filter="All";$("search").value="";renderRooms();}
        else openRoomDialog();
      });
      empty.append(b); root.append(empty);
    }
    for (const r of list) {
      const card = el("article","room-card");
      card.dataset.key=r.key;
      const head=el("div","room-head");
      let hash=0;
      for(const ch of (r.gn || r.id).toLowerCase()) hash=(hash+ch.charCodeAt(0))%4;
      const badge=el("div","room-badge c"+hash,Array.from(displayName(r))[0].toUpperCase());
      badge.setAttribute("aria-hidden","true");
      const info=el("div","room-info");
      info.append(el("h3",null,displayName(r)));
      const meta=el("div","room-meta");
      meta.append(el("span","tag",r.category));
      if(r.id) meta.append(el("span",null,"ID "+r.id));
      info.append(meta);
      const pin=el("button","pin-btn",r.pinned ? "Pinned" : "Pin");
      pin.type="button";
      pin.setAttribute("aria-pressed",String(r.pinned));
      pin.setAttribute("aria-label",(r.pinned?"Unpin ":"Pin to top ")+displayName(r));
      pin.addEventListener("click",()=>{
        r.pinned=!r.pinned;
        if(r.pinned){rooms=rooms.filter(x=>x.key!==r.key);rooms.unshift(r);}
        saveRooms();renderAll();
      });
      head.append(badge,info,pin);
      const actions=el("div","room-actions");
      const open=el("button","btn primary","Open in App");
      open.type="button";
      open.addEventListener("click",()=>openChat(r));
      const direct=external(el("a","btn secondary","Open on xat.com ↗"),directURL(r));
      actions.append(open,direct);
      const manage=el("div","room-manage");
      manage.append(el("span","room-url",r.gn ? "xat.com/"+r.gn : "Chat ID "+r.id));
      const buttons=el("div","room-manage-buttons");
      const edit=el("button","minor","Edit");
      edit.type="button";edit.setAttribute("aria-label","Edit "+displayName(r));
      edit.addEventListener("click",()=>openRoomDialog(r));
      const del=el("button","minor delete","Delete");
      del.type="button";del.setAttribute("aria-label","Delete "+displayName(r));
      del.addEventListener("click",()=>confirmAction("Delete room?","Remove "+displayName(r)+" from your saved rooms?","Delete Room",()=>{
        rooms=rooms.filter(x=>x.key!==r.key);
        if(active && active.key===r.key) closeChat();
        saveRooms();renderAll();toast("Room deleted.");
      }));
      buttons.append(edit,del);manage.append(buttons);
      card.append(head,actions,manage);root.append(card);
    }
  }

  function renderSwitcher() {
    const root=$("switcher");root.replaceChildren();
    const pinned=sortedRooms().filter(r=>r.pinned);
    const list=pinned.length?pinned:sortedRooms();
    for(const r of list){
      const b=el("button","chip",displayName(r));
      b.type="button";
      b.setAttribute("aria-pressed",String(Boolean(active && active.key===r.key)));
      b.addEventListener("click",()=>openChat(r));
      root.append(b);
    }
    if(active && !active.saved){
      const b=el("button","chip",displayName(active)+" (unsaved)");
      b.type="button";b.setAttribute("aria-pressed","true");
      b.addEventListener("click",()=>openChat(active));
      root.append(b);
    }
    const quick=el("button","chip","+ Other Room");
    quick.type="button";quick.id="other-room";
    quick.addEventListener("click",showQuick);
    root.append(quick);
  }
  function renderAll(){renderRooms();renderSwitcher();}

  function setTab(tab){
    if(!["rooms","chat","tools","guide"].includes(tab)) tab="rooms";
    for(const name of ["rooms","chat","tools","guide"]) $("view-"+name).hidden=name!==tab;
    document.querySelectorAll("[data-tab]").forEach(b=>{
      if(b.dataset.tab===tab)b.setAttribute("aria-current","page");
      else b.removeAttribute("aria-current");
    });
    // Give the embedded chat as much room as possible on small screens.
    document.querySelector(".app-header").hidden = tab==="chat" && window.matchMedia("(max-width: 699px)").matches;
    if(location.hash!=="#"+tab) history.replaceState(null,"","#"+tab);
  }

  function loadFrame(){
    const stage=$("chat-stage");
    stage.replaceChildren();
    if(!active)return;
    const frame=document.createElement("iframe");
    frame.src=embedURL(active);
    frame.title=displayName(active)+" — official xat chat";
    frame.setAttribute("allow","clipboard-write; storage-access");
    frame.setAttribute("allowfullscreen","");
    frame.setAttribute("referrerpolicy","strict-origin-when-cross-origin");
    stage.append(frame);
  }
  function openChat(r, temporary=false){
    const saved=!temporary && rooms.some(x=>x.key===r.key);
    const next={...r,saved};
    const changed=!active || embedURL(active)!==embedURL(next);
    active=next;
    $("chat-title").textContent=displayName(active);
    $("chat-meta").textContent=(active.id?"ID "+active.id:"Official embed")+(saved?"":" · Unsaved");
    $("chat-direct").href=directURL(active);
    $("chat-empty").hidden=true;
    $("chat-stage").hidden=false;
    if(changed || !$("chat-stage").querySelector("iframe"))loadFrame();
    renderSwitcher();setTab("chat");
  }
  function closeChat(){
    active=null;
    $("chat-stage").replaceChildren();
    $("chat-stage").hidden=true;
    $("chat-title").textContent="Chat";
    $("chat-meta").textContent="Official xat chat";
    $("chat-direct").href="https://xat.com/";
    showQuick();renderSwitcher();
  }
  function showQuick(){
    $("chat-stage").hidden=true;
    $("chat-empty").hidden=false;
    $("quick-cancel").hidden=!active;
    $("quick-error").textContent="";
  }

  function openRoomDialog(room=null, own=false){
    editing=room && room.key ? room.key : null;
    $("room-form").reset();
    $("room-dialog-title").textContent=editing?"Edit Room":"Add Room";
    $("save-room").textContent=editing?"Save Changes":"Save Room";
    $("smart-paste").value="";
    $("room-name").value=room?room.gn:"";
    $("room-id").value=room?room.id:"";
    $("room-label").value=room?room.label:"";
    $("room-category").value=room?room.category:(own?"My Room":"Favorite");
    $("room-pinned").checked=room?room.pinned:true;
    $("room-error").textContent="";
    setSmartStatus("We'll fill in the group name and chat ID automatically.");
    $("room-dialog").showModal();
  }
  function setSmartStatus(message,type=""){
    const n=$("smart-status");n.textContent=message;
    n.className="hint"+(type==="error"?" error":type==="success"?" success":"");
  }
  function applySmart(){
    const value=$("smart-paste").value.trim();
    if(!value){setSmartStatus("We'll fill in the group name and chat ID automatically.");return true;}
    try{
      const parsed=parseRoom(value);
      const filled=fillKnownId(parsed);
      $("room-name").value=filled.gn;
      $("room-id").value=filled.id;
      setSmartStatus("Found "+[filled.gn?"group "+filled.gn:"",filled.id?"chat ID "+filled.id:""].filter(Boolean).join(" and ")+".","success");
      $("room-error").textContent="";
      return true;
    }catch(e){setSmartStatus(e.message,"error");return false;}
  }
  $("smart-paste").addEventListener("input",applySmart);
  $("room-name").addEventListener("input",()=>{
    const v=$("room-name").value.trim();
    if(v && !validName(v)){
      try{
        const p=fillKnownId(parseRoom(v));
        $("room-name").value=p.gn;$("room-id").value=p.id;
        $("room-error").textContent="";
      }catch{}
    }
  });
  $("room-form").addEventListener("submit",e=>{
    e.preventDefault();
    try{
      if($("smart-paste").value.trim() && !applySmart()) throw new Error("Fix or clear the Smart Paste field before saving.");
      let gn=$("room-name").value.trim(), id=$("room-id").value.trim();
      if(gn && !validName(gn)){
        const p=parseRoom(gn);gn=p.gn;if(!id)id=p.id;
      }
      const r=normalizeRoom({key:editing||uid(),gn,id,label:$("room-label").value,category:$("room-category").value,pinned:$("room-pinned").checked});
      const duplicate=rooms.find(x=>x.key!==editing && (sameRoom(x,r) || (r.id && x.id && r.id===x.id)));
      if(duplicate)throw new Error(displayName(duplicate)+" is already saved. Edit that room instead.");
      if(editing){
        const index=rooms.findIndex(x=>x.key===editing);
        rooms[index]=r;
      }else rooms.push(r);
      saveRooms();
      if(active && active.key===r.key)openChat(r);
      $("room-dialog").close();
      renderAll();toast(editing?"Room updated.":"Room saved.");
    }catch(err){$("room-error").textContent=err.message;}
  });
  // Once Smart Paste has filled the fields, allow subsequent manual edits.
  for(const id of ["room-name","room-id"]){
    $(id).addEventListener("input",()=>{
      if($("smart-paste").value){
        $("smart-paste").value="";
        setSmartStatus("Room details filled in. You can edit them below.","success");
      }
    });
  }

  function confirmAction(title,message,label,callback){
    $("confirm-title").textContent=title;
    $("confirm-text").textContent=message;
    $("confirm-ok").textContent=label;
    confirmCallback=callback;
    $("confirm-dialog").showModal();
  }
  $("confirm-cancel").addEventListener("click",()=>{$("confirm-dialog").close();confirmCallback=null;});
  $("confirm-ok").addEventListener("click",()=>{
    const cb=confirmCallback;confirmCallback=null;
    $("confirm-dialog").close();if(cb)cb();
  });

  async function copyText(text,textarea){
    try{
      if(navigator.clipboard && window.isSecureContext)await navigator.clipboard.writeText(text);
      else throw new Error("fallback");
      toast("Copied to clipboard.");
    }catch{
      textarea.focus();textarea.select();textarea.setSelectionRange(0,textarea.value.length);
      let ok=false;
      try{ok=document.execCommand("copy");}catch{}
      toast(ok?"Copied to clipboard.":"Text selected. Copy it using your device's copy menu.");
    }
  }
  function openBackup(mode){
    backupMode=mode;
    const exporting=mode==="export";
    $("backup-title").textContent=exporting?"Export Backup":"Import Backup";
    $("backup-description").textContent=exporting?"Copy this code and keep it somewhere safe, or paste it into XatPocket on another device.":"Paste a backup code exported from XatPocket. Your current rooms won't change unless the entire backup is valid.";
    $("backup-text").readOnly=exporting;
    $("backup-text").value=exporting?JSON.stringify({app:"XatPocket",version:1,rooms:rooms.map(({gn,id,label,category,pinned})=>({gn,id,label,category,pinned}))},null,2):"";
    $("backup-text").placeholder=exporting?"":"Paste your backup code here";
    $("import-options").hidden=exporting;
    $("import-mode").value="merge";
    $("backup-action").textContent=exporting?"Copy Backup":"Import Rooms";
    $("backup-error").textContent="";
    $("backup-dialog").showModal();
  }
  function applyImport(imported,replace){
    if(replace){rooms=imported;closeChat();}
    else{
      for(const r of imported){
        const i=rooms.findIndex(x=>sameRoom(x,r)||(r.id&&x.id&&r.id===x.id));
        if(i>=0){r.key=rooms[i].key;rooms[i]=r;}
        else rooms.push(r);
      }
      if(active && active.saved){
        const updated=rooms.find(r=>r.key===active.key);
        if(updated)openChat(updated);
      }
    }
    saveRooms();renderAll();$("backup-dialog").close();
    toast("Imported "+imported.length+(imported.length===1?" room.":" rooms."));
  }
  $("export-btn").addEventListener("click",()=>openBackup("export"));
  $("import-btn").addEventListener("click",()=>openBackup("import"));
  $("backup-action").addEventListener("click",()=>{
    if(backupMode==="export"){copyText($("backup-text").value,$("backup-text"));return;}
    try{
      const raw=$("backup-text").value.trim();
      if(!raw)throw new Error("Paste a backup code first.");
      if(raw.length>1000000)throw new Error("This backup is too large.");
      let data;
      try{data=JSON.parse(raw);}catch{throw new Error("This isn't valid backup code. Paste the complete JSON export.");}
      const list=Array.isArray(data)?data:(data && data.app==="XatPocket" && data.version===1?data.rooms:null);
      if(!Array.isArray(list))throw new Error("This isn't a supported XatPocket backup.");
      if(list.length>500)throw new Error("A backup can contain up to 500 rooms.");
      const imported=[];
      for(const item of list){
        const r=normalizeRoom({...item,key:uid()});
        if(imported.some(x=>sameRoom(x,r)||(r.id&&x.id&&r.id===x.id)))throw new Error("The backup contains a duplicate room: "+displayName(r)+".");
        imported.push(r);
      }
      if($("import-mode").value==="replace"){
        confirmAction("Replace saved rooms?","Replace your current collection with "+imported.length+" imported rooms?","Replace Rooms",()=>applyImport(imported,true));
      }else applyImport(imported,false);
    }catch(e){$("backup-error").textContent=e.message;}
  });
  $("reset-btn").addEventListener("click",()=>confirmAction("Reset default rooms?","This replaces your saved collection with Lobby, Help, and Trade. Export a backup first if you want to keep your current rooms.","Reset Defaults",()=>{
    rooms=defaults();filter="All";$("search").value="";closeChat();saveRooms();renderAll();toast("Default rooms restored.");
  }));
  $("clear-data").addEventListener("click",()=>confirmAction("Clear local data?","This permanently removes all saved rooms and preferences from this browser.","Clear Data",()=>{
    try{localStorage.removeItem(KEY);localStorage.removeItem(PREF);localStorage.removeItem(RATES);}catch{toast("Your browser couldn't clear local data.");return;}
    rooms=[];saveRooms();closeChat();filter="All";$("search").value="";
    $("day-rate").value="13.5";$("day-slider").value="13.5";$("usd-rate").value="6.25";
    $("conv-xats").value="1350";lastConversion="xats";convert();
    renderAll();updateInstall();toast("Local data cleared.");
  }));

  // Converter
  function fmt(n){return String(Number(n.toFixed(4)));}
  function convert(source=lastConversion){
    lastConversion=source;
    const day=Number($("day-rate").value), usd=Number($("usd-rate").value);
    const input=$("conv-"+source).value;
    const value=Number(input);
    const error=$("conv-error");
    error.textContent="";
    if(!$("day-rate").value || !$("usd-rate").value || !Number.isFinite(day)||!Number.isFinite(usd)||day<=0||usd<=0){
      error.textContent="Conversion rates must be greater than zero.";
      for(const k of ["xats","days","usd"])if(k!==source)$("conv-"+k).value="";
      return;
    }
    if(input.trim()==="" || !Number.isFinite(value)||value<0){
      if(input.trim()!=="")error.textContent="Enter a number that is zero or greater.";
      for(const k of ["xats","days","usd"])if(k!==source)$("conv-"+k).value="";
      return;
    }
    const xats=source==="xats"?value:source==="days"?value*day:value/usd*1000;
    const values={xats,days:xats/day,usd:xats/1000*usd};
    for(const k of Object.keys(values)){
      if(k!==source)$("conv-"+k).value=k==="usd"?values[k].toFixed(2):fmt(values[k]);
    }
  }
  function saveRates(){
    const day=Number($("day-rate").value),usd=Number($("usd-rate").value);
    if(day>0&&usd>0&&Number.isFinite(day)&&Number.isFinite(usd))storageSet(RATES,JSON.stringify({day,usd}));
  }
  for(const k of ["xats","days","usd"])$("conv-"+k).addEventListener("input",()=>convert(k));
  $("day-rate").addEventListener("input",()=>{$("day-slider").value=$("day-rate").value;convert();saveRates();});
  $("day-slider").addEventListener("input",()=>{$("day-rate").value=$("day-slider").value;convert();saveRates();});
  $("usd-rate").addEventListener("input",()=>{convert();saveRates();});
  document.querySelectorAll("[data-rate]").forEach(b=>b.addEventListener("click",()=>{
    $("day-rate").value=b.dataset.rate;$("day-slider").value=b.dataset.rate;convert();saveRates();
  }));
  document.querySelectorAll("[data-pack]").forEach(b=>b.addEventListener("click",()=>{
    $("usd-rate").value=b.dataset.pack;convert();saveRates();
  }));

  function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function generatorRoom(){
    let gn=$("gen-name").value.trim(),id=$("gen-id").value.trim();
    if(gn&&!validName(gn)){const p=parseRoom(gn);gn=p.gn;if(!id)id=p.id;}
    return normalizeRoom({gn,id,category:"Favorite"});
  }
  function generate(){
    try{
      const r=generatorRoom();
      const preset=document.querySelector('input[name="preset"]:checked').value;
      let size;
      if(preset==="mobile")size='width="100%" height="600" style="width:100%;height:80vh;min-height:480px;border:0;"';
      else if(preset==="standard")size='width="728" height="486"';
      else size='width="540" height="405"';
      $("gen-output").value='<iframe src="'+escapeHTML(embedURL(r))+'" '+size+' frameborder="0" allow="clipboard-write; storage-access" title="'+escapeHTML(displayName(r)+' chat on xat.com')+'"></iframe>';
      $("gen-error").textContent="";
      $("copy-embed").disabled=false;$("test-embed").disabled=false;
    }catch(e){
      $("gen-output").value="";$("gen-error").textContent=e.message;
      $("copy-embed").disabled=true;$("test-embed").disabled=true;
    }
  }
  $("gen-name").addEventListener("input",()=>{
    const v=$("gen-name").value.trim();
    if(v&&!validName(v)){
      try{const p=fillKnownId(parseRoom(v));$("gen-name").value=p.gn;$("gen-id").value=p.id;}catch{}
    }
    generate();
  });
  $("gen-id").addEventListener("input",generate);
  document.querySelectorAll('input[name="preset"]').forEach(n=>n.addEventListener("change",generate));
  $("copy-embed").addEventListener("click",()=>copyText($("gen-output").value,$("gen-output")));
  $("test-embed").addEventListener("click",()=>{try{openChat(generatorRoom(),true);}catch(e){$("gen-error").textContent=e.message;}});

  // Installation
  function standalone(){return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone===true;}
  const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  function updateInstall(){
    $("install-banner").hidden=standalone()||storageGet(PREF)==="1";
    const text=$("install-text");text.replaceChildren();
    if(isIOS){
      const ol=el("ol");
      ol.append(el("li",null,"In Safari, tap Share."),el("li",null,"Tap Add to Home Screen."));
      text.append(ol);
    }else{
      text.textContent=deferredInstall?"Add XatPocket to your home screen for quick, full-screen access.":"Open your browser menu and choose Install app or Add to Home Screen.";
    }
    $("install-action").hidden=!deferredInstall||standalone();
    document.querySelectorAll(".guide-install").forEach(b=>b.hidden=!deferredInstall||standalone());
  }
  async function install(){
    if(!deferredInstall)return;
    const prompt=deferredInstall;deferredInstall=null;
    try{await prompt.prompt();await prompt.userChoice;}catch{}
    updateInstall();
  }
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;updateInstall();});
  window.addEventListener("appinstalled",()=>{deferredInstall=null;storageSet(PREF,"1");updateInstall();toast("XatPocket installed.");});
  $("install-action").addEventListener("click",install);
  document.querySelectorAll(".guide-install").forEach(b=>b.addEventListener("click",install));
  $("dismiss-install").addEventListener("click",()=>{storageSet(PREF,"1");$("install-banner").hidden=true;});
  const displayMode=window.matchMedia("(display-mode: standalone)");
  if(displayMode.addEventListener)displayMode.addEventListener("change",updateInstall);

  // Navigation and general events
  document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.tab)));
  document.querySelectorAll("[data-tab-go]").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.tabGo)));
  document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>openRoomDialog(null,b.hasAttribute("data-own"))));
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
  document.querySelectorAll("dialog").forEach(d=>{
    d.addEventListener("click",e=>{
      if(e.target!==d)return;
      const rect=d.getBoundingClientRect();
      if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d.close();
    });
  });
  $("search").addEventListener("input",renderRooms);
  $("login-toggle").addEventListener("click",()=>{
    const show=$("login-helper").hidden;
    $("login-helper").hidden=!show;
    $("login-toggle").setAttribute("aria-expanded",String(show));
  });
  $("reload-chat").addEventListener("click",()=>{
    if(active){openChat(active,!active.saved);loadFrame();}
    else toast("Open a room first.");
  });
  $("quick-form").addEventListener("submit",e=>{
    e.preventDefault();
    try{
      const p=fillKnownId(parseRoom($("quick-input").value));
      const saved=rooms.find(r=>sameRoom(r,p));
      if(saved && (!p.id || p.id===saved.id))openChat(saved);
      else openChat(normalizeRoom({...p,category:"Favorite"}),true);
      $("quick-input").value="";$("quick-error").textContent="";
    }catch(err){$("quick-error").textContent=err.message;}
  });
  $("quick-cancel").addEventListener("click",()=>{if(active)openChat(active,!active.saved);});
  function connection(){$("offline").hidden=navigator.onLine;}
  window.addEventListener("online",connection);
  window.addEventListener("offline",connection);
  window.addEventListener("storage",e=>{
    if(e.key===KEY){rooms=loadRooms();renderAll();}
  });
  window.addEventListener("hashchange",()=>setTab(location.hash.slice(1)));
  window.matchMedia("(max-width: 699px)").addEventListener("change",()=>setTab(location.hash.slice(1)||"rooms"));

  try{
    const rates=JSON.parse(storageGet(RATES)||"null");
    if(rates&&Number(rates.day)>0&&Number(rates.usd)>0){
      $("day-rate").value=String(rates.day);$("day-slider").value=String(rates.day);$("usd-rate").value=String(rates.usd);
    }
  }catch{}
  renderAll();convert();generate();updateInstall();connection();
  setTab(location.hash.slice(1)||"rooms");

  if("serviceWorker" in navigator){
    window.addEventListener("load",()=>{
      navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>toast("Offline access couldn't be enabled in this browser."));
    });
  }
})();