'use strict';
/* ===== 25-chapter story, logo, sound mixer, CrazyGames fit ===== */

/* ---------- logo (original artwork) ---------- */
const LOGO=`<svg viewBox="0 0 400 300" style="width:min(420px,76vw,62vh);height:auto" role="img" aria-label="Echoes of the Ash">
<defs><radialGradient id="cor"><stop offset=".52" stop-color="#000"/><stop offset=".6" stop-color="#ff5a30"/><stop offset=".72" stop-color="#a8140c" stop-opacity=".65"/><stop offset="1" stop-color="#400" stop-opacity="0"/></radialGradient></defs>
<circle cx="200" cy="112" r="112" fill="url(#cor)"/><circle cx="200" cy="112" r="60" fill="#030101"/>
<path d="M200 76c-9 14-9 50 0 74 9-24 9-60 0-74z" fill="#c2221a"/><circle cx="200" cy="106" r="5" fill="#ffd8c0"/>
<path d="M150 150q4 30 0 52m26-36q3 18 0 34m68-38q4 26 0 44" stroke="#8a140e" stroke-width="3" fill="none" stroke-linecap="round"/>
<g font-family="Georgia,serif" font-weight="bold" text-anchor="middle" fill="#f2e3d0" stroke="#3a0505" stroke-width="5" paint-order="stroke">
<text x="200" y="244" font-size="58" letter-spacing="9">ECHOES</text><text x="200" y="284" font-size="27" letter-spacing="7">OF THE ASH</text></g></svg>`;
loadEl.querySelector('h1').remove();$('ring').outerHTML=LOGO;
document.querySelector('#menu h1').outerHTML=LOGO.replace('id="cor"','id="cor2"').replace('url(#cor)','url(#cor2)').replace('76vw,62vh','70vw,42vh');

/* ---------- CrazyGames SDK (only present in the CrazyGames build) ---------- */
let cgReady=false,cgMute=false,playing=false;
const cg=fn=>{try{cgReady&&fn(window.CrazyGames.SDK);}catch(e){}};
function gameplay(on){if(on===playing)return;playing=on;cg(s=>on?s.game.gameplayStart():s.game.gameplayStop());}
async function cgInit(){
  if(!(window.CrazyGames&&window.CrazyGames.SDK))return;
  try{await Promise.race([window.CrazyGames.SDK.init(),new Promise((_,no)=>setTimeout(no,5000))]);cgReady=true;
    cg(s=>{s.game.loadingStart();cgMute=!!s.game.settings.muteAudio;s.game.addSettingsChangeListener(v=>{cgMute=!!v.muteAudio;mix();});});}catch(e){}
}
const cgBoot=cgInit();
const loadBefore=loadAssets;loadAssets=()=>cgBoot.then(loadBefore).then(()=>cg(s=>s.game.loadingStop()));

