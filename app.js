(() => {
"use strict";
const $=id=>document.getElementById(id);
const {parseRoom,validName,validId}=window.XatParser;
const KEY="xatpocket.rooms.v1", VIEW="xatpocket.view.v3";
const MIN_WIDTH=540;
const defaults=()=>[
 {key:"starter-lobby",gn:"Lobby",id:"1",label:"",category:"Community",pinned:true},
 {key:"starter-help",gn:"Help",id:"5",label:"",category:"Community",pinned:true},
 {key:"starter-trade",gn:"Trade",id:"54",label:"",category:"Trade",pinned:true}
];
const read=(key,fallback)=>{try{const v=localStorage.getItem(key);return v===null?fallback:JSON.parse(v);}catch{return fallback;}};
let toastTimer;
function toast(text){$("toast").textContent=text;$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,2400);}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{toast("Couldn't save changes on this device.");}}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const stored=read(KEY,null);
let rooms=Array.isArray(stored)?stored.filter(r=>r&&typeof r.gn==="string"&&typeof r.id==="string"&&(r.gn||r.id)&&(!r.gn||validName(r.gn))&&(!r.id||validId(r.id))).map(r=>({...r,key:typeof r.key==="string"?r.key:uid(),pinned:true})):[];
if(!Array.isArray(stored))rooms=defaults();
let active=rooms.find(r=>r.gn.toLowerCase()==="lobby")||rooms[0]||defaults()[0];
let view=read(VIEW,"fit")==="native"?"native":"fit";
let editing=false,installPrompt=null;
const name=r=>(typeof r.label==="string"&&r.label)||r.gn||("Chat "+r.id);
const same=(a,b)=>a.gn&&b.gn?a.gn.toLowerCase()===b.gn.toLowerCase():Boolean(a.id&&b.id&&a.id===b.id);
const embed=r=>"https://xat.com/embed/chat.php#"+[r.id?"id="+encodeURIComponent(r.id):"",r.gn?"gn="+encodeURIComponent(r.gn):""].filter(Boolean).join("&");
const save=()=>write(KEY,rooms);

