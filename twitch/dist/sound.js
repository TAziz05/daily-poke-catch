/* ===== Sound effects and music (added v2.10). Every sound is made live by code with the Web Audio API: no audio files.
   Off by default; the speaker button in the corner turns effects and music on, and the choice is saved on this device. ===== */
(function(){
"use strict";
const G={"pfx": "pokecatch", "font": "\"Nunito\",system-ui,sans-serif", "bg": "#1b2a6b", "fg": "#fff", "edge": "#0c1640", "accent": "#ffcb05", "skipTap": ".egg-mon,.egg-dlg", "songs": {"lobby": "pkMenu", "match": "pkB", "og": "pk", "endless": "pkTown"}, "musicBase": "music/", "music": {}};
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
const SONGS={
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
function applyMusic(){const k=st.mu&&A&&A.state==="running"&&!document.hidden&&Date.now()>=holdUntil?(moodSong(want)||G.songs[want]||null):null;if(k!==cur)startSong(k)}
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
 const wrap=(o,mode)=>{const w=window[o];if(w&&w.collect&&!w.collect.__l){const f=w.collect;w.collect=function(q){log(mode,q,true);return f.apply(this,arguments)};w.collect.__l=1}};
 wrap("__locker","crate");wrap("__dex","grass");
})();
/* XP and levels: worked out from everything saved on this device (dailies, the answer log, Endless,
   achievements, secrets, collections), so play from before levels existed counts and synced saves add up. */
(()=>{if(typeof QBYID==="undefined"||typeof dayKey==="undefined"||!document.querySelector("header"))return;
 const C={pfx:"pokecatch",dayPfx:"pokecatch1",ekey:"pokecatch:endless",delay:250,cap:100,
 reach:l=>{const n=l-1;return Math.round(250*n+80*n*n+.7*n*n*n)},
 right:{e:60,m:90,h:120,x:150},wrong:0,mainDone:300,setDone:120,mainPerfect:180,setPerfect:60,oldRight:45,oldWrong:0,
 mile:450,secret:750,coll:{caught:10,mastered:50,regionDone:2500,regionMaster:5000,badges:1000},
 extra:()=>{let d={};try{d=JSON.parse(localStorage.getItem("pokecatch:dex")||"{}")||{}}catch(e){}return {mastered:Object.values(d).filter(e=>e&&e[0]>=5).length}},
 title:"Trainer level",unit:"EXP",otherLabel:"Topics, Seasons and Who's That",findLabel:"Wild questions",upSound:"dexMaster",
 stripHTML:(I,f)=>`<span class="xp-lv">Lv.${I.l}</span><span class="xp-mid"><span class="xp-row"><span class="xp-lbl">EXP</span><span class="xp-track"><span class="xp-fill" style="width:${I.pct}%"></span></span></span><span class="xp-n">${I.max?"MAX LEVEL":`${f(I.into)} / ${f(I.need)}`}</span></span>`,
 bigHTML:(I,f)=>`<span class="xp-lv xp-lv-lg">Lv.${I.l}</span><span class="xp-big-n">${I.max?"Max level":`${f(I.into)} / ${f(I.need)} EXP`}</span>`,
 upHTML:(a,b)=>`<div class="xp-up-in"><p>Your trainer level grew to <b>Lv.${b}</b>!</p><span class="arrow"></span></div>`,
 welcomeTop:I=>`<span class="xp-lv xp-lv-lg" style="margin:0 auto 6px">Lv.${I.l}</span>`,
 candy:{earned:()=>{let d={};try{d=JSON.parse(localStorage.getItem("pokecatch:dex")||"{}")||{}}catch(e){}return Object.values(d).filter(e=>e&&e[0]>=5).length},
  icon:`<svg class="xp-candy-i" viewBox="0 0 30 16" aria-hidden="true"><path d="M2 3l7 5-7 5z" fill="#8fd0ff" stroke="#1d2a4d" stroke-width="1.4" stroke-linejoin="round"/><path d="M28 3l-7 5 7 5z" fill="#8fd0ff" stroke="#1d2a4d" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="15" cy="8" rx="7" ry="6" fill="#4a7fe0" stroke="#1d2a4d" stroke-width="1.4"/><path d="M11 5.5q4-2 8 0" fill="none" stroke="#bfe2ff" stroke-width="1.6" stroke-linecap="round"/></svg>`},
 how:[`Every right answer: 60 EXP for a ${TIERS.e.tier} question, up to 150 for a ${TIERS.x.tier}.`,
  `Finish the Daily Catch: +300 (and +180 more if it's perfect). Other daily sets: +120, perfect +60.`,
  `Endless, Topics, Seasons, Who's That and wild questions in the tall grass all count, one answer at a time.`,
  `Achievements +450, secrets +750, every Pokémon caught +10, mastered +50, a full region +2,500 (mastered +5,000), badges +1,000.`,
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
  const T={daily:0,bonus:0,endless:0,finds:0,other:0,old:0,ach:0,sec:0,coll:0,candy:0,answers:0},got=new Set();
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),m=k&&k.match(dayRe);if(!m)continue;const v=J(k);
   if(!v||!Array.isArray(v.ids)||!Array.isArray(v.marks))continue;const set=m[2];
   v.ids.forEach(id=>got.add(m[1]+"|"+set+"|"+id));v.marks.forEach((ok,j)=>{T.daily+=ok?C.right[tierOf(v.ids[j],set)]:C.wrong;T.answers++});
   if(v.marks.length&&v.marks.length>=v.ids.length){T.bonus+=set==="main"?C.mainDone:C.setDone;if(v.marks.every(Boolean))T.bonus+=set==="main"?C.mainPerfect:C.setPerfect}}
  const L=J(P+":alog")||{};let eR=0,eW=0;
  for(const d in L)for(const s of (L[d]||[])){const p=String(s).split("|");if(p.length<3)continue;const ok=p.pop()==="1",id=p.pop(),mode=p.join("|");
   const ds=mode==="main"?"main":mode.startsWith("daily-")?mode.slice(6):null;
   if(ds){if(!got.has(d+"|"+ds+"|"+id)){T.daily+=ok?C.right[tierOf(id,ds)]:C.wrong;T.answers++}continue}  // a set still being played counts right away
   if(mode.startsWith("daily"))continue;const xp=ok?C.right[tierOf(id)]:C.wrong;T.answers++;
   if(mode==="endless"){T.endless+=xp;ok?eR++:eW++}else if(mode==="crate"||mode==="grass")T.finds+=xp;else T.other+=xp}
  const E=J(C.ekey)||{};const preR=Math.max(0,(E.right||0)-eR),preW=Math.max(0,((E.total||0)-(E.right||0))-eW);
  T.old=preR*C.oldRight+preW*C.oldWrong;T.answers+=preR+preW;
  T.ach=((J(P+":ach")||[]).length)*C.mile;T.sec=((J(P+":secrets")||[]).length)*C.secret;
  const cs=Object.assign({},J(P+":collsum")||{},C.extra?C.extra():{});for(const k in C.coll)T.coll+=(+cs[k]||0)*C.coll[k];
  if(C.candy){const c=J(CANDY)||{};T.candy=+c.xp||0}
  T.base=T.daily+T.bonus+T.endless+T.finds+T.other+T.old+T.ach+T.sec+T.coll;T.total=T.base+T.candy;return T}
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
 let last=null,timer=null;
 const si=Storage.prototype.setItem;
 function check(quiet,live){const T=tally();let t=T.total,dbl=false;const seen=J(SEEN);
  if(C.candy){const bs=J(BASE),c=J(CANDY)||{};   // while a Rare Candy is active, new EXP counts twice
   if(live&&bs!=null&&T.base>bs&&Date.now()<(c.until||0)&&!info(t).max){c.xp=(+c.xp||0)+(T.base-bs);try{si.call(localStorage,CANDY,JSON.stringify(c))}catch(e){}t+=T.base-bs;dbl=true}
   try{si.call(localStorage,BASE,JSON.stringify(T.base))}catch(e){}}
  paint(t);if(document.getElementById("xp-root"))view();
  if(seen==null){try{localStorage.setItem(SEEN,JSON.stringify(t))}catch(e){}if(t>0&&!quiet)setTimeout(()=>welcome(t),600);last=t;return}
  if(t>seen){if(!quiet){plus(t-seen,dbl);const a=levelOf(seen),b=levelOf(t);if(b>a)setTimeout(()=>levelUp(a,b),450)}try{localStorage.setItem(SEEN,JSON.stringify(t))}catch(e){}}
  else if(t<seen){try{localStorage.setItem(SEEN,JSON.stringify(t))}catch(e){}}last=t}
 Storage.prototype.setItem=function(k,v){si.call(this,k,v);if(this===localStorage&&typeof k==="string"&&k!==SEEN&&(k.startsWith(P+":")||k.startsWith(C.dayPfx+":"))){clearTimeout(timer);timer=setTimeout(()=>check(false,true),C.delay)}};
 /* the Levels page */
 const ROWS=[["daily","Daily sets"],["bonus","Finishing and perfect sets"],["endless","Endless"],["other",C.otherLabel],["finds",C.findLabel],["old","Endless from before levels"],["ach","Achievements"],["sec","Secrets"],["coll","Collections"],["candy","Rare Candy (double EXP)"]];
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
 window.__xp={tally,info,check,view};
 check(false);ticker();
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
