import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas=document.querySelector('#game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9ab0a8);scene.fog=new THREE.FogExp2(0x9ab0a8,.007);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,700);

const hemi=new THREE.HemisphereLight(0xc9d8d4,0x50604a,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe7bd,3.2);sun.position.set(-90,130,60);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-120;sun.shadow.camera.right=120;sun.shadow.camera.top=120;sun.shadow.camera.bottom=-120;scene.add(sun);

const mat=(c,r=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(520,520),mat(0x6f8061));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
// rivers
for(let i=-2;i<=2;i++){const river=new THREE.Mesh(new THREE.PlaneGeometry(18,520),new THREE.MeshStandardMaterial({color:0x557f82,roughness:.25,metalness:.15,transparent:true,opacity:.9}));river.position.set(-145+i*3, .06,0);river.rotation.x=-Math.PI/2;scene.add(river)}
// roads
const road=new THREE.Mesh(new THREE.PlaneGeometry(24,480),mat(0x8d8268));road.rotation.x=-Math.PI/2;road.position.y=.025;scene.add(road);

function box(w,h,d,c,x,y,z,rough=.8){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,rough));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
function cylinder(rt,rb,h,c,x,y,z){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,8),mat(c));m.position.set(x,y,z);m.castShadow=true;scene.add(m);return m}
// village houses
const houses=[];for(let i=0;i<18;i++){const side=i%2?-1:1;const z=-190+i*23;const x=side*(42+Math.random()*20);const h=8+Math.random()*5;const base=box(18,h,14,0x9a8d71,x,h/2,z);houses.push(base);box(20,.8,16,0x6a4f3a,x,h+.4,z);const roof=new THREE.Mesh(new THREE.ConeGeometry(13,7,4),mat(0x59483a));roof.position.set(x,h+6,z);roof.rotation.y=Math.PI/4;roof.castShadow=true;scene.add(roof)}
// academy / gate
box(38,22,12,0x8d8068,-4,11,-35);box(42,3,16,0x5a4937,-4,23,-35);for(const x of [-20,12])box(7,28,7,0x6c604b,x,14,-35);
for(let i=0;i<2;i++){const gate=box(10,20,10,0x5b4b39,i?18:-26,10,-18);}
// watch tower
for(const x of [-28,-18])box(3,24,3,0x5b4634,x,12,35);box(16,3,16,0x785b40,-23,25,35);
// forest
for(let i=0;i<180;i++){const x=(Math.random()-.5)*430,z=(Math.random()-.5)*430;if(Math.abs(x)<35|| (x>-155&&x<-135))continue;const trunk=cylinder(.6,.9,5+Math.random()*5,0x594332,x,3,z);const crown=new THREE.Mesh(new THREE.ConeGeometry(3+Math.random()*3,10+Math.random()*5,7),mat(Math.random()>.5?0x3e6041:0x2f5138));crown.position.set(x,9,z);crown.castShadow=true;scene.add(crown)}
// distant mountains
for(let i=-4;i<=4;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(38+i%2*8,75,5),mat(0x53615a));m.position.set(i*58,35,-230);scene.add(m)}

function makeNinja(x,z,color=0x26394b){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(1.05,2.6,5,8),mat(color));body.position.y=3.3;body.castShadow=true;g.add(body);for(const lx of [-.45,.45]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.38,1.7,4,6),mat(0x20272a));leg.position.set(lx,1.15,0);leg.castShadow=true;g.add(leg)}const head=new THREE.Mesh(new THREE.SphereGeometry(.82,12,8),mat(0xc69b78));head.position.y=5.7;head.castShadow=true;g.add(head);const band=new THREE.Mesh(new THREE.BoxGeometry(1.8,.45,.95),mat(0x3d4e54));band.position.set(0,5.9,.05);g.add(band);g.position.set(x,0,z);scene.add(g);return g}
const player=makeNinja(0,18,0x314b59);player.userData={name:'Raiken'};
const enemies=[];for(let i=0;i<7;i++)enemies.push(makeNinja(-18+Math.random()*36,-35-Math.random()*100,0x5c3634));
const npcs=[];for(let i=0;i<10;i++)npcs.push(makeNinja(-65+Math.random()*130,-10-Math.random()*80,0x6c704d));

