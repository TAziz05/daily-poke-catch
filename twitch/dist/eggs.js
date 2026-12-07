if(typeof Element!=="undefined"&&Element.prototype.animate){
/* Achievements: milestones worked out from saved play, plus hidden secrets with a counter for each. */
function makeAch(C){
  const CK=C.pfx+":eggcounts",SK=C.pfx+":secrets",AK=C.pfx+":ach";
  let counts={},found=new Set(),seen=new Set();
  const SETS=["main","e","m","h","x"],perfect=v=>v&&v.marks&&v.marks.length&&v.marks.every(Boolean);
  function stats(){const days={};
    try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),m=k&&k.match(C.dayRe);if(!m)continue;const v=store.get(k);if(v&&v.marks)(days[m[1]]=days[m[1]]||{})[m[2]]=v}}catch(e){}
    const list=Object.values(days),sets=list.flatMap(d=>Object.values(d));
    return {days:list.length,mains:list.filter(d=>d.main).length,
      perfectMain:list.some(d=>perfect(d.main))?1:0,fullDay:list.some(d=>SETS.every(k=>d[k]))?1:0,perfectDay:list.some(d=>SETS.every(k=>perfect(d[k])))?1:0,
      topRight:sets.reduce((a,v)=>a+(v.ids||[]).filter((id,i)=>v.marks[i]&&QBYID[id]&&QBYID[id].t==="x").length,0),
      best:eStats().best,secrets:found.size,...(store.get("pokecatch:collsum")||{}),...(store.get("pokecatch:climb")||{}),streak:(()=>{const ds=Object.keys(days).filter(d=>days[d].main).sort();let b=0,r=0;ds.forEach((d,i)=>{r=i&&Math.round((Date.parse(d)-Date.parse(ds[i-1]))/864e5)===1?r+1:1;b=Math.max(b,r)});return b})()}}
  const prog=(m,st)=>{const [c,g]=m[3](st);return [Math.min(c,g),g]};
  const earned=st=>C.miles.filter(m=>{const [c,g]=prog(m,st);return c>=g}).map(m=>m[0]);
  // Unlocked achievements are kept in <pfx>:ach forever, so adding questions or seasons never takes one away.
  // Read saved state (again after the Discord Activity merges in progress from other devices).
  function load(){counts=Object.assign({},store.get(CK)||{});found=new Set((store.get(SK)||[]).filter(id=>C.eggs.some(e=>e[0]===id)));
    let s=store.get(AK);if(!Array.isArray(s)){s=earned(stats());store.set(AK,s)}seen=new Set(s)}
  load();
  function check(){const st=stats();for(const id of earned(st))if(!seen.has(id)){seen.add(id);store.set(AK,[...seen]);const m=C.miles.find(x=>x[0]===id);C.notify("Achievement unlocked",`${m[1]}: ${m[2]}`)}refresh()}
  function secret(id){counts[id]=(counts[id]||0)+1;store.set(CK,counts);
    if(!found.has(id)){found.add(id);store.set(SK,[...found]);const e=C.eggs.find(x=>x[0]===id);C.notify("Secret achievement",`${e[1]}: ${e[2]}`);check()}else refresh()}
  const times=n=>n===1?"Done once":`Done ${n.toLocaleString()} times`;
  function render(){
    const st=stats(),done=[...new Set([...earned(st),...seen])].filter(id=>C.miles.some(m=>m[0]===id)),total=C.miles.length+C.eggs.length,have=done.length+found.size,pct=Math.round(100*have/total);
    app.innerHTML=`<div id="ach-root"><h2>Achievements</h2><p class="muted">${have} of ${total} unlocked. Milestones come from playing; secrets stay hidden until you find them.</p>
     <div class="ach-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>${window.YS?YS.mineHTML():""}
     <h3 class="ach-h">Milestones</h3><ul class="ach-list">${C.miles.map(m=>{const [c,g]=prog(m,st),ok=c>=g||seen.has(m[0]);
       return `<li class="${ok?"":"no"}">${C.medal(ok,"mile",m[0])}<div class="ach-txt"><b>${m[1]}</b><span>${m[2]}</span>${!ok&&g>1?`<div class="ach-mini"><span style="width:${100*c/g}%"></span></div><span class="ach-n">${c.toLocaleString()}/${g.toLocaleString()}</span>`:""}</div></li>`}).join("")}</ul>
     <h3 class="ach-h">Secrets <small>${found.size}/${C.eggs.length}</small></h3><ul class="ach-list">${C.eggs.map(([id,n,d,h])=>found.has(id)
       ?`<li>${C.medal(true,"secret")}<div class="ach-txt"><b>${n}</b><span>${d}</span><span class="ach-n">${times(counts[id]||1)}</span></div></li>`
       :`<li class="no">${C.medal(false,"secret")}<div class="ach-txt"><b>Secret achievement</b><span>Find it to reveal it.</span><details><summary>Show hint</summary><span>${h}</span></details></div></li>`).join("")}</ul></div>`}
  const tab=document.createElement("button");tab.className="tab";tab.setAttribute("role","tab");tab.id="tab-ach";tab.dataset.v="ach";tab.textContent="Achievements";
  document.querySelector(".tabs").appendChild(tab);
  tab.onclick=()=>{S=null;document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected",String(b===tab)));render();scrollTo({top:0})};
  function refresh(){if(document.getElementById("ach-root"))render()}
  const _r=results;results=function(f){_r(f);if(f)check()};
  const _ee=endlessAnswer;endlessAnswer=function(b){_ee(b);check()};
  return {secret,check,has:id=>found.has(id),reload(){load();refresh()}};
}

const R=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const EGGS=[
 ["grass","Wild Encounter","Caught something hiding in the tall grass","Walk through the tall grass. Tap it."],
 ["shiny","Shiny Hunter","Spotted a shiny wild question","Some wild ones sparkle and come in gold. Very rare."],
 ["moon","Stargazer","Spotted a shooting star","Look up at the night sky."],
 ["retro","Retro Mode","Switched to the old four-shade screen","An old cheat code, or hold the date for a couple of seconds."],
 ["evolve","Evolution","Watched the emblem evolve","Something in the header spins. Tap it until it changes."],
 ["owl","Night Owl","Finished the Daily Catch after midnight","Trainers who play after midnight see things others don't."],
 ["fullmoon","Full Moon","Saw a shadow cross the full moon","Once a month, look up at the full moon."],
 ["sunny","Sunny Day","Made the sunlight harsh","Look up while the sun is out."],
 ["bird","Early Bird","Finished the Daily Catch at dawn","The early trainer catches the question. Play as the sun comes up."],
 ["berries","Berry Picker","Shook berries out of a bush","Something in the grass is worth shaking."],
 ["birds","Bird Watcher","Startled a flock of birds","Look up during the day."],
 ["rain","Rain Dance","Made it rain","Tap the open sky like you're calling the weather."],
 ["cap","Lost and Found","Found a lost cap in the grass","Keep an eye on the grass during the day."],
 ["fireflies","Firefly Night","Woke up the fireflies","Little lights drift over the grass at night."],
 ["meteor","Meteor Watcher","Caught three falling stars in a meteor shower","A few nights a year, the sky rains stars."],
 ["eclipse","Eclipse Chaser","Tapped the sun or moon during an eclipse","On a real eclipse day, tap whatever goes dark."],
 ["first","First Catch","Finished a Daily Catch sooner after midnight than anyone else","Be the quickest trainer after your own midnight. It's decided the next day."]];
let queue=[];
/* dialog-box messages, typed out, tap to continue */
let dEl=null,dTimer;
function say(title,text,extra=""){queue.unshift([title,text,extra]);if(dEl){dEl.remove();dEl=null}next()}
function next(){clearTimeout(dTimer);const m=queue.shift();if(!m)return;
  const d=document.createElement("div");d.className="egg-dlg";d.setAttribute("role","status");
  d.innerHTML=`<b>${esc(m[0])}</b><p><span class="sr">${esc(m[1])}</span><span aria-hidden="true"></span></p>${m[2]}<span class="arrow"></span>`;document.body.appendChild(d);dEl=d;
  const vis=d.querySelector("p span[aria-hidden]");let i=0,tm=null;
  const finish=()=>{clearInterval(tm);tm=null;vis.textContent=m[1]};
  if(R)finish();else tm=setInterval(()=>{vis.textContent=m[1].slice(0,++i);if(i%2===0)window.SND&&SND.play("type");if(i>=m[1].length)finish()},22);
  const close=()=>{if(dEl!==d)return;d.classList.add("out");setTimeout(()=>d.remove(),200);dEl=null;next()};
  d.onclick=e=>{if(e.target.closest("a"))return;if(tm)finish();else close()};dTimer=setTimeout(close,9000)}
const fact=()=>{const pool=Q.filter(q=>(q.t==="e"||q.t==="m")&&!q.clue&&q.q.length<120&&!/these|this one/i.test(q.q)),q=pool[Math.random()*pool.length|0];window.__lastFact=q;
  return [`${q.q} ${q.a}.`,`<span class="src">${srcLink(q.s)}</span>`]};
const playing=()=>!!app.querySelector(".opt");

const BTYPE=id=>/^(first|party|perfect|master)$/.test(id)?"poke":/^d\d/.test(id)?"great":/^w\d/.test(id)?"timer":/^s\d/.test(id)?"quick":id==="mball"?"master":id==="badges"?"luxury":id==="hunter"?"dusk":"ultra";
const medal=(on,kind,id)=>on?ball(kind==="secret"?"premier":BTYPE(id)):`<svg width="32" height="32" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="#efe8d8" stroke="#b9b2a0" stroke-width="1.6" stroke-dasharray="2.4 1.6"/>${kind==="secret"?`<text x="10" y="13.6" text-anchor="middle" font-size="10" font-weight="700" fill="#9a937f">?</text>`:`<path d="M7.5 9.5v-2a2.5 2.5 0 0 1 5 0v2M7 9.5h6v4.5H7z" fill="none" stroke="#9a937f" stroke-width="1.3"/>`}</svg>`;
const ACH=makeAch({pfx:"pokecatch",dayRe:/^pokecatch1:(\d{4}-\d{2}-\d{2}):(main|e|m|h|x)$/,eggs:EGGS,medal,
  notify:(t,txt)=>{queue.push([t+"!",txt,""]);if(!dEl)next();const sec=t.startsWith("Secret");setTimeout(()=>window.SND&&SND.play(sec?"secret":"achievement"),sec?700:0)},
  miles:[
   ["first","First Catch","Finish a Daily Catch",s=>[s.mains,1]],
   ["party","Full Party","Play all five daily sets in one day",s=>[s.fullDay,1]],
   ["perfect","Perfect Catch","Get a perfect Daily Catch",s=>[s.perfectMain,1]],
   ["master","Pokémon Master","Go 25/25 in one day",s=>[s.perfectDay,1]],
   ["d3","Trainer","Play on 3 different days",s=>[s.days,3]],
   ["d7","Ace Trainer","Play on 7 different days",s=>[s.days,7]],
   ["d30","Champion","Play on 30 different days",s=>[s.days,30]],
   ["mball","Master Ball Pro","Answer 10 Impossible questions right in daily sets",s=>[s.topRight,10]],
   ["s10","On a Roll","Reach a 10-question streak in Endless",s=>[s.best,10]],
   ["s25","Unstoppable","Reach a 25-question streak in Endless",s=>[s.best,25]],
   ["w7","Steady Trainer","Play the Daily Catch 7 days in a row",s=>[s.streak,7]],
   ["w30","Dedicated Trainer","Play the Daily Catch 30 days in a row",s=>[s.streak,30]],
   ["dex100","Rookie Researcher","Catch 100 different Pokémon",s=>[s.caught||0,100]],
   ["dex500","Field Researcher","Catch 500 different Pokémon",s=>[s.caught||0,500]],
   ["region","Regional Researcher","Catch every Pokémon from one region",s=>[s.regionDone||0,1]],
   ["regionm","Regional Master","Master every Pokémon from one region",s=>[s.regionMaster||0,1]],
   ["badges","Full Badge Case","Earn all 8 badges",s=>[s.badges||0,8]],
   ["dexall","Gotta Catch 'Em All","Catch every Pokémon in the Pokédex",s=>[s.caught||0,s.total||1025]],
   ["cr1","Champion","Become Champion on Champion Road",s=>[s.clWins||0,1]],
   ["cr5","Reigning Champion","Win Champion Road 5 times",s=>[s.clWins||0,5]],
   ["crflaw","Flawless Champion","Win Champion Road without a single miss",s=>[s.clFlawless||0,1]],
   ["crnoitem","No Items Needed","Win Champion Road without using any items",s=>[s.clNoItems||0,1]],
   ["crbadge","Badge Collector","Earn 8 Gym badges on Champion Road",s=>[s.clBadges||0,8]],
   ["hunter","Secret Hunter","Find every secret",s=>[s.secrets,EGGS.length]]]});
window.gameAch=ACH;
const secret=id=>ACH.secret(id);

