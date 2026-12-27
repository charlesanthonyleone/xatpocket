(() => {
"use strict";
const $ = id => document.getElementById(id);
const {parseRoom, validName, validId} = window.XatParser;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const get = (k, fallback) => { try { const v=localStorage.getItem(k); return v===null?fallback:JSON.parse(v); } catch { return fallback; } };
const put = (k,v) => { try { localStorage.setItem(k,JSON.stringify(v)); } catch { toast("Couldn't save changes on this device."); } };
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const ext = 'target="_blank" rel="noopener noreferrer"';

const icons = {
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 close:'<path d="M18 6 6 18M6 6l12 12"/>',
 external:'<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
 send:'<path d="m12 19 0-14M5 12l7-7 7 7"/>',
 right:'<path d="m9 5 7 7-7 7"/>',
 left:'<path d="m15 5-7 7 7 7"/>',
 chat:'<path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l2-5.5A8.5 8.5 0 1 1 21 11.5z"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
 home:'<path d="m3 11 9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
 radio:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="m7 7 10-5M7 12h.01M11 12h6M7 16h.01M11 16h6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4"/>',
 shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
 play:'<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="3"/>',
 pin:'<path d="m16 3 5 5-3 1-4 4v4l-2 2-4-5-5-4 2-2h4l4-4 1-3zM9 15l-6 6"/>'
};
const ic = n => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||"")+'</svg>';
document.querySelectorAll("[data-icon]").forEach(n=>n.innerHTML=ic(n.dataset.icon));

const ranks = ["Main Owner","Owner","Moderator","Member","Guest"];
const rankPlural = {"Main Owner":"Main Owner","Owner":"Owners","Moderator":"Moderators","Member":"Members","Guest":"Guests"};
const pawnColors = {"Main Owner":["#fff0a0","#f5b82e","#d97706"],"Owner":["#ffe0a3","#fb923c","#c2410c"],"Moderator":["#ffffff","#dbe3ef","#8492aa"],"Member":["#b8ecff","#38bdf8","#2563eb"],"Guest":["#c7f9cc","#4ade80","#15803d"]};
function pawn(rank, cls="") {
 const c=pawnColors[rank]||pawnColors.Member;
 return '<svg class="pawn '+cls+'" viewBox="0 0 24 28" aria-hidden="true"><circle cx="12" cy="6.5" r="4.7" fill="'+c[1]+'" stroke="'+c[0]+'" stroke-width="1"/><path d="M9 12h6l-1 3c.5 3 2 5 3.5 6.5H6.5C8 20 9.5 18 10 15z" fill="'+c[1]+'" stroke="'+c[2]+'" stroke-width=".8"/><rect x="4.5" y="21" width="15" height="4.5" rx="2.2" fill="'+c[1]+'" stroke="'+c[0]+'" stroke-width=".8"/><path d="M10 4.8a2.5 2.5 0 0 1 2.5-1" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/></svg>';
}
const avatarPalettes=[
 ["#fbbf24","#f97316"],["#c084fc","#6366f1"],["#fb7185","#be185d"],["#38bdf8","#2563eb"],
 ["#34d399","#0f766e"],["#f9a8d4","#a855f7"],["#60a5fa","#4338ca"],["#fcd34d","#ec4899"],
 ["#2dd4bf","#0284c7"],["#a3e635","#15803d"],["#818cf8","#7c3aed"],["#fdba74","#e11d48"]
];
function avatar(u,cls="") {
 const i=u.art||0, p=avatarPalettes[i%avatarPalettes.length];
 const skin=["#ffe0bd","#f5c49e","#c98d65","#8e5b43","#ffd6c2"][i%5];
 const hair=["#35213e","#211d35","#75412f","#e9d5ff","#182b45","#f4c76b"][(i+1)%6];
 const hat=u.me?profile.hat:u.hat;
 let hatSvg="";
 if(hat) hatSvg=hatArt(hat);
 return '<span class="avatar '+cls+'" style="--a:'+p[0]+';--b:'+p[1]+'"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 64c1-17 10-22 22-22s22 6 23 22" fill="'+p[1]+'"/><path d="M26 35h12v13c-4 5-8 5-12 0z" fill="'+skin+'"/><ellipse cx="32" cy="29" rx="15" ry="17" fill="'+skin+'"/><path d="'+(i%3===0?'M16 31c-4-20 8-25 17-23 13 0 18 12 15 25l-5-14c-9 1-13-4-15-5-3 7-7 8-9 8z':i%3===1?'M15 43 14 25C15 9 29 7 36 9c13 1 16 12 14 34l-7-3 1-17c-12 4-17-1-20-2l-3 20z':'M17 29c-3-12 5-21 16-20 12 0 17 10 14 21l-4-10-7 3-5-6c-5 6-9 6-11 6z')+'" fill="'+hair+'"/><circle cx="26.5" cy="30" r="1.8" fill="#292033"/><circle cx="37.5" cy="30" r="1.8" fill="#292033"/><path d="M27 36q5 5 10 0" fill="none" stroke="#754333" stroke-width="1.8" stroke-linecap="round"/><circle cx="22" cy="35" r="2.3" fill="#f28b91" opacity=".5"/><circle cx="42" cy="35" r="2.3" fill="#f28b91" opacity=".5"/></svg>'+hatSvg+'</span>';
}
function hatArt(h) {
 const hats={crown:"👑",party:"🥳",halo:"😇",headphones:"🎧",cool:"😎",wizard:"🧙"};
 if(!h)return "";
 const symbols={crown:"👑",party:"🎉",halo:"✨",headphones:"🎧",cool:"🕶️",wizard:"🪄"};
 return '<span class="avatar-hat">'+(symbols[h]||"")+'</span>';
}

const savedProfile=get("xatpocket.profile.v2",{});
const profile={
 name:typeof savedProfile.name==="string"&&savedProfile.name.trim()?savedProfile.name.slice(0,24):"Stardust",
 rank:["Member","Guest","Moderator","Owner"].includes(savedProfile.rank)?savedProfile.rank:"Member",
 hat:["","crown","party","halo","headphones","cool","wizard"].includes(savedProfile.hat)?savedProfile.hat:""
};
const names=["NovaKing","LunaVale","PixelJules","Mika","SunnySide","Cosmo","VelvetSky","Echo","Ari","JellyBean","Kai","Mochi","Orion","Daisy","Rio","Bluebird","Zed","Clover","Atlas","Nori","Maple","Finn","Starling","Leo","Peaches","Indigo","Sol","Wren","Milo","Ruby","Theo","Lark","Ember","Juniper","Skye","Otis","Ivy","Remy","Sage","Quinn","Poppy","You"];
const statuses=["Making this corner of the internet feel like home","Listening to Saturn Nights 🎧","Be kind, have fun, send hugs","Just dropped in to say hello","Collecting smilies since forever","Coffee and good conversations","Trading? Check the Trade room!","Dancing between the stars","New here, say hi!","Always up for a chat"];
const nameColors=["#ffd166","#d8b4fe","#fda4af","#7dd3fc","#86efac","#f0abfc","#a5b4fc","#5eead4","#fdba74","#f9a8d4"];
const users=names.map((name,i)=>({
 id:String(120450+i*137),name,art:i,
 rank:i===0?"Main Owner":i<3?"Owner":i<7?"Moderator":i<27?"Member":"Guest",
 color:nameColors[i%nameColors.length],status:statuses[i%statuses.length],
 friend:[1,3,4,5,7,9,11,13].includes(i),
 hat:i===0?"crown":i===1?"halo":i===5?"headphones":""
}));
const me=users[41];
Object.assign(me,{me:true,id:"900001",art:8,color:"#7dd3fc",status:"Chatting in the XatPocket prototype"});
function syncMe(){me.name=profile.name;me.rank=profile.rank;}
syncMe();
const userById=id=>users.find(u=>u.id===String(id));

const defaults=()=>[
 {key:"starter-lobby",gn:"Lobby",id:"1",label:"",category:"Community",pinned:true},
 {key:"starter-help",gn:"Help",id:"5",label:"",category:"Community",pinned:true},
 {key:"starter-trade",gn:"Trade",id:"54",label:"",category:"Trade",pinned:true}
];
function validRoom(r){
 return r&&typeof r==="object"&&typeof r.gn==="string"&&typeof r.id==="string"&&(r.gn||r.id)&&(!r.gn||validName(r.gn))&&(!r.id||validId(r.id));
}
let stored=get("xatpocket.rooms.v1",null);
let rooms=Array.isArray(stored)?stored.filter(validRoom).map(r=>({...r,key:typeof r.key==="string"?r.key:uid(),label:typeof r.label==="string"?r.label.slice(0,60):""})):defaults();
let active=rooms[0]||defaults()[0];
let mode="prototype", pc=null, pcs=[], userTab="visitors", smileyCat="Classic";
let toastTimer, sentCount=0, deferredInstall=null, lastFocus=null;
let audioCtx=null, radioTimer=null, radioPlaying=false;
const conversations=new Map();
const roomName=r=>r.label||r.gn||("Chat "+r.id);
const sameRoom=(a,b)=>(a.gn&&b.gn)?a.gn.toLowerCase()===b.gn.toLowerCase():Boolean(a.id&&b.id&&a.id===b.id);
const embedURL=r=>"https://xat.com/embed/chat.php#"+[r.id?"id="+encodeURIComponent(r.id):"",r.gn?"gn="+encodeURIComponent(r.gn):""].filter(Boolean).join("&");
const directURL=r=>r.gn?"https://xat.com/"+encodeURIComponent(r.gn):embedURL(r);
const saveRooms=()=>put("xatpocket.rooms.v1",rooms);
const sortedRooms=()=>[...rooms].sort((a,b)=>Number(b.pinned!==false)-Number(a.pinned!==false));
const timeNow=()=>new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});