const keys={};let yaw=0,pitch=.15,velocity=new THREE.Vector3(),jumpV=0,grounded=true,selected='katana',health=88,chakra=72,stamina=84,hunger=91;
let missionFound=false,actionTimer=0,rain=false,gameStarted=false;
const clock=new THREE.Clock();
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Digit1')select('katana');if(e.code==='Digit2')select('fire');if(e.code==='Digit3')select('water');if(e.code==='Digit4')select('earth');if(e.code==='Digit5')select('lightning');if(e.key.toLower)if(e.key.toLowerCase==='e')interact();});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('mousedown',e=>{if(e.target===canvas){attack();canvas.requestPointerLock?.()}});
addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){yaw-=e.movementX*.002;pitch=Math.max(-.25,Math.min(.55,pitch-e.movementY*.0012))}});

function select(v){selected=v;document.querySelectorAll('.slot').forEach(s=>s.classList.toggle('active',s.dataset.action===v));log(v==='katana'?'Kunai ready':`${v[0].toUpperCase()+v.slice(1)} jutsu prepared`)}
function log(t){const el=document.query('#actionlog')||document.querySelector('#actionlog');el.textContent=t;clearTimeout(actionTimer);actionTimer=setTimeout(()=>el.textContent='',2200)}
function attack(){if(selected==='katana'){for(const en of enemies){if(en.visible&&en.position.distanceTo(player.position)<7){en.userData.hp=(en.userData.hp||5)-1;if(!en.userData.hp){en.visible=false;health=Math.min(100,health+8);log('Training rogue defeated · +50 XP')} } } }else castJutsu(selected)}
function castJutsu(type){if(chakra<12){log('Not enough chakra');return}chakra-=12;const col={fire:0xff702e,water:0x43aaca,earth:0x9a8051,lightning:0xbfdfff}[type]||0xffffff;const orb=new THREE.Mesh(new THREE.SphereGeometry(1.1,10,8),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.85}));orb.position.copy(player.position).add(new THREE.Vector3(0,3,0));scene.add(orb);orb.userData={life:0,dir:new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)).negate()};effects.push(orb);log(`${type[0].toUpperCase()+type.slice(1)} Style · Jutsu`)}
const effects=[];
function interact(){const scroll=new THREE.Vector3(-5,0,-48);if(player.position.distanceTo(scroll)<10&&!missionFound){missionFound=true;document.querySelector('#questSub').textContent='Report to academy · 1/1';log('Academy courier found · Find the mission board')}else if(missionFound&&player.position.distanceTo(new THREE.Vector3(-4,0,-35))<12){missionFound='done';document.querySelector('.quest-title').textContent='Mission Complete';document.querySelector('#questSub').textContent='Reward: 500 ryō · 120 XP';log('Mission complete · +500 ryō')}}

const keysTouch={};const stick=document.querySelector('#stick'),dot=document.querySelector('#stickDot');let stickVec={x:0,y:0};let tracking=false;
stick.addEventListener('pointerdown',e=>{tracking=true;stick.setPointerCapture(e.pointerId)});stick.addEventListener('pointermove',e=>{if(!tracking)return;const r=stick.getBoundingRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let x=e.clientX-cx,y=e.clientY-cy;const l=Math.hypot(x,y),m=36;if(l>m){x=x/l*m;y=y/l*m}dot.style.transform=`translate(${x}px,${y}px)`;stickVec={x:x/m,y:y/m}});stick.addEventListener('pointerup',()=>{tracking=false;dot.style.transform='';stickVec={x:0,y:0}});
document.querySelector('#jump').addEventListener('pointerdown',()=>{if(grounded){jumpV=8;grounded=false}});document.querySelector('#jutsu').addEventListener('pointerdown',()=>castJutsu('fire'));document.querySelector('#attack').addEventListener('pointerdown',attack);

