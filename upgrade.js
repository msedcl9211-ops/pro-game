'use strict';
/* ===== Realism, audio and mechanics upgrade ===== */
MDLNAMES.push('metal_office_desk','SchoolChair_01','old_bed_frame','Shelf_01','Television_01','vintage_radio_transceiver','power_box_01','utility_box_01','modular_industrial_pipes_01','portable_generator','large_castle_door','rollershutter_door','wooden_crate_02','trashbag','metal_jerrycan','industrial_wall_lamp','mounted_fluorescent_lights','boulder_01');

/* ---------- renderer: filmic colour, soft shadows, lens effects ---------- */
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const rtOpts={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat};
const RT=renderer.capabilities.isWebGL2?new THREE.WebGLMultisampleRenderTarget(4,4,rtOpts):new THREE.WebGLRenderTarget(4,4,rtOpts);
RT.texture.encoding=THREE.sRGBEncoding;
const FX={tex:{value:RT.texture},px:{value:new THREE.Vector2()},time:{value:0},fear:{value:0},grain:{value:.055}};
const fxScene=new THREE.Scene(),fxCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
fxScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:FX,depthTest:false,
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`uniform sampler2D tex;uniform vec2 px;uniform float time,fear,grain;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 c=v-.5;vec2 uv=v+fear*.006*vec2(sin(v.y*18.+time*3.),cos(v.x*14.+time*2.3));
 vec2 ab=c*dot(c,c)*(.012+fear*.03);
 vec3 col=vec3(texture2D(tex,uv-ab).r,texture2D(tex,uv).g,texture2D(tex,uv+ab).b);
 vec3 glow=vec3(0.);
 for(int i=0;i<16;i++){float a=float(i)*2.39996,r=3.+float(i)*1.6;vec3 s=texture2D(tex,uv+vec2(cos(a),sin(a))*r*px).rgb;glow+=max(s-.62,0.);}
 col+=glow*.09;
 col*=1.-dot(c,c)*(.75+fear*.9);
 float l=dot(col,vec3(.299,.587,.114));col=mix(col,vec3(l),fear*.55);
 col+=(h(v*(time+1.))-.5)*grain;
 gl_FragColor=vec4(col,1.);}`})));
function sizeRT(){const s=renderer.getDrawingBufferSize(new THREE.Vector2());RT.setSize(s.x,s.y);FX.px.value.set(1/s.x,1/s.y);}
addEventListener('resize',sizeRT);sizeRT();
function present(){FX.time.value=(performance.now()/1000)%97;renderer.setRenderTarget(RT);renderer.render(S.scene,camera);renderer.setRenderTarget(null);renderer.render(fxScene,fxCam);}

