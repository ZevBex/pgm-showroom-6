'use strict';
const world=$('#world'), fx=$('#fx'), ctx=fx.getContext('2d'), target=$('#points'), pen=target.getContext('2d'), hit=$('#hit');
const {sin,cos,sqrt,abs,min,max,PI,random}=Math, tau=PI*2;
const clamp=x=>min(1,max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),lerp=(a,b,t)=>a+(b-a)*t;
const allTour=P.map((x,i)=>i),tourById=new Map(P.map(x=>[x.uid,x.index]));
let positions=new Map(allTour.map(i=>[i,i])),tour=allTour,tourCategory='all',tourTitle='',cursor=0,requestId=0,requested=null,tourRev=0,renderedRev=-1;
const mod=(n,l)=>((n%l)+l)%l;
const at=n=>tour[mod(n,tour.length)];
function useTour(numbers,cat='all',title=''){
 if(!numbers.length)return;
 tour=numbers;positions=new Map(tour.map((i,n)=>[i,n]));tourCategory=cat;tourTitle=title;tourRev++;
}
const zones=[...new Set(P.map(p=>p.cat))].map(cat=>P.findIndex(p=>p.cat===cat));
const assets=[],artCache=new Map(),pending=new Map();
const starNodes=new Map(),firstLoads=new Set();
const currentArt=i=>assets[i]?.naturalWidth?assets[i].src:url(P[i].variants[0].file,true);
const markReady=(i,im)=>{
 assets[i]=im;artCache.set(i,im);
 const node=starNodes.get(i);if(node)node.querySelector('img').src=im.src;
 const thumb=$('#rail6 [data-k="'+i+'"] img');if(thumb)thumb.src=im.src;
 if(scene==='lab'&&slide===i)$('#render').src=im.src;
 if(artCache.size>48)for(const k of artCache.keys()){
  if(k===slide||k===requested||starNodes.has(k)||k===transition?.from||firstLoads.has(k)||railItems.has(k))continue;
  assets[k]=null;artCache.delete(k);if(artCache.size<=40)break
 }
};
function registerArt(idx,src){
 const i=by[raw[idx].uid].index,task=pending.get(i);if(!task)return;
 const im=new Image();
 im.onload=()=>{markReady(i,im);pending.delete(i);task.resolve(true);run()};
 im.onerror=()=>{pending.delete(i);task.resolve(false)};
 im.src=src
}
function prepare(i){
 if(assets[i]?.naturalWidth)return Promise.resolve(true);
 if(pending.has(i))return pending.get(i).promise;
 let resolve;const promise=new Promise(r=>resolve=r);
 pending.set(i,{resolve,promise});
 registerArt(P[i].idx,'art/'+P[i].idx+'.webp');return promise
}
function selectProduct(next,i){
 const ticket=++requestId;requested=i;
 const accept=ready=>{
  if(ticket!==requestId||mode!=='show')return;
  requested=null;
  if(!ready)flash('Preview unavailable. Open details for the original photos.');
  present(next,i)
 };
 if(next==='tee'||next==='flight'||assets[i]?.naturalWidth)accept(true);
 else prepare(i).then(accept)
}
function showFromDetail(x){
 if(mode==='grid'&&found.includes(x))useTour(found.map(r=>r.index),category,'Collection');
 else if(!tour.includes(x.index))useTour(allTour);
 switchMode('show',x.index)
}
function showResults(){
 if(!found.length)return;
 useTour(found.map(r=>r.index),category,'Collection');
 switchMode('show',tour[page*batch]??tour[0])
}
function starPool(){
 const keep=new Set(),mid=Math.round(angle);
 for(let offset=-4;offset<=4;offset++)keep.add(at(mid+offset));
 keep.add(slide);
 for(const [i,node] of starNodes)if(!keep.has(i)){node.remove();starNodes.delete(i)}
 for(const i of keep)if(!starNodes.has(i)){
  const x=P[i],b=document.createElement('button');b.className='object';b.dataset.do='focus';b.dataset.k=i;
  b.setAttribute('aria-label',captionFor(x)+' · '+x.subtitle);
  b.innerHTML='<img draggable="false" alt=""><span>'+esc(x.id)+'</span>';
  b.querySelector('img').src=currentArt(i);
  $('#stars').append(b);starNodes.set(i,b);prepare(i)
 }
}
let railItems=new Set();
function rail(){
 const el=$('#rail6'),limit=15,first=max(0,min(tour.length-limit,cursor-7));
 railItems=new Set(tour.slice(first,first+limit));
 el.innerHTML=Array.from(railItems,i=>{
  prepare(i);
  const x=P[i];
  return '<button data-do="pick" data-k="'+i+'" aria-pressed="'+(i===slide)+'" title="'+esc(captionFor(x)+' · '+x.subtitle)+'" aria-label="'+esc(captionFor(x))+'"><img draggable="false" alt="" src="'+currentArt(i)+'"></button>'
 }).join('');
 const b=el.querySelector('[aria-pressed=true]');
 if(b)el.scrollLeft+=b.getBoundingClientRect().left-el.getBoundingClientRect().left+(b.offsetWidth-el.offsetWidth)/2;
 $('#num').textContent=pad(cursor+1);$('#tourTotal').textContent=fmt(tour.length);
 for(let b of $$('#deck .circle'))b.disabled=tour.length===1
}
function enter(next,i=slide){
 if(!tour.includes(i))useTour(allTour);
 selectProduct(next,i)
}
function startZone(cat){
 const matches=lookup('',cat,'','',P);
 useTour(matches.map(x=>x.index),cat);
 enter(scene,tour[0])
}
function zonePicker(){
 const c=catBy[tourCategory],active=c?.id||'all';
 openPanel('Explore the showroom',
  '<div class="zoneSearch"><label class="search">'+icon('search')+'<input type="search" id="zoneQuery" aria-label="Find a product" placeholder="Search 1,066 products"></label>'+
  '<select id="zoneCat" aria-label="Category">'+options([['all','All categories'],...categories.map(c=>[c.id,categoryLabel(c)])],active)+'</select>'+
  '<select id="zoneSub" aria-label="Product type">'+typeOptions(active,'')+'</select></div>'+
  '<div class="zones" id="tiles">'+zones.map(i=>{const x=P[i],c=catBy[x.cat];return btn('zone',c.id,'<img alt="" src="'+currentArt(i)+'">'+esc(c.name)+'<small>'+c.n+' styles</small>','','','aria-pressed="'+(c.id===tourCategory)+'"')}).join('')+'</div>'+
  '<div id="zbar"></div><div id="zoneList"></div><div id="zpages"></div>','zones');
 let batch=[],pos=0;
 const query=$('#zoneQuery'),cat=$('#zoneCat'),sub=$('#zoneSub');
 function paint(){
  const total=Math.ceil(batch.length/24);
  $('#zbar').innerHTML='<strong>'+fmt(batch.length)+' styles</strong>'+(batch.length?btn('viewZone','','Explore results'+icon('right',17),'pill dark'):'')+btn('allZone','','All 1,066','link');
  $('#zoneList').innerHTML=batch.slice(pos*24,pos*24+24).map(x=>{
   const z=record(x,cat.value);
   return btn('openZone',x.index,'<img loading="lazy" src="'+url(z.variants[0].file,true)+'" alt=""><span><b>'+esc(captionFor(x))+'</b>'+esc(z.name)+'</span>','','','aria-pressed="'+(x.index===slide)+'"')
  }).join('')||'<p class="muted">Try another model or category.</p>';
  $('#zpages').innerHTML=total>1?btn('zBack','',icon('left'),'icon','Previous page',pos?'':'disabled')+'<span>'+(pos+1)+' / '+total+'</span>'+btn('zForward','',icon('right'),'icon','Next page',pos<total-1?'':'disabled'):''
 }
 function refresh(){
  pos=0;sub.hidden=cat.value==='all';
  $('#tiles').hidden=!!query.value||!!sub.value;
  batch=lookup(query.value,cat.value,sub.value,'',P);paint()
 }
 cat.onchange=()=>{sub.innerHTML=typeOptions(cat.value,'');refresh()};
 sub.onchange=query.oninput=refresh;
 $('.mbody').onclick=e=>{
  let b=e.target.closest('[data-action]');if(!b)return;
  let {action:a,v}=b.dataset;
  if(a==='zBack'||a==='zForward'){pos+=a==='zBack'?-1:1;paint();$('#zbar').scrollIntoView({block:'center'});return}
  if(a==='zone'||a==='allZone'){modal.close();startZone(a==='zone'?v:'all');return}
  if(a==='openZone'||a==='viewZone'){
   useTour(batch.map(z=>z.index),cat.value,query.value||sub.value?'Search':'');
   modal.close();enter(scene,a==='openZone'?+v:tour[0])
  }
 };
 refresh()
}

