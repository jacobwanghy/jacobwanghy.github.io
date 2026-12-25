
(()=>{const setup=(c,H0,draw)=>{const g=c.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let s=1,r=1,on=true,last=0,W=0;
const size=()=>{const w=c.clientWidth;if(!w)return;r=Math.min(2,devicePixelRatio||1);W=w;s=w/640;if(s<.7)s=Math.min(1,c.clientHeight/H0);c.width=Math.round(w*r);c.height=Math.round(c.clientHeight*r);paint(0)};
const paint=dt=>{g.setTransform(r*s,0,0,r*s,0,0);g.clearRect(0,0,W/s,H0+2);draw(g,W/s,H0,dt,still)};
new ResizeObserver(size).observe(c);new IntersectionObserver(e=>{on=e[0].isIntersecting;last=0}).observe(c);
const f=n=>{const dt=last?Math.min(.04,(n-last)/1000):0;last=n;if(on&&W)paint(dt);requestAnimationFrame(f)};size();requestAnimationFrame(f);
return{still,at:e=>{const b=c.getBoundingClientRect();return[(e.clientX-b.left)/s,(e.clientY-b.top)/s,W/s]}}};
// Hills with a ball on them. The ball rolls towards your cursor; click to bounce it.
const hills=c=>{const L=[[62,30,.010,.3,.20],[86,26,.013,2.1,.32],[112,24,.012,4.4,.5],[140,20,.0135,1.2,.95]];
const h=(i,x)=>{const[b,a,f,p]=L[i];return b-a*(.62*Math.sin(x*f+p)+.3*Math.sin(x*f*2.3+p*3)+.13*Math.sin(x*f*5.1+p*7))};
let X=120,Y=0,vx=60,vy=0,air=true,mx=null,ox=0;Y=-10;
const A=setup(c,176,(g,W,H,dt,still)=>{const F=3,R=5.5,sl=(h(F,X+1)-h(F,X-1))/2;ox+=((mx==null?0:(mx/W-.5))-ox)*Math.min(1,dt*4);
if(!still){if(mx!=null)vx+=Math.max(-1,Math.min(1,(mx-X)/60))*230*dt;else vx+=Math.sin(performance.now()/2600)*70*dt;vx-=0;if(!air)vx-=-sl*0+sl*-330*dt*1;vx*=1-.55*dt;X+=vx*dt;if(X<R){X=R;vx=Math.abs(vx)*.7}if(X>W-R){X=W-R;vx=-Math.abs(vx)*.7}
const gy=h(F,X)-R;if(air){vy+=520*dt;Y+=vy*dt;if(Y>=gy){Y=gy;if(vy>70)vy=-vy*.55;else{vy=0;air=false}}}else Y=gy;}else{X=W*.62;Y=h(F,X)-R}
for(let i=0;i<4;i++){const sh=ox*-[4,9,16,0][i];g.beginPath();for(let x=-4;x<=W+4;x+=3)g.lineTo(x,h(i,x+sh));g.lineTo(W+6,H+4);g.lineTo(-6,H+4);g.closePath();g.fillStyle='#0b0b0a';g.fill();
g.beginPath();for(let x=0;x<=W;x+=2)x?g.lineTo(x,h(i,x+sh)):g.moveTo(x,h(i,x+sh));g.strokeStyle=`rgba(232,230,225,${L[i][4]*.85})`;g.lineWidth=1;g.stroke()}
g.fillStyle='#c78a5c';g.beginPath();g.arc(X,Y,R,0,7);g.fill()});
c.style.touchAction='pan-y';c.style.cursor='pointer';c.addEventListener('pointermove',e=>mx=A.at(e)[0]);c.addEventListener('pointerleave',()=>mx=null);c.addEventListener('pointerdown',e=>{mx=A.at(e)[0];vy=-265;air=true;Y-=1})};
hills(document.getElementById('art'))})();
