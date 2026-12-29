const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs');
const P=Math.PI*2,rnd=i=>{const v=Math.sin(i*127.1)*43758.5;return v-Math.floor(v)};
let g;
const lin=(x0,y0,x1,y1,...c)=>{const q=g.createLinearGradient(x0,y0,x1,y1);c.forEach((k,i)=>q.addColorStop(i/(c.length-1),k));return q};
const glow=(x,y,r,col,a=1)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${col},${a})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,P);g.fill()};
// path ringkas: [x,y]=garis, [cx,cy,x,y]=kurva
const shape=(pts,fill,stroke='#16040a',lw=2.5)=>{g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))p.length>2?g.quadraticCurveTo(...p):g.lineTo(...p);g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.lineJoin='round';g.stroke()}};
const horn=(x,y,cx,cy,tx,ty,w)=>shape([[x,y-w],[cx,cy-w,tx,ty],[cx,cy+w,x+2,y+w]],lin(x,y,tx,ty,'#5a3a30','#d9b98a','#fff1cf'),'#1d0b08',1.5);
// badan meruncing (leher & ekor) dengan duri dan sisik perut
function taper(a,c,b,d,w0,w1,belly){
  const up=[],dn=[],N=16;
  for(let i=0;i<=N;i++){const t=i/N,u=1-t,f=k=>u*u*u*a[k]+3*u*u*t*c[k]+3*u*t*t*b[k]+t*t*t*d[k],
    df=k=>3*u*u*(c[k]-a[k])+6*u*t*(b[k]-c[k])+3*t*t*(d[k]-b[k]);
    const x=f(0),y=f(1),l=Math.hypot(df(0),df(1))||1,nx=df(1)/l,ny=-df(0)/l,w=w0+(w1-w0)*t,s=(ny<0||(!ny&&nx>0))?1:-1;
    up.push([x+nx*w*s,y+ny*w*s,nx*s,ny*s]);dn.push([x-nx*w*s,y-ny*w*s])}
  for(let i=1;i<N;i+=2){const[x,y,nx,ny]=up[i],h=7+(w0+(w1-w0)*i/N)*.45;shape([[x-ny*6,y+nx*6],[x+nx*h+6,y+ny*h-3],[x+ny*6,y-nx*6]],'#2a0710','#0e0206',1.5)}
  shape([...up.map(p=>[p[0],p[1]]),...dn.slice().reverse()],lin(a[0],a[1]-w0,a[0]+20,a[1]+w0+30,'#c02a2a','#7a0f1c','#2b0512'));
  if(belly)for(let i=1;i<N;i++){const[x,y]=dn[i],[ux,uy]=up[i];shape([[x,y],[x+(ux-x)*.34,y+(uy-y)*.34],[dn[i+1][0]+(up[i+1][0]-dn[i+1][0])*.3,dn[i+1][1]+(up[i+1][1]-dn[i+1][1])*.3],dn[i+1]],lin(x,y,ux,uy,'#e8842c','#f7c35a','#8a2a18'),'#5a1a10',1)}
}
function wing(x,y,flap,s,dark){
  g.save();g.translate(x,y);g.rotate(-flap*.32);g.scale(s,s);
  const tips=[[58,-132-flap*14],[128,-96],[138,-30+flap*8],[104,26+flap*12]],el=[34,-66];
  shape([[0,0],el,tips[0],[82,-82,...tips[1]],[100,-50,...tips[2]],[96,-4,...tips[3]],[50,-4,12,24]],lin(0,0,120,-100,dark?'#2a0614':'#5c0a1e',dark?'#55101e':'#b5232b',dark?'#7a2a18':'#ff7a2a'),'#14030a',3);
  g.lineCap='round';for(const t of tips){g.strokeStyle='#220610';g.lineWidth=7;g.beginPath();g.moveTo(...el);g.quadraticCurveTo((el[0]+t[0])/2+8,(el[1]+t[1])/2-12,...t);g.stroke();g.strokeStyle=dark?'#6b2028':'#d4533a';g.lineWidth=2.5;g.stroke()}
  g.strokeStyle='#2a0812';g.lineWidth=13;g.beginPath();g.moveTo(0,0);g.lineTo(...el);g.stroke();horn(el[0],el[1],30,-90,14,-96,5);g.restore();
}
function leg(x,y,dark){
  shape([[x-20,y-22],[x+34,y-26,x+28,y+22],[x+8,y+40],[x+12,y+62],[x-20,y+64],[x-12,y+38],[x-34,y+12,x-20,y-22]],lin(x,y-25,x,y+65,dark?'#4a0a16':'#a51f26','#24040e'));
  for(let i=0;i<3;i++)horn(x-18+i*11,y+62,x-30+i*11,y+66,x-30+i*11,y+78,4);
}
function head(x,y,jaw,charge,tilt,dead){
  g.save();g.translate(x,y);g.rotate(tilt);
  horn(10,-28,52,-66,92,-54,9);
  const o=jaw*.62;
  if(jaw>.05){shape([[6,4],[-82,2],[-76*Math.cos(o),8+80*Math.sin(o)]],lin(0,0,-80,30,'#ffd66b','#c2331a','#3a0208'),null);if(charge)glow(-30,14+jaw*14,18+charge*34,'255,190,60',charge)}
  g.save();g.translate(2,8);g.rotate(-o);
  shape([[8,-4],[-72,0],[-86,6,-76,14],[-40,30,16,20]],lin(0,0,0,30,'#8c1620','#2e0510'));
  for(let i=0;i<6;i++)horn(-70+i*11,2,-72+i*11,-4,-71+i*11,-(i?9:15),3.4);
  g.restore();
  shape([[22,14],[-8,8],[-84,6],[-96,-4,-84,-14],[-56,-20,-42,-22],[-24,-44,4,-36],[34,-32,30,-6]],lin(0,-40,0,12,'#e0432f','#94141f','#4a0814'));
  for(let i=0;i<7;i++)horn(-80+i*11,6,-81+i*11,12,-79+i*11,6+(i==1?18:10),3.4);
  shape([[-48,-22],[-22,-36,8,-30],[-10,-22],[-30,-20]],'#3a0612',null);
  glow(-21,-18,16,'255,200,40',dead?0:.9);shape([[-31,-18],[-22,-27,-11,-20],[-20,-11,-31,-18]],dead?'#3a1a10':'#ffe66d','#1a0500',1.5);shape([[-22,-23],[-19,-19],[-22,-14],[-23,-19]],'#200',null);
  glow(-78,-10,6,'40,0,0',1);
  horn(4,-32,30,-78,76,-92,10);horn(20,-10,46,-18,68,-4,6);horn(-70,-18,-72,-30,-62,-34,4);horn(8,18,26,32,46,30,5);
  g.strokeStyle='rgba(255,170,90,.65)';g.lineWidth=2;g.beginPath();g.moveTo(-84,-14);g.quadraticCurveTo(-56,-22,-40,-24);g.quadraticCurveTo(-22,-45,6,-37);g.stroke();
  g.restore();
}
function dragon({flap=0,jaw=0,charge=0,hx=0,hy=0,tilt=0,bob=0,dead=0,zoom=1}){
  g.save();g.translate(160,170+bob);g.scale(zoom*.85,zoom*.85);g.translate(-175,-170);
  wing(206,148,flap*.9+.15,.86,true);
  taper([220,218],[300,250],[318,170],[276,140-flap*10],30,4);shape([[276,142-flap*10],[252,112],[274,122],[282,100],[290,124],[308,120]],'#8f1522');
  leg(236,224,true);
  g.fillStyle=lin(150,130,250,260,'#b92a28','#6d0d1b','#1f030d');g.beginPath();g.ellipse(196,198,64,52,-.35,0,P);g.fill();g.strokeStyle='#16040a';g.lineWidth=3;g.stroke();
  g.save();g.clip();g.strokeStyle='rgba(255,120,70,.28)';g.lineWidth=1.5;for(let r=0;r<10;r++)for(let c=0;c<14;c++){g.beginPath();g.arc(132+c*11+(r%2)*5,146+r*11,6,.2,2.9);g.stroke()}
  for(let i=0;i<6;i++){g.fillStyle=lin(150,180,190,250,'#ffc456','#b4481c');g.beginPath();g.ellipse(150+i*5,180+i*13,27-i,7,.55,0,P);g.fill()}if(charge)glow(166,190,55,'255,150,30',charge*.8);g.restore();
  wing(188,152,flap,1,false);
  const nx=118+hx,ny=116+hy;
  taper([180,184],[150,130],[190+hx*.5,84+hy],[nx+12,ny+4],36,19,true);
  if(charge){g.globalCompositeOperation='lighter';for(let i=0;i<4;i++)glow(162-i*12+hx*i/4,168-i*17+hy*i/4,24,'255,120,20',Math.max(0,charge*1.5-i*.2)*.6);g.globalCompositeOperation='source-over'}
  leg(166,226,false);
  head(nx,ny,jaw,charge,tilt,dead);
  g.restore();
}
function sheet(file,w,h,rows){
  const cols=Math.max(...rows.map(r=>r[0])),out=createCanvas(w*cols,h*rows.length),o=out.getContext('2d'),f=createCanvas(w,h);g=f.getContext('2d');
  rows.forEach(([n,fn],r)=>{for(let i=0;i<n;i++){g.clearRect(0,0,w,h);g.save();fn(i,n);g.restore();o.drawImage(f,i*w,r*h)}});
  fs.mkdirSync(file.replace(/\/[^/]+$/,''),{recursive:true});fs.writeFileSync(file,out.toBuffer('image/png'));
}
const tint=c=>{g.globalCompositeOperation='source-atop';g.fillStyle=c;g.fillRect(0,0,320,320);g.globalCompositeOperation='source-over'};
const L=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t)),S=(i,n)=>Math.sin(i/n*P);
sheet('asset/bosses/boss_charger_sheet.png',320,320,[
 [8,(i,n)=>dragon({flap:S(i,n),bob:S(i,n)*5,hy:-S(i,n)*4,jaw:.07})],
 [10,i=>dragon({flap:i<6?L(-1,1,i/5):.8,zoom:L(.7,1,i/6),jaw:L(0,1,(i-5)/3),tilt:L(0,.12,(i-5)/3)})],
 [10,i=>dragon({flap:L(0,1,i/9),hx:L(0,22,i/6),hy:L(0,-12,i/6),tilt:L(0,.14,i/6),jaw:L(0,1,(i-2)/6),charge:L(0,1,(i-3)/6)})],
 [12,i=>{const e=(i-8)/3;dragon({flap:.6+(i%2)*.15,hx:e>0?L(-10,16,e):L(12,-10,i/2)+(i%2)*3,hy:e>0?L(6,-6,e):6,tilt:e>0?L(-.04,.1,e):-.04,jaw:e>0?L(1,.15,e):L(.6,1,i/2),charge:e>0?L(.8,0,e):.9})}],
 [3,i=>{dragon({hx:14-i*5,tilt:.14-i*.05,jaw:.5,flap:-.3});tint(`rgba(255,240,230,${.6-i*.22})`)}],
 [10,(i,n)=>{dragon({flap:S(i*2,n),jaw:1,charge:.5+.5*Math.abs(S(i*2,n)),hx:(i%2)*4,tilt:.1});tint('rgba(255,90,0,.18)')}],
 [12,i=>{const t=i/11;g.globalAlpha=1;dragon({bob:t*40,hy:t*90,hx:t*-6,tilt:-t*.5,jaw:1-t*.5,flap:-t,dead:t>.5});
   tint(`rgba(255,${200-t*180|0},60,${.45*Math.sin(t*3)})`);g.globalCompositeOperation='destination-out';for(let k=0;k<70;k++){const r=(t-.35-rnd(k)*.4)*70;if(r>0){g.beginPath();g.arc(40+rnd(k+9)*260,40+rnd(k+99)*250,r,0,P);g.fill()}}
   g.globalCompositeOperation='lighter';for(let k=0;k<30;k++)glow(60+rnd(k)*220+S(k+i,9)*8,250-rnd(k+5)*200-i*7,6+rnd(k+2)*8,'255,150,40',t*(1-t)*2.5)}],
 [6,(i,n)=>dragon({flap:-.8+S(i,n)*.2,hx:-12,hy:26,tilt:-.12,jaw:.55,charge:.4,bob:S(i,n)*3})]
]);
sheet('asset/effects/fire_breath_sheet.png',512,256,[[8,(i,n)=>{
  const ph=i/n;g.globalCompositeOperation='lighter';
  for(let k=0;k<90;k++){const p=(rnd(k)+ph)%1,x=12+p*440,y=128+(rnd(k+31)-.5)*(10+p*118)+Math.sin((p*2+rnd(k))*P)*8*p,r=9+p*34+rnd(k+7)*8;
    glow(x,y,r,p<.25?'255,230,130':p<.6?'255,130,20':'210,40,10',Math.min(1,p*9+.25)*(1-p)*.75)}
  for(const[w,c]of[[1,'rgba(255,110,10,.55)'],[.55,'rgba(255,200,60,.7)'],[.25,'rgba(255,250,220,.85)']]){g.beginPath();
    for(const s of[-1,1])for(let j=0;j<=24;j++){const u=(s<0?j:24-j)/24,y=128+s*w*(5+u*62)*Math.sin(Math.min(1,(1-u)*2.4)*1.57)*(1+.22*Math.sin((u*3-ph+s*.2)*P));g.lineTo(u*430*(.55+w*.45),y)}
    g.fillStyle=c;g.fill()}
}]]);
sheet('asset/effects/fire_explosion_sheet.png',256,256,[[10,(i,n)=>{
  const t=(i+1)/n;g.globalCompositeOperation='source-over';for(let k=0;k<14;k++){const a=rnd(k)*P,d=t*80*(.3+rnd(k+3));glow(128+Math.cos(a)*d,128+Math.sin(a)*d-t*14,18+t*30,'50,20,25',t*(1-t)*2)}
  g.globalCompositeOperation='lighter';for(let k=0;k<26;k++){const a=rnd(k+40)*P,d=Math.sqrt(t)*75*rnd(k+50);glow(128+Math.cos(a)*d,128+Math.sin(a)*d,14+30*(1-t),k%2?'255,150,30':'230,50,10',1-t)}
  glow(128,128,30+60*t,'255,240,180',Math.max(0,1-t*1.7));
  for(let k=0;k<18;k++){const a=k/18*P+rnd(k),d=30+t*90*(.6+rnd(k+1)*.4);g.strokeStyle=`rgba(255,200,80,${1-t})`;g.lineWidth=3*(1-t)+.5;g.beginPath();g.moveTo(128+Math.cos(a)*d,128+Math.sin(a)*d);g.lineTo(128+Math.cos(a)*(d-16),128+Math.sin(a)*(d-16));g.stroke()}
}]]);