function smiley(type="smile",extra="") {
 const faces={
 smile:'<circle cx="16" cy="18" r="2.2" fill="#58350d"/><circle cx="28" cy="18" r="2.2" fill="#58350d"/><path d="M13 26q9 12 18 0" fill="none" stroke="#58350d" stroke-width="2.8" stroke-linecap="round"/>',
 wink:'<path d="M12 18q4-4 8 0" fill="none" stroke="#58350d" stroke-width="2.5" stroke-linecap="round"/><circle cx="28" cy="18" r="2.2" fill="#58350d"/><path d="M13 26q9 12 18 0" fill="none" stroke="#58350d" stroke-width="2.8" stroke-linecap="round"/>',
 laugh:'<path d="M12 18q4-5 8 0m5 0q4-5 8 0" fill="none" stroke="#58350d" stroke-width="2.5" stroke-linecap="round"/><path d="M12 24h21c-1 13-19 13-21 0z" fill="#58350d"/><path d="M17 31q6-4 11 0-5 5-11 0" fill="#fb7185"/>',
 love:'<path d="M16 22c-10-7-3-13 0-8 4-5 10 1 0 8zm13 0c-10-7-3-13 0-8 4-5 10 1 0 8z" fill="#e11d48"/><path d="M14 28q8 8 16 0" fill="none" stroke="#58350d" stroke-width="2.6" stroke-linecap="round"/>',
 cool:'<path d="M8 15h28l-3 10h-9l-2-5-3 5h-8z" fill="#25213c"/><path d="M15 30q8 6 15-1" fill="none" stroke="#58350d" stroke-width="2.6" stroke-linecap="round"/>',
 wow:'<circle cx="16" cy="17" r="2.6" fill="#58350d"/><circle cx="28" cy="17" r="2.6" fill="#58350d"/><ellipse cx="22" cy="29" rx="4.5" ry="6" fill="#58350d"/>',
 tongue:'<circle cx="16" cy="17" r="2.2" fill="#58350d"/><path d="M25 17q3-3 6 0" fill="none" stroke="#58350d" stroke-width="2.5"/><path d="M13 25h18c-1 8-5 8-7 8h-4c-5 0-7-3-7-8" fill="#58350d"/><path d="M20 27h8v6q-4 6-8 0z" fill="#f43f5e"/>',
 sleepy:'<path d="M12 19h8m5 0h8" stroke="#58350d" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="23" cy="29" rx="4" ry="3" fill="#58350d"/>'
 };
 const glow=extra.includes("glow");
 return '<svg class="smiley '+extra+'" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="'+(glow?"#fde68a":"#ffcf40")+'" stroke="'+(glow?"#fff7cc":"#f5a623")+'" stroke-width="1.5"/><ellipse cx="16" cy="10" rx="8" ry="3.5" fill="#fff" opacity=".4" transform="rotate(-20 16 10)"/>'+(faces[type]||faces.smile)+'</svg>';
}
const classic=[["smile","smile"],["wink","wink"],["laugh","laugh"],["love","love"],["cool","cool"],["wow","wow"],["tongue","tongue"],["sleepy","sleepy"]];
const animated=[["glow","love"],["dance","laugh"],["sparkle","wink"],["bounce","smile"],["coolglow","cool"],["party","wow"]];
const stickers=[
 {code:"hug",emoji:"🤗",label:"Big hug"},
 {code:"saturn",emoji:"🪐",label:"Out of this world"},
 {code:"partytime",emoji:"🎉",label:"Let's celebrate"},
 {code:"heart",emoji:"💖",label:"Sending love"},
 {code:"rocket",emoji:"🚀",label:"To the moon"},
 {code:"wave",emoji:"👋",label:"Hello there!"}
];
const hats=[["","No hat","—"],["crown","Crown","👑"],["party","Party","🎉"],["halo","Sparkle","✨"],["headphones","Headphones","🎧"],["cool","Shades","🕶️"],["wizard","Magic","🪄"]];
function rich(text) {
 return esc(text).replace(/\(([a-z]+)\)/g,(all,code)=>{
   const c=classic.find(x=>x[0]===code);
   if(c)return '<span class="inline-smiley" role="img" aria-label="'+code+'">'+smiley(c[1])+'</span>';
   const a=animated.find(x=>x[0]===code);
   if(a)return '<span class="inline-smiley" role="img" aria-label="'+code+'">'+smiley(a[1],"glow anim-"+code)+'</span>';
   return all;
 });
}