/* ---------- sound mixer ---------- */
Object.assign(OPT,Object.assign({music:.7,sfx:.9,voiceVol:.8,muted:false},OPT));
let bus=null;
const silent=()=>OPT.muted||cgMute||document.hidden;
const initBefore=audioInit;
audioInit=function(){
  initBefore();if(!AC||bus)return;
  const out=AC.createGain(),comp=AC.createDynamicsCompressor(),sfx=AC.createGain(),mus=AC.createGain(),rev=AC.createConvolver(),wet=AC.createGain();
  comp.threshold.value=-16;comp.ratio.value=5;master.disconnect();
  const ir=AC.createBuffer(2,AC.sampleRate*2,AC.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);}
  rev.buffer=ir;wet.gain.value=.16;
  sfx.connect(comp);sfx.connect(rev);rev.connect(wet).connect(comp);mus.connect(comp);comp.connect(out).connect(AC.destination);
  master.connect(sfx);bus={out,sfx,mus,master};mix();
};
function mix(){
  const b=$('mute');if(b)b.textContent=OPT.muted||cgMute?'🔇':'🔊';
  if(silent()&&window.speechSynthesis)speechSynthesis.cancel();
  if(!bus)return;const t=AC.currentTime,set=(g,v)=>g.gain.setTargetAtTime(v,t,.05);
  set(bus.out,silent()?0:+OPT.vol);set(bus.sfx,+OPT.sfx);set(bus.mus,+OPT.music);
}
const musicBefore=music;
music=function(n){const old=track;musicBefore(n);if(bus&&track&&track!==old){track.g.disconnect();track.g.connect(bus.mus);}};
applyOpt=function(){renderer.toneMappingExposure=+OPT.bright;mix();store.set('opt',OPT);};
speak=function(text,who){if(!OPT.voice||silent()||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(text.replace(/\*/g,''));u.lang='en-US';u.volume=OPT.voiceVol*OPT.vol;
  u.rate=who&&/ENTITY/.test(who)?.7:.95;u.pitch=who&&/ENTITY|FOG/.test(who)?.3:.9;try{speechSynthesis.cancel();speechSynthesis.speak(u);}catch(e){}};
const toggleMute=()=>{OPT.muted=!OPT.muted;applyOpt();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const k in keys)keys[k]=false;if(running)menu();}mix();});
/* breathing that comes from where the hunter really is */
let lurk=null;
function lurkStep(){
  const h=S.hunter;if(!bus||!h||!BUF.breath){if(lurk)lurk.g.gain.value=0;return;}
  if(!lurk){const s=AC.createBufferSource(),g=AC.createGain(),p=AC.createStereoPanner?AC.createStereoPanner():AC.createGain();s.buffer=BUF.breath;s.loop=true;s.playbackRate.value=.6;g.gain.value=0;s.connect(g).connect(p).connect(bus.sfx);s.start();lurk={g,p};}
  const dx=h.m.position.x-camera.position.x,dz=h.m.position.z-camera.position.z,d=Math.hypot(dx,dz);
  lurk.g.gain.value=running&&h.m.position.y>-5?Math.max(0,1-d/16)*1.1:0;
  if(lurk.p.pan)lurk.p.pan.value=Math.max(-1,Math.min(1,(dx*Math.cos(player.yaw)-dz*Math.sin(player.yaw))/(d||1)));
}
const mb=document.createElement('button');mb.id='mute';mb.title='Mute (M)';mb.setAttribute('aria-label','Mute sound');
mb.style.cssText='position:fixed;left:14px;top:40px;z-index:10;padding:2px 8px;margin:0';
mb.onclick=e=>{e.stopPropagation();toggleMute();mb.blur();};document.body.appendChild(mb);
$('o-vol').parentNode.firstChild.textContent='Master volume';
for(const[k,name]of[['music','Music'],['sfx','Sound effects'],['voiceVol','Voice volume']]){const l=document.createElement('label');l.innerHTML=name+`<input id="o-${k}" type="range" min="0" max="1" step="0.05">`;$('o-voice').parentNode.before(l);
  const i=$('o-'+k);i.value=OPT[k];i.oninput=()=>{OPT[k]=+i.value;applyOpt();};}
mix();

