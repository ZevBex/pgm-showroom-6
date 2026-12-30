'use strict';
const world=$('#world'), fx=$('#fx'), ctx=fx.getContext('2d'), target=$('#points'), pen=target.getContext('2d'), hit=$('#hit');
const {sin,cos,sqrt,abs,min,max,PI,random}=Math, tau=PI*2;
const clamp=x=>min(1,max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),lerp=(a,b,t)=>a+(b-a)*t;
const zones=[...new Set(P.map(p=>p.cat))].map(cat=>P.findIndex(p=>p.cat===cat));
const assets=atlas.map(({src})=>{let im=new Image();im.src=src;return im});
const clouds=new Map(),N=33000;
const orbitStars=Array.from({length:840},()=>[random(),random(),random(),random()]);
let W,H,D,scene='tee',chosen=0,t0=0,charging=false,power=0,launched=0,chargeAt,activeId,layer=0,spin=0,drag,px=.5,py=.5;
let reform=0;let angle=0,dest=0,frame=0,last=0,scheduled=false,clean=true,wheelAt=0;
const compact=()=>matchMedia('(max-width:740px),(max-aspect-ratio: 4/5)').matches;
const motion=()=>!document.hidden&&!modal.open&&mode==='show';
const run=()=>{if(!scheduled&&mode==='show'&&!document.hidden){scheduled=true;requestAnimationFrame(loop)}}
function fit(){
 W=world.clientWidth;H=world.clientHeight;if(!W||!H)return;
 D=min(1.6,devicePixelRatio,2100/W);
 fx.width=W*D;fx.height=H*D;ctx.setTransform(D,0,0,D,0,0);clean=true;
 if(scene==='lab')layerSize();
 if(scene==='orbit')angle=dest;
 align();run()
}
new ResizeObserver(fit).observe(world);
function cloudFor(i){
 if(clouds.has(i))return clouds.get(i);
 let im=assets[i];if(!im.naturalWidth)return;
 let c=document.createElement('canvas'),s=370,w=c.width=Math.round(s*im.width/max(im.width,im.height)),h=c.height=Math.round(s*im.height/max(im.width,im.height)),g=c.getContext('2d');
 g.drawImage(im,0,0,w,h);
 let raw=g.getImageData(0,0,w,h).data, map=[],edges=[],luma=new Float32Array(w*h);
 for(let j=0;j<w*h;j++)if(raw[j*4+3]>95){
  luma[j]=.2126*raw[j*4]+.7152*raw[j*4+1]+.0722*raw[j*4+2];map.push(j)
 }
 for(let j of map)if(j%w===0||(j+1)%w===0||j<w||j>=w*(h-1)||abs(luma[j-1]-luma[j+1])+abs(luma[j+w]-luma[j-w])>44||!raw[4*(j-1)+3]||!raw[4*(j+1)+3]||!raw[4*(j+w)+3]||!raw[4*(j-w)+3])edges.push(j);
 let dots=new Float32Array(N*8);
 for(let j=0;j<N;j++){
  let a=j<N*.20?edges:map,k=a[Math.floor(random()*a.length)],b=j*8;
  dots[b]=(k%w+random())/w-.5;dots[b+1]=(Math.floor(k/w)+random())/h-.5;
  dots[b+2]=luma[k]/255;dots[b+3]=random()*tau;dots[b+4]=random()*2-1;dots[b+5]=random();
  dots[b+6]=raw[k*4]-raw[k*4+1]>48?1:0;
  dots[b+7]=j<N*.2?1:0
 }
 let data={dots,ratio:w/h};clouds.set(i,data);return data
}
// One point per sample, with a spherical source and a textured, shallow relief target.
function particles(g,cx,cy,w,h,t,rot,outline=false,force=false){
 let data=cloudFor(slide);if(!data)return;
 const {dots:p,ratio}=data;w=min(w,h*ratio);h=w/ratio;
 let q=smooth(t),wave=sin(q*PI),size=max(w,h),radius=size*.43,ca=cos(rot),sa=sin(rot);
 const color=['#397a9f','#59aed8','#83cfe9','#a3e9ff','#edfdff','#ff5361','#fff'];
 const x0=px*W,y0=py*H;
 let count=outline?N*.2:compact()?16500:N;
 let dot=max(.9,min(2.25,size/230)),prev=-1;
 for(let j=0;j<count;j++){
  const k=j*8,bright=p[k+2],seed=p[k+5],v=p[k+4];
  let x=p[k]*w,y=p[k+1]*h,z=(bright-.44)*size*.072+v*size*.02;
  let X=x*ca+z*sa,Y=y,Z=z*ca-x*sa;
  let shade=outline?(bright>.6?4:2):p[k+6]?5:p[k+7]?4:Math.floor(bright*4.98);
  if(q<1){
   let a=p[k+3]+t*3.9+wave*(.9+seed*2),R=radius*sqrt(1-v*v);
   let ax=R*cos(a),ay=v*radius,az=R*sin(a),b=wave*(.6+seed*1.9);
   X=lerp(ax,X,q)+b*ax;Y=lerp(ay,Y,q)+b*ay*.65;Z=lerp(az,Z,q)+b*az;
   if(seed>q)shade=az>0?4:1;
  }
  let f=1/(1-Z/(size*2.8)),sx=cx+X*f,sy=cy+Y*f;
  if(force&&pointerSeen){let dx=sx-x0,dy=sy-y0,r=dx*dx+dy*dy,amp=max(0,1-r/7200);sx+=dx*amp*1.15;sy+=dy*amp*1.15}
  if(shade!==prev){g.fillStyle=color[shade];prev=shade}
  g.fillRect(sx,sy,dot*f,dot*f)
 }
}
function field(now){
 let tee=scene==='tee',n=tee?180:orbitStars.length;
 for(let i=0;i<n;i++){
  let [u,v,a,r]=orbitStars[i],x=u*W+(px-.5)*r*13,y=v*H+(py-.5)*r*9;
  if(tee){if(x<W*.4||y>H*.78)continue;y-=sin(now*.00055+u*18)*12}
  let k=r*r*(tee?2:1.4)+.4;
  ctx.fillStyle=i%9?'#b2efff':'#ffffff';ctx.globalAlpha=(.43+.4*sin(12*a+now*.0013))*min(1,r+.3);
  ctx.fillRect(x,y,k,k)
 }
 ctx.globalAlpha=1
}
// Shared particle travel between two photographed silhouettes. Positions stay in
// viewport fractions so the same dots can change destination during a gesture.
const changeMs=2000, labFormMs=changeMs, introFormSeconds=changeMs/1000;
let transition=null;
const palette=['#357fa9','#5bb8df','#87d9fa','#b1edff','#f1fcff','#ff5265'];
function boundsForShape(photo){
 const phone=compact(),lab=scene==='lab';
 let w,h,cx,cy;
 if(lab){
  const r=$('#specimen');
  w=r.offsetWidth;h=r.offsetHeight;cx=r.offsetLeft+w/2;cy=r.offsetTop+h/2;
  if(layer){w*=.95;h*=.93}
 }else{
  w=phone?W*.5:min(W*.34,H*.42);h=phone?min(W*.54,H*.31):min(W*.33,H*.37);
  cx=W*.5;cy=H*(phone?.385:.39)
 }
 w=min(w,h*photo.ratio);h=w/photo.ratio;
 return {cx,cy,w,h}
}
function cancelTransition(){
 transition=null;
 world.removeAttribute('data-changing');
 world.style.removeProperty('--reveal');
}
function beginTransition(from,to){
 const old=cloudFor(from),next=cloudFor(to);
 if(!old||!next||!W||!H){cancelTransition();return}
 const carry=transition?.drawn&&performance.now()-transition.start<changeMs*.86?transition.live:null;
 const outline=scene==='lab'&&layer===2;
 const n=outline?N/5:compact()?16500:N;
 const live=new Float32Array(n*2);
 transition={from,old,next,n,live,outline,carry,start:performance.now(),drawn:false,oldSpin:spin};
 world.dataset.changing='yes';world.style.setProperty('--reveal','0');
}
function drawTransition(now){
 const m=transition;
 const t=clamp((now-m.start)/changeMs);
 if(t>=1){cancelTransition();return}
 const reveal=smooth((t-.81)/.19),lit=m.carry?1:smooth(t/.135);
 world.style.setProperty('--reveal',reveal);
 const a=boundsForShape(m.old),b=boundsForShape(m.next),src=m.old.dots,dst=m.next.dots;
 const lab=scene==='lab',isCloud=lab&&layer!==0;
 const cx=b.cx,cy=b.cy,rx=lab?min(W*(compact()?.4:.235),H*.37):min(W*.285,H*.345),ry=lab?min(H*.25,rx*.91):min(H*.212,rx*.87);
 const size=max(b.w,b.h),oldSize=max(a.w,a.h);
 const oldRot=m.oldSpin+.17*sin(m.start*.001),newRot=spin+.17*sin(now*.001);
 const c0=cos(oldRot),s0=sin(oldRot),c1=cos(newRot),s1=sin(newRot);
 ctx.save();
 if(lit<1&&!isCloud){
  ctx.globalAlpha=1-lit;
  ctx.drawImage(assets[m.from],a.cx-a.w/2,a.cy-a.h/2,a.w,a.h)
 }
 const wave=sin(PI*t),dot=max(.94,min(2.24,lerp(oldSize,size,t)/222));
 const twist=t*4.5,flash=wave**2;
 let lastShade=-1;
 ctx.globalAlpha=(isCloud?1:lit)*(1-reveal);
 for(let j=0;j<m.n;j++){
  const k=j*8,u=j*2,seed=src[k+5],v=src[k+4];
  let x=src[k]*a.w,y=src[k+1]*a.h,tx=dst[k]*b.w,ty=dst[k+1]*b.h;
  if(isCloud){
   const z=((src[k+2]-.44)*.072+v*.02)*oldSize,nz=((dst[k+2]-.44)*.072+dst[k+4]*.02)*size;
   const f=1/(1-(z*c0-x*s0)/(2.8*oldSize)),nf=1/(1-(nz*c1-tx*s1)/(2.8*size));
   x=(x*c0+z*s0)*f;y*=f;tx=(tx*c1+nz*s1)*nf;ty*=nf
  }
  if(m.carry&&u<m.carry.length){x=m.carry[u]*W;y=m.carry[u+1]*H}
  const out=smooth((t-(m.carry?0:.085)-(.5+src[k])*.14)/.265);
  const into=smooth((t-.385-(.5+dst[k])*.118)/.245);
  // A stream of particles sweeps around the focal plane before settling.
  const rad=.09+.94*sqrt(seed);
  const theta=(j%3)*tau/3+rad*5.2-twist+v*.28;
  const z=sin(theta)*rad,f=1/(1-.18*z);
  const dx=(cos(theta)*rad+.085*cos(src[k+3]))*rx*f;
  const dy=(.74*z+.13*sin(src[k+3])+.09*v)*ry*f-.17*dx;
  x=lerp(lerp(x,dx,out),tx,into);y=lerp(lerp(y,dy,out),ty,into);
  m.live[u]=x/W;m.live[u+1]=y/H;
  const p=t<.5?src:dst;
  const shade=m.outline?(p[k+2]>.6?4:2):seed<flash*.995?(v>.93?5:z>0?4:1):p[k+6]?5:p[k+7]?4:Math.floor(p[k+2]*4.98);
  if(lastShade!==shade){ctx.fillStyle=palette[shade];lastShade=shade}
  let width=dot*(1+flash*(.37*z-.25));
  ctx.fillRect(cx+x,cy+y,width,width)
 }
 m.drawn=true;ctx.restore()
}
function drawOrbit(time){
 const small=compact(),center=W*.5,mid=H*.39;
 ctx.save();ctx.translate(center,mid);ctx.globalAlpha=.6;
 for(let j=0;j<3;j++){
  ctx.beginPath();ctx.ellipse(0,0,W*(.43+j*.098),H*(.16+j*.05),-.09,0,tau);
  ctx.strokeStyle=['#69cdeb4a','#69cdeb33','#69cdeb22'][j];ctx.lineWidth=.8;ctx.stroke()
 }
 ctx.restore();
 let progress=smooth((time-t0)/730);
 let a=angle,par=(px-.5)*.028;
 for(let i=0;i<P.length;i++){
  let b=$('#stars').children[i],d=((i-a+22.5)%15+15)%15-7.5,u=abs(d);
  if(u>2.85||(small&&u>1.55)){b.hidden=true;continue}
  b.hidden=false;
  let z=-(small?1.54:.75)*W*(u*.96+u*u*.24+(1-progress)*1.5*min(1,u));
  let scale=1+abs(z)/((small?1.15:.75)*W);
  let x=(small?.451:.313)*W*sin(min(u,2.65)*1.08)*Math.sign(d);
  if(u>1)x=(small?.398+.29*(u-1):.276+.145*(u-1))*W*Math.sign(d);
  let y=(u<=1?(small?-.062:.022)*u:(small?-.062:.022)-.163*(u-1))*H-.085*x;
  let alpha=clamp(1-(u*.184)-max(u-2,0)*.7);
  const dim=transition&&i!==slide?smooth((u-.23)/.7)*(.56+.44*smooth(((time-transition.start)/changeMs-.63)/.37)):1;
  b.style.opacity=alpha*(u<.01?1:progress)*dim;
  b.style.transform='translate(-50%,-50%) translate3d('+((x+par*W*(.3+u))*scale)+'px,'+y*scale+'px,'+z+'px) rotateY('+(-d*14+par*400)+'deg)';
  b.classList.toggle('center',i===slide);b.tabIndex=i===slide?0:-1
 }
}
function drawFlight(time){
 let t=(time-launched)/1000, duration=1.8-.45*power, f=clamp(t/duration),a=smooth(f),dt=t-duration;
 let pin=$('.pin'),B={width:pin.offsetWidth},sx=pin.offsetLeft,sy=pin.offsetTop;
 let cx=lerp(sx,W*.5,smooth(f*1.5)),cy=lerp(sy,H*.44,a)-sin(f*PI)*H*(.09+.1*power);
 if(dt<0){
  let sm=smooth((f-.16)*2.4);
  $('#course').style.opacity=1-sm;$('#course').style.transform='scale('+(1+.55*sm)+')';
  let r=lerp(B.width*.5,min(W,H)*.036,1-(1-f)**5);
  ctx.save();ctx.translate(cx,cy);
  for(let [x,y,k,b] of orbitStars.slice(0,370)){
   let v=(b+f*.86*(1+k))%1,rad=Math.pow(v,2)*max(W,H)*.94,dir=x*tau+f*.38;
   ctx.lineWidth=.55+k*1.5;ctx.strokeStyle=k>.88?'#ff4956':'#93e8ff';ctx.globalAlpha=v*sm;
   ctx.beginPath();ctx.moveTo(cos(dir)*rad,sin(dir)*rad);ctx.lineTo(cos(dir)*rad*(1.13+k*.3),sin(dir)*rad*(1.13+k*.3));ctx.stroke()
  }
  for(let i=0;i<10;i++){
   let m=(i/10+f*1.8)%1,R=Math.pow(m,2)*max(W,H)*.95,dir=i*2.4+f*.8;
   let im=assets[(slide+i+1)%15],size=R*.35;
   if(im.naturalWidth){ctx.globalAlpha=sm*clamp(m*2);ctx.drawImage(im,R*cos(dir)-size/2,R*sin(dir)-size/2,size,size*im.height/im.width)}
  }
  ctx.globalAlpha=1;ctx.rotate(f*7);ctx.shadowBlur=35;ctx.shadowColor='#57dcff';ctx.drawImage($('#sphere'),-r,-r,r*2,r*2);ctx.restore()
 }else{
  $('#course').style.opacity=0;
  const hold=.48,fadeStart=hold+introFormSeconds+.29,fadeTime=.55;
  let u=smooth(dt/.55),k=clamp((dt-hold)/introFormSeconds),sz=lerp(.085*min(W,H),min(W*.58,H*.45),u);
  let fade=smooth((dt-fadeStart)/fadeTime),im=assets[slide],box=compact()?[W*.5,min(W*.54,H*.31)]:[min(W*.34,H*.42),min(W*.33,H*.37)];
  let wid=lerp(sz,box[0],fade),hei=lerp(sz,box[1],fade),cy=H*(.43-.04*fade);
  if(im.naturalWidth&&fade>0){
   let sc=min(wid/im.width,hei/im.height);ctx.globalAlpha=fade;
   ctx.drawImage(im,(W-im.width*sc)/2,cy-im.height*sc/2,im.width*sc,im.height*sc)
  }
  ctx.globalAlpha=1-fade;
  particles(ctx,W*.5,cy,wid,hei,k,.27*sin(k*PI),false,true);ctx.globalAlpha=1;
  if(fade===1)enter('orbit',slide)
 }
}
function layerSize(){
 let box=target.getBoundingClientRect();if(!box.width)return;
 target.width=box.width*D;target.height=box.height*D;pen.setTransform(D,0,0,D,0,0)
}
function loop(now){
 scheduled=false;if(mode!=='show'||document.hidden||modal.open)return;
 const diff=now-last;
 if(diff<15){run();return}last=now;
 ctx.clearRect(0,0,W,H);
 field(now);
 if(scene==='tee'&&charging){
  power=clamp((now-chargeAt)/1450);hit.style.setProperty('--power',power);$('#hit span').textContent='Release · '+Math.round(power*100)+'%';
  const b=$('.pin').getBoundingClientRect(),box=world.getBoundingClientRect();
  ctx.beginPath();ctx.lineWidth=4;ctx.strokeStyle='#ff233b';ctx.arc(b.left+b.width/2-box.left,b.top+b.height/2-box.top,b.width*.64,-PI/2,power*tau-PI/2);ctx.stroke()
 }else if(scene==='flight')drawFlight(now);
 else if(scene==='orbit'){if(!drag)angle=lerp(angle,dest,1-Math.exp(-min(65,diff)/135));if(abs(dest-angle)<.0008)angle=dest;drawOrbit(now)}
 else if(scene==='lab'&&layer&&(!transition||now-transition.start>changeMs*.8)){
  let w=target.width/D,h=target.height/D;
  pen.clearRect(0,0,w,h);if(w>0)particles(pen,w/2,h/2,w*.95,h*.93,clamp((now-reform)/labFormMs),spin+(.17*sin(now*.001)),layer===2)
 }
 if(transition)drawTransition(now);
 if(motion()||charging||scene==='flight')run()
}
function play(on){
 clearInterval(timer);playing=on;
 $('#auto').innerHTML=icon(on?'pause':'play',16);$('#auto').setAttribute('aria-label',on?'Pause slideshow':'Play slideshow');
 if(on)timer=setInterval(()=>{if(motion())stepScene(1,false)},6300)
}
function cancelHit(){
 charging=false;activeId=null;world.classList.remove('charging');hit.style.setProperty('--power',0);$('#hit span').textContent='Hold to swing'
}
function hold(id){
 if(scene!=='tee'||charging||mode!=='show'||modal.open)return;
 activeId=id;chargeAt=performance.now();charging=true;power=0;world.classList.add('charging');run()
}
function release(id){
 if(!charging||id!==activeId)return;
 power=clamp((performance.now()-chargeAt)/1450);cancelHit();
 launched=performance.now();enter('flight',slide)
}
hit.onpointerdown=e=>{if(e.button!==0)return;hit.setPointerCapture(e.pointerId);hold(e.pointerId)};
hit.onpointerup=e=>release(e.pointerId);
hit.onpointercancel=hit.onlostpointercapture=e=>{if(e.pointerId===activeId)cancelHit()};
hit.oncontextmenu=e=>e.preventDefault();
const golfBall=$('.pin');
golfBall.onpointerdown=e=>{if(e.button!==0||scene!=='tee')return;golfBall.setPointerCapture(e.pointerId);hold(e.pointerId)};
golfBall.onpointerup=hit.onpointerup;
golfBall.onpointercancel=golfBall.onlostpointercapture=hit.onpointercancel;
golfBall.oncontextmenu=hit.oncontextmenu;
hit.onclick=e=>{if(!e.detail&&scene==='tee'){hold('click');release('click')}};
function pauseScene(){cancelHit();cancelTransition();play(false)}
function restoreScene(index){
 if(index===-1)enter('tee',0);
 else if(index!==null)enter('lab',index);
 else enter(scene==='flight'?'orbit':scene,slide);
 fit()
}
function align(){
 if($('#deck').hidden)return;
 let rail=$('#rail6'),b=rail.children[slide];
 [...rail.children].forEach((a,i)=>a.setAttribute('aria-pressed',i===slide));
 rail.scrollLeft+=b.getBoundingClientRect().left-rail.getBoundingClientRect().left+(b.offsetWidth-rail.offsetWidth)/2;
 $('#num').textContent=pad(slide+1)
}
function updateSelection(){
 if(scene!=='lab')return;
 let x=P[slide];$('#labSelect').innerHTML=x.variants.length>1?btn('detail',x.id,'Choose colour'+icon('forward',15)):addBtn(x,0,true)
}
function scan(){
 $('.laser').animate([{opacity:0,top:0},{opacity:1,offset:.22},{opacity:1,offset:.76},{opacity:0,top:'100%'}],{duration:1500,easing:'ease-in-out'})
}
function setLayer(n){
 layer=n;spin=0;reform=n===1&&!transition?performance.now():-labFormMs;$('#render').hidden=!!n;target.hidden=!n;
 $$('#layers button').forEach((b,i)=>b.setAttribute('aria-pressed',n===i));
 if(n){layerSize();cloudFor(slide)}else{
  const photo=$('#render');photo.style.transform='';photo.getAnimations().forEach(a=>a.cancel());
  if(!transition)animate(photo,[{opacity:.2,scale:.87},{opacity:1,scale:1}],680)
 }
 scan();run()
}
function renderLab(x,resetLayer){
 let entries=Object.entries(x.spec).filter(([k,v])=>k!=='Club types shown'&&v.length<55).slice(0,3);
 if(!entries.length)entries=[['Highlights',x.spec.Highlights]];
 $('#insight').innerHTML='<div class="eyebrow">'+esc(x.category)+' &nbsp; / &nbsp; '+(x.title===x.id?pad(slide+1):x.id)+'</div><h2>'+x.title.replace('|',' ')+'</h2><p>'+esc(x.subtitle)+'</p><div class="facts">'+entries.map(([k,v])=>'<div><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div><div class="ops">'+btn('detail',x.id,'View details'+icon('arrow',18),'primary')+heart(x.id,'circle')+vsBtn(x.id,true).replace('class="icon ','class="circle ')+'</div><div id="labSelect"></div>';
 $('#hotspot span').textContent=x.focus;$('#render').src=atlas[slide].src;$('#render').alt=x.name;
 updateSelection();setLayer(resetLayer?0:layer);
 $$('.facts div').forEach((b,i)=>animate(b,[{opacity:0,transform:'translateX(-20px)'},{opacity:1,transform:'none'}],510+170*i))
}
function nameplate(x){
 $('#overview').innerHTML='<small>'+esc(x.category)+(x.id===x.title?'':' &nbsp; / &nbsp; '+x.id)+'</small><h2>'+x.title.replace('|',' ')+'</h2><div class="ops"><button class="primary" data-do="lab">Enter lab '+icon('arrow',18)+'</button>'+heart(x.id,'circle')+btn('detail',x.id,icon('bag',19),'circle','Product details and selection')+'</div>';
 animate($('#overview'),[{opacity:.2,transform:'translateY(12px)'},{opacity:1,transform:'none'}],360)
}
function enter(next,i=slide){
 const prev=scene,oldSlide=slide;scene=next;slide=(i+15)%15;chosen=zones.findIndex(j=>P[j].cat===P[slide].cat);
 if(prev===scene&&oldSlide!==slide&&(scene==='orbit'||scene==='lab'))beginTransition(oldSlide,slide);
 else cancelTransition();
 if(prev!==scene){t0=performance.now();play(false);cancelHit()}
 let x=P[slide];world.dataset.view=scene;
 for(let k of ['tee','flight','orbit','lab'])$('#'+k).hidden=k!==scene;
 $('#deck').hidden=!['orbit','lab'].includes(scene);
 $('#course').hidden=!['tee','flight'].includes(scene);
 $('#sphere').style.opacity=scene==='flight'?0:1;
 $('#course').style.opacity=1;$('#course').style.transform='';
 $$('.destination').forEach(b=>b.innerHTML=esc(x.category)+icon('forward',16));
 if(scene==='flight'){
  $('.inflight small').textContent='Landing zone  /  '+pad(chosen+1);
  $('.inflight h2').textContent=x.category;cloudFor(slide)
 }
 if(scene==='orbit'){
  if(prev!=='orbit'){dest=angle=slide;t0=performance.now()}
  else dest+=((slide-dest%15+22)%15+15)%15-7;
  nameplate(x);
 }
 if(scene==='lab')renderLab(x,prev!=='lab');
 align();run()
}
function stepScene(d,manual=true){
 if(manual)play(false);
 if(scene==='tee'){cancelHit();enter('tee',zones[(chosen+d+zones.length)%zones.length])}
 else if(scene!=='flight')enter(scene,(slide+d+15)%15)
}
function zonePicker(){
 openPanel('Choose a category','<div class="zones">'+zones.map(i=>'<div>'+btn('zone',i,'<img alt="" src="'+atlas[i].src+'">'+esc(P[i].category),'','','aria-pressed="'+(P[i].cat===P[slide].cat)+'"')+('<div>'+P.map((p,k)=>p.cat===P[i].cat?btn('zone',k,p.id):'').join('')+'</div></div>')).join('')+'</div>','zones')
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;
 if(b.dataset.action==='zone'){modal.close();enter(scene,+b.dataset.v);return}
 const a=b.dataset.do,k=Number(b.dataset.k);
 if(!a)return;
 if(a!=='play')play(false);
 switch(a){
  case 'play':play(!playing);break;
  case 'choose':zonePicker();break;
  case 'prev':case 'next':stepScene(a==='next'?1:-1);break;
  case 'skip':case 'space':enter('orbit');break;
  case 'replay':enter('tee',slide);hit.focus({preventScroll:true});break;
  case 'layer':cancelTransition();setLayer(k);break;
  case 'lab':enter('lab');break;
  case 'focus':if(performance.now()-lastDrag<300)return;enter(k===slide?'lab':'orbit',k);break;
  case 'pick':enter(scene,k);break
 }
});
document.addEventListener('keydown',e=>{
 if(mode!=='show'||modal.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Space'&&scene==='tee'&&(e.target===hit||!e.target.closest('button')||!e.target.getClientRects().length)){e.preventDefault();if(!e.repeat)hold('space')}
 if(e.key==='Escape'){
  if(charging){cancelHit();return}
  if(transition){cancelTransition();angle=dest;return}
  if(scene==='flight'||scene==='lab')enter('orbit');else if(scene==='orbit')enter('tee',zones[chosen])
 }
});
document.addEventListener('keyup',e=>{if(e.code==='Space')release('space')});
window.addEventListener('blur',cancelHit);
document.addEventListener('visibilitychange',()=>{cancelHit();run()});
modal.addEventListener('close',run);
world.addEventListener('wheel',e=>{
 if(scene!=='orbit'||e.ctrlKey||modal.open||e.target.closest('#rail6'))return;
 let v=abs(e.deltaX)>abs(e.deltaY)?e.deltaX:e.deltaY;
 if(abs(v)<2)return;e.preventDefault();if(performance.now()-wheelAt<345)return;
 stepScene(Math.sign(v));wheelAt=performance.now()
},{passive:false});
let pointerSeen=false;let lastDrag=-1000;
world.onpointermove=e=>{
 pointerSeen=e.pointerType==='mouse';let b=world.getBoundingClientRect();px=(e.clientX-b.left)/W;py=(e.clientY-b.top)/H;
 if(e.pointerType==='mouse'){
  world.style.setProperty('--px',(px-.5)*14+'px');world.style.setProperty('--py',(py-.5)*10+'px')
 }
 if(!drag)return;
 let dx=e.clientX-drag.x;
 if(abs(dx)>9){lastDrag=performance.now();play(false)}
 if(scene==='lab'){
  if(layer){spin=drag.spin+dx*4/W;run()}
  else $('#render').style.transform='perspective(850px) rotateY('+max(-35,min(35,dx*.16))+'deg) rotateX('+max(-20,min(20,(drag.y-e.clientY)*.17))+'deg)'
 }else if(scene==='orbit'){angle=dest-max(-.95,min(.95,dx/min(460,W*.45)));run()}
};
for(let el of [$('.depth'),$('#specimen')]){
 el.onpointerdown=e=>{if(e.button!==0||e.target.closest('#hotspot'))return;drag={x:e.clientX,y:e.clientY,spin};e.target.setPointerCapture(e.pointerId)};
 el.onpointerup=e=>{
  if(!drag)return;let dx=e.clientX-drag.x;drag=null;
  if(scene==='orbit'&&abs(dx)>43)stepScene(dx>0?-1:1);
  if(scene==='lab'&&!layer){let im=$('#render');animate(im,[{transform:im.style.transform||'none'},{transform:'none'}]);im.style.transform=''}
 };
 el.onpointercancel=()=>{drag=null;$('#render').style.transform=''}
}
$('#stars').innerHTML=P.map((x,i)=>'<button data-do="focus" data-k="'+i+'" class="object" aria-label="'+esc(x.id+' · '+x.subtitle)+'"><img draggable="false" alt="" src="'+atlas[i].src+'"><span>'+x.id+'</span></button>').join('');
$('#rail6').innerHTML=P.map((x,i)=>'<button data-do="pick" data-k="'+i+'" aria-label="'+x.id+'" title="'+esc(x.id+' · '+x.subtitle)+'"><img draggable="false" src="'+atlas[i].src+'" alt=""></button>').join('');
assets.forEach(im=>im.onload=run);
switchMode('show',-1);


