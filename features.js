'use strict';
/* ===== Hunting monster, hiding, new chapters, tools, journal, settings, loading ===== */
const css=document.createElement('style');
css.textContent=`#load{position:fixed;inset:0;z-index:20;background:radial-gradient(ellipse at 50% 40%,#2a0809,#030202 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px}
#ring{width:110px;height:110px;border-radius:50%;border:8px solid #000;box-shadow:0 0 30px #c2221a,0 0 80px #6a0e0a;margin-bottom:26px;animation:pulse 2.4s ease-in-out infinite}
@keyframes pulse{50%{box-shadow:0 0 55px #ff3a20,0 0 130px #8a120c}}
#bar{width:min(420px,80vw);height:6px;background:#2a1414;margin:14px}#fill{height:100%;width:0;background:#e0462e;transition:width .2s}
#card{position:fixed;inset:0;z-index:8;background:#000;display:flex;align-items:center;justify-content:center;font:700 clamp(20px,4vw,36px) Georgia,serif;letter-spacing:.15em;pointer-events:none;opacity:0;transition:opacity .8s;text-align:center;padding:20px}
#slits{position:fixed;inset:0;z-index:2;pointer-events:none;display:none}
.panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;width:min(520px,90vw);max-height:80vh;overflow:auto;background:#120c0af2;border:1px solid #a4372c;padding:18px;display:none;text-align:center}
.panel p{text-align:left}#set label{display:flex;justify-content:space-between;gap:12px;margin:8px 0;align-items:center}`;
document.head.appendChild(css);
const el=(id,cls,html,tag='div')=>{const d=document.createElement(tag);d.id=id;if(cls)d.className=cls;d.innerHTML=html||'';document.body.appendChild(d);return d;};

/* ---------- loading screen ---------- */
const loadEl=el('load','','<div id="ring"></div><h1>ECHOES<br>OF THE ASH</h1><div id="bar"><div id="fill"></div></div><div id="pct">Loading 0%</div><p id="tip" class="small"></p>');
const TIPS=['Crouch to move quietly. Running is loud.','Lockers hide you. Hold your breath when it comes close.','A camera flash stuns the thing that hunts you. Film is limited.','In the looping corridor: if something is wrong, turn back.','Notes tell you what happened. Find them all.','A thrown flare draws the hunter away.'];
let tipI=Math.floor(Math.random()*TIPS.length);const tipT=()=>{$('tip').textContent='Tip: '+TIPS[tipI++%TIPS.length];};tipT();const tipTimer=setInterval(tipT,3500);
THREE.DefaultLoadingManager.onProgress=(u,n,total)=>{const p=Math.max(parseInt($('fill').style.width)||0,Math.round(n/total*100));$('fill').style.width=p+'%';$('pct').textContent='Loading '+p+'%';};
const baseLoad=loadAssets;
loadAssets=()=>baseLoad().then(()=>{clearInterval(tipTimer);$('fill').style.width='100%';loadEl.style.display='none';});

/* ---------- persistent data and settings ---------- */
const store={get(k,d){try{const v=localStorage.getItem('echoes-'+k);return v===null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('echoes-'+k,JSON.stringify(v));}catch(e){}}};
const OPT=Object.assign({bright:1.05,vol:.7,sens:1,diff:1,voice:true,mic:false},store.get('opt',{}));
const JOURNAL=store.get('journal',{});
const G={film:6,nv:false,scan:false,hidden:null,helped:store.get('helped',false),mic:0,panel:null};

/* ---------- monsters: wet skin, teeth, spines, jaw ---------- */
let skinCanvas;
function skinTex(){
  if(!skinCanvas){skinCanvas=document.createElement('canvas');skinCanvas.width=skinCanvas.height=512;const x=skinCanvas.getContext('2d');x.fillStyle='#8a7a74';x.fillRect(0,0,512,512);
    for(let i=0;i<900;i++){x.fillStyle=`rgba(${R(20,120)|0},${R(10,60)|0},${R(20,70)|0},${R(.08,.3)})`;x.beginPath();x.arc(R(0,512),R(0,512),R(2,18),0,7);x.fill();}
    for(let i=0;i<70;i++){let a=R(0,512),b=R(0,512);x.strokeStyle='rgba(45,5,25,.6)';x.lineWidth=R(.6,3);x.beginPath();x.moveTo(a,b);for(let j=0;j<8;j++){a+=R(-18,18);b+=R(-6,26);x.lineTo(a,b);}x.stroke();}}
  const t=new THREE.CanvasTexture(skinCanvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;
}
const baseCreature=creature;
creature=function(scale=1,color){
  const root=baseCreature(scale,color);
  const n=TEX.cracked_concrete_wall&&TEX.cracked_concrete_wall.nor_gl;
  const wet=new THREE.MeshPhysicalMaterial({map:skinTex(),color:0x6a5a58,roughness:.42,metalness:.05,clearcoat:.9,clearcoatRoughness:.25,side:THREE.DoubleSide});
  if(n){const t=n.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,3);t.needsUpdate=true;wet.normalMap=t;wet.normalScale=new THREE.Vector2(1.8,1.8);}
  root.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)o.material=wet;});
  const bone=new THREE.MeshStandardMaterial({color:0xcfc0a0,roughness:.35}),gum=new THREE.MeshPhysicalMaterial({color:0x3a0608,roughness:.3,clearcoat:1});
  const cone=(mat,r,h,x,y,z,rx,p)=>{const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,6),mat);m.position.set(x,y,z);m.rotation.x=rx;m.castShadow=true;p.add(m);return m;};
  const jaw=new THREE.Group();jaw.position.set(0,2.6,.3);root.add(jaw);
  limb(jaw,wet,[[-.09,0,.02],[-.06,-.09,.1],[0,-.12,.13],[.06,-.09,.1],[.09,0,.02]],[.025,.03,.035,.03,.025],14,8);
  const mouth=new THREE.Mesh(new THREE.SphereGeometry(.075,14,10),gum);mouth.scale.set(1,.6,.7);mouth.position.set(0,2.58,.36);root.add(mouth);
  for(let i=-4;i<=4;i++){const x=i*.017,z=.425-Math.abs(i)*.008;cone(bone,.007,R(.035,.075),x,2.59,z,Math.PI,root);cone(bone,.006,R(.03,.065),x,-.08,z-.31,0,jaw);}
  for(let i=0;i<9;i++){const y=1.55+i*.09;cone(bone,.018,.09+Math.sin(i/8*Math.PI)*.12,0,y,-.13+i*.012,-2.1,root);}
  const move=root.userData.anim;let tw=0,off=0;
  root.userData.anim=(dt,t)=>{move(dt,t);const ang=root.userData.angry||0;jaw.rotation.x=.15+ang*.55+Math.sin(t*7)*.08*ang;
    if((tw-=dt)<0){tw=R(.4,2.2);off=R(-.12,.12);}else off*=Math.max(0,1-dt*14);root.rotation.z=off;};
  return root;
};