/* ---------- sixteen new chapters ---------- */
function seeded(n){let a=n*9973+17;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const THEMES=[
 ['Saint Vera Hospital','hospital',0x9ab0a8,0x081210,['old_bed_frame','old_bed_frame','Shelf_01'],'blood vials','collect'],
 ['Ashwood School','school',0xc0a878,0x120c06,['SchoolChair_01','metal_office_desk','SchoolChair_01'],'','stalker'],
 ['The Sewers','sewer',0x6a8a70,0x040c06,['Barrel_01','barrel_03','metal_jerrycan'],'','code'],
 ['Slaughter Line','chase',0xa0605a,0x140404,['Barrel_01','wooden_crate_02','barrel_03'],'','chase'],
 ['Chapel of the Ring','church',0x8a7a9a,0x0a0612,['SchoolChair_01','wooden_crate_02'],'','switches'],
 ['Cold Storage','cold',0x8aa4c0,0x060c14,['Shelf_01','wooden_crate_02','Barrel_01'],'','survive'],
 ['Iron Foundry','factory',0xb08060,0x140804,['portable_generator','barrel_03','utility_box_01'],'valve wheels','collect'],
 ['Tenement Block','flats',0x9a8a70,0x0c0a06,['old_bed_frame','Television_01','SchoolChair_01'],'','code'],
 ['Dead Mall','mall',0x8890a0,0x080a10,['Shelf_01','trashbag','old_tyre'],'','stalker'],
 ['Pumping Station','pump',0x709090,0x041012,['utility_box_01','portable_generator','metal_jerrycan'],'','switches'],
 ['Evacuation Road','chase',0x907060,0x1a0806,['covered_car','concrete_road_barrier_02','old_tyre'],'','chase'],
 ['The Morgue','morgue',0x90a8b0,0x050a0c,['old_bed_frame','old_bed_frame','metal_office_desk'],'','survive'],
 ['Signal Tower','signal',0xa89070,0x100a08,['Television_01','power_box_01','metal_office_desk'],'broadcast reels','collect'],
 ['Sleepless Hotel','hotel',0xb06868,0x120406,['old_bed_frame','SchoolChair_01','Television_01'],'','code'],
 ['The Orphanage','orphan',0x8a80a0,0x08060e,['old_bed_frame','SchoolChair_01','wooden_crate_02'],'','stalker'],
 ['Last Descent','chase',0x7a58a0,0x0a0412,['boulder_01','barrel_03','concrete_road_barrier_02'],'','chase']];
const exitDoor=(x,z,label,test,msg)=>{prop('rollershutter_door',x,z,0,3.2);use(x,z+.9,label,()=>{if(test&&!test()){say('',msg,3);return;}play1('elevator',.6);go(2);},2);};
function mood(fogCol,dense){const sc=S.scene;sc.background=new THREE.Color(fogCol);sc.fog=new THREE.FogExp2(fogCol,dense);sc.add(new THREE.AmbientLight(0x6a6468,.8));}
function mazeChapter(n,[title,key,tint,fogCol,props,thing,type]){
  const rnd=seeded(n),N=type==='stalker'?6:7,CELL=4.4,H=3.4,pos=(c,r)=>[(c-(N-1)/2)*CELL,-r*CELL];
  mood(fogCol,.05);
  const wall=pbr(n%2?'cracked_concrete_wall':'concrete_wall_007',1.4,1,{color:tint}),floor=pbr(n%3?'asphalt_04':'road_damaged',8,8,{color:0x77706a,roughness:.75}),span=N*CELL,mid=-(N-1)*CELL/2;
  box(span,.2,span,floor,0,-.1,mid);box(span,.2,span,wall,0,H+.1,mid);
  // carve a maze, then open extra walls so there are loops to flee around
  const walls=new Set(),id=(c,r,d)=>c+','+r+','+d;for(let c=0;c<=N;c++)for(let r=0;r<=N;r++){walls.add(id(c,r,'h'));walls.add(id(c,r,'v'));}
  const seen=new Set(['0,0']),stack=[[0,0]];
  while(stack.length){const[c,r]=stack[stack.length-1],nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[c+a,r+b]).filter(([a,b])=>a>=0&&b>=0&&a<N&&b<N&&!seen.has(a+','+b));
    if(!nb.length){stack.pop();continue;}const[a,b]=nb[Math.floor(rnd()*nb.length)];walls.delete(a!==c?id(Math.max(a,c),r,'v'):id(c,Math.max(b,r),'h'));seen.add(a+','+b);stack.push([a,b]);}
  for(let c=0;c<N;c++)for(let r=0;r<N;r++){if(c&&rnd()<.3)walls.delete(id(c,r,'v'));if(r&&rnd()<.3)walls.delete(id(c,r,'h'));}
  for(let c=0;c<=N;c++)for(let r=0;r<=N;r++){
    if(r<N&&walls.has(id(c,r,'v'))){const[x,z]=pos(c-.5,r);box(.5,H,CELL+.5,wall,x,H/2,z,true);}
    if(c<N&&walls.has(id(c,r,'h'))){const[x,z]=pos(c,r-.5);box(CELL+.5,H,.5,wall,x,H/2,z,true);}}
  S.bounds=(x,z)=>Math.abs(x)<span/2-.5&&z<CELL/2-.5&&z>-(N-.5)*CELL+.5;
  const area=[-span/2+.4,span/2-.4,-(N-.5)*CELL+.4,CELL/2-.4];
  // theme dressing sits in cell corners so paths stay open
  const cells=[];for(let c=0;c<N;c++)for(let r=0;r<N;r++)if(!(c===0&&r===0)&&!(c===N-1&&r===N-1))cells.push([c,r]);
  cells.sort(()=>rnd()-.5);
  cells.slice(0,14).forEach(([c,r],i)=>{const[x,z]=pos(c,r),name=props[i%props.length];prop(name,x+(rnd()<.5?-1.35:1.35),z+(rnd()<.5?-1.35:1.35),rnd()*6,name==='old_bed_frame'?1.5:name==='covered_car'?2:name==='Shelf_01'?1.9:.85);});
  [[1,1],[N-2,1],[1,N-2],[N-2,N-2],[(N-1)>>1,(N-1)>>1]].forEach(([c,r],i)=>{const[x,z]=pos(c,r);const l=light(i%2?tint:0xffd8a8,1,11,x,2.9,z);prop('mounted_fluorescent_lights',x,z,0,1.6,3.08);S.tick.push(()=>{l.intensity=Math.random()<.03?.1:1;});});
  const lockers=cells.filter(([c,r])=>walls.has(id(c,r+1,'h'))).slice(14,18);
  lockers.forEach(([c,r])=>{const[x,z]=pos(c,r+.5);locker(x,z+.75,Math.PI);});
  const spots=cells.filter(([c,r])=>c+r>2&&!lockers.some(l=>l[0]===c&&l[1]===r)).map(([c,r])=>pos(c,r));
  const[ex,ez]=pos(N-1,N-1),exitZ=ez-CELL/2+.35;
  const hunt=(delay=12)=>{nextKind=['ghoul','pale','brute'][n%3];plainHunter({points:spots.slice(0,6),area,delay,speed:3.5+n*.03,scale:1.1});};
  const goals=[];S.goals=goals;S.area=area;
  const item=(x,z,label,fn,make)=>{const g=new THREE.Group();g.position.set(x,0,z);S.scene.add(g);make(g);const u=use(x,z,label,()=>fn(u,g),1.7);goals.push({x,z,label});return u;};
  const glow=(g,geo,col,y)=>mesh(geo,new THREE.MeshStandardMaterial({color:col,metalness:.6,roughness:.3,emissive:col,emissiveIntensity:.45}),0,y,0,g);
  let intro;
  if(type==='collect'){
    const need=3+(n>7?1:0);let got=0;
    spots.slice(0,need).forEach(([x,z])=>item(x,z,'[E] Take one of the '+thing,(u,g)=>{u.on=false;g.visible=false;got++;play1('mstep1',.8,1.5);say('',`Found ${got} of ${need} ${thing}.`,2);if(got===need)objective('Reach the exit in the far corner');},
      g=>{if(n===6)glow(g,new THREE.TorusGeometry(.2,.035,10,24),0x9a3018,.9);else if(n===12)glow(g,new THREE.TorusGeometry(.14,.07,8,24),0x6a6a70,.9);else glow(g,new THREE.CylinderGeometry(.05,.05,.3,12),0xa0101a,.9);glow(g,new THREE.CylinderGeometry(.16,.2,.75,16),0x1a1816,.37);}));
    exitDoor(ex,exitZ,'[E] Open the exit',()=>got>=need,'The exit needs all of the '+thing+'.');hunt();intro=`Find ${need} ${thing}, then reach the exit`;
  }else if(type==='code'){
    const code=String(1000+Math.floor(rnd()*9000));S.code=code;
    [0,1].forEach(i=>item(...spots[i],'[E] Read the writing',()=>{const part=code.slice(i*2,i*2+2);if(i)S.codeB=part;else S.codeA=part;openPanel(`<h3>Scratched into metal</h3><h2>${i?'Last':'First'} half: ${part}</h2><button onclick="closePanel()">Close</button>`);},
      g=>glow(g,new THREE.BoxGeometry(.34,.44,.04),0x5a5040,1.2)));
    prop('rollershutter_door',ex,exitZ,0,3.2);item(ex,exitZ+.9,'[E] Use the exit keypad',()=>keypad(code,()=>{play1('elevator',.6);go(2);}),g=>glow(g,new THREE.BoxGeometry(.2,.3,.1),0x2a6a3a,1.3));
    hunt();intro='Find both halves of the code and open the exit';
  }else if(type==='switches'){
    const names=['RED','GREEN','BLUE'],cols=[0xb01810,0x18a030,0x1850c0],order=[0,1,2].sort(()=>rnd()-.5);let step_=0,open=false;
    const levers=[];order.join();
    [0,1,2].forEach(k=>levers[k]=item(...spots[k],`[E] Pull the ${names[k]} lever`,(u,g)=>{if(open)return;if(order[step_]===k){step_++;g.children[1].rotation.x=.9;play1('mstep3',.8,.7);if(step_===3){open=true;play1('siren',.4);say('','The exit is open.',3);objective('Reach the exit in the far corner');}else say('',`${step_} of 3.`,1.5);}
      else{step_=0;levers.forEach(l=>l.arm.rotation.x=-.6);scare();say('','Wrong order. The levers snap back.',3);}},
      g=>{glow(g,new THREE.BoxGeometry(.45,1,.3),0x2a2624,.5);const a=new THREE.Group();a.position.y=1;g.add(a);glow(a,new THREE.CylinderGeometry(.05,.05,.6,10),cols[k],.3);a.rotation.x=-.6;levers.arm=a;}));
    S.scene.children.filter(o=>o.isGroup&&o.children.length===2&&o.children[1].isGroup).forEach((g,i)=>{if(levers[i])levers[i].arm=g.children[1];});
    S.order=order.map(k=>names[k]);
    item(...spots[3],'[E] Read the order',()=>openPanel(`<h3>Maintenance card</h3><h2>${S.order.join(' → ')}</h2><button onclick="closePanel()">Close</button>`),g=>glow(g,new THREE.BoxGeometry(.3,.4,.03),0xb0a880,1.2));
    exitDoor(ex,exitZ,'[E] Open the exit',()=>open,'The levers control this door.');hunt(14);intro='Read the maintenance card, then pull the levers in order';
  }else if(type==='survive'){
    let left=50+n;S.left=()=>left;
    exitDoor(ex,exitZ,'[E] Open the exit',()=>left<=0,'The lift is still coming. Stay alive.');hunt(6);intro='Survive until the lift arrives, then leave from the far corner';
    let shown=-1;S.tick.push(dt=>{if(left<=0)return;left-=dt;const s=Math.max(0,Math.ceil(left));if(s!==shown){shown=s;objective(s?`Stay alive. Lift arrives in ${s}s`:'The lift is here. Reach the far corner');}if(!s)play1('sonar',.9);});
  }else{
    // stalkers: they only move while you are not looking
    const pack=spots.slice(3,n>10?6:5).map(([x,z])=>{nextKind=n%2?'pale':'ghoul';const m=creature(1);m.position.set(x,0,z);return{m,wait:8};});S.pack=pack;
    exitDoor(ex,exitZ,'[E] Open the exit');intro='Reach the exit. They only move when you look away';
    S.tick.push(dt=>{const c=camera.position;for(const k of pack){const p=k.m.position;if((k.wait-=dt)>0||S.stunT>0){continue;}
      const d=Math.hypot(p.x-c.x,p.z-c.z),watched=looking(k.m,1.7,.75)&&los(c.x,c.z,p.x,p.z);k.m.userData.angry=watched?0:1;if(watched||G.hidden)continue;
      k.m.rotation.y=Math.atan2(c.x-p.x,c.z-p.z);if((k.think=(k.think||0)-dt)<0||!k.next){k.think=.4;k.next=los(p.x,p.z,c.x,c.z)?{x:c.x,z:c.z}:route(p,c,area);}
      if(k.next){const dx=k.next.x-p.x,dz=k.next.z-p.z,l=Math.hypot(dx,dz);if(l>.05){const s=Math.min(l,1.7*OPT.diff*.4*dt+1*dt);p.x+=dx/l*s;p.z+=dz/l*s;if((k.step=(k.step||0)-dt)<0){k.step=.45;wetClick(Math.max(0,.6-d*.04));}}}
      if(d<1.15){scare(k.m.userData.kind);die('You looked away.');}}if(S.stunT>0)S.stunT-=dt;});
  }
  const[px,pz]=pos(0,0);place(px,pz,walls.has(id(0,1,'h'))?-Math.PI/2:0);
  const[bx,bz]=spots[spots.length-1];pickup(bx,bz,'cell');const[fx,fz]=spots[spots.length-2];pickup(fx,fz,'flare');
  objective(intro);setAmbient(.15,110);say('',title+'.',3);say('',intro+'.',4);
}
function chaseChapter(n,[title,key,tint,fogCol,props]){
  const rnd=seeded(n),len=80+n*2;mood(fogCol,.035);S.scene.add(new THREE.HemisphereLight(tint,0x100808,.7));
  const first=S.scene.children.length;room(-4.5,4.5,-len,8,4.6,pbr(n%2?'cracked_concrete_wall':'concrete_wall_007',len/5,1.4,{color:tint}),pbr('road_damaged',3,len/3,{color:0x6a625c,roughness:.7}));
  S.scene.children[first+1].material=pbr('concrete_wall_007',3,len/3,{color:0x4a4440});
  for(let z=-8,i=0;z>-len+10;z-=7,i++){const side=i%2?1:-1,x=side*(1.4+rnd()*.8),name=props[i%props.length];rubble(side*3.6,z,.8,10);
    prop(name,x,z,rnd()*6,name==='covered_car'?3:name==='concrete_road_barrier_02'?2:name==='boulder_01'?1.8:1.1);solidAt(x,z,.9,.5);}
  for(let z=-6;z>-len;z-=16){const l=light(0xff4020,1.2,14,0,4,z);S.tick.push((dt,t)=>{l.intensity=1.1+Math.sin(t*8+z)*.8;});}
  exitDoor(0,-len+.5,'[E] Slam through the door');S.goals=[{x:0,z:-len+1.4,label:'door'}];
  let brute=null,wait=3.5;place(0,3,0);objective('RUN to the door at the far end. Hold Shift');setAmbient(.25,160);say('',title+'. Do not stop.',3);
  S.tick.push(dt=>{const c=camera.position;player.stam=100;if(S.dead||S.leaving)return;
    if(!brute){if((wait-=dt)>0)return;nextKind='brute';brute=creature(1.4);brute.position.set(0,0,7);brute.userData.angry=1;S.brute=brute;S.chase=true;play1('siren',.6);growl(1);}
    if(S.stunT>0){S.stunT-=dt;return;}const p=brute.position,next=los(p.x,p.z,c.x,c.z)?c:route(p,c,[-4,4,-len+.5,7.5])||c,dx=next.x-p.x,dz=next.z-p.z,l=Math.hypot(dx,dz)||1,s=(3.6+OPT.diff*.6)*dt;
    p.x+=dx/l*s;p.z+=dz/l*s;brute.rotation.y=Math.atan2(dx,dz);S.shake=.01+Math.max(0,8-Math.hypot(c.x-p.x,c.z-p.z))*.004;
    if((S.stomp=(S.stomp||0)-dt)<0){S.stomp=.3;play1('rock',.35,.5);}
    if(Math.hypot(c.x-p.x,c.z-p.z)<1.5){scare('brute');die('It ran you down.');}});
}
const FRESH=THEMES.map((th,n)=>{const id=SCENES.length;SCENES.push(()=>(th[6]==='chase'?chaseChapter:mazeChapter)(n,th));PICKUPS.push([]);SCENE_MUSIC.push({collect:'m_station',code:'m_corridor',switches:'m_city',survive:'m_core',stalker:'m_corridor',chase:'m_bridge'}[th[6]]);LABELS[id]=th[0];return id;});