const clouds=new Map(),N=33000;
const orbitStars=Array.from({length:840},()=>[random(),random(),random(),random()]);
let W,H,D,scene='tee',chosen=0,t0=0,charging=false,power=0,launched=0,chargeAt,activeId,layer=0,spin=0,drag,px=.5,py=.5;
let angle=0,dest=0,reform=0,last=0,scheduled=false,wheelAt=0;
const compact=()=>matchMedia('(max-width:740px),(max-aspect-ratio: 4/5)').matches;
const motion=()=>!document.hidden&&!modal.open&&mode==='show';
const run=()=>{if(!scheduled&&mode==='show'&&!document.hidden){scheduled=true;requestAnimationFrame(loop)}}
function fit(){
 W=world.clientWidth;H=world.clientHeight;if(!W||!H)return;
 D=min(1.6,devicePixelRatio,2100/W);
 fx.width=W*D;fx.height=H*D;ctx.setTransform(D,0,0,D,0,0);
 if(scene==='lab')layerSize();
 if(scene==='orbit'){angle=dest;previousMid=null}

 align();run()
}
new ResizeObserver(fit).observe(world);
function cloudFor(i){
 if(clouds.has(i))return clouds.get(i);
 let im=assets[i];if(!im?.naturalWidth)return;
 let c=document.createElement('canvas'),s=370,w=c.width=Math.round(s*im.width/max(im.width,im.height)),h=c.height=Math.round(s*im.height/max(im.width,im.height)),g=c.getContext('2d');
 g.drawImage(im,0,0,w,h);
 let raw=g.getImageData(0,0,w,h).data, map=[],edges=[],luma=new Float32Array(w*h);
 for(let j=0;j<w*h;j++)if(raw[j*4+3]>95){
  luma[j]=.2126*raw[j*4]+.7152*raw[j*4+1]+.0722*raw[j*4+2];map.push(j)
 }
 for(let j of map)if(j%w===0||(j+1)%w===0||j<w||j>=w*(h-1)||abs(luma[j-1]-luma[j+1])+abs(luma[j+w]-luma[j-w])>44||!raw[4*(j-1)+3]||!raw[4*(j+1)+3]||!raw[4*(j+w)+3]||!raw[4*(j-w)+3])edges.push(j);
 if(!map.length)return; if(!edges.length)edges=map;
 let dots=new Float32Array(N*8);
 for(let j=0;j<N;j++){
  let a=j<N*.20?edges:map,k=a[Math.floor(random()*a.length)],b=j*8;
  dots[b]=(k%w+random())/w-.5;dots[b+1]=(Math.floor(k/w)+random())/h-.5;
  dots[b+2]=luma[k]/255;dots[b+3]=random()*tau;dots[b+4]=random()*2-1;dots[b+5]=random();
  dots[b+6]=raw[k*4]-raw[k*4+1]>48?1:0;
  dots[b+7]=j<N*.2?1:0
 }
 let data={dots,ratio:w/h};clouds.set(i,data);if(clouds.size>9)clouds.delete(clouds.keys().next().value);return data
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
 const home=scene==='universe',tee=scene==='tee',portrait=home&&compact();
 const n=tee?180:home?min(680,Math.round(W*H/2150)):orbitStars.length;
 for(let i=0;i<n;i++){
  let [u,v,a,r]=orbitStars[i],x=u*W+(px-.5)*r*13,y=v*H+(py-.5)*r*9;
  if(tee){if(x<W*.4||y>H*.78)continue;y-=sin(now*.00055+u*18)*12}
  let k=r*r*(home?1.12:tee?2:1.4)+.4;
  let strength=1;
  if(home){
   const dx=(u-(portrait?.5:.70))/(portrait?.36:.18),dy=(v-(portrait?.26:.39))/(portrait?.22:.32);
   strength=(.19+.54*min(1,dx*dx+dy*dy))*(v>.77?.37:1);
   if(!portrait&&u<.45)strength*=.68;
   if(transition)strength*=.45;
  }
  ctx.fillStyle=i%9?'#b2efff':'#ffffff';ctx.globalAlpha=strength*(.43+.4*sin(12*a+now*.0013))*min(1,r+.3);
  ctx.fillRect(x,y,k,k)
 }
 ctx.globalAlpha=1
}
// Shared particle travel between two photographed silhouettes. Positions stay in
// viewport fractions so the same dots can change destination during a gesture.
const changeMs=2000, labFormMs=changeMs, introFormSeconds=changeMs/1000;
let transition=null;
const palette=['#357fa9','#5bb8df','#87d9fa','#b1edff','#f1fcff','#ff5265'];
function categoryBounds(idx){
 const r=$('#system').getBoundingClientRect(),box=world.getBoundingClientRect();
 const framed=photoArt.has(P[idx].idx);
 return {w:r.width*(framed?.86:idx===0?1.05:.96),h:r.height*(framed?.74:[9,10,11].includes(idx)?.78:idx===0?.9:.87),
  cx:r.left-box.left+r.width*(idx===0?.555:.5),cy:r.top-box.top+r.height*.5}
}
function boundsForShape(photo){
 const phone=compact(),lab=scene==='lab';
 let w,h,cx,cy;
 if(scene==='universe'){
  const idx=transition?.old===photo?transition.from:spot;
  ({w,h,cx,cy}=categoryBounds(idx));
 }else if(lab){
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
  ctx.save();ctx.translate(a.cx,a.cy);if(scene==='universe'&&m.from===0)ctx.rotate(.15708);ctx.drawImage(assets[m.from],-a.w/2,-a.h/2,a.w,a.h);ctx.restore()
 }
 const wave=sin(PI*t),dot=max(.94,min(2.24,lerp(oldSize,size,t)/222));
 const twist=t*4.5,flash=wave**2;
 let lastShade=-1;
 ctx.globalAlpha=(isCloud?1:lit)*(1-reveal);
 for(let j=0;j<m.n;j++){
  const k=j*8,u=j*2,seed=src[k+5],v=src[k+4];
  let x=src[k]*a.w,y=src[k+1]*a.h,tx=dst[k]*b.w,ty=dst[k+1]*b.h;
  if(scene==='universe'){
   const a0=m.from===0?.15708:0,a1=spot===0?.15708:0;
   if(a0){let ox=x;x=ox*.98769-y*.15643;y=ox*.15643+y*.98769}
   if(a1){let nx=tx;tx=nx*.98769-ty*.15643;ty=nx*.15643+ty*.98769}
  }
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
let previousMid=null;
function drawOrbit(time){
 if(!positions.has(slide))return;
 const small=compact(),center=W*.5,mid=H*.39;
 ctx.save();ctx.translate(center,mid);ctx.globalAlpha=.6;
 for(let j=0;j<3;j++){
  ctx.beginPath();ctx.ellipse(0,0,W*(.43+j*.098),H*(.16+j*.05),-.09,0,tau);
  ctx.strokeStyle=['#69cdeb4a','#69cdeb33','#69cdeb22'][j];ctx.lineWidth=.8;ctx.stroke()
 }
 ctx.restore();
 let progress=smooth((time-t0)/730);
 let a=angle,par=(px-.5)*.028;
 if(previousMid!==Math.round(a)||renderedRev!==tourRev){previousMid=Math.round(a);renderedRev=tourRev;starPool()}
 for(let [i,b] of starNodes){
  const count=tour.length,d=mod(positions.get(i)-a+count/2,count)-count/2,u=abs(d);
  if(u>2.85||(small&&u>1.55)){b.hidden=true;continue}
  b.hidden=false;
  let z=-(small?1.85:.75)*W*(u*.96+u*u*.24+(1-progress)*1.5*min(1,u));
  let scale=1+abs(z)/((small?1.15:.75)*W);
  let x=(small?.432:.313)*W*sin(min(u,2.65)*1.08)*Math.sign(d);
  if(u>1)x=(small?.381+.29*(u-1):.276+.145*(u-1))*W*Math.sign(d);
  let y=(u<=1?(small?-.062:.022)*u:(small?-.062:.022)-.163*(u-1))*H-.085*x;
  let alpha=clamp(1-(u*.184)-max(u-2,0)*.7);
  const dim=transition&&i!==slide?smooth((u-.23)/.7)*(.56+.44*smooth(((time-transition.start)/changeMs-.63)/.37)):1;
  b.style.opacity=alpha*(u<.01?1:progress)*dim;
  b.style.transform='translate(-50%,-50%) translate3d('+((x+par*W*(.3+u))*scale)+'px,'+y*scale+'px,'+z+'px) rotateY('+(-d*14+par*400)+'deg)';
  b.classList.toggle('center',i===slide);b.tabIndex=i===slide?0:-1
 }
}
function finishIntro(){enter('universe',slide)}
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
   let im=assets[(slide+i+1)%P.length]||assets[(i+1)%15],size=R*.35;
   if(im?.naturalWidth){ctx.globalAlpha=sm*clamp(m*2);ctx.drawImage(im,R*cos(dir)-size/2,R*sin(dir)-size/2,size,size*im.height/im.width)}
  }
  ctx.globalAlpha=1;ctx.rotate(f*7);ctx.shadowBlur=35;ctx.shadowColor='#57dcff';ctx.drawImage($('#sphere'),-r,-r,r*2,r*2);ctx.restore()
 }else{
  $('#course').style.opacity=0;
  const hold=.48,fadeStart=hold+introFormSeconds+.29,fadeTime=.55;
  let u=smooth(dt/.55),k=clamp((dt-hold)/introFormSeconds),sz=lerp(.085*min(W,H),min(W*.58,H*.45),u);
  const fade=smooth((dt-fadeStart)/fadeTime),im=assets[slide];
  const box=fade>0?categoryBounds(slide):{cx:W*.5,cy:H*.43,w:sz,h:sz};
  const wid=lerp(sz,box.w,fade),hei=lerp(sz,box.h,fade);
  const centerX=lerp(W*.5,box.cx,fade),centerY=lerp(H*.43,box.cy,fade);
  ctx.save();
  if(fade>0&&slide===0){
   ctx.translate(centerX,centerY);ctx.rotate(.15708*fade);ctx.translate(-centerX,-centerY)
  }
  if(im?.naturalWidth&&fade>0){
   let sc=min(wid/im.width,hei/im.height);ctx.globalAlpha=fade;
   ctx.drawImage(im,centerX-im.width*sc/2,centerY-im.height*sc/2,im.width*sc,im.height*sc)
  }
  ctx.globalAlpha=1-fade;
  particles(ctx,centerX,centerY,wid,hei,k,.27*sin(k*PI),false,fade===0);ctx.restore();
  if(fade===1&&requested===null)finishIntro()
 }
}
function layerSize(){
 let box=target.getBoundingClientRect();if(!box.width)return;
 target.width=box.width*D;target.height=box.height*D;pen.setTransform(D,0,0,D,0,0)
}
// Keep the light and the CSS ring in the same local plane, including tilt and parallax.
function trackLight(name,period,phase){
 const track=document.createElement('span'),tile=document.createElement('canvas'),g=tile.getContext('2d');
 track.className='lightTrack '+name;track.setAttribute('aria-hidden','true');
 track.append(tile);$('#globe').append(track);
 const steps=512,arc=new Float64Array(steps+1);
 let rx,ry,length=0,radius,tail,scale,halo;
 new ResizeObserver(([{contentRect:{width:w,height:h}}])=>{
  if(w<2||h<2){length=0;return}
  rx=(w-1)/2;ry=(h-1)/2;
  // Equal arc distances prevent the light from slowing down at the narrow ends.
  for(let i=1;i<=steps;i++){
   const a=tau*(i-.5)/steps;
   arc[i]=arc[i-1]+Math.hypot(rx*sin(a),ry*cos(a))*tau/steps
  }
  length=arc[steps];tail=min(156,length*.08);scale=min(1,max(.72,w/620));
  // Only redraw a small transparent tile around the moving light.
  radius=Math.ceil(tail+18);
  tile.width=tile.height=Math.ceil(radius*2*min(2,devicePixelRatio));
  tile.style.width=tile.style.height=2*radius+'px';
  const d=tile.width/(2*radius);
  g.setTransform(d,0,0,d,tile.width/2,tile.height/2);g.lineCap='round';
  halo=g.createRadialGradient(0,0,0,0,0,17*scale);
  halo.addColorStop(0,'white');halo.addColorStop(.14,'white');halo.addColorStop(.21,'#bcf6ff');
  halo.addColorStop(.4,'#5ccfff99');halo.addColorStop(1,'#249bff00');
  draw(trackElapsed)
 }).observe(track);
 function angleAt(distance){
  if(distance<0)distance+=length;
  let lo=0,hi=steps;
  while(hi-lo>1){const mid=(hi+lo)>>1;if(arc[mid]<distance)lo=mid;else hi=mid}
  return (lo+(distance-arc[lo])/(arc[hi]-arc[lo]))*tau/steps
 }
 function draw(now){
  if(!length)return;
  const s=(now/period+phase)%1*length,a=angleAt(s),x=rx*cos(a),y=ry*sin(a);
  tile.style.transform='translate('+(rx+.5+x-radius)+'px,'+(ry+.5+y-radius)+'px)';
  g.clearRect(-radius,-radius,2*radius,2*radius);
  g.beginPath();g.moveTo(0,0);
  let dx,dy;
  for(let i=1;i<=48;i++){
   const b=angleAt(s-tail*i/48);
   dx=rx*cos(b)-x;dy=ry*sin(b)-y;g.lineTo(dx,dy)
  }
  const fade=g.createLinearGradient(0,0,dx,dy);
  fade.addColorStop(0,'#fff');fade.addColorStop(.24,'#d6faff');
  fade.addColorStop(.55,'#84eaffed');fade.addColorStop(.8,'#4ecbff83');fade.addColorStop(1,'#42baff00');
  g.strokeStyle=fade;
  g.lineWidth=12*scale;g.globalAlpha=.09;g.stroke();
  g.lineWidth=6*scale;g.globalAlpha=.32;g.stroke();
  g.globalAlpha=1;g.lineWidth=2.6*scale;g.stroke();
  g.fillStyle=halo;g.fillRect(-17,-17,34,34)
 }
 return draw
}
let trackElapsed=0,trackFrame=0;
const trackLights=[trackLight('inner',19000,.39),trackLight('outer',25000,.94)];
function loop(now){
 scheduled=false;if(mode!=='show'||document.hidden||modal.open)return;
 if(scene==='universe'){
  // Resume gently after a slow first paint or time spent off the page.
  trackElapsed+=min(64,now-trackFrame);trackFrame=now;
  for(const draw of trackLights)draw(trackElapsed)
 }
 const diff=now-last;
 if(diff<(scene==='universe'&&!transition?40:15)){run();return}last=now;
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
 for(const b of $$('[data-do=play]')){
  b.innerHTML=icon(on?'pause':'play',16);b.setAttribute('aria-label',on?'Pause slideshow':'Play slideshow')
 }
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
function pauseScene(){requested=null;requestId++;cancelHit();cancelTransition();play(false)}
function restoreScene(index){
 if(index==='tee'){useTour(families[chosen],categorySet[chosen][0]);enter('tee',slide)}
 else if(index==='categories'||index===null)enter('universe',slide);
 else enter('universe',index);
 fit()
}
function align(){
 if($('#deck').hidden)return;
 rail()
}
function updateSelection(){
 if(scene==='universe'){productActions(P[slide]);return}
 if(scene!=='lab')return;
 let x=P[slide];$('#labSelect').innerHTML=needsOptions(x)?btn('detail',x.uid,'Choose options'+icon('forward',15)):addBtn(x,0,true)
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
 const z=record(x,tourCategory);let entries=Object.entries(z.spec).filter(([k,v])=>k!=='Club types shown'&&String(v).length<55).slice(0,3);
 if(!entries.length)entries=[['Type',group(z)]];
 $('#insight').innerHTML='<div class="eyebrow">'+esc(catBy[z.cat].name)+' &nbsp; / &nbsp; '+esc(x.title===x.id?(disambig(x)||'#'+ref(x)):captionFor(x))+'</div><h2>'+esc(x.title.replace('|',' '))+'</h2><p>'+esc(z===x?x.subtitle:z.name)+'</p><div class="facts">'+entries.map(([k,v])=>'<div><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div><div class="ops">'+btn('detail',x.uid,'View details'+icon('arrow',18),'primary')+heart(x.uid,'circle')+vsBtn(x.uid,true).replace('class="icon ','class="circle ')+'</div><div id="labSelect"></div>';
 $('#hotspot span').textContent=x.focus;$('#render').src=currentArt(slide);$('#render').alt=x.name;
 updateSelection();setLayer(resetLayer?0:layer);
 $$('.facts div').forEach((b,i)=>animate(b,[{opacity:0,transform:'translateX(-20px)'},{opacity:1,transform:'none'}],510+170*i))
}
function nameplate(x){
 const z=record(x,tourCategory),label=[catBy[z.cat].name,disambig(x)].filter(Boolean).join(' · ');
 const block=$('#overview');
 block.style.setProperty('--model-length',Math.max(6,z.id.length));
 block.innerHTML='<small>'+esc(label)+'</small><h2>'+esc(z.id)+'</h2>'+
  '<div class="ops"><button class="primary" data-do="lab">Enter lab '+icon('arrow',18)+'</button>'+
  heart(x.uid,'circle')+btn('detail',x.uid,icon('bag',19),'circle','Product details and selection')+'</div>';
 animate(block,[{opacity:.2,transform:'translateY(12px)'},{opacity:1,transform:'none'}],360)
}
function present(next,i){
 const prev=scene,oldSlide=slide;scene=next;slide=i;cursor=tour.indexOf(i);
 const shown=record(P[slide],tourCategory);chosen=zones.findIndex(j=>P[j].cat===shown.cat);
 if(scene==='tee'||scene==='flight')prepare(i);
 if(scene==='lab'||scene==='orbit')for(let n=-3;n<=3;n++)prepare(at(cursor+n));
 if(prev===scene&&oldSlide!==slide&&(scene==='universe'||scene==='orbit'||scene==='lab'))beginTransition(oldSlide,slide);
 else cancelTransition();
 if(prev!==scene){t0=performance.now();play(false);cancelHit()}
 let x=P[slide];world.dataset.view=scene;
 world.classList.toggle('wideTitle',x.title.length>=9);
 world.classList.toggle('photoArt',photoArt.has(x.idx));
 for(let k of ['universe','tee','flight','orbit','lab'])$('#'+k).hidden=k!==scene;
 // Measure the product's landing position without showing its controls during flight.
 if(scene==='flight')$('#universe').hidden=false;
 $('#deck').hidden=scene!=='orbit'&&scene!=='lab';
 $('#course').hidden=!['tee','flight'].includes(scene);
 $('#sphere').style.opacity=scene==='flight'?0:1;
 $('#course').style.opacity=1;$('#course').style.transform='';
 $$('.destination').forEach(b=>b.innerHTML=esc(catBy[shown.cat].name)+icon('forward',16));
 if(scene==='flight'){
  $('.inflight small').textContent='Landing zone  /  '+pad(chosen+1);
  $('.inflight h2').textContent=catBy[shown.cat].name;cloudFor(slide)
 }
 if(scene==='orbit'){
  let delta=mod(cursor-dest+tour.length/2,tour.length)-tour.length/2;
  if(prev!=='orbit'||renderedRev!==tourRev||abs(delta)>3){dest=angle=cursor;t0=performance.now();previousMid=null}
  else dest+=delta;
  starPool();
  nameplate(x);
 }
 if(scene==='lab'){remember(x);renderLab(x,prev!=='lab')}
 if(scene==='universe')showWorld(chosen,prev==='flight'||(prev==='universe'&&oldSlide!==slide));
 align();run()
}
function stepScene(d,manual=true){
 if(manual)play(false);
 if(scene==='tee'){cancelHit();startZone(P[zones[mod(chosen+d,zones.length)]].cat)}
 else if(scene!=='flight'&&tour.length>1)enter(scene,at((requested==null?cursor:tour.indexOf(requested))+d))
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;

 const a=b.dataset.do,k=Number(b.dataset.k);
 if(!a)return;
 if(a!=='play')play(false);
 switch(a){
  case 'play':play(!playing);break;
  case 'choose':zonePicker();break;
  case 'prev':case 'next':stepScene(a==='next'?1:-1);break;
  case 'skip':finishIntro();break;
  case 'overview':if(b.id!=='globe'||!e.detail||performance.now()-lastDrag>300)enter('orbit');break;
  case 'product':enter('universe');break;
  case 'focus':
   if(e.detail&&performance.now()-lastDrag<300)return;
   if(k===slide)enter('lab');else enter('orbit',k);
   break;
  case 'replay':enter('tee',slide);hit.focus({preventScroll:true});break;
  case 'layer':cancelTransition();setLayer(k);break;
  case 'lab':enter('lab');break;
  case 'pick':enter(scene,k);break
 }
});
document.addEventListener('keydown',e=>{
 if(mode!=='show'||modal.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Space'&&scene==='tee'&&(e.target===hit||!e.target.closest('button')||!e.target.getClientRects().length)){e.preventDefault();if(!e.repeat)hold('space')}
 if(e.key==='Escape'){
  if(charging){cancelHit();return}
  if(transition){cancelTransition();angle=dest;return}
  if(scene==='flight'||scene==='tee')finishIntro();
  else if(scene==='lab')enter('orbit');
  else if(scene==='orbit')enter('universe');
  else if(scene==='universe')enter('tee',slide)
 }
});
document.addEventListener('keyup',e=>{if(e.code==='Space')release('space')});
window.addEventListener('blur',cancelHit);
document.addEventListener('visibilitychange',()=>{cancelHit();run()});
modal.addEventListener('close',run);
world.addEventListener('wheel',e=>{
 if(!['universe','orbit'].includes(scene)||e.ctrlKey||modal.open||e.target.closest('#planets,#rail6'))return;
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
for(let el of [$('.depth'),$('#globe'),$('#specimen')]){
 el.onpointerdown=e=>{if(e.button!==0||e.target.closest('#hotspot'))return;drag={x:e.clientX,y:e.clientY,spin};e.target.setPointerCapture(e.pointerId)};
 el.onpointerup=e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;
  if((scene==='universe'||scene==='orbit')&&abs(dx)>43&&abs(dx)>abs(dy)*1.25){
   lastDrag=performance.now();stepScene(dx>0?-1:1)
  }
  if(scene==='orbit')run();
  if(scene==='lab'&&!layer){let im=$('#render');animate(im,[{transform:im.style.transform||'none'},{transform:'none'}]);im.style.transform=''}
 };
 el.onpointercancel=()=>{drag=null;$('#render').style.transform='';run()}
}
for(let i=0;i<15;i++){firstLoads.add(i);prepare(i)}
initStudio();switchMode('show','tee');