/* ---------- navigation and the hunter ---------- */
function los(ax,az,bx,bz){const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.4);for(let i=1;i<n;i++)if(blocked(ax+(bx-ax)*i/n,az+(bz-az)*i/n))return false;return true;}
function route(a,b,box_){
  const c=.6,W=Math.ceil((box_[1]-box_[0])/c)+1,H=Math.ceil((box_[3]-box_[2])/c)+1;
  const id=(x,z)=>Math.max(0,Math.min(W-1,Math.round((x-box_[0])/c)))+Math.max(0,Math.min(H-1,Math.round((z-box_[2])/c)))*W;
  const s=id(a.x,a.z),g=id(b.x,b.z),prev=new Int32Array(W*H).fill(-1),q=[g];prev[g]=g;
  for(let h=0;h<q.length&&prev[s]<0;h++){const k=q[h],i=k%W,j=k/W|0;
    for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+di,z=j+dj,m=x+z*W;if(x<0||z<0||x>=W||z>=H||prev[m]>=0)continue;
      if(m!==s&&blocked(box_[0]+x*c,box_[2]+z*c))continue;prev[m]=k;q.push(m);}}
  if(prev[s]<0)return null;const n=prev[s];return{x:box_[0]+(n%W)*c,z:box_[2]+(n/W|0)*c};
}
/* patrol → investigate (noise) → chase (sight) → search (hiding places) */
function hunter(cfg){
  const m=creature(cfg.scale||1.1);const eye=new THREE.PointLight(0xff2a18,.7,4,2);eye.position.set(0,2.7,.8);m.add(eye);
  m.position.set(cfg.points[0][0],0,cfg.points[0][1]);
  const h={m,state:'patrol',i:1,target:null,next:null,think:0,stun:cfg.delay||0,t:0,step:0};S.hunter=h;
  S.tick.push(dt=>{
    if(S.dead||S.leaving)return;const c=camera.position,p=m.position,d=Math.hypot(p.x-c.x,p.z-c.z),hard=OPT.diff;
    if(h.stun>0){h.stun-=dt;m.userData.angry=.2;return;}
    const loud=G.hidden?(G.mic>.12?G.mic*60:0):Math.max(G.mic>.12?G.mic*60:0,h.noise||0);
    const facing=((c.x-p.x)*Math.sin(m.rotation.y)+(c.z-p.z)*Math.cos(m.rotation.y))/(d||1);
    const range=(MECH.crouch?6:11)+(player.light?5:0);
    const sees=!G.hidden&&d<range*(.8+hard*.2)&&(facing>.35||d<2.5)&&los(p.x,p.z,c.x,c.z);
    const f=MECH.flare;
    if(f&&f.life<9.5&&Math.hypot(f.m.position.x-p.x,f.m.position.z-p.z)<22){h.state='investigate';h.target={x:f.m.position.x,z:f.m.position.z};h.t=2;}
    else if(sees){if(h.state!=='chase'){play1('scream',.45,.7);growl(.8);}h.state='chase';h.target={x:c.x,z:c.z};h.t=3;}
    else if(loud>d&&h.state!=='chase'){h.state='investigate';h.target={x:c.x,z:c.z};h.t=3;}
    else if(h.state==='chase'){h.t-=dt;if(G.hidden&&h.sawHide){h.target={x:G.hidden.ox,z:G.hidden.oz};}else if(h.t<0){h.state='investigate';h.t=4;}}
    let goal=h.target;
    if(h.state==='patrol'){const pt=cfg.points[h.i%cfg.points.length];goal={x:pt[0],z:pt[1]};if(Math.hypot(p.x-goal.x,p.z-goal.z)<.8)h.i++;}
    else if(h.state==='investigate'&&goal&&Math.hypot(p.x-goal.x,p.z-goal.z)<1.2){h.t-=dt;m.rotation.y+=dt*1.6;goal=null;if(h.t<0){h.state='patrol';h.sawHide=false;}}
    const sp=({patrol:1.3,investigate:2,chase:cfg.speed||3.9}[h.state])*(.75+hard*.25);
    m.userData.angry=h.state==='chase'?1:h.state==='investigate'?.4:0;eye.intensity=h.state==='chase'?1.8:.6;
    if(goal){if((h.think-=dt)<0||!h.next||Math.hypot(p.x-h.next.x,p.z-h.next.z)<.2){h.think=.3;h.next=los(p.x,p.z,goal.x,goal.z)?goal:route(p,goal,cfg.area)||goal;}
      const dx=h.next.x-p.x,dz=h.next.z-p.z,l=Math.hypot(dx,dz);if(l>.05){const s=Math.min(l,sp*dt);p.x+=dx/l*s;p.z+=dz/l*s;
        let a=Math.atan2(dx,dz)-m.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));m.rotation.y+=a*Math.min(1,dt*8);
        if((h.step-=dt)<0){h.step=h.state==='chase'?.28:.55;wetClick(Math.max(0,.6-d*.035));}}}
    if(!G.hidden&&d<1.25){scare(m);hurt(100);die('It caught you.');}
    if(G.hidden&&h.sawHide&&Math.hypot(p.x-G.hidden.ox,p.z-G.hidden.oz)<1.1){unhide();scare(m);die('It saw you hide.');}
    if(G.hidden&&!h.sawHide&&d<2.4){h.near=(h.near||0)+dt;if(!MECH.holding&&h.near>1.2){unhide();scare(m);die('It heard you breathing.');}}else h.near=0;
  });
  return h;
}

