'use strict';
/* ===== Creepier monsters, staged jump scares, chase music ===== */
let nextKind=null;
const plainCreature=creature;
creature=function(scale=1,color){
  const root=plainCreature(scale,color),kind=nextKind||'ghoul';nextKind=null;
  // gather everything above the neck into a head that can tilt and twitch on its own
  const pivot=new THREE.Vector3(0,2.48,.22),head=new THREE.Group();head.position.copy(pivot);
  for(const o of[...root.children]){let y=o.position.y;if(o.isMesh&&y===0){o.geometry.computeBoundingBox();y=(o.geometry.boundingBox.min.y+o.geometry.boundingBox.max.y)/2;}
    if(y>2.45){o.position.sub(pivot);head.add(o);}}
  root.add(head);
  const at=(m,x,y,z,sx=1,sy=1,sz=1)=>{m.position.set(x,y,z).sub(pivot);m.scale.set(sx,sy,sz);head.add(m);return m;};
  const hole=new THREE.MeshBasicMaterial({color:0x000000}),pupil=new THREE.MeshBasicMaterial({color:kind==='pale'?0xffffff:0xffd0b0,toneMapped:false,fog:false});
  const skin=new THREE.MeshPhysicalMaterial({map:skinTex(),color:kind==='pale'?0xc8c4bc:0x7a6660,roughness:.38,clearcoat:.8});
  for(const s of[-1,1]){
    at(new THREE.Mesh(new THREE.SphereGeometry(.052,14,12),hole),s*.062,2.7,.39,1,1.3,.6);
    at(new THREE.Mesh(new THREE.SphereGeometry(.0055,8,6),pupil),s*.058+(s>0?.008:0),2.69+(s>0?.012:-.006),.452);
    limb(head,skin,[[s*.02,.27,.19],[s*.075,.265,.2],[s*.125,.22,.14]],[.012,.022,.012],8,8); // brow ridge
    for(let i=0;i<3;i++)limb(head,hole,[[s*.05,.17-i*.01,.19],[s*(.06+i*.012),.1-i*.03,.2],[s*(.055+i*.02),.05-i*.04,.17]],[.004,.003,.001],6,4); // black tears
  }
  for(const k of[-1,1])at(new THREE.Mesh(new THREE.SphereGeometry(.008,6,5),hole),k*.014,2.635,.458,.7,1.8,.6);
  // gaping, stretching maw with a ring of uneven teeth
  const maw=new THREE.Group();maw.position.set(0,2.54,.445).sub(pivot);head.add(maw);
  const dark=new THREE.Mesh(new THREE.SphereGeometry(.062,20,16),hole);dark.scale.set(.95,1.45,.45);maw.add(dark);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(.06,.011,8,28),new THREE.MeshPhysicalMaterial({color:0x3a0a0c,roughness:.25,clearcoat:1}));lip.scale.set(.96,1.45,1);lip.position.z=.012;maw.add(lip);
  const fang=new THREE.MeshStandardMaterial({color:0x8a7a5c,roughness:.45});
  for(let i=0;i<30;i++){const q=i/30*Math.PI*2,h=R(.018,.05)*(Math.abs(Math.sin(q))>.7?1.2:.7),x=Math.cos(q)*.052,y=Math.sin(q)*.082,m=new THREE.Mesh(new THREE.ConeGeometry(.0055,h,5),fang);
    m.position.set(x*(1-h*4),y*(1-h*3.5),.026);m.rotation.z=Math.atan2(y*.62,x)+Math.PI/2;maw.add(m);}
  if(kind!=='brute'){const hair=new THREE.MeshStandardMaterial({color:0x050404,roughness:.55,side:THREE.DoubleSide}),n=kind==='pale'?90:28,len=kind==='pale'?1:.55;
    for(let i=0;i<n;i++){const a=R(-Math.PI,Math.PI),front=Math.abs(a)<.8,x=Math.sin(a)*.13,z=Math.cos(a)*.11-.01,d=R(.5,1)*len*(front&&Math.abs(x)<.07?.45:1);
      limb(head,hair,[[x*.5,R(.34,.38),z*.5],[x*1.15,.27,z*1.25+.03],[x*1.25+R(-.03,.03),.27-d*.5,z*1.2+.05],[x*1.2+R(-.06,.06),.27-d,z+R(-.02,.08)]],[.006,.004,.003,.001],10,3);}}
  if(kind==='brute'){const m=root.children.find(o=>o.isMesh&&o.material.isMeshPhysicalMaterial).material;
    for(const s of[-1,1]){limb(root,m,[[s*.15,1.9,.08],[s*.62,2.25,.1],[s*.85,1.7,.45],[s*.72,1.15,.8]],[.08,.055,.04,.02],24,10);
      for(let f=-1;f<=1;f++)limb(root,m,[[s*.72,1.15,.8],[s*(.72+f*.06),1,.95],[s*(.72+f*.08),.82,.9]],[.018,.012,.002],8,5);
      limb(head,skin,[[s*.08,.34,.02],[s*.22,.55,-.05],[s*.2,.7,.1]],[.04,.022,.003],12,8);}}
  root.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  const move=root.userData.anim;let timer=R(1,3),tilt=0,turnTo=0;
  root.userData.anim=(dt,t)=>{move(dt,t);const ang=root.userData.angry||0;
    if((timer-=dt)<0){timer=R(.15,2.6);tilt=Math.random()<.35?R(-.9,.9):R(-.15,.15);turnTo=R(-.4,.4);}
    head.rotation.z+=(tilt-head.rotation.z)*Math.min(1,dt*18);head.rotation.y+=(turnTo*(1-ang)-head.rotation.y)*Math.min(1,dt*12);
    maw.scale.set(1-ang*.05,.55+ang*.75+Math.sin(t*19)*.08*ang,1);head.rotation.x=ang*-.12+Math.sin(t*31)*.02*ang;head.position.x=Math.sin(t*47)*.006*ang;};
  root.userData.kind=kind;return root;
};
/* the hunters get their own faces */
const plainHunter=hunter;hunter=cfg=>{nextKind=S.index===6?'pale':S.index===7?'brute':'ghoul';return plainHunter(cfg);};

