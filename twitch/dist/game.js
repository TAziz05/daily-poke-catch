const DATA=window.__G.data;
const SRC={b:"https://bulbapedia.bulbagarden.net/wiki/",p:"https://www.pokemon.com/us/pokedex/",w:"https://en.wikipedia.org/wiki/",f:"https://pokemon.fandom.com/wiki/"};
const Q=DATA.questions.map(q=>({...q,s:/^[bpwf]:/.test(q.s)?SRC[q.s[0]]+q.s.slice(2):q.s})), SEASONS=DATA.groups, SBY=Object.fromEntries(SEASONS.map(s=>[s.id,s]));
const TIERS={e:{label:"Easy",tier:"Poké Ball",who:"For anyone who's watched an episode or two",key:"easy"},
 m:{label:"Medium",tier:"Great Ball",who:"For trainers who've beaten a game",key:"medium"},
 h:{label:"Hard",tier:"Ultra Ball",who:"For the ones with a full Pokédex",key:"hard"},
 x:{label:"Impossible",tier:"Master Ball",who:"For Bulbapedia regulars",key:"master"}};
const BALL={e:["#e3350d","#fff"],m:["#2f6fe4","#fff"],h:["#2a2a2e","#ffcb05"],x:["#7d3cc8","#fff"]};
// Simple glossy orb in the tier's color, used as a difficulty marker.
const BALLS={
 poke:["#e3350d","#fff",""],
 great:["#2f6fe4","#fff",'<path d="M4.2 7.4 7 4.6M15.8 7.4 13 4.6" stroke="#e3350d" stroke-width="2.2" stroke-linecap="round"/>'],
 ultra:["#2a2a2e","#fff",'<path d="M5.4 4.4v5M14.6 4.4v5" stroke="#ffcb05" stroke-width="2.4"/>'],
 master:["#7d3cc8","#fff",'<circle cx="5.6" cy="6.6" r="1.5" fill="#ff5fb4"/><circle cx="14.4" cy="6.6" r="1.5" fill="#ff5fb4"/>'],
 quick:["#2f7fe0","#2f7fe0",'<path d="M10 1.2v5.4M2.4 6l5 2.2M17.6 6l-5 2.2M3.4 15.5l4.6-3.6M16.6 15.5 12 11.9" stroke="#ffcb05" stroke-width="1.8"/>'],
 timer:["#f4f1ea","#fff",'<path d="M2.2 6.2h15.6M3.6 3.6h12.8" stroke="#e3350d" stroke-width="1.7"/><path d="M1.4 8.6h17.2" stroke="#1d2440" stroke-width="1.4"/>'],
 luxury:["#2a2a2e","#2a2a2e",'<path d="M2 7.6h16" stroke="#e3350d" stroke-width="1.3"/>',"#ffcb05"],
 premier:["#f7f6f0","#f7f6f0","","#e3350d"],
 dusk:["#2f9a4c","#2a2a2e",'<path d="M3.6 5.6 6.4 3.2 8.6 6zM16.4 5.6 13.6 3.2 11.4 6z" fill="#2a2a2e"/><path d="M6.8 7.6h6.4" stroke="#ff7a1a" stroke-width="1.4"/>']};
const ball=(k,s=32)=>{const [top,bot,acc,band]=BALLS[k];return `<svg class="orbi" width="${s}" height="${s}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="${bot}"/><path d="M1 10a9 9 0 0 1 18 0z" fill="${top}"/>${acc}<path d="M1 10h18" stroke="${band||"#1d2440"}" stroke-width="1.7"/><circle cx="10" cy="10" r="9" fill="none" stroke="#1d2440" stroke-width="1.5"/><circle cx="10" cy="10" r="2.7" fill="#fff" stroke="${band||"#1d2440"}" stroke-width="1.4"/><ellipse cx="6.6" cy="5.2" rx="2.4" ry="1.4" fill="#fff" opacity=".45"/></svg>`};
const orb=(t,s=16)=>ball({e:"poke",m:"great",h:"ultra",x:"master"}[t]||"poke",s);
const PER_DAY=5, CHAPTERS=[...new Set(SEASONS.map(s=>s.ch))];
const DAY0=Date.UTC(2026,9,20);

const now=window.__NOW||new Date();
const dayKey=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
// Day 0 is launch day (Oct 20, 2026); every later day picks up where the last one stopped.
const dayNum=Math.abs(Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-DAY0)/864e5));
document.getElementById("date").textContent=now.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"});