function initialMessages(r) {
 const n=roomName(r).toLowerCase();
 let list;
 if(n==="help")list=[
 [3,"Welcome to Help! Ask anything about xat, your chat, or your powers. (smile)"],
 [8,"How do I change my chat background?"],
 [4,"Open the group settings in your chat. Happy to walk you through it!"],
 [8,"Found it, thank you! (love)",null,"❤️"],
 [1,"Remember, never share your password. Sign in only on xat.com."]
 ];
 else if(n==="trade")list=[
 [0,"Welcome to Trade! Always use Safe Trade and keep it friendly. (cool)"],
 [5,"Anyone trading extra powers today?"],
 [7,"I have a few duplicates. Sending you a message!"],
 [2,"Just completed a trade. Smooth as always (smile)",null,"🔥"],
 [4,"Good luck everyone, and happy trading!"]
 ];
 else list=[
 [0,"Welcome in, everyone! Grab a seat and make yourself at home. (smile)"],
 [1,"This new mobile chat looks amazing. I could stay here all night (love)",null,"😍"],
 
 [1,"","saturn"],
 [3,"Who's listening to the radio with me? This song is so good (cool)"],
 [7,"Me! Sending everyone a big hug 🤗"],
 
 [4,"Hey Cosmo! Welcome to the crew 💜"]
 ];
 if(!["lobby","help","trade"].includes(n))list=[
 [0,"Welcome to "+roomName(r)+"! Make yourself at home. (smile)"],
 [1,"Love having our own little corner of xat. (love)"],
 [4,"Switch to Live Embed anytime to join the real conversation!"]
 ];
 const base=Date.now()-list.length*60000;
 return list.map((m,i)=>({
 id:uid(),user:users[m[0]].id,text:m[1],sticker:m[2]&&stickers.some(s=>s.code===m[2])?m[2]:"",
 time:new Date(base+i*60000).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}),
 reactions:m[3]?[m[3]]:[]
 }));
}
function convKey(r=active,p=pc){return r.key+(p?"::pc::"+p:"");}
function conversation(key=convKey()){
 if(!conversations.has(key)){
   const saved=get("xatpocket.chat.v2."+key,null);
   if(Array.isArray(saved))conversations.set(key,saved.filter(m=>m&&userById(m.user)&&typeof m.text==="string"));
   else conversations.set(key,key.includes("::pc::")?[]:initialMessages(rooms.find(r=>r.key===key)||active));
 }
 return conversations.get(key);
}
function persist(key){put("xatpocket.chat.v2."+key,conversation(key).slice(-100));}

function roomBadge(r,cls="") {
 const n=(r.gn||r.id||"?").toLowerCase();
 if(n==="lobby")return '<span class="rbadge lobby '+cls+'"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="10" fill="#b8efff"/><path d="M12 16q8-7 15 0" fill="none" stroke="#fff" opacity=".7" stroke-width="2"/><ellipse cx="20" cy="21" rx="17" ry="5.5" transform="rotate(-25 20 21)" fill="none" stroke="#ffd978" stroke-width="3"/></svg></span>';
 const symbol=n==="help"?"?":n==="trade"?"⇄":Array.from(roomName(r))[0].toUpperCase();
 return '<span class="rbadge '+(n==="help"?"help":n==="trade"?"trade":"custom")+' '+cls+'">'+esc(symbol)+'</span>';
}

function renderHeader(){
 $("room-avatar").innerHTML=roomBadge(active);
 $("room-name").textContent=roomName(active);
 const count=users.filter(u=>!u.removed).length;
 $("online-count").textContent=mode==="live"?"Live on xat.com":count+" online";
 $("users-count").textContent=String(count);
 $("direct-link").href=directURL(active);
 $("direct-link").hidden=mode!=="live";
 document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
 document.body.classList.toggle("is-live",mode==="live");
 $("users-room").textContent=roomName(active)+" · Prototype community";
}
function renderPC(){
 const root=$("pc-tabs");
 root.hidden=!pcs.length||mode==="live";
 root.innerHTML='<button type="button" class="pc-tab '+(pc===null?"active":"")+'" data-pc="">'+esc(roomName(active))+'</button>'+
 pcs.map(id=>{const u=userById(id);return '<span class="pc-tab '+(pc===id?"active":"")+'"><button type="button" data-pc="'+id+'">PC · '+esc(u.name)+'</button><button type="button" class="pc-close" data-close-pc="'+id+'" aria-label="Close private chat with '+esc(u.name)+'">×</button></span>';}).join("");
}
function renderMessages(scroll=true){
 const root=$("messages");
 const list=conversation();
 const target=pc?userById(pc):null;
 let html;
 if(target){
 html='<div class="welcome private-welcome"><div class="welcome-copy"><span class="welcome-kicker">PRIVATE CHAT</span><h1>'+esc(target.name)+'</h1><p>A private conversation in this prototype.</p></div>'+avatar(target,"welcome-avatar")+'</div>';
 }else{
 html='<div class="welcome"><div class="welcome-copy"><span class="welcome-kicker"><i></i> YOUR PLACE TO HANG OUT</span><h1>Welcome to '+esc(roomName(active))+'</h1><p>Good people. Great conversations.<br>Make yourself at home.</p></div><div class="welcome-bottom"><div class="avatar-stack">'+users.slice(0,4).map(u=>avatar(u)).join("")+'</div><span>'+users.filter(u=>!u.removed).length+' people hanging out</span><span class="demo-label">Demo chat</span></div></div>';
 }
 html+='<div class="day-divider"><span>Today</span></div>';
 if(!list.length)html='<p class="empty-chat">Say hello to '+esc(target?target.name:roomName(active))+' 👋</p>';
 let prev=null;
 for(const m of list){
   const u=userById(m.user);
   const own=u.me;
   const grouped=prev&&prev.user===m.user&&!prev.sticker&&!m.sticker&&prev.time===m.time;
   const st=m.sticker?stickers.find(s=>s.code===m.sticker):null;
   const content=st?'<div class="sticker sticker-'+st.code+'"><span>'+st.emoji+'</span><strong>'+st.label+'</strong></div>':'<div class="bubble">'+rich(m.text)+'</div>';
   html+='<article class="message '+(own?"own ":"")+(grouped?"grouped":"")+'" data-message="'+esc(m.id)+'">'+
   (own?"":'<button type="button" class="message-avatar" data-user="'+u.id+'" aria-label="View '+esc(u.name)+'">'+(grouped?"":avatar(u))+'</button>')+
   '<div class="message-body">'+(grouped?"":'<div class="message-meta">'+(own?'<span class="username">You</span>':'<button type="button" class="username" data-user="'+u.id+'" style="--name:'+u.color+'">'+esc(u.name)+'</button>')+pawn(u.rank)+'<time>'+esc(m.time)+'</time></div>')+
   content+(m.reactions&&m.reactions.length?'<button type="button" class="reactions" data-react="'+esc(m.id)+'" aria-label="Toggle reaction">'+m.reactions.map(esc).join(" ")+'</button>':"")+'</div></article>';
   prev=m;
 }
 root.innerHTML=html;
 $("message-input").placeholder="Message "+(target?target.name:roomName(active))+"...";
 if(scroll)root.scrollTop=root.scrollHeight;
}
function renderAll(){renderHeader();renderPC();renderMessages();renderSide();renderProfile();}