/* ---------- jump scares ---------- */
OPT.scares=OPT.scares!==false;
function spawn(kind,x,y,z,ry,life,move){
  nextKind=kind;const m=creature(1);S.creatures.pop();m.position.set(x,y,z);m.rotation.y=ry;m.userData.angry=1;
  const sc=S.scene,st={age:0};S.fx.push(dt=>{st.age+=dt;m.userData.anim(dt,S.t);move&&move(m,st.age);if(st.age>life){sc.remove(m);return false;}return true;});return m;
}
function ahead(dist,side=0){const d=camera.getWorldDirection(new THREE.Vector3());d.y=0;d.normalize();return{x:camera.position.x+d.x*dist-d.z*side,z:camera.position.z+d.z*dist+d.x*side,d,ry:Math.atan2(-d.x,-d.z)};}
/* face lunging straight into the camera */
scare=function(kind){
  if(!S||S.scaring)return;S.scaring=true;
  const k=typeof kind==='string'?kind:(S.hunter&&kind===S.hunter.m?S.hunter.m.userData.kind:['ghoul','pale','brute'][Math.floor(Math.random()*3)]);
  const a=ahead(1.6),scene=S.scene;
  const l=new THREE.PointLight(0xffd0c0,0,3.5,2);scene.add(l);
  spawn(k,a.x,camera.position.y-2.63,a.z,a.ry,.75,(m,t)=>{const d=1.5-Math.min(1,t/.16)*.62+Math.sin(t*70)*.02;
    m.position.set(camera.position.x+a.d.x*d,camera.position.y-2.62+Math.sin(t*53)*.025,camera.position.z+a.d.z*d);
    l.position.set(camera.position.x+a.d.x*.15,camera.position.y-.25,camera.position.z+a.d.z*.15);l.intensity=Math.random()<.2?.4:2.2;S.shake=.09;FX.fear.value=.9;
    if(t>.7){scene.remove(l);S.scaring=false;}});
  play1('scream',1,R(.95,1.25));play1('scream',.7,.6);growl(1);noise(.5,2500,.5,'highpass');tone(1400,.5,'sawtooth',.18,200);
};
const plainDie=die;die=msg=>{if(S.dead||S.dying)return;if(S.scaring){S.dying=true;const s=S;setTimeout(()=>{if(S===s)plainDie(msg);},650);}else plainDie(msg);};
const EVENTS=[
  ()=>{const a=ahead(7,-3.5);if(blocked(a.x,a.z))return false;const e=ahead(7,3.5),dx=(e.x-a.x),dz=(e.z-a.z);
    spawn('ghoul',a.x,0,a.z,Math.atan2(dx,dz),.8,(m,t)=>{m.position.x=a.x+dx*t/.8;m.position.z=a.z+dz*t/.8;});growl(.9);play1('rock',.8,1.4);return true;}, // something sprints across
  ()=>{const a=ahead(3.2);if(blocked(a.x,a.z))return false;const lamp=flash.intensity;player.light=false;noise(.4,300,.6);$('fade').style.transition='none';$('fade').style.opacity=1;
    setTimeout(()=>{$('fade').style.opacity=0;$('fade').style.transition='';spawn('pale',a.x,0,a.z,a.ry,.9);const l=new THREE.PointLight(0xc0d0ff,1.8,6,2);l.position.set(a.x-a.d.x,2.4,a.z-a.d.z);const sc=S.scene;sc.add(l);setTimeout(()=>sc.remove(l),900);play1('scream',.7,.75);play1('ghost',1,1.5);},500);return true;}, // lights out, she is there
  ()=>{const a=ahead(2);if(blocked(a.x,a.z))return false;
    spawn('ghoul',a.x,5.6,a.z,a.ry,1.1,(m,t)=>{m.rotation.z=Math.PI;m.position.y=Math.max(4.35,5.6-t*7)+(t>.8?(t-.8)*5:0);});play1('mstep2',1,.5);growl(1);play1('scream',.5,1.4);return true;}, // drops from above
  ()=>{const a=ahead(-1.6);play1('breath',1,.6);setTimeout(()=>{play1('ghost',.9,.5);say('','Something breathes against your neck.',3);},500);
    if(!blocked(a.x,a.z))spawn('pale',a.x,0,a.z,Math.atan2(a.d.x,a.d.z),6);return true;}, // waiting behind you
];
function staged(dt){
  if(!OPT.scares||G.hidden||G.panel||S.dead||S.leaving||S.chase||(S.hunter&&S.hunter.state==='chase'))return;
  if((S.nextScare-=dt)>0)return;
  const i=S.scareI++%EVENTS.length;S.nextScare=EVENTS[i]()?R(28,48):4;
}
const plainScareAt=scareAt;scareAt=test=>{let done=false;S.tick.push(()=>{if(OPT.scares&&!done&&!G.hidden&&test(camera.position)){done=true;scare();MECH.sanity=Math.max(0,MECH.sanity-15);}});};