const panel=document.querySelector('#panel'),panelMain=document.querySelector('#panelMain');
function openPanel(tab='missions'){panel.style.display='flex';document.body.classList.add('panel-open');renderPanel(tab);document.exitPointerLock?.()}
document.querySelectorAll('.menu-btn,.nav-item,#menuTouch').forEach(el=>el.addEventListener('click',()=>openPanel(el.dataset.panel||el.dataset.tab||'missions')));
document.querySelector('.close').addEventListener('click',()=>{panel.style.display='none';document.body.classList.remove('panel-open')});
document.querySelectorAll('.nav-item').forEach(el=>el.addEventListener('click',()=>{document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));el.classList.add('active');renderPanel(el.dataset.tab)}));
function renderPanel(tab){const views={missions:`<h2>Mission Board</h2><div class="card-grid"><div class="card"><h3>The Missing Scroll · D</h3><p>Locate the academy courier near the training grounds.</p></div><div class="card"><h3>River Patrol · C</h3><p>Defend the eastern crossing from rogue activity.</p></div><div class="card"><h3>Wolf in the Pines · B</h3><p>Track unusual chakra signals beyond the northern ridge.</p></div></div>`,inventory:`<h2>Equipment</h2><div class="card-grid"><div class="card"><h3>Village Katana</h3><p>Damage 18 · Balanced</p></div><div class="card"><h3>Throwing Kunai ×12</h3><p>Steel · Light</p></div><div class="card"><h3>Herb Ration</h3><p>Restores hunger and 8 life</p></div></div>`,map:`<h2>World Map</h2><div class="card-grid"><div class="card"><h3>Leaf Basin</h3><p>Your current village · Academy, shops, mission board</p></div><div class="card"><h3>Riverlands</h3><p>Crossing · C-rank patrols</p></div><div class="card"><h3>Cloud Peaks</h3><p>Dangerous highland · Summon territory</p></div><div class="card"><h3>Shadow Marsh</h3><p>Unknown threat · Restricted archive</p></div></div>`,academy:`<h2>Academy</h2><div class="card-grid"><div class="card"><h3>Rank · Genin</h3><p>Training level 12 · 3,420 XP</p></div><div class="card"><h3>Chakra Control</h3><p>Proficiency 58% · Water Style unlocked</p></div><div class="card"><h3>Taijutsu</h3><p>Proficiency 42% · Block and counter available</p></div></div>`};panelMain.innerHTML=views[tab]||views.missions}

document.querySelectorAll('.slot').forEach(s=>s.addEventListener('click',()=>select(s.dataset.action)));
document.querySelector('#enter').addEventListener('click',()=>{document.querySelector('#intro').classList.add('hidden');gameStarted=true;log('Welcome to Leaf Basin')});

function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);
 if(gameStarted){const forward=(keys.KeyW?1:0)-(keys.KeyS?1:0)-stickVec.y;const side=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stickVec.x;const sprint=keys.ShiftLeft||keys.ShiftRight;const speed=sprint?12:7;if(forward||side||Math.abs(stickVec.x)+Math.abs(stickVec.y)>.1){const a= yaw+Math.atan2(side,forward);player.position.x+=Math.sin(a)*speed*dt;player.position.z+=Math.cos(a)*speed*dt;player.rotation.y=a;player.children.forEach((ch,i)=>{if(i>=1&&i<=2)ch.rotation.x=Math.sin(performance.now*.012)*.35})}if(keys.Space&&grounded){jumpV=7;grounded=false}jumpV-=18*dt;player.position.y+=jumpV*dt;if(player.position.y<=0){player.position.y=0;jumpV=0;grounded=true}if(sprint&&forward)stamina=Math.max(0,stamina-7*dt);else stamina=Math.min(100,stamina+4*dt);chakra=Math.min(100,chakra+1.5*dt);hunger=Math.max(0,hunger-.05*dt);}
 for(const en of enemies){if(!en.visible)continue;const d=en.position.distanceTo(player.position);if(d<35){en.lookAt(player.position.x,4,player.position.z);if(d>5)en.position.add(new THREE.Vector3().subVectors(player.position,en.position).normalize().multiplyScalar(dt*1.5));else if(Math.random()<.008)health=Math.max(0,health-2)}}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.userData.life+=dt;e.position.addScaledVector(e.userData.dir,dt*28);e.scale.setScalar(1+e.userData.life*2);e.material.opacity=Math.max(0,.85-e.userData.life*.6);if(e.userData.life>.9){scene.remove(e);effects.splice(i,1)}}
 document.querySelector('#hp').style.width=health+'%';document.querySelector('#chakra').style.width=chakra+'%';document.querySelector('#stamina').style.width=stamina+'%';document.querySelector('#hunger').style.width=hunger+'%';
 const target=new THREE.Vector3(player.position.x-Math.sin(yaw)*18,player.position.y+9+pitch*35,player.position.z-Math.cos(yaw)*18);camera.position.lerp(target,.12);camera.lookAt(player.position.x,player.position.y+4,player.position.z);
 renderer.render(scene,camera)}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