function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,r=Math.random){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const withOpts=(x,r)=>({...x,opts:shuffle([x.a,...x.w],r)});
// Each tier has one rotation shared by By Difficulty and the Daily Catch: each day uses 5 slots
// for By Difficulty, then the Daily Catch's share.
const MAIN_MIX={e:1,m:1,h:2,x:1};
const slotStart=(t,d)=>d*(PER_DAY+MAIN_MIX[t]);
// Days that were already live when this version was published keep the exact questions they had.
const PINNED=window.__G.pin;
const dateOf=dn=>new Date(DAY0+dn*864e5).toISOString().slice(0,10);
const pinFor=dn=>PINNED[dateOf(dn)];
// Planned days: question ids chosen at build time so nothing repeats until the bank runs out.
const SCHED=window.__G.sched;
const QBYID=Object.fromEntries(Q.map(q=>[q.id,q]));
const schedFor=dn=>SCHED[dateOf(dn)];
const fromIds=(ids,r)=>{const qs=ids.map(i=>QBYID[i]);return qs.every(Boolean)?qs.map(q=>withOpts(q,r)):null};
function todays(t,per=PER_DAY,salt={e:11,m:23,h:37,x:53}[t],start=slotStart(t,dayNum),dn=dayNum){
  {const p=pinFor(dn);if(p&&p[t]&&per===PER_DAY&&start===slotStart(t,dn))return p[t];}
  {const sc=schedFor(dn);if(sc&&sc[t]&&per===PER_DAY&&start===slotStart(t,dn)){const r=fromIds(sc[t],rng(dn*131+salt));if(r)return r;}}
  const pool=Q.filter(q=>q.t===t).sort((a,b)=>a.id<b.id?-1:1), L=pool.length, cache=[];
  const perm=c=>{for(let k=cache.length;k<=c;k++){
      if(k===0){cache.push(shuffle(pool.map((_,i)=>i),rng(salt)));continue}
      const prev=cache[k-1],r=rng(k*97+salt),cut=[0,Math.round(L/3),Math.round(2*L/3),L];
      cache.push([0,1,2].flatMap(s=>shuffle(prev.slice(cut[s],cut[s+1]),r)))}
    return cache[c]};
  const ids=[];for(let n=start;n<start+per;n++)ids.push(perm(Math.floor(n/L))[n%L]);
  const r=rng(dn*131+salt);
  return ids.map(i=>withOpts(pool[i],r));
}
// Daily Catch: 1 Easy, 1 Medium, 2 Hard, 1 Impossible, taken from the same rotation right after
// that day's By Difficulty set, so the two never overlap or repeat each other.
function mainSet(dn=dayNum){
  {const p=pinFor(dn);if(p&&p.main)return p.main;}
  {const sc=schedFor(dn);if(sc&&sc.main){const r=fromIds(sc.main,rng(dn*131+7));if(r)return r;}}
  const out=[];
  for(const t of Object.keys(MAIN_MIX))out.push(...todays(t,MAIN_MIX[t],undefined,slotStart(t,dn)+PER_DAY,dn));
  return out;
}
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const keyFor=t=>`pokecatch1:${dayKey}:${t}`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const eraLabel=id=>{const s=SBY[id];if(!s)return"";return /^G\d$/.test(s.id)?`${s.name} · ${s.sub}`:`${s.ch} · ${s.sub}`};
const srcLabel=u=>{const last=decodeURIComponent(u.split("/").pop()).replace(/_/g," ");
  return u.includes("bulbapedia")?"Bulbapedia – "+last:u.includes("pokemon.com")?"Pokédex – "+last.replace(/-/g," "):u.includes("fandom")?"Pokémon Wiki – "+last:"Wikipedia – "+last};
const srcLink=(u,cls,txt)=>`<a${cls?` class="${cls}"`:""} href="${esc(u)}" target="_blank" rel="noopener">${esc(txt||srcLabel(u))}</a>`;
// Hide the group label when it would give the answer away: the answer names a generation, or
// shares a word with the label that none of the wrong options share.
const STOPW=new Set("the a an of and in on to for with at by from is was pokémon generation".split(" "));
const wordsOf=x=>String(x).toLowerCase().replace(/[^a-zé0-9 ]/g," ").split(/\s+/).filter(w=>w.length>2&&!STOPW.has(w));
function tagLeaks(q){const s=SBY[q.era];if(!s)return false;
  if(/\bGeneration\b/.test(q.a))return true;
  const lab=wordsOf(s.ch+" "+s.name+" "+s.sub),ov=wordsOf(q.a).filter(w=>lab.includes(w));
  return ov.length>0&&!q.w.some(w=>wordsOf(w).some(x=>ov.includes(x)));}
const chip=t=>`<span class="chip c-${t}">${orb(t,15)}${TIERS[t].tier} · ${TIERS[t].label}</span>`;

const app=document.getElementById("app");
const QMARK=`<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1f4fae"/><path d="M9.2 9.2a2.9 2.9 0 1 1 4.1 2.7c-.9.4-1.3 1-1.3 1.9v.6" fill="none" stroke="#ffcb05" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.4" fill="#ffcb05"/></svg>`;
let S=null, view="daily";

/* ---------- tabs ---------- */
function setView(v){view=v;S=null;document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.v===v)));
  ({main:mainView,daily:home,seasons:seasonsView,where:whereView,endless:endlessView,bank:bankView})[v]();window.scrollTo({top:0})}
window.setView=setView;
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>setView(b.dataset.v));