/* ---------- hiding places ---------- */
function locker(x,z,ry){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;S.scene.add(g);
  const mat=pbr('cracked_concrete_wall',.5,1,{color:0x4a5a52,metalness:.55});mat.roughness=.6;
  const add=(w,h,d,px,py,pz,ma=mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),ma);m.position.set(px,py,pz);m.castShadow=m.receiveShadow=true;g.add(m);};
  add(.9,2.1,.05,0,1.05,-.34);add(.05,2.1,.7,-.45,1.05,0);add(.05,2.1,.7,.45,1.05,0);add(.95,.06,.74,0,2.12,0);add(.86,2.02,.04,0,1.04,.34);
  const dark=M(0x050505);for(let i=0;i<6;i++)add(.5,.028,.02,0,1.5+i*.065,.365,dark);add(.04,.18,.05,.3,1.05,.38,M(0x9a9488,{metalness:.9,roughness:.3}));
  solidAt(x,z,.45,.45);
  const fx=x+Math.sin(ry)*.95,fz=z+Math.cos(ry)*.95;
  const u=use(fx,fz,'[E] Hide in the locker',()=>{if(G.hidden)return unhide();hide(u,g,x,z,fx,fz,ry,1.55);},1.5);
}
function hideBed(x,z){
  prop('old_bed_frame',x,z,0,2.1);solidAt(x,z,.55,1.05);
  const sheet=new THREE.Mesh(new THREE.BoxGeometry(1,.1,1.9),M(0x6a6458));sheet.position.set(x,.62,z);S.scene.add(sheet);
  const u=use(x+1.1,z,'[E] Hide under the bed',()=>{if(G.hidden)return unhide();hide(u,null,x,z,x+1.1,z,Math.PI/2,.35);},1.6);
}
function hide(u,g,x,z,ox,oz,ry,eyeY){
  const h=S.hunter;if(h){h.sawHide=h.state==='chase'&&los(h.m.position.x,h.m.position.z,ox,oz);if(!h.sawHide&&h.state==='chase'){h.state='investigate';h.target={x:ox,z:oz};h.t=3;}}
  G.hidden={u,g,x,z,ox,oz,eyeY};if(g)g.visible=false;player.yaw=ry+Math.PI;player.pitch=0;player.light=false;
  u.x=x;u.z=z;u.label='[E] Climb out';$('slits').style.display='block';play1('mstep2',.5,.6);
}
function unhide(){const h=G.hidden;if(!h)return;camera.position.x=h.ox;camera.position.z=h.oz;if(h.g)h.g.visible=true;h.u.x=h.ox;h.u.z=h.oz;h.u.label=h.g?'[E] Hide in the locker':'[E] Hide under the bed';G.hidden=null;$('slits').style.display='none';}
el('slits','','').style.background='repeating-linear-gradient(to bottom,#000 0 9vh,transparent 9vh 13vh)';
$('slits').style.opacity=.88;

/* ---------- jump scares ---------- */
function scare(src){
  const m=creature(1);const d=camera.getWorldDirection(new THREE.Vector3());d.y=0;d.normalize();
  m.position.set(camera.position.x+d.x*.95,camera.position.y-2.62,camera.position.z+d.z*.95);m.rotation.y=Math.atan2(-d.x,-d.z);m.userData.angry=1;
  const l=new THREE.PointLight(0xff8060,2.5,4,2);l.position.set(camera.position.x+d.x*.3,camera.position.y-.2,camera.position.z+d.z*.3);S.scene.add(l);
  play1('scream',1,1.1);growl(1);S.shake=.12;const scene=S.scene;
  setTimeout(()=>{scene.remove(m,l);},550);
}
function scareAt(test){let done=false;S.tick.push(()=>{if(!done&&!G.hidden&&test(camera.position)){done=true;scare();MECH.sanity=Math.max(0,MECH.sanity-15);}});}

/* ---------- panels: notes, journal, keypad ---------- */
const panel=el('panel','panel');
function openPanel(html){G.panel=true;panel.innerHTML=html;panel.style.display='block';running=false;document.exitPointerLock&&document.exitPointerLock();for(const k in keys)keys[k]=false;locked=false;}
function closePanel(){if(!G.panel)return;G.panel=null;panel.style.display='none';running=true;}
function note(x,z,id,title,text,y=0){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.26,.34),new THREE.MeshStandardMaterial({color:0xd8cfb4,emissive:0x5a5238,roughness:.9,side:THREE.DoubleSide}));
  m.rotation.set(-Math.PI/2,0,R(-.5,.5));m.position.set(x,y+.04,z);S.scene.add(m);
  use(x,z,'[E] Read: '+title,function(){JOURNAL[id]=[title,text];store.set('journal',JOURNAL);play1('mstep3',.4,2.2);
    openPanel(`<h3>${title}</h3><p>${text}</p><button onclick="closePanel()">Close</button>`);speak(text);},1.7);
}
function journal(){
  const list=Object.values(JOURNAL).map(([t,x])=>`<p><b>${t}</b><br>${x}</p>`).join('')||'<p>No notes yet.</p>';
  openPanel(`<h3>Journal: ${Object.keys(JOURNAL).length} of ${NOTE_TOTAL}</h3><p>Fuses ${S.fuses||0} · Film ${G.film} · Flares ${MECH.flares}${S.codeA?'<br>Code, first half: '+S.codeA:''}${S.codeB?'<br>Code, second half: '+S.codeB:''}</p>${list}<button onclick="closePanel()">Close</button>`);
}
function keypad(code,done){
  let typed='';openPanel(`<h3>Keypad</h3><h2 id="kp">----</h2><div id="kb"></div><button onclick="closePanel()">Back</button>`);
  for(let i=1;i<=10;i++){const b=document.createElement('button');b.textContent=i%10;b.style.width='64px';b.onclick=()=>{typed+=i%10;tone(500+i*40,.08,'square',.08);$('kp').textContent=(typed+'----').slice(0,4);
    if(typed.length===4){if(typed===code){closePanel();done();}else{typed='';tone(110,.4,'sawtooth',.2);$('kp').textContent='WRONG';}}};$('kb').appendChild(b);if(i%3===0)$('kb').appendChild(document.createElement('br'));}
}