/* ---------- hooks, chase music ---------- */
const plainLoadScene=load;
load=function(i){plainLoadScene(i);S.fx=[];S.nextScare=i===0?45:R(14,24);S.scareI=i%EVENTS.length;};
const plainStep=step;
step=function(dt){plainStep(dt);if(!S||!S.fx)return;S.fx=S.fx.filter(f=>f(dt));if(i_ok())staged(dt);
  const chasing=S.chase||(S.hunter&&S.hunter.state==='chase');S.calm=chasing?3:Math.max(0,(S.calm||0)-dt);
  const want=S.calm>0?'m_bridge':S.index===4?track&&track.name:SCENE_MUSIC[S.index];if(want&&(!track||track.name!==want))music(want);
  if(chasing&&(S.beat=(S.beat||0)-dt)<0){S.beat=.42;heartbeat(.7);}};
function i_ok(){return S.index!==1;} /* corridor B keeps its own tension */
const lab=document.createElement('label');lab.innerHTML='Jump scares<input id="o-scares" type="checkbox">';$('o-done').before(lab);
$('o-scares').checked=OPT.scares;$('o-scares').oninput=e=>{OPT.scares=e.target.checked;applyOpt();};
window.__s={EVENTS,spawn,scare,ahead};
Object.assign(window.__t,{press,step,play});