function toast(message){
 const t=$("toast");t.textContent=message;
 const parent=$("sheet").open?$("sheet"):document.body;
 parent.appendChild(t);t.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3000);
}
function closeSheet(){if($("sheet").open)$("sheet").close();}
function showSheet(content,cls=""){
 closeDrawers(false);
 $("sheet").className="sheet "+cls;
 $("sheet-content").innerHTML=content;
 if(!$("sheet").open)$("sheet").showModal();
 $("sheet").scrollTop=0;
}
function openDrawer(which){
 closeSheet();setTray(false);
 lastFocus=document.activeElement;
 const d=$(which);
 closeDrawers(false);
 d.classList.add("open");d.removeAttribute("inert");d.setAttribute("aria-hidden","false");
 d.style.transform="";
 $("backdrop").hidden=false;
 requestAnimationFrame(()=>$("backdrop").classList.add("show"));
 $("app").inert=true;
 if(which==="users-drawer")renderUsers();
 if(which==="side-panel"){renderSide();$("edge-tab").setAttribute("aria-expanded","true");}
 d.querySelector("button")?.focus({preventScroll:true});
}
function closeDrawers(restore=true){
 document.querySelectorAll(".drawer").forEach(d=>{
 d.classList.remove("open");d.setAttribute("inert","");d.setAttribute("aria-hidden","true");d.style.transform="";
 });
 $("backdrop").classList.remove("show");$("backdrop").hidden=true;
 $("app").inert=false;
 $("edge-tab").setAttribute("aria-expanded","false");
 if(restore&&lastFocus&&document.contains(lastFocus))lastFocus.focus({preventScroll:true});
}