/* the game's own wild-question mascot, small */
const MAP=["......kkkk......",".....kbbbbk.....","..k.kbbbbbbk.k..",".kbkbbbbbbbbkbk.",".kbbbwwbbwwbbbk.","..kbbwkbbwkbbk..",".kbbbbbbbbbbbbk.",".kbbbbwwwwbbbbk.","kbbbbwwbbwwbbbbk","kbbbbbbbbwwbbbbk","kbbbbbbbwwbbbbbk",".kbbbbbbbbbbbbk.",".kbbbbbwwbbbbbk.","..kbbbbbbbbbbk..","...kkbbkkbbkk...","....kk..kk......"];
const sprite=(body,eye="#fffdf3",ear)=>`<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${MAP.map((r,y)=>[...r].map((c,x)=>c==="."?"":`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c==="k"?"#1b1d33":c==="b"?(ear&&y<=4&&(x<=3||x>=12)?ear:body):eye}"/>`).join("")).join("")}</svg>`;
function sparkle(x,y,n=6){if(R)return;for(let k=0;k<n;k++){const s=document.createElement("span");s.className="egg-spark";s.style.left=x+"px";s.style.top=y+"px";document.body.appendChild(s);
  const a=Math.random()*6.28,r=24+Math.random()*30;s.animate([{transform:"translate(-50%,-50%) scale(.2)",opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*r}px),calc(-50% + ${Math.sin(a)*r}px)) scale(1)`,opacity:0}],{duration:700,delay:k*60,fill:"backwards"}).onfinish=()=>s.remove()}}

/* 1 + 2. tall grass: rustle, wild encounters, shinies */
let mon=null;
function rustle(x){window.SND&&SND.play("rustle");const y=innerHeight-60;if(!R)for(let k=0;k<5;k++){const l=document.createElement("span");l.className="egg-leaf";l.style.left=(x-10+Math.random()*20)+"px";l.style.top=y+"px";document.body.appendChild(l);
  l.animate([{transform:"translate(0,0) rotate(0)"},{transform:`translate(${(Math.random()-.5)*60}px,${-30-Math.random()*40}px) rotate(${Math.random()*360}deg)`,opacity:0}],{duration:600}).onfinish=()=>l.remove()}}
function encounter(x){
  if(mon)return;const shiny=Math.random()<1/24;
  const b=document.createElement("button");b.type="button";b.className="egg-mon";b.setAttribute("aria-label",shiny?"A shiny wild question. Tap to catch":"A wild question. Tap to catch");
  b.innerHTML=sprite(shiny?"#e0a92a":"#5b8f5a");b.style.left=Math.max(4,Math.min(innerWidth-52,x-23))+"px";document.body.appendChild(b);mon=b;window.SND&&SND.play(shiny?"shiny":"wild");
  const dir=x<innerWidth/2?1:-1,dist=dir*(innerWidth*.5);
  if(shiny)setTimeout(()=>{const r=b.getBoundingClientRect();sparkle(r.left+23,r.top+20,8)},250);
  const run=b.animate(R?[{opacity:1},{opacity:1}]:[{transform:"translate(0,40px)"},{transform:"translate(0,0)",offset:.08},...Array.from({length:10},(_,k)=>({transform:`translate(${dist*(k+1)/10}px,${k%2?0:-10}px)`,offset:.12+.088*(k+1)}))],{duration:7000,easing:"steps(24)",fill:"forwards"});
  run.onfinish=()=>hideInGrass(b);setTimeout(()=>{if(b.isConnected&&!b.disabled)hideInGrass(b)},R?6900:6600);  // duck into the grass just before the walk ends
  b.onclick=()=>{run.pause();b.disabled=true;window.SND&&SND.play("throw");const r=b.getBoundingClientRect();
    const o=document.createElement("span");o.style.cssText=`position:fixed;left:${r.left+11}px;top:${r.top+11}px;width:24px;height:24px;z-index:991;pointer-events:none`;o.innerHTML=orb(shiny?"x":"e",24);
    if(!R){b.animate([{transform:getComputedStyle(b).transform+" scale(1)",filter:"brightness(1)"},{transform:getComputedStyle(b).transform+" scale(0)",filter:"brightness(3)"}],{duration:300,fill:"forwards"});
      setTimeout(()=>{[0,380,760].forEach(d=>setTimeout(()=>window.SND&&SND.play("wobble"),d));document.body.appendChild(o);o.animate([{transform:"rotate(0)"},{transform:"rotate(-24deg)"},{transform:"rotate(24deg)"},{transform:"rotate(0)"}],{duration:380,iterations:3}).onfinish=()=>{sparkle(r.left+23,r.top+23,4);setTimeout(()=>o.remove(),300)}},300)}
    setTimeout(()=>{window.SND&&SND.play("correct");b.remove();if(mon===b)mon=null;const [t,src]=fact();
      say(shiny?"Gotcha! A shiny!":"Gotcha!",`${shiny?"The shiny":"The wild"} question had a fact: ${t}`,src);secret("grass");if(shiny)secret("shiny");const fq=window.__lastFact;setTimeout(()=>window.__dex&&window.__dex.collect(fq,shiny),1200)},R?0:1600)};
}
/* occasional wanderer when you're not mid-question */
function wander(){if(!playing()&&!document.hidden)encounter(Math.random()<.5?20:innerWidth-20);setTimeout(wander,100000+Math.random()*60000)}
setTimeout(wander,30000);

/* no wild questions in the grass during a game: one that's running away is cleared when a question starts */
function hideMon(){if(mon&&!mon.disabled)hideInGrass(mon)}
// a wild question that wasn't caught ducks back into the tall grass
function hideInGrass(b){if(!b.isConnected)return;b.disabled=true;const r=b.getBoundingClientRect();rustle(r.left+r.width/2);
  b.getAnimations().forEach(x=>{try{if(x.commitStyles)x.commitStyles();x.cancel()}catch(e){}});   // stop walking where it stands, then duck down from there
  if(!R)b.animate([{transform:"translateY(0)"},{transform:"translateY(-6px)",offset:.3},{transform:"translateY(46px)"}],{duration:420,easing:"steps(6)",fill:"forwards",composite:"add"});
  const a=b.animate([{opacity:1},{opacity:1,offset:.4},{opacity:0}],{duration:R?10:420,fill:"forwards"});
  a.onfinish=()=>{b.remove();if(mon===b)mon=null}}

/* shiny foe in battles, 1 in 64 */
const _q2=question;
question=function(){_q2();hideMon();if(Math.random()<1/64)setTimeout(shinyFoe,R?0:1500)};
const _eq2=endlessQ;endlessQ=function(){_eq2();hideMon();if(Math.random()<1/64)setTimeout(shinyFoe,R?0:600)};
function shinyFoe(){const f=document.getElementById("pk-foe");if(!f)return;window.SND&&SND.play("shiny");
  f.querySelectorAll("rect").forEach(r=>{const c=r.getAttribute("fill");if(c==="#4a4f86")r.setAttribute("fill","#e0a92a");else if(c==="#6a70b0")r.setAttribute("fill","#ffe27a")});
  const r=f.getBoundingClientRect();sparkle(r.left+r.width/2,r.top+r.height/2,10);
  const nm=app.querySelector(".pk-box.e .nm span");if(nm)nm.textContent+=" ★";secret("shiny")}

/* background taps: grass and moon */
document.addEventListener("click",e=>{
  if(e.target.closest("button,a,input,select,textarea,label,.panel,.tabs,.egg-dlg,.emblem,#date"))return;
  const moon=document.querySelector(".pk-moon").getBoundingClientRect();
  if((!window.SKY||SKY.isNight())&&e.clientX>=moon.left-10&&e.clientX<=moon.right+10&&e.clientY>=moon.top-10&&e.clientY<=moon.bottom+10){shootingStar();return}
  if(e.clientY>innerHeight-96){rustle(e.clientX);if(!playing()&&(Math.random()<.18||!ACH.has("grass")&&Math.random()<.5))setTimeout(()=>encounter(e.clientX),250)}
});

/* 3. shooting star */
function shootingStar(){window.SND&&SND.play("star");const s=document.createElement("div");s.className="egg-star";const y=20+Math.random()*innerHeight*.25;s.style.top=y+"px";s.style.left="-140px";document.body.appendChild(s);
  s.animate([{transform:"translate(0,0) rotate(12deg)",opacity:0},{opacity:1,offset:.15},{transform:`translate(${innerWidth+280}px,${innerWidth*.22}px) rotate(12deg)`,opacity:0}],{duration:R?10:1100,easing:"ease-in"}).onfinish=()=>s.remove();
  setTimeout(()=>{say("Stargazer",`You spotted a shooting star streaking past the ${document.querySelector(".pk-moon").dataset.phase||"bright"} moon.`);secret("moon")},R?0:900)}

/* 4. retro mode: Konami code or hold the date */
function retro(){const on=document.body.classList.toggle("pk-retro");window.SND&&(SND.retro(on),SND.play(on?"retro":"colour"));say("Retro mode",on?"The screen switched to four shades of green. Do it again to switch back.":"Colour is back on.");if(on)secret("retro")}
const CODE=["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];let keys=[];
addEventListener("keydown",e=>{keys.push(e.key.length===1?e.key.toLowerCase():e.key);keys=keys.slice(-CODE.length);if(keys.join()===CODE.join()){keys=[];retro()}});
const date=document.getElementById("date");let holdT;date.style.userSelect="none";date.style.webkitUserSelect="none";
date.style.webkitTouchCallout="none";
const holdGo=()=>{clearTimeout(holdT);holdT=setTimeout(retro,1500)},holdStop=()=>clearTimeout(holdT);
date.addEventListener("touchstart",holdGo,{passive:true});["touchend","touchcancel"].forEach(ev=>date.addEventListener(ev,holdStop));
date.addEventListener("mousedown",holdGo);["mouseup","mouseleave"].forEach(ev=>date.addEventListener(ev,holdStop));
date.addEventListener("contextmenu",e=>e.preventDefault());

/* 5. evolving emblem */
const em=document.querySelector(".emblem");let taps=0,tapT,evolving=false;
em.addEventListener("click",()=>{if(evolving||em.classList.contains("evolved"))return;clearTimeout(tapT);tapT=setTimeout(()=>taps=0,2500);
  if(!R)em.animate([{transform:"scale(1)"},{transform:"scale(1.15)"},{transform:"scale(1)"}],{duration:200});
  if(++taps<5){window.SND&&SND.play("spin");return}evolving=true;window.SND&&SND.play("evolve");em.classList.add("fast");say("What?","The emblem is evolving!");
  if(!R)em.animate(Array.from({length:12},(_,k)=>({filter:k%2?"brightness(3)":"brightness(1)"})),{duration:2200});
  setTimeout(()=>{em.classList.remove("fast");em.classList.add("evolved");const r=em.getBoundingClientRect();sparkle(r.left+r.width/2,r.top+r.height/2,10);
    say("Congratulations!","Your emblem evolved into a glowing emblem! It stays that way until you reload.");secret("evolve");evolving=false},R?0:2300)});
/* >>> stats and new secrets */
/* ===== Your Daily stats (from this device), and how everyone did today (anonymous, from the game's server) ===== */
const YS=(()=>{
  const DAYRE=new RegExp("^pokecatch1:(\\d{4}-\\d{2}-\\d{2}):main$"),API=location.hostname.endsWith("discordsays.com")?"":"https://daily-poke-catch-bot.towfiq-aziz11.workers.dev";
  const t=d=>Date.parse(d+"T12:00:00Z"),gap=(a,b)=>Math.round((t(b)-t(a))/864e5);
  function mine(){const days=[];
    try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),m=k&&k.match(DAYRE);if(!m)continue;const v=store.get(k);if(v&&Array.isArray(v.marks)&&v.marks.length)days.push({d:m[1],s:v.marks.filter(Boolean).length,n:v.marks.length})}}catch(e){}
    days.sort((a,b)=>a.d<b.d?-1:1);
    let best=0,run=0;days.forEach((x,i)=>{run=i&&gap(days[i-1].d,x.d)===1?run+1:1;best=Math.max(best,run)});
    let cur=0;const last=days[days.length-1];
    if(last&&gap(last.d,dayKey)<=1){cur=1;for(let i=days.length-1;i>0&&gap(days[i-1].d,days[i].d)===1;i--)cur++}
    const dist=[0,0,0,0,0,0];days.forEach(x=>{if(x.n===5)dist[x.s]++});
    let full=0;try{const sets=["main","e","m","h","x"];for(const x of days)if(sets.every(k=>{const v=store.get(`pokecatch1:${x.d}:${k}`);return v&&v.marks&&v.marks.length&&v.marks.every(Boolean)}))full++}catch(e){}
    return {played:days.length,perfect:dist[5],full,cur,best,dist,today:(days.find(x=>x.d===dayKey)||{}).s};
  }
  const bars=(dist,hi,unit)=>{const max=Math.max(1,...dist);return `<div class="ys-dist">${[5,4,3,2,1,0].map(s=>`<div class="ys-row${s===hi?" hi":""}"><span class="ys-l">${s}/5</span><span class="ys-b"><i style="width:${Math.max(dist[s]?6:0,100*dist[s]/max)}%"></i></span><span class="ys-c">${dist[s]}${unit}</span></div>`).join("")}</div>`};
  function mineHTML(){const m=mine();if(!m.played)return `<section class="ys"><h3>Your Daily Catch stats</h3><p class="ys-note">Finish today's Daily Catch to start your stats.</p></section>`;
    return `<section class="ys"><h3>Your Daily Catch stats</h3>
     <div class="ys-grid"><div><b>${m.played}</b><span>Played</span></div><div><b>${m.perfect}</b><span>Perfect 5/5</span></div><div><b>${m.cur}</b><span>Current streak</span></div><div><b>${m.best}</b><span>Best streak</span></div></div>
     ${bars(m.dist,m.today,"")}${m.full?`<p class="ys-note">Perfect 25/25 days: <b>${m.full}</b></p>`:""}</section>`}
  // a random ID for this device, so its result counts once; nothing else about the player is sent
  const dev=()=>{let v=store.get("pokecatch:dev");if(typeof v!=="string"||!/^[a-z0-9]{24}$/.test(v)){v=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>"abcdefghijklmnopqrstuvwxyz0123456789"[b%36]).join("");store.set("pokecatch:dev",v)}return v};
  async function everyone(post){
    try{const opt=post?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({dev:dev(),day:dayKey,mins:(d=>d.getHours()*60+d.getMinutes())(new Date()),ids:S.qs.map(q=>q.id),marks:S.marks})}:{};
      const r=await fetch(API+(post?"/stats/result":"/stats/daily?day="+dayKey),opt);return r.ok?await r.json():null}catch(e){return null}}
  function everyoneHTML(g,score){
    if(!g)return "";
    if(!g.dist)return `<section class="gs"><h3>How everyone did today</h3><p class="ys-note">Everyone's results show up once ${g.min} players have finished today's Daily Catch (${g.n} so far). Check back later!</p></section>`;
    const lower=g.dist.slice(0,score).reduce((a,b)=>a+b,0),same=Math.round(100*g.dist[score]/g.n);
    const line=score===5?`You're one of the <b>${same}%</b> who got a perfect 5/5.`:score===0?`Tough one! <b>${same}%</b> of players also got 0/5.`:`You did better than <b>${Math.round(100*lower/g.n)}%</b> of players.`;
    return `<section class="gs"><h3>How everyone did today</h3><p>${line} <span class="ys-note">${g.n} players</span></p>${bars(g.dist,score,"")}</section>`}
  async function addToResults(fresh){
    if(!S||S.mode!=="main"||!S.qs||S.marks.length<S.qs.length)return;
    const score=S.marks.filter(Boolean).length,box=document.createElement("div");box.className="ys-wrap";box.innerHTML=mineHTML()+`<div class="gs-slot"></div>`;app.appendChild(box);
    const g=await everyone(!!fresh&&!window.catchDone);if(!box.isConnected||!g)return;
    box.querySelector(".gs-slot").innerHTML=everyoneHTML(g,score);
    if(g.q)app.querySelectorAll(".recap li").forEach((li,i)=>{const tx=li.lastElementChild||li;if(g.q[i]!=null&&!li.querySelector(".gs-pct"))tx.insertAdjacentHTML("beforeend",`<span class="gs-pct">${g.q[i]}% of players got this</span>`)})}
  const css=document.createElement("style");css.textContent=`
.ys-wrap{margin-top:18px;display:grid;gap:14px}
.ys,.gs{background:var(--ys-bg);border:var(--ys-border);border-radius:var(--ys-r);padding:14px 16px;color:var(--ys-ink)}
.ys h3,.gs h3{margin:0 0 10px;font:var(--ys-h)}
.ys p,.gs p{margin:0 0 8px}
.ys-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center;margin-bottom:10px}
.ys-grid b{display:block;font:var(--ys-num)}.ys-grid span{font-size:12px;opacity:.75}
.ys-dist{display:grid;gap:4px}
.ys-row{display:grid;grid-template-columns:34px 1fr 30px;align-items:center;gap:8px;font-size:13px}
.ys-b{height:16px;background:var(--ys-track);border-radius:4px;overflow:hidden}.ys-b i{display:block;height:100%;background:var(--ys-bar);border-radius:4px}
.ys-row.hi .ys-b i{background:var(--ys-acc)}.ys-row.hi .ys-l{font-weight:800}
.ys-c{text-align:right;opacity:.8}.ys-note{font-size:13px;opacity:.75}
.gs-pct{display:block;font-size:12px;opacity:.7;margin-top:2px}
@media (max-width:420px){.ys-grid b{font-size:22px}}`;document.head.appendChild(css);
  return {mine,mineHTML,addToResults};
})();
window.YS=YS;
const _rys=results;results=function(fresh){_rys.apply(this,arguments);YS.addToResults(fresh);
  // Night Owl: finish the daily set between midnight and 4 am
  // (uses the sky clock, which is the real time in the game; the preview's time bar can move it for testing)
  if(fresh&&S&&S.mode==="main"){const d=new Date(),h=window.SKY?SKY.now().hour:d.getHours()+d.getMinutes()/60;
    if(h<4)setTimeout(()=>secret("owl"),1200);
    // Early Bird: finish the daily set at dawn, from an hour before sunrise to an hour after
    else if(window.SKY){const st=SKY.sunTimes(d);if(h>=st.rise-1&&h<=st.rise+1)setTimeout(()=>secret("bird"),1200)}}};
// the real moon phase (0 = new, 0.5 = full); a full moon is within about a day of 0.5
const moonPhase=()=>{const syn=29.530588853,ref=Date.UTC(2000,0,6,18,14)/864e5;return((((Date.now()/864e5-ref)%syn)+syn)%syn)/syn};
const fullMoon=()=>window.__fullMoon===true||Math.abs(moonPhase()-.5)<.034;
/* ===== Sky events on their real dates: eclipses, blood moons, supermoons, blue moons and meteor showers =====
   Dates and times are UTC. Eclipses: NASA's eclipse tables (a few times rounded). Supermoons: Fred Espenak's table via EarthSky.
   Everyone sees an event on its day, wherever they are; solar ones in the daytime, lunar ones at night. */