/* ---------- daily catch ---------- */
function mainView(){
  const qs=mainSet(), done=store.get(keyFor("main"));
  if(done&&done.ids&&done.ids.join()===qs.map(q=>q.id).join()){S={mode:"main",title:"Daily Catch",qs,i:0,marks:done.marks};return results()}
  app.innerHTML=`<h2>Today's Daily Catch</h2><p class="muted">Five questions that climb from Poké Ball to Master Ball, one throw each. Everyone gets the same set, and it resets at midnight your time.</p>
   <div class="ladder">${qs.map(q=>chip(q.t)).join("")}</div>
   <div class="row" style="margin-top:16px"><button class="btn" id="go">Throw!</button></div>
   <p class="muted" style="margin-top:14px;font-size:14px">Want more? Each difficulty has its own five-question daily under By Difficulty.</p>`;
  const part=store.get(partKey("main"));if(part&&part.ids&&part.ids.join()===qs.map(q=>q.id).join()&&part.marks&&part.marks.length)document.getElementById("go").textContent=`Continue (Q${Math.min(part.marks.length+1,qs.length)})`;
  document.getElementById("go").onclick=()=>{S={mode:"main",title:"Daily Catch",qs,i:0,marks:[]};resumeAt("main")};
}
/* ---------- daily by difficulty ---------- */
function home(){
  app.innerHTML=`<h2>Pick your Poké Ball</h2><p class="muted">Five questions a day per difficulty, one throw each. New questions at midnight your time.</p>
  <div class="diffs">${Object.keys(TIERS).map(t=>{const m=TIERS[t],done=store.get(keyFor(t));
   return `<button class="diff d-${t}" id="pick-${t}" data-t="${t}"><span class="orb">${orb(t,34)}</span><span class="tier">${m.tier}</span><span class="lvl">${m.label}</span><span class="who">${m.who}</span><span class="who">${Q.filter(q=>q.t===t).length.toLocaleString()} questions in rotation</span>${done?`<span class="done">Played today · ${done.marks.filter(Boolean).length}/${PER_DAY}</span>`:""}</button>`}).join("")}</div>`;
  app.insertAdjacentHTML("beforeend",shareAllBlock());wireShareAll();
  app.querySelectorAll(".diff").forEach(b=>b.onclick=()=>startDaily(b.dataset.t));
}
function startDaily(t){
  const done=store.get(keyFor(t));
  S={mode:"daily",t,qs:todays(t),i:0,marks:[]};
  if(done&&done.ids&&done.ids.join()===S.qs.map(q=>q.id).join()){S.marks=done.marks;return results()}
  resumeAt(t);
}
// Daily sets save after every answer, so leaving partway and coming back picks up at the next question: no do-overs.
const partKey=k=>keyFor(k)+":p";
// True when today's set for k was started and left partway (so it picks up again instead of starting over).
function inProgress(k,qs){const p=store.get(partKey(k)),d=store.get(keyFor(k)),ids=qs.map(q=>q.id).join();return !(d&&d.ids&&d.ids.join()===ids)&&!!(p&&p.ids&&p.ids.join()===ids&&p.marks&&p.marks.length)}
function resumeAt(k){const p=store.get(partKey(k)),ids=S.qs.map(x=>x.id);
  if(p&&p.ids&&p.ids.join()===ids.join()&&Array.isArray(p.marks)){S.marks=p.marks.slice(0,S.qs.length);S.i=Math.min(S.marks.length,S.qs.length-1)}
  if(S.marks.length>=S.qs.length){if(S.mode==="daily")store.set(keyFor(S.t),{marks:S.marks,ids});if(S.mode==="main"){store.set(keyFor("main"),{marks:S.marks,ids});if(window.catchDone)try{window.catchDone(S.marks,ids)}catch(e){}}return results(true)}
  question()}
/* ---------- shared play loop ---------- */
function hud(){const label=S.mode==="daily"?chip(S.t):`<span class="chip plain c-who">${esc(S.title)}</span>`;
  return `<div class="hud">${label}<div class="pips" aria-label="Question ${S.i+1} of ${S.qs.length}">${S.qs.map((_,k)=>`<span class="pip ${k<S.marks.length?(S.marks[k]?"ok":"no"):k===S.i?"cur":""}"></span>`).join("")}</div></div>`}