/* ---------- recorded audio and music ---------- */
const BUF={},SFX=['step1','step2','step3','step4','step5','step6','mstep1','mstep2','mstep3','mstep4','growl1','growl4','growl7','growl10','growl13','siren','ghost','heart','sonar','scream','static','radio','breath','elevator','rock','rumble','wind'];
const MUSIC=['m_title','m_station','m_corridor','m_city','m_bridge','m_core'],SCENE_MUSIC=['m_station','m_corridor','m_city','m_bridge',null,'m_core'];
let audioJobs=null,track=null,wantTrack=null,musicOn=true,bed=null;
function loadAudio(){
  if(audioJobs||!AC)return;
  audioJobs=[...MUSIC,...SFX].map(n=>fetch('audio/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>AC.decodeAudioData(b,ok,no)))
    .then(b=>{BUF[n]=b;if(n===wantTrack)music(n);if(n==='wind'&&S)ambience(S.index);}).catch(()=>{}));
}
function play1(n,vol=.6,rate=1,loop=false){
  if(!AC||!BUF[n])return null;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF[n];s.playbackRate.value=rate;s.loop=loop;g.gain.value=vol;
  s.connect(g).connect(master);s.start();return{s,g};
}
function fadeOut(h){if(!h||!AC)return;h.g.gain.setTargetAtTime(.0001,AC.currentTime,.7);h.s.stop(AC.currentTime+3);}
function music(n){
  wantTrack=n;if(!AC)return;
  if(track&&track.name===n)return;fadeOut(track);track=null;
  if(!n||!BUF[n])return;const h=play1(n,.0001,1,true);h.name=n;h.g.gain.setTargetAtTime(musicOn?.55:.0001,AC.currentTime,1.2);track=h;
}
function ambience(i){fadeOut(bed);bed=null;if(i===2||i===3)bed=play1('wind',.35,i===3?.7:1,true);}
const pick=a=>a[Math.floor(Math.random()*a.length)];
function footstep(vol){const metal=S.index===4||S.index===0;play1(metal?pick(['mstep1','mstep2','mstep3','mstep4']):pick(['step1','step2','step3','step4','step5','step6']),vol,R(.9,1.08));}
const growl=v=>play1(pick(['growl1','growl4','growl7','growl10','growl13']),v,R(.6,.9));

/* ---------- organic creature (replaces the stick figure) ---------- */
function limb(parent,mat,pts,radii,seg=22,sides=12){
  const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),fr=curve.computeFrenetFrames(seg,false),pos=[],uv=[],idx=[];
  for(let i=0;i<=seg;i++){const t=i/seg,k=t*(radii.length-1),a=Math.floor(k),b=Math.min(radii.length-1,a+1),rad=radii[a]+(radii[b]-radii[a])*(k-a),p=curve.getPointAt(t);
    for(let j=0;j<=sides;j++){const q=j/sides*Math.PI*2,bump=1+.12*Math.sin(t*31+q*3)+.07*Math.sin(t*67-q*5),n=fr.normals[i],bn=fr.binormals[i];
      pos.push(p.x+(n.x*Math.cos(q)+bn.x*Math.sin(q))*rad*bump,p.y+(n.y*Math.cos(q)+bn.y*Math.sin(q))*rad*bump,p.z+(n.z*Math.cos(q)+bn.z*Math.sin(q))*rad*bump);uv.push(j/sides,t*3);}}
  for(let i=0;i<seg;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.castShadow=true;parent.add(m);return m;
}
function skinMat(color,rough){const n=TEX.cracked_concrete_wall&&TEX.cracked_concrete_wall.nor_gl;const p={color,roughness:rough,metalness:.15,side:THREE.DoubleSide};
  if(n){const t=n.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.needsUpdate=true;p.normalMap=t;p.normalScale=new THREE.Vector2(1.4,1.4);}
  return new THREE.MeshStandardMaterial(p);}
function joint(parent,x,y,z){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
function creature(scale=1,color=0x141012){
  const root=new THREE.Group(),m=skinMat(color,.32),legs=[],arms=[];
  limb(root,m,[[0,1.32,-.02],[0,1.55,-.06],[0,1.85,.02],[0,2.12,.1],[0,2.3,.17]],[.13,.085,.19,.2,.07]);
  for(let i=0;i<6;i++){const y=1.66+i*.085,w=.19-Math.abs(i-3)*.014;for(const s of[-1,1])limb(root,m,[[0,y,-.1],[s*w,y-.01,0],[s*w*.55,y-.07,.19]],[.022,.018,.008],10,6);}
  limb(root,m,[[0,2.24,.14],[0,2.42,.2],[0,2.55,.29]],[.07,.045,.06],10,10);
  limb(root,m,[[0,2.84,.17],[0,2.72,.3],[0,2.58,.36],[0,2.44,.36]],[.04,.155,.1,.02],16,14);
  for(const s of[-1,1]){
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.014,8,6),new THREE.MeshBasicMaterial({color:0xff5040,toneMapped:false,fog:false}));eye.position.set(s*.055,2.69,.43);root.add(eye);
    const leg=joint(root,s*.13,1.38,0);legs.push(leg);
    limb(leg,m,[[0,0,0],[s*.09,-.34,-.2],[s*.12,-.64,-.38],[s*.09,-.98,-.12],[s*.07,-1.3,.08],[s*.08,-1.37,.3]],[.1,.075,.055,.042,.032,.014],28,10);
    const arm=joint(root,s*.21,2.13,.07);arms.push(arm);
    limb(arm,m,[[0,0,0],[s*.24,-.2,-.06],[s*.33,-.6,-.24],[s*.3,-.95,-.02],[s*.29,-1.38,.2]],[.085,.05,.045,.03,.026],28,10);
    for(let f=-1.5;f<=1.5;f++)limb(arm,m,[[s*.29,-1.38,.2],[s*(.29+f*.04),-1.56,.29],[s*(.29+f*.06),-1.75,.27]],[.018,.012,.002],8,5);
  }
  let px=0,pz=0,ph=0,amp=0,first=true;
  root.userData.anim=(dt,t)=>{const v=first?0:Math.hypot(root.position.x-px,root.position.z-pz)/Math.max(dt,.001);first=false;px=root.position.x;pz=root.position.z;
    amp+=(Math.min(1,v/1.6)-amp)*Math.min(1,dt*6);ph+=dt*(3+v*3);
    legs.forEach((l,i)=>l.rotation.x=Math.sin(ph+i*Math.PI)*.45*amp);
    arms.forEach((a,i)=>{a.rotation.x=-Math.sin(ph+i*Math.PI)*.35*amp+Math.sin(t*1.3+i*2)*.04;a.rotation.z=Math.sin(t*.9+i*3)*.035;});};
  root.scale.setScalar(scale);S.scene.add(root);S.creatures.push(root);return root;
}