const EV=(()=>{
  const SOLAR={"2027-02-06T16:00":"annular","2027-08-02T10:07":"total","2028-01-26T15:08":"annular","2028-07-22T02:56":"total","2029-01-14T17:13":"partial",
    "2029-06-12T04:06":"partial","2029-07-11T15:37":"partial","2029-12-05T15:03":"partial","2030-06-01T06:29":"annular","2030-11-25T06:51":"total"};
  const LUNAR={"2027-02-20T23:13":"penumbral","2027-07-18T16:03":"penumbral","2027-08-17T07:14":"penumbral","2028-01-12T04:14":"partial","2028-07-06T18:20":"partial",
    "2028-12-31T16:53":"total","2029-06-26T03:23":"total","2029-12-20T22:43":"total","2030-06-15T18:34":"partial","2030-12-09T22:28":"penumbral"};
  const SUPER=["2026-11-24","2026-12-24","2027-01-22","2027-02-20","2028-01-12","2028-02-10","2028-03-11","2029-02-28","2029-03-30","2029-04-28","2029-10-07","2030-06-15"];
  const BLUE=["2027-05-20","2028-12-31"];
  const SHOWERS=[["Quadrantids",1,3],["Lyrids",4,22],["Eta Aquariids",5,5],["Perseids",8,12],["Orionids",10,21],["Leonids",11,17],["Geminids",12,14]];
  const near=(map,now,win)=>{for(const k in map)if(Math.abs(now-Date.parse(k+":00Z"))<win)return map[k];return null};
  const nearDay=(list,now)=>list.some(d=>Math.abs(now-Date.parse(d+"T12:00:00Z"))<36*36e5);
  // window.__skyEvent lets the preview page try an event: {solar:"total"}, {lunar:"total"}, {supermoon:true}, {blue:true}, {shower:"Geminids"}
  function today(){const now=Date.now(),f=window.__skyEvent||{},d=new Date();
    let shower=f.shower||null;
    if(!f.shower&&!("shower" in f))for(const [n,m,dd] of SHOWERS){const p=new Date(d.getFullYear(),m-1,dd);if(d>=p-864e5&&d<+p+2*864e5){shower=n;break}}
    return {solar:"solar" in f?f.solar:near(SOLAR,now,14*36e5),lunar:"lunar" in f?f.lunar:near(LUNAR,now,14*36e5),
      supermoon:"supermoon" in f?f.supermoon:nearDay(SUPER,now),blue:"blue" in f?f.blue:nearDay(BLUE,now),shower}}
  let C=null,meteorT=0,caught=0;
  function init(cfg){C=cfg;
    const css=document.createElement("style");css.textContent=`
${C.moon}>.ev-shade{position:absolute;inset:0;border-radius:50%;pointer-events:none;opacity:0;transition:opacity 2s;background:radial-gradient(circle at 26% 36%,rgba(70,12,6,.9) 0 48%,rgba(70,12,6,.4) 52%,transparent 56%)}
html.ev-lunar-partial ${C.moon}>.ev-shade{opacity:1}
html.ev-lunar-total ${C.moon}>.ev-shade{opacity:.9;background:radial-gradient(circle at 42% 38%,#e06a3a,#9a2614 55%,#5e1209 72%,transparent 74%)}
html.ev-lunar-total ${C.moon}{filter:sepia(1) saturate(5) hue-rotate(-28deg) brightness(.72) drop-shadow(0 0 18px rgba(255,80,40,.6)) drop-shadow(0 0 40px rgba(255,60,30,.3))!important}
html.ev-lunar-penumbral ${C.moon}{filter:brightness(.72) sepia(.4) drop-shadow(0 0 10px rgba(255,200,170,.25))!important}
html.ev-super ${C.moon}{scale:1.3}
html.ev-blue ${C.moon}{filter:saturate(.5) hue-rotate(185deg) brightness(1.08) drop-shadow(0 0 16px rgba(140,190,255,.7)) drop-shadow(0 0 40px rgba(120,170,255,.35))!important}
${C.sun}>.ev-disc{position:absolute;left:50%;top:50%;width:${C.disc}px;height:${C.disc}px;margin:${-C.disc/2}px 0 0 ${-C.disc/2}px;border-radius:50%;background:#0b0f24;opacity:0;transition:opacity 2s,transform 2s;pointer-events:none}
html.ev-solar-total ${C.sun}>.ev-disc{opacity:1;box-shadow:0 0 0 2px rgba(255,255,240,.9),0 0 26px 8px rgba(255,250,225,.75),0 0 70px 24px rgba(220,230,255,.35)}
html.ev-solar-annular ${C.sun}>.ev-disc{opacity:1;transform:scale(.82);box-shadow:0 0 0 ${Math.round(C.disc*.09)}px #ffd56a,0 0 24px 10px rgba(255,170,60,.6)}
html.ev-solar-partial ${C.sun}>.ev-disc{opacity:.96;transform:translate(34%,-22%)}
.ev-dim{position:absolute;inset:0;pointer-events:none;background:#080a28;opacity:0;transition:opacity 3s}
html.ev-solar-total .ev-dim{opacity:.5}html.ev-solar-annular .ev-dim{opacity:.18}html.ev-solar-partial .ev-dim{opacity:.1}
.ev-aurora{position:absolute;left:-15%;right:-15%;top:-4vh;height:58vh;pointer-events:none;opacity:calc((var(--night,0) - .55)*2.2);mix-blend-mode:screen}
.ev-aurora>b{position:absolute;inset:0;filter:blur(16px);animation:evAwave 150s ease-in-out infinite}
.ev-aurora i{position:absolute;top:0;height:100%;width:var(--w);left:var(--l);border-radius:45% 45% 50% 50%/30% 30% 70% 70%;transform-origin:50% 0;
  background:linear-gradient(180deg,rgba(150,90,255,0) 0%,rgba(150,90,255,.28) 14%,rgba(70,255,170,.6) 44%,rgba(60,220,255,.28) 72%,transparent 100%);
  animation:evCurtain var(--d) ease-in-out infinite alternate;animation-delay:var(--dl)}
@keyframes evCurtain{0%{transform:skewX(-14deg) scaleY(.82) translateX(-4%);opacity:.55}50%{opacity:1}100%{transform:skewX(16deg) scaleY(1.05) translateX(6%);opacity:.7}}
@keyframes evAwave{0%,100%{opacity:.25}20%{opacity:.9}45%{opacity:.5}70%{opacity:1}}
@media (prefers-reduced-motion:reduce){.ev-aurora>b,.ev-aurora i{animation:none}}
.ev-meteors{position:absolute;left:0;right:0;top:0;overflow:hidden;pointer-events:none;-webkit-mask-image:linear-gradient(#000 78%,transparent);mask-image:linear-gradient(#000 78%,transparent)}
.ev-meteors .ev-meteor{position:absolute}
.ev-meteor{position:fixed;z-index:-1;width:170px;height:4px;border-radius:2px;pointer-events:none;background:linear-gradient(90deg,transparent,#fff 75%,#e6f0ff);box-shadow:0 0 10px #fff,0 0 20px #9cc8ff}`;
    document.head.appendChild(css);
    const m=document.querySelector(C.moon),s=document.querySelector(C.sun),sky=document.querySelector(C.sky);
    if(m&&!m.querySelector(".ev-shade"))m.insertAdjacentHTML("beforeend",'<i class="ev-shade"></i>');
    if(s&&!s.querySelector(".ev-disc"))s.insertAdjacentHTML("beforeend",'<i class="ev-disc"></i>');
    if(sky&&!sky.querySelector(".ev-dim")){const d=document.createElement("div");d.className="ev-dim";sky.appendChild(d)}
    // the northern lights shimmer across the night sky, coming and going in slow waves
    if(sky&&C.aurora!=="none"&&!sky.querySelector(".ev-aurora")){const a=document.createElement("div");a.className="ev-aurora";
      a.innerHTML="<b>"+[[2,16,17,0],[14,22,23,-6],[30,14,19,-11],[42,24,27,-3],[60,16,21,-15],[72,22,25,-8],[86,14,18,-2]].map(([l,w,d,dl])=>`<i style="--l:${l}%;--w:${w}%;--d:${d}s;--dl:${dl}s"></i>`).join("")+"</b>";
      sky.prepend(a)}
    apply();setInterval(apply,60000);
    // tap the sun or moon during an eclipse; tap a falling star during a meteor shower
    document.addEventListener("click",e=>{
      if(e.target.closest("button,a,input,select,textarea,label"))return;
      const hit=(el,p)=>{if(!el)return false;const r=el.getBoundingClientRect();return e.clientX>=r.left-p&&e.clientX<=r.right+p&&e.clientY>=r.top-p&&e.clientY<=r.bottom+p};
      const ev=today(),night=window.SKY&&SKY.isNight();
      for(const st of document.querySelectorAll(".ev-meteor"))if(!st.dataset.got&&hit(st,44)){st.dataset.got=1;e.stopImmediatePropagation();
        window.SND&&SND.play("meteor");caught++;st.style.boxShadow="0 0 18px #fff,0 0 40px #ffe27a";
        if(caught===3){C.say(C.meteorName||"Meteor Watcher",`You caught three falling stars during the ${ev.shower||"meteor shower"}.`);C.secret("meteor")}return}
      if(e.target.closest(C.skip))return;
      const lunar=night&&ev.lunar&&hit(document.querySelector(C.moon),12),solar=!night&&ev.solar&&hit(document.querySelector(C.sun).querySelector(".ev-disc"),20);
      if(lunar||solar){e.stopImmediatePropagation();window.SND&&SND.play("eclipse");
        C.say("Eclipse Chaser",lunar?{total:"A blood moon! Earth's shadow turned the moon red tonight.",partial:"Earth's shadow is taking a bite out of the moon tonight.",penumbral:"The moon looks a little dusky tonight. Earth's faint outer shadow is passing over it."}[ev.lunar]
          :{total:"A total solar eclipse! The moon covered the sun completely.",annular:"A ring of fire! The moon is too small to cover the whole sun today.",partial:"The moon is taking a bite out of the sun today."}[ev.solar]);
        C.secret("eclipse")}
    },true);
  }
  function apply(){if(!C)return;const ev=today(),h=document.documentElement,night=!window.SKY||SKY.isNight();
    const set=(c,on)=>h.classList.toggle(c,!!on);
    ["total","partial","penumbral"].forEach(k=>set("ev-lunar-"+k,night&&ev.lunar===k));
    ["total","annular","partial"].forEach(k=>set("ev-solar-"+k,!night&&ev.solar===k));
    set("ev-super",ev.supermoon);set("ev-blue",ev.blue&&!ev.lunar);set("ev-shower",night&&ev.shower);
    window.SND&&SND.refresh&&SND.refresh();
    clearTimeout(meteorT);if(night&&ev.shower)meteorT=setTimeout(meteor,2000+Math.random()*5000)}
  function meteor(){if(document.visibilityState==="visible"&&!R){const s=document.createElement("div");s.className="ev-meteor";
      // a long run across the sky behind the page's cards, quick but catchable once it comes out from behind them
      const x=-60+Math.random()*innerWidth*.35,y=4+Math.random()*innerHeight*.28,a=14+Math.random()*16;s.style.left=x+"px";s.style.top=y+"px";const sky=C.sky&&document.querySelector(C.sky),bh=sky&&C.behind&&sky.querySelector(C.behind);
      let box=sky&&sky.querySelector(".ev-meteors");if(sky&&!box){box=document.createElement("div");box.className="ev-meteors";bh?bh.before(box):sky.appendChild(box)}
      if(box){const hz=C.horizon&&document.querySelector(C.horizon),hr=hz&&hz.getBoundingClientRect();box.style.height=(hr&&hr.height?hr.top+hr.height*.45:innerHeight*.7)+"px";box.appendChild(s)}else document.body.appendChild(s);
      const dx=Math.max(520,innerWidth*.75)+Math.random()*200,ms=innerWidth<700?5:3;/* phones keep the slower speed: less open sky to catch them in */s.animate([{transform:`translate(0,0) rotate(${a}deg)`,opacity:0},{opacity:1,offset:.06},{opacity:1,offset:.9},{transform:`translate(${dx}px,${dx*Math.tan(a*Math.PI/180)}px) rotate(${a}deg)`,opacity:0}],{duration:dx*ms,easing:"linear"}).onfinish=()=>s.remove()}
    const ev=today();if((!window.SKY||SKY.isNight())&&ev.shower)meteorT=setTimeout(meteor,3000+Math.random()*7000)}
  return {today,init,apply,meteor};
})();
window.EV=EV;
/* "First of the day": after a date is over everywhere, ask the server whether this device finished that date's Daily soonest
   after its own midnight (only the minutes after midnight are ever sent). */