function renderUsers(){
 const q=$("user-search").value.trim().toLowerCase();
 const visible=users.filter(u=>!u.removed);
 const friends=visible.filter(u=>u.friend);
 $("visitors-tab").textContent="Visitors ("+visible.length+")";
 $("friends-tab").textContent="Friends ("+friends.length+")";
 document.querySelectorAll("[data-user-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.userTab===userTab)));
 const list=(userTab==="friends"?friends:visible).filter(u=>!q||(u.name+" "+u.id+" "+u.status).toLowerCase().includes(q));
 let html="";
 for(const rank of ranks){
 const group=list.filter(u=>u.rank===rank);
 if(!group.length)continue;
 html+='<section class="user-group"><h3>'+pawn(rank)+esc(rankPlural[rank])+'<span>'+group.length+'</span></h3>';
 for(const u of group)html+='<button type="button" class="user-row" data-user="'+u.id+'"><span class="avatar-wrap">'+avatar(u)+'<i class="presence"></i></span><span class="user-info"><span class="user-name"><strong style="--name:'+u.color+'">'+esc(u.name)+(u.me?" (You)":"")+'</strong>'+pawn(u.rank)+'</span><span class="user-status">'+esc(u.status)+'</span></span><span class="row-chevron">'+ic("right")+'</span></button>';
 html+='</section>';
 }
 $("user-list").innerHTML=html||'<p class="empty-chat">No people found.</p>';
}
function openUser(id){
 const u=userById(id);if(!u)return;
 if(u.me){openProfile();return;}
 const live=mode==="live";
 showSheet('<div class="user-sheet-head">'+avatar(u,"large")+'<div><h2 id="sheet-title" style="--name:'+u.color+'" class="glow-name">'+esc(u.name)+'</h2><div class="profile-meta"><span class="rank-pill">'+pawn(u.rank)+esc(u.rank)+'</span><span>xat ID '+u.id+'</span></div></div></div>'+
 '<p class="profile-status">'+esc(u.status)+'</p>'+
 (live?'<p class="sheet-note">This is a sample profile. Use the live xat chat to interact with its real visitors.</p>':'')+
 '<div class="user-actions">'+
 '<button type="button" data-user-action="pc" data-id="'+u.id+'"><span>'+ic("chat")+'</span>Private Chat (PC)</button>'+
 '<button type="button" data-user-action="pm" data-id="'+u.id+'"><span>'+ic("mail")+'</span>Private Message (PM)</button>'+
 '<button type="button" data-user-action="space" data-id="'+u.id+'"><span>'+ic("home")+'</span>View xatspace</button>'+
 '<button type="button" data-user-action="powers" data-id="'+u.id+'"><span>'+ic("bolt")+'</span>Powers</button></div>'+
 '<div class="mod-section"><h3>Owner &amp; Moderator Actions <span>Prototype only</span></h3><div>'+
 '<button type="button" data-mod="Kick" data-id="'+u.id+'">Kick</button>'+
 '<button type="button" data-mod="Ban" data-id="'+u.id+'">Ban</button>'+
 '<button type="button" data-mod="Make Member" data-id="'+u.id+'">Make Member</button>'+
 '</div></div>',"user-sheet");
}
function openPC(id){
 if(mode==="live")setMode("prototype");
 if(!pcs.includes(id))pcs.push(id);
 pc=id;closeSheet();closeDrawers();renderPC();renderMessages();
 $("message-input").focus({preventScroll:true});
}
function openPM(id){
 const u=userById(id);
 showSheet('<h2 id="sheet-title">Private Message</h2><p class="sheet-note">Send a private prototype message to '+esc(u.name)+'.</p><form id="pm-form" data-id="'+u.id+'" class="stack"><label>Message<textarea id="pm-text" rows="4" maxlength="500" required placeholder="Write a private message..."></textarea></label><button class="primary-btn" type="submit">Send Private Message</button></form>');
}
function openSpace(id){
 const u=userById(id);
 showSheet('<div class="space-cover">'+avatar(u,"large")+'</div><h2 id="sheet-title">'+esc(u.name)+"'s xatspace</h2><p class='sheet-note'>Sample xatspace · "+esc(u.rank)+'</p><div class="space-content"><p>'+esc(u.status)+'</p><div class="space-stickers">🪐 ✨ 💜</div></div><p class="sheet-note">This profile is fictional. On live xat, open a visitor’s profile to visit their real xatspace.</p><a class="primary-btn block-link" href="'+esc(directURL(active))+'" '+ext+'>Open Direct on xat.com '+ic("external")+'</a>');
}
function openPowers(id){
 const u=userById(id);
 const powers=[["💜","Nameglow","A custom glow around your name"],["👑","Hats","Wear a fun accessory"],["✨","Glow","Animated glowing smilies"],["🤗","Hug","Send a friendly hug"],["🪐","Space","A cosmic chat style"]];
 showSheet('<h2 id="sheet-title">'+esc(u.name)+'</h2><p class="sheet-note">Sample powers for this prototype profile.</p><div class="power-list">'+powers.slice(0,u.rank==="Guest"?2:5).map(p=>'<div><span>'+p[0]+'</span><p><strong>'+p[1]+'</strong><small>'+p[2]+'</small></p></div>').join("")+'</div><a class="secondary-btn block-link" href="https://xat.wiki/Powers" '+ext+'>Explore official xat Powers '+ic("external")+'</a>');
}

function switchRoom(key,nextMode=mode){
 const r=rooms.find(x=>x.key===key);if(!r)return;
 active=r;pc=null;pcs=[];
 closeSheet();closeDrawers();setTray(false);
 $("typing").hidden=true;
 mode=nextMode;
 renderAll();renderMode(true);
}
function setMode(next){
 mode=next;setTray(false);renderHeader();renderPC();renderMode(false);
}
function renderMode(force){
 const live=mode==="live";
 $("prototype").hidden=live;$("live").hidden=!live;
 if(live){
 const url=embedURL(active);
 const existing=$("live").querySelector("iframe");
 if(force||!existing||existing.getAttribute("src")!==url){
 $("live").replaceChildren();
 const f=document.createElement("iframe");
 f.src=url;f.title=roomName(active)+" — official xat chat";
 f.setAttribute("allow","clipboard-write; storage-access");
 f.setAttribute("allowfullscreen","");
 $("live").appendChild(f);
 }
 }else{
 $("live").replaceChildren();
 $("messages").scrollTop=$("messages").scrollHeight;
 }
}
function roomListHTML(){
 return sortedRooms().map(r=>'<div class="side-room '+(r.key===active.key?"active":"")+'"><button type="button" class="side-room-main" data-room="'+esc(r.key)+'">'+roomBadge(r)+'<span><strong>'+esc(roomName(r))+'</strong><small>'+esc(r.id?"xat.com/"+(r.gn||"")+(r.gn?" · ":"")+"#"+r.id:"xat.com/"+r.gn)+'</small></span></button><button type="button" class="room-pin '+(r.pinned!==false?"pinned":"")+'" data-pin="'+esc(r.key)+'" aria-label="'+(r.pinned!==false?"Unpin ":"Pin ")+esc(roomName(r))+'" aria-pressed="'+(r.pinned!==false)+'">'+ic("pin")+'</button></div>').join("");
}
const themes=[["cosmic","Cosmic Saturn"],["aurora","Midnight Aurora"],["classic","Classic xat Blue"],["dark","Clean Dark"]];
function renderSide(){
 $("side-rooms").innerHTML=roomListHTML()||'<p class="sheet-note">No saved rooms. Add a room to get started.</p>';
 const current=document.documentElement.dataset.theme;
 $("themes").innerHTML=themes.map(([key,label])=>'<button type="button" data-theme-choice="'+key+'" class="theme-choice '+(current===key?"selected":"")+'" aria-pressed="'+(current===key)+'"><span class="theme-preview preview-'+key+'">'+(current===key?'<i>✓</i>':"")+'</span><span>'+label+'</span></button>').join("");
}
function openSwitcher(){
 showSheet('<h2 id="sheet-title">Switch Room</h2><p class="sheet-note">Choose where the conversation takes you.</p><div class="side-rooms switch-list">'+roomListHTML()+'</div><button type="button" class="primary-btn full" data-action="add-room">+ Add Any xat Room</button><button type="button" class="secondary-btn full" data-action="manage-rooms">Manage Saved Rooms</button>');
}
function openAdd(){
 showSheet('<h2 id="sheet-title">Add Any xat Room</h2><p class="sheet-note">Paste a room name, numeric chat ID, xat.com link, or official embed code.</p><form id="add-form" class="stack"><label>Smart Paste<textarea id="add-smart" rows="3" placeholder="https://xat.com/MyRoom" autocomplete="off" autocapitalize="none" spellcheck="false"></textarea></label><p id="add-status" class="parse-status" aria-live="polite"></p><div class="form-grid"><label>Group Name<input id="add-name" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="MyRoom"></label><label>Chat ID <span>(optional)</span><input id="add-id" inputmode="numeric" autocomplete="off" placeholder="12345"></label></div><p id="add-error" class="form-error" role="alert"></p><button type="submit" class="primary-btn" value="live">Add &amp; Open Live Embed</button><button type="button" class="secondary-btn" id="add-prototype">Add &amp; Open Prototype</button></form>');
 $("add-smart").addEventListener("input",()=>{
 const v=$("add-smart").value.trim();$("add-error").textContent="";
 if(!v){$("add-status").textContent="";return;}
 try{
 const p=known(parseRoom(v));$("add-name").value=p.gn;$("add-id").value=p.id;
 $("add-status").textContent="Found "+[p.gn,p.id?"ID "+p.id:""].filter(Boolean).join(" · ");
 }catch(e){$("add-status").textContent=e.message;}
 });
 for(const id of ["add-name","add-id"])$(id).addEventListener("input",()=>{$("add-smart").value="";$("add-status").textContent="";});
 $("add-form").addEventListener("submit",e=>{e.preventDefault();submitAdd("live");});
 $("add-prototype").addEventListener("click",()=>submitAdd("prototype"));
}
function known(p){
 const k=rooms.find(r=>sameRoom(r,p))||defaults().find(r=>sameRoom(r,p));
 return {gn:p.gn||k?.gn||"",id:p.id||k?.id||""};
}
function submitAdd(next){
 try{
 let gn=$("add-name").value.trim(),id=$("add-id").value.trim();
 const smart=$("add-smart").value.trim();
 if(smart){const p=known(parseRoom(smart));gn=p.gn;id=p.id;}
 if(gn&&!validName(gn)){const p=parseRoom(gn);gn=p.gn;id=id||p.id;}
 if(!gn&&!id)throw new Error("Enter a group name or chat ID.");
 if(gn&&!validName(gn))throw new Error("Use letters, numbers, underscores, or hyphens for the group name.");
 if(id&&!validId(id))throw new Error("Chat ID must contain only numbers.");
 let r=rooms.find(x=>sameRoom(x,{gn,id}));
 if(r){if(id)r.id=id;}
 else{r={key:uid(),gn,id,label:"",category:"My Room",pinned:true};rooms.push(r);}
 saveRooms();switchRoom(r.key,next);toast(roomName(r)+" added to your rooms.");
 }catch(e){$("add-error").textContent=e.message;}
}
function manageRooms(){
 showSheet('<h2 id="sheet-title">Manage Saved Rooms</h2><p class="sheet-note">Remove rooms from this device or restore the starter collection.</p><div class="manage-list">'+rooms.map(r=>'<div>'+roomBadge(r)+'<strong>'+esc(roomName(r))+'</strong><button type="button" data-remove-room="'+esc(r.key)+'">Remove</button></div>').join("")+'</div><div class="stack"><button type="button" class="secondary-btn" data-action="export">Export Backup</button><button type="button" class="secondary-btn" data-action="import">Import Backup</button><button type="button" class="secondary-btn" data-action="reset-rooms">Reset Defaults</button></div>');
}
function backup(exporting){
 showSheet('<h2 id="sheet-title">'+(exporting?"Export Backup":"Import Backup")+'</h2><p class="sheet-note">'+(exporting?"Copy this code to move your rooms to another device.":"Paste a XatPocket backup to merge its rooms with your collection.")+'</p><div class="stack"><textarea id="backup-code" rows="9" aria-label="Backup code" '+(exporting?"readonly":"")+'>'+(exporting?esc(JSON.stringify({app:"XatPocket",version:1,rooms},null,2)):"")+'</textarea><p id="backup-error" class="form-error" role="alert"></p><button type="button" class="primary-btn" id="backup-submit">'+(exporting?"Copy Backup":"Import Rooms")+'</button></div>');
 $("backup-submit").onclick=()=>{
 if(exporting){copy($("backup-code").value,$("backup-code"));return;}
 try{
 const data=JSON.parse($("backup-code").value);
 const list=Array.isArray(data)?data:data&&data.app==="XatPocket"?data.rooms:null;
 if(!Array.isArray(list)||list.length>500||!list.every(validRoom))throw new Error();
 const next=[...rooms];
 for(const r of list){
 const clean={key:uid(),gn:r.gn,id:r.id,label:typeof r.label==="string"?r.label.slice(0,60):"",category:["My Room","Favorite","Trade","Community"].includes(r.category)?r.category:"Favorite",pinned:r.pinned!==false};
 const i=next.findIndex(x=>sameRoom(x,clean));
 if(i>=0){clean.key=next[i].key;next[i]=clean;}else next.push(clean);
 }
 rooms=next;active=rooms.find(r=>r.key===active.key)||rooms[0]||defaults()[0];
 saveRooms();closeSheet();renderAll();renderMode(true);toast("Rooms imported.");
 }catch{$("backup-error").textContent="That backup isn't valid. Paste a complete XatPocket backup.";}
 };
}

function renderProfile(){
 $("profile-button").innerHTML=avatar(me);
}
function openProfile(){
 showSheet('<h2 id="sheet-title">Your Chat Profile</h2><p class="sheet-note">Customize how you appear in the prototype. This doesn\'t change your xat account.</p><form id="profile-form" class="stack"><label>Nickname<input id="profile-name" maxlength="24" required value="'+esc(profile.name)+'" autocomplete="off"></label><label>Pawn<select id="profile-rank">'+["Member","Guest","Moderator","Owner"].map(r=>'<option '+(r===profile.rank?"selected":"")+'>'+r+'</option>').join("")+'</select></label><button class="primary-btn" type="submit">Save Profile</button></form>');
 $("profile-form").onsubmit=e=>{
 e.preventDefault();const name=$("profile-name").value.trim();if(!name)return;
 profile.name=name;profile.rank=$("profile-rank").value;syncMe();put("xatpocket.profile.v2",profile);
 closeSheet();renderAll();toast("Profile updated.");
 };
}
function setTray(open){
 $("smiley-tray").hidden=!open;
 $("smiley-button").setAttribute("aria-expanded",String(open));
 $("smiley-button").classList.toggle("active",open);
 if(open){renderTray();requestAnimationFrame(()=>{$("messages").scrollTop=$("messages").scrollHeight;});}
}
function renderTray(){
 const cats=["Classic","Animated/Glow","Stickers","Hats"];
 $("smiley-categories").innerHTML=cats.map(c=>'<button type="button" role="tab" data-smiley-cat="'+c+'" aria-selected="'+(c===smileyCat)+'">'+c+'</button>').join("");
 let html="";
 if(smileyCat==="Classic"||smileyCat==="Animated/Glow"){
 const arr=smileyCat==="Classic"?classic:animated;
 html='<div class="smiley-grid">'+arr.map(([code,type])=>'<button type="button" data-insert="'+code+'" aria-label="Insert '+code+' smiley">'+smiley(type,smileyCat==="Classic"?"":"glow anim-"+code)+'<span>'+code+'</span></button>').join("")+'</div>';
 }else if(smileyCat==="Stickers"){
 html='<div class="sticker-grid">'+stickers.map(s=>'<button type="button" class="sticker-option sticker-'+s.code+'" data-sticker="'+s.code+'" aria-label="Send '+s.label+' sticker"><span>'+s.emoji+'</span><small>'+s.label+'</small></button>').join("")+'</div>';
 }else{
 html='<div class="smiley-grid hats-grid">'+hats.map(([key,label,emoji])=>'<button type="button" data-hat="'+key+'" aria-pressed="'+(profile.hat===key)+'"><b>'+emoji+'</b><span>'+label+'</span></button>').join("")+'</div>';
 }
 $("smiley-content").innerHTML=html;
}
function insertSmiley(code){
 const input=$("message-input");
 const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
 const token="("+code+")";
 if(input.value.length+token.length>500)return;
 input.value=input.value.slice(0,start)+token+input.value.slice(end);
 input.setSelectionRange(start+token.length,start+token.length);
 updateSend();
}
function updateSend(){$("send-button").classList.toggle("ready",Boolean($("message-input").value.trim()));}
function appendMessage(key,user,text,sticker=""){
 const m={id:uid(),user:user.id,text,sticker,time:timeNow(),reactions:[]};
 conversation(key).push(m);persist(key);
 if(key===convKey())renderMessages();
 return m;
}
function replyFor(text,sticker){
 const t=text.toLowerCase();
 if(sticker)return "That sticker made my day! (love)";
 if(/\b(hi|hello|hey|yo|sup|morning|evening)\b/.test(t))return "Hey "+profile.name+"! So glad you're here (smile)";
 if(t.includes("?")){
 if(/radio|music|song/.test(t))return "The radio is playing Saturn Nights. Open the side panel to listen! (cool)";
 if(/help|how|where/.test(t))return "Happy to help! You can switch rooms and change backgrounds from the little arrow on the left.";
 return "Good question! I'd love to hear what everyone thinks. (wink)";
 }
 if(/trade|xats|days|power/.test(t))return "Trade is the place for that! Just remember to use Safe Trade. (wink)";
 if(/love|awesome|amazing|great|cool|beautiful/.test(t))return "Aww, that's lovely to hear! (love)";
 if(/bye|night|later/.test(t))return "See you soon! Come back and chat anytime (smile)";
 if(/hug/.test(t))return "Sending a huge hug right back! 🤗";
 if(/music|radio|song/.test(t))return "Same here, great music makes a great chat (cool)";
 const replies=["Haha, I'm with you on that! (laugh)","Love the energy in here today (smile)","You always make this chat more fun ✨","Couldn't agree more! (cool)"];
 return replies[(sentCount-1)%replies.length];
}
function send(sticker=""){
 const input=$("message-input");
 const text=sticker?"":input.value.trim();
 if(!text&&!sticker)return;
 const key=convKey(),privateId=pc;
 const m=appendMessage(key,me,text,sticker);
 if(!sticker)input.value="";
 updateSend();sentCount++;
 const responder=privateId?userById(privateId):[users[1],users[3],users[4],users[5]].find(u=>!u.removed)||users.find(u=>!u.me&&!u.removed);
 if(!responder)return;
 if(sentCount%3===2&&!privateId){
 setTimeout(()=>{m.reactions.push("💜");persist(key);if(key===convKey())renderMessages();},650);
 return;
 }
 setTimeout(()=>{
 if(key===convKey()){$("typing-name").textContent=responder.name+" is typing";$("typing").hidden=false;}
 setTimeout(()=>{
 $("typing").hidden=true;
 appendMessage(key,responder,replyFor(text,sticker));
 },900);
 },350);
}

async function copy(text,area){
 try{await navigator.clipboard.writeText(text);toast("Copied to clipboard.");}
 catch{area.focus();area.select();let ok=false;try{ok=document.execCommand("copy");}catch{}toast(ok?"Copied to clipboard.":"Select the text and copy it manually.");}
}
function converter(){
 showSheet('<h2 id="sheet-title">xats / Days Converter</h2><p class="sheet-note">Enter any value to convert instantly. USD values are estimates.</p><div class="stack"><div class="form-grid three"><label>xats<input id="cv-xats" type="number" min="0" step="any" inputmode="decimal" value="1350"></label><label>Days<input id="cv-days" type="number" min="0" step="any" inputmode="decimal" value="100"></label><label>USD<input id="cv-usd" type="number" min="0" step="any" inputmode="decimal"></label></div><div class="form-grid"><label>xats per day<input id="cv-rate" type="number" min=".01" step="any" value="13.5"></label><label>USD per 1,000 xats<input id="cv-price" type="number" min=".01" step="any" value="6.25"></label></div><p id="cv-error" class="form-error" role="alert"></p><p class="sheet-note">xat converts at 13.5 xats per day. Check current purchase prices in the <a href="https://xat.com/store" '+ext+'>official xat store</a>.</p></div>');
 let source="xats";
 const calc=()=>{
 const rate=Number($("cv-rate").value),price=Number($("cv-price").value),raw=$("cv-"+source).value,v=Number(raw);
 const valid=rate>0&&price>0&&Number.isFinite(rate)&&Number.isFinite(price)&&raw!==""&&v>=0&&Number.isFinite(v);
 $("cv-error").textContent=valid?"":"Enter non-negative values and conversion rates greater than zero.";
 const x=source==="xats"?v:source==="days"?v*rate:v/price*1000;
 const vals={xats:x,days:x/rate,usd:x/1000*price};
 for(const k of Object.keys(vals))if(k!==source)$("cv-"+k).value=valid?(k==="usd"?vals[k].toFixed(2):String(Number(vals[k].toFixed(4)))):"";
 };
 for(const k of ["xats","days","usd"])$("cv-"+k).oninput=()=>{source=k;calc();};
 $("cv-rate").oninput=calc;$("cv-price").oninput=calc;calc();
}
function embedGenerator(){
 showSheet('<h2 id="sheet-title">Embed Code Generator</h2><p class="sheet-note">Create an official xat embed for your website.</p><div class="stack"><div class="form-grid"><label>Group Name<input id="eg-name" value="'+esc(active.gn)+'" autocapitalize="none"></label><label>Chat ID<input id="eg-id" value="'+esc(active.id)+'" inputmode="numeric"></label></div><label>Size<select id="eg-size"><option value="mobile">Mobile Full — 100%</option><option value="standard">Standard — 728 × 486</option><option value="compact">Compact — 540 × 405</option></select></label><label>Official embed code<textarea id="eg-output" rows="5" readonly></textarea></label><p id="eg-error" class="form-error" role="alert"></p><button type="button" class="primary-btn" id="eg-copy">Copy Embed Code</button><button type="button" class="secondary-btn" id="eg-test">Test in Live Embed</button></div>');
 const read=()=>{
 let gn=$("eg-name").value.trim(),id=$("eg-id").value.trim();
 if(gn&&!validName(gn)){const p=parseRoom(gn);gn=p.gn;id=id||p.id;}
 if(!gn&&!id)throw new Error("Enter a group name or chat ID.");
 if(id&&!validId(id))throw new Error("Chat ID must contain only numbers.");
 return {gn,id};
 };
 const update=()=>{
 try{
 const r=read(),s=$("eg-size").value;
 const size=s==="mobile"?'width="100%" height="600" style="width:100%;height:80vh;border:0;"':s==="standard"?'width="728" height="486"':'width="540" height="405"';
 $("eg-output").value='<iframe src="'+esc(embedURL(r))+'" '+size+' frameborder="0" allow="clipboard-write; storage-access"></iframe>';
 $("eg-error").textContent="";
 }catch(e){$("eg-output").value="";$("eg-error").textContent=e.message;}
 $("eg-copy").disabled=$("eg-test").disabled=!$("eg-output").value;
 };
 for(const id of ["eg-name","eg-id","eg-size"])$(id).addEventListener("input",update);
 $("eg-copy").onclick=()=>copy($("eg-output").value,$("eg-output"));
 $("eg-test").onclick=()=>{
 try{
 const p=read();let r=rooms.find(x=>sameRoom(x,p));
 if(r){if(p.id)r.id=p.id;}else{r={key:uid(),...p,label:"",category:"Favorite",pinned:true};rooms.push(r);}
 saveRooms();switchRoom(r.key,"live");
 }catch(e){$("eg-error").textContent=e.message;}
 };
 update();
}

function renderRadio(){
 $("radio").classList.toggle("playing",radioPlaying);
 $("radio-toggle").innerHTML=ic(radioPlaying?"pause":"play");
 $("radio-toggle").setAttribute("aria-label",radioPlaying?"Pause radio":"Play radio");
 $("radio-toggle").setAttribute("aria-pressed",String(radioPlaying));
 $("radio-status").textContent="Ambient lounge · "+(radioPlaying?"Playing":"Paused");
}
function toggleRadio(){
 if(radioPlaying){
 radioPlaying=false;clearInterval(radioTimer);radioTimer=null;
 if(audioCtx)audioCtx.suspend().catch(()=>{});
 renderRadio();return;
 }
 try{
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)throw new Error();
 if(!audioCtx)audioCtx=new AC();
 audioCtx.resume().catch(()=>{});
 const chords=[[261.63,329.63,392,493.88],[220,261.63,329.63,392],[174.61,220,261.63,329.63],[196,246.94,293.66,392]];
 let step=0;
 const play=()=>{
 if(!radioPlaying)return;
 const chord=chords[step++%chords.length],now=audioCtx.currentTime;
 chord.forEach((f,i)=>{
 const o=audioCtx.createOscillator(),g=audioCtx.createGain();
 o.type="sine";o.frequency.value=f;
 g.gain.setValueAtTime(0,now+i*.08);
 g.gain.linearRampToValueAtTime(.018,now+.5+i*.08);
 g.gain.exponentialRampToValueAtTime(.0001,now+3.8);
 o.connect(g);g.connect(audioCtx.destination);o.start(now+i*.08);o.stop(now+4);
 });
 };
 radioPlaying=true;play();radioTimer=setInterval(play,4000);renderRadio();
 }catch{radioPlaying=false;renderRadio();toast("Audio playback isn't available in this browser.");}
}
async function install(){
 if(deferredInstall){
 const p=deferredInstall;deferredInstall=null;
 try{await p.prompt();await p.userChoice;}catch{}
 return;
 }
 showSheet('<div class="install-art"><img src="./icons/icon-192.png" alt="" width="76" height="76"></div><h2 id="sheet-title">Install XatPocket</h2><p class="sheet-note">Keep your chats one tap away on your Home Screen.</p><h3 class="install-heading">iPhone — Safari</h3><ol class="install-steps"><li>Tap the <strong>Share</strong> button in Safari.</li><li>Choose <strong>Add to Home Screen</strong>.</li><li>Tap <strong>Add</strong>.</li></ol><h3 class="install-heading">Android — Chrome</h3><p class="sheet-note">Open the Chrome menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>');
}