function layout(){
 const stage=$("stage"),frame=stage.querySelector("iframe");
 if(!frame)return;
 const w=stage.clientWidth,h=stage.clientHeight;
 if(!w||!h)return;
 const target=view==="fit"?Math.max(w,MIN_WIDTH):w;
 const scale=w/target;
 frame.style.width=target+"px";
 frame.style.height=(h/scale)+"px";
 frame.style.transformOrigin="top left";
 frame.style.transform="scale("+scale+")";
}
function load(){
 const frame=document.createElement("iframe");
 frame.title=name(active)+" — live xat chat";
 frame.setAttribute("allow","clipboard-write; storage-access");
 frame.setAttribute("allowfullscreen","");
 $("stage").replaceChildren(frame);
 layout();
 frame.src=embed(active);
}
function select(r){
 active=r;closeDrawer();render();load();
}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function render(){
 $("current-room").textContent="Live chat · "+name(active);
 $("current-detail").textContent=active.gn?"xat.com/"+active.gn:"Chat ID "+active.id;
 const pinned=rooms.some(r=>same(r,active));
 $("pin-current").textContent=pinned?"✓ Pinned":"+ Pin current chat";
 $("pin-current").disabled=pinned;
 $("direct").href=active.gn?"https://xat.com/"+encodeURIComponent(active.gn):embed(active);
 $("edit-rooms").textContent=editing?"Done":"Edit";
 $("edit-rooms").setAttribute("aria-pressed",String(editing));
 document.querySelectorAll("[data-view]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.view===view)));
 const root=$("rooms");root.replaceChildren();
 if(!rooms.length)root.append(el("p","empty","No pinned rooms yet. Jump to a chat and pin it here."));
 rooms.forEach((r,i)=>{
  const row=el("div","room"+(same(r,active)?" active":""));
  const b=el("button","room-main");b.type="button";
  if(same(r,active))b.setAttribute("aria-current","true");
  const n=r.gn.toLowerCase();
  const badge=el("span","badge "+(n==="help"?"help":n==="trade"?"trade":""),n==="lobby"?"✦":n==="help"?"?":n==="trade"?"⇄":Array.from(name(r))[0].toUpperCase());
  const label=el("span","room-label");
  label.append(el("strong",null,name(r)),el("small",null,r.id?"#"+r.id:"xat.com/"+r.gn));
  b.append(badge,label);
  if(same(r,active)&&!editing)b.append(el("span","room-check","✓"));
  b.onclick=()=>select(r);row.append(b);
  if(editing){
   const controls=el("div","room-edit");
   const action=(text,label,fn,disabled=false,cls="")=>{
    const button=el("button",cls,text);button.type="button";button.setAttribute("aria-label",label);button.disabled=disabled;button.onclick=fn;controls.append(button);
   };
   const move=d=>{[rooms[i],rooms[i+d]]=[rooms[i+d],rooms[i]];save();render();};
   action("↑","Move "+name(r)+" up",()=>move(-1),i===0);
   action("↓","Move "+name(r)+" down",()=>move(1),i===rooms.length-1);
   action("Delete","Delete "+name(r),()=>{rooms.splice(i,1);save();render();},false,"delete");
   row.append(controls);
  }
  root.append(row);
 });
}
function openDrawer(){
 $("drawer").classList.add("open");$("drawer").removeAttribute("inert");$("drawer").setAttribute("aria-hidden","false");
 $("backdrop").hidden=false;$("edge").setAttribute("aria-expanded","true");$("app").inert=true;
 render();$("close").focus({preventScroll:true});
}
function closeDrawer(){
 const wasOpen=$("drawer").classList.contains("open");
 $("drawer").classList.remove("open");$("drawer").setAttribute("inert","");$("drawer").setAttribute("aria-hidden","true");
 $("drawer").style.transform="";
 $("backdrop").hidden=true;$("edge").setAttribute("aria-expanded","false");$("app").inert=false;
 if(wasOpen)$("edge").focus({preventScroll:true});
}
$("edge").onclick=openDrawer;
$("close").onclick=closeDrawer;
$("backdrop").onclick=closeDrawer;
$("jump-form").onsubmit=e=>{
 e.preventDefault();
 try{
  const p=parseRoom($("jump").value);
  let r=rooms.find(r=>same(r,p));
  if(!r){
   const known=defaults().find(d=>same(d,p));
   r={key:uid(),gn:p.gn||known?.gn||"",id:p.id||known?.id||"",label:"",category:"My Room",pinned:true};
  }else if(p.id&&p.id!==r.id){
   r.id=p.id;save();
  }
  $("jump").value="";$("jump-error").textContent="";
  select(r);
 }catch(err){$("jump-error").textContent=err.message;}
};
$("jump").oninput=()=>$("jump-error").textContent="";
$("pin-current").onclick=()=>{
 if(!rooms.some(r=>same(r,active))){rooms.push(active);save();render();toast(name(active)+" pinned.");}
};
$("edit-rooms").onclick=()=>{editing=!editing;render();};
$("reload").onclick=()=>{load();closeDrawer();};
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{
 view=b.dataset.view;write(VIEW,view);layout();render();
});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape")closeDrawer();
 if(e.key==="Tab"&&$("drawer").classList.contains("open")){
  const items=[...$("drawer").querySelectorAll("button:not(:disabled),input,a[href]")].filter(x=>x.getClientRects().length);
  if(!items.length)return;
  const first=items[0],last=items[items.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 }
});
let startX=0,startY=0,tracking=false;
$("drawer").addEventListener("touchstart",e=>{
 if(e.target.closest("input"))return;
 startX=e.touches[0].clientX;startY=e.touches[0].clientY;tracking=true;
},{passive:true});
$("drawer").addEventListener("touchend",e=>{
 if(!tracking)return;tracking=false;
 const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;
 if(dx< -65&&Math.abs(dx)>Math.abs(dy))closeDrawer();
},{passive:true});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("install").hidden=false;});
$("install").onclick=async()=>{
 if(!installPrompt)return;
 const p=installPrompt;installPrompt=null;$("install").hidden=true;
 try{await p.prompt();await p.userChoice;}catch{}
};
new ResizeObserver(layout).observe($("stage"));
function viewport(){
 if(window.visualViewport)document.documentElement.style.setProperty("--app-height",window.visualViewport.height+"px");
 layout();
}
window.addEventListener("resize",viewport);
if(window.visualViewport)window.visualViewport.addEventListener("resize",viewport);
if(location.hash)history.replaceState(null,"",location.pathname+location.search);
render();viewport();load();

if("serviceWorker" in navigator){
 const hadController=Boolean(navigator.serviceWorker.controller);
 let refreshed=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
  if(hadController&&!refreshed){refreshed=true;location.reload();}
 });
 window.addEventListener("load",()=>{
  navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).then(r=>r.update()).catch(()=>{});
 });
}
})();