YS.checkFirst=async function(onWin){
  if(window.catchDone||!navigator.onLine)return;const key="pokecatch:firstchk",done=store.get(key)||[];
  const add=(d,n)=>new Date(Date.parse(d+"T12:00:00Z")+n*864e5).toISOString().slice(0,10);
  for(const d of [add(dayKey,-1),add(dayKey,-2),add(dayKey,-3)]){
    if(done.includes(d)||!store.get(`pokecatch1:${d}:main`))continue;
    try{const API=location.hostname.endsWith("discordsays.com")?"":"https://daily-poke-catch-bot.towfiq-aziz11.workers.dev",dev=store.get("pokecatch:dev");if(!dev)return;
      const r=await fetch(`${API}/stats/first?day=${d}&dev=${dev}`);if(!r.ok)continue;const j=await r.json();if(j.pending)continue;
      done.push(d);store.set(key,done.slice(-10));if(j.first)onWin(d)}catch(e){}}
};
/* Poké Catch: sky events, the first-of-the-day award, and five new secrets out in the field:
   a berry bush, a flock of birds, a rain dance, a lost cap, and fireflies. All made up and generic. */
{EV.init({moon:".pk-moon",sun:".pk-sun",sky:".pk-night",behind:".pk-grass.b",horizon:".pk-grass.b",aurora:"none",disc:58,skip:"button,a,input,select,textarea,label,.panel,.tabs,.egg-dlg,.emblem,#date",
  say:(t,m)=>say(t,m),secret:id=>secret(id)});
 const prettyDay=d=>new Date(d+"T12:00:00").toLocaleDateString(undefined,{month:"long",day:"numeric"});
 setTimeout(()=>YS.checkFirst(d=>{say("First Catch",`You finished the ${prettyDay(d)} Daily Catch sooner after your midnight than any other trainer did after theirs.`);secret("first")}),4000);
 window.__checkFirst=()=>YS.checkFirst(d=>{say("First Catch",`You finished the ${prettyDay(d)} Daily Catch sooner after your midnight than any other trainer did after theirs.`);secret("first")});

 const css=document.createElement("style");css.textContent=`
.pk-bush{position:fixed;z-index:-1;bottom:26px;left:6vw;width:84px;height:62px;pointer-events:none;image-rendering:pixelated;transform-origin:50% 100%;opacity:0;transition:opacity 1.2s}
.pk-bush.on{opacity:1}
.pk-bush svg,.pk-cap svg,.pk-birds svg{width:100%;height:100%;display:block}
.pk-berry{position:fixed;z-index:2;width:12px;height:12px;border-radius:50%;background:#e8384f;box-shadow:inset -2px -2px 0 #a81f33;pointer-events:none}
.pk-birds{position:fixed;z-index:1;left:-160px;width:140px;height:70px;border:0;padding:0;background:none;cursor:pointer}
.pk-bird{position:fixed;z-index:2;width:26px;height:14px;pointer-events:none}
.pk-bird svg{width:100%;height:100%;display:block}
.pk-birds .wu,.pk-bird .wu{animation:pkFlapU var(--fs,.36s) steps(1) infinite;animation-delay:var(--fd,0s)}
.pk-birds .wd,.pk-bird .wd{animation:pkFlapD var(--fs,.36s) steps(1) infinite;animation-delay:var(--fd,0s)}
.pk-bird{--fs:.18s}
@keyframes pkFlapU{0%{opacity:1}50%{opacity:0}}@keyframes pkFlapD{0%{opacity:0}50%{opacity:1}}
.pk-rain{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:0;transition:opacity 1.5s;background:repeating-linear-gradient(105deg,transparent 0 22px,rgba(190,215,255,.55) 22px 24px,transparent 24px 46px);background-size:46px 46px;animation:pkRain .35s linear infinite}
.pk-rain.on{opacity:1}
.pk-overcast{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 2.5s;
  background:radial-gradient(ellipse 160px 60px at 8% 22%,#69718a 60%,transparent 62%),radial-gradient(ellipse 220px 70px at 32% 40%,#5a627a 60%,transparent 62%),radial-gradient(ellipse 180px 60px at 58% 18%,#69718a 60%,transparent 62%),radial-gradient(ellipse 230px 75px at 80% 48%,#5a627a 60%,transparent 62%),radial-gradient(ellipse 170px 60px at 96% 30%,#69718a 60%,transparent 62%),linear-gradient(180deg,#454c60 0%,#555d72 45%,#69718a 80%,#7a8298 100%);
  background-size:900px 100%,900px 100%,900px 100%,900px 100%,900px 100%,100% 100%;animation:pkOver 60s linear infinite;
  -webkit-mask-image:radial-gradient(circle at var(--hx,86vw) var(--hy,8vh),transparent 0 46px,rgba(0,0,0,.55) 70px,#000 110px);mask-image:radial-gradient(circle at var(--hx,86vw) var(--hy,8vh),transparent 0 46px,rgba(0,0,0,.55) 70px,#000 110px)}
.pk-overcast.on{opacity:.96}
html:not([data-sky=night]) .pk-overcast{--hx:var(--sun-x);--hy:var(--sun-y)}
@keyframes pkOver{to{background-position:900px 0,-900px 0,900px 0,-900px 0,900px 0,0 0}}
.pk-overcast.night{filter:brightness(.4)}
@keyframes pkRain{to{background-position:-12px 46px}}
body.pk-rainy .pk-night{filter:brightness(.82) saturate(.8)}
.pk-rainbow{position:fixed;z-index:-1;left:50%;bottom:40px;width:900px;height:450px;margin-left:-450px;pointer-events:none;opacity:0;transition:opacity 2s;transform-origin:50% 100%;
  background:radial-gradient(circle 440px at 50% 100%,transparent 0 64%,rgba(140,60,220,.42) 64% 68%,rgba(70,90,235,.45) 68% 72%,rgba(40,190,90,.5) 72% 76%,rgba(255,235,40,.55) 76% 80%,rgba(255,140,20,.6) 80% 84%,rgba(240,40,40,.62) 84% 88%,transparent 88%)}
.pk-rainbow.on{opacity:1}
@media (max-width:760px){.pk-rainbow{scale:.5}}
.pk-cap{position:fixed;z-index:-1;bottom:30px;width:44px;height:28px;pointer-events:none;transform:translateY(22px);opacity:0;transition:transform .6s,opacity .6s}
.pk-cap.peek{transform:translateY(0);opacity:1}
.pk-fly{position:fixed;z-index:-1;width:6px;height:6px;border-radius:50%;background:#f6ff9a;box-shadow:0 0 8px 3px rgba(240,255,120,.75);pointer-events:none;animation:pkFly 3s ease-in-out infinite alternate}
@keyframes pkFly{0%{opacity:.15;translate:0 0}50%{opacity:1}100%{opacity:.3;translate:18px -22px}}`;document.head.appendChild(css);

 // a berry bush in the grass: shake it three times and berries fall
 const bush=document.createElement("div");bush.className="pk-bush";bush.innerHTML=`<svg viewBox="0 0 42 31" shape-rendering="crispEdges"><path d="M4 31V18h2v-4h4v-3h5V8h12v3h5v3h4v4h2v13z" fill="#2f7d32"/><path d="M8 31V20h3v-4h5v-3h10v3h5v4h3v11z" fill="#3fa043"/>
   <rect x="12" y="16" width="3" height="3" fill="#e8384f"/><rect x="25" y="13" width="3" height="3" fill="#e8384f"/><rect x="30" y="21" width="3" height="3" fill="#e8384f"/><rect x="17" y="23" width="3" height="3" fill="#e8384f"/></svg>`;
 document.body.appendChild(bush);let shakes=0;
 // the bush only grows in now and then, and is gone again after a few minutes
 const growBush=()=>{if(bush.classList.contains("on")||document.visibilityState!=="visible")return;bush.style.left=4+Math.random()*16+"vw";delete bush.dataset.picked;shakes=0;bush.classList.add("on");setTimeout(()=>bush.classList.remove("on"),200000)};
 (function bushLoop(first){setTimeout(()=>{if(Math.random()<(first?.35:.25))growBush();bushLoop()},first?20000+Math.random()*40000:240000+Math.random()*120000)})(true);
 window.__bush=growBush;
 // a flock of birds now and then by day
 // two wing positions that swap back and forth, so the birds flap as they fly
 const birdPath=(d=0)=>`<g style="--fd:${d}s"><path class="wu" d="M0 6Q5 0 11 6Q17 0 22 6Q17 3 11 8Q5 3 0 6Z" fill="#1d2a4d"/><path class="wd" d="M0 8Q5 11 11 7Q17 11 22 8Q17 9 11 9.5Q5 9 0 8Z" fill="#1d2a4d"/></g>`;
 let flock=null;
 function birds(){if(flock||(window.SKY&&SKY.isNight())||document.visibilityState!=="visible")return;
   const b=document.createElement("button");b.className="pk-birds";b.setAttribute("aria-label","A flock of birds");flock=b;b.style.top=8+Math.random()*16+"vh";
   b.innerHTML=`<svg viewBox="0 0 140 70">${[[0,30],[24,20],[48,10],[24,42],[48,52]].map(([x,y],k)=>`<g transform="translate(${x+40} ${y})">${birdPath(-k*.11)}</g>`).join("")}</svg>`;
   document.body.appendChild(b);const fly=b.animate([{transform:"translate(0,0)"},{transform:`translate(${innerWidth+320}px,-30px)`}],{duration:R?10:20000,easing:"linear"});
   fly.onfinish=()=>{b.remove();flock=null};
   b.onclick=()=>{if(b.dataset.hit)return;b.dataset.hit=1;const r=b.getBoundingClientRect();fly.cancel();b.remove();flock=null;window.SND&&SND.play("flap");
     for(let k=0;k<5;k++){const s=document.createElement("div");s.className="pk-bird";s.innerHTML=`<svg viewBox="0 0 22 12">${birdPath(-k*.07)}</svg>`;s.style.setProperty("--fs",".18s");s.style.left=r.left+r.width*(.3+.12*k)+"px";s.style.top=r.top+r.height*(.25+.12*(k%3))+"px";document.body.appendChild(s);
       const a=-Math.PI*(.1+.8*k/4),d=300+Math.random()*200;s.animate([{transform:"translate(0,0) scale(1)"},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) scale(.6)`,opacity:0}],{duration:R?10:1800,easing:"ease-out"}).onfinish=()=>s.remove()}
     say("Bird Watcher","You startled a flock of birds. They scattered in every direction.");secret("birds")}}
 (function loop(){setTimeout(()=>{if(Math.random()<.35&&!playing())birds();loop()},60000+Math.random()*60000)})();
 window.__birds=birds;
 // rain dance: tap the open daytime sky five times quickly
 const rain=document.createElement("div");rain.className="pk-rain";document.body.appendChild(rain);
 const bow=document.createElement("div");bow.className="pk-rainbow";document.querySelector(".pk-night").after(bow);
 let taps=[],raining=false;
 const over=document.createElement("div");over.className="pk-overcast";document.querySelector(".pk-night").appendChild(over);
 function rainDance(){raining=true;const night=window.SKY&&SKY.isNight();document.body.classList.remove("pk-sunny");
   over.classList.toggle("night",!!night);over.style.setProperty("--hx",night?"var(--moon-x)":"var(--sun-x)");over.style.setProperty("--hy",night?"var(--moon-y)":"var(--sun-y)");over.classList.add("on");
   window.__raining=true;window.SND&&SND.refresh&&SND.refresh();
   setTimeout(()=>{document.body.classList.add("pk-rainy");rain.classList.add("on");window.SND&&SND.play("rain")},R?0:1800);
   say("Rain Dance",night?"Clouds rolled in and it started to rain. The moon is peeking through.":"Clouds rolled in and it started to rain!");secret("rain");
   setTimeout(()=>{rain.classList.remove("on");document.body.classList.remove("pk-rainy");over.classList.remove("on");window.__raining=false;window.SND&&SND.refresh&&SND.refresh();
     // a rainbow only comes out in the daytime
     if(window.SKY&&!SKY.isNight()){setTimeout(()=>{bow.classList.add("on");window.SND&&SND.play("star")},R?0:2000);setTimeout(()=>{bow.classList.remove("on");raining=false},R?100:16000)}
     else setTimeout(()=>raining=false,3000)},R?100:22000)}
 // a lost cap sometimes peeks out of the grass
 const cap=document.createElement("div");cap.className="pk-cap";cap.innerHTML=`<svg viewBox="0 0 22 14" shape-rendering="crispEdges"><path d="M4 12V6h2V4h2V2h8v2h2v2h1v6z" fill="#2f6fd6"/><path d="M6 12V7h2V5h4v7z" fill="#5b93ee"/><path d="M14 10h8v2h-8z" fill="#1f4fa8"/><rect x="10" y="1" width="2" height="2" fill="#1f4fa8"/></svg>`;
 document.body.appendChild(cap);
 function peekCap(){if(cap.classList.contains("peek")||(window.SKY&&SKY.isNight()))return;cap.style.left=20+Math.random()*(innerWidth-120)+"px";cap.classList.add("peek");
   setTimeout(()=>cap.classList.remove("peek"),25000)}
 (function capLoop(first){setTimeout(()=>{if(Math.random()<(first?.35:.2))peekCap();capLoop()},first?30000+Math.random()*60000:240000+Math.random()*120000)})(true);
 window.__peekCap=peekCap;
 // fireflies drift over the grass at night; tap one and the whole field lights up
 let flies=[];
 function fireflies(n){flies.forEach(f=>f.remove());flies=[];if(!(window.SKY&&SKY.isNight()))return;
   for(let k=0;k<n;k++){const f=document.createElement("i");f.className="pk-fly";f.style.left=Math.random()*innerWidth+"px";f.style.bottom=30+Math.random()*90+"px";
     f.style.animationDuration=2+Math.random()*3+"s";f.style.animationDelay=-Math.random()*3+"s";document.body.appendChild(f);flies.push(f)}}
 fireflies(4);setInterval(()=>{const n=window.SKY&&SKY.isNight();if(!n&&flies.length&&!lit)fireflies(0);else if(n&&!flies.length)fireflies(4)},30000);
 let lit=false;

 document.addEventListener("click",e=>{
   if(e.target.closest("button,a,input,select,textarea,label,.panel,.tabs,.egg-dlg,.emblem,#date"))return;
   const hit=(el,p)=>{const r=el.getBoundingClientRect();return r.width&&e.clientX>=r.left-p&&e.clientX<=r.right+p&&e.clientY>=r.top-p&&e.clientY<=r.bottom+p};
   if(bush.classList.contains("on")&&!bush.dataset.picked&&hit(bush,8)){e.stopImmediatePropagation();shakes++;window.SND&&SND.play("rustle");
     bush.animate([{transform:"rotate(0)"},{transform:"rotate(-6deg)"},{transform:"rotate(6deg)"},{transform:"rotate(0)"}],{duration:R?10:360});
     if(shakes%3===0){const r=bush.getBoundingClientRect();window.SND&&SND.play("berry");
       for(let k=0;k<4;k++){const b=document.createElement("i");b.className="pk-berry";b.style.left=r.left+14+k*16+"px";b.style.top=r.top+18+"px";document.body.appendChild(b);
         b.animate([{transform:"translate(0,0)"},{transform:`translate(${(k-1.5)*18}px,${r.height-10}px)`,offset:.6},{transform:`translate(${(k-1.5)*26}px,${r.height-18}px)`,offset:.8},{transform:`translate(${(k-1.5)*30}px,${r.height-10}px)`,opacity:0}],{duration:R?10:1500,easing:"ease-in"}).onfinish=()=>b.remove()}
       bush.dataset.picked="1";window.__berryBoost&&window.__berryBoost();say("Berry Picker","A few berries fell out of the bush. Any wild question would love one.");secret("berries");setTimeout(()=>bush.classList.remove("on"),1600)}return}
   if(cap.classList.contains("peek")&&hit(cap,10)){e.stopImmediatePropagation();cap.classList.remove("peek");window.SND&&SND.play("cap");
     const c=cap.cloneNode(true);c.classList.add("peek");document.body.appendChild(c);
     c.animate([{transform:"translateY(0) rotate(0)"},{transform:"translateY(-160px) rotate(720deg)",offset:.6},{transform:"translateY(-120px) rotate(720deg)",opacity:0}],{duration:R?10:1200,easing:"ease-out"}).onfinish=()=>c.remove();
     say("Lost and Found","You found someone's lost cap in the grass. They'll be glad to have it back.");secret("cap");return}
   if(!lit)for(const f of flies)if(hit(f,16)){e.stopImmediatePropagation();lit=true;window.SND&&SND.play("fireflies");fireflies(36);
     say("Firefly Night","You woke up the fireflies. The whole field is glowing.");secret("fireflies");setTimeout(()=>{lit=false;fireflies(4)},30000);return}
   // open daytime sky, away from the grass, the sun and the page itself
   if(!raining&&e.clientY<innerHeight-110&&!hit(document.querySelector(".pk-sun"),14)&&!hit(document.querySelector(".pk-moon"),14)){const now=performance.now();taps=taps.filter(t=>now-t<3000);taps.push(now);
     if(taps.length>=5){taps=[];rainDance()}}
 },true);
 window.__rainDance=rainDance;
}
/* ===== Pokédex and Badge Case =====
   Answer a question about a Pokémon right and it's caught in your Pokédex; get it wrong and it's only seen.
   A catch in a Daily set (the Daily Catch or a By Difficulty daily) counts double and earns a star on the entry.
   Questions that aren't about one Pokémon fill the Badge Case instead: 8 original badges, one per topic. */
{const DX=(DATA.dex||[]),N=DX.length,DKEY="pokecatch:dex",BKEY="pokecatch:badgepts";
 const REG=(DATA.groups||[]).filter(g=>/^G\d+$/.test(g.id)).sort((a,b)=>+a.id.slice(1)-+b.id.slice(1)).map(g=>g.sub);
 const TC={normal:"#A8A77A",fire:"#EE8130",water:"#6390F0",electric:"#F7D02C",grass:"#7AC74C",ice:"#96D9D6",fighting:"#C22E28",poison:"#A33EA1",ground:"#E2BF65",
   flying:"#A98FF3",psychic:"#F95587",bug:"#A6B91A",rock:"#B6A136",ghost:"#735797",dragon:"#6F35FC",dark:"#705746",steel:"#B7B7CE",fairy:"#D685AD"};
 const MASTER=5;  // catch points for a mastered (gold) entry
 // badge: [id, name, topic groups, colors, icon path (24x24)]
 const BADGES=[
  ["type","Type Badge",["TYPES"],["#ee8130","#6390f0","#7ac74c"],'<circle cx="12" cy="12" r="9" fill="var(--b1)"/><path d="M12 3a9 9 0 0 1 7.8 13.5L12 12Z" fill="var(--b2)"/><path d="M19.8 16.5A9 9 0 0 1 4.2 16.5L12 12Z" fill="var(--b3)"/><circle cx="12" cy="12" r="3" fill="#fff"/>'],
  ["town","Town Badge",["TOWNS"],["#5aa0ee","#ffcb05"],'<path d="M4 12L12 4l8 8v8H4z" fill="var(--b1)"/><rect x="10" y="14" width="4" height="6" fill="var(--b2)"/><rect x="6" y="12" width="3" height="3" fill="#fff"/><rect x="15" y="12" width="3" height="3" fill="#fff"/>'],
  ["league","League Badge",["GYMS","LEAGUE"],["#e0331e","#ffcb05"],'<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="var(--b1)"/><path d="M12 6l1.8 3.7 4 .6-2.9 2.8.7 4L12 15.2l-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="var(--b2)"/>'],
  ["prof","Professor Badge",["PROFS"],["#7ac74c","#fffbe0"],'<path d="M9 3h6v5l5 10a2 2 0 0 1-1.8 3H5.8A2 2 0 0 1 4 18l5-10z" fill="var(--b1)"/><path d="M6.5 15h11l1.5 3a1 1 0 0 1-.9 1.5H5.9A1 1 0 0 1 5 18z" fill="var(--b2)"/><circle cx="11" cy="12" r="1.2" fill="#fff"/>'],
  ["rival","Rival Badge",["CHARS","TEAMS"],["#8a3fd1","#ffcb05"],'<path d="M13 2L5 13h6l-2 9 10-12h-6z" fill="var(--b2)" stroke="var(--b1)" stroke-width="1.5" stroke-linejoin="round"/>'],
  ["screen","Screen Badge",["ANIME","MOVIES","MANGA"],["#2a3a80","#f95587"],'<rect x="3" y="5" width="18" height="14" rx="2" fill="var(--b1)"/><path d="M10 9l5 3-5 3z" fill="var(--b2)"/><rect x="3" y="5" width="2" height="14" fill="#fff" opacity=".35"/><rect x="19" y="5" width="2" height="14" fill="#fff" opacity=".35"/>'],
  ["music","Music Badge",["MUSIC"],["#f95587","#fffbe0"],'<circle cx="12" cy="12" r="10" fill="var(--b1)"/><path d="M10 6h6v3h-4v7.5A2.5 2.5 0 1 1 10 14z" fill="var(--b2)"/>'],
  ["trainer","Trainer Badge",["BASICS","NATURES"],["#ffcb05","#e0331e"],'<path d="M12 2l2.6 6.4 6.9.4-5.3 4.4 1.7 6.7L12 16.2l-5.9 3.7 1.7-6.7-5.3-4.4 6.9-.4z" fill="var(--b1)"/><circle cx="12" cy="11.5" r="2.6" fill="var(--b2)"/>']];
 const EARN=10,GOLD=30;
 const TOPIC={};BADGES.forEach((b,i)=>b[2].forEach(g=>TOPIC[g]=i));
 let dex=store.get(DKEY)||{},pts=store.get(BKEY)||{},shinyNow=false;
 // a small summary the achievements (and the Discord bot) read
 const summary=()=>{const caught=Object.values(dex).filter(e=>e[0]>0).length;let regionDone=0,regionMaster=0;const regions=[];
   REG.forEach((_,g)=>{let t=0,c=0,m=0;DX.forEach((d,k)=>{if(d[3]===g+1){t++;const e=dex[k+1];if(e&&e[0]>0)c++;if(e&&e[0]>=MASTER)m++}});if(t&&c===t){regionDone++;regions.push(g+1)}if(t&&m===t)regionMaster++});
   const badges=BADGES.filter((_,i)=>bpts(i)>=EARN).length;return {caught,regionDone,regionMaster,regions,badges,total:N}};
 const save=()=>{store.set(DKEY,dex);store.set(BKEY,pts);store.set("pokecatch:collsum",summary());window.gameAch&&gameAch.check()};
 const ent=n=>dex[n]||(dex[n]=[0,0,0,""]);
 const caught=n=>dex[n]&&dex[n][0]>0,seen=n=>!!dex[n];
 const bpts=i=>{let s=0;for(const id in pts){const q=QBYID[id];if(q&&TOPIC[q.era]===i)s+=pts[id]}return s};
 const today=()=>dayKey;
 function record(q,ok,daily,quiet){if(!q)return null;const full=QBYID[q.id];if(full&&!q.n&&full.n)q={...q,n:full.n};if(full&&!q.era)q={...q,era:full.era};
   if(q.n&&q.n<=N){const e=ent(q.n),was=e[0]>0,wasM=e[0]>=MASTER;
     if(ok){e[0]+=daily?2:1;if(daily)e[1]=1;if(shinyNow)e[2]=1;if(!e[3])e[3]=today()}
     return {kind:"mon",n:q.n,ok,isNew:ok&&!was,mastered:ok&&!wasM&&e[0]>=MASTER,firstSeen:!was&&!ok}}
   const i=TOPIC[q.era];if(i==null||!ok)return null;
   const before=bpts(i),p=daily?2:1;if((pts[q.id]||0)>=p)return null;pts[q.id]=p;const after=bpts(i);
   return {kind:"badge",i,earned:before<EARN&&after>=EARN,gold:before<GOLD&&after>=GOLD,after}}
 const num=n=>"#"+String(n).padStart(4,"0");
 // a short, non-blocking note after each answer
 let tEl=null,tT=0;
 function note(r){if(!r)return;let msg="";
   if(r.kind==="mon"){const nm=DX[r.n-1][0];
     if(r.isNew)msg=`<b>New!</b> ${num(r.n)} ${esc(nm)} was registered to your Pokédex.`;
     else if(r.mastered)msg=`<svg class="dex-candy" viewBox="0 0 30 16" aria-hidden="true"><path d="M2 3l7 5-7 5z" fill="#8fd0ff" stroke="#1d2a4d" stroke-width="1.4" stroke-linejoin="round"/><path d="M28 3l-7 5 7 5z" fill="#8fd0ff" stroke="#1d2a4d" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="15" cy="8" rx="7" ry="6" fill="#5aa8f0" stroke="#1d2a4d" stroke-width="1.4"/><path d="M10 6.5c3-1.6 7-1.6 10 0" stroke="#fff" stroke-width="1.6" fill="none"/><ellipse cx="12.4" cy="5.4" rx="1.8" ry="1" fill="#fff" opacity=".7"/></svg><b>Mastered!</b> ${num(r.n)} ${esc(nm)} shines gold in your Pokédex.`;
     else if(r.firstSeen)msg=`${num(r.n)} ${esc(nm)} was seen. Catch it next time!`;
     else return}
   else{const b=BADGES[r.i];
     if(r.earned){window.SND&&SND.play("badge");say(`${b[1]} earned!`,`You caught ${EARN} ${b[1].replace(" Badge","").toLowerCase()} questions. It's in your Badge Case now.`);return}
     if(r.gold){window.SND&&SND.play("badge");say(`Gold ${b[1]}!`,`Your ${b[1]} turned gold. That's ${GOLD} points of ${b[1].replace(" Badge","").toLowerCase()} questions.`);return}
     return}
   if(tEl)tEl.remove();clearTimeout(tT);tEl=document.createElement("div");tEl.className="dex-note";tEl.innerHTML=msg;document.body.appendChild(tEl);
   window.SND&&SND.play(r.mastered?"dexMaster":r.isNew?"dexNew":"dexSeen");
   requestAnimationFrame(()=>tEl.classList.add("on"));tT=setTimeout(()=>{const t=tEl;if(t){t.classList.remove("on");setTimeout(()=>t.remove(),400)}},3200)}
 // hook every answer: sets (Daily, By Difficulty, Who's That, Generations & Topics) and Endless
 const _a=answer;answer=function(btn){const q=S&&S.qs&&S.qs[S.i],daily=S&&(S.mode==="main"||S.mode==="daily");_a(btn);
   if(q){const r=record(q,btn.dataset.o===q.a,daily);save();shinyNow=false;note(r)}};
 const _ea=endlessAnswer;endlessAnswer=function(btn){const q=S&&S.cur;_ea(btn);if(q){const r=record(q,btn.dataset.o===q.a,false);save();shinyNow=false;note(r)}};
 const _sf=shinyFoe;shinyFoe=function(){_sf();shinyNow=true};
 // first time: add everything caught in past Daily sets
 if(!store.get("pokecatch:dexfill2")){const keep=dex;dex={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);
     if(!/^pokecatch1:\d{4}-\d{2}-\d{2}:[a-z]+$/.test(k||""))continue;const v=JSON.parse(localStorage.getItem(k));
     if(v&&Array.isArray(v.ids))v.ids.forEach((id,j)=>{const q=QBYID[id];if(!q)return;const ok=!!(v.marks&&v.marks[j]);record(q,ok,true,true);
       if(q.n&&ok){const e=dex[q.n],d=k.split(":")[1];if(e&&(!e[3]||e[3]===dayKey||d<e[3]))e[3]=d}})}}catch(e){}
   for(const n in keep){const p=keep[n],e=dex[n];dex[n]=e?[Math.max(p[0]||0,e[0]||0),Math.max(p[1]||0,e[1]||0),Math.max(p[2]||0,e[2]||0),[p[3],e[3]].filter(Boolean).sort()[0]||""]:p}
   store.set("pokecatch:dexfill2",1);save()}
 store.set("pokecatch:collsum",summary());

 const css=document.createElement("style");css.textContent=`
.dex-note{position:fixed;left:50%;bottom:18px;z-index:1200;transform:translate(-50%,30px);opacity:0;transition:transform .3s,opacity .3s;max-width:92vw;
  background:#fffdf3;color:#1d2440;border:3px solid #1d2a4d;border-radius:10px;padding:9px 14px;font:600 15px/1.3 var(--px,system-ui);box-shadow:0 6px 0 rgba(0,0,0,.18)}
.dex-note.on{transform:translate(-50%,0);opacity:1}.dex-note b{color:#c0281c}
.dex-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
.dex-count{font:600 15px var(--px,system-ui);color:var(--ink2,#52607a)}
.dex-bar{height:12px;border-radius:6px;background:#e4e8f2;overflow:hidden;margin:8px 0 14px;border:2px solid #1d2a4d}.dex-bar span{display:block;height:100%;background:linear-gradient(90deg,#e0331e,#ffcb05)}
.dex-regs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.dex-regs button{font:600 14px var(--px,system-ui);border:2px solid #1d2a4d;background:#fff;border-radius:8px;padding:5px 9px;cursor:pointer;color:#1d2a4d}
.dex-regs button[aria-pressed=true]{background:#1d2a4d;color:#fff}.dex-regs small{opacity:.7;margin-left:4px}
.dex-find{width:100%;font:600 15px var(--px,system-ui);padding:8px 10px;border:2px solid #1d2a4d;border-radius:8px;margin-bottom:12px}
.dex-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.dex-e{position:relative;border:2px solid #cfd5e3;border-radius:10px;background:#f6f7fb;padding:6px 6px 7px;text-align:center;cursor:pointer;font:inherit;color:#1d2440}
.dex-e .no{font:600 12px var(--px,system-ui);color:#7a849c}.dex-e .nm{font:600 14px var(--px,system-ui);line-height:1.15;min-height:2.3em;display:flex;align-items:center;justify-content:center}
.dex-e .sp{width:40px;height:40px;margin:2px auto 0}.dex-e.unk .sp{opacity:.18;filter:grayscale(1)}.dex-e.unk .nm{color:#9aa3b8}
.dex-e.seen .sp{filter:grayscale(1) brightness(.6);opacity:.55}.dex-e.seen .nm{color:#7a849c}
.dex-e.got{background:#fff;border-color:#1d2a4d}.dex-e.gold{border-color:#d4a514;background:linear-gradient(180deg,#fff8d6,#fff);box-shadow:0 0 0 2px #ffe27a inset}
.dex-e .tags{position:absolute;top:4px;right:6px;font-size:13px;letter-spacing:1px}.dex-e .tags .st{color:#e0a92a}.dex-e .tags .sh{color:#e0331e}
.dex-tt{display:flex;gap:4px;justify-content:center;margin-top:3px}.dex-tt i{font:normal 600 10px var(--px,system-ui);color:#fff;border-radius:4px;padding:1px 5px;text-transform:capitalize}
.dex-key{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;color:#52607a;margin:4px 0 12px}
.dex-case{background:linear-gradient(180deg,#1d2a5a,#13204a);border:3px solid #0b1640;border-radius:14px;padding:14px;display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:6px 0 18px}
.dex-b{text-align:center;color:#fff;font:600 13px/1.2 var(--px,system-ui);background:none;border:0;padding:0;cursor:default}
.dex-b .slot{width:64px;height:64px;margin:0 auto 5px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);box-shadow:inset 0 3px 6px rgba(0,0,0,.45)}
.dex-b svg{width:44px;height:44px}.dex-b.off svg{filter:grayscale(1) brightness(.45);opacity:.6}
.dex-b.gold .slot{background:radial-gradient(circle,#fff3b0,#e0a92a 70%);box-shadow:0 0 12px rgba(255,214,90,.7)}
.dex-b .pr{display:block;font-size:11px;opacity:.75;margin-top:2px}
@media (max-width:480px){.dex-case{grid-template-columns:repeat(4,1fr);gap:6px;padding:10px}.dex-b .slot{width:52px;height:52px}.dex-b svg{width:36px;height:36px}.dex-b{font-size:11px}.dex-grid{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}}
.dex-pop{position:fixed;inset:0;z-index:1300;background:rgba(10,16,40,.55);display:grid;place-items:center;padding:16px}
.dex-sh{position:absolute;top:5px;right:7px;font-style:normal;color:#d4a514;font-size:14px}.dex-form{display:flex;gap:6px;justify-content:center;margin:4px 0 2px}.dex-form button{font:600 13px var(--px,system-ui);border:2px solid #1d2a4d;background:#fff;color:#1d2a4d;border-radius:8px;padding:4px 10px;cursor:pointer}.dex-form button[aria-pressed=true]{background:#1d2a4d;color:#fff}.dex-form button:disabled{opacity:.45;cursor:default}
.dex-candy{width:30px;height:16px;vertical-align:-3px;margin-right:6px}
.dex-card{background:#fffdf3;border:4px solid #1d2a4d;border-radius:14px;max-width:340px;width:100%;padding:16px 18px;text-align:center;color:#1d2440}
.dex-card .sp{width:96px;height:96px;margin:4px auto}.dex-card h3{margin:2px 0;font:400 24px 'Lilita One',var(--px,system-ui)}
.dex-card p{margin:6px 0;font-size:15px}.dex-weak{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;align-items:center;margin:6px 0;font-size:13px}.dex-weak b{margin-right:2px}.dex-weak i{font-style:normal;color:#fff;font-weight:700;font-size:11px;text-transform:uppercase;padding:2px 7px;border-radius:5px;text-shadow:0 1px 1px rgba(0,0,0,.35)}.dex-links{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}.dex-links a,.dex-link{display:inline-block;font:600 14px var(--px,system-ui);color:#1d2a4d;background:#ffe57a;border:2px solid #1d2a4d;border-radius:8px;padding:6px 10px;text-decoration:none}.dex-link{margin-top:8px;font-size:13px}.dex-card .btn{margin-top:10px}
/* tabs: play modes, then the other three, then the collection and achievements */
#tab-seasons,#tab-where,#tab-bank{grid-column:span 4}#tab-dex,#tab-ach{grid-column:span 6;font-size:15px}#tab-dex{order:7}#tab-ach{order:8}
@media (max-width:600px){#tab-dex{grid-column:span 1!important}#tab-ach{grid-column:span 1!important}#tab-bank{grid-column:1/-1!important}}`;document.head.appendChild(css);

 const CHART={normal:["","rock steel","ghost"],fire:["grass ice bug steel","fire water rock dragon",""],water:["fire ground rock","water grass dragon",""],electric:["water flying","electric grass dragon","ground"],grass:["water ground rock","fire grass poison flying bug dragon steel",""],ice:["grass ground flying dragon","fire water ice steel",""],fighting:["normal ice rock dark steel","poison flying psychic bug fairy","ghost"],poison:["grass fairy","poison ground rock ghost","steel"],ground:["fire electric poison rock steel","grass bug","flying"],flying:["grass fighting bug","electric rock steel",""],psychic:["fighting poison","psychic steel","dark"],bug:["grass psychic dark","fire fighting poison flying ghost steel fairy",""],rock:["fire ice flying bug","fighting ground steel",""],ghost:["psychic ghost","dark","normal"],dragon:["dragon","steel","fairy"],dark:["psychic ghost","fighting dark fairy",""],steel:["ice rock fairy","fire water electric steel",""],fairy:["fighting dragon dark","fire poison steel",""]};
 const mult=(atk,defs)=>defs.reduce((m,d)=>{const [s,n,z]=CHART[atk].map(x=>x.split(" "));return m*(z.includes(d)?0:s.includes(d)?2:n.includes(d)?.5:1)},1);
 const weak=t=>{const defs=t.split("/");return Object.keys(CHART).map(a=>[a,mult(a,defs)]).filter(([,m])=>m>1)};
 const slug=nm=>nm.normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/♀/g,"-female").replace(/♂/g,"-male").toLowerCase().replace(/[.'’:]/g,"").trim().replace(/\s+/g,"-");
 const pdx=nm=>`https://www.pokemon.com/us/pokedex/${slug(nm)}`,bulba=nm=>`https://bulbapedia.bulbagarden.net/wiki/${encodeURIComponent(nm.replace(/ /g,"_"))}_(Pok%C3%A9mon)`;
 const links=nm=>`<div class="dex-links"><a href="${pdx(nm)}" target="_blank" rel="noopener">See it on the Pokédex ↗</a><a href="${bulba(nm)}" target="_blank" rel="noopener">Bulbapedia ↗</a></div>`;
 window.__dexLink=q=>{const full=QBYID[q.id]||q,n=full.n;if(!n||!DX[n-1])return"";const nm=DX[n-1][0];return `<a class="dex-link" href="${pdx(nm)}" target="_blank" rel="noopener">See ${esc(nm)} on the Pokédex ↗</a>`};
 const PCOL="55588822255930033373337700002227776630667722888773300023333222333444555223330066443339977777774008888603333677446232288376580833822732086223371200223765550002223333885872206699559605223565270082271164120470746748021338833648874112248397360866032545985555888222443989075555333229099922353934036220324677144428500047557822208317335555229108428831754436451111529244222226462922223248228508555333222333338822255224455000933677777733714407755366172221223377225222991464208955273894198062973910221590555888222333447755882266444112222244644322282050848555553388858808110220055444477755529999639249999600444449222391155099288307855883983384222992455291340975558882223388811933999339994233366992233332200382265047774333322772856733338882221113345279800332223355667711667775994433144328406954440687229798915911447749044555949222332272083355995500111555552337788327766666743997499079942700552529555287445059154335416555888922449544000990355553338820510344433018553500666989224456229969942643301764484484205444303938598225555111595304227",PHEX=["#f2c935","#3b3b45","#3d7fd6","#9a6a3a","#9aa0ab","#4fa356","#f08bb4","#8a5cc4","#e0443a","#dfe2ea"];/* official Pokédex colour of each species (from PokeAPI) */
 const pcol=n=>hx(NC1,n)||PHEX[+PCOL[n-1]],pcol2=n=>hx(NC2,n),scol=n=>hx(SC1,n),scol2=n=>hx(SC2,n);
 /* main and second colour of each Pokémon, normal and shiny, taken from its official sprite */
 const NC1="39949420948320b49cff9441cd3939ee83295a9ca48bacf65a8bcd31ac416a8b5aeeeeffcd7310cd9c10e3c45ca4625a835231e6b462b473bda47329ee524ab47320cd62b4a483c5f6e652f6ac29cdb400f6d5204141838bc5cd628bacbd62c5945ab4a45294ffd5bdffc5b4e6946ae6c552ffaca4f67b948bb4eeac52ac7394a44a6a7bde4a5ab46220ee31318b6aa49c8bbdb07b55c57341ffe683deb46affd54a8bacd56a4a299c6a6ac55252c6a5735283c55283c5395a83efd557f0d457cfb75194bdbdbd9ce6838b94eceb6f6ac5524aa47b6ab4e66ab4e69b9483b4b49c968d4ce65a29ff9c18de627be66a7b8bb4a48bb4a4836a20b78950a47b5ad5cdeee6e6f6944a9cbd7bbd9c8bc57950838b6283835a6a9473b4837b7bf6de00f6de00de524ac56a5afd5021c52941ffd5ace6ac5a946a5a946a52cda483cdb47bee736abd7bb4bd8bcd8383ac8b8b94ffd5d56aa1c19c7b73a8c9f06a839cd54110e773429c6a395a529ccdcdd58bcd73f6315ac5a410ff4a31c5ac8bdea44af66218208bac397ba4c57be6a4624a5ac5e6ffde52ec804cc5395a9c836a399ccdc58329bd8b419483a4315a7b6aacf6d5ac08ee62397383d55a8beede7339837b9cffb4d583e6318bbd319ce652ffeea4ffd500ffee946ab4e65aace65ab4f6bd835a9c624abd8b417b5a4a5a5252ff4a418be631c54141a45acd6da8e66294e6f6e652ffa494ffacbdf6d5a4ffffff73bd414a9441ffe6bdffa4a4ffee4a52cd315a9cee5a9ceec5a44a8bcd18f589b362d531739cff8341acffff00eecd0894acbd397bc5629cbd7b4a7b414152314162ee736a314a627373733194eeeede5252acb4c5a4def6e67bac6294bdcdc5ffacb4ac83aca4ac6aa42929eec54a6a94c520315ab46220945220cd3918de5a20734a31ac835affa4c5b4ded5a43110bd2900ac9cc59cb4d52929304a4a52629ccd525294d6ded6ee5a62e6b45adedebd83315abda452de4a7bffcd31d55239d58b83ffacc5ffcd41cda4627bbdff4a5a39739cc54a5a39d5e6f6ff5a10abd25552733962ac4a83cd6aff8b31eebd4abd414141a4de4ab4ac5a83c5a4a4a494949c947b6adecdbdd52952eeeee6eeac5a6a627373945262b46a6a8b399cc5627b736ab9aa8d9c6a4a314a7b294162ffffffffde4acdcde6ffffffeeeeff83c5e6f7fafa5a4a41629452523929d5d5d5a4836a9c837394949cb4945aeeace6736294a4a4defedd6ab36b514a7be6627bbdd55a7ba473c55a4a947373738b949cc5cdd5cdcdcd6acde6e6738b629c62c5ac5ade4a41ffeeb4a4b4c5acc5ee73c55a4a6a39ac83eeeebd293952944a83b41052cddeb44aee6a4a6262623941524a4a52ee524aee73416ac56ab4de73739c3975a7637bcdff109ccdcddef6394152b4a452deb418bdbdc5394a9ce65208cd31316252524a413983395a7bc573b4b4bd8b8bbdd5cd83ffe6b4e6dede5a9473625a8b5a52624a4a4162625a398b4ac5e6ffb4b4d56abddeeec56ae6e6f694acf65a94de3973ac3962bd4a9cbdf68bc5cdb494e6739c62ace6d5d5d583cde64a6aa441628b416294948b736ab4d5d7d2d7bd41414a62b43962b4ff20294a8373e6bd52bd6a6abdcd8362b46a41ac41de8300d58b29e63941318bd5205a94528be6524a4a5a525a5a525ac58b41bd834a7b7362de5a527bacf67bacf67bacf67bd55a739c8b4a83bd3983d562626a62626a5273414f7344f6d57bffc500ffcd08f6f6f6ee7b18ee7b18de62836a417bff8bc56a4a398339ac946ae68352acb47b4a8b5a416a4a9439395a8b9cbd8594b5ffd55a6a528b6a528b185a7b207383ac835affc5d5ffc5d541414aa4529c5294ac394a8b5a62ac1041414a9cee4a9cee8362205a5a62424171c57bb46a73d56a73d562833931415a31415a1052acffffffffffff414a836c7498e673947a697a3973acffde20ac3952bdc5def65a52319c7394e6ee9c8bee9c6a4a94416ac5cdde5a7bcd413939ffffffc54a18f6c573ee73ac949cc5bdcddea49cb4c5c5c5c59c5239394affd5736ac5f6317bac313131acde62e6e6eeffe6ac00b50029c64a189c4aef8439ef7329efbd084a4a4a52bdbd215a9c7b524a943939945a414a4a6affe6ac7b527b83629418a45218a452e65241e6524129b4de29b4deffc6cede7bbda4a4a4dededeb4b4b452525239414141528b41528b41528b6a94ac4a4a52d5d5d5a4a4a4de8b94c5bdacc5bdac8b8b834141416262620894d531312db4f6eeffde3194cd08fff620bd315283739c9b0f4152a54a6d574139ac3939ac3941a452c59c5ac59c5a8b3141cd3131ac20185ad56aa49c8b8b6a4affcd00b49418313131525252ffbd314a9cde4a94d5f6cd62f6cd62296a4aa48b735a5a73202031bdb4a4bdac9c1818184141415252525ab47b5ab47b5ab47b418bbdfffffffffffffffffffffffff6eec57b5a31ffffff316affc5c5c5fff6e6cdc5c583d5ffd5e6ffffbdbdf6de41ffde52b4bdbdb4bdbdd5deeea4a4acd5deeeeeffff205a62206273a4cdbdde9c7bcdc5cd4a4a4a31313194a45a737373a4ac1894d5eedef6ff5262c5ff4a7bff4a7bd59c83f6f68b8362acd5004129858b297b8bbd4141c531314a4131f6eed5a43131524141624a41a48b73c5c5c56294de6294de5a83cdffffffee731818acb4b4acac9ccd524a9c41b4b4bdffffff28283183624a949cac202020cdf69c9c5ac5a6d941a6d9416dc650f26130ffd659f95a264ca3bf006ba62e4999926b4d8a6239ff6a4cffcd39b3b3b34d4d4db3b3b3df6fa470655ddc3a2ffefefefefefe50996f9986732fb657ffffd9ffffd9efeedab8b8cc365fb3316b9fae60a1373545ff99b3ff99b3fef2f2ffccd985bcf25c81cc6c7795604a33a6703a8b573761daf24595e5ffde3affde3a966858963e4ea6e1ff81a0dcfa8caa3d997af2c2618f8fb38073808f7db3998a99b1b1b1a87651a37a4c664e4262522c719aa9608cba85489bbd70cc5f8fef982e3b564748b5a6b5dadaf2e54545735f4bac7946dca87af25b3df26b30f13521436cbf1eb9ee44a0b5404040645c57404040ba836daf754effd65965995400586a79349ef8f8f8f14b50b37d47b37d47826f56806f5a8c9c9d9fd9d693d1d7ae7760444a54cedf42496c86ffbfcaff667ff1b6c897b3716d68666d6866ffa6b5ffa6b5e55c8a96c85396c853e8b245fdfdfdfcfcfcbed3cfc8e1cd403c30f2aa6140404092a6a9e9ebefb4786b96bedde74545b8b8b8f2e291ef87b5eeeeee025a6adbdbdbc2c1c0a7a29effea00c83e54ff3f37855ccf159edae8a61efbf7ee45348ec4d6daff2d32d2cec461645b82ada4fcfcfc394f59424a50dac0c8747778814eba793fbe7b807afdfdfdf9e455dcdcda59544e87d751cbd94d684440f7f4f5e6e7dcf8f8f86ab6d231b5d0003e6aa78e788d4c364967ab426eb24344754e46acfdda4dfd2636c4501ec4501ecf301fb6b23df7f1ecf7f1ec3e6a6a4da49bf7da115e7460524d4a2f292c54504ba4d84accb46839a45f756d43898c421250a38a68428a68429e30cd8d4faeff58395b2f26fd7647115ae34bb2af4bb2afc8e9ffc8e9fec8e9fff589c2f75c905d46949494963d4547f9f2fcfcfcfc575481c5b9bbf8f2affce3cfffcd35665272eeece4f0ecf0b0b7a7bbede34e457bd3b351d551392242360085679ab8ba00856783bbede7e8f25f875a7fb3b148a9b04999daeb363a3a15bcd5d0cb8d8c8e4b4d4ee5ee1a4b6f78eeeef2525852007766c5c8cbaf784577655b378c599ebade242738b4b4bd6faf3644803c314529f15037f33b38ff4a3cfcfcfc147cdb4861ec59666a61617af2f4f27aa4276a86b56498bfeb7823ffc060f89a0efafafafafafafce25b98482c2f6c2e84c13684c136589d2f96655dc3927badacadfa2112e23b1a645aa3f3f22647c7a93f424dffcd37c373708475688ac2a2e6e2e16144279c7d55f4c8b5323234bc3f1e79b97b54b2579e8461750082f0e262fab743f266aaf0e1e87b6e96ebebeffa506df3e9e952cadb52cadbd4d4d4d4d4d475b07df5c0aba7a5e12c369ab1c5d6d7d5d9fb7b9bf6f3f3c2bdbcbbbdba13b1faffaa84b1b4bf553f3e2d2d2fdebd3929292930365ef7cbd58fff8f4a83a4f3483f8b8b8b9ca2a5da3725c7cacd535658ffa23982b53da1abb76ba0bfcceaea816831f1ce47555c55f6f6f7486863bc2b29a32446eeeefff73c2d2c9ce044889e56ab56fc4c3f4c3a3a313135403f3b45424145403f61a71be0e0ed83ab4bcda462edd132a3a3a2359dae29b3ba494949",NC2="83eec5d5415a1052418b2900e6cdac084152cd7b29dec58b083962e6cd94b4e6523131521818184a3900e3e8f0e6bc62ffe68bd531184a2941eecd736a4118ead5b45a104a52397b9c5200ffeed5cdbdb48b6415d5d5ff395a62314a4a62416ae6aceec5c5a49c52528b4a52732000836218a41020ffffff4a417b5aacee8bac31863918394162ffac62680e01ff5a5af2d3ffd6879c5a31188b6a00835200ffedba31526ad5ac9ce6bc9bfff6a4674a25ffffffffffffffffff7d6a68a79150695d645a7b6a624a8351565baed796ffe66adebd52b42920736a7b4139314a4131494a10ffeecdeec58bffffff181818524a4a393131e6e6a4523918414141415283415262eeace65a31734a3962cda4eed5accdc58bcd4a294aded5d5835a415a4129ffdebdffe6b4b4acbdf0f0f0ee836273ac31f6f6f9f1f1f12929295a4110ffcdb4eed56aeed56a393952e6d5ac8b414134424d524110395262a4cde6fcfcfcf6f6ffeede31c59420104a73415a20181810292920ffee4a574132624a31ffffff181818dec5835a1894e6c594104a62c5c5c5d7c88b0883a4e6de839c836a4a29004a4a6231186af6e6bd005273523910734110ffffffded5deffeebdded5e65a2952d5f68bf6e64aff395ade0000ff5a00de0000315a83ffe68bf6525a4a3120ffee94ffe6c5deb46affe69c525252314a10ffde41206a94ffcd52ffde622020316a4a319c185294735a737b83292929ffffff837352fffffff8f8f8d52000183973c5c5d5625a4affe66a8fea2a186a00eee69cffdea46a623173ac31e6ffff62396a3c6075e6a4d5b49429b49c20d5d5d59c394affffffa4deff625252294a7b524162318ba462314a4a628bac314162395a41839439394ab431293139623994acffe6a45b3213ff9c31626262cd9c7b413931bd004a628ba4c59c5affffff4a529431527ba49caca49cacffffffacd5ee4951514a9cd57b41004a3910f1c9ff62aceeffe6527b5200f6d5393131318b39416a6a6ad5d5d57b5ab4accd9c295a83accd9c62737bb4ffbdffffdeacde6aee5262318335ac4110181818bdb494c5def652526a524a52414141313131e6decd836a5abdac94949c9c696262eed5eec594d53152187bbd9c4a6a4affeebd524a39bdb4cdcd52739c31524e4e4ecdd5ee73bd7373bd73317b4120528be66a29eed5b4debd8bdecdbd4c4c48eedebdffffeeffffff5a5241ffcd41b4ace6524a8b52525239416a20295a31314af6deaccd944aaca4f6ffc55affffff6a6a6d52524ae6dede83414affee4173b4d5ffeeb45a83ee4a4a52393939395229a4de946a6a6a314a9caca4b4eed5a4eee6ff181818181818bdaca4a4a4ace6a4dee6d5a4202020393941de6273bdde7b205200ffffffcdcde6e64a6adeb4206f6532624a1831b4e673ace6cdb494b4aca4c5c562ee5a83eeacb4cd62946a6a7b39415283a4c5313131575250f6ee7ba4acd59c9ca4ded5acbdb4a4b4946af6527bffffff3952624a4a4a393941f6e6bdeecdac83b4e6c5ded5d58300944a5a5241418e47604a5262181818a4394a73b4f68bbde67ba4f6524a29396a8b4a5252cdcdeeb4b4accdbdcd736262c5a400c5cdde181818624a39deb441e6e6e6ffe6aceecd94ffde52ffffff629cf6102041ffffffffffffffffff413110473931ffeeac6231004444664a4a634a4a63ffee6affffff394a5a83837bc59c5ad5d5d5324728ffffffe66a29eeeeff41414a7bb4e6181818f6f6b473cd5a52ac5aa48b39ff8bc5ffeea4ffde08ffde08eedea4eedea4312039efeff7414152eeffffe66252eedeb4eedeac41a4c5bad3dc4ac541526ad5a4557bffffff62b441314152de5a29292952317b9c5a5a5a5a5a5ae6cd7beed594949cee4a3162313141313142bdc57b94d5e694d5e6b4deff735a4a202931c529739cbdeeffe67bee5200313139312929ffc5394a5a73ffffffeed59c415a6a414152eef6f64a9cd55ab46ae65a62aca49c41416a5ac5bd949cc5b4cdf641414120416aeee6ff181818394a5ac5cdd5c55a9c39529c6ac5f6dee6eeee8ba4837300ff6a18fff7bdfff7bd9cd69c4a3931523129292929ffffff4a4a4adece7bd5bd94f6b429eecd94ffdeac4a4a6af6eec5f6d541ffcd7bffcd7bffcd7bffcd7bffcd7bffcd7b835a946a62a44a4a4a4a4a4a414152ffffffcdcdcd392018ac29189c3131acdef6bdbdcd44444a5a4a41734a4aac7308832939393931ffdebdffdebd73e6cdeee6d541414a94cd08ffee397bcd08313139414152414a62dee7c6e6decdc5ee7bc5ee7be7e7e741414a292931202029ffcd20eea46a186252544e47f6bd39202020202020ffc508f6ac2939394131394a2931393183f63183f6ffffff296a4aac1041ac1041524a41ffffffffffffffffffffffffcde6bdc5deb4d5eec594def65a6a837b8bbd6aa4ee6aa4eeb46a6adec56a2929294a4a4abd2052c5b49c624a41395a6a39c5f6c55a7b7352083952b44f4f4f3131316a6a734a4a4a4a4a4a7b8394eedea4eedea4205a526241297352e6c5cdd57352e6313929de414139394afdfeff41626a29315ac5c5d56a83c5ffff00a44152e6d5d5104a8b83cdcd83c5cdffffffdededef6d59c6a8394525273eeeec5c5ac83523120181820525252525252525252d53918626262c5deee62524af6f6d58341acffffff737b9c18181effffffbde6ff62bdff7bb45a52294afeb18366401af7dbaaffd659f8f8f8893027bfbfbfbfbfbff2798dbfbfbfc0bcb84040402626264c4c4cf7f7f7f8f8f83a3837f2bc85f7cd4bef6f6f205030df4f4ff8f8f8d6b7784a4a597373804f4f485c5c66f8f8f88dc9e2ececec796caf733f4c993d72805963e53964f8f8f8c5c5f3dce8b6c2c8d64d341bc48fc74c4c4c4f4f4f4f4f4f515151bfbfbffafafafff2b2fff2b2fff5f5f8f8f82626264d4d59f2daf2f2daf2e6d4e75454542b303c2d241bd98777f49670b3eaf8bff4ffd7bad75757574f4f4f282d31afcf4ff9f6f7ff73a2802626f2c89df8f8f801a87a4c4c665f564b252321a1dae5f8f8f8f8f8f8f23d3dfcfcfcf8f8f8f8e478ecd96ce55c2ed9d9d9fdfdfd2db0f053597b524949f8f8f8f8f8f8dfab8cc7b3a7eeeeee3357804f5893272e32e5725eebebecb7d7e669bf94ffbfca65604bf5bcd829211f2d27267855494d4d4d8fcc52fcfcfcfcfcfcbfbfbfbbbcc1534b37a65e97566858d9d1b84d3013d94174483c39483c391b1f21bf9d5bfadd3df8f8f8665f3d93d3e15aa4a45e3022f8f236f4da42f4da423f3e304f584e4f584e3b2f485038968a5911efe85afdfdfb6b868f221e1e6b6461f3f6f62b584b646471fdd23c282d317753592c3236ff6cccbc88ff3638356b6b6b9d682dffda45dcdcdaac664f254c30f6e2a1999193ed442cde481d4254938cd222e9cd5fd6d2c9d49f91505038505038292a48231b5036305c493da32e2e272e2e27f4d626fcf8e98248377177777ddacaf6be13fafafaf2efefa29f9c1d191b34312ee2244a9b2629fcff86cec29ff5f3d3ced1dbf8fe81f4ed8a481f63f0c810681607f89e08f8eee4322c4e9aedea9aedea727ab1181818948fc28d38565d469447be62474749bfc1bf7b787cb9b5b5a0cfe9393941b29b57855459892d1ffdba2f7b8b9b74748973502d47495cfefefe6c6c6c117f7ef28f3affff84edf3f283bbededf3f2a893a8addcbc444e622c323fbe3c45396dce26124d71767442473a868c95fefac7e052768cacdd7c5bcf9e8f87e2982e4d3d3e231a18fa507e6a56b3c8b48affffffd3e7bad3e7bae1efd1fff8ddfff8df9fa0a24cd8f5fafafa272d6bf88599e672a4212121f5f0f02d324a4a4b4c6033176f4b31703912637384637384fdf5dff8e97ec6dd4a295e28265825fcfcfce0d0c8fcfcfcffffff292929edc121a5b8de73685d5a534cffcd372e3137331b1a2c29294d4b5f403f4fcca466422b20161616fefe43f3e0be2f4d3d233b2d37332be310fbe7ebedf5f5f580295164587af0e1e8577b746b7b844a39422962772962773a37473a34453f4f42e359524d60765de0aa575e751a1a1a2020207d7c7c181818ff75ebc0b5bd9a342065646b342726f18d4e2f959eb59515e5e0d691476a69483fee93e8f5f5f5312a2a35354344bdfffcd216f25cb1b15c1045494843435a3645563a4855e4c15b785c2cc0a7768cc6e62c403dfcb7621c1c1c4457501818183d3a91b367c2144331a80c16e6e1dbe5dfd0cd509c9cd1ffc9519f2c2b291e2c59eb2828793f1eb992f04f413b0e3a413d2f91fd93ff",SC1="73a4317ba431a4d54affde29dea429837b947ba4e6b4b4f6d5b4f6eeac29c55a18ffeeeeffb40083bd2998e8498b8b10f6ffacffd452c5c56ab45229ffd500b4bd20acac39d5b420ffc531f67b208bb441bd0820e6bdeecd94c56a7b2994a4cd837bbd398bcdffdedeffdedeeeee39bdb4cdf6cdeeffffff6a9c29e6737b94c531527b20ee8b31ff8339ee8b318b6aac90b1f3c59562bd7352ffcd83eecd839cdee66ab4ffa4b473de9c6af6f6b4d6bd9473acff4fb9fc6a8b4affea87fae898e5c648bdb47b94bd736a8b29eceb6fbdee31a4945ac5b4e69cace6d59400bd8300c59c7b4a94ee9c9cacc58ba4836abdc5b494332d2deee6a4739420738b10d5d5cdf6f6e66294417bac5ade7b002962aca4e6ff835a737a7a9b839439e6b4c5ee94b4b49c296a73310052fff0f0f0ffee10c562394a62316a9c4194ac29c5d562c5bd29b47bb47bb4aca4624aa49c7bffeecd59c63b9c8b7b108b8b5252a4fcfcfbf6fff6838b73315a8b1052735abd31ff7bb4c57300db4150948bcde6ee4affde00bd18396a319c73cdffaca49ce694e6c5ee4af5b146bd7b9ca48362ac6ac58be610b4e641b473b4f6e6acacd5ffd59400ee6239ffffffde83c5527b31dedede9cdefff6ff62ffbd8bf6f608de0000ff5a00f6de836ae6ac5aeec54adec5ffd583ffeedeeed541bd6a10f6f694ff9c008bb4eeb429acffb4f6c5ff31a46abdffd500f6b4d5ffbdf6f6bd94ffffffa4d539292929ffcdffffb4c5f8f8f8e65a9c94ff94fedd00cde65a73c5ff6ac518e673c5f7d6f2cd3983ffde00f6cd62e6ffffd59ca4cd73de7bd53952525aa4317bde73ac8ba441296abdbd52a4ffd508835220b69c43f6e67b737bcd947b39c8c8e9bd9494dea4e694a420eec54ae683deee9cc562ac6a73bd0083837bc562bdbdd5ace6ee7373e6ffd5aceeac8341ffffffa4ace6c5b49c4a6aac627bf6a46ac5d9faffac5a206294ffc5ee29fff6a4d5d5bdd4d4c5ffff94e6de39ee8b0094acd5ffd5d5ffa439cd94629cc5ffcdee10a46ad5e6d594deeeffffc500ffdee68bdebd5aac83a4deeeffe662ffc55a832008cd83f6de7bee7b2094cd9c62623900cd6231decdb4a4528bf6eec56a3173c5ff8394520883d5c541839462a49cacac9c7b5a739c3129087352188362ffffffffde834aa4cdfffffffff6ff7383ac7bd573ffd59cac3920eea4f6eed583947b6afff683ffffffeebd83f6ace68352a4c59cc5ffee7ba4739452a441c59c52d55a29ff735a735231b45a83ffffffd5d5b4297b73f6def69cb4ff4183b4dea431cd3929ffeea44a4a524a4a4ab4de528bbdff7bacf6eebd29ac18acbd94e6eee6ffbda46273738bbdaca4f6c5ac41414ae6d5a47bac9cee7b41acde73f6c56aeed583ffffffbcbcd4dee6ee394152c5ac62deb418e6c50039415acd6a83de6a08eee62074666abd6210de839c6a6a83732929181818ffdea4debde65a947320737329627b830000a429297bac00cdffcddebdeee67bd5302727292939fff6bdd58be6e6acf69410bd4a9c5affc531cdb48beeb4005ad54ab4d5b4b46a417b73837b7383736a7b6a39184acdff62bd8bcdcde6209c7bb439bd73625a4a524aeec54ac5c54183cdb48bbd738bbd73f6ee9cf65a7be6394131acbd207b94085262624131624131624131deb45ac5a452ffeeacffbd41ffd5524a4a624a4a62a4de52ffffffbc41518b8373395a8b41628b5273414f7344eeee73ff834aac2d18f6f6f6e6d531fafad0ff9473415a7bff948b6a5a39c53983ffee6adecd08bd947bf6aca4a4a43194317bb47bc5b47bc5f6f662bd1852bd1852316a31316a31bdac5affd5deffd5f6314a7b52a4b41883c53129a45a6a9c4183dee6ee7b527383e6dea4eed594b420206a181873c5cd73c5cdcdde625a4a315a4a310083acffffffffffffdeac5ab6b2baf6f662bdbda439b431f6ac20fa838fd5d59cee208bf6d594e6ffff7bb4eea4b420e6c5d5e6cdf6e64a5a203959fffffff6bd8bf7b362ff6a7beebd62086a7bffdeeed5cdb45a628331292052acc573ded573ded529104a62debdfff68bffffff009c9cf7ffde427b9cefce31efa521292929ffffef52d6bd1839635a4a4a943962f6de9c9c9c9cf6bd4152628373203152b431187352ff8320ee294118debd5a73d5eee6839c73cdb4bdbd4a834a5a41293152736241736a418b5a418b5a418bc5eea4623110313131b44162a47bb4d5c583d5c5838b8b83ffdebd62626220a48bdeeed5d5f6ee6abd94b4d500deff089452316252839c0000f7f7c6fff6eeeee67bd5ee7b7bc552cdcd4a735a396a5231e68b9c7b314a9ccd4173736a625a52202020202020c5e65a4a4a8339396a62cdbd527ba4ffe66a10a494294a6a948b83624a4a62626adea4accdbd8b18181841415a4141735ab4ac5ab4ac8b9cd5ffb4bdffffffffffffffffffffffffffeebdb46a20ffffff08ac94cdcdb4fff6e6d5cdac7bdec5d5e6ffdec5eedee652ffd552b4bdcdcdc573d5c58b9c9473d5c58beeffff2973b431a4739cbdbdc59c8bc5bdb4524a39313929c5b4725252526a6a6ac5a4f6cdddff528bc5deded5838383d4b383eeeecde6dee618731094bdbda4bdbd4152bddedec5524a42f6eed56a52416a4a415141425a5252201818625a52625a52625a52ffffffeebd18186ab4bda473ee8ba44a417bffffffffffff2a322f6b412acdd5ff202020a4f6c5d5414ab8413bb8413b62944fd9d9d9d195e5663f738fb7bf1d448b525257b2b2b2ecf0ec624141e8d157e5b27ed2d2d27676764a4a4ab29377cc3b4cd94c4cd94c4c836bb3e9ceb3b4e550ffffd9996b5c5b5969f2c2daf1d96ad9415adb3d50e4c93eb88ae5b88ae5ffd9b2b36b47f8f8f8bf994c6c7795c2c8d6a65b93874179ff8359e849434f4f4f5151514c94c43d5eb6e9fdf1e9fdf1f5f5ff525252b36b4765656affffa6ffffa6f6f6af545449d9d9d9d9d9d9575757a870c4b3eaf8bff4ff3a353777db93e5e5e5aaaaaaeeeeee8c7d8cffec8cffe14c9df2c8f8f8f81d88a7e5e5e5f26b30f135214358bf8a8ae5f8f8f8404040546152404040c48379ba665aff9580dd3c3cfdfdfdf26353f8f8f8726767f8f8f8f8f8f892cae4c7b3a7f1f1c0e96ba0d77188df95131e4980ebebecb7d7e669bf94a3cc52f7967d97b371cdc5cacdc5caffc44c4d4d4de55c8adfa0efdfa0efe5b045e0bed5706741e7ebeaeae8ea8a8a998a8a9936b35fcfbe9afaefc9b4786b96beddcd8a30f8f8f8e5e5e5e8382feeeeeed82838e0fd3ee2da08cad500292b2d282b2b292c2b292b2c169fdae8a61ef52640831d2fdcd2b6ff2d32d7d7d7f3f7f6d4e6dbfdfdfdf3f3f3262a6fd1d8d8747778f9f9f93c4544d6c21b0f30c5f9f9f9fea65059544eb8d751e9de405f2b35f5f4edb3baafb3baaf8ebdc56ca0c8e95f92a77880d9b49b4a4f555050388484844e46aca8aad97578cfafa69bafa69b81a4a5fcf8e9563c3d45392d49e96231573df7da11654359445e632d2c2f58707c51b947ccb46839a45fc1bfa8656d61bb560b717593717593d3447bae4f6fff583925585b98a6cdba9a99fc9ee0fc9ee0ead4d0ead4d0e9d2cf56a3c95586c9dcd6decb1a59cf8f44f9f2fca6cb6b604d6929294af5f2f3939793b6886e59625ce3f2c8dae5da626860edbbed44637e6c6c6ccb8e3a253f2cedf3f2acb7b9d6d6d6d6d6d6b5c1b8308b867eb2b048a9b034bdd6ee51c24f1046d2cdb98d8c8e4b4d4ee5ee1a5c8bb5eeeef2d05a82007766eeedd54d3d3e998275bc54e9cec067c8c18affffffd3e7ba3c7a6a304d45fff8dee87e90b2b28a87efe491ebe09da5fafbb3c8f5bbccb5473fc45188e6db4ca39d24eb767cee999ded7278fafafafafafad9a379eba588eca6465a964d4ca748589d2f96655dc38d74f0af6e292929e23c1b645aa373685dd0d2168d526bffcd37ab8bc9a492b07d79767f7f605048383a3020e0dbc85e1738f2f1ced9d89329516bf9f857e310fbf0e262f5f5f5f266aaf0e1e8a65f53f1c0415155cff3e9e97f82e07f82e0f5d16e3930439896706ec4cc87adf000b4c4edd466c2b78afabbc290999d45444fbbbdbab5b7b9fd692fa2aaca5049602d2d2fdebd391e1e1e573531f7cbf48fff8f9cc257fac04d312a2a9da3a5bbbbc0fcd216f25cb1ffa239b8b3bc8cb0b581c7c54d6a6fe4c15bf1ce47494c43997e67486863414f5ea32824c6c6ca726e89c3b9cc4564ffc5c8cbffd21620480de6e2d1cc703b7a685830317a61a71b95a3ac83ab4adba45cebd83ba6a6a5c7cad000d9f8494949",SC2="c5f652ffd500395a20944a00945200831029416283f6d57b735294945220621800313152181818184100e2e8f2e6e683738331b483106a5a10d5e68b94a418623920efed9c835a00b43100ffe6d5c5bdbdd5c57b73298362525ae683944a5a9cd5d5ffc5b4a4a44141cd5a5ad583187b5a837b5a73d594cd084a006a9c29399400bd8b41417b416a291062390031295a31417b7d8ed95231299b41008b6a08416a7339526a5a7b29837b20c5b431b59c00ffffffffffffffffff916d51ad9f75bd48896a6239527329415619eae65bc59cace6ff83009c52bdac73ffee315a1000946208ffffdefff6d5ffffff181818322c2cc5b494cd6a5ac5e662fff68b837b7362624abde6944c6a37894c008bc5ff5a9cd5c58bd54b4b60515b2394294aac5273fff6decdd573b4acbd394ad5b47b00ffde6affffffe6dede2929296a7b08ff837b39525a316a6a4a180065604c5a8341255518eed594ff94948ba4eee66a00e68b31eede31e66a73cdd5d5314a008b8b52292920ffcdde4a3983319c00ffffff181818f6bd94295a9cd5deff621041c5c5c5d7c88bfff2ffbd73cdac945a4194005a8b001020bd204aa41873d5732900ffbdc5d55abdfffffff6e6cd8b8b8b1841839c5210c59400ff8300ffde94ffd500de000008835affe6624a7bff7b1029de5a8bf6ffc5cdd54a5a52526a6a6ad573acffde418ba408317bd5eeff62202031209c399c3152ffffff83735a292929ffffff9c527b5a5a4ab47b9c52cd7b317b39d5c5c5839c31ffcdf6bde65a94187bbd52bdffdec57b4a2994943194acbd942908411852187b006abdde734118dedecde69c00ffffffffa4ee7b5a41cd945aeee683d55a8b474c7feee67b6262837b4a39a4418b006a180852d58b29949c184affffb4186a00deded59c3918314a39836a004152a49c5abddef652bd31ac2962de524a20bd9ca4d5d5deffffff5a5a9ccdde94deb4d541830052311062624a736a52f67394736a08fff65a6a1800c52931d1d1d5e6eee62e4499626a006541847b6a31627bbdf4f4f7cd62a45262838be6d562b49cf66a31181818d58b29dec562622983181818522000cda441ffeec5cd6220eea4eee6ac4ae6cd9c83c529deb45a418b94a4d531deac5ac53910181818cdbd62e66200ee6a004e4e4ee6cdf6d5acde4a9ccd107bac31416af6ff7b6a5239dea473a45aacffffeed5c5b4292929f6bd4162393162d562dea4de6a4a6aa4313918181894f683181818ffcd52f6e662d59452ffc55aa4a494297b737bcdc5ff836a3962ac7bcdff737b8bffe69c52a46ad59cee94e6ff316a00315a9c6a6a6a739c185a005a5a20739452a41818181818189c5a5a5a5a73ffee73a4cd10202020525252ffb410bd9418bd8b29ffee7bdeac5a5aacff8bd56a7a6a3c624a18b4b4bdde5a08fff6cdc5cdeea49410f6bd08ffd58bf66a20b4b4c5d59c8bc59cc5524139ffee00ffee8383cdd573a4c5d5cda4ee7262f6cd4affbd297b5a8b73005a83e6ffdeeeeeb462acf6de8bac62ac5a8bdee69c008b52a4399483ffff8b18181818181894ee83cdcdd5cdcdd5c5c5cde6ac8b0062bd181818e68300cdd5de5a0052c5cd312d322ddeacb4181818c5c539eef641e6e6e6d53162f6ee9cf6ee9cffffffb4f6ee62bdacffffffffffffc59c834131107b4a528b734a8b4118ac9431ffd552ac9431395a2073a46abdbda4414131bdc531d5d5d5324728ffffff52a4d5eeeeffff834a836a6a181818e6d531d5ee3929cd62eeeeeeffaca4ffeed562d5ee62d5ee5239399c6a73313120efeff7393152eeffff8b3900ffd5a4ffd5a473bd6a73bd6ac529625ac58bbd6abdffffffbd41cd082962101820182039eee683527383aca429948b316a6a4a295a62e64a83313141313141bd9408f6d5acf6d5ac9cd5ee625a41202931cd529c523952f67b5a6a6342313139312929a43952ffffffffffff18c5731073c5207baceef6f6b47b947bacee29394a94acb4395a6ac50041414141ffe69c4173debdcdaccd6a73a48b52e6ffffeed5acffd573396a7b397b94dee6eeee8ba4837300ff4118e7ffbd299cadadef6b75392e31394ac6efff4a4a4a4a4a4ade9c84decd948be6a4bd834affdeb4315241f6eec5e6cd8bffe67bf6c57bffdea4ffb452ffd594eebd73ffffffffb4c541527bbdffbdcdcdb4ffffffb4d5ee29103120103110cdc57bbd399cde8bd5d5d59c9cc5ffdeb4ac7308832939393931414141ffded5ee8339ee732943414dcdee31ffffffffd56a292929222229315239ef94216a5a526ac5396ac5cdeeeec541414ae6d55ae6cd5a7b204ad59c7bb92677ee7b4ab4c54affa40052a439313131c6c6c6c5cdd56a627320414a10d54affb462ffffff29a4a40073c53c3c41523139ffffffffffffffffffffffffdee6acdee6acdee6ac9c5aac313152deb4b4ac83ee838beeb46a6a4a1008a473524a4a4abd1883cdac8b524a4139524120d58b9c52a46262081429492c4d6a4141316a6a734a4a4a4a4a4a8bbdcddef6b4181820315a73524131fdfdffc5cdd5ff8b104139297bbde630292120525241526a29415affde4af6bd4a41cdee4a4acdde5aa4ff9c081818205a6a6affffff5241def6c5b4ac8b5a206aace6e6dec5accdff5241debdac3c37323c3732a462c5ffcd31737394c5f6e6ac1810f6f6d56aa418b4b49c837b9c1a1f1dffffff4a6a7b6ae69473737b522018f7b58d4f261d512a27f24949b33636f24949566e73bfbfbfe545454e4e4eacb0acf786563a1e1eff4c4c1e1e1ed4d4d4e66fadd93636f4cb63f8f8f8f8f8f8ff7373b4e550e5dacf803333ffffd9383741806673f8f8f88597f2622680393035453159d94c7bbf9973ffd9b2e5c050caeba8c2c8d6435c374d2a442f0e32f8f8f8f2f3f7ff4c4cff4c4c1e4a6fd2d2d2b3747e6f6f7476dbf1887acc26262685e0f28c8c62cc8f7aa6a66cb1b18e515359595959b374b3434348719aa9608cba60a190765f5c30c2f29911334cd9b6f291b2d9924c8071264b735f3c828e455248f25b3df9f9f9bbada2fcececf9f3f3ebcd65f23d79fcfcfcf8f8f8e1a6e0733f37e54c2e731717a99f9f79349e53597bd23131b37d47b37d47826f56806f5a8c9c9d84224b364a54c89993ad463aa355c43b616dfff0a6fff0a6f9f0d5fded50473836776066f8f8f8ffc44cccb2fffafdabcc4772bfbfbf1bc953fff7d8e84038aca6aa242426242426ffc44c60472d7263571b1f21386687ffe359cca6994d4d4de7dfd1e0b1725e3022ff7dc1f18bb9f18bb9f3a54edb536fecdf48aadafd5038968a5911efe85ae5da7f91865715e630676e69298ab82b584b646471b3b3b3171a446e82822d303776726cffca2a59500b31bddfa4a4a4dcdcdadcdcdab55d5e6c6b21f6e2a1919080fcfcfce477134b628bf57bb40044726536409f444af1f0ef8d8682303030231b5036305c3e202d152b47152b47e36f99f6a590ead9d9a48e952f6642ec841dfafafaf2efef18171658707c1f1418f2c171299b26fcff865d6848e7eedadcd6cdf0cde3ab2e27772149f0c810681607f89e08fd7647e3111a5e401f5c5575654b5f18181890748a364a5ddcd6de433f452a9c943d454773747831805acbd4ecc5b9bba3a480f9fbfbf5c212fd8a2c7b8b9b8b856f181818944c6ffefefed1bbb9158246f3ca3e8b7874686e6e8b78745353536d8077addcbc444e622c323fd3a79aa22c47a91cad6e676b42473adb9b2afefac7e05276959ad5525852a98c5eaeb7802f25264d171847873265435b3d3092c4aeb93a563cd3e7bae1efd1f286acfff8dffbfadefcfcfc4a676748467db47e5e8d5b7621212139567469662d4f4f0d7e25257d282f7027277f77697f7769733c31633b3193425afffab9104210fcfcfce0d0c864514d91544afa2112edc121a5b8def3f2268d867fffcd37773842372d3645413f272427e6e2e1d6d19da09b7e161616f253d21f8dbd68613c57ba56987627750082e7ebed9c6e64802951854639f0e1e8577b74434f544a3942363a85363a85393043f5d16eebe2b0f5d4c44d60760b4e6682694f1a1a1a202020434445c6cacb73e367fcef566b281ff7f7f7312d3bec654dc7547ab5a515e5e0d691537f36302effad14f5f5f5c5b4944b444944bdffc6c9cc8c8c97caced0454948435351374e57cceaea816831785c2cb2a36db7b8c42c403dabebed1c1c1c1717171818182c9ce089dae84c4e50c4750ee6e1db2347144b7a329cd1ffc9519f2c2b291a6388ffefad7d4b1cedecebffb62f606164188077fd93ff";
 const hx=(t,n)=>"#"+t.substr((n-1)*6,6);
 const typeChips=t=>t.split("/").map(x=>`<i style="background:${TC[x]||"#888"}">${x}</i>`).join("");
 let reg=0,find="";
 function render(){
   const total=Object.values(dex).filter(e=>e[0]>0).length,seenN=Object.keys(dex).length;
   const byReg=REG.map((_,g)=>{let c=0,t=0;DX.forEach((d,k)=>{if(d[3]===g+1){t++;if(caught(k+1))c++}});return [c,t]});
   const list=[];DX.forEach((d,k)=>{const n=k+1;if(find?(seen(n)&&d[0].toLowerCase().includes(find)||String(n)===find):d[3]===reg+1)list.push(n)});
   app.innerHTML=`<div class="panel" id="dex-root">
    <div class="dex-top"><h2 style="margin:0">Pokédex</h2><span class="dex-count">Caught ${total} · Seen ${seenN} · ${N}</span></div>
    <div class="dex-bar" aria-label="${total} of ${N} caught"><span style="width:${100*total/N}%"></span></div>
    <p style="margin:0 0 10px">Answer a question about a Pokémon right to catch it. Miss it and it's only seen. Catches in a Daily set count double and earn a <b style="color:#e0a92a">★</b>.</p>
    <h3 class="ach-h" style="margin-top:4px">Badge Case <small>${BADGES.filter((_,i)=>bpts(i)>=EARN).length}/${BADGES.length}</small></h3>
    <div class="dex-case">${BADGES.map((b,i)=>{const p=bpts(i),on=p>=EARN,gold=p>=GOLD;
      return `<div class="dex-b ${on?"":"off"} ${gold?"gold":""}" title="${esc(b[1])}"><div class="slot"><svg viewBox="0 0 24 24" style="--b1:${b[3][0]};--b2:${b[3][1]};--b3:${b[3][2]||b[3][1]}">${b[4]}</svg></div>${esc(b[1].replace(" Badge",""))}<span class="pr">${on?(gold?"Gold":`${Math.min(p,GOLD)}/${GOLD} for gold`):`${p}/${EARN}`}</span></div>`}).join("")}</div>
    <h3 class="ach-h">Pokémon</h3>
    <input class="dex-find" type="search" placeholder="Find a Pokémon you've seen, or a number" value="${esc(find)}" aria-label="Search your Pokédex">
    ${find?"":`<div class="dex-regs">${REG.map((r,g)=>`<button data-g="${g}" aria-pressed="${g===reg}">${r}<small>${byReg[g][0]}/${byReg[g][1]}</small></button>`).join("")}</div>${(()=>{const k=missingIn(reg).length;return k?`<button class="btn dex-miss" type="button" style="margin:0 0 12px">Play what's missing in ${REG[reg]} (${k>25?"25 of "+k:k})</button>`:`<p style="font-weight:700">You've caught every ${REG[reg]} Pokémon there's a question about!</p>`})()}`}
    <div class="dex-key"><span><b style="color:#e0a92a">★</b> caught in a Daily</span><span><b style="color:#e0331e">✦</b> caught as a shiny</span><span style="color:#b8860b">Gold: mastered (${MASTER}+ catch points)</span></div>
    <div class="dex-grid">${list.map(n=>{const d=DX[n-1],e=dex[n],g=e&&e[0]>0,s=!!e,m=g&&e[0]>=MASTER,col=pcol(n),ear=pcol2(n);
      return `<button class="dex-e ${g?"got":s?"seen":"unk"} ${m?"gold":""}" data-n="${n}" aria-label="${num(n)} ${s?esc(d[0]):"unknown"}"><span class="tags">${g&&e[1]?'<span class="st">★</span>':""}${g&&e[2]?'<span class="sh">✦</span>':""}</span>
       <div class="no">${num(n)}</div><div class="sp">${g?sprite(col,undefined,ear):sprite("#5b6380")}</div>${g&&e[2]?`<i class="dex-sh" title="Shiny caught">✦</i>`:""}<div class="nm">${s?esc(d[0]):"???"}</div>${g?`<div class="dex-tt">${typeChips(d[2])}</div>`:""}</button>`}).join("")||`<p>No Pokémon you've seen match that yet.</p>`}</div></div>`;
   app.querySelectorAll(".dex-regs button").forEach(b=>b.onclick=()=>{reg=+b.dataset.g;render()});const dm=app.querySelector(".dex-miss");if(dm)dm.onclick=()=>playMissing(reg);
   const f=app.querySelector(".dex-find");f.oninput=()=>{find=f.value.trim().toLowerCase();const pos=f.selectionStart;render();const g=app.querySelector(".dex-find");g.focus();g.setSelectionRange(pos,pos)};
   app.querySelectorAll(".dex-e").forEach(b=>b.onclick=()=>card(+b.dataset.n));
 }
 /* one question for each Pokémon in a region you haven't caught yet (up to 25 a round) */
 function missingIn(g){const by={};for(const q of Q){if(!q.n||!DX[q.n-1]||DX[q.n-1][3]!==g+1||(dex[q.n]&&dex[q.n][0]>0))continue;(by[q.n]=by[q.n]||[]).push(q)}return Object.values(by).map(a=>a[Math.random()*a.length|0])}
 function playMissing(g){const m=missingIn(g);if(!m.length)return;
   S={mode:"season",filter:{ch:"all",s:"all"},size:Math.min(25,m.length),title:REG[g]+" · Missing",qs:shuffle(m).slice(0,25).map(q=>withOpts(q)),i:0,marks:[],again:()=>playMissing(g)};
   document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected","false"));scrollTo({top:0});question()}
 function card(n){const d=DX[n-1],e=dex[n],g=e&&e[0]>0,s=!!e,col=pcol(n),ear=pcol2(n);
   const o=document.createElement("div");o.className="dex-pop";
   o.innerHTML=`<div class="dex-card" role="dialog" aria-label="${num(n)}"><div style="font:600 14px var(--px,system-ui);color:#7a849c">${num(n)} · ${REG[d[3]-1]}</div>
    <div class="sp">${g?sprite(col,undefined,ear):sprite("#5b6380")}</div>${g?`<div class="dex-form" role="group" aria-label="Form"><button type="button" data-f="n" aria-pressed="true">Normal</button><button type="button" data-f="s" aria-pressed="false"${e[2]?"":" disabled title=\"Catch it as a shiny to unlock\""}>✦ Shiny${e[2]?"":" 🔒"}</button></div>`:""}<h3>${s?esc(d[0]):"???"}</h3>
    ${g?`<div class="dex-tt" style="margin:6px 0">${typeChips(d[2])}</div><p>The ${esc(d[1])} · Generation ${d[3]}</p><div class="dex-weak"><b>Weak to</b>${weak(d[2]).map(([a,m])=>`<i style="background:${TC[a]||"#888"}">${a}${m>2?" ×4":""}</i>`).join("")}</div><p>${e[0]} catch point${e[0]>1?"s":""}${e[0]>=MASTER?" · Mastered":""}${e[1]?" · ★ Daily catch":""}${e[2]?" · ✦ Shiny":""}</p>${e[3]?`<p style="font-size:13px;color:#7a849c">First caught ${esc(e[3])}</p>`:""}`
      :s?`<p>Seen, but it broke free. Catch it by answering a question about it right.</p>`:`<p>Not seen yet. Keep playing to find it, or try Endless for more chances.</p>`}
    ${s?links(d[0]):""}<button class="btn" type="button">Close</button></div>`;
   document.body.appendChild(o);const close=()=>o.remove();o.onclick=ev=>{if(ev.target===o)close()};o.querySelector(".btn").onclick=close;
   o.querySelectorAll(".dex-form button").forEach(b=>b.onclick=()=>{if(b.disabled)return;o.querySelectorAll(".dex-form button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));o.querySelector(".dex-card .sp").innerHTML=b.dataset.f==="s"?sprite(scol(n),undefined,scol2(n)):sprite(col,undefined,ear)})}
 const tab=document.createElement("button");tab.className="tab";tab.setAttribute("role","tab");tab.id="tab-dex";tab.dataset.v="dex";tab.textContent="Pokédex";
 const achT=document.getElementById("tab-ach");achT?achT.before(tab):document.querySelector(".tabs").appendChild(tab);
 tab.onclick=()=>{S=null;document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected",String(b===tab)));find="";render();scrollTo({top:0})};
 window.__dex={collect(q,shiny){if(!q)return;shinyNow=!!shiny;const r=record(q,true,false);save();shinyNow=false;note(r)},record,dex:()=>dex,pts:()=>pts,render};
}
/* Poké Catch: a mysterious shadow crosses the full moon, and tapping the sun makes the sunlight harsh (Sunny Day) */
{const css=document.createElement("style");css.textContent=`
:root{--ys-bg:#fffaf0;--ys-border:3px solid #2b2f55;--ys-r:12px;--ys-ink:#1b1f3b;--ys-h:400 20px/1.1 "Lilita One",sans-serif;--ys-num:400 28px/1 "Lilita One",sans-serif;--ys-track:#efe6d2;--ys-bar:#7f8fd0;--ys-acc:#ffcb05}
.pk-shadow{position:fixed;left:0;top:0;z-index:1004;pointer-events:none;width:150px;height:75px;filter:drop-shadow(0 0 6px rgba(255,246,210,.5))}
.pk-shadow svg{width:100%;height:100%;display:block}
body.pk-sunny .pk-sun{animation:pkSunny 1.4s ease-in-out infinite alternate}
@keyframes pkSunny{to{transform:scale(1.25);filter:drop-shadow(0 0 30px #fff2a0) drop-shadow(0 0 60px #ffb84d)}}
.pk-sunlight{position:fixed;inset:0;z-index:2;pointer-events:none;background:radial-gradient(circle at var(--sun-x,86vw) var(--sun-y,8vh),rgba(255,236,150,.55),rgba(255,200,90,.18) 40%,transparent 70%);mix-blend-mode:screen;opacity:0;transition:opacity 1.2s}
body.pk-sunny .pk-sunlight{opacity:1}
body.pk-sunny .pk-grass{filter:brightness(1.25) saturate(1.3)}`;document.head.appendChild(css);
 const light=document.createElement("div");light.className="pk-sunlight";document.body.appendChild(light);
 // original shadow shapes that glide across the full moon (made up, not any particular Pokémon)
 const SHADOWS={
  wing:`<svg viewBox="0 0 120 60"><path d="M60 28c-6-3-12-12-26-14C24 13 12 16 2 24c12-2 20 0 26 4-8 0-14 3-18 8 8-3 16-3 22 0-4 2-6 5-6 9 6-5 14-7 22-6l6 9 6-9c8-1 16 1 22 6 0-4-2-7-6-9 6-3 14-3 22 0-4-5-10-8-18-8 6-4 14-6 26-4-10-8-22-11-32-10-14 2-20 11-26 14z" fill="#0b1030"/></svg>`
};
 function moonShadow(){const kind="wing",m=document.querySelector(".pk-moon").getBoundingClientRect(),s=document.createElement("div");s.className="pk-shadow";
   s.innerHTML=SHADOWS[kind]||SHADOWS.wing;
   document.body.appendChild(s);const y=m.top+m.height/2-30;
   s.animate([{transform:`translate(${m.left-260}px,${y+40}px) scale(.7)`,opacity:0},{opacity:.95,offset:.2},{transform:`translate(${m.left+m.width/2-75}px,${y}px) scale(1)`,opacity:.95,offset:.5},{opacity:.9,offset:.8},{transform:`translate(${m.right+200}px,${y-50}px) scale(.8)`,opacity:0}],{duration:R?10:1700,easing:"ease-in-out"}).onfinish=()=>s.remove();
   window.SND&&SND.play("moonCry");
   setTimeout(()=>{say("Full moon","A mysterious shadow glided across the full moon... then it was gone.");secret("fullmoon")},R?0:1400)}
 let sunnyT;
 function sunnyDay(){window.SND&&SND.play("star");document.body.classList.add("pk-sunny");clearTimeout(sunnyT);sunnyT=setTimeout(()=>document.body.classList.remove("pk-sunny"),60000);
   say("Sunny Day","The sunlight turned harsh!");secret("sunny")}
 document.addEventListener("click",e=>{
   if(e.target.closest("button,a,input,select,textarea,label,.tabs,.egg-dlg,.emblem,#app"))return;
   const hit=el=>{if(!el)return false;const r=el.getBoundingClientRect();return e.clientX>=r.left-10&&e.clientX<=r.right+10&&e.clientY>=r.top-10&&e.clientY<=r.bottom+10};
   if(window.SKY&&!SKY.isNight()&&hit(document.querySelector(".pk-sun"))){e.stopImmediatePropagation();sunnyDay();return}
   if(window.SKY&&SKY.isNight()&&fullMoon()&&hit(document.querySelector(".pk-moon"))){e.stopImmediatePropagation();
     // the shadow only passes once per full moon for each player
     const cyc=Math.round((Date.now()/864e5-Date.UTC(2000,0,6,18,14)/864e5)/29.530588853-.5),seen=store.get("pokecatch:moonshadow");
     if(seen===cyc&&!window.__fullMoon)return;store.set("pokecatch:moonshadow",cyc);moonShadow()}
 },true);
 window.__moonShadow=moonShadow;
}
/* <<< stats and new secrets */
}