/* ---------- detailed scenery ---------- */
function chunkGeo(r){const g=new THREE.IcosahedronGeometry(r,1),p=g.attributes.position,seen={};
  for(let i=0;i<p.count;i++){const k=p.getX(i).toFixed(2)+p.getY(i).toFixed(2)+p.getZ(i).toFixed(2);if(!seen[k])seen[k]=R(.6,1.35);p.setXYZ(i,p.getX(i)*seen[k],p.getY(i)*seen[k]*.6,p.getZ(i)*seen[k]);}
  g.computeVertexNormals();return g;}
function rubble(x,z,rad,n,y=0){
  const mat=pbr('concrete_wall_007',.6,.6,{color:0x8a827c}),steel=M(0x2a1a14,{metalness:.7,roughness:.6});
  for(let i=0;i<n;i++){const a=R(0,6.28),d=Math.sqrt(Math.random())*rad,s=R(.08,.42)*(1-d/rad*.5);
    const m=mesh(chunkGeo(s),mat,x+Math.cos(a)*d,y+s*.25,z+Math.sin(a)*d);m.rotation.set(R(-.6,.6),R(0,6),R(-.6,.6));m.castShadow=m.receiveShadow=true;
    if(i%6===0){const r=mesh(new THREE.CylinderGeometry(.012,.012,R(.6,1.5),5),steel,m.position.x,y+.35,m.position.z);r.rotation.set(R(-1.2,1.2),0,R(-1.2,1.2));}}
}
function facadeMat(){
  const mk=(draw,enc)=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');draw(x);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(enc)t.encoding=THREE.sRGBEncoding;return t;};
  const wins=[];for(let r=0;r<4;r++)for(let c=0;c<4;c++)wins.push([c*128+22,r*128+26,84,78,Math.random()]);
  const img=TEX.concrete_wall_007&&TEX.concrete_wall_007.diff&&TEX.concrete_wall_007.diff.image;
  const map=mk(x=>{if(img)x.drawImage(img,0,0,512,512);else{x.fillStyle='#777';x.fillRect(0,0,512,512);}
    x.fillStyle='rgba(20,10,8,.45)';x.fillRect(0,0,512,512);
    for(let i=0;i<40;i++){const sx=R(0,512),sy=R(0,512),g=x.createLinearGradient(0,sy,0,sy+150);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(sx,sy,R(4,16),150);}
    for(const[wx,wy,w,h,k]of wins){x.fillStyle='#565250';x.fillRect(wx-6,wy-6,w+12,h+14);x.fillStyle='#050404';x.fillRect(wx,wy,w,h);
      if(k<.6){x.fillStyle='rgba(90,110,125,.5)';x.beginPath();x.moveTo(wx,wy);x.lineTo(wx+w*R(.3,1),wy);x.lineTo(wx+w*R(0,.5),wy+h*R(.3,1));x.lineTo(wx,wy+h*R(.5,1));x.fill();}
      x.strokeStyle='#4a4644';x.lineWidth=4;x.beginPath();x.moveTo(wx+w/2,wy);x.lineTo(wx+w/2,wy+h*(k<.3?.4:1));x.stroke();}},true);
  return new THREE.MeshStandardMaterial({map,roughness:.9,metalness:.05,bumpMap:map,bumpScale:.12});
}
function ambulance(x,z,ry){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;S.scene.add(g);
  const paint=pbr('cracked_concrete_wall',.45,.45,{color:0x9a8f80,metalness:.35});paint.roughness=.75;
  const dark=M(0x07080a,{metalness:.8,roughness:.12}),red=M(0x7a0f0c,{roughness:.6});
  const shape=(pts,depth,mat,bev)=>{const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));
    const geo=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:4});geo.translate(0,0,-depth/2);
    const m=new THREE.Mesh(geo,mat);m.rotation.y=-Math.PI/2;m.castShadow=m.receiveShadow=true;g.add(m);return m;};
  shape([[-2.6,.65],[-2.6,2.65],[.55,2.65],[.55,.65]],2.05,paint,.12);
  shape([[.7,.6],[.7,2.2],[1.55,2.15],[2.05,1.45],[2.6,1.3],[2.65,.6]],1.95,paint,.1);
  shape([[.95,1.5],[.95,2.02],[1.48,1.98],[1.82,1.5]],2.18,dark,.02);
  shape([[-2.55,1.35],[-2.55,1.6],[.5,1.6],[.5,1.35]],2.32,red,.01);
  for(const[wx,wz]of[[1.05,1.75],[-1.05,1.75],[1.05,-1.7],[-1.05,-1.7]]){
    const w=new THREE.Mesh(new THREE.TorusGeometry(.34,.17,14,28),M(0x0b0b0b,{roughness:.95}));w.position.set(wx,.5,wz);w.rotation.y=Math.PI/2;w.castShadow=true;g.add(w);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.2,20),M(0x55504a,{metalness:.8,roughness:.4}));hub.position.copy(w.position);hub.rotation.z=Math.PI/2;g.add(hub);}
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,1.1,14),Glow(0x7a0000));bar.rotation.z=Math.PI/2;bar.position.set(0,2.82,.1);g.add(bar);
  rubble(x+1.4,z+1.8,.9,9);solidAt(x,z,1.35,2.75);
}
function canister(x,z,color){const pts=[[0,0],[.15,0],[.17,.03],[.17,.42],[.13,.5],[.06,.53],[.06,.6],[0,.6]].map(p=>new THREE.Vector2(...p));
  const m=mesh(new THREE.LatheGeometry(pts,28),new THREE.MeshStandardMaterial({color,roughness:.35,metalness:.7,emissive:color,emissiveIntensity:.25}),x,0,z);m.castShadow=true;return m;}