document.addEventListener("click",e=>{
 const b=e.target.closest("button");
 if(!b)return;
 if(b.dataset.mode){setMode(b.dataset.mode);return;}
 if(b.dataset.user){openUser(b.dataset.user);return;}
 if(b.dataset.userTab){userTab=b.dataset.userTab;renderUsers();return;}
 if(b.dataset.room){switchRoom(b.dataset.room);return;}
 if(b.dataset.pin){
 const r=rooms.find(x=>x.key===b.dataset.pin);
 if(r){r.pinned=r.pinned===false;saveRooms();renderSide();if($("sheet").open)openSwitcher();}
 return;
 }
 if(b.hasAttribute("data-pc")){pc=b.dataset.pc||null;renderPC();renderMessages();return;}
 if(b.dataset.closePc){
 const id=b.dataset.closePc;pcs=pcs.filter(x=>x!==id);if(pc===id)pc=null;renderPC();renderMessages();return;
 }
 if(b.dataset.userAction){
 const id=b.dataset.id,a=b.dataset.userAction;
 if(a==="pc")openPC(id);else if(a==="pm")openPM(id);else if(a==="space")openSpace(id);else if(a==="powers")openPowers(id);
 return;
 }
 if(b.dataset.mod){
 const u=userById(b.dataset.id),a=b.dataset.mod;
 if(mode==="live"){toast("Use the live xat chat for real moderation actions.");return;}
 if(u.rank==="Main Owner"||u.rank==="Owner"){toast("Prototype: "+u.name+" is an owner and can't be moderated.");return;}
 if(a==="Make Member"){u.rank="Member";toast("Prototype: "+u.name+" is now a Member.");}
 else{u.removed=true;toast("Prototype: "+u.name+" was "+(a==="Kick"?"kicked":"banned")+". No real xat user was affected.");}
 closeSheet();renderAll();return;
 }
 if(b.dataset.themeChoice){
 const t=b.dataset.themeChoice;document.documentElement.dataset.theme=t;put("xatpocket.theme.v2",t);renderSide();return;
 }
 if(b.dataset.smileyCat){smileyCat=b.dataset.smileyCat;renderTray();return;}
 if(b.dataset.insert){insertSmiley(b.dataset.insert);return;}
 if(b.dataset.sticker){send(b.dataset.sticker);setTray(false);return;}
 if(b.hasAttribute("data-hat")){
 profile.hat=b.dataset.hat;put("xatpocket.profile.v2",profile);renderProfile();renderTray();toast(profile.hat?"Hat equipped for your prototype profile.":"Hat removed.");return;
 }
 if(b.dataset.react){
 const m=conversation().find(x=>x.id===b.dataset.react);
 if(m){m.reactions=m.reactions.length>1?m.reactions.slice(0,1):[...m.reactions,"💜"];persist(convKey());renderMessages(false);}return;
 }
 if(b.dataset.removeRoom){
 const key=b.dataset.removeRoom;rooms=rooms.filter(r=>r.key!==key);saveRooms();
 if(active.key===key){active=rooms[0]||defaults()[0];pc=null;pcs=[];renderMode(true);}
 renderAll();manageRooms();return;
 }
 switch(b.dataset.action){
 case "close-drawers":closeDrawers();break;
 case "close-sheet":closeSheet();break;
 case "close-tray":setTray(false);break;
 case "add-room":openAdd();break;
 case "manage-rooms":manageRooms();break;
 case "export":backup(true);break;
 case "import":backup(false);break;
 case "reset-rooms":
 showSheet('<h2 id="sheet-title">Reset Defaults?</h2><p class="sheet-note">Replace your saved rooms with Lobby, Help, and Trade.</p><div class="stack"><button type="button" class="primary-btn" data-action="confirm-reset">Reset Defaults</button><button type="button" class="secondary-btn" data-action="close-sheet">Cancel</button></div>');break;
 case "confirm-reset":rooms=defaults();saveRooms();switchRoom(rooms[0].key);toast("Default rooms restored.");break;
 case "converter":converter();break;
 case "embed":embedGenerator();break;
 case "install":install();break;
 case "dual":showSheet('<h2 id="sheet-title">DualSticker Maker</h2><p class="sheet-note">Create seamless dual stickers to share with your xat community.</p><div class="dual-frame"><iframe src="https://charlesanthonyleone.github.io/dualsticker/" title="DualSticker Maker"></iframe></div><a class="secondary-btn block-link" href="https://charlesanthonyleone.github.io/dualsticker/" '+ext+'>Open DualSticker in a new tab '+ic("external")+'</a>');break;
 }
});
document.addEventListener("submit",e=>{
 if(e.target.id==="pm-form"){
 e.preventDefault();const id=e.target.dataset.id,text=$("pm-text").value.trim();if(!text)return;
 if(mode==="live")setMode("prototype");
 if(!pcs.includes(id))pcs.push(id);pc=id;
 appendMessage(convKey(),me,text);closeSheet();renderPC();renderMessages();toast("Private message sent in the prototype.");
 }
});
$("room-button").onclick=openSwitcher;
$("users-button").onclick=()=>openDrawer("users-drawer");
$("edge-tab").onclick=()=>openDrawer("side-panel");
$("backdrop").onclick=()=>closeDrawers();
$("user-search").oninput=renderUsers;
$("smiley-button").innerHTML=smiley("smile");
$("smiley-button").onclick=()=>setTray($("smiley-tray").hidden);
$("profile-button").onclick=openProfile;
$("radio-toggle").onclick=toggleRadio;
$("composer").onsubmit=e=>{e.preventDefault();send();};
$("message-input").oninput=updateSend;
$("message-input").addEventListener("focus",()=>setTray(false));
$("sheet").addEventListener("click",e=>{
 if(e.target!==$("sheet"))return;
 const r=$("sheet").getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet();
});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"){closeDrawers();setTray(false);}
});