/* ---------- camera flash, night vision, scanner ---------- */
function photo(){
  if(!S||S.dead||G.hidden)return;if(G.film<1){say('','The camera is out of film.',2);return;}G.film--;
  const l=new THREE.PointLight(0xffffff,9,18,2);l.position.copy(camera.position);S.scene.add(l);const sc=S.scene;setTimeout(()=>sc.remove(l),130);
  tone(2400,.08,'square',.12);noise(.12,4000,.3,'highpass');
  let hit=false;for(const k of S.creatures){if(!k.parent)continue;const d=Math.hypot(k.position.x-camera.position.x,k.position.z-camera.position.z);if(d<12&&looking(k,1.7,.8))hit=true;}
  if(hit){growl(1);if(S.hunter&&looking(S.hunter.m,1.7,.8)){S.hunter.stun=4;S.hunter.state='investigate';S.hunter.t=1;}S.stunT=3;say('','The flash freezes it.',2);}
}
const fxMat=fxScene.children[0].material;FX.nv={value:0};
fxMat.fragmentShader=fxMat.fragmentShader.replace('uniform float time,','uniform float nv,time,').replace('gl_FragColor=vec4(col,1.);','float gl=dot(col,vec3(.3,.6,.1));col=mix(col,vec3(.08,1.,.3)*pow(gl,.55)*1.25+(h(v*(time+3.))-.5)*.12,nv);\n gl_FragColor=vec4(col,1.);');
fxMat.needsUpdate=true;
let nvLight=null;
function toggleNV(){if(!G.nv&&MECH.battery<=0)return;G.nv=!G.nv;tone(G.nv?600:300,.2,'sine',.1,G.nv?1400:120);}

/* ---------- hands ---------- */
let hands=null,reach=0;
function makeHands(){
  const skin=new THREE.MeshStandardMaterial({color:0x8a5a42,roughness:.6}),cloth=pbr('cracked_concrete_wall',.4,.4,{color:0x2a2c24}),g=new THREE.Group();
  for(const s of[1,-1]){const a=new THREE.Group();g.add(a);
    limb(a,cloth,[[s*.34,-.46,-.12],[s*.29,-.34,-.3],[s*.24,-.27,-.4]],[.075,.055,.038],14,14);
    limb(a,skin,[[s*.245,-.275,-.39],[s*.225,-.25,-.43],[s*.21,-.235,-.47]],[.031,.042,.033],8,12);
    for(let f=0;f<4;f++){const y=-.215-f*.022;limb(a,skin,[[s*.228,y,-.455],[s*.2,y+.006,-.495],[s*.17,y,-.48]],[.0125,.0105,.008],10,8);}
    limb(a,skin,[[s*.215,-.262,-.41],[s*.175,-.215,-.435],[s*.165,-.2,-.47]],[.017,.012,.009],8,8);
    a.userData.side=s;}
  g.traverse(o=>{if(o.isMesh)o.castShadow=false;});S.scene.add(g);return g;
}

/* ---------- voices and microphone ---------- */
let lastSub='';
function speak(text,who){if(!OPT.voice||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(text.replace(/\*/g,''));u.lang='en-US';u.volume=OPT.vol;
  u.rate=who&&/ENTITY/.test(who)?.7:.95;u.pitch=who&&/ENTITY|FOG/.test(who)?.3:.9;try{speechSynthesis.cancel();speechSynthesis.speak(u);}catch(e){}}
let micOn=false,analyser=null,micStream=null,micSource=null;
function stopMic(){
  if(micStream){micStream.getTracks().forEach(track=>track.stop());micStream=null;}
  if(micSource){micSource.disconnect();micSource=null;}
  analyser=null;micOn=false;G.mic=0;
}
function startMic(){
  if(micOn||!OPT.mic||!AC)return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){OPT.mic=false;return;}
  micOn=true;
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
    .then(s=>{
      // Permission may resolve after the player has left gameplay or disabled the feature.
      if(!OPT.mic||!running){s.getTracks().forEach(track=>track.stop());micOn=false;return;}
      micStream=s;analyser=AC.createAnalyser();analyser.fftSize=512;
      micSource=AC.createMediaStreamSource(s);micSource.connect(analyser);
      s.getAudioTracks().forEach(track=>track.addEventListener('ended',stopMic,{once:true}));
    })
    .catch(()=>{OPT.mic=false;micOn=false;say('','The microphone is not available here.',3);});
}
addEventListener('pagehide',stopMic);
const micData=new Uint8Array(512);
function micLevel(){if(!analyser||!OPT.mic)return 0;analyser.getByteTimeDomainData(micData);let s=0;for(const v of micData)s+=((v-128)/128)**2;return Math.sqrt(s/512);}