function shadows(){S.scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.isMeshStandardMaterial){o.receiveShadow=true;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(g.boundingSphere.radius*o.getWorldScale(new THREE.Vector3()).x<5)o.castShadow=true;}});}

/* ---------- mechanics: battery, composure, stealth, flares ---------- */
const MECH={battery:100,sanity:100,breath:100,flares:3,crouch:false,holding:false,flare:null,whisper:6};
function resetMech(){Object.assign(MECH,{battery:100,sanity:100,breath:100,flares:3,crouch:false,holding:false,flare:null,whisper:6});FX.fear.value=0;}
function pickup(x,z,kind){
  const g=new THREE.Group();g.position.set(x,.02,z);S.scene.add(g);
  const col=kind==='cell'?0x66ff99:0xff7a30;
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.24,16),new THREE.MeshStandardMaterial({color:kind==='cell'?0x1d5c3a:0x8a2a10,metalness:.6,roughness:.35,emissive:col,emissiveIntensity:.5}));
  body.rotation.z=Math.PI/2;body.position.y=.05;g.add(body);
  const u=use(x,z,kind==='cell'?'[E] Take the battery':'[E] Take two flares',()=>{u.on=false;g.visible=false;if(kind==='cell')MECH.battery=Math.min(100,MECH.battery+50);else MECH.flares+=2;play1('mstep3',.7,1.8);},1.8);
}
const PICKUPS=[[[-4,2,'cell']],[[-1.6,-14,'cell']],[[-7,-34,'cell'],[7,-74,'flare'],[-3,-100,'cell']],[[-4,4,'flare'],[3,-44,'cell']],[[3,-6,'flare']],[[-12,-24,'cell']]];
function throwFlare(){
  if(!S||MECH.flares<1||MECH.flare)return;MECH.flares--;
  const d=camera.getWorldDirection(new THREE.Vector3()),m=mesh(new THREE.CylinderGeometry(.03,.03,.28,10),Glow(0xffb070),camera.position.x,1.4,camera.position.z);
  MECH.flare={m,v:d.multiplyScalar(11).add(new THREE.Vector3(0,3.5,0)),life:10,l:S.flareLight};play1('rock',.4,2);
}
function mechStep(dt){
  const c=camera.position,f=MECH.flare;
  if(f){f.life-=dt;f.v.y-=12*dt;const nx=f.m.position.x+f.v.x*dt,nz=f.m.position.z+f.v.z*dt;
    if(blocked(nx,nz)){f.v.x*=-.3;f.v.z*=-.3;}else{f.m.position.x=nx;f.m.position.z=nz;}
    f.m.position.y+=f.v.y*dt;if(f.m.position.y<.06){f.m.position.y=.06;f.v.set(f.v.x*.6,0,f.v.z*.6);f.m.rotation.z=Math.PI/2;}
    f.l.position.copy(f.m.position);f.l.position.y+=.35;f.l.intensity=Math.min(1,f.life)*R(2,3.2);
    if(f.life<=0){S.scene.remove(f.m);f.l.intensity=0;MECH.flare=null;}}
  if(player.light){MECH.battery=Math.max(0,MECH.battery-dt*(S.index===2?1.1:.8));if(MECH.battery<=0){player.light=false;say('','The battery is dead.',2);}}
  else MECH.battery=Math.min(15,MECH.battery)===MECH.battery?MECH.battery+dt*.6:MECH.battery;
  const wasHolding=MECH.holding;MECH.holding=!!keys.Space&&MECH.breath>0&&!(MECH.breath<20&&!wasHolding);
  MECH.breath=Math.max(0,Math.min(100,MECH.breath+(MECH.holding?-22:14)*dt));
  if(wasHolding&&!MECH.holding)play1('breath',MECH.breath<5?.8:.35);
  let near=99;for(const k of S.creatures)if(k.parent&&k.position.y<2)near=Math.min(near,Math.hypot(k.position.x-c.x,k.position.z-c.z));
  const lit=player.light||(f&&Math.hypot(f.m.position.x-c.x,f.m.position.z-c.z)<6)||S.index===0;
  const drain=(near<12?(12-near)*.55:0)+(lit?0:.35)+S.staticAmt*4;
  MECH.sanity=Math.max(0,Math.min(100,MECH.sanity+(drain>0?-drain:2.5)*dt));
  FX.fear.value+=((1-MECH.sanity/100)*.9+(near<6?.25:0)-FX.fear.value)*Math.min(1,dt*2);
  if(MECH.sanity<45&&(MECH.whisper-=dt)<0){MECH.whisper=R(5,10);play1(pick(['ghost','breath']),.5,R(.7,1.1));}
  if(MECH.sanity<=0)hurt(dt*5);
  for(const k of S.creatures)k.userData.anim(dt,S.t);
}
/* where a hunter should go: a flare beats the player; holding your breath or crouching hides you */
function prey(from){
  const f=MECH.flare,c=camera.position;
  if(f&&f.life<9.5&&Math.hypot(f.m.position.x-from.x,f.m.position.z-from.z)<24)return{x:f.m.position.x,z:f.m.position.z,range:99,flare:true};
  return{x:c.x,z:c.z,range:MECH.holding?2:MECH.crouch?6:(keys.ShiftLeft||keys.ShiftRight)?17:11,flare:false};
}
function bars(){
  const row=(n,v)=>n.padEnd(9)+'█'.repeat(Math.ceil(v/10))+'░'.repeat(10-Math.ceil(v/10))+'\n';
  return row('BATTERY',MECH.battery)+row('NERVE',MECH.sanity)+(MECH.breath<99?row('BREATH',MECH.breath):'')+'FLARES   '+MECH.flares+(MECH.crouch?'\nCROUCHING':'')+'\n';
}
