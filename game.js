// ==== المشهد والكاميرا ====
let scene = new THREE.Scene();
let camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
let renderer = new THREE.WebGLRenderer({canvas:game});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setClearColor(0x87ceeb);

// ضوء
let light = new THREE.DirectionalLight(0xffffff,1);
light.position.set(5,10,5);
scene.add(light);

// الأرض
let ground = new THREE.Mesh(
 new THREE.PlaneGeometry(200,200),
 new THREE.MeshStandardMaterial({color:0x228822})
);
ground.rotation.x = -Math.PI/2;
ground.receiveShadow = true;
scene.add(ground);

// اللاعب
let player = new THREE.Mesh(
 new THREE.BoxGeometry(1,2,1),
 new THREE.MeshStandardMaterial({color:0x00aaff})
);
player.position.y = 1;
player.castShadow = true;
scene.add(player);

// سيارات
let car = new THREE.Mesh(
 new THREE.BoxGeometry(3,1,5),
 new THREE.MeshStandardMaterial({color:0x333333})
);
car.position.set(5,0.5,5);
scene.add(car);
let inCar = false;

// أعداء ومدنيين
let enemies = [], civilians=[];
function spawnEnemy(){let e = new THREE.Mesh(new THREE.BoxGeometry(1,2,1), new THREE.MeshStandardMaterial({color:0xff0000})); e.position.set(Math.random()*20-10,1,Math.random()*20-10); enemies.push(e); scene.add(e);}
function spawnCivilian(){let c = new THREE.Mesh(new THREE.BoxGeometry(1,2,1), new THREE.MeshStandardMaterial({color:0xffffff})); c.position.set(Math.random()*30-15,1,Math.random()*30-15); civilians.push(c); scene.add(c);}
for(let i=0;i<5;i++){spawnEnemy(); spawnCivilian();}

// اقتصاد + صحة + ذخيرة
let money = 0, health = 100, kills = 0, bossKilled = false;
let currentWeapon="pistol", pistolFree=true;
let ammo={pistol:Infinity,ump:60,shotgun:20,sniper:10,rpg:3};

// مناطق
let zones=[
 {name:"حي فقير", x:[-50,0], z:[-50,0], controlled:false},
 {name:"منطقة صناعية", x:[0,50], z:[-50,0], controlled:false},
 {name:"وسط المدينة", x:[-50,0], z:[0,50], controlled:false},
 {name:"حي العصابة", x:[0,50], z:[0,50], controlled:false}
];

// المهام
let mission=0;
let missions=[
 {title:"العودة للحي", desc:"اذهب إلى النقطة الصفراء", goal:()=>player.position.length()<5, reward:50},
 {title:"أول دم", desc:"اقتل 3 أعداء", goal:()=>kills>=3, reward:100},
 {title:"استرجاع السيارة", desc:"اسرق السيارة من العصابة", goal:()=>inCar, reward:150},
 {title:"تصفية الزعيم الصغير", desc:"اقتل زعيم الحي", goal:()=>bossKilled, reward:300}
];

// HUD
function updateHUD(){
 document.getElementById("money").innerText="💰 "+money+"$";
 document.getElementById("weapon").innerText="🔫 "+currentWeapon;
 document.getElementById("ammo").innerText="❤️ "+health;
}
updateHUD();

// حركة اللاعب
function move(dir){
 if(dir=="up") player.position.z-=0.5;
 if(dir=="down") player.position.z+=0.5;
 if(dir=="left") player.position.x-=0.5;
 if(dir=="right") player.position.x+=0.5;
}

// قفز
function jump(){ player.position.y=3; setTimeout(()=>player.position.y=1,300); }

// إطلاق نار
function playSound(id){document.getElementById(id).currentTime=0; document.getElementById(id).play();}
function shoot(){
 if(ammo[currentWeapon]<=0) return; ammo[currentWeapon]--;
 enemies.forEach((e,i)=>{
  if(player.position.distanceTo(e.position)<6){
   scene.remove(e); enemies.splice(i,1); kills++; money+=20; spawnEnemy();
   playSound(currentWeapon=="rpg"?"explosionSound":"shootSound");
  }
 });
 updateHUD();
}

// شراء أسلحة
function toggleShop(){let s=document.getElementById("shop"); s.style.display = s.style.display=="block"?"none":"block";}
function buyWeapon(w,price){
 if(w=="pistol" && pistolFree){ pistolFree=false; currentWeapon="pistol"; } 
 else if(money>=price){ money-=price; currentWeapon=w; } 
 updateHUD();
}

