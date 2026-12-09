/* ===== Sound effects and music (added v2.10). Every sound is made live by code with the Web Audio API: no audio files.
   Off by default; the speaker button in the corner turns effects and music on, and the choice is saved on this device. ===== */
(function(){
"use strict";
const G={"pfx": "pokecatch", "font": "\"Nunito\",system-ui,sans-serif", "bg": "#1b2a6b", "fg": "#fff", "edge": "#0c1640", "accent": "#ffcb05", "skipTap": ".egg-mon,.egg-dlg", "songs": {"lobby": "pkMenu", "match": "pkB", "og": "pk", "endless": "pkTown", "climb0": "pkClimb0", "climb1": "pkClimb1", "climb2": "pkClimb2", "climb3": "pkClimb3", "climb4": "pkClimb4", "climbC1": "pkClimbC1", "climbC2": "pkClimbC2", "climbC3": "pkClimbC3", "climbC4": "pkClimbC4"}, "musicBase": "music/", "music": {}};
const noop=()=>{};
const SND={play:noop,music:noop,on:()=>false};window.SND=SND;
const AC=typeof window!=="undefined"&&(window.AudioContext||window.webkitAudioContext);
if(!AC||typeof document==="undefined"||!document.body)return;
const KEY=G.pfx+":sound";
let st={fx:false,mu:false,vol:.8};try{Object.assign(st,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
let NIGHT=0,nightLP,nightVerb;
function setNight(n){NIGHT=n;if(!A||!nightLP)return;const t=A.currentTime;nightLP.frequency.setTargetAtTime(20000*Math.pow(2300/20000,n),t,.4);nightVerb.gain.setTargetAtTime(.5*n,t,.4)}
let A=null,master,sfxBus,musRoot,musBus,noiseBuf,dry,wet,retroOn=false,holdUntil=0;
function setRetro(on){retroOn=on;if(!A)return;const t=A.currentTime;dry.gain.setTargetAtTime(on?0:1,t,.03);wet.gain.setTargetAtTime(on?1:0,t,.03)}
function ctx(){
  if(A)return A;
  try{A=new AC({latencyHint:"playback"})}catch(e){A=new AC()}
  master=A.createGain();master.gain.value=.9*st.vol;
  const comp=A.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4;comp.connect(A.destination);
  // retro mode: the same sounds through a crunchy 4-bit, small-speaker filter
  dry=A.createGain();wet=A.createGain();wet.gain.value=0;master.connect(dry);dry.connect(comp);
  const crush=A.createWaveShaper(),c=new Float32Array(4096);for(let i=0;i<c.length;i++){const x=i/(c.length-1)*2-1,y=Math.tanh(x*1.5);c[i]=Math.round(y*28)/28}crush.curve=c;
  const lp=A.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3800;const hp=A.createBiquadFilter();hp.type="highpass";hp.frequency.value=180;
  const pre=A.createGain();pre.gain.value=4;const post=A.createGain();post.gain.value=.3;master.connect(pre);pre.connect(crush);crush.connect(lp);lp.connect(hp);hp.connect(post);post.connect(wet);wet.connect(comp);setRetro(retroOn);
  sfxBus=A.createGain();sfxBus.gain.value=.7;sfxBus.connect(master);
  musRoot=A.createGain();musRoot.gain.value=.27;musBus=musRoot;
  // night versions of the songs: darker, softer drums, a little slower, more echo and a few twinkles, following the sky
  nightLP=A.createBiquadFilter();nightLP.type="lowpass";nightLP.Q.value=.5;nightLP.frequency.value=20000;musRoot.connect(nightLP);nightLP.connect(master);
  {const len=A.sampleRate*2.6,b=A.createBuffer(2,len,A.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.5)}
   const cv=A.createConvolver();cv.buffer=b;nightVerb=A.createGain();nightVerb.gain.value=0;musRoot.connect(nightVerb);nightVerb.connect(cv);cv.connect(master)}
  noiseBuf=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  return A;
}
const hz=n=>440*Math.pow(2,(n-69)/12);
function pulse(d){pulse.c=pulse.c||{};if(pulse.c[d])return pulse.c[d];const N=32,re=new Float32Array(N),im=new Float32Array(N);for(let k=1;k<N;k++){re[k]=Math.sin(2*Math.PI*k*d)/(k*Math.PI);im[k]=(1-Math.cos(2*Math.PI*k*d))/(k*Math.PI)}return pulse.c[d]=ctx().createPeriodicWave(re,im)}
function tone({t=0,n,f,type="square",dur=.12,vol=.3,slide,bus=sfxBus,detune=0,att=.005,cut}){
  const a=ctx(),s=a.currentTime+t,o=a.createOscillator(),g=a.createGain();
  if(type.startsWith("pulse"))o.setPeriodicWave(pulse(type==="pulse"?.25:.125));else o.type=type;o.frequency.setValueAtTime(f||hz(n),s);o.detune.value=detune;
  if(slide)o.frequency.exponentialRampToValueAtTime(slide,s+dur);
  g.gain.setValueAtTime(0.0001,s);g.gain.exponentialRampToValueAtTime(vol,s+att);g.gain.exponentialRampToValueAtTime(0.0001,s+dur);
  let last=o; o.connect(g);
  if(cut){const fl=a.createBiquadFilter();fl.type="lowpass";fl.frequency.value=cut;g.connect(fl);last=fl}else last=g;
  last.connect(bus);o.start(s);o.stop(s+dur+.05);
}
function noise({t=0,dur=.1,vol=.25,type="highpass",freq=6000,sweep,bus=sfxBus,q=1}){if(bus!==sfxBus&&bus!==verb.n)vol*=1-.55*NIGHT;
  const a=ctx(),s=a.currentTime+t,src=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();
  src.buffer=noiseBuf;src.loop=true;fl.type=type;fl.frequency.setValueAtTime(freq,s);fl.Q.value=q;
  if(sweep)fl.frequency.exponentialRampToValueAtTime(sweep,s+dur);
  g.gain.setValueAtTime(0.0001,s);g.gain.linearRampToValueAtTime(vol,s+.002);g.gain.exponentialRampToValueAtTime(0.0001,s+dur);
  src.connect(fl);fl.connect(g);g.connect(bus);src.start(s,Math.random()*.8);src.stop(s+dur+.05);
}
function verb(){const a=ctx();if(verb.n)return verb.n;const len=a.sampleRate*1.5,b=a.createBuffer(2,len,a.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}
  const cv=a.createConvolver();cv.buffer=b;const g=a.createGain();g.gain.value=.35;cv.connect(g);g.connect(master);
  const send=a.createGain();send.connect(sfxBus);send.connect(cv);return verb.n=send}
function brass({t=0,n,dur=.4,vol=.12,bus}){const a=ctx(),s=a.currentTime+t,out=bus||verb(),fl=a.createBiquadFilter(),g=a.createGain();
  fl.type="lowpass";fl.Q.value=2;fl.frequency.setValueAtTime(500,s);fl.frequency.linearRampToValueAtTime(3200,s+.06);fl.frequency.exponentialRampToValueAtTime(1400,s+dur);
  g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(vol,s+.04);g.gain.setValueAtTime(vol,s+dur*.8);g.gain.exponentialRampToValueAtTime(.0001,s+dur+.15);
  const lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=5.5;lg.gain.setValueAtTime(0,s);lg.gain.linearRampToValueAtTime(dur>.35?12:0,s+dur);lfo.connect(lg);
  [-9,0,9].forEach(dt=>{const o=a.createOscillator();o.type="sawtooth";o.frequency.value=hz(n);o.detune.value=dt;lg.connect(o.detune);o.connect(fl);o.start(s);o.stop(s+dur+.2)});
  lfo.start(s);lfo.stop(s+dur+.2);fl.connect(g);g.connect(out)}
function boom(t=0,vol=.5){tone({t,f:110,slide:48,type:"sine",dur:.7,vol,bus:verb()});noise({t,dur:.25,vol:.12,type:"lowpass",freq:300,bus:verb()})}
function aah({t=0,ns,dur=1,vol=.06}){const a=ctx(),s=a.currentTime+t,g=a.createGain(),out=verb();
  g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(vol,s+dur*.4);g.gain.exponentialRampToValueAtTime(.0001,s+dur);
  const f1=a.createBiquadFilter();f1.type="bandpass";f1.frequency.value=750;f1.Q.value=5;const f2=a.createBiquadFilter();f2.type="bandpass";f2.frequency.value=1150;f2.Q.value=7;f1.connect(g);f2.connect(g);
  ns.forEach((n,k)=>[-6,6].forEach(dt=>{const o=a.createOscillator();o.type="sawtooth";o.frequency.value=hz(n);o.detune.value=dt+k;o.connect(f1);o.connect(f2);o.start(s);o.stop(s+dur+.05)}));
  g.connect(out)}
function fadeBus(start,len){const a=ctx(),g=a.createGain(),s0=a.currentTime;g.gain.setValueAtTime(1,s0+start);g.gain.linearRampToValueAtTime(.0001,s0+start+len);g.connect(verb());return g}
function pluck(t,n,vol=.14,dur=.3){tone({t,n,type:"triangle",dur,vol,att:.002,cut:2200,bus:verb()});tone({t,n:n+12,type:"sine",dur:dur*.4,vol:vol*.3,att:.002,bus:verb()})}
function mallet(t,n,vol=.14){tone({t,n,type:"sine",dur:.45,vol,att:.002,bus:verb()});tone({t,f:hz(n)*4,type:"sine",dur:.06,vol:vol*.35,att:.001})}
function glock(t,n,vol=.1){tone({t,n,type:"sine",dur:1.1,vol,att:.002,bus:verb()});tone({t,f:hz(n)*2.76,type:"sine",dur:.3,vol:vol*.25,att:.001,bus:verb()})}
function flute({t=0,n,dur=.3,vol=.08}){const a=ctx(),s0=a.currentTime+t,o=a.createOscillator(),g=a.createGain(),l=a.createOscillator(),lg=a.createGain();
  o.type="sine";o.frequency.value=hz(n);l.frequency.value=5.2;lg.gain.setValueAtTime(0,s0);lg.gain.linearRampToValueAtTime(dur>.3?10:3,s0+dur);l.connect(lg);lg.connect(o.detune);
  g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(vol,s0+.05);g.gain.setValueAtTime(vol,s0+dur*.8);g.gain.exponentialRampToValueAtTime(.0001,s0+dur+.1);
  o.connect(g);g.connect(verb());o.start(s0);l.start(s0);o.stop(s0+dur+.15);l.stop(s0+dur+.15);noise({t,dur:.06,vol:vol*.4,type:"bandpass",freq:hz(n)*2,q:3,bus:verb()})}
function horn({t=0,n,dur=.4,vol=.1}){const a=ctx(),s0=a.currentTime+t,fl=a.createBiquadFilter(),g=a.createGain();
  fl.type="lowpass";fl.Q.value=.7;fl.frequency.setValueAtTime(400,s0);fl.frequency.linearRampToValueAtTime(1500,s0+.08);fl.frequency.exponentialRampToValueAtTime(900,s0+dur);
  g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(vol,s0+.07);g.gain.setValueAtTime(vol,s0+dur*.85);g.gain.exponentialRampToValueAtTime(.0001,s0+dur+.2);
  [-5,5].forEach(dt=>{const o=a.createOscillator();o.type="sawtooth";o.frequency.value=hz(n);o.detune.value=dt;o.connect(fl);o.start(s0);o.stop(s0+dur+.25)});
  const o2=a.createOscillator();o2.type="triangle";o2.frequency.value=hz(n);o2.connect(fl);o2.start(s0);o2.stop(s0+dur+.25);fl.connect(g);g.connect(verb())}
function strings({t=0,ns,dur=1,vol=.03}){ns.forEach((n,k)=>[-10,10].forEach(dt=>tone({t,n,type:"sawtooth",dur,vol,att:.25,cut:1800,detune:dt+k*2,bus:verb()})))}
function swell(t,dur,vol=.12){const a=ctx(),s0=a.currentTime+t,src=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();src.buffer=noiseBuf;src.loop=true;fl.type="highpass";fl.frequency.value=5000;
  g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(vol,s0+dur);g.gain.exponentialRampToValueAtTime(.0001,s0+dur+.8);src.connect(fl);fl.connect(g);g.connect(verb());src.start(s0);src.stop(s0+dur+.9)}
function roll(t,dur,vol=.35){for(let k=0;k*.05<dur;k++)tone({t:t+k*.05,f:98,slide:80,type:"sine",dur:.12,vol:vol*(.3+.7*k*.05/dur),att:.003})}
function harp(t,ns,gap=.035,vol=.1){ns.forEach((n,i)=>pluck(t+i*gap,n,vol,.6))}
function wub(t,n,{vol=.14,dur=.22,peak=1400,type="sawtooth",slide}={}){const a=ctx(),s0=a.currentTime+t,o=a.createOscillator(),fl=a.createBiquadFilter(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(hz(n),s0);if(slide)o.frequency.exponentialRampToValueAtTime(hz(slide),s0+dur);
  fl.type="lowpass";fl.Q.value=7;fl.frequency.setValueAtTime(180,s0);fl.frequency.linearRampToValueAtTime(peak,s0+Math.min(.07,dur*.4));fl.frequency.exponentialRampToValueAtTime(200,s0+dur);
  g.gain.setValueAtTime(.0001,s0);g.gain.linearRampToValueAtTime(vol,s0+.004);g.gain.setValueAtTime(vol,s0+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,s0+dur);o.connect(fl);fl.connect(g);g.connect(sfxBus);o.start(s0);o.stop(s0+dur+.05)}
function stab(t,ns,vol=.05,dur=.16){ns.forEach(n=>{brass({t,n,dur,vol});tone({t,n:n+12,type:"sawtooth",dur:dur*.8,vol:vol*.35,cut:3200,bus:verb()})})}
function snare(t,vol=.2){noise({t,dur:.13,vol,type:"bandpass",freq:1900,q:.9,bus:verb()});tone({t,f:220,slide:150,type:"triangle",dur:.07,vol:vol*.8})}
function riser(t,dur,vol=.12){const a=ctx(),s0=a.currentTime+t,src=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();src.buffer=noiseBuf;src.loop=true;fl.type="bandpass";fl.Q.value=3;fl.frequency.setValueAtTime(300,s0);fl.frequency.exponentialRampToValueAtTime(7000,s0+dur);
  g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(vol,s0+dur);g.gain.exponentialRampToValueAtTime(.0001,s0+dur+.05);src.connect(fl);fl.connect(g);g.connect(sfxBus);src.start(s0);src.stop(s0+dur+.1)}
const D={
  tap(){tone({n:84,dur:.05,vol:.15})},
  correct(){[76,79,84].forEach((n,i)=>tone({t:i*.06,n,dur:.09,vol:.16}))},
  wrong(){[67,63,58].forEach((n,i)=>tone({t:i*.08,n,dur:.12,vol:.18}));tone({f:200,slide:80,type:"triangle",dur:.25,vol:.25})},
  perfect(){const m=[[72,.1],[72,.1],[72,.1],[79,.3],[77,.1],[76,.1],[77,.1],[84,.5]];let t=0;m.forEach(([n,d])=>{tone({t,n,dur:d*.95,vol:.14});tone({t,n:n-12,type:"triangle",dur:d*.95,vol:.2});t+=d})},
  results(){[[72,.12],[76,.12],[74,.12],[71,.35]].reduce((t,[n,d])=>{tone({t,n,dur:d*.9,vol:.14});tone({t,n:n-24,type:"triangle",dur:d*.9,vol:.2});return t+d},0)},
  achievement(){[72,76,79,84,79,84,88].forEach((n,i)=>tone({t:i*.06,n,dur:.08,vol:.13,type:i%2?"square":"triangle"}))},
  secret(){[96,100,103,108,103,108].forEach((n,i)=>tone({t:i*.08,n,type:"triangle",dur:.25,vol:.12}));tone({t:.5,n:84,type:"square",dur:.4,vol:.06})},
  wipe(){[0,.14,.28].forEach(t=>{tone({t,n:96,type:"pulse",dur:.05,vol:.1});noise({t,dur:.04,vol:.08,freq:6000})});
   for(let k=0;k<10;k++)tone({t:.42+k*.045,n:60+k*3,type:"pulse",dur:.04,vol:.08});noise({t:.42,dur:.45,vol:.08,type:"bandpass",freq:800,sweep:4000,q:1});
   for(let k=0;k<6;k++)tone({t:.95+k*.05,n:90-k*4,type:"pulse12",dur:.04,vol:.07})},
  perfectDay(){for(let k=0;k<12;k++)noise({t:k*.04,dur:.03,vol:.06+k*.008,type:"bandpass",freq:1800,q:2});
   const m=[[72,.12],[76,.12],[79,.12],[84,.3],[79,.12],[84,.12],[88,.3],[86,.12],[84,.12],[86,.12],[91,.8]];let t=.5;
   m.forEach(([n,d])=>{tone({t,n,dur:d*.95,vol:.13});tone({t,n:n-5,type:"pulse",dur:d*.95,vol:.06});tone({t,n:n-24,type:"triangle",dur:d*.95,vol:.2});t+=d});
   [96,100,103,108].forEach((n,i)=>tone({t:t-.6+i*.06,n,type:"triangle",dur:.4,vol:.06}))},
  streak(){[[0,79],[.06,83],[.12,86],[.18,91]].forEach(([t,n])=>tone({t,n,dur:.07,vol:.12}));tone({t:.26,n:91,type:"pulse",dur:.25,vol:.1})},
  streakBig(){[[0,72,.1],[.1,76,.1],[.2,79,.1],[.3,84,.1],[.4,88,.1],[.5,91,.4]].forEach(([t,n,d])=>{tone({t,n,dur:d,vol:.12});tone({t,n:n-24,type:"triangle",dur:d,vol:.2})});[96,103].forEach((n,i)=>tone({t:.6+i*.08,n,type:"triangle",dur:.3,vol:.07}))},
  runover(){tone({f:900,slide:110,dur:.7,vol:.12});[[.75,60],[.9,55],[1.05,48]].forEach(([t,n])=>tone({t,n,type:"triangle",dur:.14,vol:.22}))},
  throw(){tone({f:300,slide:1400,type:"pulse",dur:.25,vol:.07});noise({dur:.25,vol:.08,type:"bandpass",freq:1000,sweep:5000,q:2});noise({t:.28,dur:.04,vol:.25,type:"bandpass",freq:1800,q:4});tone({t:.3,n:91,dur:.05,vol:.1})},
  cry(){const b=200+Math.random()*500,a=ctx(),s0=a.currentTime,o=a.createOscillator(),g=a.createGain(),l=a.createOscillator(),lg=a.createGain();
   o.setPeriodicWave(pulse(.25));o.frequency.setValueAtTime(b,s0);o.frequency.linearRampToValueAtTime(b*(1.3+Math.random()),s0+.12);o.frequency.linearRampToValueAtTime(b*.8,s0+.45);
   l.frequency.value=18+Math.random()*20;lg.gain.value=b*.15;l.connect(lg);lg.connect(o.frequency);
   g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(.1,s0+.02);g.gain.setValueAtTime(.1,s0+.35);g.gain.exponentialRampToValueAtTime(.0001,s0+.5);
   o.connect(g);g.connect(sfxBus);o.start(s0);l.start(s0);o.stop(s0+.55);l.stop(s0+.55)},
  exp(){for(let k=0;k<20;k++)tone({t:k*.04,n:60+k*1.5,type:"pulse",dur:.035,vol:.05});tone({t:.85,n:91,dur:.3,vol:.1})},
  whos(){for(let k=0;k<14;k++)noise({t:k*.035,dur:.03,vol:.05+k*.006,type:"bandpass",freq:2000,q:2});noise({t:.5,dur:.15,vol:.25,freq:3000});[[.52,72],[.62,79],[.72,84]].forEach(([t,n])=>{tone({t,n,dur:.12,vol:.13});tone({t,n:n-12,type:"triangle",dur:.12,vol:.18})})},
  copied(){tone({n:84,dur:.05,vol:.12});tone({t:.07,n:91,dur:.1,vol:.12})},
  hint(){[88,91].forEach((n,i)=>tone({t:i*.07,n,type:"triangle",dur:.2,vol:.1}))},
  tab(){[76,72].forEach((n,i)=>tone({t:i*.04,n,type:"pulse",dur:.04,vol:.09}))},
  wobble3(){[0,.35,.7].forEach(t=>{noise({t,dur:.05,vol:.25,type:"bandpass",freq:1800,q:5});tone({t:t+.02,f:300,slide:180,type:"triangle",dur:.08,vol:.2})});tone({t:1.05,n:96,dur:.06,vol:.15});noise({t:1.05,dur:.04,vol:.3,type:"highpass",freq:3000})},
  wild(){for(let i=0;i<8;i++)tone({t:i*.045,n:88-i*3,dur:.04,vol:.12});
   noise({t:.36,dur:.12,vol:.15,type:"highpass",freq:3000});
   [[.42,69,.09],[.51,72,.09],[.6,76,.09],[.69,75,.24]].forEach(([t,n,d])=>{tone({t,n,dur:d,vol:.14});tone({t,n:n-24,type:"triangle",dur:d,vol:.22})})},
  shiny(){for(let i=0;i<8;i++)tone({t:i*.045,n:88-i*3,dur:.04,vol:.1});
   [0,.11,.22].forEach((t0,k)=>{[100,104,107].forEach((n,i)=>tone({t:.4+t0+i*.03,n:n+k*2,type:"triangle",dur:.18,vol:.1}));noise({t:.4+t0,dur:.05,vol:.08,freq:8000})});
   [[.8,84,.1],[.9,88,.1],[1,91,.1],[1.1,96,.4]].forEach(([t,n,d])=>{tone({t,n,dur:d,vol:.12});tone({t,n:n-24,type:"triangle",dur:d,vol:.2})})},
  rustle(){[0,.09,.2].forEach(t=>noise({t,dur:.07,vol:.2,type:"bandpass",freq:2500+Math.random()*1500,q:2}))},
  star(){tone({f:3000,slide:900,type:"triangle",dur:.6,vol:.08});noise({dur:.6,vol:.06,type:"bandpass",freq:6000,sweep:1500,q:3});[[.62,84],[.72,88],[.82,91],[.92,96]].forEach(([t,n])=>tone({t,n,type:"pulse",dur:.4,vol:.08}));[96,100,103].forEach((n,i)=>tone({t:1+i*.07,n,type:"triangle",dur:.5,vol:.06}))},
  retro(){noise({dur:.03,vol:.25,type:"bandpass",freq:1500,q:4});tone({t:.05,f:60,type:"square",dur:.1,vol:.06});[[.3,84,.08],[.4,88,.08],[.5,96,.5]].forEach(([t,n,d])=>tone({t,n,type:"pulse",dur:d,vol:.1}))},
  colour(){[96,88,84].forEach((n,i)=>tone({t:i*.08,n,type:"pulse",dur:.07,vol:.08}));noise({t:.24,dur:.4,vol:.08,type:"bandpass",freq:500,sweep:7000,q:2});
   [[.3,"square",72],[.36,"pulse",76],[.42,"triangle",79],[.48,"pulse",84]].forEach(([t,type,n])=>tone({t,n,type,dur:.6,vol:.07}));[96,100,103,108].forEach((n,i)=>tone({t:.55+i*.05,n,type:"triangle",dur:.35,vol:.05}))},
  newYear(){const N=[[0,79,.1],[.12,79,.1],[.24,79,.1],[.36,84,.5],[.9,88,.18],[1.1,86,.18],[1.3,84,.18],[1.5,91,.6],[2.15,89,.14],[2.3,88,.14],[2.45,86,.14],[2.6,91,1.3]];
   N.forEach(([t,n,d])=>{tone({t,n,type:"square",dur:d,vol:.07});tone({t,n:n-12,type:"pulse",dur:d,vol:.05})});
   [[0,48],[.36,48],[.9,53],[1.5,55],[2.6,48]].forEach(([t,n])=>tone({t,n,type:"triangle",dur:.5,vol:.18}));
   [72,76,79,84].forEach((n,i)=>tone({t:2.6+i*.04,n,type:"triangle",dur:1.4,vol:.07}));
   [2.6,2.85,3.1,3.35].forEach(t=>noise({t,dur:.35,vol:.05,type:"bandpass",freq:5000,sweep:2000,q:1}))},
  nyPop(){tone({f:130,slide:40,type:"triangle",dur:.25,vol:.25});noise({dur:.08,vol:.12,type:"bandpass",freq:900,q:.8});for(let i=0;i<6;i++)noise({t:.15+i*.05+Math.random()*.03,dur:.03,vol:.05,type:"highpass",freq:6000})},
  evolve(){let t=0,d=.2;for(let k=0;k<14;k++){tone({t,n:k%2?76:72,type:"pulse",dur:d*.8,vol:.09});tone({t,n:k%2?64:60,type:"triangle",dur:d*.8,vol:.15});t+=d;d=Math.max(.06,d*.85)}
   noise({t,dur:.25,vol:.2,freq:4000});[[0,72,.12],[.12,76,.12],[.24,79,.12],[.36,84,.12],[.48,83,.12],[.6,84,.6]].forEach(([o,n,dd])=>{tone({t:t+.1+o,n,dur:dd*.95,vol:.12});tone({t:t+.1+o,n:n-24,type:"triangle",dur:dd*.95,vol:.2})})},
};
// Daily Poké Catch timing-matched pieces
D.wobble=()=>{noise({dur:.05,vol:.25,type:"bandpass",freq:1800,q:5});tone({t:.02,f:300,slide:180,type:"triangle",dur:.08,vol:.2})};
D.type=()=>tone({n:84+(Math.random()*3|0),type:"pulse12",dur:.02,vol:.045});
let evoTap=0;D.spin=()=>{evoTap++;const n=72+(evoTap%6)*2;for(let k=0;k<5;k++)tone({t:k*.03,n:n+k,type:"pulse12",dur:.025,vol:.07})};
let after=null;const flush=()=>{const f=after;after=null;if(f)setTimeout(()=>SND.play(f),450)};
D.caught=()=>{D.correct();flush()};
D.brokeFree=()=>{D.wrong();flush()};

// a made-up cry for the shadow that crosses the full moon (not any real Pokémon's cry): a low growl that rises into a roar and a fading scream
D.moonCry=()=>{
  [-28,0,31].forEach(dt=>tone({f:70,slide:118,type:"sawtooth",dur:.55,vol:.13,att:.08,cut:700,detune:dt}));
  noise({dur:.7,vol:.22,type:"bandpass",freq:260,sweep:520,q:6});
  [-35,0,22,48].forEach(dt=>tone({t:.45,f:150,slide:300,type:"sawtooth",dur:.55,vol:.12,att:.03,cut:2600,detune:dt}));
  for(let k=0;k<9;k++)tone({t:.5+k*.06,f:240+k*12,type:"square",dur:.05,vol:.05,cut:1800});
  noise({t:.45,dur:.6,vol:.16,type:"bandpass",freq:900,sweep:1800,q:3});
  [-20,0,25].forEach(dt=>tone({t:.98,f:620,slide:140,type:"sawtooth",dur:1.3,vol:.1,att:.02,cut:3000,detune:dt}));
  tone({t:.98,f:1240,slide:300,type:"square",dur:.9,vol:.035,cut:3500});
  noise({t:.98,dur:1.2,vol:.1,type:"bandpass",freq:1600,sweep:300,q:2});
  tone({t:.95,f:55,slide:32,type:"sine",dur:1.8,vol:.3,att:.02});noise({t:.95,dur:.5,vol:.18,type:"lowpass",freq:180})};
// sky events
D.meteor=()=>{[0,.05,.1,.15,.2].forEach((t,k)=>tone({t,n:96-k*2,type:"triangle",dur:.12,vol:.07-k*.01}));noise({dur:.35,vol:.05,type:"highpass",freq:5000})};
D.eclipse=()=>{tone({f:110,slide:82,type:"triangle",dur:2.2,vol:.16,att:.6});tone({f:165,slide:123,type:"sine",dur:2.2,vol:.1,att:.8});[0,.5,1,1.5].forEach((t,k)=>tone({t:.3+t,n:84-k*3,type:"sine",dur:.6,vol:.05}))};
// out in the field
D.flap=()=>{for(let k=0;k<10;k++)noise({t:k*.05,dur:.035,vol:.16-k*.012,type:"bandpass",freq:1400+Math.random()*600,q:2})};
D.rain=()=>{noise({dur:3,vol:.12,type:"highpass",freq:3500,att:.8});[0,.3,.7,1.1,1.6].forEach(t=>tone({t,n:88+(Math.random()*6|0),type:"sine",dur:.08,vol:.04}))};
D.berry=()=>{[0,.12,.22,.3].forEach((t,k)=>tone({t,n:76-k*2,type:"pulse12",dur:.06,vol:.08}))};
D.cap=()=>{[72,76,79,84].forEach((n,k)=>tone({t:k*.07,n,type:"pulse",dur:.08,vol:.08}))};
D.fireflies=()=>{for(let k=0;k<12;k++)tone({t:k*.09,n:84+[0,4,7,11,12,16][k%6],type:"sine",dur:.3,vol:.05})};
// collection: the Pokédex and Badge Case
D.dexNew=()=>{[[72,0],[76,.08],[79,.16],[84,.26]].forEach(([n,t])=>tone({t,n,type:"pulse",dur:.1,vol:.08}));tone({t:.26,n:88,type:"pulse12",dur:.3,vol:.06});tone({t:0,n:48,type:"triangle",dur:.4,vol:.12})};
D.dexSeen=()=>{tone({n:76,type:"pulse12",dur:.06,vol:.05});tone({t:.07,n:71,type:"pulse12",dur:.08,vol:.04})};
D.dexMaster=()=>{[79,83,86,91,95,98].forEach((n,k)=>tone({t:k*.06,n,type:"pulse",dur:.12,vol:.07}));tone({t:.36,n:103,type:"triangle",dur:.5,vol:.05})};
D.badge=()=>{[[67,0,.14],[67,.15,.08],[67,.24,.08],[72,.33,.5]].forEach(([n,t,d])=>{tone({t,n,type:"pulse",dur:d,vol:.08});tone({t,n:n-12,type:"triangle",dur:d,vol:.12})});[76,79].forEach(n=>tone({t:.33,n,type:"pulse12",dur:.5,vol:.05}))};
D.flee=()=>{[0,.07,.14,.21].forEach((t,k)=>noise({t,dur:.04,vol:.18,type:"bandpass",freq:900+k*150,q:4}));[[.32,79],[.4,76],[.48,72],[.56,67]].forEach(([t,n])=>tone({t,n,type:"pulse",dur:.07,vol:.1}));noise({t:.3,dur:.35,vol:.08,type:"bandpass",freq:3000,sweep:600,q:1.5})};

/* ---- music: a small step sequencer that plans a little ahead, and skips late notes rather than cramming them in ---- */


/* climb songs start */
/* harder-mode music: one song builder, five intensity levels (0 = the mode screen, 4 = the final stage). All made live by code. */
function climbSong(o){return {bpm:o.bpm,steps:64,play(i,t){
 const bar=Math.floor(i/16),s=i%16,c=o.ch[bar],L=o.lvl,r=c[0],sq=o.sq,B=musBus;
 if(o.calm){if(s===0)c.forEach((n,k)=>tone({t:t+k*.03,n,type:"triangle",dur:3.2,vol:.03,att:.5,bus:B}));
  if(s===0||s===8)tone({t,n:r-12,type:"sine",dur:1.4,vol:.06,att:.05,bus:B});
  if(s%4===2)tone({t,n:c[(s/4|0)%3]+12,type:"sine",dur:.5,vol:.02,att:.02,bus:B});
  const m=o.lead[bar];if(m)m.forEach(([q,n,d])=>{if(q===s)tone({t,n:n-12,type:sq?"triangle":"sine",dur:(d||1)*.3+.25,vol:.045,att:.04,bus:B})});
  if(s===0&&bar%2===0)noise({t,dur:2.2,vol:.012,type:"bandpass",freq:900,q:.4,bus:B});return}
 const kick=L===0?(s===0||s===10):L===1?(s%8===0||s===10):(s%4===0||(L>=3&&s===14)||(L>=4&&s===7));
 if(kick)tone({t,f:sq?140:165,slide:42,type:"sine",dur:.22,vol:sq?.42:.55,bus:B});
 if(L>=1&&(s===4||s===12))noise({t,dur:.14,vol:sq?.1:.15,type:"bandpass",freq:sq?2400:1500,q:.8,bus:B});
 if(L>=3&&(s===15||s===7&&L>=4))noise({t,dur:.05,vol:.05,type:"bandpass",freq:1900,q:.8,bus:B});
 if(L>=3&&bar===3&&s>=12)noise({t,dur:.07,vol:.04+.015*(s-12),type:"bandpass",freq:1600,q:.8,bus:B});
 if(L===0?s%4===2:L===1?s%2===0:true)noise({t,dur:.025,vol:(s%4===2?.045:.022)*(L?1:.7),freq:sq?7000:9000,bus:B});
 if(s===0)c.forEach((n,k)=>tone({t:t+k*.012,n,type:sq?"triangle":"sawtooth",dur:L?1.7:2.8,vol:sq?.032:.02,cut:sq?undefined:(1000+L*300),att:L?.08:.3,bus:B}));
 const bp=L===0?(s===0||s===8):L===1?(s%4===0||s===6||s===14):L===2?(s%2===0):true;
 if(bp)tone({t,n:r-12+(L>=2&&s%4===2?12:0),type:sq?"square":"sawtooth",dur:L>=3?.09:L?.18:.6,vol:sq?.045:.07,cut:sq?1000:520,bus:B});
 if(L>=2){const a=[0,1,2,1,2,0,1,2][s%8];tone({t,n:c[a]+(L>=4?24:12),type:"square",dur:.07,vol:sq?.022:.02,cut:3200,bus:B})}
 const m=o.lead[bar];
 if(L>=1&&m)m.forEach(([q,n,d])=>{if(q===s){if(sq)tone({t,n,type:"square",dur:(d||1)*.11,vol:.045,cut:4200,bus:B});else brass({t,n,dur:(d||1)*.12,vol:.045,bus:B})}});
 if(L===0&&m&&bar%2===1)m.forEach(([q,n])=>{if(q===s)tone({t,n,type:sq?"triangle":"sine",dur:.55,vol:.04,bus:B})});
 if(o.storm&&s===0&&bar%2===0)noise({t,dur:1.8,vol:.045,type:"bandpass",freq:380,q:.5,bus:B});
 if(L>=4&&bar===3&&(s===0||s===3||s===6))(sq?tone({t,n:c[2]+12,type:"square",dur:.14,vol:.05,bus:B}):brass({t,n:c[2]+12,dur:.15,vol:.05,bus:B}));
}}}
/* climb songs end */
const SONGS={
pkSinnoh:{bpm:96,steps:64,play(i,t){
  /* Sinnoh song: a calm, snowy walk with a soft bell melody. Am - F - C - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8)tone({t,f:110,slide:44,type:"sine",dur:.24,vol:.32,bus:B});
  if(s===12)noise({t,dur:.06,vol:.05,type:"bandpass",freq:3000,q:1,bus:B});
  tone({t,n:c[s%3]+(s%6<3?0:12),type:"triangle",dur:.22,vol:.07,bus:B});
  if(s===0)tone({t,n:c[0]-12,type:"sine",dur:1.6,vol:.12,bus:B});
  const M=[[[0,76,3],[4,79],[6,81],[8,76,4],[14,74]],[[0,72,3],[4,76],[6,77],[8,72,4],[14,76]],[[0,79,3],[4,76],[6,72],[8,74,4],[14,76]],[[0,74,3],[4,79],[6,83],[8,81,4],[14,79]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"sine",dur:(d||1)*.2,vol:.08,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.12,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkSinnoh:{bpm:96,steps:64,play(i,t){
  /* Sinnoh song: a calm, snowy walk with a soft bell melody. Am - F - C - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8)tone({t,f:110,slide:44,type:"sine",dur:.24,vol:.32,bus:B});
  if(s===12)noise({t,dur:.06,vol:.05,type:"bandpass",freq:3000,q:1,bus:B});
  tone({t,n:c[s%3]+(s%6<3?0:12),type:"triangle",dur:.22,vol:.07,bus:B});
  if(s===0)tone({t,n:c[0]-12,type:"sine",dur:1.6,vol:.12,bus:B});
  const M=[[[0,76,3],[4,79],[6,81],[8,76,4],[14,74]],[[0,72,3],[4,76],[6,77],[8,72,4],[14,76]],[[0,79,3],[4,76],[6,72],[8,74,4],[14,76]],[[0,74,3],[4,79],[6,83],[8,81,4],[14,79]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"sine",dur:(d||1)*.2,vol:.08,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.12,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkSinnoh:{bpm:96,steps:64,play(i,t){
  /* Sinnoh song: a calm, snowy walk with a soft bell melody. Am - F - C - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8)tone({t,f:110,slide:44,type:"sine",dur:.24,vol:.32,bus:B});
  if(s===12)noise({t,dur:.06,vol:.05,type:"bandpass",freq:3000,q:1,bus:B});
  tone({t,n:c[s%3]+(s%6<3?0:12),type:"triangle",dur:.22,vol:.07,bus:B});
  if(s===0)tone({t,n:c[0]-12,type:"sine",dur:1.6,vol:.12,bus:B});
  const M=[[[0,76,3],[4,79],[6,81],[8,76,4],[14,74]],[[0,72,3],[4,76],[6,77],[8,72,4],[14,76]],[[0,79,3],[4,76],[6,72],[8,74,4],[14,76]],[[0,74,3],[4,79],[6,83],[8,81,4],[14,79]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"sine",dur:(d||1)*.2,vol:.08,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.12,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkSinnoh:{bpm:96,steps:64,play(i,t){
  /* Sinnoh song: a calm, snowy walk with a soft bell melody. Am - F - C - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8)tone({t,f:110,slide:44,type:"sine",dur:.24,vol:.32,bus:B});
  if(s===12)noise({t,dur:.06,vol:.05,type:"bandpass",freq:3000,q:1,bus:B});
  tone({t,n:c[s%3]+(s%6<3?0:12),type:"triangle",dur:.22,vol:.07,bus:B});
  if(s===0)tone({t,n:c[0]-12,type:"sine",dur:1.6,vol:.12,bus:B});
  const M=[[[0,76,3],[4,79],[6,81],[8,76,4],[14,74]],[[0,72,3],[4,76],[6,77],[8,72,4],[14,76]],[[0,79,3],[4,76],[6,72],[8,74,4],[14,76]],[[0,74,3],[4,79],[6,83],[8,81,4],[14,79]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"sine",dur:(d||1)*.2,vol:.08,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.12,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkSinnoh:{bpm:96,steps:64,play(i,t){
  /* Sinnoh song: a calm, snowy walk with a soft bell melody. Am - F - C - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8)tone({t,f:110,slide:44,type:"sine",dur:.24,vol:.32,bus:B});
  if(s===12)noise({t,dur:.06,vol:.05,type:"bandpass",freq:3000,q:1,bus:B});
  tone({t,n:c[s%3]+(s%6<3?0:12),type:"triangle",dur:.22,vol:.07,bus:B});
  if(s===0)tone({t,n:c[0]-12,type:"sine",dur:1.6,vol:.12,bus:B});
  const M=[[[0,76,3],[4,79],[6,81],[8,76,4],[14,74]],[[0,72,3],[4,76],[6,77],[8,72,4],[14,76]],[[0,79,3],[4,76],[6,72],[8,74,4],[14,76]],[[0,74,3],[4,79],[6,83],[8,81,4],[14,79]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"sine",dur:(d||1)*.2,vol:.08,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.12,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkSinnoh:{bpm:96,steps:64,play(i,t){
  /* Sinnoh song: a calm, snowy walk with a soft bell melody. Am - F - C - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],c=CH[bar],B=musBus;
  if(s===0||s===8)tone({t,f:110,slide:44,type:"sine",dur:.24,vol:.32,bus:B});
  if(s===12)noise({t,dur:.06,vol:.05,type:"bandpass",freq:3000,q:1,bus:B});
  tone({t,n:c[s%3]+(s%6<3?0:12),type:"triangle",dur:.22,vol:.07,bus:B});
  if(s===0)tone({t,n:c[0]-12,type:"sine",dur:1.6,vol:.12,bus:B});
  const M=[[[0,76,3],[4,79],[6,81],[8,76,4],[14,74]],[[0,72,3],[4,76],[6,77],[8,72,4],[14,76]],[[0,79,3],[4,76],[6,72],[8,74,4],[14,76]],[[0,74,3],[4,79],[6,83],[8,81,4],[14,79]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"sine",dur:(d||1)*.2,vol:.08,bus:B});tone({t,n:n+12,type:"sine",dur:(d||1)*.12,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:132,steps:64,play(i,t){
  /* Hoenn song: an upbeat, brassy adventure march. D - Bm - G - A */
  const bar=Math.floor(i/16),s=i%16,CH=[[62,66,69],[59,62,66],[55,59,62],[57,61,64]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:46,type:"sine",dur:.18,vol:.42,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.1,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s===14)noise({t,dur:.06,vol:.06,type:"bandpass",freq:2000,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:8000,bus:B});
  tone({t,n:c[0]-24+[0,12,7,12][s%4],type:"triangle",dur:.12,vol:.16,bus:B});
  if(s===0||s===8)c.forEach((n,k)=>tone({t:t+k*.01,n,type:"square",dur:.5,vol:.018,cut:1800,bus:B}));
  const M=[[[0,74],[2,78],[4,81,2],[8,86,2],[12,85],[14,83]],[[0,81,2],[4,78],[6,74],[8,78,4],[14,74]],[[0,79],[2,83],[4,86,2],[8,83],[10,79],[12,83,2]],[[0,81,3],[4,85],[6,88],[8,86,4],[14,85]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){brass({t,n,dur:(d||1)*.12,vol:.05,bus:B});tone({t,n:n+12,type:"square",dur:(d||1)*.06,vol:.015,cut:3000,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:128,steps:64,play(i,t){
  /* Hoenn song: a breezy tropical chiptune with steel-drum style plucks. F - C - Dm - Bb */
  const bar=Math.floor(i/16),s=i%16,CH=[[53,57,60],[48,52,55],[50,53,57],[46,50,53]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:135,slide:46,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.08,vol:.08,type:"bandpass",freq:2600,q:.9,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.022,freq:8200,bus:B});
  tone({t,n:c[0]-12+[0,0,7,0,12,0,7,5][s%8],type:"triangle",dur:.1,vol:.15,bus:B});
  if(s%4===2)c.forEach((n,k)=>tone({t:t+k*.008,n:n+12,type:"sine",dur:.18,vol:.03,bus:B}));
  const M=[[[0,77],[2,81],[3,84],[6,81],[8,79,2],[12,77,2]],[[0,76],[2,79],[3,84],[6,79],[8,76,2],[12,72,2]],[[0,74],[2,77],[3,81],[6,86],[8,84,2],[12,81,2]],[[0,82],[2,81],[4,77],[6,74],[8,77,4],[14,79]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"sine",dur:(d||1)*.16,vol:.07,bus:B});tone({t,n:n+19,type:"sine",dur:.06,vol:.02,bus:B});tone({t,n,type:"pulse",dur:(d||1)*.07,vol:.02,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkHoenn:{bpm:128,steps:64,play(i,t){
  /* Hoenn song: a breezy tropical chiptune with steel-drum style plucks. F - C - Dm - Bb */
  const bar=Math.floor(i/16),s=i%16,CH=[[53,57,60],[48,52,55],[50,53,57],[46,50,53]],c=CH[bar],B=musBus;
  if(s===0||s===6||s===10)tone({t,f:135,slide:46,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.08,vol:.08,type:"bandpass",freq:2600,q:.9,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.022,freq:8200,bus:B});
  tone({t,n:c[0]-12+[0,0,7,0,12,0,7,5][s%8],type:"triangle",dur:.1,vol:.15,bus:B});
  if(s%4===2)c.forEach((n,k)=>tone({t:t+k*.008,n:n+12,type:"sine",dur:.18,vol:.03,bus:B}));
  const M=[[[0,77],[2,81],[3,84],[6,81],[8,79,2],[12,77,2]],[[0,76],[2,79],[3,84],[6,79],[8,76,2],[12,72,2]],[[0,74],[2,77],[3,81],[6,86],[8,84,2],[12,81,2]],[[0,82],[2,81],[4,77],[6,74],[8,77,4],[14,79]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"sine",dur:(d||1)*.16,vol:.07,bus:B});tone({t,n:n+19,type:"sine",dur:.06,vol:.02,bus:B});tone({t,n,type:"pulse",dur:(d||1)*.07,vol:.02,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkJohto:{bpm:120,steps:64,play(i,t){
  /* Johto song: a gentle chiptune walk with a temple-bell feel. G - Em - C - D */
  const bar=Math.floor(i/16),s=i%16,CH=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:130,slide:48,type:"sine",dur:.18,vol:.36,bus:B});
  if(s===4||s===12)noise({t,dur:.09,vol:.08,type:"bandpass",freq:2400,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.025,freq:7800,bus:B});
  tone({t,n:c[0]-12+[0,7,12,14][s%4],type:"triangle",dur:.11,vol:.15,bus:B});
  if(s===0){tone({t,n:c[0]+24,type:"sine",dur:1.6,vol:.05,bus:B});tone({t,n:c[0]+31,type:"sine",dur:1.2,vol:.025,bus:B})}
  const M=[[[0,74],[2,79],[4,81],[6,83,2],[10,81],[12,79,2]],[[0,76],[2,79],[4,83],[6,79,3],[12,76],[14,74]],[[0,72],[2,76],[4,79],[6,84,2],[10,83],[12,79,2]],[[0,81],[2,78],[4,74],[6,78],[8,81,4],[14,86]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.055,bus:B});tone({t,n:n+12,type:"pulse",dur:(d||1)*.06,vol:.018,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
pkKanto:{bpm:128,steps:64,play(i,t){
  /* Kanto song: a cheerful chiptune route march. C - Am - F - G */
  const bar=Math.floor(i/16),s=i%16,CH=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],c=CH[bar],B=musBus;
  if(s%4===0)tone({t,f:140,slide:50,type:"sine",dur:.18,vol:.38,bus:B});
  if(s===4||s===12)noise({t,dur:.1,vol:.09,type:"bandpass",freq:2600,q:.8,bus:B});
  if(s%2===0)noise({t,dur:.02,vol:.03,freq:7500,bus:B});
  tone({t,n:c[0]-12+[0,7,12,7][s%4],type:"triangle",dur:.11,vol:.16,bus:B});
  if(s%2===1)tone({t,n:c[(s>>1)%3]+12,type:"pulse",dur:.06,vol:.03,bus:B});
  const M=[[[0,72],[2,76],[4,79],[6,84,2],[10,79],[12,76,2]],[[0,81],[2,79],[4,76],[6,72,3],[12,76],[14,79]],[[0,77],[2,81],[4,84],[6,81],[8,77],[10,76,2],[14,77]],[[0,79],[2,74],[4,71],[6,74],[8,79,4],[14,74]]];
  M[bar].forEach(([q,n,d])=>{if(q===s){tone({t,n,type:"square",dur:(d||1)*.11,vol:.06,bus:B});tone({t,n:n-4,type:"pulse",dur:(d||1)*.09,vol:.025,bus:B})}})
 }},
 pkClimb0:climbSong({bpm:116,lvl:0,sq:true,ch:[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],lead:[null,[[0,72],[2,76],[4,79],[8,77],[12,76]],null,[[0,74],[4,71],[8,67]]]}),
 pkClimb1:climbSong({bpm:134,lvl:1,sq:true,ch:[[62,65,69],[58,62,65],[60,64,67],[57,61,64]],lead:[[[0,74],[2,77],[4,81],[6,79],[8,77],[12,74]],[[0,77],[4,74],[8,70,2]],[[0,76],[2,79],[4,84],[8,79]],[[0,81],[4,79],[6,76],[8,73,3]]]}),
 pkClimb2:climbSong({bpm:144,lvl:2,sq:true,ch:[[52,55,59],[48,52,55],[50,54,57],[47,51,54]],lead:[[[0,76],[2,79],[4,83],[6,81],[8,79],[10,76]],[[0,79],[2,76],[4,72],[8,76,2]],[[0,78],[2,81],[4,86],[8,83]],[[0,83],[2,81],[4,78],[6,75],[8,71,2]]]}),
 pkClimb3:climbSong({bpm:154,lvl:3,sq:true,ch:[[55,58,62],[51,55,58],[53,57,60],[50,54,57]],lead:[[[0,79],[2,82],[4,86],[6,84],[8,82],[11,79]],[[0,82],[3,79],[6,75],[8,79,2]],[[0,81],[2,84],[4,89],[8,86]],[[0,86],[2,84],[4,81],[6,78],[8,74,2]]]}),
 pkClimb4:climbSong({bpm:166,lvl:4,sq:true,ch:[[59,62,66],[55,59,62],[57,61,64],[54,58,61]],lead:[[[0,83],[2,86],[4,90],[6,88],[8,86],[10,83],[12,86]],[[0,86],[2,83],[4,79],[6,83],[8,86,2]],[[0,85],[2,88],[4,93],[8,90]],[[0,90],[2,88],[4,85],[6,82],[8,78],[12,82]]]}),
 pkClimbC1:climbSong({bpm:83,lvl:0,calm:true,sq:true,ch:[[62,65,69],[58,62,65],[60,64,67],[57,61,64]],lead:[[[0,74],[2,77],[4,81],[6,79],[8,77],[12,74]],[[0,77],[4,74],[8,70,2]],[[0,76],[2,79],[4,84],[8,79]],[[0,81],[4,79],[6,76],[8,73,3]]]}),
 pkClimbC2:climbSong({bpm:89,lvl:0,calm:true,sq:true,ch:[[52,55,59],[48,52,55],[50,54,57],[47,51,54]],lead:[[[0,76],[2,79],[4,83],[6,81],[8,79],[10,76]],[[0,79],[2,76],[4,72],[8,76,2]],[[0,78],[2,81],[4,86],[8,83]],[[0,83],[2,81],[4,78],[6,75],[8,71,2]]]}),
 pkClimbC3:climbSong({bpm:95,lvl:0,calm:true,sq:true,ch:[[55,58,62],[51,55,58],[53,57,60],[50,54,57]],lead:[[[0,79],[2,82],[4,86],[6,84],[8,82],[11,79]],[[0,82],[3,79],[6,75],[8,79,2]],[[0,81],[2,84],[4,89],[8,86]],[[0,86],[2,84],[4,81],[6,78],[8,74,2]]]}),
 pkClimbC4:climbSong({bpm:103,lvl:0,calm:true,sq:true,ch:[[59,62,66],[55,59,62],[57,61,64],[54,58,61]],lead:[[[0,83],[2,86],[4,90],[6,88],[8,86],[10,83],[12,86]],[[0,86],[2,83],[4,79],[6,83],[8,86,2]],[[0,85],[2,88],[4,93],[8,90]],[[0,90],[2,88],[4,85],[6,82],[8,78],[12,82]]]}),
 pkMenu:{bpm:140,steps:64,play(i,t){ // route theme, now the menu song: C Am F G chiptune
   const bar=Math.floor(i/16),s=i%16;
   const mel=[[76,79,84,0,83,79,76,79],[81,0,84,81,76,0,72,76],[77,81,84,86,84,81,77,0],[79,83,86,0,84,83,79,74]][bar];
   if(s%2===0){const n=mel[s/2];if(n)tone({t,n,dur:.17,vol:.07,bus:musBus})}
   const bass=[48,45,41,43][bar];
   if(s%2===0)tone({t,n:bass+(s%4===2?12:0),type:"triangle",dur:.18,vol:.22,bus:musBus});
   if(s%4===0)tone({t,f:120,slide:50,type:"triangle",dur:.08,vol:.25,bus:musBus});
   if(s===4||s===12)noise({t,dur:.08,vol:.1,type:"highpass",freq:2500,bus:musBus});
   if(s%2===1)noise({t,dur:.025,vol:.04,freq:9000,bus:musBus});
 }},
 pkB:{bpm:120,steps:64,play(i,t){ // Battle B, "legendary": slow, heavy, ominous (Dm Bb Gm A)
   const bar=Math.floor(i/16),s=i%16;
   const mel=[[74,0,0,0,77,0,76,0],[74,0,72,0,70,0,0,0],[70,0,72,74,75,0,74,72],[73,0,0,0,76,0,79,0]][bar];
   if(s%2===0){const n=mel[s/2];if(n){const len=(mel[s/2+1]===0?(mel[s/2+2]===0?3:2):1)*.25;tone({t,n,type:"pulse",dur:len,vol:.08,bus:musBus});tone({t,n:n-12,type:"pulse12",dur:len,vol:.03,bus:musBus})}}
   const root=[38,34,43,45][bar];if(s%2===0)tone({t,n:root-12+(s%4===2?12:0),type:"triangle",dur:.2,vol:.24,bus:musBus});
   const tri=[[62,65,69],[58,62,65],[55,58,62],[57,61,64]][bar];tone({t,n:tri[s%3]+12,type:"pulse12",dur:.05,vol:.018,bus:musBus});
   if(s%8===0)tone({t,f:110,slide:40,type:"triangle",dur:.18,vol:.35,bus:musBus});
   if(s%8===4)noise({t,dur:.16,vol:.15,type:"highpass",freq:1500,bus:musBus});
   if(s%4===2)noise({t,dur:.02,vol:.04,freq:9000,bus:musBus});
   if(bar===3&&s>=8&&s%2===0)tone({t,f:180-s*6,slide:70,type:"triangle",dur:.12,vol:.25,bus:musBus});
 }},
 pk:{bpm:166,steps:64,play(i,t){ // battle theme for questions: Am F G E, driving and tense
   const bar=Math.floor(i/16),s=i%16;
   const mel=[[69,72,76,0,74,72,71,72],[77,0,76,74,72,0,69,72],[74,76,79,0,77,76,74,71],[76,0,80,0,83,0,80,76]][bar];
   if(s%2===0){const n=mel[s/2];if(n)tone({t,n,type:"pulse",dur:.13,vol:.075,bus:musBus})}
   const root=[45,41,43,40][bar];tone({t,n:root+(s%2?12:0),type:"triangle",dur:.08,vol:.2,bus:musBus});
   const tri=[[69,72,76],[65,69,72],[67,71,74],[64,68,71]][bar];tone({t,n:tri[s%3]+12,type:"pulse12",dur:.05,vol:.022,bus:musBus});
   if(s%4===0)tone({t,f:130,slide:45,type:"triangle",dur:.08,vol:.3,bus:musBus});
   if(s%8===4)noise({t,dur:.1,vol:.13,type:"highpass",freq:2000,bus:musBus});
   if(s%2===1)noise({t,dur:.02,vol:.04,freq:9000,bus:musBus});
   if(bar===3&&s>=12)noise({t,dur:.05,vol:.08,type:"highpass",freq:2500,bus:musBus});
 }},
 pkTown:{bpm:104,steps:64,play(i,t){ // cozy town tune for the Endless screen: F Dm Bb C
   const bar=Math.floor(i/16),s=i%16;
   const mel=[[72,0,69,72,77,0,76,74],[74,0,72,69,65,0,0,0],[70,74,77,0,79,77,74,72],[72,0,74,76,79,0,0,0]][bar];
   if(s%2===0){const n=mel[s/2];if(n)tone({t,n,type:"pulse",dur:.24,vol:.07,bus:musBus})}
   const root=[41,38,46,48][bar];if(s%4===0)tone({t,n:root+(s%8===4?7:0),type:"triangle",dur:.3,vol:.22,bus:musBus});
   const tri=[[65,69,72],[62,65,69],[62,65,70],[64,67,72]][bar];if(s%4===2)tri.forEach(n=>tone({t,n,type:"pulse12",dur:.12,vol:.02,bus:musBus}));
   if(s%2===0)noise({t,dur:.02,vol:.025,freq:9000,bus:musBus});
 }},
 mEclipse:{bpm:72,steps:64,play(i,t){ // Poké eclipse: an eerie chiptune in C minor, a slow pulse lead, a tritone arpeggio and a ticking clock
   const bar=Math.floor(i/16),s=i%16;const root=[36,32,34,31][bar];
   if(s%4===0)tone({t,n:root+(s===8?6:0),type:"triangle",dur:.6,vol:.2,bus:musBus});
   if(s%2===0){const ar=[0,3,6,3][s/2%4];tone({t,n:root+24+ar,type:"pulse12",dur:.12,vol:.03,bus:musBus})}
   const lead={0:72,6:71,8:68,12:66}[s];if(lead&&bar!==2)tone({t,n:lead-(bar===3?1:0),type:"pulse",dur:.9,vol:.045,cut:2200,bus:musBus});
   if(s%4===2)noise({t,dur:.02,vol:.035,type:"highpass",freq:7000,bus:musBus});
   if(s===0&&bar===3)noise({t,dur:1.2,vol:.04,type:"bandpass",freq:400,sweep:1600,q:5,bus:musBus});
 }},
 mBlood:{bpm:104,steps:64,play(i,t){ // Poké blood moon: a frantic 8-bit battle loop in E phrygian with a pounding square bass and a shrieking arpeggio
   const bar=Math.floor(i/16),s=i%16;const root=[40,41,40,38][bar];
   tone({t,n:root+([0,0,12,0,1,0,12,0][s%8]),type:"square",dur:.1,vol:.06,cut:1400,bus:musBus});
   if(s%4===0)tone({t,f:130,slide:45,type:"triangle",dur:.12,vol:.3,bus:musBus});
   if(s===4||s===12)noise({t,dur:.1,vol:.13,type:"bandpass",freq:1800,q:.8,bus:musBus});
   if(s%2===1)noise({t,dur:.02,vol:.04,freq:9000,bus:musBus});
   if(bar%2===1&&s>=8){const ar=[0,1,4,7,10,7,4,1][s-8];tone({t,n:76+ar,type:"pulse12",dur:.08,vol:.035,bus:musBus})}
   if(s===0&&bar%2===0)[64,70].forEach(n=>tone({t,n,type:"pulse",dur:1.1,vol:.03,cut:2600,bus:musBus}));
 }},
 mCalm:{bpm:64,steps:64,play(i,t){ // Poké calm moon: a soft 8-bit lullaby in G, triangle arpeggios and a quiet pulse melody, no drums
   const bar=Math.floor(i/16),s=i%16;const ch=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]][bar];
   if(s%2===0)tone({t,n:ch[(s/2)%3]+12,type:"triangle",dur:.5,vol:.07,bus:musBus});
   if(s===0||s===8)tone({t,n:ch[0]-12,type:"triangle",dur:1.2,vol:.14,bus:musBus});
   const mel={0:79,4:78,6:76,10:74,12:71}[s];if(mel&&bar!==3)tone({t,n:mel-(bar===2?2:0),type:"pulse12",dur:.7,vol:.03,cut:2600,bus:musBus});
 }},
 mRain:{bpm:76,steps:64,play(i,t){ // rain: a soft, wistful chiptune in A minor with plinking raindrops and a gentle pulse
   const bar=Math.floor(i/16),s=i%16;const ch=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]][bar];
   if(s===0)ch.forEach(n=>tone({t,n,type:"triangle",dur:2.8,vol:.03,att:.4,bus:musBus}));
   if(s%4===0)tone({t,n:ch[0]-12+(s===8?7:0),type:"triangle",dur:.5,vol:.13,bus:musBus});
   const mel=[[0,76],[4,74],[6,72],[10,71],[12,69]];if(bar!==3)mel.forEach(([q,n])=>{if(q===s)tone({t,n:n-(bar===1?2:0),type:"pulse",dur:.45,vol:.035,cut:2400,bus:musBus})});
   if(Math.random()<.22)tone({t:t+Math.random()*.1,n:[84,88,91,93,96][Math.random()*5|0],type:"sine",dur:.12,vol:.025,att:.002,bus:musBus});
   if(s%2===1)noise({t,dur:.06,vol:.018,type:"highpass",freq:6500,bus:musBus});
 }}
};
let want="lobby",cur=null,timer=null,step=0,nextT=0,src=null;
/* Songs play from small recorded loops of the same code-made music (smoother on slow devices). Until a file has loaded,
   or if it can't load, the song is made live by the sequencer instead. */
// Test switch: the recorded loops are only used with ?music=files in the address; everyone else gets the live code music.
const FILEMODE=false;  // recorded loops are parked on the possible-updates branch
const FILES=FILEMODE?(G.music||{}):{},BUF={},LOADING={};
const decode=ab=>new Promise((res,rej)=>{const p=A.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)});
function load(k){if(!FILES[k]||BUF[k]||LOADING[k])return LOADING[k];
  LOADING[k]=fetch(G.musicBase+k+".mp3").then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(decode).then(b=>{BUF[k]=b;if(cur===k&&!src)startSong(k)}).catch(noop);return LOADING[k]}
function preload(){if(!A)return;const ks=[...new Set(Object.values(G.songs))];ks.sort((a,b)=>(b===G.songs[want])-(a===G.songs[want]));ks.reduce((p,k)=>p.then(()=>load(k)),Promise.resolve())}
function schedule(){const S=SONGS[cur];if(!S)return;const n=window.SKY?SKY.now().night:0;if(Math.abs(n-NIGHT)>.01)setNight(n);const dt=60/(S.bpm*(1-.1*NIGHT))/4,now=A.currentTime;
  if(nextT<now+.02){const skip=Math.ceil((now+.05-nextT)/dt);step=(step+skip)%S.steps;nextT+=skip*dt}
  while(nextT<now+.6){try{S.play(step,nextT-now);if(NIGHT>.05&&step%32===0)tone({t:nextT-now,n:[84,86,88,91,93,96][Math.random()*6|0],type:"sine",dur:1.6,vol:.03*NIGHT,att:.01,bus:musBus})}catch(e){}step=(step+1)%S.steps;nextT+=dt}}
function startSong(k){
  clearInterval(timer);timer=null;if(src){const s=src;src=null;try{s.stop(A.currentTime+1.2)}catch(e){}}
  if(musBus&&musBus!==musRoot){const g=musBus;g.gain.setTargetAtTime(0,A.currentTime,.12);setTimeout(()=>{try{g.disconnect()}catch(e){}},1500)}
  musBus=musRoot;cur=k;delete SONGS.pad;if(!k)return;
  musBus=A.createGain();musBus.gain.setValueAtTime(.0001,A.currentTime);musBus.gain.setTargetAtTime(1,A.currentTime,.2);musBus.connect(musRoot);
  const f=FILES[k],b=BUF[k];
  if(f&&b){src=A.createBufferSource();src.buffer=b;src.loop=true;src.loopStart=f.pad;src.loopEnd=f.pad+f.L;const g=A.createGain();g.gain.value=f.gain;src.connect(g);g.connect(musBus);src.start(A.currentTime+.03,f.pad);return}
  load(k);step=0;nextT=A.currentTime+.12;timer=setInterval(schedule,90)}
// sky events change the menu and summary music: something darker during an eclipse, scarier for a blood moon, calmer for a super or blue moon
function moodSong(w){if(w!=="lobby"&&w!=="endless")return null;if(window.__raining&&SONGS.mRain)return "mRain";const e=window.EV&&EV.today&&EV.today();if(!e)return null;const n=window.SKY?SKY.isNight():false;
  if(!n&&e.solar)return "mEclipse";if(n&&e.lunar==="total")return "mBlood";if(n&&e.lunar)return "mEclipse";if(n&&(e.supermoon||e.blue))return "mCalm";return null}
function applyMusic(){const k=st.mu&&A&&A.state==="running"&&!document.hidden&&Date.now()>=holdUntil?(moodSong(want)||(want==="lobby"&&window.__lobbySong&&SONGS[window.__lobbySong]?window.__lobbySong:null)||G.songs[want]||null):null;if(k!==cur)startSong(k)}
SND.refresh=()=>{if(A)applyMusic()};setInterval(()=>{if(A&&st.mu)applyMusic()},30000);
function wake(){if(!(st.fx||st.mu))return;ctx();if(st.mu)preload();if(A.state!=="running")A.resume().then(applyMusic,noop);else applyMusic()}
SND.on=()=>st.fx;
SND.state=()=>({music:cur,want,audio:A?A.state:"none",file:!!src});
SND.play=(name,...a)=>{if(!st.fx||document.hidden)return;const f=D[name];if(!f)return;ctx();if(A.state!=="running")A.resume().catch(noop);try{f(...a)}catch(e){}};
SND.music=k=>{want=k;if(A)applyMusic()};
SND.hold=ms=>{holdUntil=Date.now()+ms;if(A)applyMusic();setTimeout(()=>{if(A)applyMusic()},ms+50)};
SND.retro=on=>setRetro(!!on);
["pointerdown","touchend","keydown","click"].forEach(ev=>addEventListener(ev,wake,{capture:true,passive:true}));
document.addEventListener("visibilitychange",()=>{if(!A)return;if(document.hidden){applyMusic();A.suspend().catch(noop)}else if(st.fx||st.mu)A.resume().then(applyMusic,noop)});

/* ---- taps on buttons, tabs and links ---- */
document.addEventListener("click",e=>{
  const el=e.target.closest&&e.target.closest("button,summary,a,[role=tab]");if(!el||el.closest("#snd"))return;
  if(el.matches(".opt")||el.closest(G.skipTap))return;
  if(el.matches(".tab")){SND.music("lobby");return SND.play("tab")}
  if(/copy/i.test(el.id||""))return SND.play("copied");
  if(el.matches("summary")&&el.closest("#ach-root"))return SND.play("hint");
  SND.play("tap");
},true);

/* ---- the speaker button and its two switches ---- */
const SPK='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>';
const ICON_ON=SPK+'<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICON_OFF=SPK+'<path d="m16 9 6 6m0-6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const css=document.createElement("style");css.textContent=`
#snd{position:fixed;bottom:calc(14px + env(safe-area-inset-bottom));right:14px;z-index:1003;font:600 14px/1.3 ${G.font}}
#snd-btn{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;cursor:pointer;border:2px solid ${G.edge};background:${G.bg};color:${G.fg};box-shadow:0 3px 0 ${G.edge}}
#snd-btn:focus-visible{outline:3px solid ${G.accent};outline-offset:2px}
#snd-pop{position:absolute;right:0;bottom:52px;min-width:210px;padding:12px 14px;border-radius:12px;background:${G.bg};color:${G.fg};border:2px solid ${G.edge};box-shadow:0 8px 24px rgba(0,0,0,.35)}
#snd-pop[hidden]{display:none}
#snd-pop label{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:6px 0;cursor:pointer}
#snd-pop input{width:20px;height:20px;accent-color:${G.accent};cursor:pointer}
#snd-pop .vol input{width:110px;height:auto}
body.tw-panel #snd{bottom:8px;right:8px}body.tw-panel #snd-btn{width:34px;height:34px}`;
document.head.appendChild(css);
const box=document.createElement("div");box.id="snd";
box.innerHTML=`<button id="snd-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Sound settings"></button>
<div id="snd-pop" hidden><label>Sound effects <input type="checkbox" id="snd-fx"></label><label>Music <input type="checkbox" id="snd-mu"></label><label class="vol">Volume <input type="range" id="snd-vol" min="0" max="1" step="0.05" aria-label="Volume"></label></div>`;
document.body.appendChild(box);
const btn=box.querySelector("#snd-btn"),pop=box.querySelector("#snd-pop"),fx=box.querySelector("#snd-fx"),mu=box.querySelector("#snd-mu"),vol=box.querySelector("#snd-vol");vol.value=st.vol;
vol.oninput=()=>{st.vol=+vol.value;if(master)master.gain.setTargetAtTime(.9*st.vol,A.currentTime,.03)};vol.onchange=()=>{save();SND.play("tap")};
const paint=()=>{fx.checked=st.fx;mu.checked=st.mu;btn.innerHTML=st.fx||st.mu?ICON_ON:ICON_OFF;btn.setAttribute("aria-label","Sound settings: "+(st.fx||st.mu?"on":"off"))};paint();
btn.onclick=()=>{pop.hidden=!pop.hidden;btn.setAttribute("aria-expanded",String(!pop.hidden))};
document.addEventListener("click",e=>{if(!pop.hidden&&!box.contains(e.target)){pop.hidden=true;btn.setAttribute("aria-expanded","false")}});
fx.onchange=()=>{st.fx=fx.checked;save();paint();wake();if(st.fx)SND.play("tap")};
mu.onchange=()=>{st.mu=mu.checked;save();paint();wake();if(A)applyMusic()};

/* ---- hooks into the game ---- */
const allX=qs=>!!qs&&qs.length>0&&qs.every(q=>q&&q.t==="x");
const matchSong=()=>S&&(allX(S.qs)||allX(S.pool))?"og":"match";
const _q=question;question=function(){_q.apply(this,arguments);SND.music(matchSong())};
const _eq=endlessQ;endlessQ=function(){_eq.apply(this,arguments);SND.music(matchSong())};
const _ea=endlessAnswer;endlessAnswer=function(btn){const ok=!!(S&&S.cur)&&btn.dataset.o===S.cur.a,prev=S?S.streak:0;_ea.apply(this,arguments);
  const s=S?S.streak:0;after=ok?(s>0&&s%5===0?(s===10||s%25===0?"streakBig":"streak"):null):(prev>=3?"runover":null)};
const _r=results;results=function(fresh){_r.apply(this,arguments);SND.music("lobby");if(!fresh||!S||!S.qs)return;
  const n=S.marks.filter(Boolean).length,t=S.qs.length,dailyish=S.mode==="main"||S.mode==="daily";
  if(n===t&&t>0){let day=false;try{day=dailyish&&typeof allPerfectToday==="function"&&allPerfectToday()}catch(e){}SND.play(day?"perfectDay":"perfect")}
  else{SND.play("results");setTimeout(()=>SND.play("exp"),700)}};
const _sv=setView;setView=function(){_sv.apply(this,arguments);SND.music("lobby")};
const _ev=endlessView;endlessView=function(){_ev.apply(this,arguments);SND.music("lobby")};
const _ee=endlessEnd;endlessEnd=function(){_ee.apply(this,arguments);SND.music("endless")};
const _a=answer;answer=function(){after=null;_a.apply(this,arguments)};

})();
/* answer log: every answer in every mode, kept on this device for future XP */
(()=>{if(typeof answer!=="function"||typeof endlessAnswer!=="function"||typeof dayKey==="undefined")return;const K="pokecatch:alog";
 const log=(mode,q,ok)=>{if(!q||!q.id)return;try{const L=JSON.parse(localStorage.getItem(K)||"{}");(L[dayKey]=L[dayKey]||[]).push(mode+"|"+q.id+"|"+(ok?1:0));localStorage.setItem(K,JSON.stringify(L))}catch(e){}};
 const modeOf=()=>!S?"?":S.mode==="daily"&&S.t?"daily-"+S.t:S.mode==="season"&&S.title?"topic:"+S.title:S.mode||"?";
 const fa=answer;answer=function(btn){const q=S&&S.qs&&S.qs[S.i],m=modeOf(),ok=!!q&&btn&&btn.dataset.o===q.a;const r=fa.apply(this,arguments);if(q)log(m,q,ok);return r};
 const fe=endlessAnswer;endlessAnswer=function(btn){const q=S&&S.cur,ok=!!q&&btn&&btn.dataset.o===q.a;const r=fe.apply(this,arguments);if(q)log("endless",q,ok);return r};
 const wrap=(o,mode)=>{const w=window[o];if(w&&w.collect&&!w.collect.__l){const f=w.collect;w.collect=function(q){if(!window.__nolog)log(mode,q,true);return f.apply(this,arguments)};w.collect.__l=1}};
 wrap("__locker","crate");wrap("__dex","grass");window.__alog=log;
})();
/* New Year's fireworks: the first time the game is opened on January 1 (local time), once per year. Tap to close. */
(()=>{const C={pfx:"pokecatch",top:"Happy New Year!",snd:"evolve",ms:9000,colors:["#ffcb05","#e3350d","#3fc4f5","#48d068","#ff8bd0","#ffffff"],css:`#ny{position:fixed;inset:0;z-index:20000;pointer-events:none;transition:opacity .4s}
#ny.out{opacity:0}#ny canvas{position:absolute;inset:0;width:100%;height:100%}
.ny-t{position:absolute;left:50%;top:22%;transform:translate(-50%,-50%);text-align:center;color:#fff;pointer-events:auto;width:max-content;max-width:94vw;padding:14px 34px 16px;border-radius:18px;background:rgba(8,14,40,.6);animation:nyIn 1s ease-out both;text-shadow:0 2px 10px rgba(0,0,0,.6)}
.ny-x{position:absolute;top:6px;right:8px;border:0;background:none;color:#fff;font-size:18px;cursor:pointer;opacity:.8;padding:4px}.ny-x:hover{opacity:1}
.ny-t span{display:block;white-space:nowrap}.ny-t b{display:block;line-height:1}
@keyframes nyIn{from{opacity:0;transform:translate(-50%,-40%) scale(.9)}to{opacity:1;transform:translate(-50%,-50%)}}
@media (prefers-reduced-motion:reduce){.ny-t{animation:none}}
.ny-t span{font-family:var(--px,monospace);font-size:30px;color:#ffcb05}.ny-t b{font-family:var(--px,monospace);font-size:64px}`},K=C.pfx+":newyear";
 function show(year){if(document.getElementById("ny"))return;year=year||new Date().getFullYear();
  const RM=matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const o=document.createElement("div");o.id="ny";o.setAttribute("role","dialog");o.setAttribute("aria-label",`Happy New Year ${year}`);
  o.innerHTML=`<canvas aria-hidden="true"></canvas><div class="ny-t"><button class="ny-x" type="button" aria-label="Close">✕</button><span>${C.top}</span><b>${year}</b></div>`;
  const st=document.createElement("style");st.textContent=C.css;o.appendChild(st);document.body.appendChild(o);
  const cv=o.querySelector("canvas"),x=cv.getContext("2d"),dpr=Math.min(2,devicePixelRatio||1);let W,H;
  const size=()=>{W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0)};size();addEventListener("resize",size);
  const cols=C.colors,P=[],R=[];let t0=performance.now(),next=0,raf,done=false;const phone=W<600;
  try{window.SND&&SND.play("newYear")}catch(e){}let lastPop=0;
  function launch(){R.push({x:W*(.15+Math.random()*.7),y:H,vx:(Math.random()-.5)*1.2,vy:-(H*.0105+Math.random()*H*.004),c:cols[Math.random()*cols.length|0],ty:H*(.15+Math.random()*.3)})}
  function burst(r){const now=performance.now();if(now-lastPop>250){lastPop=now;try{window.SND&&SND.play("nyPop")}catch(e){}}const n=phone?46:80,ring=Math.random()<.35;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s=ring?3.2:1+Math.random()*3.4;
   P.push({x:r.x,y:r.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,c:Math.random()<.2?"#fff":r.c})}}
  function frame(now){const el=now-t0;x.globalCompositeOperation="destination-out";x.fillStyle="rgba(0,0,0,.22)";x.fillRect(0,0,W,H);x.globalCompositeOperation="lighter";
   if(el<C.ms&&now>next){launch();if(Math.random()<.4)launch();next=now+380+Math.random()*420}
   for(let i=R.length-1;i>=0;i--){const r=R[i];r.x+=r.vx;r.y+=r.vy;r.vy+=.06;x.fillStyle=r.c;x.fillRect(r.x-1,r.y-1,2.5,5);if(r.vy>=0||r.y<=r.ty){burst(r);R.splice(i,1)}}
   for(let i=P.length-1;i>=0;i--){const p=P[i];p.x+=p.vx;p.y+=p.vy;p.vx*=.985;p.vy=p.vy*.985+.035;p.life-=.012;
    if(p.life<=0){P.splice(i,1);continue}x.globalAlpha=Math.max(0,p.life);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,1.8,0,7);x.fill()}
   x.globalAlpha=1;if(!done&&(el<C.ms||P.length||R.length))raf=requestAnimationFrame(frame)}
  if(!RM)raf=requestAnimationFrame(frame);
  const close=()=>{if(done)return;done=true;cancelAnimationFrame(raf);o.classList.add("out");removeEventListener("resize",size);setTimeout(()=>o.remove(),400)};
  o.querySelector(".ny-x").onclick=close;addEventListener("keydown",function k(e){if(e.key==="Escape"||e.key==="Enter"){close();removeEventListener("keydown",k)}});
  setTimeout(close,RM?6000:C.ms+3000)}
 window.__ny={show};
 const d=new Date();if(d.getMonth()===0&&d.getDate()===1){let last=null;try{last=localStorage.getItem(K)}catch(e){}
  if(last!==String(d.getFullYear())){try{localStorage.setItem(K,String(d.getFullYear()))}catch(e){}setTimeout(()=>show(d.getFullYear()),700)}}
})();
/* Harder-and-harder mode: stages that climb in difficulty, with a health bar that wrong answers chip away at.
   Daily runs use a seed from the date, so everyone gets the same questions and loot that day. */
(()=>{if(typeof Q==="undefined"||typeof withOpts!=="function"||!document.querySelector(".tabs"))return;
 const C=(()=>{const CH={normal:["","rock steel","ghost"],fire:["grass ice bug steel","fire water rock dragon",""],water:["fire ground rock","water grass dragon",""],electric:["water flying","electric grass dragon","ground"],grass:["water ground rock","fire grass poison flying bug dragon steel",""],ice:["grass ground flying dragon","fire water ice steel",""],fighting:["normal ice rock dark steel","poison flying psychic bug fairy","ghost"],poison:["grass fairy","poison ground rock ghost","steel"],ground:["fire electric poison rock steel","grass bug","flying"],flying:["grass fighting bug","electric rock steel",""],psychic:["fighting poison","psychic steel","dark"],bug:["grass psychic dark","fire fighting poison flying ghost steel fairy",""],rock:["fire ice flying bug","fighting ground steel",""],ghost:["psychic ghost","dark","normal"],dragon:["dragon","steel","fairy"],dark:["psychic ghost","fighting dark fairy",""],steel:["ice rock fairy","fire water electric steel",""],fairy:["fighting dragon dark","fire poison steel",""]},TC={normal:"#A8A77A",fire:"#EE8130",water:"#6390F0",electric:"#F7D02C",grass:"#7AC74C",ice:"#96D9D6",fighting:"#C22E28",poison:"#A33EA1",ground:"#E2BF65",
   flying:"#A98FF3",psychic:"#F95587",bug:"#A6B91A",rock:"#B6A136",ghost:"#735797",dragon:"#6F35FC",dark:"#705746",steel:"#B7B7CE",fairy:"#D685AD"},TYPES=Object.keys(CH),cap=t=>t[0].toUpperCase()+t.slice(1);
 const hits=(a,col,d)=>(CH[a][col]||"").split(" ").includes(d);
 const pickN=(arr,n,rnd)=>{const a=arr.slice(),o=[];while(o.length<n&&a.length)o.push(a.splice(Math.floor(rnd()*a.length),1)[0]);return o};
 function typeQ(def,form,rnd,t){const sup=TYPES.filter(a=>hits(a,0,def)),res=TYPES.filter(a=>hits(a,1,def)||hits(a,2,def));
  if(form===1&&res.length){const a=pickN(res,1,rnd)[0],w=pickN(TYPES.filter(x=>!res.includes(x)),3,rnd).map(cap);
   return {id:`TYPE-${def}-r`,gen:true,t,q:`The Gym Leader's ${cap(def)}-type Pokémon is on the field. Which attack type is NOT very effective against it?`,a:cap(a),w,
    e:`${cap(a)}-type moves ${hits(a,2,def)?"have no effect on":"are not very effective against"} ${cap(def)}-type Pokémon.`,s:"https://bulbapedia.bulbagarden.net/wiki/Type"}}
  const a=pickN(sup,1,rnd)[0],w=pickN(TYPES.filter(x=>!sup.includes(x)),3,rnd).map(cap);
  return {id:`TYPE-${def}-s`,gen:true,t,q:`The Gym Leader sends out a ${cap(def)}-type Pokémon. Which attack type is super effective against it?`,a:cap(a),w,
   e:`${cap(a)}-type moves are super effective against ${cap(def)}-type Pokémon.`,s:"https://bulbapedia.bulbagarden.net/wiki/Type"}}
 const badge=t=>`<span class="cl-badge" title="${cap(t)}-type Gym badge"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 7 8 1-2 8 5 6-7 4-1 8-8-3-8 3-1-8-7-4 5-6-2-8 8-1z" fill="${TC[t]||"#ccc"}" stroke="#20253f" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="21" r="5" fill="#fffdf3" stroke="#20253f" stroke-width="2"/></svg><b>${cap(t)}</b></span>`;
 const gym=(k,tiers)=>({gen:(R,rnd)=>R.i<2?withOpts(typeQ(R.gyms[k],R.i,rnd,tiers[0]),rnd):null,sub2:(i,R)=>`${cap(R.gyms[k])}-type Gym`,
  intro:R=>`This Gym Leader uses <b>${cap(R.gyms[k])}-type</b> Pokémon. The first two questions are about type matchups, so think about what hits ${cap(R.gyms[k])} hard.`,
  onClear:R=>{R.badges.push(R.gyms[k]);R.note=`${badge(R.gyms[k])} You earned a ${cap(R.gyms[k])}-type Gym badge!`}});
 return {pfx:"pokecatch",name:"Champion Road",winWord:"Champion win",maxHp:100,maxSh:0,reviveHp:50,badges:true,
 setup:R=>{const t=pickN(TYPES,2,R.rnd);R.gyms=t},
 blurb:"A try-hard run: start in the tall grass and battle your way through two Gyms, Victory Road and the Elite Four to the Champion. About thirty-five questions, and every stage hits harder than the last. If you run out of HP, you black out.",
 rules:["Misses cost <b>20</b> HP on a Poké Ball question, <b>30</b> Great Ball, <b>40</b> Ultra Ball and <b>50</b> Master Ball, and damage grows every stage (up to 1.8× against the Champion).","Get <b>3 right in a row</b> for an Oran Berry (+10 HP). From Victory Road on, there are no more berries.","Victory Road, the Elite Four and the Champion have a <b>battle clock</b>. Run out of time and it counts as a miss.","Each Gym Leader uses one type, and opens with two <b>type-matchup</b> questions. Beat them to earn their badge.","Between stages, you can pick one of two items. The Pokémon Center heals you to full before the Elite Four, and very rarely you'll find a <b>Revive</b> that brings you back once with 50 HP.","The further you get, the more EXP each answer is worth."],
 stages:[{name:"Tall Grass",sub:"Wild Pokémon",n:3,tiers:["e"],mult:1,intro:"Something's rustling in the grass. Three easy ones to warm up."},
  {name:"Trainer Battles",sub:"Trainers on the route",n:4,tiers:["e","m"],mult:1,intro:"A trainer spotted you! Time for your first real battles."},
  Object.assign({name:"First Gym",sub:"Earn your first badge",n:4,tiers:["m","h"],mult:1.1},gym(0,["m"])),
  {name:"Rival Battle",sub:"Your rival wants a rematch",n:4,tiers:["m","h"],mult:1.2,intro:"Your rival is blocking the road and wants a battle."},
  Object.assign({name:"Second Gym",sub:"A tougher Gym Leader",n:4,tiers:["h"],mult:1.3},gym(1,["h"])),
  {name:"Victory Road",sub:"The last test before the League",n:5,tiers:["h"],mult:1.45,timer:20,noStreak:true,intro:"A long cave full of tough trainers. All Ultra Ball questions, on the clock."},
  {name:"Elite Four",sub:"Four battles, two questions each",n:8,tiers:["h","h","x"],mult:1.6,timer:17,noStreak:true,center:true,sub2:i=>`Battle ${Math.floor(i/2)+1} of 4`,intro:"Four of the strongest trainers, one after another. No items until it's over."},
  {name:"Champion",sub:"One last battle",n:4,tiers:["x"],mult:1.8,timer:15,noStreak:true,intro:"The Champion is the only one left. Four Master Ball questions stand between you and the title."}],
 dmg:{e:20,m:30,h:40,x:50},streakHeal:{hp:10},
 streakText:g=>`Oran Berry: +${g} HP`,hurtText:d=>`−${d} HP`,timeoutText:"Too slow!",reviveText:"Your Revive kicked in: back up with 50 HP!",
 timerText:t=>`Battle clock: ${t} seconds per question. Running out counts as a miss.`,noStreakText:"No more Oran Berries from here on.",
 loot:[{name:"Potion",desc:"+20 HP",hp:20,w:6,icon:`<svg class="cl-ic" viewBox="0 0 40 40" aria-hidden="true"><rect x="12" y="13" width="16" height="22" rx="4" fill="#9b5de5" stroke="#20253f" stroke-width="2"/><rect x="15" y="7" width="10" height="7" fill="#e8ecf5" stroke="#20253f" stroke-width="2"/><path d="M25 9h6" stroke="#20253f" stroke-width="2.4" stroke-linecap="round"/><rect x="15" y="20" width="10" height="6" rx="1" fill="#fff" opacity=".8"/></svg>`},
  {name:"Super Potion",desc:"+50 HP",hp:50,w:3,icon:`<svg class="cl-ic" viewBox="0 0 40 40" aria-hidden="true"><rect x="12" y="13" width="16" height="22" rx="4" fill="#f08a24" stroke="#20253f" stroke-width="2"/><rect x="15" y="7" width="10" height="7" fill="#e8ecf5" stroke="#20253f" stroke-width="2"/><path d="M25 9h6" stroke="#20253f" stroke-width="2.4" stroke-linecap="round"/><rect x="15" y="20" width="10" height="6" rx="1" fill="#fff" opacity=".8"/></svg>`},
  {name:"Sitrus Berry",desc:"+25 HP",hp:25,w:4,icon:`<svg class="cl-ic" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="23" r="11" fill="#ffd23f" stroke="#5a3d10" stroke-width="2"/><path d="M20 12q2-6 8-6q-2 6-8 6" fill="#4caf50" stroke="#24561f" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="20" r="2.4" fill="#fff4b8"/></svg>`},
  {name:"Hyper Potion",desc:"+120 HP",hp:120,w:1,icon:`<svg class="cl-ic" viewBox="0 0 40 40" aria-hidden="true"><rect x="12" y="13" width="16" height="22" rx="4" fill="#ff5fa2" stroke="#20253f" stroke-width="2"/><rect x="15" y="7" width="10" height="7" fill="#e8ecf5" stroke="#20253f" stroke-width="2"/><path d="M25 9h6" stroke="#20253f" stroke-width="2.4" stroke-linecap="round"/><rect x="15" y="20" width="10" height="6" rx="1" fill="#fff" opacity=".8"/></svg>`},
  {name:"Max Potion",desc:"Full HP",full:true,w:1,icon:`<svg class="cl-ic" viewBox="0 0 40 40" aria-hidden="true"><rect x="12" y="13" width="16" height="22" rx="4" fill="#3a86ff" stroke="#20253f" stroke-width="2"/><rect x="15" y="7" width="10" height="7" fill="#e8ecf5" stroke="#20253f" stroke-width="2"/><path d="M25 9h6" stroke="#20253f" stroke-width="2.4" stroke-linecap="round"/><rect x="15" y="20" width="10" height="6" rx="1" fill="#fff" opacity=".8"/></svg>`},
  {name:"Revive",desc:"Rare! Hold it: brings you back once with 50 HP",hold:true,w:1,icon:`<svg class="cl-ic" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4l5 11 11 5-11 5-5 11-5-11-11-5 11-5z" fill="#ffd23f" stroke="#5a3d10" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="20" r="4" fill="#fff8cc"/></svg>`}],
 lootText:"Pick one item (or skip it):",centerText:"The Pokémon Center healed you to full HP!",
 music:{lobby:"climb0",stage:["climb1","climb1","climb2","climb2","climb2","climb3","climb3","climb4"],calm:["climbC1","climbC1","climbC2","climbC2","climbC2","climbC3","climbC3","climbC4"]},
 sndStage:"badge",sndHeal:"berry",sndHurt:"brokeFree",sndWin:"evolve",sndLose:"flee",
 collect:q=>{window.__dex&&__dex.collect(q,false)},badgeHTML:badge,
 winBtn:"Claim the title",shareTitle:"Daily Poké Catch · Champion Road",winShare:"Became the Champion! 🏆",loseShare:(w)=>`Blacked out at ${w}`,
 winHTML:`<svg class="cl-cup" viewBox="0 0 64 64" aria-hidden="true"><path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="#ffcb05" stroke="#5a4300" stroke-width="3"/><path d="M18 12H8a8 8 0 0 0 10 12M46 12h10a8 8 0 0 1-10 12" fill="none" stroke="#5a4300" stroke-width="3"/><path d="M28 36h8v10h-8z" fill="#e0a800" stroke="#5a4300" stroke-width="3"/><rect x="18" y="46" width="28" height="8" rx="2" fill="#c98f00" stroke="#5a4300" stroke-width="3"/></svg><span class="cl-big">You're the Champion!</span>`,
 loseHTML:(w)=>`<span class="cl-big2">You blacked out!</span><span class="cl-k">Made it to ${esc(w)}</span>`,
 hpHTML:(hp,sh,mh)=>{const p=100*hp/mh,c=p>50?"g":p>20?"y":"r";return `<div class="cl-hpbox" role="img" aria-label="HP ${hp} of ${mh}"><span class="cl-hpl">HP</span><span class="cl-hpt"><i class="${c}" style="width:${p}%"></i></span><span class="cl-hpn">${hp}/${mh}</span></div>`},
 css:`#tab-climb{order:3;grid-column:1/-1!important}.cl-hpwrap{margin:6px 0 12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cl-card .cl-hpwrap{justify-content:center}
.cl-hpbox{display:flex;align-items:center;gap:8px;flex:1;min-width:220px;max-width:340px;padding:6px 10px;border:3px solid var(--frame,#2b2f4a);border-radius:10px;background:#fffdf3}
.cl-hpl{font-family:var(--px,monospace);font-weight:700;font-size:13px;color:#e0a92a;background:#2b2f4a;padding:1px 5px;border-radius:4px}
.cl-hpt{flex:1;height:10px;border:2px solid #2b2f4a;border-radius:6px;background:#4a5068;overflow:hidden}.cl-hpt i{display:block;height:100%;transition:width .5s steps(10)}
.cl-hpt i.g{background:#48d068}.cl-hpt i.y{background:#f8c838}.cl-hpt i.r{background:#f05038}
.cl-hpn{font-family:var(--px,monospace);font-size:16px;min-width:64px;text-align:right}
.cl-hold{display:inline-flex;align-items:center;gap:4px;padding:2px 8px 2px 2px;border:3px solid #2b2f4a;border-radius:8px;background:#fff8d8;font-family:var(--px,monospace);font-size:13px}.cl-hold .cl-ic{width:26px;height:26px}
.cl-stage{background:#2b2f4a;color:#fff}
.cl-timer{height:10px;border:2px solid #2b2f4a;border-radius:6px;background:#fffdf3;overflow:hidden;margin:-4px 0 12px}.cl-timer i{display:block;height:100%;width:100%;background:#e3350d;transform-origin:left;animation:clT linear forwards}@keyframes clT{to{transform:scaleX(0)}}
.cl-path{list-style:none;padding:0;margin:12px 0;display:flex;flex-direction:column;gap:6px;counter-reset:s}
.cl-path li{counter-increment:s;display:flex;gap:10px;align-items:baseline;padding:8px 10px;border:2px solid #d2d9ef;border-radius:8px;background:#fff}
.cl-path li::before{content:counter(s);font-family:var(--px,monospace);font-weight:700;color:#e3350d;min-width:16px}
.cl-path li b{font-family:var(--px,monospace)}.cl-path li span{color:#5a6787;font-size:14px}.cl-path li.done{background:#fff8d8}.cl-path li.done::before{content:"✓"}
.cl-daily{padding:10px 12px;border:2px solid #d2d9ef;border-radius:10px;background:#fff;font-size:15px}
.cl-rules{padding-left:20px}.cl-rules li{margin:6px 0}
.cl-card{text-align:center}.cl-k{font-family:var(--px,monospace);color:#5a6787}
.cl-warn{font-weight:700;color:#c0360c;margin:6px 0}.cl-heal{font-weight:700;color:#2c8a43;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.cl-pick{font-weight:700;margin:14px 0 6px}.cl-loot{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.cl-item{display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 8px;border:3px solid #2b2f4a;border-radius:10px;background:#fffdf3;cursor:pointer;font:inherit;color:inherit}
.cl-item.rare{background:#fff6cf;box-shadow:0 0 0 3px #ffcb05}
.cl-item:hover:not(:disabled){background:#fff}.cl-item.on{background:#e7f8ea;border-color:#2c8a43}.cl-item:disabled:not(.on){opacity:.45}
.cl-item b{font-family:var(--px,monospace)}.cl-item span{font-size:13px;color:#5a6787}.cl-ic{width:44px;height:44px}
.cl-badge{display:inline-flex;flex-direction:column;align-items:center;font-family:var(--px,monospace);font-size:12px}.cl-badge svg{width:40px;height:40px}.cl-badges{display:flex;gap:10px;justify-content:center;margin-top:6px}
.cl-msg{font-size:15px;font-weight:700;color:#5a6787;margin-left:6px}
.cl-flash{position:fixed;inset:0;pointer-events:none;z-index:50;background:#fff;animation:clF .5s steps(4) forwards}@keyframes clF{0%{opacity:.7}50%{opacity:0}75%{opacity:.5}to{opacity:0}}
.cl-end{text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px;margin:6px 0 14px}.cl-cup{width:84px}
.cl-big{font-family:var(--px,monospace);font-size:28px;color:#c98f00}.cl-big2{font-family:var(--px,monospace);font-size:26px}`}})(),KEY=C.pfx+":climb",DKEY=C.pfx+":climbday";
 const J=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
 const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const stats=()=>Object.assign({clRuns:0,clWins:0,clBest:0,clFlawless:0,clNoItems:0,clBadges:0},J(KEY)||{});
 const snd=n=>{try{window.SND&&n&&SND.play(n)}catch(e){}};
 const mus=k=>{setTimeout(()=>{try{window.SND&&k&&SND.music(k)}catch(e){}},0)};
 const RM=matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
 const today=()=>typeof dayKey!=="undefined"?dayKey:new Date().toISOString().slice(0,10);
 const seeded=str=>{let h=1779033703^str.length;for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19}
  let a=h>>>0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
 const st=document.createElement("style");st.textContent=C.css;document.head.appendChild(st);
 let R=null;
 /* health */
 function hpHTML(){return C.hpHTML(R.hp,R.sh,C.maxHp,C.maxSh)+(R.hold?`<span class="cl-hold" title="${esc(R.hold.name)}">${R.hold.icon}<b>${esc(R.hold.name)}</b></span>`:"")}
 function paintHp(){const h=document.getElementById("cl-hp");if(h)h.innerHTML=hpHTML()}
 function heal(it){const b={hp:R.hp,sh:R.sh};
  if(it.full){R.hp=C.maxHp;if(it.fullSh)R.sh=C.maxSh}
  if(it.hp){const cap=it.hpCap||C.maxHp;if(R.hp<cap){const used=Math.min(cap-R.hp,it.hp);R.hp+=used;if(it.over&&C.maxSh&&R.hp>=C.maxHp)R.sh=Math.min(C.maxSh,R.sh+(it.hp-used))}
   else if(it.over&&C.maxSh&&R.hp>=C.maxHp)R.sh=Math.min(C.maxSh,R.sh+it.hp)}
  if(it.sh&&C.maxSh){const cap=it.shCap||C.maxSh;if(R.sh<cap)R.sh=Math.min(cap,R.sh+it.sh)}
  return (R.hp-b.hp)+(R.sh-b.sh)}
 function hurt(n){let left=n;if(R.sh){const s=Math.min(R.sh,left);R.sh-=s;left-=s}R.hp=Math.max(0,R.hp-left)}
 /* questions */
 const rnd=()=>R.rnd();
 function pick(tiers){for(let tries=0;tries<6;tries++){const t=tiers[Math.floor(rnd()*tiers.length)];
   const pool=Q.filter(q=>q.t===t&&!R.used.has(q.id)&&(!C.okQ||C.okQ(q)));if(pool.length){const q=pool[Math.floor(rnd()*pool.length)];R.used.add(q.id);return withOpts(q,rnd)}}
  const any=Q.filter(q=>!R.used.has(q.id));const q=any[Math.floor(rnd()*any.length)];R.used.add(q.id);return withOpts(q,rnd)}
 const stage=()=>C.stages[R.st];
 const total=C.stages.reduce((a,s)=>a+s.n,0);
 const alive=()=>{const done=C.stages.slice(0,R.st).reduce((a,s)=>a+s.n,0)+R.i;return Math.max(2,Math.round(100*Math.pow(1-done/total,1.6)))};
 function hud(){const s=stage(),lab=s.sub2?s.sub2(R.i,R):"";return `<div class="hud cl-hud"><span class="chip cl-stage">${esc(s.name)}</span><span class="score">${lab?esc(lab)+" · ":""}Q${R.i+1} of ${s.n}${C.alive?` · ${C.alive(alive())}`:""}</span></div><div id="cl-hp" class="cl-hpwrap">${hpHTML()}</div>`}
 /* screens */
 const tab=document.createElement("button");
 function setTab(){document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected",String(b===tab)))}
 function stop(){if(R){clearTimeout(R.tmo);clearInterval(R.tick)}}
 function view(){stop();S=null;R=null;const s=stats(),d=(J(DKEY)||{})[today()];setTab();mus(C.music.lobby);
  app.innerHTML=`<h2>${C.name}</h2><p class="muted">${C.blurb}</p>
   <ol class="cl-path">${C.stages.map((x,k)=>`<li${k<s.clBest?' class="done"':""}><b>${esc(x.name)}</b><span>${esc(x.sub)}${x.timer?` · ${x.timer}s clock`:""}</span></li>`).join("")}</ol>
   <div class="cl-daily">${d?`<b>Today's run:</b> ${d.won?C.winShare:esc(C.loseShare(d.where,d.place))} · ${d.right}/${d.total} right. A new run comes at midnight.`
    :`<b>Today's run</b> is the same for everyone, and you get one try. Practice runs are random and unlimited.`}</div>
   <div class="row" style="margin-top:12px">${d?"":`<button class="btn" id="cl-day">Start today's run</button>`}<button class="btn${d?"":" ghost"}" id="cl-go">Practice run</button></div>
   <div class="estats" style="margin-top:14px"><div class="estat"><span>Runs</span><b>${s.clRuns}</b></div><div class="estat"><span>${C.winWord}s</span><b>${s.clWins}</b></div><div class="estat"><span>Furthest</span><b>${s.clBest?esc(C.stages[Math.min(s.clBest,C.stages.length)-1].name):"–"}</b></div>${C.badges?`<div class="estat"><span>Badges</span><b>${s.clBadges}</b></div>`:""}</div>
   <h3 class="ach-h">How it works</h3><ul class="cl-rules">${C.rules.map(r=>`<li>${r}</li>`).join("")}</ul>`;
  const start=daily=>{R={st:0,i:0,hp:C.maxHp,sh:C.startSh||0,streak:0,right:0,total:0,miss:0,items:0,badges:[],used:new Set(),daily,hold:null,
   rnd:daily?seeded(C.pfx+":"+today()):Math.random};S={mode:"climb"};if(C.setup)C.setup(R);stageCard()};
  document.getElementById("cl-go").onclick=()=>start(false);const dy=document.getElementById("cl-day");if(dy)dy.onclick=()=>start(true)}
 function stageCard(){const s=stage();snd(C.sndStage);mus((C.music.calm||C.music.stage)[R.st]);
  let loot=[];if(R.st>0&&!s.center&&!s.noLoot){const bag=C.loot.filter(it=>!(it.hold&&R.hold)).flatMap(it=>Array(it.w).fill(it));
   for(let g=0;loot.length<2&&g<50;g++){const it=bag[Math.floor(rnd()*bag.length)];if(!loot.includes(it))loot.push(it)}}
  const intro=typeof s.intro==="function"?s.intro(R):s.intro,prev=C.stages[R.st-1];
  app.innerHTML=`<div class="cl-card"><span class="cl-k">${R.daily?"Today's run · ":""}Stage ${R.st+1} of ${C.stages.length}</span><h2>${esc(s.name)}</h2><p>${intro}</p>
   ${s.timer?`<p class="cl-warn">${C.timerText(s.timer)}</p>`:""}${s.noStreak&&!(prev&&prev.noStreak)?`<p class="cl-warn">${C.noStreakText}</p>`:""}
   <div id="cl-hp" class="cl-hpwrap">${hpHTML()}</div>
   ${R.note?`<p class="cl-heal">${R.note}</p>`:""}${s.center?`<p class="cl-heal">${C.centerText}</p>`:""}
   ${loot.length?`<p class="cl-pick">${C.lootText}</p><div class="cl-loot">${loot.map((it,k)=>`<button class="cl-item${it.hold?" rare":""}" type="button" data-k="${k}">${it.icon}<b>${esc(it.name)}</b><span>${esc(it.desc)}</span></button>`).join("")}</div>`:""}
   <div class="row" style="margin-top:14px"><button class="btn" id="cl-next">${R.st?"Keep going":"Let's go"}</button></div></div>`;
  R.note=null;if(s.center){heal({full:true});setTimeout(()=>{paintHp();snd(C.sndHeal)},350)}
  const nx=document.getElementById("cl-next");nx.onclick=()=>{R.i=0;question()};
  app.querySelectorAll(".cl-item").forEach(b=>b.onclick=()=>{const it=loot[+b.dataset.k];if(it.hold)R.hold=it;else heal(it);R.items++;paintHp();snd(C.sndHeal);
   app.querySelectorAll(".cl-item").forEach(x=>{x.disabled=true;x.classList.toggle("on",x===b)});nx.focus()});
  nx.focus()}
 function question(){const s=stage();mus(C.music.stage[R.st]);const q=(s.gen&&s.gen(R,rnd))||pick(s.tiers);R.cur=q;R.done=false;
  app.innerHTML=`<div id="cl-q">`+hud()+(s.timer?`<div class="cl-timer"><i style="animation-duration:${s.timer}s"></i></div>`:"")+
   (q.era&&typeof shownLabel==="function"&&shownLabel(q)?`<span class="era">${esc(shownLabel(q))}</span>`:"")+`<div>${chip(q.t)}</div>`+
   (q.clue?`<p class="clue">${esc(q.q)}</p>`:`<p class="q">${esc(q.q)}</p>`)+
   `<div class="opts">${q.opts.map((o,k)=>`<button class="opt" data-o="${esc(o)}"><span class="k">${"ABCD"[k]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="after"></div></div>`;
  app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>answer_(b));
  if(s.timer){const end=Date.now()+s.timer*1000;R.tmo=setTimeout(()=>answer_(null),s.timer*1000);
   R.tick=setInterval(()=>{const l=Math.ceil((end-Date.now())/1000);if(l<=3&&l>0)snd("tap");if(l<=0)clearInterval(R.tick)},1000)}}
 function answer_(btn){if(!R||R.done||!document.getElementById("cl-q"))return;R.done=true;stop();const q=R.cur,ok=!!btn&&btn.dataset.o===q.a,s=stage();
  app.querySelectorAll(".opt").forEach(b=>{b.disabled=true;if(b.dataset.o===q.a)b.classList.add("right");else if(b===btn)b.classList.add("wrong");else b.classList.add("dim")});
  const tb=app.querySelector(".cl-timer i");if(tb)tb.style.animationPlayState="paused";
  R.total++;let msg="";
  if(ok){R.right++;R.streak++;snd("correct");
   if(R.streak%3===0&&!s.noStreak){const got=heal(C.streakHeal);if(got)msg=C.streakText(got)}
   if(!q.gen)try{window.__nolog=1;C.collect&&C.collect(q)}catch(e){}finally{window.__nolog=0}}
  else{R.streak=0;R.miss++;const d=Math.round(C.dmg[q.t]*(s.mult||1));hurt(d);msg=(btn?"":C.timeoutText+" ")+C.hurtText(d);snd(C.sndHurt);
   if(!RM){const v=document.createElement("div");v.className="cl-flash";document.body.appendChild(v);setTimeout(()=>v.remove(),600)}
   if(R.hp<=0&&R.hold){msg+=` ${C.reviveText}`;R.hold=null;R.hp=C.reviveHp;R.sh=0;setTimeout(()=>snd(C.sndHeal),500)}}
  try{window.__alog&&__alog("climb-"+(R.st+1),q,ok)}catch(e){}
  paintHp();const out=R.hp<=0,last=R.i+1>=s.n,won=last&&R.st+1>=C.stages.length&&!out;
  document.getElementById("after").innerHTML=`<div class="explain" style="border-color:${ok?"var(--right)":"var(--wrong)"}">
    <span class="verdict" style="color:${ok?"var(--right)":"var(--wrong)"}">${ok?"Hit!":btn?"Missed.":"Time's up!"}${msg?` <span class="cl-msg">${msg}</span>`:""}</span>
    <p>${esc(q.e)}</p><span class="src">${q.gen?"":esc(q.id)+" · "}Source: ${srcLink(q.s)}${q.gen?"":` · <button class="rep-btn" type="button" data-q="${esc(q.id)}" aria-label="Report this question">🚩 Report</button>`}</span></div>
    <div class="row" style="margin-top:12px"><button class="btn" id="next">${out?"See how you did":won?C.winBtn:last?"Clear the stage":"Next question"}</button></div>`;
  const nb=document.getElementById("next");nb.focus();
  nb.onclick=()=>{if(out)return end(false);if(last&&s.onClear)s.onClear(R);if(won)return end(true);if(last){R.st++;return stageCard()}R.i++;question()}}
 function end(won){stop();const s=stats(),reached=won?C.stages.length:R.st+1;s.clRuns++;if(won){s.clWins++;if(!R.miss)s.clFlawless++;if(!R.items)s.clNoItems++}
  s.clBest=Math.max(s.clBest,reached);s.clBadges+=R.badges.length;put(KEY,s);
  const where=C.stages[Math.min(reached,C.stages.length)-1].name,place=alive();
  if(R.daily){const all=J(DKEY)||{};all[today()]={won,where,place,right:R.right,total:R.total,stage:reached};const ks=Object.keys(all).sort();while(ks.length>30)delete all[ks.shift()];put(DKEY,all)}
  const share=`${C.shareTitle}${R.daily?" · "+today():" (practice)"}\n${won?C.winShare:C.loseShare(where,place)}\n${R.right}/${R.total} right${R.badges.length?` · ${R.badges.length} badge${R.badges.length>1?"s":""}`:""}`;
  if(won){snd(C.sndWin);if(!RM&&typeof confetti==="function")try{confetti(2600,120)}catch(e){}}else snd(C.sndLose);
  mus(C.music.lobby);
  app.innerHTML=`<div class="cl-end ${won?"win":"lose"}">${won?C.winHTML:C.loseHTML(where,place)}${R.badges.length?`<div class="cl-badges">${R.badges.map(b=>C.badgeHTML(b)).join("")}</div>`:""}</div>
   <div class="estats"><div class="estat"><span>This run</span><b>${R.right}/${R.total}</b></div><div class="estat"><span>${C.winWord}s</span><b>${s.clWins}</b></div><div class="estat"><span>Runs</span><b>${s.clRuns}</b></div></div>
   <pre class="share" id="share">${esc(share)}</pre>
   <div class="row"><button class="btn" id="copy">Copy result</button><button class="btn ghost" id="again">Practice run</button><button class="btn ghost" id="back">Back</button><span class="toast" id="toast"></span></div>`;
  document.getElementById("copy").onclick=()=>copyText(share,"toast",document.getElementById("share"));
  document.getElementById("again").onclick=()=>{view();document.getElementById("cl-go").click()};
  document.getElementById("back").onclick=view;S={mode:"climb-end"};
  try{window.gameAch&&gameAch.check()}catch(e){}}
 tab.className="tab";tab.setAttribute("role","tab");tab.id="tab-climb";tab.dataset.v="climb";tab.textContent=C.name;
 const et=document.getElementById("tab-endless");et?et.after(tab):document.querySelector(".tabs").appendChild(tab);
 tab.onclick=()=>{view();scrollTo({top:0});snd("tab")};
 document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest(".tab");if(t&&t!==tab)stop()},true);
 window.__climb={view,stats,cur:()=>R&&R.cur,run:()=>R};
})();
/* XP and levels: worked out from everything saved on this device (dailies, the answer log, Endless,
   achievements, secrets, collections), so play from before levels existed counts and synced saves add up. */
(()=>{if(typeof QBYID==="undefined"||typeof dayKey==="undefined"||!document.querySelector("header"))return;
 const C={pfx:"pokecatch",dayPfx:"pokecatch1",ekey:"pokecatch:endless",delay:250,cap:100,
 reach:l=>{const n=l-1;return Math.round(250*n+80*n*n+.7*n*n*n)},
 right:{e:30,m:45,h:60,x:75},wrong:0,mainDone:150,setDone:60,mainPerfect:90,setPerfect:30,oldRight:22.5,oldWrong:0,
 climb:{mult:[1,1.2,1.4,1.7,2,2.5],win:400,label:"Champion Road"},mile:225,secret:375,coll:{caught:5,mastered:25,regionDone:1250,regionMaster:2500,badges:500},
 extra:()=>{let d={};try{d=JSON.parse(localStorage.getItem("pokecatch:dex")||"{}")||{}}catch(e){}return {mastered:Object.values(d).filter(e=>e&&e[0]>=5).length}},
 title:"Trainer level",unit:"EXP",otherLabel:"Topics, Seasons and Who's That",findLabel:"Wild questions",upSound:"dexMaster",
 stripHTML:(I,f)=>`<span class="xp-lv">Lv.${I.l}</span><span class="xp-mid"><span class="xp-row"><span class="xp-lbl">EXP</span><span class="xp-track"><span class="xp-fill" style="width:${I.pct}%"></span></span></span><span class="xp-n">${I.max?"MAX LEVEL":`${f(I.into)} / ${f(I.need)}`}</span></span>`,
 bigHTML:(I,f)=>`<span class="xp-lv xp-lv-lg">Lv.${I.l}</span><span class="xp-big-n">${I.max?"Max level":`${f(I.into)} / ${f(I.need)} EXP`}</span>`,
 upHTML:(a,b)=>`<div class="xp-up-in"><p>Your trainer level grew to <b>Lv.${b}</b>!</p><span class="arrow"></span></div>`,
 welcomeTop:I=>`<span class="xp-lv xp-lv-lg" style="margin:0 auto 6px">Lv.${I.l}</span>`,
 candy:{earned:()=>{let d={};try{d=JSON.parse(localStorage.getItem("pokecatch:dex")||"{}")||{}}catch(e){}return Object.values(d).filter(e=>e&&e[0]>=5).length},
  icon:`<svg class="xp-candy-i" viewBox="0 0 30 16" aria-hidden="true"><path d="M2 3l7 5-7 5z" fill="#8fd0ff" stroke="#1d2a4d" stroke-width="1.4" stroke-linejoin="round"/><path d="M28 3l-7 5 7 5z" fill="#8fd0ff" stroke="#1d2a4d" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="15" cy="8" rx="7" ry="6" fill="#4a7fe0" stroke="#1d2a4d" stroke-width="1.4"/><path d="M11 5.5q4-2 8 0" fill="none" stroke="#bfe2ff" stroke-width="1.6" stroke-linecap="round"/></svg>`},
 how:[`Every right answer: 30 EXP for a ${TIERS.e.tier} question, up to 75 for a ${TIERS.x.tier}.`,
  `Finish the Daily Catch: +150 (and +90 more if it's perfect). Other daily sets: +60, perfect +30.`,
  `Champion Road pays more the further you get (up to 2.5×), plus +400 for becoming Champion.`,`Endless, Topics, Seasons, Who's That and wild questions in the tall grass all count, one answer at a time.`,
  `Achievements +225, secrets +375, every Pokémon caught +5, mastered +25, a full region +1,250 (mastered +2,500), badges +500.`,
  `Rare Candy doubles your EXP for 15 minutes. You get one for every Pokémon you master.`,`Each level takes more EXP than the last, up to Level 100.`],
 rewardsNote:"Rewards are on the way: region backgrounds and songs up to Level 45 for now. Keep leveling past that and you'll unlock the later ones as soon as they're added.",
 css:`.xp-strip{display:flex;align-items:center;gap:10px;width:100%;margin:10px 0 0;padding:6px 12px 6px 8px;border:3px solid var(--frame,#2b2f4a);border-radius:10px;background:#fffdf3;color:#1d2a4d;cursor:pointer;font:inherit;text-align:left;box-shadow:0 3px 0 rgba(0,0,0,.25)}
.xp-strip:hover{background:#fff}.xp-strip:focus-visible{outline:3px solid #ffcb05;outline-offset:2px}
.xp-lv{font-family:var(--px,monospace);font-weight:700;font-size:22px;line-height:1;white-space:nowrap;flex:none;min-width:62px}
.xp-lv-lg{font-size:34px}
.xp-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.xp-row{display:flex;align-items:center;gap:6px}
.xp-lbl{font-family:var(--px,monospace);font-weight:700;font-size:12px;color:#e0a92a;background:#2b2f4a;padding:1px 5px;border-radius:4px;line-height:1.2}
.xp-track{display:block;flex:1;height:8px;border-radius:4px;background:#4a5068;border:2px solid #2b2f4a;overflow:hidden;box-sizing:content-box}
.xp-fill{display:block;height:100%;background:#3fc4f5;transition:width .6s steps(12)}
.xp-n{font-family:var(--px,monospace);font-size:14px;text-align:right}.xp-strip{position:relative}.xp-boost{position:absolute;top:-11px;right:10px;background:#4a7fe0;color:#fff;border:2px solid #2b2f4a;border-radius:6px;padding:0 6px;font-family:var(--px,monospace);font-size:13px;line-height:18px}
.xp-track-lg{height:14px!important}
.xp-big{display:flex;align-items:baseline;gap:14px;margin:6px 0 12px}.xp-big-n{font-family:var(--px,monospace);font-size:20px}
.xp-tab{width:100%;border-collapse:collapse}.xp-tab td{padding:7px 4px;border-bottom:1px solid #e3e9f5}.xp-tab td:last-child{text-align:right;font-weight:700;white-space:nowrap}
.xp-how{padding-left:20px;margin:6px 0}.xp-how li{margin:6px 0}
.xp-candy{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;padding:12px;border:3px solid #2b2f4a;border-radius:10px;background:#eef6ff;margin:0 0 6px}
.xp-candy>div{flex:1 1 200px;display:flex;flex-direction:column}.xp-candy .btn{margin-left:auto}.xp-candy span{font-size:14px;color:#4a5578}.xp-candy-i{width:44px;height:24px;flex:none}
.xp-pill{position:fixed;left:50%;top:14px;transform:translate(-50%,0);z-index:9998;padding:8px 16px;border:3px solid #2b2f4a;border-radius:10px;background:#fffdf3;color:#1d7fb8;font-family:var(--px,monospace);font-weight:700;font-size:20px;box-shadow:0 4px 0 rgba(0,0,0,.25);pointer-events:none;transition:opacity .3s,transform .3s}
.xp-pill.out{opacity:0;transform:translate(-50%,-10px)}
.xp-up{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:9999;cursor:pointer;width:min(420px,calc(100vw - 24px));animation:xpIn .3s steps(5)}
.xp-up-in{position:relative;background:#fffdf3;border:4px solid #2b2f4a;border-radius:10px;padding:14px 40px 14px 16px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
.xp-up-in::before{content:"";position:absolute;inset:4px;border:2px solid #d2d9ef;border-radius:6px;pointer-events:none}
.xp-up-in p{margin:0;font-family:var(--px,monospace);font-size:20px;color:#1d2a4d;position:relative}
.xp-up-in .arrow{position:absolute;right:16px;bottom:12px;border:7px solid transparent;border-top:9px solid #e3350d}
.xp-up.out{opacity:0;transform:translate(-50%,-14px);transition:.28s}
@keyframes xpIn{from{opacity:0;transform:translate(-50%,-30px)}to{opacity:1;transform:translate(-50%,0)}}
.xp-wel{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(5,12,35,.55);padding:16px}
.xp-wel-card{max-width:380px;background:#fffdf3;color:#1d2a4d;border:4px solid #2b2f4a;border-radius:12px;padding:20px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.4)}
.xp-wel-card h3{margin:4px 0 8px;font-family:var(--px,monospace);font-size:24px}
@media (prefers-reduced-motion:reduce){.xp-up{animation:none}.xp-fill{transition:none}}`};
 const U=C.unit||"XP",P=C.pfx,SEEN=P+":xpseen",BASE=P+":xpbase",BOOST=15*60e3,CANDY=P+":candy",fmt=n=>Math.round(n).toLocaleString();
 const J=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
 const dayRe=new RegExp("^"+C.dayPfx+":(\\d{4}-\\d{2}-\\d{2}):(main|e|m|h|x)$");
 const tierOf=(id,set)=>{const q=QBYID[id];return q&&C.right[q.t]!=null?q.t:(set&&set!=="main"?set:"m")};
 function tally(){
  const T={daily:0,bonus:0,climb:0,endless:0,finds:0,other:0,old:0,ach:0,sec:0,coll:0,candy:0,answers:0},got=new Set();
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),m=k&&k.match(dayRe);if(!m)continue;const v=J(k);
   if(!v||!Array.isArray(v.ids)||!Array.isArray(v.marks))continue;const set=m[2];
   v.ids.forEach(id=>got.add(m[1]+"|"+set+"|"+id));v.marks.forEach((ok,j)=>{T.daily+=ok?C.right[tierOf(v.ids[j],set)]:C.wrong;T.answers++});
   if(v.marks.length&&v.marks.length>=v.ids.length){T.bonus+=set==="main"?C.mainDone:C.setDone;if(v.marks.every(Boolean))T.bonus+=set==="main"?C.mainPerfect:C.setPerfect}}
  const L=J(P+":alog")||{};let eR=0,eW=0;
  for(const d in L)for(const s of (L[d]||[])){const p=String(s).split("|");if(p.length<3)continue;const ok=p.pop()==="1",id=p.pop(),mode=p.join("|");
   const ds=mode==="main"?"main":mode.startsWith("daily-")?mode.slice(6):null;
   if(ds){if(!got.has(d+"|"+ds+"|"+id)){T.daily+=ok?C.right[tierOf(id,ds)]:C.wrong;T.answers++}continue}  // a set still being played counts right away
   if(mode.startsWith("daily"))continue;const xp=ok?C.right[tierOf(id)]:C.wrong;T.answers++;
   const cm=C.climb&&mode.match(/^climb-(\d+)$/);if(cm){T.climb+=Math.round(xp*(C.climb.mult[+cm[1]-1]||1));continue}
   if(mode==="endless"){T.endless+=xp;ok?eR++:eW++}else if(mode==="crate"||mode==="grass")T.finds+=xp;else T.other+=xp}
  const E=J(C.ekey)||{};const preR=Math.max(0,(E.right||0)-eR),preW=Math.max(0,((E.total||0)-(E.right||0))-eW);
  T.old=preR*C.oldRight+preW*C.oldWrong;T.answers+=preR+preW;
  if(C.climb)T.climb+=((J(P+":climb")||{}).clWins||0)*C.climb.win;
  T.ach=((J(P+":ach")||[]).length)*C.mile;T.sec=((J(P+":secrets")||[]).length)*C.secret;
  const cs=Object.assign({},J(P+":collsum")||{},C.extra?C.extra():{});for(const k in C.coll)T.coll+=(+cs[k]||0)*C.coll[k];
  if(C.candy){const c=J(CANDY)||{};T.candy=+c.xp||0}
  T.base=T.daily+T.bonus+T.climb+T.endless+T.finds+T.other+T.old+T.ach+T.sec+T.coll;
  let rb=J(P+":xprebal");if(rb==null){rb=J(SEEN)!=null?T.base:0;try{localStorage.setItem(P+":xprebal",JSON.stringify(rb))}catch(e){}}
  T.rebal=+rb||0;T.total=T.base+T.candy+T.rebal;return T}
 const reach=C.reach,levelOf=t=>{let l=1;while((!C.cap||l<C.cap)&&reach(l+1)<=t)l++;return l};
 const info=t=>{const l=levelOf(t),max=C.cap&&l>=C.cap,a=reach(l),b=max?a:reach(l+1);return {l,max,into:t-a,need:b-a,pct:max?100:Math.min(100,100*(t-a)/(b-a))}};
 /* the level strip under the header */
 const st=document.createElement("style");st.textContent=C.css;document.head.appendChild(st);
 const strip=document.createElement("button");strip.className="xp-strip";strip.type="button";
 document.querySelector("header").after(strip);
 function paint(t){const I=info(t);strip.setAttribute("aria-label",`Level ${I.l}${I.max?", max level":`, ${fmt(I.into)} of ${fmt(I.need)} ${U} to the next level`}. Open levels.`);
  strip.innerHTML=C.stripHTML(I,fmt)+boostHTML()}
 const boostLeft=()=>C.candy?Math.max(0,((J(CANDY)||{}).until||0)-Date.now()):0;
 const mmss=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
 function boostHTML(){const l=boostLeft();return l?`<span class="xp-boost" title="Rare Candy: double ${U}">2× ${mmss(l)}</span>`:""}
 let tick=null;function ticker(){clearInterval(tick);if(!boostLeft())return;tick=setInterval(()=>{const b=strip.querySelector(".xp-boost"),l=boostLeft();
  if(!l){clearInterval(tick);paint(last||0);if(document.getElementById("xp-root"))view();return}if(b)b.textContent="2× "+mmss(l);const v=document.getElementById("xp-boost-t");if(v)v.textContent=mmss(l)},1000)}
 /* +XP pill and level-up banner */
 let pill=null,pillT,pillSum=0;
 function plus(n,dbl){pillSum=pill?pillSum+n:n;if(!pill){pill=document.createElement("div");pill.className="xp-pill";pill.setAttribute("aria-hidden","true");document.body.appendChild(pill)}
  pill.textContent=`+${fmt(pillSum)} ${U}`+(dbl?" (2×)":"");pill.classList.remove("out");pill.animate([{transform:"translate(-50%,8px) scale(.92)",opacity:.4},{transform:"translate(-50%,0) scale(1)",opacity:1}],{duration:220,easing:"ease-out"});
  clearTimeout(pillT);pillT=setTimeout(()=>{const p=pill;if(!p)return;p.classList.add("out");setTimeout(()=>p.remove(),300);pill=null},1900)}
 let bannerQ=[],bannerOn=false;
 function levelUp(from,to){bannerQ.push([from,to]);if(!bannerOn)nextBanner()}
 function nextBanner(){const n=bannerQ.shift();if(!n){bannerOn=false;return}bannerOn=true;const [from,to]=n;if(pill){pill.remove();pill=null}
  const d=document.createElement("div");d.className="xp-up";d.setAttribute("role","status");d.innerHTML=C.upHTML(from,to);document.body.appendChild(d);
  try{window.SND&&SND.play(C.upSound)}catch(e){}
  const R=matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;if(!R&&typeof confetti==="function"&&!document.querySelector(".vr"))try{confetti(1300,50)}catch(e){}
  const close=()=>{if(!d.isConnected)return;d.classList.add("out");setTimeout(()=>{d.remove();nextBanner()},280)};d.onclick=close;setTimeout(close,3400)}
 /* welcome: XP for everything played before levels existed */
 function welcome(t){const I=info(t),T=tally();const o=document.createElement("div");o.className="xp-wel";o.setAttribute("role","dialog");o.setAttribute("aria-label","Levels are here");
  o.innerHTML=`<div class="xp-wel-card">${C.welcomeTop(I)}<h3>Levels are here!</h3><p>Everything you played before today still counts. You earned <b>${fmt(t)} ${U}</b> from ${fmt(T.answers)} answers, plus your achievements, secrets and collections.</p>
   <p class="muted" style="font-size:14px">From now on, every answer in every mode gives ${U}. Tap the level bar any time to see where it came from.</p><button class="btn" type="button">Nice!</button></div>`;
  document.body.appendChild(o);const b=o.querySelector("button");b.focus();b.onclick=()=>{o.remove();try{window.SND&&SND.play(C.upSound)}catch(e){}}}
 /* keep it up to date: anything that saves game data triggers a quiet recount */
 let last=null,timer=null,setRef=null,setStart=0;
 const si=Storage.prototype.setItem;
 function check(quiet,live){if(typeof S!=="undefined"&&S&&last!=null){const ref=S.qs||S;if(ref!==setRef){setRef=ref;setStart=last}}const T=tally();let t=T.total,dbl=false;const seen=J(SEEN);
  if(C.candy){const bs=J(BASE),c=J(CANDY)||{};   // while a Rare Candy is active, new EXP counts twice
   if(live&&bs!=null&&T.base>bs&&Date.now()<(c.until||0)&&!info(t).max){c.xp=(+c.xp||0)+(T.base-bs);try{si.call(localStorage,CANDY,JSON.stringify(c))}catch(e){}t+=T.base-bs;dbl=true}
   try{si.call(localStorage,BASE,JSON.stringify(T.base))}catch(e){}}
  paint(t);if(document.getElementById("xp-root"))view();
  if(seen==null){try{localStorage.setItem(SEEN,JSON.stringify(t))}catch(e){}if(t>0&&!quiet)setTimeout(()=>welcome(t),600);last=t;return}
  if(t>seen){if(!quiet){plus(t-seen,dbl);const a=levelOf(seen),b=levelOf(t);if(b>a)setTimeout(()=>levelUp(a,b),450)}try{localStorage.setItem(SEEN,JSON.stringify(t))}catch(e){}}
  else if(t<seen){try{localStorage.setItem(SEEN,JSON.stringify(t))}catch(e){}}last=t}
 Storage.prototype.setItem=function(k,v){si.call(this,k,v);if(this===localStorage&&typeof k==="string"&&k!==SEEN&&k!==P+":xprebal"&&(k.startsWith(P+":")||k.startsWith(C.dayPfx+":"))){clearTimeout(timer);timer=setTimeout(()=>check(false,true),C.delay)}};
 /* the Levels page */
 const ROWS=[["daily","Daily sets"],["bonus","Finishing and perfect sets"],["climb",C.climb?C.climb.label:""],["endless","Endless"],["other",C.otherLabel],["finds",C.findLabel],["old","Endless from before levels"],["ach","Achievements"],["sec","Secrets"],["coll","Collections"],["candy","Rare Candy (double EXP)"],["rebal","Kept from before the XP rebalance"]];
 function view(){const T=tally(),I=info(T.total);
  app.innerHTML=`<div id="xp-root"><h2>${C.title}</h2><div class="xp-big">${C.bigHTML(I,fmt)}</div>
   <div class="xp-track xp-track-lg"><span class="xp-fill" style="width:${I.pct}%"></span></div>
   <p class="muted" style="margin:8px 0 16px">${I.max?`You've reached the max level. Total: <b>${fmt(T.total)} ${U}</b>.`:`<b>${fmt(I.need-I.into)} ${U}</b> to Level ${I.l+1}. Total: ${fmt(T.total)} ${U}.`}</p>
   ${C.candy?candyHTML(T,I):""}
   <h3 class="ach-h">Where your ${U} came from</h3><table class="xp-tab">${ROWS.filter(([k])=>T[k]).map(([k,n])=>`<tr><td>${n}</td><td>${fmt(T[k])}</td></tr>`).join("")||`<tr><td>Nothing yet. Play a set to start leveling up!</td><td></td></tr>`}</table>
   <h3 class="ach-h">How to earn ${U}</h3><ul class="xp-how">${C.how.map(h=>`<li>${h}</li>`).join("")}</ul>
   <p class="muted" style="font-size:14px;margin-top:14px">${C.rewardsNote}</p></div>`;
  const cb=document.getElementById("xp-candy");if(cb)cb.onclick=useCandy}
 function candies(){const e=C.candy.earned(),u=(J(CANDY)||{}).used||0;return {e,u,left:Math.max(0,e-u)}}
 function candyHTML(T,I){const c=candies(),l=boostLeft();return `<div class="xp-candy">${C.candy.icon}<div><b>Rare Candy × ${c.left}</b><span>${l?`Double ${U} is on: <b id="xp-boost-t">${mmss(l)}</b> left. `:""}Each one doubles every bit of ${U} you earn for 15 minutes, so use it right before you play. You get one for every Pokémon you master.</span></div>
   ${c.left&&!I.max?`<button class="btn" id="xp-candy" type="button">${l?"Add 15 minutes":"Use one"}</button>`:""}</div>`}
 function useCandy(){const c=candies(),T=tally(),I=info(T.total);if(!c.left||I.max)return;const cur=J(CANDY)||{};
  try{si.call(localStorage,CANDY,JSON.stringify({used:(cur.used||0)+1,xp:+cur.xp||0,until:Math.max(Date.now(),cur.until||0)+BOOST}))}catch(e){}
  try{window.SND&&SND.play(C.upSound)}catch(e){}paint(last||T.total);view();ticker()}
 strip.onclick=()=>{S=null;document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected","false"));view();scrollTo({top:0});try{window.SND&&SND.play("tab")}catch(e){}};
 function setGain(){const T=tally();let g=T.total-setStart;if(C.candy){const c=J(CANDY)||{},bs=J(BASE);if(bs!=null&&T.base>bs&&Date.now()<(c.until||0))g+=T.base-bs}return Math.max(0,Math.round(g))}
 function est(qs,marks){return Math.round(qs.reduce((a,q,k)=>a+(marks[k]?(C.right[q.t]||0):0),0))}
 window.__xp={tally,info,check,view,setGain,est};
 check(false);ticker();
})();
/* Rewards: backgrounds and songs unlocked by level, or by finishing the matching collection.
   Shown on the Levels page; the chosen background sits in the sky behind everything, the chosen song replaces the menu music. */
(()=>{if(!window.__xp)return;
 const C={pfx:"pokecatch",skyHost:".pk-night",skyBefore:".pk-moon",thumbBg:"linear-gradient(#6fb6ff,#d8f0ff)",noteIcon:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12" fill="none" stroke="#fff" stroke-width="2"/><circle cx="6.5" cy="18" r="2.6" fill="#fff"/><circle cx="17.5" cy="16" r="2.6" fill="#fff"/></svg>`,lockIcon:`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="#fff" stroke="#2a3245" stroke-width="1.4"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#2a3245" stroke-width="1"/><circle cx="12" cy="15.4" r="1.5" fill="#2a3245"/></svg>`,newTitle:"New reward unlocked!",
 blurb:"Completing a region in the Pokédex unlocks its backgrounds and song right away. Pick one to make it yours.",
 later:"More regions are on the way, up to Level 45. If you're already past that, they'll unlock the moment they're added.",
 groups:[{id:"g1",name:"Kanto"},{id:"g2",name:"Johto"},{id:"g3",name:"Hoenn"},{id:"g4",name:"Sinnoh"}],items:[{id:"kanto",kind:"sky",group:"g1",name:"Kanto: Moonlit Mountain",sub:"Route trees, a moonlit mountain and shooting stars",level:2,collText:"complete Kanto in the Pokédex",coll:c=>(c.regions||[]).includes(1),tint:"linear-gradient(#bfe8a044,#9bbc0f18 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g fill="#fff" opacity=".9" shape-rendering="crispEdges"><g style="animation:rwDrift 40s linear infinite alternate"><path d="M24 20h16v-3h10v3h6v4H24z"/></g><g style="animation:rwDrift 52s linear infinite alternate-reverse"><path d="M98 14h14v-3h8v3h8v4h-30z"/></g></g><g style="animation:rwShoot 11s linear infinite"><path d="M120 6l-14 7" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/><path d="M120 6l-6 3" stroke="#fffbd0" stroke-width="2" stroke-linecap="round"/></g></svg></div><div class="rw-low"><div class="rw-loww"><svg class="rw-art" viewBox="0 30 160 60" preserveAspectRatio="xMidYMax meet"><defs><clipPath id="rwX1l"><rect x="0" y="0" width=".6" height="200"/></clipPath><clipPath id="rwX1r"><rect x="159.4" y="0" width=".6" height="200"/></clipPath></defs><g transform="matrix(1500 0 0 1 -900 0)"><use href="#rwX1" clip-path="url(#rwX1l)"/></g><g transform="matrix(1500 0 0 1 -238940.4 0)"><use href="#rwX1" clip-path="url(#rwX1r)"/></g><g id="rwX1"><g shape-rendering="crispEdges"><path d="M44 90V70h6v-6h6v-6h6v-5h4v-4h12v4h4v5h6v6h6v6h6v20z" fill="#7a9a6a" opacity=".75"/><path d="M68 53h4v-2h8v2h4v2h-4v2h-8v-2h-4z" fill="#5a7a4a" opacity=".9"/><path d="M74 51h2v-2h2v2h2v2h-2v2h-2v-2h-2z" fill="#fffbd0" style="animation:rwPulse 2.4s ease-in-out infinite"/><g transform="translate(0 64)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#3f7a46"/><path d="M4 4h2v2H4zM2 8h2v2H2zM8 10h2v2H8z" fill="#7ac070"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(12 64)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#3f7a46"/><path d="M4 4h2v2H4zM2 8h2v2H2zM8 10h2v2H8z" fill="#7ac070"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(24 64)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#3f7a46"/><path d="M4 4h2v2H4zM2 8h2v2H2zM8 10h2v2H8z" fill="#7ac070"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(36 64)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#3f7a46"/><path d="M4 4h2v2H4zM2 8h2v2H2zM8 10h2v2H8z" fill="#7ac070"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(112 64)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#3f7a46"/><path d="M4 4h2v2H4zM2 8h2v2H2zM8 10h2v2H8z" fill="#7ac070"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(124 64)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#3f7a46"/><path d="M4 4h2v2H4zM2 8h2v2H2zM8 10h2v2H8z" fill="#7ac070"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(136 64)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#3f7a46"/><path d="M4 4h2v2H4zM2 8h2v2H2zM8 10h2v2H8z" fill="#7ac070"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(148 64)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#3f7a46"/><path d="M4 4h2v2H4zM2 8h2v2H2zM8 10h2v2H8z" fill="#7ac070"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><path d="M0 86h160v4H0z" fill="#3f7a46"/><path d="M0 86h160v1H0z" fill="#5a9a52"/></g></g></svg></div></div>`},{id:"kanto2",kind:"sky",group:"g1",name:"Kanto: Ghost Town",sub:"A quiet town at night, a tall stone tower, purple fog and drifting lights",level:3,collText:"complete Kanto in the Pokédex",coll:c=>(c.regions||[]).includes(1),tint:"linear-gradient(#2a1a4a77,#7a5ad814 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwGhost 7s ease-in-out 0s infinite"><circle cx="34" cy="40" r="1.4" fill="#c8a8ff" opacity=".8"/><circle cx="34" cy="40" r="3.4" fill="#a87aff" opacity=".2"/></g><g style="animation:rwGhost 9s ease-in-out 2s infinite"><circle cx="58" cy="30" r="1.4" fill="#c8a8ff" opacity=".8"/><circle cx="58" cy="30" r="3.4" fill="#a87aff" opacity=".2"/></g><g style="animation:rwGhost 8s ease-in-out 4s infinite"><circle cx="116" cy="36" r="1.4" fill="#c8a8ff" opacity=".8"/><circle cx="116" cy="36" r="3.4" fill="#a87aff" opacity=".2"/></g><g style="animation:rwGhost 10s ease-in-out 1s infinite"><circle cx="136" cy="26" r="1.4" fill="#c8a8ff" opacity=".8"/><circle cx="136" cy="26" r="3.4" fill="#a87aff" opacity=".2"/></g><g style="animation:rwGhost 9s ease-in-out 6s infinite"><circle cx="86" cy="22" r="1.4" fill="#c8a8ff" opacity=".8"/><circle cx="86" cy="22" r="3.4" fill="#a87aff" opacity=".2"/></g></svg></div><div class="rw-low"><div class="rw-loww"><svg class="rw-art" viewBox="0 30 160 60" preserveAspectRatio="xMidYMax meet"><defs><clipPath id="rwX2l"><rect x="0" y="0" width=".6" height="200"/></clipPath><clipPath id="rwX2r"><rect x="159.4" y="0" width=".6" height="200"/></clipPath></defs><g transform="matrix(1500 0 0 1 -900 0)"><use href="#rwX2" clip-path="url(#rwX2l)"/></g><g transform="matrix(1500 0 0 1 -238940.4 0)"><use href="#rwX2" clip-path="url(#rwX2r)"/></g><g id="rwX2"><g shape-rendering="crispEdges"><path d="M94 90V44h20v46z" fill="#6a6478"/><path d="M92 44h24v-4H92z" fill="#4a4458"/><path d="M96 40V30h16v10z" fill="#6a6478"/><path d="M94 30h20v-3H94z" fill="#4a4458"/><path d="M98 27v-7h12v7z" fill="#6a6478"/><path d="M100 20l4-5 4 5z" fill="#4a4458"/><path d="M98 50h3v4h-3z" fill="#ffd27a" style="animation:rwPulse 2.6s ease-in-out infinite"/><path d="M107 50h3v4h-3z" fill="#ffd27a" style="animation:rwPulse 3.2s ease-in-out infinite"/><path d="M98 62h3v4h-3z" fill="#ffd27a" style="animation:rwPulse 3s ease-in-out infinite"/><path d="M107 66h3v4h-3z" fill="#ffd27a" style="animation:rwPulse 2.4s ease-in-out infinite"/><path d="M102 34h3v4h-3z" fill="#ffd27a" style="animation:rwPulse 2.8s ease-in-out infinite"/><path d="M20 90V74h14v16z" fill="#8a8498"/><path d="M18 74l9-6 9 6z" fill="#6a4a9a"/><path d="M25 80h4v4h-4z" fill="#ffd27a"/><path d="M44 90V78h14v12z" fill="#8a8498"/><path d="M42 78l9-6 9 6z" fill="#6a4a9a"/><path d="M49 84h4v4h-4z" fill="#ffd27a"/><path d="M130 90V76h14v14z" fill="#8a8498"/><path d="M128 76l9-6 9 6z" fill="#6a4a9a"/><path d="M135 82h4v4h-4z" fill="#ffd27a"/><path d="M0 86h160v4H0z" fill="#5a5468"/><path d="M0 86h160v1H0z" fill="#7a7488"/></g><g opacity=".55"><ellipse cx="40" cy="84" rx="40" ry="5" fill="#a88ad8" style="animation:rwDrift 18s ease-in-out infinite alternate"/><ellipse cx="120" cy="82" rx="46" ry="5" fill="#9a7ad0" style="animation:rwDrift 22s ease-in-out infinite alternate-reverse"/></g></g></svg></div></div>`},{id:"song-kanto",kind:"song",group:"g1",name:"Kanto song",sub:"An original route-style track",level:5,collText:"complete Kanto in the Pokédex",coll:c=>(c.regions||[]).includes(1),song:"pkKanto"},{id:"johto",kind:"sky",group:"g2",name:"Johto: Pagoda Town",sub:"Old pagodas, autumn trees and falling leaves",level:7,collText:"complete Johto in the Pokédex",coll:c=>(c.regions||[]).includes(2),tint:"linear-gradient(#ffb36b44,#e0552e14 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g fill="#fff" opacity=".85"><g style="animation:rwDrift 44s linear infinite alternate"><ellipse cx="38" cy="16" rx="11" ry="3"/><ellipse cx="44" cy="13.6" rx="6" ry="2.6"/></g><g style="animation:rwDrift 56s linear infinite alternate-reverse"><ellipse cx="118" cy="24" rx="9" ry="2.4"/></g></g><g style="animation:rwLeaf 13s linear 0s infinite"><path transform="translate(30 -4) scale(.55)" d="M0 -4l1.2 2.6 2.8-.6-1.4 2.4 2.4 1.6-2.8.4.4 2.8L0 3.6l-2.6 1.6.4-2.8-2.8-.4 2.4-1.6-1.4-2.4 2.8.6z" fill="#e0552e"/></g><g style="animation:rwLeaf 15s linear 4s infinite"><path transform="translate(56 -4) scale(.55)" d="M0 -4l1.2 2.6 2.8-.6-1.4 2.4 2.4 1.6-2.8.4.4 2.8L0 3.6l-2.6 1.6.4-2.8-2.8-.4 2.4-1.6-1.4-2.4 2.8.6z" fill="#f0a030"/></g><g style="animation:rwLeaf 12s linear 8s infinite"><path transform="translate(84 -4) scale(.55)" d="M0 -4l1.2 2.6 2.8-.6-1.4 2.4 2.4 1.6-2.8.4.4 2.8L0 3.6l-2.6 1.6.4-2.8-2.8-.4 2.4-1.6-1.4-2.4 2.8.6z" fill="#d43a2a"/></g><g style="animation:rwLeaf 16s linear 2s infinite"><path transform="translate(108 -4) scale(.55)" d="M0 -4l1.2 2.6 2.8-.6-1.4 2.4 2.4 1.6-2.8.4.4 2.8L0 3.6l-2.6 1.6.4-2.8-2.8-.4 2.4-1.6-1.4-2.4 2.8.6z" fill="#e0552e"/></g><g style="animation:rwLeaf 14s linear 6s infinite"><path transform="translate(130 -4) scale(.55)" d="M0 -4l1.2 2.6 2.8-.6-1.4 2.4 2.4 1.6-2.8.4.4 2.8L0 3.6l-2.6 1.6.4-2.8-2.8-.4 2.4-1.6-1.4-2.4 2.8.6z" fill="#f0a030"/></g><g style="animation:rwLeaf 17s linear 10s infinite"><path transform="translate(70 -4) scale(.55)" d="M0 -4l1.2 2.6 2.8-.6-1.4 2.4 2.4 1.6-2.8.4.4 2.8L0 3.6l-2.6 1.6.4-2.8-2.8-.4 2.4-1.6-1.4-2.4 2.8.6z" fill="#d43a2a"/></g></svg></div><div class="rw-low"><div class="rw-loww"><svg class="rw-art" viewBox="0 30 160 60" preserveAspectRatio="xMidYMax meet"><defs><clipPath id="rwX3l"><rect x="0" y="0" width=".6" height="200"/></clipPath><clipPath id="rwX3r"><rect x="159.4" y="0" width=".6" height="200"/></clipPath></defs><g transform="matrix(1500 0 0 1 -900 0)"><use href="#rwX3" clip-path="url(#rwX3l)"/></g><g transform="matrix(1500 0 0 1 -238940.4 0)"><use href="#rwX3" clip-path="url(#rwX3r)"/></g><g id="rwX3"><g shape-rendering="crispEdges"><path d="M0 90V78h20v-3h16v3h20v12z" fill="#8a9a6a" opacity=".7"/><path d="M116 50h16l-3 3h-10z" fill="#6a3a2a"/><path d="M120 53h8v4h-8z" fill="#c8a070"/><path d="M114 57h20l-3 3h-14z" fill="#6a3a2a"/><path d="M118 60h12v4h-12z" fill="#c8a070"/><path d="M112 64h24l-3 3h-18z" fill="#6a3a2a"/><path d="M116 67h16v4h-16z" fill="#c8a070"/><path d="M110 71h28l-3 3h-22z" fill="#6a3a2a"/><path d="M114 74h20v4h-20z" fill="#c8a070"/><path d="M123 44h2v6h-2z" fill="#e8c060"/><path d="M110 78h28v12h-28z" fill="#6a3a2a"/><path d="M24 64h20l-3 3h-14z" fill="#4a3a32"/><path d="M28 67h12v4h-12z" fill="#8a7a6a"/><path d="M22 71h24l-3 3h-18z" fill="#4a3a32"/><path d="M26 74h16v4h-16z" fill="#8a7a6a"/><path d="M22 78h24v12H22z" fill="#4a3a32"/><g transform="translate(56 66)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#d4682e"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(68 66)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#e0952e"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(84 66)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#c84a2a"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g transform="translate(96 66)"><path d="M2 18V14H0V8h2V4h2V2h4v2h2v4h2v6h-2v4H8v4H4v-4z" fill="#e0952e"/><path d="M5 18h2v8H5z" fill="#6a4a2a"/></g><g style="animation:rwPulse 2.2s ease-in-out infinite"><path d="M62 74h3v4h-3z" fill="#ffb84a"/><path d="M63 72h1v2h-1z" fill="#4a3a32"/></g><g style="animation:rwPulse 2.8s ease-in-out infinite"><path d="M78 74h3v4h-3z" fill="#ffb84a"/><path d="M79 72h1v2h-1z" fill="#4a3a32"/></g><g style="animation:rwPulse 2.5s ease-in-out infinite"><path d="M92 74h3v4h-3z" fill="#ffb84a"/><path d="M93 72h1v2h-1z" fill="#4a3a32"/></g><path d="M0 86h160v4H0z" fill="#7a6a3a"/><path d="M0 86h160v1H0z" fill="#a08a4a"/></g></g></svg></div></div>`},{id:"johto2",kind:"sky",group:"g2",name:"Johto: Stormy Lake",sub:"A wide lake under a red-tinted, stormy sky",level:8,collText:"complete Johto in the Pokédex",coll:c=>(c.regions||[]).includes(2),tint:"linear-gradient(#a03a3a55,#ff6a4a14 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g fill="#6a4a5a" opacity=".55"><g style="animation:rwDrift 30s ease-in-out infinite alternate"><ellipse cx="40" cy="16" rx="18" ry="4"/><ellipse cx="50" cy="13" rx="10" ry="3.5"/></g><g style="animation:rwDrift 38s ease-in-out infinite alternate-reverse"><ellipse cx="116" cy="22" rx="20" ry="4.4"/><ellipse cx="104" cy="19" rx="9" ry="3"/></g></g><path d="M120 26l-3 8h3l-4 9" fill="none" stroke="#ffe0a8" stroke-width=".7" opacity="0" style="animation:rwBolt 9s steps(1) infinite"/></svg></div><div class="rw-low"><div class="rw-loww"><svg class="rw-art" viewBox="0 30 160 60" preserveAspectRatio="xMidYMax meet"><defs><clipPath id="rwX4l"><rect x="0" y="0" width=".6" height="200"/></clipPath><clipPath id="rwX4r"><rect x="159.4" y="0" width=".6" height="200"/></clipPath></defs><g transform="matrix(1500 0 0 1 -900 0)"><use href="#rwX4" clip-path="url(#rwX4l)"/></g><g transform="matrix(1500 0 0 1 -238940.4 0)"><use href="#rwX4" clip-path="url(#rwX4r)"/></g><g id="rwX4"><g shape-rendering="crispEdges"><path d="M0 90V70h160v20z" fill="#3a6a9a"/><path d="M0 70h160v2H0z" fill="#8ab8e0" opacity=".6"/><path d="M12 74h14v1h-14z" fill="#bfe0ff" opacity=".7" style="animation:rwDrift 6s ease-in-out infinite alternate"/><path d="M50 78h18v1h-18z" fill="#bfe0ff" opacity=".7" style="animation:rwDrift 7s ease-in-out infinite alternate"/><path d="M96 75h12v1h-12z" fill="#bfe0ff" opacity=".7" style="animation:rwDrift 5s ease-in-out infinite alternate"/><path d="M128 80h16v1h-16z" fill="#bfe0ff" opacity=".7" style="animation:rwDrift 8s ease-in-out infinite alternate"/><path d="M30 83h10v1h-10z" fill="#bfe0ff" opacity=".7" style="animation:rwDrift 6s ease-in-out infinite alternate"/><path d="M80 84h14v1h-14z" fill="#bfe0ff" opacity=".7" style="animation:rwDrift 7s ease-in-out infinite alternate"/><path d="M0 70V62h18l8-4h20l10 4h30l10-5h22l10 5h32v8z" fill="#2f5a4a"/><path d="M4 62l3-7 3 7z" fill="#22483a"/><path d="M13 62l3-7 3 7z" fill="#22483a"/><path d="M22 62l3-7 3 7z" fill="#22483a"/><path d="M31 62l3-7 3 7z" fill="#22483a"/><path d="M40 62l3-7 3 7z" fill="#22483a"/><path d="M49 62l3-7 3 7z" fill="#22483a"/><path d="M58 62l3-7 3 7z" fill="#22483a"/><path d="M67 62l3-7 3 7z" fill="#22483a"/><path d="M76 62l3-7 3 7z" fill="#22483a"/><path d="M85 62l3-7 3 7z" fill="#22483a"/><path d="M94 62l3-7 3 7z" fill="#22483a"/><path d="M103 62l3-7 3 7z" fill="#22483a"/><path d="M112 62l3-7 3 7z" fill="#22483a"/><path d="M121 62l3-7 3 7z" fill="#22483a"/><path d="M130 62l3-7 3 7z" fill="#22483a"/><path d="M139 62l3-7 3 7z" fill="#22483a"/><path d="M148 62l3-7 3 7z" fill="#22483a"/><path d="M0 86h40l6 4H0zM120 90l8-4h32v4z" fill="#6a6058"/><path d="M8 84h6v2H8zM140 84h7v2h-7z" fill="#857a70"/></g></g></svg></div></div>`},{id:"song-johto",kind:"song",group:"g2",name:"Johto song",sub:"An original temple-town track",level:10,collText:"complete Johto in the Pokédex",coll:c=>(c.regions||[]).includes(2),song:"pkJohto"},{id:"hoenn",kind:"sky",group:"g3",name:"Hoenn: Ash Route",sub:"Ash drifting down from a smoking volcano, with a cable car up the slope",level:12,collText:"complete Hoenn in the Pokédex",coll:c=>(c.regions||[]).includes(3),tint:"linear-gradient(#7cd8ff44,#ffe08a14 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwAsh 10s linear 0s infinite"><circle cx="40" cy="30" r="0.5" fill="#9a9aa4"/></g><g style="animation:rwAsh 12s linear 2s infinite"><circle cx="56" cy="30" r="0.4" fill="#9a9aa4"/></g><g style="animation:rwAsh 11s linear 4s infinite"><circle cx="70" cy="30" r="0.6" fill="#9a9aa4"/></g><g style="animation:rwAsh 13s linear 1s infinite"><circle cx="84" cy="30" r="0.45" fill="#9a9aa4"/></g><g style="animation:rwAsh 10s linear 6s infinite"><circle cx="98" cy="30" r="0.5" fill="#9a9aa4"/></g><g style="animation:rwAsh 12s linear 3s infinite"><circle cx="112" cy="30" r="0.4" fill="#9a9aa4"/></g><g style="animation:rwAsh 11s linear 7s infinite"><circle cx="126" cy="30" r="0.55" fill="#9a9aa4"/></g><g style="animation:rwAsh 14s linear 8s infinite"><circle cx="64" cy="30" r="0.4" fill="#9a9aa4"/></g><g style="animation:rwAsh 12s linear 5s infinite"><circle cx="92" cy="30" r="0.5" fill="#9a9aa4"/></g><g style="animation:rwAsh 10s linear 9s infinite"><circle cx="120" cy="30" r="0.45" fill="#9a9aa4"/></g></svg></div><div class="rw-low"><div class="rw-loww"><svg class="rw-art" viewBox="0 30 160 60" preserveAspectRatio="xMidYMax meet"><defs><clipPath id="rwX5l"><rect x="0" y="0" width=".6" height="200"/></clipPath><clipPath id="rwX5r"><rect x="159.4" y="0" width=".6" height="200"/></clipPath></defs><g transform="matrix(1500 0 0 1 -900 0)"><use href="#rwX5" clip-path="url(#rwX5l)"/></g><g transform="matrix(1500 0 0 1 -238940.4 0)"><use href="#rwX5" clip-path="url(#rwX5r)"/></g><g id="rwX5"><g shape-rendering="crispEdges"><path d="M70 90L96 54h14l26 36z" fill="#6a5048"/><path d="M96 54h14l-3 4h-8z" fill="#4a3430"/><path d="M100 54h6v2h-6z" fill="#ff7a3a"/><g style="animation:rwPlume 6s ease-out 0s infinite"><rect x="101" y="46" width="5" height="5" fill="#a0a0a8" opacity=".85"/></g><g style="animation:rwPlume 6s ease-out 1.5s infinite"><rect x="104" y="46" width="4" height="4" fill="#a0a0a8" opacity=".85"/></g><g style="animation:rwPlume 6s ease-out 3s infinite"><rect x="99" y="46" width="6" height="6" fill="#a0a0a8" opacity=".85"/></g><g style="animation:rwPlume 6s ease-out 4.5s infinite"><rect x="103" y="46" width="5" height="5" fill="#a0a0a8" opacity=".85"/></g><path d="M60 86L104 58" stroke="#3a3a42" stroke-width=".6"/><g style="animation:rwCable 14s ease-in-out infinite alternate"><rect x="-3" y="0" width="6" height="4" fill="#d84a3a"/><path d="M0 0v-2" stroke="#3a3a42" stroke-width=".6"/></g><path d="M0 90V80h22l6-3h20l8 3h104v10z" fill="#7a8070"/><path d="M0 80h160v2H0z" fill="#b8bcb4"/><path d="M6 80v-3h1v-2h1v2h1v3z" fill="#c8ccc4"/><path d="M18 80v-3h1v-2h1v2h1v3z" fill="#c8ccc4"/><path d="M34 80v-3h1v-2h1v2h1v3z" fill="#c8ccc4"/><path d="M52 80v-3h1v-2h1v2h1v3z" fill="#c8ccc4"/><path d="M140 80v-3h1v-2h1v2h1v3z" fill="#c8ccc4"/><path d="M150 80v-3h1v-2h1v2h1v3z" fill="#c8ccc4"/><g transform="translate(10 66)"><path d="M3 14V10H1V6h2V3h2V1h2v2h2v3h2v4H9v4z" fill="#6a7a6a"/><path d="M3 4h6v1H3z" fill="#c8ccc4"/><path d="M5 14h2v4H5z" fill="#5a4a3a"/></g><g transform="translate(26 66)"><path d="M3 14V10H1V6h2V3h2V1h2v2h2v3h2v4H9v4z" fill="#6a7a6a"/><path d="M3 4h6v1H3z" fill="#c8ccc4"/><path d="M5 14h2v4H5z" fill="#5a4a3a"/></g><g transform="translate(142 66)"><path d="M3 14V10H1V6h2V3h2V1h2v2h2v3h2v4H9v4z" fill="#6a7a6a"/><path d="M3 4h6v1H3z" fill="#c8ccc4"/><path d="M5 14h2v4H5z" fill="#5a4a3a"/></g><path d="M0 86h160v4H0z" fill="#8a8a80"/><path d="M0 86h160v1H0z" fill="#b0b0a8"/></g></g></svg></div></div>`},{id:"hoenn2",kind:"sky",group:"g3",name:"Hoenn: Treetop City",sub:"Houses up in tall trees, joined by rope bridges",level:14,collText:"complete Hoenn in the Pokédex",coll:c=>(c.regions||[]).includes(3),tint:"linear-gradient(#9ae08a33,#ffe08a10 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g fill="#fff" opacity=".9"><g style="animation:rwDrift 44s linear infinite alternate"><ellipse cx="40" cy="18" rx="12" ry="3"/><ellipse cx="46" cy="15.6" rx="6" ry="2.6"/></g><g style="animation:rwDrift 58s linear infinite alternate-reverse"><ellipse cx="118" cy="26" rx="9" ry="2.4"/></g></g><g style="animation:rwLeaf 14s linear 0s infinite"><path transform="translate(36 -4) scale(.5)" d="M0-4c3 0 4 3 0 8-4-5-3-8 0-8z" fill="#5aa84a"/></g><g style="animation:rwLeaf 16s linear 5s infinite"><path transform="translate(70 -4) scale(.5)" d="M0-4c3 0 4 3 0 8-4-5-3-8 0-8z" fill="#5aa84a"/></g><g style="animation:rwLeaf 13s linear 9s infinite"><path transform="translate(104 -4) scale(.5)" d="M0-4c3 0 4 3 0 8-4-5-3-8 0-8z" fill="#5aa84a"/></g><g style="animation:rwLeaf 15s linear 3s infinite"><path transform="translate(130 -4) scale(.5)" d="M0-4c3 0 4 3 0 8-4-5-3-8 0-8z" fill="#5aa84a"/></g></svg></div><div class="rw-low"><div class="rw-loww"><svg class="rw-art" viewBox="0 30 160 60" preserveAspectRatio="xMidYMax meet"><defs><clipPath id="rwX6l"><rect x="0" y="0" width=".6" height="200"/></clipPath><clipPath id="rwX6r"><rect x="159.4" y="0" width=".6" height="200"/></clipPath></defs><g transform="matrix(1500 0 0 1 -900 0)"><use href="#rwX6" clip-path="url(#rwX6l)"/></g><g transform="matrix(1500 0 0 1 -238940.4 0)"><use href="#rwX6" clip-path="url(#rwX6r)"/></g><g id="rwX6"><g shape-rendering="crispEdges"><path d="M14 90V48h4V90z" fill="#7a5a3a"/><path d="M4 50h24v-6h-4v-4h-16v4h-4z" fill="#3f8a4a"/><path d="M8 40h16v-4h-16z" fill="#4a9a52"/><path d="M58 90V40h4V90z" fill="#7a5a3a"/><path d="M48 42h24v-6h-4v-4h-16v4h-4z" fill="#3f8a4a"/><path d="M52 32h16v-4h-16z" fill="#4a9a52"/><path d="M104 90V46h4V90z" fill="#7a5a3a"/><path d="M94 48h24v-6h-4v-4h-16v4h-4z" fill="#3f8a4a"/><path d="M98 38h16v-4h-16z" fill="#4a9a52"/><path d="M146 90V42h4V90z" fill="#7a5a3a"/><path d="M136 44h24v-6h-4v-4h-16v4h-4z" fill="#3f8a4a"/><path d="M140 34h16v-4h-16z" fill="#4a9a52"/><path d="M8 62h16v-7h-16z" fill="#c89a5a"/><path d="M6 55l10-5 10 5z" fill="#a04a3a"/><path d="M14 57h3v5h-3z" fill="#4a3020"/><path d="M8 62h16v1h-16z" fill="#6a4a2a"/><path d="M52 56h16v-7h-16z" fill="#c89a5a"/><path d="M50 49l10-5 10 5z" fill="#a04a3a"/><path d="M58 51h3v5h-3z" fill="#4a3020"/><path d="M52 56h16v1h-16z" fill="#6a4a2a"/><path d="M98 60h16v-7h-16z" fill="#c89a5a"/><path d="M96 53l10-5 10 5z" fill="#a04a3a"/><path d="M104 55h3v5h-3z" fill="#4a3020"/><path d="M98 60h16v1h-16z" fill="#6a4a2a"/><path d="M140 58h16v-7h-16z" fill="#c89a5a"/><path d="M138 51l10-5 10 5z" fill="#a04a3a"/><path d="M146 53h3v5h-3z" fill="#4a3020"/><path d="M140 58h16v1h-16z" fill="#6a4a2a"/><path d="M24 62Q38.0 67 52 56" fill="none" stroke="#8a6a3a" stroke-width=".8"/><path d="M24 59Q38.0 64 52 53" fill="none" stroke="#8a6a3a" stroke-width=".4"/><path d="M68 56Q83.0 65 98 60" fill="none" stroke="#8a6a3a" stroke-width=".8"/><path d="M68 53Q83.0 62 98 57" fill="none" stroke="#8a6a3a" stroke-width=".4"/><path d="M114 60Q127.0 65 140 58" fill="none" stroke="#8a6a3a" stroke-width=".8"/><path d="M114 57Q127.0 62 140 55" fill="none" stroke="#8a6a3a" stroke-width=".4"/><path d="M0 86h160v4H0z" fill="#4a7a3a"/><path d="M0 86h160v1H0z" fill="#6aa84a"/></g></g></svg></div></div>`},{id:"song-hoenn",kind:"song",group:"g3",name:"Hoenn song",sub:"An original adventure track",level:15,collText:"complete Hoenn in the Pokédex",coll:c=>(c.regions||[]).includes(3),song:"pkHoenn"},{id:"sinnoh",kind:"sky",group:"g4",name:"Sinnoh: Snowy Peaks",sub:"A snow-capped mountain range under falling snow",level:17,collText:"complete Sinnoh in the Pokédex",coll:c=>(c.regions||[]).includes(4),tint:"linear-gradient(#bfd8ff55,#ffffff14 60%,#0000)",art:`<div class="rw-topw"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><g style="animation:rwSnowP 9s linear 0s infinite"><circle cx="14" cy="-2" r="0.6" fill="#fff"/></g><g style="animation:rwSnowP 11s linear 3s infinite"><circle cx="32" cy="-2" r="0.4" fill="#fff"/></g><g style="animation:rwSnowP 10s linear 6s infinite"><circle cx="48" cy="-2" r="0.7" fill="#fff"/></g><g style="animation:rwSnowP 12s linear 1s infinite"><circle cx="66" cy="-2" r="0.5" fill="#fff"/></g><g style="animation:rwSnowP 9s linear 7s infinite"><circle cx="84" cy="-2" r="0.6" fill="#fff"/></g><g style="animation:rwSnowP 11s linear 4s infinite"><circle cx="100" cy="-2" r="0.4" fill="#fff"/></g><g style="animation:rwSnowP 10s linear 2s infinite"><circle cx="118" cy="-2" r="0.7" fill="#fff"/></g><g style="animation:rwSnowP 12s linear 8s infinite"><circle cx="134" cy="-2" r="0.5" fill="#fff"/></g><g style="animation:rwSnowP 9s linear 5s infinite"><circle cx="150" cy="-2" r="0.6" fill="#fff"/></g><g style="animation:rwSnowP 13s linear 9s infinite"><circle cx="24" cy="-2" r="0.5" fill="#fff"/></g><g style="animation:rwSnowP 10s linear 2.5s infinite"><circle cx="76" cy="-2" r="0.4" fill="#fff"/></g><g style="animation:rwSnowP 11s linear 6.5s infinite"><circle cx="126" cy="-2" r="0.5" fill="#fff"/></g></svg></div><div class="rw-low"><div class="rw-loww"><svg class="rw-art" viewBox="0 30 160 60" preserveAspectRatio="xMidYMax meet"><defs><clipPath id="rwX7l"><rect x="0" y="0" width=".6" height="200"/></clipPath><clipPath id="rwX7r"><rect x="159.4" y="0" width=".6" height="200"/></clipPath></defs><g transform="matrix(1500 0 0 1 -900 0)"><use href="#rwX7" clip-path="url(#rwX7l)"/></g><g transform="matrix(1500 0 0 1 -238940.4 0)"><use href="#rwX7" clip-path="url(#rwX7r)"/></g><g id="rwX7"><g shape-rendering="crispEdges"><path d="M0 90V62l16-14 14 10 22-26 20 18 18-12 22 22 16-14 32 20v24z" fill="#6a7a9a"/><path d="M9.1 54L16 48L24.4 54l-3.1 -0.9l-2.3 1.5l-3.1 -1.8l-2.3 1.2zM42.7 43L52 32L64.2 43l-4.3 -1.6l-3.2 2.8l-4.3 -3.3l-3.2 2.2zM76.5 47L90 38L99.0 47l-4.5 -1.3l-3.4 2.2l-4.5 -2.7l-3.4 1.8zM120.0 53L128 46L139.2 53l-3.8 -1.1l-2.9 1.8l-3.8 -2.1l-2.9 1.4z" fill="#f4f8ff"/><path d="M0 90V74l20-8 26 6 30-6 28 8 26-6 30 6v16z" fill="#8a9aba"/><g transform="translate(8 70)"><path d="M3 16V12H1V8h2V4h2V1h2v3h2v4h2v4H9v4z" fill="#2f5a4a"/><path d="M3 4h6v1H3zM1 8h10v1H1z" fill="#f4f8ff"/></g><g transform="translate(24 70)"><path d="M3 16V12H1V8h2V4h2V1h2v3h2v4h2v4H9v4z" fill="#2f5a4a"/><path d="M3 4h6v1H3zM1 8h10v1H1z" fill="#f4f8ff"/></g><g transform="translate(128 70)"><path d="M3 16V12H1V8h2V4h2V1h2v3h2v4h2v4H9v4z" fill="#2f5a4a"/><path d="M3 4h6v1H3zM1 8h10v1H1z" fill="#f4f8ff"/></g><g transform="translate(144 70)"><path d="M3 16V12H1V8h2V4h2V1h2v3h2v4h2v4H9v4z" fill="#2f5a4a"/><path d="M3 4h6v1H3zM1 8h10v1H1z" fill="#f4f8ff"/></g><path d="M0 86h160v4H0z" fill="#e8f0ff"/><path d="M0 86h160v1H0z" fill="#ffffff"/></g></g></svg></div></div>`},{id:"sinnoh2",kind:"sky",group:"g4",name:"Sinnoh: Ancient Pillars",sub:"Broken pillars on a peak where space and time swirl overhead",level:19,collText:"complete Sinnoh in the Pokédex",coll:c=>(c.regions||[]).includes(4),tint:"linear-gradient(#3a2a7a77,#8a6aff14 60%,#0000)",art:`<div class="rw-topw rw-big"><svg class="rw-art" viewBox="20 0 120 68" preserveAspectRatio="xMidYMin meet"><defs><radialGradient id="rwSt"><stop offset="0" stop-color="#e8d8ff" stop-opacity=".9"/><stop offset=".5" stop-color="#8a6aff" stop-opacity=".4"/><stop offset="1" stop-color="#3a2a8a" stop-opacity="0"/></radialGradient></defs><circle cx="80" cy="18" r="24" fill="url(#rwSt)" style="animation:rwPulse 6s ease-in-out infinite"/><g style="transform-origin:80px 18px;animation:rwSpin 30s linear infinite"><path d="M80 18m-18 0a18 7 0 1 0 36 0" fill="none" stroke="#bfe0ff" stroke-width=".6" opacity=".7"/></g><g style="transform-origin:80px 18px;animation:rwSpin 44s linear infinite reverse"><path d="M80 18m-22 2a22 9 0 1 0 44-2" fill="none" stroke="#ffc8f0" stroke-width=".5" opacity=".6"/></g><circle cx="20" cy="10" r=".4" fill="#fff" style="animation:rwPulse 2.4s ease-in-out infinite"/><circle cx="36" cy="30" r=".4" fill="#fff" style="animation:rwPulse 3.1s ease-in-out infinite"/><circle cx="124" cy="8" r=".4" fill="#fff" style="animation:rwPulse 2.7s ease-in-out infinite"/><circle cx="140" cy="32" r=".4" fill="#fff" style="animation:rwPulse 3.5s ease-in-out infinite"/><circle cx="58" cy="40" r=".4" fill="#fff" style="animation:rwPulse 2.9s ease-in-out infinite"/><circle cx="108" cy="44" r=".4" fill="#fff" style="animation:rwPulse 3.3s ease-in-out infinite"/></svg></div><div class="rw-low"><div class="rw-loww"><svg class="rw-art" viewBox="0 30 160 60" preserveAspectRatio="xMidYMax meet"><defs><clipPath id="rwX8l"><rect x="0" y="0" width=".6" height="200"/></clipPath><clipPath id="rwX8r"><rect x="159.4" y="0" width=".6" height="200"/></clipPath></defs><g transform="matrix(1500 0 0 1 -900 0)"><use href="#rwX8" clip-path="url(#rwX8l)"/></g><g transform="matrix(1500 0 0 1 -238940.4 0)"><use href="#rwX8" clip-path="url(#rwX8r)"/></g><g id="rwX8"><g shape-rendering="crispEdges"><path d="M0 90V70l30-10h100l30 10v20z" fill="#7a7488"/><path d="M30 60h100v2H30z" fill="#9a94a8"/><path d="M40 60V38h6V60z" fill="#d8d4e0"/><path d="M39 38h8v2h-8z" fill="#b8b4c4"/><path d="M41 42h1v16h-1z" fill="#ffffff" opacity=".5"/><path d="M56 60V30h6V60z" fill="#d8d4e0"/><path d="M55 30h8v2h-8z" fill="#b8b4c4"/><path d="M57 34h1v24h-1z" fill="#ffffff" opacity=".5"/><path d="M72 60V46h6V60z" fill="#d8d4e0"/><path d="M71 46h8v2h-8z" fill="#b8b4c4"/><path d="M73 50h1v8h-1z" fill="#ffffff" opacity=".5"/><path d="M92 60V32h6V60z" fill="#d8d4e0"/><path d="M91 32h8v2h-8z" fill="#b8b4c4"/><path d="M93 36h1v22h-1z" fill="#ffffff" opacity=".5"/><path d="M108 60V42h6V60z" fill="#d8d4e0"/><path d="M107 42h8v2h-8z" fill="#b8b4c4"/><path d="M109 46h1v12h-1z" fill="#ffffff" opacity=".5"/><path d="M122 60V36h6V60z" fill="#d8d4e0"/><path d="M121 36h8v2h-8z" fill="#b8b4c4"/><path d="M123 40h1v18h-1z" fill="#ffffff" opacity=".5"/><path d="M79 60v-4h10v4z" fill="#d8d4e0"/><path d="M79 57h10v1h-10z" fill="#ffffff" opacity=".5"/><path d="M89 60v-5h2v5z" fill="#b8b4c4"/><path d="M78 60l1-3v3z" fill="#b8b4c4"/><path d="M0 86h160v4H0z" fill="#5a5468"/></g></g></svg></div></div>`},{id:"song-sinnoh",kind:"song",group:"g4",name:"Sinnoh song",sub:"An original snowy track",level:20,collText:"complete Sinnoh in the Pokédex",coll:c=>(c.regions||[]).includes(4),song:"pkSinnoh"}],
 css:`@keyframes rwFloat{50%{transform:translateY(-1.6%)}}@keyframes rwSnowL{from{transform:translateY(0)}to{transform:translateY(50%)}}@keyframes rwFlapU{0%{opacity:1}50%{opacity:0}}@keyframes rwFlapD{0%{opacity:0}50%{opacity:1}}@keyframes rwBunt{0%,100%{transform:translateX(-6px) rotate(-.4deg)}50%{transform:translateX(6px) rotate(.4deg)}}@keyframes rwSnowD{from{background-position:0 0,0 0,0 0,0 0,0 0,0 0}to{background-position:20px 360px,-14px 360px,10px 360px,-8px 360px,12px 360px,-18px 360px}}@keyframes rwSpark{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(9px,-5px)}}@keyframes rwRollX{from{transform:translateX(-26px)}to{transform:translateX(14px)}}@keyframes rwRollR{from{transform:rotate(0)}to{transform:rotate(180deg)}}@keyframes rwBlimp{from{transform:translateX(-60px)}to{transform:translateX(220px)}}@keyframes rwGlide{from{transform:translateX(-30px)}to{transform:translateX(190px)}}@keyframes rwFlap{50%{transform:scaleY(.4)}}
@keyframes rwDrift{to{transform:translateX(10px)}}@keyframes rwSway{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}@keyframes rwFlutter{0%,100%{transform:skewX(0)}50%{transform:skewX(10deg)}}
@keyframes rwComet{from{transform:translate(8px,-5px)}to{transform:translate(-10px,6px)}}@keyframes rwFall{0%{transform:translate(0,0);opacity:0}6%{opacity:1}80%{opacity:1}100%{transform:translate(-62px,44px);opacity:0}}@keyframes rwTrail{0%{stroke-dashoffset:60;opacity:0}8%{opacity:1}45%,88%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
@keyframes rwFlicker{0%,100%{opacity:1}47%{opacity:.55}50%{opacity:1}83%{opacity:.7}86%{opacity:1}}@keyframes rwShimmer{50%{opacity:.6}}@keyframes rwRunes{50%{opacity:.25}}
@keyframes rwSmoke{0%{opacity:0;transform:translate(0,0) scale(.6)}15%{opacity:.7}100%{opacity:0;transform:translate(8px,-70px) scale(1.8)}}@keyframes rwEmber{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}100%{opacity:0;transform:translate(5px,-60px)}}
@keyframes rwShoot{0%,70%{opacity:0;transform:translate(0,0)}72%{opacity:1}85%{opacity:0;transform:translate(-50px,25px)}100%{opacity:0}}@keyframes rwGridMove{to{background-position:44px 44px}}@keyframes rwPulse{50%{opacity:.6}}@keyframes rwSnow{to{transform:translateY(50%)}}
@keyframes rwDash{to{stroke-dashoffset:-164}}@keyframes rwSpin{to{transform:rotate(360deg)}}
.rw-sky{position:absolute;inset:0;pointer-events:none}.rw-sky .rw-art,.rw-mini .rw-art{position:absolute;inset:0;width:100%;height:100%}.rw-snow{position:absolute;inset:-100% 0 0;background-image:radial-gradient(circle,#fff 1.2px,transparent 1.6px),radial-gradient(circle,#fff .9px,transparent 1.3px);background-size:46px 46px,29px 29px;background-position:0 0,13px 17px;opacity:.85;animation:rwSnow 18s linear infinite}.rw-grid9{position:absolute;inset:0;animation:rwGridMove 8s linear infinite;background-image:linear-gradient(#bff6ff33 1px,transparent 1px),linear-gradient(90deg,#bff6ff33 1px,transparent 1px);background-size:44px 44px}.rw-tint{position:absolute;inset:0}.rw-bunt{position:absolute;left:-30px;right:-30px;top:5%;height:26px;background-repeat:repeat-x;animation:rwBunt 7s ease-in-out infinite;transform-origin:50% 0}.rw-mini .rw-bunt{top:4px;background-size:45px 13px;height:13px}.rw-snowL{position:absolute;left:0;right:0;top:-100%;height:200%;animation:rwSnowL linear infinite;will-change:transform}.rw-snowL i{position:absolute;border-radius:50%;background:#fff}.rw-snowD{position:absolute;inset:0;opacity:.8;background-image:radial-gradient(circle at 23px 41px,#fff 1.1px,transparent 1.6px),radial-gradient(circle at 71px 12px,#fff 1.3px,transparent 1.8px),radial-gradient(circle at 48px 77px,#fff 1px,transparent 1.5px),radial-gradient(circle at 109px 58px,#fff 1.6px,transparent 2.1px),radial-gradient(circle at 15px 140px,#fff 1.2px,transparent 1.7px),radial-gradient(circle at 132px 103px,#fff 1.4px,transparent 1.9px);background-size:97px 90px,131px 120px,97px 90px,173px 180px,173px 180px,131px 120px;animation:rwSnowD 14s linear infinite}.rw-wu{animation:rwFlapU .36s steps(1) infinite;animation-delay:var(--fd,0s)}.rw-wd{animation:rwFlapD .36s steps(1) infinite;animation-delay:var(--fd,0s)}.rw-low{position:absolute;left:0;right:0;bottom:var(--rw-low,0);height:45%}.rw-topw svg,.rw-loww svg,.rw-side svg{overflow:visible}.rw-side{position:absolute;right:0;bottom:var(--rw-low,0);height:78%;width:42%}@media (min-width:1100px){.rw-side{width:calc((100% - 700px)/2)}}.rw-mini .rw-side{bottom:0;height:100%;width:50%}.rw-topw,.rw-loww{position:absolute;top:0;bottom:0;left:0;right:0;margin:0 auto;max-width:640px}.rw-topw.rw-big{max-width:none}.rw-loww{max-width:960px}.rw-mini .rw-low{bottom:0}
@media (prefers-reduced-motion:reduce){.rw-art,.rw-art *{animation:none!important}}
.rw-g{margin:14px 0 6px;font-size:15px}.rw-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.rw-tabs::-webkit-scrollbar{display:none}.rw-tab{flex:none;border:2px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:6px 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;opacity:.7}.rw-tab small{font-weight:500;opacity:.8}.rw-tab.on{opacity:1;background:var(--rw-tab,#ffd23a);color:#1b1d33;border-color:#1b1d33}.rw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
.rw-card{display:flex;flex-direction:column;gap:3px;padding:8px;text-align:center;border-radius:12px;border:2px solid #d5deef;background:#fff}.rw-card.on{border-color:#2fbf4a;background:#effbf1}
.rw-card b{font-size:14px}.rw-card span{font-size:12px;color:#5a6787;line-height:1.25}.rw-card small{font-size:12px;color:#7a8099;margin-top:auto}
.rw-card .btn{margin-top:auto;padding:6px 10px;font-size:14px}.rw-thumb{position:relative;height:72px;border-radius:8px;overflow:hidden}
.rw-mini{position:absolute;inset:0;overflow:hidden}.rw-note{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(135deg,#2a3b8f,#7a3bd6)}.rw-note svg{width:34px;height:34px}
.rw-card.locked .rw-thumb>*:not(.rw-lock){filter:grayscale(.85) brightness(.75)}.rw-lock{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#fff;font-weight:800;font-size:15px;text-shadow:0 1px 3px #000c}.rw-lock svg{width:20px;height:20px}.rw-lock em{background:#0d1b3dcc;color:#fff;border-radius:999px;padding:2px 10px;font-size:14px;text-shadow:none}.rw-card.locked b,.rw-card.locked span{color:#8a90a6}
.rw-sec h3 small{font-size:13px;font-weight:600;color:#7a8099;margin-left:6px}
.rw-toast{position:fixed;left:50%;bottom:20px;transform:translate(-50%,30px);opacity:0;z-index:9997;display:flex;flex-direction:column;align-items:center;padding:10px 18px;border:0;border-radius:12px;cursor:pointer;font:inherit;transition:.35s}
.rw-toast.in{transform:translate(-50%,0);opacity:1}.rw-toast b{font-size:15px}.rw-toast span{font-size:14px}@keyframes rwBoat{from{transform:translateX(-20px)}to{transform:translateX(180px)}}@keyframes rwWave{to{transform:translateX(-20px)}}@keyframes rwSweep{0%,100%{transform:rotate(-24deg)}50%{transform:rotate(24deg)}}@keyframes rwHeli{from{transform:translateX(-40px)}to{transform:translateX(190px)}}@keyframes rwRotor{50%{transform:scaleX(.15)}}@keyframes rwRing{0%{transform:scale(.6);opacity:.9}100%{transform:scale(6);opacity:0}}@keyframes rwZip{0%,100%{transform:translate(0,0)}30%{transform:translate(30px,6px)}60%{transform:translate(-12px,10px)}}@keyframes rwEq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}@keyframes rwNote{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(6px,-60px);opacity:0}}@keyframes rwLeaf{0%{transform:translate(0,0) rotate(0);opacity:0}8%{opacity:1}100%{transform:translate(-18px,72px) rotate(320deg);opacity:0}}@keyframes rwRain{to{background-position:-30px 120px,-20px 90px}}.rw-rain{position:absolute;inset:0;background-image:repeating-linear-gradient(105deg,#cfe8ff55 0 1px,transparent 1px 22px),repeating-linear-gradient(105deg,#cfe8ff33 0 1px,transparent 1px 14px);background-size:30px 120px,20px 90px;animation:rwRain .7s linear infinite}@media (prefers-reduced-motion:reduce){.rw-rain{animation:none}}@keyframes rwBlimp{from{transform:translateX(-30px)}to{transform:translateX(190px)}}@keyframes rwSeed{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(4px,-66px);opacity:0}}@keyframes rwBlob{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(3px,-2px) scale(1.15)}}@keyframes rwAsh{0%{transform:translate(0,0);opacity:0}10%{opacity:.9}100%{transform:translate(-10px,44px);opacity:0}}@keyframes rwCable{from{transform:translate(62px,84px)}to{transform:translate(100px,60px)}}@keyframes rwPlume{0%{transform:translate(0,0) scale(.6);opacity:.9}100%{transform:translate(8px,-34px) scale(2.2);opacity:0}}.rw-sn0{position:absolute;left:0;top:0;width:1px;height:1px;border-radius:50%;box-shadow:32.4vw 15.1vh 0 1px #ffffffe6,32.4vw -84.9vh 0 1px #ffffffe6,65.1vw 7.2vh 0 1px #ffffffe6,65.1vw -92.8vh 0 1px #ffffffe6,53.6vw 36.6vh 0 1px #ffffffe6,53.6vw -63.4vh 0 1px #ffffffe6,5.8vw 50.7vh 0 1px #ffffffe6,5.8vw -49.3vh 0 1px #ffffffe6,3.7vw 43.4vh 0 1px #ffffffe6,3.7vw -56.6vh 0 1px #ffffffe6,7.0vw 9.1vh 0 1px #ffffffe6,7.0vw -90.9vh 0 1px #ffffffe6,42.5vw 82.7vh 0 1px #ffffffe6,42.5vw -17.3vh 0 1px #ffffffe6,12.4vw 22.3vh 0 1px #ffffffe6,12.4vw -77.7vh 0 1px #ffffffe6,62.7vw 94.8vh 0 1px #ffffffe6,62.7vw -5.2vh 0 1px #ffffffe6,57.7vw 39.7vh 0 1px #ffffffe6,57.7vw -60.3vh 0 1px #ffffffe6,97.6vw 4.7vh 0 1px #ffffffe6,97.6vw -95.3vh 0 1px #ffffffe6,85.8vw 29.0vh 0 1px #ffffffe6,85.8vw -71.0vh 0 1px #ffffffe6,14.4vw 11.8vh 0 1px #ffffffe6,14.4vw -88.2vh 0 1px #ffffffe6,30.8vw 81.6vh 0 1px #ffffffe6,30.8vw -18.4vh 0 1px #ffffffe6,18.1vw 58.2vh 0 1px #ffffffe6,18.1vw -41.8vh 0 1px #ffffffe6,63.9vw 37.2vh 0 1px #ffffffe6,63.9vw -62.8vh 0 1px #ffffffe6,54.8vw 6.3vh 0 1px #ffffffe6,54.8vw -93.7vh 0 1px #ffffffe6,6.0vw 20.6vh 0 1px #ffffffe6,6.0vw -79.4vh 0 1px #ffffffe6,68.0vw 42.8vh 0 1px #ffffffe6,68.0vw -57.2vh 0 1px #ffffffe6,31.4vw 58.6vh 0 1px #ffffffe6,31.4vw -41.4vh 0 1px #ffffffe6,45.3vw 30.0vh 0 1px #ffffffe6,45.3vw -70.0vh 0 1px #ffffffe6,79.4vw 69.9vh 0 1px #ffffffe6,79.4vw -30.1vh 0 1px #ffffffe6,24.4vw 57.4vh 0 1px #ffffffe6,24.4vw -42.6vh 0 1px #ffffffe6,52.5vw 87.5vh 0 1px #ffffffe6,52.5vw -12.5vh 0 1px #ffffffe6,72.9vw 28.8vh 0 1px #ffffffe6,72.9vw -71.2vh 0 1px #ffffffe6,98.0vw 11.8vh 0 1px #ffffffe6,98.0vw -88.2vh 0 1px #ffffffe6,41.8vw 75.7vh 0 1px #ffffffe6,41.8vw -24.3vh 0 1px #ffffffe6,15.2vw 48.9vh 0 1px #ffffffe6,15.2vw -51.1vh 0 1px #ffffffe6,3.9vw 66.8vh 0 1px #ffffffe6,3.9vw -33.2vh 0 1px #ffffffe6,76.5vw 57.3vh 0 1px #ffffffe6,76.5vw -42.7vh 0 1px #ffffffe6,87.5vw 31.4vh 0 1px #ffffffe6,87.5vw -68.6vh 0 1px #ffffffe6,69.5vw 59.4vh 0 1px #ffffffe6,69.5vw -40.6vh 0 1px #ffffffe6,58.0vw 45.6vh 0 1px #ffffffe6,58.0vw -54.4vh 0 1px #ffffffe6,84.0vw 94.5vh 0 1px #ffffffe6,84.0vw -5.5vh 0 1px #ffffffe6,47.4vw 66.4vh 0 1px #ffffffe6,47.4vw -33.6vh 0 1px #ffffffe6,6.1vw 70.1vh 0 1px #ffffffe6,6.1vw -29.9vh 0 1px #ffffffe6,64.7vw 99.3vh 0 1px #ffffffe6,64.7vw -0.7vh 0 1px #ffffffe6,82.2vw 28.5vh 0 1px #ffffffe6,82.2vw -71.5vh 0 1px #ffffffe6,38.6vw 66.9vh 0 1px #ffffffe6,38.6vw -33.1vh 0 1px #ffffffe6,2.3vw 46.2vh 0 1px #ffffffe6,2.3vw -53.8vh 0 1px #ffffffe6,16.8vw 11.7vh 0 1px #ffffffe6,16.8vw -88.3vh 0 1px #ffffffe6,5.9vw 76.8vh 0 1px #ffffffe6,5.9vw -23.2vh 0 1px #ffffffe6,12.9vw 24.8vh 0 1px #ffffffe6,12.9vw -75.2vh 0 1px #ffffffe6,39.1vw 87.1vh 0 1px #ffffffe6,39.1vw -12.9vh 0 1px #ffffffe6,8.1vw 44.9vh 0 1px #ffffffe6,8.1vw -55.1vh 0 1px #ffffffe6,54.9vw 88.3vh 0 1px #ffffffe6,54.9vw -11.7vh 0 1px #ffffffe6,81.9vw 86.4vh 0 1px #ffffffe6,81.9vw -13.6vh 0 1px #ffffffe6,27.8vw 41.5vh 0 1px #ffffffe6,27.8vw -58.5vh 0 1px #ffffffe6,35.9vw 88.4vh 0 1px #ffffffe6,35.9vw -11.6vh 0 1px #ffffffe6,95.8vw 15.1vh 0 1px #ffffffe6,95.8vw -84.9vh 0 1px #ffffffe6,17.6vw 23.2vh 0 1px #ffffffe6,17.6vw -76.8vh 0 1px #ffffffe6,23.3vw 48.5vh 0 1px #ffffffe6,23.3vw -51.5vh 0 1px #ffffffe6,58.9vw 26.3vh 0 1px #ffffffe6,58.9vw -73.7vh 0 1px #ffffffe6,0.4vw 41.9vh 0 1px #ffffffe6,0.4vw -58.1vh 0 1px #ffffffe6,36.9vw 56.6vh 0 1px #ffffffe6,36.9vw -43.4vh 0 1px #ffffffe6,95.3vw 69.0vh 0 1px #ffffffe6,95.3vw -31.0vh 0 1px #ffffffe6,51.5vw 61.8vh 0 1px #ffffffe6,51.5vw -38.2vh 0 1px #ffffffe6,67.6vw 5.4vh 0 1px #ffffffe6,67.6vw -94.6vh 0 1px #ffffffe6,90.0vw 78.0vh 0 1px #ffffffe6,90.0vw -22.0vh 0 1px #ffffffe6,87.5vw 79.8vh 0 1px #ffffffe6,87.5vw -20.2vh 0 1px #ffffffe6,39.2vw 39.9vh 0 1px #ffffffe6,39.2vw -60.1vh 0 1px #ffffffe6,10.4vw 63.4vh 0 1px #ffffffe6,10.4vw -36.6vh 0 1px #ffffffe6,6.2vw 6.7vh 0 1px #ffffffe6,6.2vw -93.3vh 0 1px #ffffffe6,20.9vw 16.2vh 0 1px #ffffffe6,20.9vw -83.8vh 0 1px #ffffffe6,34.0vw 5.3vh 0 1px #ffffffe6,34.0vw -94.7vh 0 1px #ffffffe6,0.0vw 15.1vh 0 1px #ffffffe6,0.0vw -84.9vh 0 1px #ffffffe6,10.1vw 36.4vh 0 1px #ffffffe6,10.1vw -63.6vh 0 1px #ffffffe6,2.6vw 87.4vh 0 1px #ffffffe6,2.6vw -12.6vh 0 1px #ffffffe6,61.4vw 14.9vh 0 1px #ffffffe6,61.4vw -85.1vh 0 1px #ffffffe6,25.2vw 34.7vh 0 1px #ffffffe6,25.2vw -65.3vh 0 1px #ffffffe6;animation:rwSn 9s linear infinite}.rw-sn1{position:absolute;left:0;top:0;width:1px;height:1px;border-radius:50%;box-shadow:36.4vw 12.3vh 0 0.6px #ffffffb3,36.4vw -87.7vh 0 0.6px #ffffffb3,84.9vw 99.3vh 0 0.6px #ffffffb3,84.9vw -0.7vh 0 0.6px #ffffffb3,46.6vw 48.4vh 0 0.6px #ffffffb3,46.6vw -51.6vh 0 0.6px #ffffffb3,8.6vw 10.2vh 0 0.6px #ffffffb3,8.6vw -89.8vh 0 0.6px #ffffffb3,34.3vw 26.5vh 0 0.6px #ffffffb3,34.3vw -73.5vh 0 0.6px #ffffffb3,82.9vw 16.1vh 0 0.6px #ffffffb3,82.9vw -83.9vh 0 0.6px #ffffffb3,2.3vw 95.1vh 0 0.6px #ffffffb3,2.3vw -4.9vh 0 0.6px #ffffffb3,52.8vw 14.7vh 0 0.6px #ffffffb3,52.8vw -85.3vh 0 0.6px #ffffffb3,54.3vw 2.7vh 0 0.6px #ffffffb3,54.3vw -97.3vh 0 0.6px #ffffffb3,52.8vw 97.9vh 0 0.6px #ffffffb3,52.8vw -2.1vh 0 0.6px #ffffffb3,86.3vw 69.6vh 0 0.6px #ffffffb3,86.3vw -30.4vh 0 0.6px #ffffffb3,26.1vw 36.7vh 0 0.6px #ffffffb3,26.1vw -63.3vh 0 0.6px #ffffffb3,16.7vw 77.2vh 0 0.6px #ffffffb3,16.7vw -22.8vh 0 0.6px #ffffffb3,53.3vw 77.9vh 0 0.6px #ffffffb3,53.3vw -22.1vh 0 0.6px #ffffffb3,33.0vw 22.3vh 0 0.6px #ffffffb3,33.0vw -77.7vh 0 0.6px #ffffffb3,81.2vw 98.5vh 0 0.6px #ffffffb3,81.2vw -1.5vh 0 0.6px #ffffffb3,85.3vw 80.6vh 0 0.6px #ffffffb3,85.3vw -19.4vh 0 0.6px #ffffffb3,81.8vw 74.0vh 0 0.6px #ffffffb3,81.8vw -26.0vh 0 0.6px #ffffffb3,22.7vw 51.8vh 0 0.6px #ffffffb3,22.7vw -48.2vh 0 0.6px #ffffffb3,35.6vw 2.9vh 0 0.6px #ffffffb3,35.6vw -97.1vh 0 0.6px #ffffffb3,2.8vw 27.9vh 0 0.6px #ffffffb3,2.8vw -72.1vh 0 0.6px #ffffffb3,25.9vw 69.3vh 0 0.6px #ffffffb3,25.9vw -30.7vh 0 0.6px #ffffffb3,95.7vw 44.7vh 0 0.6px #ffffffb3,95.7vw -55.3vh 0 0.6px #ffffffb3,93.7vw 98.8vh 0 0.6px #ffffffb3,93.7vw -1.2vh 0 0.6px #ffffffb3,95.5vw 36.5vh 0 0.6px #ffffffb3,95.5vw -63.5vh 0 0.6px #ffffffb3,22.0vw 22.7vh 0 0.6px #ffffffb3,22.0vw -77.3vh 0 0.6px #ffffffb3,19.7vw 20.4vh 0 0.6px #ffffffb3,19.7vw -79.6vh 0 0.6px #ffffffb3,62.4vw 90.0vh 0 0.6px #ffffffb3,62.4vw -10.0vh 0 0.6px #ffffffb3,84.0vw 47.9vh 0 0.6px #ffffffb3,84.0vw -52.1vh 0 0.6px #ffffffb3,65.3vw 80.0vh 0 0.6px #ffffffb3,65.3vw -20.0vh 0 0.6px #ffffffb3,8.5vw 66.1vh 0 0.6px #ffffffb3,8.5vw -33.9vh 0 0.6px #ffffffb3,91.0vw 78.2vh 0 0.6px #ffffffb3,91.0vw -21.8vh 0 0.6px #ffffffb3,75.0vw 47.8vh 0 0.6px #ffffffb3,75.0vw -52.2vh 0 0.6px #ffffffb3,17.9vw 78.9vh 0 0.6px #ffffffb3,17.9vw -21.1vh 0 0.6px #ffffffb3,33.3vw 80.1vh 0 0.6px #ffffffb3,33.3vw -19.9vh 0 0.6px #ffffffb3,97.2vw 39.6vh 0 0.6px #ffffffb3,97.2vw -60.4vh 0 0.6px #ffffffb3,40.1vw 94.7vh 0 0.6px #ffffffb3,40.1vw -5.3vh 0 0.6px #ffffffb3,72.5vw 17.0vh 0 0.6px #ffffffb3,72.5vw -83.0vh 0 0.6px #ffffffb3,12.7vw 15.1vh 0 0.6px #ffffffb3,12.7vw -84.9vh 0 0.6px #ffffffb3,90.5vw 80.7vh 0 0.6px #ffffffb3,90.5vw -19.3vh 0 0.6px #ffffffb3,14.6vw 82.7vh 0 0.6px #ffffffb3,14.6vw -17.3vh 0 0.6px #ffffffb3,98.0vw 65.7vh 0 0.6px #ffffffb3,98.0vw -34.3vh 0 0.6px #ffffffb3,35.0vw 54.9vh 0 0.6px #ffffffb3,35.0vw -45.1vh 0 0.6px #ffffffb3,13.1vw 1.4vh 0 0.6px #ffffffb3,13.1vw -98.6vh 0 0.6px #ffffffb3,97.1vw 65.0vh 0 0.6px #ffffffb3,97.1vw -35.0vh 0 0.6px #ffffffb3,52.7vw 93.4vh 0 0.6px #ffffffb3,52.7vw -6.6vh 0 0.6px #ffffffb3,43.4vw 87.2vh 0 0.6px #ffffffb3,43.4vw -12.8vh 0 0.6px #ffffffb3,82.6vw 21.1vh 0 0.6px #ffffffb3,82.6vw -78.9vh 0 0.6px #ffffffb3,25.2vw 29.3vh 0 0.6px #ffffffb3,25.2vw -70.7vh 0 0.6px #ffffffb3,24.1vw 58.6vh 0 0.6px #ffffffb3,24.1vw -41.4vh 0 0.6px #ffffffb3,25.9vw 41.9vh 0 0.6px #ffffffb3,25.9vw -58.1vh 0 0.6px #ffffffb3,13.1vw 91.0vh 0 0.6px #ffffffb3,13.1vw -9.0vh 0 0.6px #ffffffb3,35.4vw 45.8vh 0 0.6px #ffffffb3,35.4vw -54.2vh 0 0.6px #ffffffb3,58.3vw 90.4vh 0 0.6px #ffffffb3,58.3vw -9.6vh 0 0.6px #ffffffb3,42.1vw 91.8vh 0 0.6px #ffffffb3,42.1vw -8.2vh 0 0.6px #ffffffb3;animation:rwSn 13s linear infinite}.rw-sn2{position:absolute;left:0;top:0;width:1px;height:1px;border-radius:50%;box-shadow:50.2vw 53.2vh 0 1.6px #ffffff,50.2vw -46.8vh 0 1.6px #ffffff,52.4vw 1.9vh 0 1.6px #ffffff,52.4vw -98.1vh 0 1.6px #ffffff,44.0vw 18.3vh 0 1.6px #ffffff,44.0vw -81.7vh 0 1.6px #ffffff,0.4vw 79.9vh 0 1.6px #ffffff,0.4vw -20.1vh 0 1.6px #ffffff,17.2vw 47.3vh 0 1.6px #ffffff,17.2vw -52.7vh 0 1.6px #ffffff,72.5vw 55.6vh 0 1.6px #ffffff,72.5vw -44.4vh 0 1.6px #ffffff,32.6vw 51.8vh 0 1.6px #ffffff,32.6vw -48.2vh 0 1.6px #ffffff,55.5vw 78.4vh 0 1.6px #ffffff,55.5vw -21.6vh 0 1.6px #ffffff,10.6vw 56.0vh 0 1.6px #ffffff,10.6vw -44.0vh 0 1.6px #ffffff,24.8vw 27.7vh 0 1.6px #ffffff,24.8vw -72.3vh 0 1.6px #ffffff,77.2vw 50.8vh 0 1.6px #ffffff,77.2vw -49.2vh 0 1.6px #ffffff,56.2vw 76.0vh 0 1.6px #ffffff,56.2vw -24.0vh 0 1.6px #ffffff,91.2vw 44.3vh 0 1.6px #ffffff,91.2vw -55.7vh 0 1.6px #ffffff,61.3vw 50.6vh 0 1.6px #ffffff,61.3vw -49.4vh 0 1.6px #ffffff,51.2vw 69.3vh 0 1.6px #ffffff,51.2vw -30.7vh 0 1.6px #ffffff,45.2vw 53.3vh 0 1.6px #ffffff,45.2vw -46.7vh 0 1.6px #ffffff,47.8vw 94.2vh 0 1.6px #ffffff,47.8vw -5.8vh 0 1.6px #ffffff,69.9vw 87.7vh 0 1.6px #ffffff,69.9vw -12.3vh 0 1.6px #ffffff,94.2vw 26.0vh 0 1.6px #ffffff,94.2vw -74.0vh 0 1.6px #ffffff,56.0vw 94.3vh 0 1.6px #ffffff,56.0vw -5.7vh 0 1.6px #ffffff,84.0vw 13.7vh 0 1.6px #ffffff,84.0vw -86.3vh 0 1.6px #ffffff,12.2vw 44.2vh 0 1.6px #ffffff,12.2vw -55.8vh 0 1.6px #ffffff,7.3vw 24.1vh 0 1.6px #ffffff,7.3vw -75.9vh 0 1.6px #ffffff,7.3vw 66.9vh 0 1.6px #ffffff,7.3vw -33.1vh 0 1.6px #ffffff,78.4vw 89.7vh 0 1.6px #ffffff,78.4vw -10.3vh 0 1.6px #ffffff,15.4vw 71.6vh 0 1.6px #ffffff,15.4vw -28.4vh 0 1.6px #ffffff,66.0vw 14.3vh 0 1.6px #ffffff,66.0vw -85.7vh 0 1.6px #ffffff,88.3vw 96.8vh 0 1.6px #ffffff,88.3vw -3.2vh 0 1.6px #ffffff,22.0vw 95.3vh 0 1.6px #ffffff,22.0vw -4.7vh 0 1.6px #ffffff,39.8vw 48.7vh 0 1.6px #ffffff,39.8vw -51.3vh 0 1.6px #ffffff;animation:rwSn 7s linear infinite}@keyframes rwSn{from{transform:translate(0,0)}to{transform:translate(4vw,100vh)}}@media (prefers-reduced-motion:reduce){.rw-sn0,.rw-sn1,.rw-sn2{animation:none}}@keyframes rwGhost{0%,100%{transform:translate(0,0);opacity:.2}50%{transform:translate(4px,-5px);opacity:1}}@keyframes rwBolt{0%,91%,95%,100%{opacity:0}92%,94%{opacity:1}}@keyframes rwHover{from{transform:translateX(-20px)}to{transform:translateX(190px)}}@keyframes rwCubeX{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}@keyframes rwWind{to{stroke-dashoffset:-24}}@keyframes rwCam{from{transform:rotate(-10deg)}to{transform:rotate(14deg)}}@keyframes rwSmokeUp{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:.6}100%{transform:translate(6px,-34px) scale(2);opacity:0}}@keyframes rwSteam{0%{transform:translate(0,0) scale(.5);opacity:0}20%{opacity:.5}100%{transform:translate(0,-8px) scale(1.6);opacity:0}}@keyframes rwSnowP{0%{transform:translate(0,0);opacity:0}8%{opacity:1}100%{transform:translate(-8px,80px);opacity:.2}}
.rw-sky{--rw-low:9vh}.rw-card{border:3px solid #2b2f4a;border-radius:10px;background:#fffdf3}.rw-card.on{border-color:#2c8a43;background:#e7f8ea}.rw-card b{font-family:var(--px,monospace)}.rw-toast{background:#fffdf3;color:#1d2a4d;border:3px solid #2b2f4a;box-shadow:0 4px 0 rgba(0,0,0,.25)}.rw-toast b{font-family:var(--px,monospace)}`},P=C.pfx,K=P+":reward",SEENK=P+":rwseen";
 const J=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
 const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const st=document.createElement("style");st.textContent=C.css+`body.rw-looking .wrap,body.rw-looking .snd,body.rw-looking .fn-feed,body.rw-looking #xpp,body.rw-looking #tod,body.rw-looking .xp-pill,body.rw-looking .rw-toast{opacity:0!important;pointer-events:none!important;transition:opacity .4s}.rw-back{position:fixed;inset:0;z-index:9999;border:0;background:transparent;cursor:pointer;color:#fff;font:600 14px system-ui,sans-serif;display:flex;align-items:flex-end;justify-content:center;padding-bottom:28px;text-shadow:0 1px 4px #000}`;document.head.appendChild(st);
 const level=()=>{const t=__xp.tally().total;return __xp.info(t).l};
 const cs=()=>J(P+":collsum")||{};
 const open=it=>window.__rwAll||level()>=it.level||(it.coll&&it.coll(cs()));
 const why=it=>it.level?`Level ${it.level}${it.collText?` or ${it.collText}`:""}`:it.collText;
 const sel=()=>Object.assign({sky:null,song:null},J(K)||{});
 /* the background layer */
 const layer=document.createElement("div");layer.className="rw-sky";layer.setAttribute("aria-hidden","true");
 function mount(){const host=document.querySelector(C.skyHost);if(!host)return false;if(layer.parentNode!==host)C.skyBefore&&host.querySelector(C.skyBefore)?host.insertBefore(layer,host.querySelector(C.skyBefore)):host.prepend(layer);return true}
 function applySky(){const s=sel(),it=C.items.find(x=>x.id===s.sky&&x.kind==="sky");if(it&&!open(it)){paintSky(null);return}paintSky(it)}
 /* features that stand on the island are drawn inside the island itself, on its real ground line */
 let groundY=null;
 function ground(){if(groundY)return groundY;const far=C.isleSel&&document.querySelector(C.isleSel);if(!far||!far.getTotalLength)return null;
  const L=far.getTotalLength(),m={};for(let d=0;d<=L;d+=2){const pt=far.getPointAtLength(d),x=Math.round(pt.x/10);if(m[x]==null||pt.y<m[x])m[x]=pt.y}
  groundY=x=>{const k=x/10,a=Math.floor(k),b=a+1,ya=m[a]??122,yb=m[b]??ya;return ya+(yb-ya)*(k-a)};
  /* the lowest ground under a footprint, so a building stands on its whole base instead of its middle */
  groundY.lo=(a,b)=>{let y=-1e9;for(let i=0;i<=10;i++)y=Math.max(y,groundY(a+(b-a)*i/10));return y};return groundY}
 function paintIsle(it){document.querySelectorAll(".rw-islefx").forEach(e=>e.remove());if(!it||!(it.isle||it.isleB))return;const far=document.querySelector(C.isleSel),top=ground();if(!far||!top)return;
  const mk=(fn,k)=>{const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.setAttribute("class","rw-islefx");g.innerHTML=`<clipPath id="rwIsleClip${k}"><rect x="-500" y="-800" width="3000" height="918"/></clipPath><g clip-path="url(#rwIsleClip${k})">${fn(top)}</g>`;return g};
  if(it.isle){const g=mk(it.isle,"f");it.isleBack?far.before(g):far.after(g)}
  if(it.isleB)far.before(mk(it.isleB,"b"))}
 function paintSky(it){mount();paintIsle(it);layer.innerHTML=it?`<div class="rw-tint" style="background:${it.tint||"none"}"></div>${it.art}`:"";document.body.dataset.rwsky=it?it.id:""}
 function applySong(){const s=sel(),it=C.items.find(x=>x.id===s.song&&x.kind==="song");window.__lobbySong=it&&open(it)?it.song:null;
  try{if(window.SND&&SND.state){const w=SND.state().want;if(w)SND.music(w)}}catch(e){}}
 /* rewards section on the Levels page */
 function cardHTML(it,s){const o=open(it),on=s[it.kind]===it.id;
  return `<div class="rw-card${o?"":" locked"}${on?" on":""}"><div class="rw-thumb">${it.kind==="sky"?`<div class="rw-mini" style="background:${C.thumbBg}"><div class="rw-tint" style="background:${it.tint||"none"}"></div>${it.art}</div>`:`<div class="rw-note">${C.noteIcon}</div>`}${o?"":`<span class="rw-lock">${C.lockIcon}${it.level?`<em style="font-style:normal">Level ${it.level}</em>`:""}</span>`}</div>
   <b>${esc(it.name)}</b><span>${esc(it.sub)}</span>
   ${o?`<button class="btn${on?"":" ghost"} rw-use" type="button" data-id="${it.id}" data-k="${it.kind}"${on?' aria-pressed="true"':""}>${on?"Using":it.kind==="song"?"Use song":"Use sky"}</button>`:(it.level&&it.collText?`<small>or ${esc(it.collText)}</small>`:`<small>${esc(why(it))}</small>`)}</div>`}
 function curGroup(s){const ids=C.groups.map(g=>g.id);let g=J(P+":rwgrp");if(ids.includes(g))return g;
  const on=C.items.find(it=>it.id===s.sky)||C.items.find(it=>it.id===s.song);if(on)return on.group;
  const opened=C.items.filter(open);return opened.length?opened[opened.length-1].group:ids[0]}
 function section(){const s=sel(),n=C.items.filter(open).length,g=curGroup(s);
  return `<section class="rw-sec"><h3 class="ach-h">Rewards <small>${n}/${C.items.length} unlocked</small></h3><p class="muted" style="font-size:14px">${C.blurb}</p>
   <div class="row" style="margin:8px 0 10px"><button class="btn rw-look" type="button">Look at the sky</button><button class="btn ghost rw-def" type="button" data-k="sky"${s.sky?"":" disabled"}>Default sky</button><button class="btn ghost rw-def" type="button" data-k="song"${s.song?"":" disabled"}>Default song</button></div>
   <div class="rw-tabs" role="tablist">${C.groups.map(x=>{const its=C.items.filter(it=>it.group===x.id),o=its.filter(open).length;return `<button type="button" class="rw-tab${x.id===g?" on":""}" role="tab" aria-selected="${x.id===g}" data-g="${x.id}">${esc(x.name)} <small>${o}/${its.length}</small></button>`}).join("")}</div>
   <div class="rw-grid">${C.items.filter(it=>it.group===g).map(it=>cardHTML(it,s)).join("")}</div></section>`}
 function addSection(){const r=document.getElementById("xp-root");if(!r||r.querySelector(".rw-sec"))return;
  const note=[...r.querySelectorAll("p.muted")].pop();const wrap=document.createElement("div");wrap.innerHTML=section();
  (note&&note.parentNode===r?note:r.lastChild).before(wrap.firstChild);
  r.querySelectorAll(".rw-use").forEach(b=>b.onclick=()=>{const s=sel();s[b.dataset.k]=b.dataset.id;put(K,s);b.dataset.k==="sky"?applySky():applySong();try{window.SND&&SND.play("tab")}catch(e){}refresh()});
  r.querySelectorAll(".rw-look").forEach(b=>b.onclick=look);
  {const on=r.querySelector(".rw-tab.on");if(on&&on.parentNode)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-12}
  r.querySelectorAll(".rw-tab").forEach(b=>b.onclick=()=>{put(P+":rwgrp",b.dataset.g);try{window.SND&&SND.play("tab")}catch(e){}refresh()});
  r.querySelectorAll(".rw-def").forEach(b=>b.onclick=()=>{const s=sel();s[b.dataset.k]=null;put(K,s);b.dataset.k==="sky"?applySky():applySong();refresh()})}
 function look(){document.body.classList.add("rw-looking");const t=document.createElement("button");t.type="button";t.className="rw-back";t.textContent="Tap anywhere to go back";
  const done=()=>{document.body.classList.remove("rw-looking");t.remove();removeEventListener("keydown",k)},k=e=>{if(e.key==="Escape")done()};
  setTimeout(()=>{t.onclick=done;document.body.appendChild(t);addEventListener("keydown",k)},50)}
 function refresh(){const r=document.getElementById("xp-root");if(!r)return;const old=r.querySelector(".rw-sec");if(old)old.remove();addSection()}
 new MutationObserver(()=>addSection()).observe(document.getElementById("app")||document.body,{childList:true,subtree:false});
 /* tell the player when something new unlocks */
 function checkNew(quiet){const seen=new Set(J(SEENK)||[]),now=C.items.filter(open).map(x=>x.id),fresh=now.filter(id=>!seen.has(id));
  if(fresh.length){put(SEENK,now);if(!quiet){const it=C.items.find(x=>x.id===fresh[0]);
   const t=document.createElement("button");t.type="button";t.className="rw-toast";t.innerHTML=`<b>${C.newTitle}</b><span>${esc(it.name)}${fresh.length>1?` and ${fresh.length-1} more`:""}</span>`;
   t.onclick=()=>{t.remove();document.querySelector(".xp-strip")?.click()};document.body.appendChild(t);setTimeout(()=>t.classList.add("in"),30);setTimeout(()=>{t.classList.remove("in");setTimeout(()=>t.remove(),400)},6000)}}}
 const si=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){si.call(this,k,v);if(this===localStorage&&(k===P+":xpseen"||k===P+":collsum"))setTimeout(()=>{checkNew(false);applySky();if(document.getElementById("xp-root"))refresh()},50)};
 window.__rewards={applySky,applySong,refresh,items:C.items};
 checkNew(J(SEENK)==null);
 if(!mount())setTimeout(()=>{applySky()},500);applySky();applySong();
})();

/* report a problem: flag a question from its answer, or report a bug from the footer */
(()=>{if(typeof QBYID==="undefined"||!document.getElementById("syncBtn"))return;
 const API=location.hostname.endsWith("discordsays.com")?"":"https://daily-poke-catch-bot.towfiq-aziz11.workers.dev",P="pokecatch";
 const REASONS={question:[["wrong","The answer is wrong"],["two","More than one answer is right"],["outdated","It's out of date"],["typo","Typo or unclear wording"],["link","The source link is broken"],["other","Something else"]],bug:[["bug","Something's broken"],["other","Something else"]]};
 const dev=()=>{let d=localStorage.getItem(P+":dev");if(!d){d=Math.random().toString(36).slice(2,12)+Date.now().toString(36);try{localStorage.setItem(P+":dev",d)}catch(e){}}return d};
 const esc2=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 function open(kind,q){
  const o=document.createElement("div");o.className="rep-pop";
  o.innerHTML=`<form class="rep-card" role="dialog" aria-label="Report a problem"><h3>${kind==="bug"?"Report a problem":"Report this question"}</h3>
   ${q?`<p class="rep-q">${esc2(q.q)}</p>`:`<p class="rep-q">Spotted a bug or something that looks off? Tell us what happened.</p>`}
   <div class="rep-rs">${REASONS[kind].map(([k,t],i)=>`<label><input type="radio" name="r" value="${k}"${i?"":" checked"}> ${t}</label>`).join("")}</div>
   <textarea maxlength="500" placeholder="${kind==="bug"?"What happened? What were you doing?":"Optional: what should it say instead? A link helps."}"></textarea>
   <p class="rep-fine">Sends the question, your note and basic device info (no name). See the privacy page.</p>
   <div class="rep-row"><button class="btn" type="submit">Send</button><button class="btn ghost" type="button" data-x>Cancel</button></div><p class="rep-msg" role="status"></p></form>`;
  document.body.appendChild(o);const close=()=>o.remove();o.onclick=e=>{if(e.target===o)close()};o.querySelector("[data-x]").onclick=close;
  o.querySelector("form").onsubmit=async e=>{e.preventDefault();const b=o.querySelector("[type=submit]"),msg=o.querySelector(".rep-msg");b.disabled=true;msg.textContent="Sending…";
   const ver=(document.querySelector(".ver summary span")||{}).textContent||"",tab=document.querySelector('.tab[aria-selected="true"]');
   const body={kind,dev:dev(),reason:o.querySelector("input[name=r]:checked").value,note:o.querySelector("textarea").value,version:ver.split(" ")[0],
    mode:typeof S!=="undefined"&&S?S.mode+(S.t?"-"+S.t:""):"",page:tab?tab.textContent:"",device:navigator.userAgent.slice(0,120),screen:innerWidth+"×"+innerHeight};
   if(q)Object.assign(body,{qid:q.id,q:q.q,a:q.a,src:typeof q.s==="string"?q.s:""});
   try{const r=await fetch(API+"/report/send",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));
    if(r.ok){msg.textContent="Thanks! We'll double-check it.";setTimeout(close,1400)}else{msg.textContent=j.error||"Couldn't send that. Try again in a bit.";b.disabled=false}}
   catch(err){msg.textContent="Couldn't send that. Check your connection and try again.";b.disabled=false}};
 }
 document.addEventListener("click",e=>{const t=e.target.closest(".rep-btn");if(t){const q=QBYID[t.dataset.q];if(q)open("question",q)}});
 const sb=document.getElementById("syncBtn"),rb=document.createElement("button");rb.className="syncbtn";rb.type="button";rb.id="repBtn";rb.textContent="Report a problem";rb.style.marginLeft="8px";rb.onclick=()=>open("bug",null);sb.after(rb);
})();
