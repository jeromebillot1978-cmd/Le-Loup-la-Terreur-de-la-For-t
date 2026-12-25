// Icônes dessinées pour le jeu (aucun emoji, aucune image externe)
function poly(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath()}
function ell(c,x,y,rx,ry,fill,stroke,lw){c.beginPath();c.ellipse(x,y,Math.abs(rx),Math.abs(ry),0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||2;c.stroke()}}
function rg(c,x,y,r,a,b){const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function shadow(c,rx,ry){ell(c,0,0,rx,ry,'rgba(30,50,10,.22)')}

const OUT='#4a2a10';
function star(c,x,y,r,n,inner){c.beginPath();for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,rr=i%2?r*inner:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath()}
function plate(c){ell(c,0,10,28,13,'#e9eef2',OUT,2.5);ell(c,0,8,21,9,'#ffffff')}
function bowl(c,col,top){c.beginPath();c.moveTo(-24,0);c.bezierCurveTo(-22,22,22,22,24,0);c.closePath();c.fillStyle='#f4f1ea';c.fill();c.strokeStyle=OUT;c.lineWidth=2.5;c.stroke();c.fillStyle='#4f86c6';c.fillRect(-20,8,40,4);ell(c,0,0,24,8,col,OUT,2.5);if(top)top()}
const ICON={
 coin(c){ell(c,0,0,26,26,rg(c,0,0,26,'#fff1a0','#e3a21a'),'#9a600a',4);ell(c,0,0,18,18,null,'#f8d466',2.5);c.fillStyle='#b97c12';ell(c,0,5,7,6,'#b97c12');for(const[a,b]of[[-8,-4],[-3,-9],[3,-9],[8,-4]])ell(c,a,b,3,3.6,'#b97c12')},
 bag(c){c.beginPath();c.moveTo(-10,-14);c.bezierCurveTo(-30,0,-28,26,0,26);c.bezierCurveTo(28,26,30,0,10,-14);c.closePath();c.fillStyle=rg(c,0,6,28,'#d9a15e','#9b6329');c.fill();c.strokeStyle=OUT;c.lineWidth=3;c.stroke();
  poly(c,[[-12,-14],[-16,-26],[0,-20],[16,-26],[12,-14]]);c.fillStyle='#c28a4a';c.fill();c.stroke();c.fillStyle='#7a4a1e';c.fillRect(-13,-17,26,5);c.fillStyle='#8a5a2a';poly(c,[[-8,6],[6,4],[8,16],[-6,18]]);c.fill()},
 drop(c){c.beginPath();c.moveTo(0,-28);c.bezierCurveTo(10,-12,22,0,22,10);c.arc(0,10,22,0,Math.PI);c.bezierCurveTo(-22,0,-10,-12,0,-28);c.closePath();c.fillStyle=rg(c,0,6,26,'#bfeaff','#2f8fd6');c.fill();c.strokeStyle='#1d5f99';c.lineWidth=3;c.stroke();ell(c,-8,6,4,7,'rgba(255,255,255,.75)')},
 den(c){c.beginPath();c.moveTo(-30,20);c.bezierCurveTo(-30,-26,30,-26,30,20);c.closePath();c.fillStyle=rg(c,0,0,30,'#9fdc63','#4f9a2c');c.fill();c.strokeStyle='#2f5a17';c.lineWidth=3;c.stroke();
  c.beginPath();c.arc(0,20,13,Math.PI,0);c.closePath();c.fillStyle='#8a5326';c.fill();c.strokeStyle=OUT;c.stroke();ell(c,5,12,2,2,'#f2c94c');ell(c,-14,-6,3,3,'#ff7aa8');ell(c,14,-8,3,3,'#fff27a')},
 apple(c){ell(c,0,4,22,21,rg(c,0,4,24,'#ff8a7a','#c8251c'),'#6e130c',3);c.strokeStyle=OUT;c.lineWidth=3;c.beginPath();c.moveTo(0,-14);c.quadraticCurveTo(2,-22,5,-26);c.stroke();
  c.beginPath();c.ellipse(11,-18,9,4.5,-.5,0,7);c.fillStyle='#5cb83a';c.fill();c.strokeStyle='#2f6a17';c.lineWidth=2;c.stroke();ell(c,-8,-4,4,6,'rgba(255,255,255,.55)')},
 bread(c){c.save();c.rotate(-.5);c.beginPath();c.ellipse(0,0,30,12,0,0,7);c.fillStyle=rg(c,0,0,30,'#f7cf85','#c47b2a');c.fill();c.strokeStyle=OUT;c.lineWidth=3;c.stroke();c.strokeStyle='#fbe3b0';c.lineWidth=3;for(const x of[-14,-2,10]){c.beginPath();c.moveTo(x-4,4);c.lineTo(x+4,-5);c.stroke()}c.restore()},
 cheese(c){poly(c,[[-26,14],[26,14],[26,-4],[-14,-16]]);c.fillStyle='#ffd34d';c.fill();c.strokeStyle='#8a6206';c.lineWidth=3;c.stroke();poly(c,[[-26,14],[26,14],[26,-4]]);c.fillStyle='#f4bf2a';c.fill();
  for(const[a,b,r]of[[8,6,4],[-8,8,3],[16,0,2.5],[0,-4,3]])ell(c,a,b,r,r,'#d99a10')},
 sausage(c){c.save();c.rotate(.35);c.beginPath();c.moveTo(-24,-4);c.quadraticCurveTo(0,-16,24,-4);c.lineTo(24,6);c.quadraticCurveTo(0,-6,-24,6);c.closePath();c.lineJoin='round';c.lineWidth=12;c.strokeStyle='#7a2a14';c.stroke();c.lineWidth=7;c.strokeStyle='#c4523a';c.stroke();
  c.lineWidth=2;c.strokeStyle='#ff9c7a';c.beginPath();c.moveTo(-14,-6);c.quadraticCurveTo(0,-12,14,-6);c.stroke();ell(c,-29,2,3,3,'#e8d6a0');ell(c,29,2,3,3,'#e8d6a0');c.restore()},
 egg(c){c.beginPath();c.ellipse(0,3,19,25,0,0,7);c.fillStyle=rg(c,0,3,25,'#fffdf4','#e8d2a6');c.fill();c.strokeStyle='#8a6a3a';c.lineWidth=3;c.stroke();ell(c,-6,-6,4,7,'rgba(255,255,255,.9)')},
 fish(c){c.beginPath();c.ellipse(-4,0,22,12,0,0,7);c.fillStyle=rg(c,-4,0,22,'#bfe3f5','#4b8fbf');c.fill();c.strokeStyle='#1f4f73';c.lineWidth=3;c.stroke();poly(c,[[16,0],[30,-12],[28,0],[30,12]]);c.fillStyle='#4b8fbf';c.fill();c.stroke();
  ell(c,-16,-3,3.5,3.5,'#fff');ell(c,-16,-3,1.7,1.7,'#123');c.strokeStyle='#2f6f9f';c.lineWidth=2;c.beginPath();c.arc(-8,0,8,-.9,.9);c.stroke()},
 wheat(c){c.strokeStyle='#9a6a14';c.lineWidth=3;for(const a of[-.35,0,.35]){c.save();c.rotate(a);c.beginPath();c.moveTo(0,26);c.lineTo(0,-10);c.stroke();for(let i=0;i<4;i++){ell(c,-4,-12-i*6,3.5,5.5,'#f2c84b','#9a6a14',1.5);ell(c,4,-12-i*6,3.5,5.5,'#f2c84b','#9a6a14',1.5)}c.restore()}
  c.fillStyle='#c0392b';c.fillRect(-8,10,16,5)},
 carrot(c){c.save();c.rotate(.5);c.beginPath();c.moveTo(-10,-10);c.quadraticCurveTo(0,30,2,32);c.quadraticCurveTo(4,30,12,-10);c.closePath();c.fillStyle=rg(c,0,0,26,'#ffb45a','#e8701a');c.fill();c.strokeStyle='#8a3a06';c.lineWidth=3;c.stroke();
  c.strokeStyle='#b8550f';c.lineWidth=2;for(const y of[0,8,16]){c.beginPath();c.moveTo(-6+y*.2,y);c.lineTo(2,y+2);c.stroke()}
  c.fillStyle='#4fae2a';for(const a of[-.5,0,.5]){c.save();c.translate(1,-10);c.rotate(a);c.beginPath();c.ellipse(0,-10,4,11,0,0,7);c.fill();c.restore()}c.restore()},
 pumpkin(c){for(const[x,rx]of[[-12,13],[12,13],[0,14]])ell(c,x,6,rx,20,rg(c,x,6,20,'#ffb04d','#d8650f'),'#7a3306',3);c.fillStyle='#5a7a1e';c.fillRect(-3,-20,6,10);c.strokeStyle='#3f5a12';c.lineWidth=2;c.strokeRect(-3,-20,6,10);
  c.strokeStyle='#5aa62a';c.lineWidth=3;c.beginPath();c.moveTo(2,-14);c.bezierCurveTo(14,-26,22,-12,14,-10);c.stroke()},
 corn(c){c.save();c.rotate(.4);c.beginPath();c.ellipse(0,-2,11,24,0,0,7);c.fillStyle='#ffd84a';c.fill();c.strokeStyle='#9a7a06';c.lineWidth=3;c.stroke();c.fillStyle='#f0b81a';
  for(let y=-20;y<18;y+=6)for(let x=-6;x<=6;x+=6)ell(c,x,y,2.4,2.4,'#e8a90e');
  c.fillStyle='#6cbf3a';c.strokeStyle='#2f6a17';c.lineWidth=2;c.beginPath();c.moveTo(0,24);c.quadraticCurveTo(-22,6,-12,-16);c.quadraticCurveTo(-8,8,0,14);c.fill();c.stroke();c.beginPath();c.moveTo(0,24);c.quadraticCurveTo(22,6,12,-14);c.quadraticCurveTo(8,8,0,14);c.fill();c.stroke();c.restore()},
 book(c){poly(c,[[-24,-22],[20,-26],[24,22],[-20,26]]);c.fillStyle='#c0392b';c.fill();c.strokeStyle='#5e140c';c.lineWidth=3;c.stroke();poly(c,[[-20,22],[24,18],[24,22],[-20,26]]);c.fillStyle='#f6ead0';c.fill();c.fillStyle='#ffd34d';c.fillRect(-12,-12,24,4);star(c,0,4,8,5,.45);c.fill()},
 gear(c){star(c,0,0,27,9,.78);c.fillStyle=rg(c,0,0,27,'#d9dde2','#7d8691');c.fill();c.strokeStyle='#3a4048';c.lineWidth=3;c.stroke();ell(c,0,0,9,9,'#5a3412','#3a4048',3)},
 pot(c){ell(c,0,-14,22,6,'#5a6470','#22282e',2.5);c.beginPath();c.moveTo(-24,-12);c.lineTo(-20,16);c.quadraticCurveTo(0,24,20,16);c.lineTo(24,-12);c.closePath();c.fillStyle=rg(c,0,0,26,'#8a96a3','#3c444d');c.fill();c.strokeStyle='#22282e';c.lineWidth=3;c.stroke();
  c.fillRect(-32,-8,10,4);c.fillRect(22,-8,10,4);c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=3;for(const x of[-8,4]){c.beginPath();c.moveTo(x,-22);c.bezierCurveTo(x-6,-28,x+6,-32,x,-38);c.stroke()}},
 star(c){star(c,0,0,27,5,.48);c.fillStyle=rg(c,0,0,27,'#fff3a0','#f0a818');c.fill();c.strokeStyle='#9a600a';c.lineWidth=3;c.lineJoin='round';c.stroke()},
 lock(c){c.strokeStyle='#5a6470';c.lineWidth=7;c.beginPath();c.arc(0,-6,12,Math.PI,0);c.stroke();c.fillStyle='#f0b81a';c.fillRect(-18,-6,36,28);c.strokeStyle='#7a5206';c.lineWidth=3;c.strokeRect(-18,-6,36,28);ell(c,0,6,4,4,'#5a3412')},
 check(c){ell(c,0,0,26,26,rg(c,0,0,26,'#9be36a','#3f9a24'),'#22560f',3);c.strokeStyle='#fff';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(-11,1);c.lineTo(-3,10);c.lineTo(12,-8);c.stroke()},
 dash(c){ell(c,4,8,11,9,'#5a3412');for(const[x,y]of[[-6,-6],[2,-12],[11,-10],[16,-2]])ell(c,x,y,4.5,5.5,'#5a3412');c.strokeStyle='#fff';c.lineWidth=4;c.lineCap='round';for(const y of[-6,4,14]){c.beginPath();c.moveTo(-26,y);c.lineTo(-14,y);c.stroke()}},
 close(c){ell(c,0,0,26,26,rg(c,0,0,26,'#ff8a6a','#c0392b'),'#5e140c',3);c.strokeStyle='#fff';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(-10,-10);c.lineTo(10,10);c.moveTo(10,-10);c.lineTo(-10,10);c.stroke()},
 note(c){c.fillStyle='#5a3412';ell(c,-10,14,9,7,'#5a3412');ell(c,14,8,9,7,'#5a3412');c.fillRect(-3,-22,5,36);c.fillRect(21,-28,5,36);poly(c,[[-3,-22],[26,-28],[26,-18],[-3,-12]]);c.fill()},
 speaker(c){poly(c,[[-24,-8],[-12,-8],[2,-20],[2,20],[-12,8],[-24,8]]);c.fillStyle='#5a3412';c.fill();c.strokeStyle='#5a3412';c.lineWidth=4;c.lineCap='round';c.beginPath();c.arc(4,0,12,-.8,.8);c.stroke();c.beginPath();c.arc(4,0,22,-.8,.8);c.stroke()},
 globe(c){ell(c,0,0,24,24,rg(c,0,0,24,'#9fd8ff','#2f7fc0'),'#1d4f80',3);c.fillStyle='#5cb83a';c.beginPath();c.ellipse(-6,-6,9,7,.4,0,7);c.fill();c.beginPath();c.ellipse(9,8,7,9,-.3,0,7);c.fill();c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=2;c.beginPath();c.ellipse(0,0,10,24,0,0,7);c.stroke();c.beginPath();c.moveTo(-24,0);c.lineTo(24,0);c.stroke()},
 up(c){ell(c,0,0,26,26,rg(c,0,0,26,'#9be36a','#3f9a24'),'#22560f',3);poly(c,[[0,-16],[15,2],[6,2],[6,15],[-6,15],[-6,2],[-15,2]]);c.fillStyle='#fff';c.fill()},
 seed(c){c.beginPath();c.moveTo(-18,-10);c.lineTo(18,-10);c.lineTo(22,24);c.lineTo(-22,24);c.closePath();c.fillStyle='#e8d2a0';c.fill();c.strokeStyle=OUT;c.lineWidth=3;c.stroke();c.fillStyle='#c79b55';c.fillRect(-18,-16,36,7);
  for(const[x,y]of[[-8,6],[4,4],[-2,14],[9,14]])ell(c,x,y,3,4.5,'#7a4a1e')},
 trophy(c){c.beginPath();c.moveTo(-18,-22);c.lineTo(18,-22);c.quadraticCurveTo(18,6,0,8);c.quadraticCurveTo(-18,6,-18,-22);c.closePath();c.fillStyle=rg(c,0,-8,22,'#fff1a0','#e3a21a');c.fill();c.strokeStyle='#9a600a';c.lineWidth=3;c.stroke();
  c.fillStyle='#e3a21a';c.fillRect(-4,8,8,10);c.fillRect(-14,18,28,7);c.strokeRect(-14,18,28,7);c.lineWidth=4;c.beginPath();c.arc(-20,-12,7,1.6,4.7);c.stroke();c.beginPath();c.arc(20,-12,7,-1.6,1.6);c.stroke()},
 wolfhead(c){c.fillStyle='#8e949e';poly(c,[[-24,-8],[-20,-34],[-6,-16]]);c.fill();poly(c,[[24,-8],[20,-34],[6,-16]]);c.fill();c.fillStyle='#ffb3c0';poly(c,[[-19,-12],[-18,-27],[-10,-16]]);c.fill();poly(c,[[19,-12],[18,-27],[10,-16]]);c.fill();
  ell(c,0,0,26,23,rg(c,0,0,26,'#b4bac3','#6f7680'),'#3a3f46',3);ell(c,0,12,14,11,'#e6e9ee');ell(c,0,6,6,4.5,'#1e1e22');ell(c,-10,-4,4,5,'#fff');ell(c,10,-4,4,5,'#fff');ell(c,-9,-3,2.4,3,'#1e1e22');ell(c,9,-3,2.4,3,'#1e1e22');
  c.strokeStyle='#1e1e22';c.lineWidth=2.5;c.beginPath();c.moveTo(-6,14);c.quadraticCurveTo(0,19,6,14);c.stroke();poly(c,[[-16,20],[16,20],[0,34]]);c.fillStyle='#d8342a';c.fill()},
 // dishes
 apple_pie(c){plate(c);ell(c,0,0,22,11,'#e7a54a','#8a5a1a',2.5);c.strokeStyle='#f7d08a';c.lineWidth=3;for(const x of[-10,0,10]){c.beginPath();c.moveTo(x-5,-8);c.lineTo(x+5,8);c.stroke()}for(const y of[-4,3]){c.beginPath();c.moveTo(-17,y);c.lineTo(17,y);c.stroke()}ell(c,-4,0,2.5,2,'#c8251c');ell(c,6,-3,2.5,2,'#c8251c')},
 cheese_toast(c){plate(c);c.save();c.rotate(-.15);c.fillStyle='#d9964a';c.beginPath();c.roundRect?c.roundRect(-18,-16,36,26,6):c.rect(-18,-16,36,26);c.fill();c.strokeStyle='#7a4a1e';c.lineWidth=2.5;c.stroke();c.fillStyle='#ffd34d';c.beginPath();c.moveTo(-15,-12);c.lineTo(15,-12);c.lineTo(15,0);c.quadraticCurveTo(10,8,6,0);c.quadraticCurveTo(0,10,-5,0);c.lineTo(-15,2);c.closePath();c.fill();c.restore()},
 hot_dog(c){plate(c);ell(c,0,2,26,9,'#e0a25a','#7a4a1e',2.5);ell(c,0,-2,28,6,'#c4523a','#6a1a0c',2.5);c.strokeStyle='#ffd21a';c.lineWidth=3;c.beginPath();for(let x=-20;x<=20;x+=5)c.lineTo(x,-3+(x/5%2?3:-1));c.stroke();ell(c,0,-6,24,5,'#f2c27a','#7a4a1e',2)},
 omelette(c){plate(c);c.beginPath();c.moveTo(-22,4);c.quadraticCurveTo(0,-26,22,4);c.closePath();c.fillStyle=rg(c,0,-4,22,'#fff08a','#f0c21a');c.fill();c.strokeStyle='#a87a06';c.lineWidth=2.5;c.stroke();for(const[x,y]of[[-8,-4],[4,-8],[10,0]])ell(c,x,y,2.5,2,'#4fae2a')},
 carrot_soup(c){c.translate(0,2);bowl(c,'#f28a2a',()=>{ell(c,-6,-1,4,2,'#ffc98a');ell(c,8,1,3,1.6,'#4fae2a')})},
 fish_pie(c){plate(c);ell(c,0,0,22,11,'#e7a54a','#8a5a1a',2.5);poly(c,[[10,-6],[26,-18],[24,-6],[28,2]]);c.fillStyle='#6ea8cf';c.fill();c.strokeStyle='#1f4f73';c.stroke();ell(c,-6,-2,6,3,'#f7d08a')},
 corn_bread(c){plate(c);poly(c,[[-20,-4],[0,-14],[20,-4],[0,6]]);c.fillStyle='#f6c64a';c.fill();poly(c,[[-20,-4],[0,6],[0,14],[-20,4]]);c.fillStyle='#d99a1a';c.fill();poly(c,[[20,-4],[0,6],[0,14],[20,4]]);c.fillStyle='#c4861a';c.fill();for(const[x,y]of[[-6,-5],[5,-8],[3,-2]])ell(c,x,y,2,2,'#ffe27a')},
 pumpkin_soup(c){c.translate(0,2);bowl(c,'#e8701a',()=>{c.strokeStyle='#fff3dc';c.lineWidth=2.5;c.beginPath();c.arc(0,0,8,0,5);c.stroke();ell(c,10,-2,2,1.5,'#4fae2a')})},
 farmer_stew(c){c.translate(0,2);bowl(c,'#8a4a1e',()=>{for(const[x,y,col]of[[-10,0,'#f28a2a'],[0,-2,'#d9c27a'],[10,1,'#c4523a'],[4,2,'#f28a2a']])ell(c,x,y,4,2.4,col)})},
 fish_chowder(c){c.translate(0,2);bowl(c,'#f3ead6',()=>{for(const[x,y]of[[-10,0],[8,-1],[0,2]])ell(c,x,y,2.4,2,'#f0c21a');ell(c,-2,-2,4,2,'#9cc7e0')})},
 harvest_cake(c){plate(c);c.fillStyle='#f7d9a8';c.fillRect(-18,-14,36,22);c.strokeStyle='#8a5a1a';c.lineWidth=2.5;c.strokeRect(-18,-14,36,22);c.fillStyle='#fff';c.fillRect(-18,-5,36,4);c.fillStyle='#fff6e8';c.beginPath();c.ellipse(0,-14,18,6,0,0,7);c.fill();c.stroke();ell(c,0,-20,6,6,'#d8251c','#6e130c',2);ell(c,-10,-15,3,2.5,'#f2c84b');ell(c,10,-15,3,2.5,'#f2c84b')},
 wolf_feast(c){c.translate(0,2);ell(c,0,10,30,13,'#ffd34d','#9a600a',3);ell(c,0,8,23,9,'#fff3c0');c.beginPath();c.ellipse(-4,-2,18,12,-.3,0,7);c.fillStyle=rg(c,-4,-2,18,'#e8954a','#8a3a12');c.fill();c.strokeStyle=OUT;c.lineWidth=2.5;c.stroke();c.fillStyle='#fff3dc';c.fillRect(10,-14,14,6);ell(c,25,-14,4,4,'#fff3dc',OUT,2);ell(c,25,-8,4,4,'#fff3dc',OUT,2);ell(c,-20,6,6,5,'#f28a2a');star(c,14,8,6,5,.45);c.fillStyle='#fff';c.fill()}
};
function drawIcon(c,name,x,y,s){const f=ICON[name];if(!f)return;c.save();c.translate(x,y);c.scale(s/64,s/64);c.lineJoin='round';f(c);c.restore()}

ICON.wheat_bread=function(c){plate(c);c.save();c.rotate(-.2);c.beginPath();c.ellipse(0,0,22,13,0,0,7);c.fillStyle=rg(c,0,0,22,'#f7cf85','#c47b2a');c.fill();c.strokeStyle=OUT;c.lineWidth=2.5;c.stroke();c.strokeStyle='#fbe3b0';c.lineWidth=3;for(const x of[-9,0,9]){c.beginPath();c.moveTo(x-3,-6);c.lineTo(x+3,6);c.stroke()}c.restore()};
ICON.pause=function(c){ell(c,0,0,26,26,rg(c,0,0,26,'#fff1d0','#d9b27a'),'#5a3412',3);c.fillStyle='#5a3412';c.fillRect(-10,-12,7,24);c.fillRect(3,-12,7,24)};
ICON.paw=function(c){ell(c,2,8,12,10,'#5a3412');for(const[x,y]of[[-12,-6],[-3,-14],[8,-14],[16,-5]])ell(c,x,y,5,6.5,'#5a3412')};
ICON.sprint=ICON.dash;
ICON.crouch=function(c){ell(c,0,10,26,10,'#5aa62a','#2f5a17',3);for(const x of[-16,-8,0,8,16]){c.strokeStyle='#3f8a2a';c.lineWidth=4;c.beginPath();c.moveTo(x,10);c.quadraticCurveTo(x+4,-8,x+2,-22);c.stroke()}};
ICON.arrow=function(c){poly(c,[[0,-28],[22,4],[8,4],[8,26],[-8,26],[-8,4],[-22,4]]);c.fillStyle=rg(c,0,0,28,'#fff3a0','#f0a818');c.fill();c.strokeStyle='#7a4a06';c.lineWidth=3.5;c.lineJoin='round';c.stroke()};
const ICACHE={};
export function iconURL(name,px=96){const k=name+px;if(ICACHE[k])return ICACHE[k];const cv=document.createElement('canvas');cv.width=cv.height=px;drawIcon(cv.getContext('2d'),name,px/2,px/2,px*.9);return ICACHE[k]=cv.toDataURL()}
export function iconCanvas(name,px=128){const cv=document.createElement('canvas');cv.width=cv.height=px;drawIcon(cv.getContext('2d'),name,px/2,px/2,px*.9);return cv}
export function img(name,cls){return `<img ${cls?`class="${cls}"`:''} src="${iconURL(name)}" alt="">`}
export {drawIcon,ICON};
ICON.clock=function(c){c.fillStyle='#8a5a2e';c.fillRect(-5,-30,10,7);ell(c,0,4,25,25,rg(c,0,4,25,'#fffaf0','#d9c9a8'),'#5a3412',4);c.strokeStyle='#5a3412';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(0,4);c.lineTo(0,-11);c.moveTo(0,4);c.lineTo(10,10);c.stroke();ell(c,0,4,3,3,'#c0392b')};
ICON.bone=function(c){c.save();c.rotate(-.5);c.fillStyle=rg(c,0,0,30,'#fff3a0','#e0a21a');c.strokeStyle='#9a600a';c.lineWidth=3;c.beginPath();c.rect(-17,-5,34,10);c.fill();c.stroke();for(const s of[-1,1])for(const t of[-1,1])ell(c,s*19,t*6,8,8,rg(c,s*19,t*6,8,'#fff3a0','#e0a21a'),'#9a600a',3);c.fillRect(-17,-4,34,8);c.restore()};