/* ---------- one story, in order, no skipping ---------- */
const F=FRESH;ORDER.splice(0,ORDER.length,0,1,F[0],F[1],6,F[2],F[3],2,F[4],F[5],7,F[6],F[7],3,F[8],F[9],8,F[10],F[11],F[12],F[13],F[14],F[15],4,5);
ORDER.forEach((id,n)=>NAMES[id]=`Chapter ${n+1} of ${ORDER.length} · ${LABELS[id]}`);
$('chapters').previousElementSibling.remove();$('chapters').remove();
function refreshMenu(){saved=store.get('scene',0);if(!SCENES[saved]||S&&S.ended)saved=0;const has=saved!==0;$('resume').style.display=has?'':'none';$('resume').textContent='Continue: '+NAMES[saved];$('start').textContent=has?'New game':'Play';}
refreshMenu();
let sure=false;$('start').onclick=()=>{if(saved&&!sure){sure=true;$('start').textContent='Erase progress? Click again';return;}sure=false;store.set('scene',0);play(0);};
$('resume').onclick=()=>play(S?null:saved);
$('again').onclick=()=>{$('end').style.display='none';S=null;store.set('scene',0);menu();};

/* ---------- fit any screen and pause cleanly ---------- */
const help=$('keys');let helpT=0;
const showHelp=()=>{if(matchMedia('(pointer:coarse)').matches)return;help.style.display='';helpT=12;};
const playBefore=play;play=i=>{playBefore(i);showHelp();mix();gameplay(true);};
const menuBefore=menu;menu=()=>{menuBefore();gameplay(false);for(const k in keys)keys[k]=false;if(window.speechSynthesis)speechSynthesis.cancel();if(!S){$('resume').style.display='none';$('start').textContent='Play';saved=0;}else{$('resume').style.display='';$('resume').textContent='Continue';}};
const endingBefore=ending;ending=n=>{if(S.leaving)return;endingBefore(n);gameplay(false);};
const stepBefore=step;step=dt=>{stepBefore(dt);if(!S)return;lurkStep();if(helpT>0&&(helpT-=dt)<=0)help.style.display='none';};
const pressBefore=press;press=code=>{if(code==='KeyM'){toggleMute();return;}if(code==='KeyH'){showHelp();return;}if(code==='KeyP'&&running){menu();return;}pressBefore(code);};
addEventListener('keydown',e=>{if(/^(Space|Arrow|Tab)/.test(e.code))e.preventDefault();if(!running&&e.code==='KeyM'&&!e.repeat)toggleMute();if(running&&(e.code==='KeyH'||e.code==='KeyP'))press(e.code);},{passive:false});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(!e.target.closest('.panel,.screen'))e.preventDefault();},{passive:false});
help.textContent='WASD move · Mouse look · E use/hide · F light · V camera · N night vision · T scanner · I journal · G flare · Shift sprint · C crouch · Space hold breath · M mute · P pause · H help';
const fit=document.createElement('style');fit.textContent=`#keys{right:14px;font-size:11px}#stat{font-size:11px;line-height:1.35}
@media (max-height:560px){.screen{justify-content:flex-start;padding:8px}.screen p{margin:4px 0}#sub{bottom:12%;font-size:13px}#obj{font-size:12px;max-width:52vw}}
@media (max-width:600px){#mute{top:auto!important;bottom:165px}#obj{max-width:55vw;font-size:12px}}`;document.head.appendChild(fit);
Object.assign(window.__t,{press,step,play});window.__p={FRESH,ORDER,OPT,mix,refreshMenu};
/* the torch in your hand must not shadow the room */
const loadPrev=load;load=i=>{loadPrev(i);if(held)held.traverse(o=>{o.castShadow=false;});};