/* ---------- new chapters ---------- */
function room(x0,x1,z0,z1,h,wall,floor){
  const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
  box(w,.2,d,floor,cx,-.1,cz);box(w,.2,d,wall,cx,h,cz);box(.4,h,d,wall,x0,h/2,cz,true);box(.4,h,d,wall,x1,h/2,cz,true);box(w,h,.4,wall,cx,h/2,z0,true);box(w,h,.4,wall,cx,h/2,z1,true);
  S.bounds=(x,z)=>x>x0+.5&&x<x1-.5&&z>z0+.5&&z<z1-.5;
}
function lampRow(z0,z1,step_,color,int){for(let z=z0;z>z1;z-=step_){prop('mounted_fluorescent_lights',0,z,0,1.8,3.35);const l=light(color,int,11,0,3,z);S.tick.push(()=>{l.intensity=Math.random()<.02?int*.15:int;});}}
/* 7: archive — fuses, a split code, lockers */
SCENES.push(function(){
  const sc=S.scene;sc.background=new THREE.Color(0x030303);sc.fog=new THREE.FogExp2(0x070605,.05);sc.add(new THREE.AmbientLight(0x4a4648,.85));
  room(-12,12,-34,6,3.6,pbr('concrete_wall_007',6,1.4,{color:0x9a948a}),pbr('asphalt_04',8,12,{color:0x6a6660}));
  lampRow(0,-32,9,0xffe0b0,.9);
  for(const z of[-4,-11,-18,-25])for(const x of[-8,-4,4,8]){for(const k of[-1.1,1.1])prop('Shelf_01',x,z+k,Math.PI/2,2.3);solidAt(x,z,.45,2.2);
    for(let j=0;j<4;j++)prop('wooden_crate_02',x+R(-.1,.1),z+R(-1.8,1.8),R(0,6),.4,.5+(j%3)*.55);}
  const code=String(1000+Math.floor(Math.random()*9000));S.code=code;S.fuses=0;let powered=false;
  const fuse=(x,z)=>{const g=new THREE.Group();g.position.set(x,.1,z);sc.add(g);
    mesh(new THREE.CylinderGeometry(.06,.06,.22,16),M(0xd8d0c0,{emissive:0x806020}),0,0,0,g).rotation.z=Math.PI/2;
    for(const s of[-.12,.12])mesh(new THREE.CylinderGeometry(.068,.068,.05,16),M(0xb08a40,{metalness:.9,roughness:.3}),s,0,0,g).rotation.z=Math.PI/2;
    const u=use(x,z,'[E] Take the fuse',()=>{u.on=false;g.visible=false;S.fuses++;play1('mstep1',.7,1.6);say('','Fuse '+S.fuses+' of 3.',2);},1.6);};
  fuse(-10.5,-30);fuse(10.5,-18);fuse(-6,-2);
  note(6,-31,'a','Torn memo (1)','The vault keypad was changed after the eclipse. I wrote the first half here so I would not forget: '+code.slice(0,2)+'.');
  note(-10.5,-12,'b','Torn memo (2)','If you are reading this, the second half is '+code.slice(2)+'. Do not let it see which way you run.');
  S.uses[S.uses.length-2].fn=(f=>function(){S.codeA=code.slice(0,2);f.call(this);})(S.uses[S.uses.length-2].fn);
  S.uses[S.uses.length-1].fn=(f=>function(){S.codeB=code.slice(2);f.call(this);})(S.uses[S.uses.length-1].fn);
  note(2,2,'c','Archivist, day 1','The ring appeared at 4:12. Every radio in the building said the same word at once. Nobody agrees what the word was.');
  prop('power_box_01',11.5,-28,-Math.PI/2,1.3,.8);
  const fb=use(11,-28,'[E] Fit the fuses',()=>{if(S.fuses<3){say('','I need three fuses. I have '+S.fuses+'.',3);return;}fb.on=false;powered=true;play1('siren',.4);say('','Power is back. The exit keypad is lit.',3);objective('Enter the code at the north door');},1.9);
  prop('rollershutter_door',0,-33.7,0,3);const led=mesh(new THREE.SphereGeometry(.07),Glow(0xff2010),1.9,1.4,-33.7);
  use(1.6,-32.8,'[E] Use the keypad',()=>{if(!powered){say('','The keypad is dead. It needs power.',3);return;}keypad(code,()=>{play1('elevator',.6);go(2);});},2);
  S.tick.push(()=>led.material.color.set(powered?0x30ff60:0xff2010));
  locker(-11.3,-22,Math.PI/2);locker(11.3,-8,-Math.PI/2);locker(-2,-33.2,0);locker(6.5,5.2,Math.PI);
  hunter({points:[[0,-28],[-6,-30],[-6,-8],[0,-7],[6,-15],[10,-30],[2,-22]],area:[-11.5,11.5,-33.5,5.5],delay:12});
  scareAt(c=>c.z<-20&&Math.abs(c.x)<2);
  place(0,3.5,0);objective('Find 3 fuses, restore power, and open the north door');setAmbient(.14,120);
  say('','Records Archive. Something is walking between the shelves.',4);say('','Crouch to stay quiet. Hide if it comes near.',4);
});
/* 8: metro — survivor choice, generator, chase */
SCENES.push(function(){
  const sc=S.scene;sc.background=new THREE.Color(0x030202);sc.fog=new THREE.FogExp2(0x0a0605,.04);sc.add(new THREE.HemisphereLight(0x705850,0x181010,.9));
  room(-7,7,-112,6,5,pbr('concrete_wall_007',20,1.6,{color:0x8a807a}),pbr('road_damaged',5,40,{color:0x6a6460,roughness:.7}));
  for(const x of[-5.6,-4.4])box(.09,.14,116,M(0x6a5a50,{metalness:.9,roughness:.4}),x,.07,-53);
  for(let z=-6;z>-108;z-=10){box(.6,5,.6,pbr('concrete_wall_007',.4,2,{color:0x9a928a}),3,2.5,z,true);const l=light(0xff5a30,.8,12,0,4,z);S.tick.push((dt,t)=>{l.intensity=S.chase?1.2+Math.sin(t*9)*1:Math.random()<.03?.1:.8;});prop('industrial_wall_lamp',6.7,z-4,-Math.PI/2,.55,2.8);}
  const hull=pbr('cracked_concrete_wall',.4,.4,{color:0x7a8088,metalness:.5}),glass=M(0x05070a,{metalness:.9,roughness:.1});
  for(const z of[-20,-52,-84]){box(2.4,2.5,13,hull,-5,1.75,z,true);for(let k=-5;k<=5;k+=2.5){box(.05,.9,1.6,glass,-3.77,2.2,z+k);}box(2.6,.25,13.2,hull,-5,3.1,z);for(const k of[-4.5,4.5])mesh(new THREE.CylinderGeometry(.45,.45,2.6,20),M(0x14100e,{metalness:.7}),-5,.45,z+k).rotation.z=Math.PI/2;}
  for(const[x,z]of[[1,-30],[-1,-61],[4.5,-74],[0,-95]]){rubble(x,z,1.2,24);solidAt(x,z,.7,.7);}
  for(let z=-12;z>-100;z-=17){prop('trashbag',R(4.5,6),z,R(0,6),.8);prop('old_tyre',R(-2,1),z-6,R(0,6),.65);}
  locker(6.4,-18,-Math.PI/2);locker(6.4,-46,-Math.PI/2);locker(6.4,-66,-Math.PI/2);hideBed(5,-34);
  note(5.5,-10,'d','Platform note','The trains stopped with the doors shut. We could hear people knocking for two days. Then we heard them knocking from the outside.');
  note(-1.5,-70,'e','Driver log','It follows sound first, light second. It does not understand a door closed in front of it unless it watched you close it.');
  // trapped survivor
  const cage=box(.2,2.4,2,M(0x3a3430,{metalness:.8}),5.4,1.2,-56,true);box(1.4,2.4,.2,M(0x3a3430,{metalness:.8}),6.1,1.2,-55,true);box(1.4,2.4,.2,M(0x3a3430,{metalness:.8}),6.1,1.2,-57,true);
  G.helped=false;store.set('helped',false);
  const sv=use(4.8,-56,'[E] Force the door and free the survivor (costs 1 flare)',()=>{if(MECH.flares<1){say('','I need a flare to burn the lock.',3);return;}MECH.flares--;sv.on=false;cage.visible=false;cage.userData.col.on=false;G.helped=true;store.set('helped',true);play1('rock',.8);
    say('MIRA','Thank you. Take this. I have no more use for it.',4);G.film+=4;MECH.battery=100;},1.8);
  S.tick.push(()=>{if(!S.saidMira&&camera.position.z<-48){S.saidMira=true;say('MIRA','Is someone there? The lock is jammed. Please.',4);}});
  prop('portable_generator',-1,-90,.4,1.4);solidAt(-1,-90,.6,.7);
  const gate=box(5,4.6,.5,pbr('cracked_concrete_wall',2,2,{color:0x5a5450,metalness:.6}),0,2.3,-108,true);box(4.6,5,.5,hull,-4.8,2.5,-108,true);box(4.6,5,.5,hull,4.8,2.5,-108,true);
  let open=false;
  const gen=use(.2,-89,'[E] Start the generator',()=>{gen.on=false;open=true;S.chase=true;play1('siren',.8);play1('rumble',1);
    objective('RUN! Reach the gate behind you, at the start of the platform');exit.on=true;
    if(S.hunter){S.scene.remove(S.hunter.m);S.hunter.m.position.y=-99;S.hunter.stun=1e9;}
    const b=creature(1.45);b.position.set(0,0,-104);b.userData.angry=1;S.brute=b;},2);
  S.tick.push((dt,t)=>{const b=S.brute;if(!b||S.dead||S.leaving)return;const c=camera.position,p=b.position;if(S.stunT>0){S.stunT-=dt;return;}
    const next=los(p.x,p.z,c.x,c.z)?c:route(p,c,[-6.5,6.5,-111,5.5])||c,dx=next.x-p.x,dz=next.z-p.z,l=Math.hypot(dx,dz)||1,sp=(4.1+OPT.diff*.6)*dt;
    p.x+=dx/l*sp;p.z+=dz/l*sp;b.rotation.y=Math.atan2(dx,dz);S.shake=.012+Math.max(0,8-Math.hypot(c.x-p.x,c.z-p.z))*.004;
    if((S.stomp=(S.stomp||0)-dt)<0){S.stomp=.3;play1('rock',.35,.5);}
    if(Math.hypot(c.x-p.x,c.z-p.z)<1.5){scare();die('It ran you down.');}});
  prop('rollershutter_door',0,5.6,Math.PI,3.4);
  const exit=use(0,4.6,'[E] Slam through the gate',()=>go(3),2.6);exit.on=false;
  hunter({points:[[1,-40],[1,-80],[5,-60],[1,-25],[-1,-72]],area:[-6.5,6.5,-111,5.5],delay:10});
  scareAt(c=>c.z<-40&&c.x>1);
  place(0,3,0);objective('Cross the metro and start the generator at the far end');setAmbient(.2,160);
  say('','Line 9. The last train never left.',4);
});
/* 9: the looping corridor */
SCENES.push(function(){
  const sc=S.scene;sc.background=new THREE.Color(0);sc.fog=new THREE.FogExp2(0x0c0a08,.035);sc.add(new THREE.AmbientLight(0x6a6258,.95));
  room(-2.2,2.2,-30,5,3.4,pbr('concrete_wall_007',7,1,{color:0xc0b8a8}),pbr('asphalt_04',2,14,{color:0x8a847a}));
  S.bounds=(x,z)=>x>-1.7&&x<1.7&&z>-28&&z<4.4;
  const lamps=[-3,-12,-21].map(z=>{const l=light(0xffe8c0,1,10,0,3,z);const p=prop('mounted_fluorescent_lights',0,z,0,1.8,3.1);return{l,p};});
  const things={tv:prop('Television_01',1.75,-9,-Math.PI/2,.7,.8),chair:prop('SchoolChair_01',-1.6,-15,1.5,.95),box:prop('utility_box_01',1.9,-20,-Math.PI/2,.9,1),crate:prop('wooden_crate_02',-1.65,-6,.4,.75)};
  prop('metal_office_desk',1.8,-9,-Math.PI/2,1.4);
  const doors=[-5,-13,-21].map(z=>box(.08,2.4,1.2,M(0x4a3424,{roughness:.6}),-2,1.2,z));
  const posters=[-9,-17,-25].map(z=>{const p=box(.03,.9,.7,M(0xc8bca0),-1.98,1.7,z);return p;});
  const extra=new THREE.Group();sc.add(extra);let cur=null,streak=0,last=-1;const GOAL=5;
  const sign=()=>objective(`Walk on if all is normal. Turn back if something is wrong. ${streak} of ${GOAL}`);
  const eyeM=Glow(0xff2a10);
  const ANOMALY=[
    ()=>{things.chair&&(things.chair.rotation.z=Math.PI,things.chair.position.y=3.3);},
    ()=>{const f=creature(1);S.creatures.pop();extra.add(f);f.position.set(1.2,0,-24);},
    ()=>{lamps[1].l.color.set(0xff1000);},
    ()=>{doors[1].position.x=-1.3;doors[1].rotation.y=.9;},
    ()=>{for(const z of[-9,-17,-25])for(const k of[-.14,.14])mesh(new THREE.SphereGeometry(.04),eyeM,-1.93,1.82,z+k,extra);},
    ()=>{things.tv&&(things.tv.scale.multiplyScalar(2.1));},
    ()=>{for(let i=0;i<14;i++){const m=mesh(new THREE.CircleGeometry(.13,12),M(0x050202,{roughness:.1,metalness:.6}),R(-.5,.5),.02,-3-i*1.7,extra);m.rotation.x=-Math.PI/2;m.scale.set(.6,1.4,1);}},
    ()=>{if(lamps[2].p)lamps[2].p.visible=false;lamps[2].l.intensity=0;},
    ()=>{for(let i=0;i<30;i++){const m=mesh(new THREE.BoxGeometry(.01,.03,R(.3,.9)),Glow(0x6a0804),1.98,R(.8,2.6),R(-24,-2),extra);m.rotation.x=R(-.6,.6);}},
    ()=>{if(things.crate){things.crate.position.x=0;things.crate.position.z=-11;}}];
  const home=()=>{const o={};for(const k in things)if(things[k])o[k]=[things[k].position.clone(),things[k].rotation.clone(),things[k].scale.clone()];return o;},base=home();
  const reset=()=>{for(const k in base){things[k].position.copy(base[k][0]);things[k].rotation.copy(base[k][1]);things[k].scale.copy(base[k][2]);}
    extra.clear();doors[1].position.x=-2;doors[1].rotation.y=0;lamps[1].l.color.set(0xffe8c0);lamps[2].l.intensity=1;if(lamps[2].p)lamps[2].p.visible=true;};
  const next=(first)=>{reset();cur=null;if(!first&&Math.random()<.6){let i;do{i=Math.floor(Math.random()*ANOMALY.length);}while(i===last);last=i;cur=i;ANOMALY[i]();}S.anomaly=cur;};
  const judge=back=>{const right=back===(cur!==null);streak=right?streak+1:0;tone(right?700:120,.5,right?'sine':'sawtooth',.15);
    if(streak>=GOAL){say('','The corridor finally ends.',3);go(4);return;}
    if(!right){scare();say('','Wrong. The count starts again.',3);}
    camera.position.set(0,1.65,2);player.yaw=0;next(false);sign();};
  S.judge=judge;
  S.tick.push(()=>{if(S.leaving)return;if(camera.position.z<-27)judge(false);else if(camera.position.z>3.9)judge(true);});
  note(1.4,1,'f','Scratched wall','The corridor keeps what it likes and changes one thing. Look first. If it is wrong, go back the way you came.');
  place(0,2,0);next(true);sign();setAmbient(.1,90);
  say('','This corridor has no end. Learn what is normal.',4);say('','Walk forward if nothing changed. Turn back if something did.',5);
});
PICKUPS.push([[10,-4,'cell'],[-10,-33,'flare']],[[2,-14,'cell'],[-2,-44,'flare'],[2,-78,'cell']],[]);
SCENE_MUSIC.push('m_corridor','m_bridge','m_station');
const NOTE_TOTAL=8;