const qBody=q=>q.clue?`<span class="clue-head">${QMARK}Who's that Pokémon?</span><p class="clue">${esc(q.q)}</p>`:`<p class="q">${esc(q.q)}</p>`;
function question(){
  const q=S.qs[S.i];
  app.innerHTML=hud()+(q.era&&!q.clue&&!tagLeaks(q)?`<span class="era">${esc(eraLabel(q.era))}</span>`:"")+
   (S.mode!=="daily"?`<div>${chip(q.t)}</div>`:"")+qBody(q)+
   `<div class="opts">${q.opts.map((o,k)=>`<button class="opt" id="opt-${k}" data-o="${esc(o)}"><span class="k">${"ABCD"[k]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="after"></div>`;
  app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>answer(b));
}
function answer(btn){
  const q=S.qs[S.i], ok=btn.dataset.o===q.a;S.marks.push(ok);
  if(S.mode==="main"||S.mode==="daily")store.set(partKey(S.mode==="main"?"main":S.t),{ids:S.qs.map(x=>x.id),marks:S.marks});
  app.querySelectorAll(".opt").forEach(b=>{b.disabled=true;if(b.dataset.o===q.a)b.classList.add("right");else if(b===btn)b.classList.add("wrong");else b.classList.add("dim")});
  app.querySelector(".hud").outerHTML=hud();
  const last=S.i===S.qs.length-1;
  document.getElementById("after").innerHTML=`<div class="explain" style="border-color:${ok?"var(--right)":"var(--wrong)"}">
    <span class="verdict" style="color:${ok?"var(--right)":"var(--wrong)"}">${ok?"Gotcha!":"Oh no! It broke free!"}</span>
    <p>${esc(q.e)}</p><span class="src">${esc(q.id)} · Source: ${srcLink(q.s)} · <button class="rep-btn" type="button" data-q="${esc(q.id)}" aria-label="Report this question">🚩 Report</button></span>${window.__dexLink?window.__dexLink(q):""}</div>
    <div class="row" style="margin-top:12px"><button class="btn" id="next">${last?"See results":"Next question"}</button></div>`;
  const nb=document.getElementById("next");
  nb.onclick=()=>{if(last){if(S.mode==="daily")store.set(keyFor(S.t),{marks:S.marks,ids:S.qs.map(x=>x.id)});if(S.mode==="main")store.set(keyFor("main"),{marks:S.marks,ids:S.qs.map(x=>x.id)});if(S.mode==="main"&&window.catchDone)try{window.catchDone(S.marks,S.qs.map(x=>x.id))}catch(e){}results(true)}else{S.i++;question()}};
  nb.focus();
}
function rank(n,total){const p=n/total;return p===1?"Perfect catch!":p>=.8?"Elite Four material":p>=.6?"Gym Leader level":p>=.4?"Ace Trainer":p>0?"Youngster in training":"It got away..."}
// Everything played today, in order: Daily Catch, then Easy, Medium, Hard, Impossible.
function shareAllText(){
  const rows=[["main","Daily Catch"],...Object.keys(TIERS).map(t=>[t,`${TIERS[t].label} (${TIERS[t].tier})`])]
    .map(([k,label])=>{const d=store.get(keyFor(k));if(!d||!d.marks)return null;
      return {label,n:d.marks.filter(Boolean).length,total:d.marks.length,grid:d.marks.map(x=>x?"🟢":"🔴").join("")}}).filter(Boolean);
  if(rows.length<2)return null;
  const n=rows.reduce((a,r)=>a+r.n,0),t=rows.reduce((a,r)=>a+r.total,0);
  return `Daily Poké Catch ${dayKey}\n`+rows.map(r=>`${r.label} ${r.n}/${r.total}\n${r.grid}`).join("\n")+`\nTotal ${n}/${t}`;
}
function copyText(text,toastId,fallbackEl){const t=document.getElementById(toastId);
  navigator.clipboard.writeText(text).then(()=>t.textContent="Copied").catch(()=>{if(fallbackEl){const r=document.createRange();r.selectNodeContents(fallbackEl);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);t.textContent="Selected; press Ctrl/Cmd+C"}else t.textContent="Couldn't copy"})}
function shareAllBlock(){const txt=shareAllText();if(!txt)return "";
  const played=(txt.split("\n").length-2)/2===5;
  return `<div class="shareall"><p class="sa-title">${played?"All five done today!":"Share everything you've played today"}</p><pre class="share" id="share-all">${esc(txt)}</pre>
   <div class="row"><button class="btn" id="copy-all">Share all results</button><span class="toast" id="toast-all"></span></div></div>`}
function wireShareAll(){const b=document.getElementById("copy-all");if(b)b.onclick=()=>copyText(shareAllText(),"toast-all",document.getElementById("share-all"))}

// ---- Celebrations: confetti for any perfect set, a Pokémon Master screen for 25/25 across all of today's sets ----
const REDUCED=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function confetti(ms=2600,count=170){
  if(REDUCED)return;
  const phone=innerWidth<700;count=Math.round(count*(phone?.4:.75));
  // one canvas at a time: a second burst just adds pieces to the one already falling
  const C=confetti.live;if(C){C.add(count);C.until=Math.max(C.until,performance.now()+ms);return}
  const c=document.createElement("canvas");c.className="confetti";document.body.appendChild(c);document.body.classList.add("confetti-on");
  const x=c.getContext("2d"),dpr=phone?1:Math.min(1.25,window.devicePixelRatio||1);
  const size=()=>{c.width=innerWidth*dpr;c.height=innerHeight*dpr};size();addEventListener("resize",size);
  const cols=["#ffcb05","#2f6fe4","#e3350d","#7d3cc8","#2f9e57","#ffffff","#ff8a3d"];const P=[];
  const add=n=>{for(let k=0;k<n;k++)P.push({x:innerWidth*(.2+Math.random()*.6),y:innerHeight*.35+Math.random()*40,
    vx:(Math.random()-.5)*11,vy:-(7+Math.random()*9),w:6+Math.random()*7,h:9+Math.random()*9,r:Math.random()*6,vr:(Math.random()-.5)*.35,
    c:Math.random()*cols.length|0,round:Math.random()<.25})};add(count);
  const st=confetti.live={add,until:performance.now()+ms};let last=performance.now();
  (function frame(t){const dt=Math.min(3,(t-last)/16.67);last=t;const left=st.until-t;
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.globalAlpha=Math.max(0,Math.min(1,left/700));
    let live=0;for(let ci=0;ci<cols.length;ci++){x.fillStyle=cols[ci];
      for(const p of P){if(p.c!==ci||p.y>innerHeight+40)continue;live++;p.vy+=.28*dt;p.vx*=Math.pow(.99,dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;
        const co=Math.cos(p.r),si=Math.sin(p.r);x.setTransform(dpr*co,dpr*si,-dpr*si,dpr*co,dpr*p.x,dpr*p.y);
        if(p.round)x.fillRect(-p.w/3,-p.w/3,p.w/1.5,p.w/1.5);else x.fillRect(-p.w/2,-p.h/2,p.w,p.h*Math.abs(Math.cos(p.r*2)))}}
    if(live&&left>0)requestAnimationFrame(frame);else{removeEventListener("resize",size);c.remove();confetti.live=null;document.body.classList.remove("confetti-on")}})(last);
}
const allPerfectToday=()=>["main","e","m","h","x"].every(k=>{const d=store.get(keyFor(k));return d&&d.marks&&d.marks.length&&d.marks.every(Boolean)});
function victory(){
  const o=document.createElement("div");o.className="vr";o.setAttribute("role","dialog");o.setAttribute("aria-label","Pokémon Master");o.tabIndex=-1;
  o.innerHTML=`<div class="vr-in"><div class="vr-num">25/25</div><div class="vr-title">Pokémon Master!</div>
    <p class="vr-sub">Every Daily Poké Catch set perfect today</p><button class="btn" id="vr-ok">Continue</button></div>`;
  document.body.appendChild(o);o.focus();
  const close=()=>{o.classList.add("out");setTimeout(()=>o.remove(),250);removeEventListener("keydown",esc_)};
  const esc_=e=>{if(e.key==="Escape")close()};addEventListener("keydown",esc_);
  o.onclick=e=>{if(e.target===o||e.target.id==="vr-ok")close()};
  confetti(4200,260);setTimeout(()=>confetti(3200,180),900);
}
function celebrate(dailyish){if(dailyish&&allPerfectToday())return victory();confetti()}
function results(fresh){
  const n=S.marks.filter(Boolean).length,total=S.qs.length,grid=S.marks.map(x=>x?"🟢":"🔴").join("");
  const title=S.mode==="daily"?`${TIERS[S.t].label} (${TIERS[S.t].tier})`:S.title;
  const share=`Daily Poké Catch ${dayKey}\n${title} ${n}/${total}\n${grid}`;
  app.innerHTML=`<div class="hud">${S.mode==="daily"?chip(S.t):`<span class="chip plain c-who">${esc(S.title)}</span>`}<span class="score">${n}/${total}</span></div>
   <p class="result-title" style="color:${n===total?"var(--master)":"var(--ink)"}">${rank(n,total)}</p>
   <ul class="recap">${S.qs.map((q,k)=>`<li><span class="m ${S.marks[k]?"ok":"no"}">${S.marks[k]?"✓":"✗"}</span><span>${q.clue?"Who's that Pokémon? ":""}${esc(q.q)} <strong>${esc(q.a)}</strong> · ${srcLink(q.s,"src","source")}</span></li>`).join("")}</ul>
   <pre class="share" id="share">${esc(share)}</pre>
   <div class="row"><button class="btn" id="copy">Copy result</button>${S.mode!=="daily"&&S.mode!=="main"?`<button class="btn ghost" id="again">${S.mode==="where"?"Play 10 more":"Play this set again"}</button>`:""}<button class="btn ghost" id="back">${S.mode==="main"?"Play by difficulty":S.mode==="daily"?"Try another difficulty":S.mode==="where"?"Back to Who's That Pokémon?":"Pick another set"}</button><span class="toast" id="toast"></span></div>${S.mode==="daily"||S.mode==="main"?shareAllBlock():""}`;
  wireShareAll();
  document.getElementById("back").onclick=()=>setView(S.mode==="main"||S.mode==="daily"?"daily":S.mode==="where"?"where":"seasons");
  const again=document.getElementById("again");if(again)again.onclick=()=>S.again?S.again():S.mode==="where"?startWhere(S.size,S.filter):startSeason(S.filter,S.size);
  if(fresh&&total>0&&n===total)celebrate(S.mode==="main"||S.mode==="daily");
  document.getElementById("copy").onclick=()=>copyText(share,"toast",document.getElementById("share"));
}

/* ---------- generations & topics ---------- */
let pick={ch:"Pokémon by Generation",s:"G1"};
try{const p=JSON.parse(localStorage.getItem("pokecatch:pick"));if(p&&p.ch&&(p.ch==="all"||CHAPTERS.includes(p.ch)))pick=p}catch(e){}
const inSet=(q,f)=>f.s!=="all"?q.era===f.s:(f.ch==="all"?true:SBY[q.era].ch===f.ch);
function seasonOptions(ch,sel,allLabel){const list=SEASONS.filter(s=>ch==="all"||s.ch===ch);
  return `<option value="all"${sel==="all"?" selected":""}>${allLabel}</option>`+list.map(s=>`<option value="${s.id}"${s.id===sel?" selected":""}>${esc(/^G\d$/.test(s.id)?s.name+" – "+s.sub:s.sub)}</option>`).join("")}
function chapterOptions(sel,allLabel){return `<option value="all"${sel==="all"?" selected":""}>${allLabel}</option>`+CHAPTERS.map(c=>`<option${c===sel?" selected":""}>${esc(c)}</option>`).join("")}
const allLbl=c=>c==="all"?"Everything":c==="Pokémon by Generation"?"Every generation":"Every topic here";
function seasonsView(){
  app.innerHTML=`<h2>Generations &amp; Topics</h2><p class="muted">Pick a generation to quiz yourself on its Pokémon, or a topic like Gyms, towns, the anime or the type chart. These questions also turn up in the daily games.</p>
  <div class="row"><div class="field"><label for="ch-sel">Category</label><select id="ch-sel">${chapterOptions(pick.ch,"All categories")}</select></div>
  <div class="field"><label for="s-sel">Set</label><select id="s-sel">${seasonOptions(pick.ch,pick.s,allLbl(pick.ch))}</select></div></div>
  <div class="field"><label for="s-tier">Difficulty</label><select id="s-tier"><option value="all">Any difficulty</option>${Object.keys(TIERS).map(t=>`<option value="${t}"${pick.t===t?" selected":""}>${TIERS[t].label} (${TIERS[t].tier})</option>`).join("")}</select></div>
  <div id="s-info"></div>`;
  const ch=document.getElementById("ch-sel"),ss=document.getElementById("s-sel"),st=document.getElementById("s-tier");
  ch.onchange=()=>{pick={ch:ch.value,s:"all",t:pick.t};ss.innerHTML=seasonOptions(pick.ch,"all",allLbl(pick.ch));info()};
  ss.onchange=()=>{pick.s=ss.value;info()};
  st.onchange=()=>{pick.t=st.value;info()};
  info();
}
const pickSet=f=>Q.filter(q=>inSet(q,f)&&(!f.t||f.t==="all"||q.t===f.t)&&!q.clue);
function info(){
  try{localStorage.setItem("pokecatch:pick",JSON.stringify(pick))}catch(e){}
  const set=pickSet(pick),s=SBY[pick.s];
  const counts=Object.keys(TIERS).map(t=>{const n=set.filter(q=>q.t===t).length;return n?`<span class="chip c-${t}">${orb(t,14)}${n.toLocaleString()} ${TIERS[t].label}</span>`:""}).join("");
  document.getElementById("s-info").innerHTML=`<div class="set-card">
   ${s?`<span class="era">${esc(s.ch)}</span><span class="sub">${esc(/^G\d$/.test(s.id)?s.name+" · "+s.sub:s.sub)}</span><span class="src"><a href="${esc(s.url)}" target="_blank" rel="noopener">Read about it on Bulbapedia</a></span>`
     :`<span class="sub">${esc(pick.ch==="all"?"Every category":pick.ch)}</span>`}
   <span class="muted">${set.length.toLocaleString()} questions</span><div class="counts">${counts}</div></div>
   <div class="row"><button class="btn" id="play10"${set.length?"":" disabled"}>Play ${Math.min(10,set.length)}</button>${set.length>10&&set.length<=40?`<button class="btn ghost" id="playall">Play all ${set.length}</button>`:""}</div>`;
  document.getElementById("play10").onclick=()=>startSeason({...pick},10);
  const pa=document.getElementById("playall");if(pa)pa.onclick=()=>startSeason({...pick},set.length);
}
function startSeason(f,size){
  const s=SBY[f.s],set=pickSet(f);
  const title=s?(/^G\d$/.test(s.id)?s.name:s.sub):(f.ch==="all"?"Everything":f.ch);
  S={mode:"season",filter:f,size,title,qs:shuffle(set).slice(0,size).map(q=>withOpts(q)),i:0,marks:[]};
  question();
}

/* ---------- who's that pokémon? ---------- */
const WHOQ=Q.filter(q=>q.kind==="who");
let wpick={g:"all",t:"all"};
function whereView(){
  const gens=SEASONS.filter(s=>/^G\d$/.test(s.id));
  app.innerHTML=`<span class="clue-head">${QMARK}Who's That Pokémon?</span>
  <p class="muted">Read the Pokédex-style clue and name the Pokémon. Every Pokémon from Bulbasaur to Pecharunt has a clue, and they also turn up in the daily games.</p>
  <div class="row"><div class="field"><label for="w-gen">Generation</label><select id="w-gen"><option value="all">Every generation</option>${gens.map(g=>`<option value="${g.id}"${wpick.g===g.id?" selected":""}>${esc(g.name+" – "+g.sub)}</option>`).join("")}</select></div>
  <div class="field"><label for="w-tier">Difficulty</label><select id="w-tier"><option value="all">Any difficulty</option>${Object.keys(TIERS).map(t=>`<option value="${t}"${wpick.t===t?" selected":""}>${TIERS[t].label} (${TIERS[t].tier})</option>`).join("")}</select></div></div>
  <div class="set-card" id="w-info"></div>
  <div class="row"><button class="btn" id="where10">Play 10</button></div>`;
  const g=document.getElementById("w-gen"),t=document.getElementById("w-tier");
  const upd=()=>{const set=whoSet(wpick);document.getElementById("w-info").innerHTML=`<span class="sub">${set.length.toLocaleString()} Pokémon clues</span><div class="counts">${Object.keys(TIERS).map(k=>{const n=set.filter(q=>q.t===k).length;return n?`<span class="chip c-${k}">${orb(k,14)}${n} ${TIERS[k].label}</span>`:""}).join("")}</div>`;document.getElementById("where10").disabled=!set.length};
  g.onchange=()=>{wpick.g=g.value;upd()};t.onchange=()=>{wpick.t=t.value;upd()};upd();
  document.getElementById("where10").onclick=()=>startWhere(10,{...wpick});
}
const whoSet=f=>WHOQ.filter(q=>(f.g==="all"||q.era===f.g)&&(f.t==="all"||q.t===f.t));
function startWhere(size,f=wpick){S={mode:"where",size,filter:f,title:"Who's That Pokémon?",qs:shuffle(whoSet(f)).slice(0,size).map(q=>withOpts(q)),i:0,marks:[]};question()}

/* ---------- endless ---------- */
const EKEY="pokecatch:endless";
const eStats=()=>Object.assign({best:0,right:0,total:0},store.get(EKEY)||{});
let eTier="all";
function endlessView(){
  const st=eStats();
  app.innerHTML=`<h2>Endless</h2><p class="muted">Questions keep coming until you stop. Build a streak; one miss resets it. Nothing repeats until you've seen every question in your pick.</p>
   <div class="estats"><div class="estat"><span>Best streak</span><b>${st.best}</b></div><div class="estat"><span>All-time</span><b>${st.right}/${st.total}</b></div><div class="estat"><span>Accuracy</span><b>${st.total?Math.round(100*st.right/st.total)+"%":"–"}</b></div></div>
   <div class="field"><label for="e-tier">Difficulty</label><select id="e-tier"><option value="all">Mixed (every difficulty)</option>${Object.keys(TIERS).map(t=>`<option value="${t}"${eTier===t?" selected":""}>${TIERS[t].label} (${TIERS[t].tier})</option>`).join("")}</select></div>
   <div class="row" style="margin-top:14px"><button class="btn" id="e-go">Start</button>${st.total?`<button class="btn ghost" id="e-reset">Reset stats</button>`:""}</div>`;
  const sel=document.getElementById("e-tier");sel.value=eTier;sel.onchange=()=>eTier=sel.value;
  document.getElementById("e-go").onclick=()=>{const pool=Q.filter(q=>eTier==="all"||q.t===eTier);
    S={mode:"endless",pool,deck:shuffle(pool),i:0,streak:0,right:0,total:0,best:eStats().best};endlessQ()};
  const r=document.getElementById("e-reset");if(r)r.onclick=()=>{if(confirm("Reset your Endless stats?")){store.set(EKEY,{best:0,right:0,total:0});endlessView()}};
}
function endlessHud(){return `<div class="hud"><span class="chip plain c-who">Endless</span><span class="score">${S.streak>=3?`<span class="streak-fire">🔥 </span>`:""}Streak ${S.streak} · ${S.right}/${S.total}</span></div>`}
function endlessQ(){
  if(S.i>=S.deck.length){S.deck=shuffle(S.pool);S.i=0}
  const q=withOpts(S.deck[S.i]);S.cur=q;
  app.innerHTML=endlessHud()+(q.era&&!q.clue&&!tagLeaks(q)?`<span class="era">${esc(eraLabel(q.era))}</span>`:"")+`<div>${chip(q.t)}</div>`+qBody(q)+
   `<div class="opts">${q.opts.map((o,k)=>`<button class="opt" data-o="${esc(o)}"><span class="k">${"ABCD"[k]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="after"></div>`;
  app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>endlessAnswer(b));
}
function endlessAnswer(btn){
  const q=S.cur,ok=btn.dataset.o===q.a;
  app.querySelectorAll(".opt").forEach(b=>{b.disabled=true;if(b.dataset.o===q.a)b.classList.add("right");else if(b===btn)b.classList.add("wrong");else b.classList.add("dim")});
  const lost=S.streak;S.total++;if(ok){S.right++;S.streak++}else S.streak=0;S.i++;
  const st=eStats();st.total++;if(ok)st.right++;const newBest=S.streak>st.best;if(newBest)st.best=S.streak;store.set(EKEY,st);
  app.querySelector(".hud").outerHTML=endlessHud();
  document.getElementById("after").innerHTML=`<div class="explain" style="border-color:${ok?"var(--right)":"var(--wrong)"}">
    <span class="verdict" style="color:${ok?"var(--right)":"var(--wrong)"}">${ok?(newBest&&S.streak>1?"New best streak!":"Gotcha!"):(lost>=3?`Streak over at ${lost}.`:"Oh no! It broke free!")}</span>
    <p>${esc(q.e)}</p><span class="src">${esc(q.id)} · Source: ${srcLink(q.s)} · <button class="rep-btn" type="button" data-q="${esc(q.id)}" aria-label="Report this question">🚩 Report</button></span>${window.__dexLink?window.__dexLink(q):""}</div>
    <div class="row" style="margin-top:12px"><button class="btn" id="next">Next question</button><button class="btn ghost" id="stop">Stop</button></div>`;
  const nb=document.getElementById("next");nb.onclick=endlessQ;nb.focus();
  document.getElementById("stop").onclick=endlessEnd;
}
function endlessEnd(){
  const st=eStats(),share=`Daily Poké Catch Endless\n${S.right}/${S.total} right · best streak ${st.best}`;
  app.innerHTML=`<div class="hud"><span class="chip plain c-who">Endless</span><span class="score">${S.right}/${S.total}</span></div>
   <p class="result-title">${S.total?Math.round(100*S.right/S.total):0}% this run</p>
   <div class="estats"><div class="estat"><span>This run</span><b>${S.right}/${S.total}</b></div><div class="estat"><span>Best streak</span><b>${st.best}</b></div><div class="estat"><span>All-time</span><b>${st.right}/${st.total}</b></div></div>
   <pre class="share" id="share">${esc(share)}</pre>
   <div class="row"><button class="btn" id="copy">Copy result</button><button class="btn ghost" id="again">Keep going</button><button class="btn ghost" id="back">Back</button><span class="toast" id="toast"></span></div>`;
  document.getElementById("copy").onclick=()=>copyText(share,"toast",document.getElementById("share"));
  document.getElementById("again").onclick=endlessQ;
  document.getElementById("back").onclick=()=>setView("endless");
}

/* ---------- question bank ---------- */
let bf={text:"",t:"all",ch:"all",s:"all",src:"all",kind:"all",shown:60};
function bankView(){
  app.innerHTML=`<h2>Question Bank</h2><p class="muted">Every question with its answer, the other options and its source, for checking by hand. Use the ID (like G1-004) to point out one that needs fixing.</p>
  <div class="row"><div class="field" style="flex-basis:100%"><label for="b-text">Search</label><input type="search" id="b-text" placeholder="Search questions, answers or IDs" value="${esc(bf.text)}"></div></div>
  <div class="row">
   <div class="field"><label for="b-tier">Difficulty</label><select id="b-tier"><option value="all">All</option>${Object.keys(TIERS).map(t=>`<option value="${t}"${bf.t===t?" selected":""}>${TIERS[t].label} (${TIERS[t].tier})</option>`).join("")}</select></div>
   <div class="field"><label for="b-ch">Category</label><select id="b-ch">${chapterOptions(bf.ch,"All")}</select></div>
   <div class="field"><label for="b-s">Set</label><select id="b-s"${bf.ch==="all"?" disabled":""}>${seasonOptions(bf.ch,bf.s,"All")}</select></div>
   <div class="field"><label for="b-kind">Type</label><select id="b-kind"><option value="all">All</option><option value="trivia"${bf.kind==="trivia"?" selected":""}>Trivia</option><option value="who"${bf.kind==="who"?" selected":""}>Who's That Pokémon?</option></select></div>
   <div class="field"><label for="b-src">Source</label><select id="b-src"><option value="all">All</option><option value="b"${bf.src==="b"?" selected":""}>Bulbapedia</option><option value="p"${bf.src==="p"?" selected":""}>Pokédex (pokemon.com)</option><option value="w"${bf.src==="w"?" selected":""}>Wikipedia</option><option value="f"${bf.src==="f"?" selected":""}>Pokémon Fandom</option></select></div>
  </div><p class="muted" id="b-count"></p><ul class="bank" id="b-list"></ul>`;
  const t=document.getElementById("b-text");let timer;
  t.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{bf.text=t.value;bf.shown=60;renderBank()},150)};
  document.getElementById("b-tier").onchange=e=>{bf.t=e.target.value;bf.shown=60;renderBank()};
  document.getElementById("b-ch").onchange=e=>{bf.ch=e.target.value;bf.s="all";bf.shown=60;const s=document.getElementById("b-s");
    s.innerHTML=seasonOptions(bf.ch,"all","All");s.disabled=bf.ch==="all";renderBank()};
  document.getElementById("b-s").onchange=e=>{bf.s=e.target.value;bf.shown=60;renderBank()};
  document.getElementById("b-src").onchange=e=>{bf.src=e.target.value;bf.shown=60;renderBank()};
  document.getElementById("b-kind").onchange=e=>{bf.kind=e.target.value;bf.shown=60;renderBank()};
  renderBank();
}
const srcKind=u=>u.includes("bulbapedia")?"b":u.includes("pokemon.com")?"p":u.includes("wikipedia")?"w":"f";
function renderBank(){
  const txt=bf.text.trim().toLowerCase();
  const list=Q.filter(q=>(bf.t==="all"||q.t===bf.t)
    &&(bf.ch==="all"||SBY[q.era].ch===bf.ch)
    &&(bf.s==="all"||q.era===bf.s)
    &&(bf.src==="all"||srcKind(q.s)===bf.src)
    &&(bf.kind==="all"||(bf.kind==="who")===(q.kind==="who"))
    &&(!txt||[q.id,q.q,q.a,...q.w,q.e].join(" ").toLowerCase().includes(txt)));
  document.getElementById("b-count").textContent=`Showing ${Math.min(bf.shown,list.length).toLocaleString()} of ${list.length.toLocaleString()} matching questions (${Q.length.toLocaleString()} in total).`;
  document.getElementById("b-list").innerHTML=list.slice(0,bf.shown).map(q=>`<li class="bq">
    <div class="top"><span class="id">${esc(q.id)}</span>${chip(q.t)}${q.kind==="who"?`<span class="chip plain c-who">Who's That Pokémon?</span>`:""}<span class="era">${esc(eraLabel(q.era))}</span></div>
    <p class="qq">${q.clue?"Who's that Pokémon? ":""}${esc(q.q)}</p><p class="ans">✓ ${esc(q.a)}</p><p class="oth">Other options: ${q.w.map(esc).join(" · ")}</p>
    <p class="ex">${esc(q.e)}</p><span class="src">Source: ${srcLink(q.s)}</span></li>`).join("")+
    (list.length>bf.shown?`<li class="more"><button class="btn ghost" id="b-more">Show 60 more</button></li>`:"");
  const m=document.getElementById("b-more");if(m)m.onclick=()=>{bf.shown+=60;renderBank()};
}

// ---- Sync devices: progress lives in this browser, so move it with a copy/paste code ----
function syncKeys(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith("pokecatch"))o[k]=localStorage.getItem(k)}}catch(e){}return o}
function syncView(){
  S=null;document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected","false"));
  const code=btoa(unescape(encodeURIComponent(JSON.stringify({v:1,d:syncKeys()}))));
  app.innerHTML=`<h2>Sync devices</h2>
   <p class="muted">Your results, streaks and Endless stats are saved in this browser only. To move them, copy this code, open Daily Poké Catch on your other device, tap <strong>Sync devices</strong> and paste it under &ldquo;Load progress.&rdquo;</p>
   <textarea class="synccode" id="sync-code" readonly>${code}</textarea>
   <div class="row"><button class="btn" id="sync-copy">Copy code</button><span class="toast" id="sync-t1"></span></div>
   <h2 style="margin-top:22px">Load progress</h2>
   <textarea class="synccode" id="sync-paste" placeholder="Paste a code from your other device"></textarea>
   <p class="muted" style="font-size:14px;margin-bottom:8px">Days you&rsquo;ve already played on this device stay as they are; anything new from the other device is added. Endless keeps whichever stats are further along.</p>
   <div class="row"><button class="btn" id="sync-load">Load progress</button><button class="btn ghost" id="sync-back">Done</button><span class="toast" id="sync-t2"></span></div>`;
  document.getElementById("sync-copy").onclick=()=>{const t=document.getElementById("sync-t1");
    navigator.clipboard.writeText(code).then(()=>t.textContent="Copied").catch(()=>{const el=document.getElementById("sync-code");el.focus();el.select();t.textContent="Selected; press Ctrl/Cmd+C"})};
  document.getElementById("sync-load").onclick=()=>{const t=document.getElementById("sync-t2");
    try{const o=JSON.parse(decodeURIComponent(escape(atob(document.getElementById("sync-paste").value.trim()))));
      if(!o||!o.d)throw 0;let added=0;const PF="pokecatch:",MG={alog:"l",secrets:"u",ach:"u",eggcounts:"m",locker:"m",badgepts:"m",dex:"d",candy:"m"};
      for(const [k,v] of Object.entries(o.d)){if(!k.startsWith("pokecatch"))continue;const cur=localStorage.getItem(k);
        if(k===EKEY){const a=JSON.parse(cur||"{}"),b=JSON.parse(v||"{}");
          const m={best:Math.max(a.best||0,b.best||0),...((b.total||0)>(a.total||0)?{right:b.right||0,total:b.total||0}:{right:a.right||0,total:a.total||0})};
          localStorage.setItem(k,JSON.stringify(m));added++;continue}
        if(k.startsWith(PF)){const tp=k.slice(PF.length);if(tp==="lockerfill"||tp==="dexfill"||tp==="dexfill2"||tp==="lockerfill2"||tp==="collsum")continue;const how=MG[tp];if(how&&cur!==null){let a,b;try{a=JSON.parse(cur);b=JSON.parse(v)}catch(e){continue}let m;if(how==="l"){m=Object.assign({},a||{});for(const d in (b||{})){const have=new Set(m[d]||[]);m[d]=[...(m[d]||[]),...(b[d]||[]).filter(x=>!have.has(x))]}}else if(how==="u")m=[...new Set([...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])])];else{m=Object.assign({},a||{});for(const x in (b||{})){const p=m[x],q=b[x];if(how==="m")m[x]=Math.max(+p||0,+q||0);else m[x]=Array.isArray(p)&&Array.isArray(q)?[Math.max(p[0]||0,q[0]||0),Math.max(p[1]||0,q[1]||0),Math.max(p[2]||0,q[2]||0),[p[3],q[3]].filter(Boolean).sort()[0]||""]:(p||q)}}const js=JSON.stringify(m);if(js!==cur){localStorage.setItem(k,js);added++}continue}}if(cur===null){localStorage.setItem(k,v);added++}}
      if(added){localStorage.removeItem(PF+"lockerfill2");localStorage.removeItem(PF+"dexfill2");t.textContent="Progress loaded, refreshing…";setTimeout(()=>location.reload(),900)}else t.textContent="Nothing new to add";
    }catch(e){t.textContent="That code didn't work"}};
  document.getElementById("sync-back").onclick=()=>setView(view||"main");
  window.scrollTo({top:0});
}
document.getElementById("syncBtn").onclick=syncView;
setView("main");