// Touch gestures for both drawers and the bottom sheet.
for(const [id,direction] of [["users-drawer",1],["side-panel",-1]]){
 const d=$(id);let x=0,y=0,tracking=false,horizontal=false;
 d.addEventListener("touchstart",e=>{
 if(e.target.closest("input,textarea,select"))return;
 x=e.touches[0].clientX;y=e.touches[0].clientY;tracking=true;horizontal=false;
 },{passive:true});
 d.addEventListener("touchmove",e=>{
 if(!tracking)return;
 const dx=e.touches[0].clientX-x,dy=e.touches[0].clientY-y;
 if(!horizontal&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy))horizontal=true;
 if(horizontal&&dx*direction>0){d.style.transition="none";d.style.transform="translateX("+dx+"px)";}
 },{passive:true});
 const end=e=>{
 if(!tracking)return;tracking=false;
 const dx=(e.changedTouches[0]?.clientX??x)-x;
 d.style.transition="";d.style.transform="";
 if(horizontal&&dx*direction>70)closeDrawers();
 };
 d.addEventListener("touchend",end,{passive:true});
 d.addEventListener("touchcancel",end,{passive:true});
}
let sheetStart=null;
$("sheet").addEventListener("touchstart",e=>{if(e.target.closest(".sheet-grabber"))sheetStart=e.touches[0].clientY;},{passive:true});
$("sheet").addEventListener("touchend",e=>{if(sheetStart!==null&&e.changedTouches[0].clientY-sheetStart>45)closeSheet();sheetStart=null;},{passive:true});

window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;});
window.addEventListener("appinstalled",()=>{deferredInstall=null;toast("XatPocket installed.");});

// Keep the composer above the on-screen keyboard on iOS.
if(window.visualViewport){
 const fit=()=>{document.documentElement.style.setProperty("--viewport-height",window.visualViewport.height+"px");};
 window.visualViewport.addEventListener("resize",fit);fit();
}
const savedTheme=get("xatpocket.theme.v2","cosmic");
document.documentElement.dataset.theme=themes.some(t=>t[0]===savedTheme)?savedTheme:"cosmic";
if(location.hash)history.replaceState(null,"",location.pathname+location.search);
renderAll();renderRadio();
$("messages").scrollTop=0;

if("serviceWorker" in navigator){
 const hadController=Boolean(navigator.serviceWorker.controller);
 let refreshed=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
 if(hadController&&!refreshed){refreshed=true;location.reload();}
 });
 window.addEventListener("load",()=>{
 navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).then(reg=>reg.update()).catch(()=>toast("Offline access couldn't be enabled."));
 });
}
})();