/* ---------- order of the story ---------- */
const ORDER=[0,1,6,2,7,3,8,4,5],LABELS={0:'Monitoring Station',1:'Corridor B',6:'Records Archive',2:'Ruined Metropolis',7:'Metro Line 9',3:'Sinkhole Bridge',8:'The Endless Corridor',4:'Bunker 09',5:'The Core'};
ORDER.forEach((id,n)=>NAMES[id]=(n+1)+' · '+LABELS[id]);
const baseGo=go;
go=function(i){const from=S.index,n=ORDER.indexOf(from);if(n>=0&&n<ORDER.length-1)i=ORDER[n+1];baseGo(i);};
$('chapters').innerHTML='';ORDER.forEach(id=>{const b=document.createElement('button');b.textContent=NAMES[id];b.onclick=()=>play(id);$('chapters').appendChild(b);});
saved=store.get('scene',0);if(!SCENES[saved])saved=0;if(saved){$('resume').style.display='';$('resume').textContent='Continue: '+NAMES[saved];}

/* extra content for the original chapters */
const EXTRA={
  0:()=>{note(3.4,1.5,'g','Shift report','Sector 4 has not answered since 04:12. If the dispatcher calls, do not trust the voice until it says your name.');},
  2:()=>{hunter({points:[[6,-60],[-6,-85],[7,-100],[-6,-40],[2,-70]],area:[-11,11,-118,-8],delay:14,speed:3.7});locker(-11,-26,Math.PI/2);locker(11,-62,-Math.PI/2);locker(-11,-96,Math.PI/2);scareAt(c=>c.z<-74);},
  4:()=>{locker(-4.4,-9,Math.PI/2);hideBed(-3.9,-30);note(1,-6,'h','Last page','The entity is not an invader. It is what answered when we broadcast into the eclipse. Tell them it was our own signal. Tell them we called it.');
    scareAt(c=>c.z<-24);},
};
const baseLoadScene=load;
load=function(i){
  G.hidden=null;G.nv=false;G.film=Math.max(G.film,4);G.panel=null;panel.style.display='none';$('slits').style.display='none';
  baseLoadScene(i);if(EXTRA[i])EXTRA[i]();
  if(i===5&&Object.keys(JOURNAL).length>=NOTE_TOTAL){say('','You have the whole story. At the terminal, press [R] to broadcast the truth.',6);S.terminal.label='[E] CONTAINMENT   [F] OPEN THE VAULT   [R] BROADCAST THE TRUTH';}
  shadows();hands=makeHands();nvLight=new THREE.AmbientLight(0x90ffa0,0);S.scene.add(nvLight);
  const card=$('card');card.textContent=NAMES[i];card.style.opacity=1;clearTimeout(card.t);card.t=setTimeout(()=>card.style.opacity=0,1600);
};
el('card','','');
const baseEnding=ending;
ending=function(n){if(S.leaving)return;baseEnding(n===2?1:n);const mira=G.helped||store.get('helped',false);
  setTimeout(()=>{let t=$('endtext').textContent;if(n===2)t='ENDING: THE TRUTH. You send every note into the sky: we called it here. The voices stop, and listen. Then the ring begins, slowly, to close.';
    $('endtext').textContent=t+(mira?' Far above, Mira lights a flare and waits for others.':' On Line 9, someone is still knocking.')+` Notes found: ${Object.keys(JOURNAL).length} of ${NOTE_TOTAL}.`;},1650);};