// تغيير لون اللاعب
function changeColor(){ player.material.color.set(Math.random()*0xffffff); }

// ليل / نهار
let isNight=false;
function toggleDayNight(){
 if(!isNight){ scene.background=new THREE.Color(0x000022); light.intensity=0.3; isNight=true;}
 else{ scene.background=new THREE.Color(0x87ceeb); light.intensity=1; isNight=false;}
}

// منظور FPS/TPS
let fpsView=false;
function toggleView(){
 fpsView = !fpsView;
 if(fpsView){ camera.position.set(0,1.6,0); camera.parent=player; } 
 else{ camera.parent=null; camera.position.set(player.position.x,5,player.position.z+10); }
}

// غرافيك
function setGraphics(level){
 if(level=="low"){ renderer.setPixelRatio(0.7); renderer.shadowMap.enabled=false; scene.fog=null; }
 if(level=="medium"){ renderer.setPixelRatio(1); renderer.shadowMap.enabled=false; scene.fog=new THREE.Fog(0x000000,20,80);}
 if(level=="ultra"){ renderer.setPixelRatio(window.devicePixelRatio); renderer.shadowMap.enabled=true; scene.fog=new THREE.Fog(0x000000,10,100);}
}
setGraphics("medium");

// عداد FPS
let lastTime=performance.now(), frames=0, fps=0;
function updateFPS(){ frames++; let now=performance.now(); if(now-lastTime>=1000){fps=frames; frames=0; lastTime=now; document.getElementById("fps").innerText="FPS: "+fps;}}

// مهام
function updateMission(){ 
 let m=missions[mission]; 
 document.getElementById("mTitle").innerText="📌 "+m.title; 
 document.getElementById("mDesc").innerText=m.desc;
 if(m.goal()){ money+=m.reward; mission++; alert("✔️ مهمة مكتملة +"+m.reward+"$"); }
}

// Mini Map
let map=document.getElementById("map"); let mctx=map.getContext("2d");
function drawMap(){
 mctx.fillStyle="black"; mctx.fillRect(0,0,150,150);
 zones.forEach(z=>{ mctx.fillStyle=z.controlled?"green":"gray"; let x=z.x[0]+75,w=z.x[1]-z.x[0]; let zc=z.z[0]+75,h=z.z[1]-z.z[0]; mctx.fillRect(x,zc,w,h);});
 mctx.fillStyle="blue"; mctx.fillRect(player.position.x+75,player.position.z+75,5,5);
 enemies.forEach(e=>{ mctx.fillStyle="red"; mctx.fillRect(e.position.x+75,e.position.z+75,4,4); });
}

// السيطرة على المناطق
function checkZoneControl(){
 zones.forEach(z=>{
  if(!z.controlled){
   let enemiesInZone=enemies.filter(e=>e.position.x>z.x[0] && e.position.x<z.x[1] && e.position.z>z.z[0] && e.position.z<z.z[1]);
   if(enemiesInZone.length==0){ z.controlled=true; alert("📍 سيطرت على "+z.name+"!"); money+=100;}
  }
 });
}

// حفظ التقدم
function saveGame(){ localStorage.setItem("money",money); localStorage.setItem("weapon",currentWeapon); localStorage.setItem("color",player.material.color.getHex()); }
function loadGame(){ if(localStorage.getItem("money")){ money=parseInt(localStorage.getItem("money")); currentWeapon=localStorage.getItem("weapon"); player.material.color.setHex(localStorage.getItem("color")); } updateHUD();}
loadGame();

// دخول السيارة
function enterCar(){ if(player.position.distanceTo(car.position)<3){ inCar=!inCar; }}

// التحريك الآلي للأعداء
function enemyAI(){
 enemies.forEach(e=>{
  let dir=player.position.clone().sub(e.position).normalize();
  e.position.add(dir.multiplyScalar(0.03));
  if(player.position.distanceTo(e.position)<1.5){ health--; if(health<=0){ alert("💀 مت"); location.reload(); } }
 });
}

// الأنيميشن
function animate(){
 requestAnimationFrame(animate);
 updateFPS(); updateMission(); drawMap(); checkZoneControl(); enemyAI();

 if(inCar){ car.position.x+=0.2; camera.position.set(car.position.x,5,car.position.z+10);}
 if(!fpsView){ camera.position.set(player.position.x,5,player.position.z+10);}
 camera.lookAt(player.position);
 renderer.render(scene,camera);
 updateHUD();
}
animate();