/* ---------- input, difficulty, loop ---------- */
const basePress=press;
press=function(code){
  if(G.panel){if(code==='KeyI')closePanel();return;}
  if(!running||!S||S.dead)return basePress(code);
  if(code==='KeyR'&&S.terminal&&S.near===S.terminal&&Object.keys(JOURNAL).length>=NOTE_TOTAL){ending(2);return;}
  if(G.hidden&&code!=='KeyE'&&code!=='Space'&&code!=='KeyM')return;
  if(code==='KeyE'){reach=1;if(G.hidden){unhide();return;}}
  if(code==='KeyV')return photo();if(code==='KeyN')return toggleNV();if(code==='KeyT'){G.scan=!G.scan;tone(900,.1,'sine',.1);return;}if(code==='KeyI')return journal();
  basePress(code);
};
const baseHurt=hurt;hurt=a=>baseHurt(a*[.6,1,1.5][OPT.diff]);
const baseStep=step;
step=function(dt){
  const hx=camera.position.x,hz=camera.position.z;
  if(G.hidden){for(const k of['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'])keys[k]=false;stick.x=stick.y=0;}
  baseStep(dt);
  const c=camera.position,moved=Math.hypot(c.x-hx,c.z-hz)/Math.max(dt,.001);
  if(G.hidden){c.set(G.hidden.x,G.hidden.eyeY,G.hidden.z);S.near=G.hidden.u;const p=$('prompt');p.style.display='block';p.textContent='[E] Climb out · hold Space to stay silent';}
  G.mic=micLevel();if(S.hunter)S.hunter.noise=moved>5?18:moved>2.4?7:moved>.5?2:0;
  if(G.nv){MECH.battery=Math.max(0,MECH.battery-dt*2.2);if(MECH.battery<=0)G.nv=false;}
  FX.nv.value=G.nv?1:0;nvLight.intensity=G.nv?1.3:0;
  // hallucinations when nerve is low
  if(MECH.sanity<55&&(S.hallu=(S.hallu===undefined?3:S.hallu)-dt)<0){S.hallu=R(7,13);const d=camera.getWorldDirection(new THREE.Vector3()),x=c.x+d.x*9+R(-2,2),z=c.z+d.z*9+R(-2,2);
    if(!blocked(x,z)){const f=creature(1);S.creatures.pop();f.position.set(x,0,z);f.rotation.y=Math.atan2(c.x-x,c.z-z);const sc=S.scene;setTimeout(()=>sc.remove(f),900);play1('ghost',.4,R(.6,1.3));}}
  // hands follow the view
  if(hands){reach=Math.max(0,reach-dt*3);const push=Math.sin(reach*Math.PI);hands.position.copy(c);hands.quaternion.copy(camera.quaternion);hands.visible=!G.hidden&&!S.dead;
    const bobY=Math.sin(player.bob)*.008;hands.children.forEach(a=>{const right=a.userData.side===1;a.visible=right?(player.light||reach>0):(G.scan||G.nv);a.position.set(right?0:0,bobY+(right&&!player.light?push*.08:0),right&&!player.light?-push*.2:0);});
    if(held){held.translateX(-.05);held.translateY(-.05);held.translateZ(-.04);}}
  let extra=`FILM     ${G.film}\n`;
  if(G.scan){let near=99;for(const k of S.creatures)if(k.parent&&k.position.y>-5&&k.position.y<3)near=Math.min(near,Math.hypot(k.position.x-c.x,k.position.z-c.z));
    const lv=Math.max(0,Math.min(5,Math.round(6-near/4)));extra+='SCANNER  '+'▮'.repeat(lv)+'▯'.repeat(5-lv)+(near<30?' '+Math.round(near)+'m':'')+'\n';
    if(lv&&(S.beep=(S.beep||0)-dt)<0){S.beep=1.2-lv*.2;tone(700+lv*180,.06,'square',.06);}}
  if(S.hunter&&S.hunter.state==='chase'&&!S.chase)extra+='IT SEES YOU\n';
  if(G.nv)extra+='NIGHT VISION\n';
  $('stat').textContent+='\n'+extra;
  const sub=$('sub').textContent;if(sub!==lastSub){lastSub=sub;const i=sub.indexOf(': ');if(i>0)speak(sub.slice(i+2),sub.slice(0,i));}
};
const baseTurn=turn;turn=(dx,dy,s)=>baseTurn(dx,dy,s*OPT.sens);
const basePlay=play;play=i=>{basePlay(i);applyOpt();startMic();};
const baseMenu=menu;menu=()=>{stopMic();baseMenu();};
function applyOpt(){renderer.toneMappingExposure=+OPT.bright;if(master)master.gain.value=+OPT.vol;store.set('opt',OPT);}

/* ---------- settings menu, touch buttons, key help ---------- */
const setEl=el('set','panel',`<h3>Settings</h3>
<label>Difficulty<select id="o-diff"><option value="0">Story</option><option value="1">Normal</option><option value="2">Nightmare</option></select></label>
<label>Brightness<input id="o-bright" type="range" min="0.7" max="1.8" step="0.05"></label>
<label>Volume<input id="o-vol" type="range" min="0" max="1" step="0.05"></label>
<label>Mouse speed<input id="o-sens" type="range" min="0.3" max="2.5" step="0.1"></label>
<label>Computer voices<input id="o-voice" type="checkbox"></label>
<label>Microphone: it can hear you<input id="o-mic" type="checkbox"></label>
<button id="o-done">Done</button>`);
for(const k of['diff','bright','vol','sens','voice','mic']){const i=$('o-'+k),b=i.type==='checkbox';b?i.checked=OPT[k]:i.value=OPT[k];i.oninput=()=>{OPT[k]=b?i.checked:+i.value;if(k==='mic'){if(OPT.mic&&running)startMic();else if(!OPT.mic)stopMic();}applyOpt();};}
$('o-done').onclick=()=>setEl.style.display='none';
const sb=document.createElement('button');sb.textContent='Settings';sb.onclick=()=>setEl.style.display='block';$('resume').after(sb);
$('keys').textContent='WASD move · Mouse look · E use/hide · F light · V camera · N night vision · T scanner · I journal · G flare · Shift sprint · C crouch · Space hold breath · Q filter · M music · Esc menu';
for(const[k,t,r,b]of[['KeyV','CAM',148,110],['KeyN','NV',148,180],['KeyT','SCAN',212,40],['KeyI','LOG',212,110]]){const n=document.createElement('button');n.className='tb';n.textContent=t;n.style.right=r+'px';n.style.bottom=b+'px';n.onpointerdown=e=>{e.preventDefault();press(k);};$('touch').appendChild(n);}
window.__f={G,OPT,JOURNAL,ORDER,closePanel,photo,los,route};
