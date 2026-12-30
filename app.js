'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const P=window.products,by=Object.fromEntries(P.map(x=>[x.id,x])),pad=n=>String(n).padStart(2,'0');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=(key,thumb=false)=>'media/'+key.replace('/','-')+(thumb?'.webp':'.jpg');
const paths={
 left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',arrow:'M5 19 19 5M6 5h13v13',
 back:'M15 5l-7 7 7 7',forward:'M9 5l7 7-7 7',heart:'M12 21 3 12C-3 5 6-1 12 6c6-7 15-1 9 6Z',
 compare:'M3 5h7v14H3zM14 5h7v14h-7z',bag:'M4 7h16l1 14H3L4 7Zm4 2V6a4 4 0 1 1 8 0v3',
 full:'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',shrink:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 close:'M5 5l14 14M19 5 5 19',plus:'M5 12h14M12 5v14',check:'M4 13l5 5L20 6',
 search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21',
 tiles:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',rows:'M3 5h18M3 12h18M3 19h18',
 play:'M7 4l12 8-12 8Z',pause:'M7 5v14M17 5v14',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'
};
function icon(k,n=20){return `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${k==='pause'?3:1.7}" stroke-linecap="round" stroke-linejoin="round" fill="${k==='play'?'currentColor':'none'}"><path d="${paths[k]}"/></svg>`}
function btn(a,val,html,cl='',label='',attrs=''){return `<button type="button" data-action="${a}" data-v="${esc(val)}" class="${cl}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''} ${attrs}>${html}</button>`}
const modal=$('#modal'),zoom=$('#zoom'),notice=$('#notice');
const key='pgm.digital.tour.6.0.pilot15';
let list=[],liked=[],vs=[],storage=true,slide=0,mode='show',category='all',layout='cards',playing=false,timer,msgTimer,selected,variant=0,photos=[],photo=0,view='',diff=false,origin='',lastScroll=0;
try{
 const data=JSON.parse(localStorage.getItem(key)||'{}');
 liked=(data.liked||[]).filter(id=>by[id]);vs=(data.vs||[]).filter(id=>by[id]).slice(0,4);
 list=(data.list||[]).filter(z=>by[z.id]?.variants[z.v]&&Number.isInteger(z.qty)&&z.qty>0);
}catch{storage=false}
function flash(s){clearTimeout(msgTimer);(modal.open?modal:document.body).append(notice);notice.textContent=s;notice.className='on';msgTimer=setTimeout(()=>notice.className='',2200)}
function persist(){
 try{localStorage.setItem(key,JSON.stringify({liked,vs,list}));storage=true}catch{storage=false;flash('Storage unavailable. Export your selection before closing.')}
}
function animate(el,frames,duration=450){el.animate(frames,{duration,easing:'cubic-bezier(.19,.75,.22,1)'})}
function tools(){
 $('#tools').innerHTML=btn('saved','',icon('heart')+'<b>'+liked.length+'</b>','','Favourites')+
 btn('compare','',icon('compare')+'<b>'+vs.length+'</b>','','Compare')+
 btn('list','',icon('bag')+'<span>Selection</span><b>'+list.length+'</b>','pill','Selection list')
}
function heart(id,cl='icon'){let on=liked.includes(id);return btn('like',id,icon('heart'),cl+' heart'+(on?' liked':''),on?'Remove favourite':'Save favourite','aria-pressed="'+on+'"')}
function vsBtn(id,compact=false){let on=vs.includes(id);return btn('vs',id,icon('compare',18)+(compact?'':'<span>Compare</span>'),(compact?'icon ':'')+(on?'on':''),on?'Remove from comparison':'Add to comparison','aria-pressed="'+on+'"')}
function addBtn(x,v=0,detail=false){
 let on=list.some(z=>z.id===x.id&&(detail?z.v===v:true));
 if(!detail&&x.variants.length>1)return btn('detail',x.id,icon('plus',16)+'Options');
 return btn(on?'list':'add',x.id,icon(on?'check':'plus',17)+(detail?(on?'View selection':'Add to selection'):(on?'View':'Add')),detail?'pill dark':'')
}
function sync(){
 persist();tools();updateSelection();
 $$('[data-action=like]').forEach(b=>{let on=liked.includes(b.dataset.v);b.classList.toggle('liked',on);b.setAttribute('aria-pressed',on);b.title=on?'Remove favourite':'Save favourite';b.setAttribute('aria-label',b.title)});
 $$('[data-action=vs]').forEach(b=>{let on=vs.includes(b.dataset.v);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.title=on?'Remove from comparison':'Add to comparison';b.setAttribute('aria-label',b.title)});
}
function switchMode(next,i=null){
 if(modal.open)modal.close();play(false);
 if(mode==='grid'&&next!=='grid')lastScroll=scrollY;
 mode=next;document.body.classList.toggle('browse',next==='grid');
 for(const k of ['show','grid']){$('#'+k).hidden=k!==mode;$('nav [data-action='+k+']').setAttribute('aria-pressed',k===mode)}
 if(mode==='show'){restoreScene(i)}else{pauseScene();filters();results()}
 scrollTo(0,mode==='grid'?lastScroll:0);
 animate($('#'+mode),[{opacity:.4},{opacity:1}],380)
}
function filters(){
 const cats=[['all','All products'],...new Map(P.map(x=>[x.cat,x.category]))];
 $('#filters').innerHTML=cats.map(([id,n])=>btn('filter',id,esc(n),'','','aria-pressed="'+(id===category)+'"')).join('')
}
function card(x){
 return `<article class="card" data-id="${x.id}">
 ${btn('detail',x.id,`<span class="frame"><img src="${url(x.variants[0].file,true)}" alt=""><img class="alt" loading="lazy" src="${url(x.hero,true)}" alt=""></span><span class="desc"><small>${x.id} &nbsp; · &nbsp; ${esc(x.category)}</small><b>${esc(x.id==='P8'?'P8 Performance Package':x.name)}</b></span>`,'open')}
 ${heart(x.id)}<div class="actions">${vsBtn(x.id)}${addBtn(x)}</div></article>`
}
function empty(title,hint,a='reset',label='Browse collection'){return `<div class="empty"><h2>${title}</h2><p>${hint}</p>${btn(a,'',label,'pill dark')}</div>`}
function results(){
 let terms=$('#search').value.toLowerCase().trim().split(/\s+/);
 const found=P.filter(x=>(category==='all'||x.cat===category)&&terms.every(t=>[x.id,x.name,x.category,x.cn,x.aliases,x.desc,x.groupName,x.focus,...Object.values(x.spec)].join(' ').toLowerCase().includes(t)));
 $('#count').textContent=found.length+' product'+(found.length===1?'':'s');
 $('#results').className=layout;$('#results').innerHTML=found.map(card).join('')||empty('No matches','Try another model or category.','reset','Reset filters');
 $$('.layouts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.action===layout));
}
function openPanel(title,body,type,back=false){
 if(!modal.open)play(false);
 view=type;notice.className='';document.body.append(notice);
 modal.innerHTML=`<div class="mhead"><div>${back?btn('return','',icon('back'),'icon','Go back'):''}<h2 id="mtitle">${esc(title)}</h2></div>${btn('close','',icon('close'),'icon','Close')}</div><div class="mbody">${body}</div>`;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 animate($('.mbody'),[{opacity:.25,transform:'translateY(12px)'},{opacity:1,transform:'none'}],330)
}
function detail(x,v=0,feature=false){
 origin=modal.open&&['saved','compare','list'].includes(view)?view:'';
 selected=x;variant=v;photos=[...new Set([...x.variants.map(z=>z.file),...x.details.map(z=>z.file),...x.scene])];photo=photos.indexOf(feature?x.feature:x.variants[v].file);
 openPanel(x.category+'  /  '+x.id,`<div class="product"><div class="viewer">
 <div class="picture"><button data-action="zoom" aria-label="Enlarge photo"><img alt=""></button>${btn('zoom','',icon('full',18),'icon','Zoom')}</div>
 <div class="line picbar">${btn('photoPrev','',icon('left'),'icon','Previous photo')}<span class="muted"></span>${btn('photoNext','',icon('right'),'icon','Next photo')}</div>
 <div class="thumbs">${photos.map((f,i)=>btn('photo',i,`<img src="${url(f,true)}" alt="">`,'','Photo '+(i+1))).join('')}</div></div>
 <div class="info"><div class="kicker">${x.id}</div><h2>${esc(x.name)}</h2><p>${esc(x.desc)}</p>
 <div class="choices"></div><div class="actions"></div>
 ${btn('showItem',x.id,'View in showroom'+icon('arrow',15),'link')}
 ${x.id==='P8'?'<details class="planner"><summary>Room dimensions</summary><div id="roomPanel"></div></details>':''}<dl>${Object.entries(x.spec).map(([k,value])=>`<div><dt>${esc(k)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl></div></div>`,'detail',!!origin);
 if(x.id==="P8")roomPanel();picture(photo);swipes(document.querySelector(".picture"),d=>picture(photo+d))
}
function detailActions(){
 let x=selected;$('.info .actions').innerHTML=addBtn(x,variant,true)+heart(x.id)+vsBtn(x.id,true);
 const swatches={'Black':'#17181d','Black/white':'linear-gradient(135deg,#17181d 50%,white 50%)','Black/blue':'linear-gradient(135deg,#17181d 50%,#8fc6e5 50%)','White':'white'};
 $('.choices').hidden=x.variants.length<2;
 $('.choices').innerHTML=x.variants.map((v,i)=>btn('photo',i,`<i style="background:${swatches[v.label]}"></i>${esc(v.label)}`,'','','aria-pressed="'+(i===variant)+'"')).join('')
}
function picture(i){
 photo=(i+photos.length)%photos.length;
 const f=photos[photo],x=selected,v=x.variants.findIndex(z=>z.file===f);
 if(v!==-1)variant=v;
 const label=x.details.find(d=>d.file===f)?.caption||x.variants[v]?.label||'';
 const img=$('.picture img');img.src=url(f);img.alt=x.id+' '+(label||x.name);
 animate(img,[{opacity:.4,scale:1.04},{opacity:1,scale:1}],360);
 $('.picbar span').textContent=(label?label+'  ·  ':'')+pad(photo+1)+' / '+pad(photos.length);
 const thumbs=$('.thumbs');[...thumbs.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===photo));
 const b=thumbs.children[photo];thumbs.scrollLeft+=b.getBoundingClientRect().left-thumbs.getBoundingClientRect().left-thumbs.clientWidth/2+b.offsetWidth/2;
 detailActions();
 if(zoom.open)zoomPhoto()
}
function zoomPhoto(){
 zoom.innerHTML=`<div class="viewport"><img src="${url(photos[photo])}" alt="${esc(selected.name)}"></div>${btn('closeZoom','',icon('close'),'circle','Close zoom')}${btn('photoPrev','',icon('left'),'circle','Previous photo')}${btn('photoNext','',icon('right'),'circle','Next photo')}`;
 if(!zoom.open)zoom.showModal();
 const im=$('#zoom img');
 const pan=e=>{im.style.transformOrigin=e.clientX/innerWidth*100+'% '+e.clientY/innerHeight*100+'%'};
 im.onclick=e=>{pan(e);im.classList.toggle('large')};im.onpointermove=e=>{if(im.classList.contains('large'))pan(e)}
}
function favourites(){
 openPanel('Favourites · '+liked.length,liked.length?'<div class="rows">'+liked.map(id=>card(by[id])).join('')+'</div>':empty('No favourites yet','Use the heart to save a product here.'),'saved')
}
function compare(){
 const xs=vs.map(id=>by[id]),keys=[...new Set(xs.flatMap(x=>Object.keys(x.spec)))];
 const rows=keys.map(k=>[k,xs.map(x=>x.spec[k]??'—')]).filter(([,r])=>!diff||new Set(r).size>1);
 openPanel('Compare · '+vs.length+' / 4',xs.length?`<div class="tail"><div class="line">${btn('reset','','Add products','pill dark')+btn('diff','',diff?'Show all specifications':'Differences only','pill outline','','aria-pressed="'+diff+'"')}</div>${btn('clearVs','','Clear comparison','link')}</div>
 <p class="muted">${xs.length===1?'Choose one more product to see differences.':'Shaded rows show differences. A dash means the specification is unavailable.'}</p>
 <div class="tablewrap"><table style="min-width:${130+xs.length*185}px"><thead><tr><th scope="col">Product</th>${xs.map(x=>`<th scope="col">${btn('detail',x.id,`<img src="${url(x.variants[0].file,true)}" alt=""><b>${x.id}</b>${esc(x.name)}`,'open')}<div class="line">${btn('vs',x.id,'Remove','link')+btn('detail',x.id,'Details','link')}</div></th>`).join('')}</tr></thead>
 <tbody>${rows.map(([k,r])=>`<tr class="${new Set(r).size>1?'diff':''}"><th scope="row">${esc(k)}</th>${r.map(v=>'<td>'+esc(v)+'</td>').join('')}</tr>`).join('')}</tbody></table></div>${rows.length?'':'<p>No differing specifications.</p>'}`:empty('Compare products','Choose up to four products using the compare icon.'),'compare')
}
function selection(){
 openPanel('Selection · '+list.length,list.length?`<div class="tail"><div class="line">${btn('export','',icon('download',17)+'Export CSV','pill dark')+btn('print','','Print / PDF','pill outline')}</div>${btn('reset','','Add more products','link')}</div>
 <p class="muted" style="margin-bottom:16px">${storage?'Saved in this browser. Export a copy to share your selection.':'Storage unavailable. Export a copy before closing.'}</p>${list.map(({id,v,qty,note},i)=>{
 const x=by[id],z=x.variants[v];
 return `<div class="entry"><img src="${url(z.file,true)}" alt="">${btn('entry',i,`<strong>${id} ${esc(z.label)}</strong>${esc(x.name)}`,'open')}
 <label>Qty<input type="number" min="1" max="999999" step="1" data-i="${i}" value="${qty}"><span class="printval" hidden>${qty}</span></label>
 <label>Notes<textarea data-i="${i}" rows="1" maxlength="500" placeholder="Size, colour…">${esc(note)}</textarea><span class="printval" hidden>${esc(note)}</span></label>${btn('remove',i,icon('close'),'icon','Remove '+id)}</div>`}).join('')}`:empty('Your selection is empty','Add a product or choose a bag colour to get started.'),'list')
}
function exportCSV(){
 const rows=[['Model','Category','Product','Variant','Quantity','Notes'],...list.map(z=>{let x=by[z.id];return [z.id,x.category,x.name,x.variants[z.v].label,z.qty,z.note]})];
 const csv=rows.map(r=>r.map(v=>{let t=String(v);if(/^\s*[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}).join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));a.download='PGM-Selection.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
modal.addEventListener('input',e=>{
 const f=e.target;if(!f.matches('[data-i]'))return;
 const row=list[+f.dataset.i];
 if(f.type==='number'){if(!f.validity.valid||!f.value)return;row.qty=Number(f.value)}else row.note=f.value;
 f.nextElementSibling.textContent=f.value;persist()
});
modal.addEventListener('focusout',e=>{const f=e.target;if(f.matches('input[data-i]')&&list[+f.dataset.i])f.value=list[+f.dataset.i].qty});
function fly(source){
 if(modal.open)return;
 const img=source.closest('.card')?.querySelector('img'),dst=$('#tools .pill');if(!img)return;
 const a=img.getBoundingClientRect(),b=dst.getBoundingClientRect(),el=img.cloneNode();document.body.append(el);
 el.style.cssText='position:fixed;z-index:8;pointer-events:none;background:white;object-fit:contain;border-radius:50%;width:74px;height:74px;top:0;left:0';
 el.animate([{transform:'translate('+(a.left+a.width/2-37)+'px,'+(a.top+a.height/2-37)+'px)'},{transform:'translate('+(b.left+b.width/2-37)+'px,'+(b.top+b.height/2-37)+'px) scale(.24)',opacity:.1}],{duration:540,easing:'ease-in-out'}).onfinish=()=>el.remove()
}
function add(id,b){
 let v=modal.open&&view==='detail'?variant:0;
 if(list.some(z=>z.id===id&&z.v===v))return selection();
 list.push({id,v,qty:1,note:''});fly(b);sync();
 if(mode==='grid')results();
 if(modal.open){if(view==='detail')detailActions();if(view==='saved')favourites()}
 flash(id+' added to selection')
}
function reset(){category='all';$('#search').value='';lastScroll=0;switchMode('grid');scrollTo(0,0);$('#filters').scrollLeft=0}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-action]');if(!b)return;
 let {action:a,v}=b.dataset;let n=Number(v);
 switch(a){
 case 'home':switchMode('show',-1);break;
 case 'show':case 'grid':if(mode!==a)switchMode(a);break;
 case 'showItem':switchMode('show',P.indexOf(by[v]));break;
 case 'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{flash('Full screen is unavailable in this browser.')}break;
 case 'feature':detail(P[slide],0,true);break;
 case 'detail':detail(by[v]);break;
 case 'photo':picture(n);break;
 case 'roomType':roomType=n;roomPanel();break;
 case 'roomSize':roomSize=n;roomPanel();break;
 case 'photoPrev':case 'photoNext':picture(photo+(a==='photoPrev'?-1:1));break;
 case 'zoom':zoomPhoto();break;
 case 'closeZoom':zoom.close();break;
 case 'close':modal.close();break;
 case 'return':({list:selection,saved:favourites,compare})[origin]();break;
 case 'filter':category=v;$$('#filters button').forEach(el=>el.setAttribute('aria-pressed',el===b));results();break;
 case 'cards':case 'rows':layout=a;results();break;
 case 'reset':reset();break;
 case 'top':scrollTo({top:0,behavior:'smooth'});break;
 case 'like':liked=liked.includes(v)?liked.filter(id=>id!==v):[...liked,v];sync();if(modal.open&&view==='saved')favourites();else flash(liked.includes(v)?'Saved to favourites':'Removed from favourites');break;
 case 'saved':favourites();break;
 case 'vs':
 if(vs.includes(v))vs=vs.filter(id=>id!==v);else if(vs.length<4)vs.push(v);else return flash('Compare up to four products at a time.');
 sync();if(modal.open&&view==='compare'){diff=false;compare()}else flash(vs.includes(v)?'Added to comparison · '+vs.length+' / 4':'Removed from comparison');break;
 case 'compare':diff=false;compare();break;
 case 'diff':diff=!diff;compare();break;
 case 'clearVs':vs=[];sync();compare();break;
 case 'list':selection();break;
 case 'add':add(v,b);break;
 case 'entry':detail(by[list[n].id],list[n].v);break;
 case 'remove':list.splice(n,1);sync();if(mode==='grid')results();selection();break;
 case 'export':exportCSV();break;
 case 'print':window.print();break
 }
});
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='/'&&!modal.open){e.preventDefault();switchMode('grid');$('#search').focus();return}
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 const step=e.key==='ArrowRight'?1:-1;
 if(modal.open){if(view==='detail'){e.preventDefault();picture(photo+step)}}else if(mode==='show'){e.preventDefault();stepScene(step)}
});
document.addEventListener('fullscreenchange',()=>{const full=!!document.fullscreenElement;$('.full').innerHTML=icon(full?'shrink':'full');$('.full').setAttribute('aria-label',full?'Exit fullscreen':'Fullscreen')});
if(!document.fullscreenEnabled)$('.full').hidden=true;
modal.addEventListener('click',e=>{if(e.target!==modal)return;let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()});
modal.addEventListener('close',()=>{view='';notice.className='';document.body.append(notice)});
$('#search').oninput=results;
function swipes(el,cb){
 let start;el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 el.addEventListener('touchend',e=>{if(!start)return;let t=e.changedTouches[0],dx=t.clientX-start.clientX;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(t.clientY-start.clientY)*1.6)cb(dx<0?1:-1);start=null},{passive:true})
}
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
tools();


let roomType=0,roomSize=1;
function roomPanel(){
 const r=window.roomSizes[roomType],dims=r.slice(1+3*roomSize,4+3*roomSize),[d,w,h]=dims;
 const pt=(x,y,z)=>[155+(x-w/2)*20-(y-d/2)*16,119+(x-w/2)*6+(y-d/2)*6-z*21].join(',');
 const corners=z=>[pt(0,0,z),pt(w,0,z),pt(w,d,z),pt(0,d,z)].join(' ');
 const shape=z=>roomType?'Q'+pt(w/2,-.95,z)+' '+pt(w,0,z):'L'+pt(w,0,z);
 const row=(action,labels,value)=>'<div class="choices">'+labels.map((n,i)=>btn(action,i,n,'','','aria-pressed="'+(i===value)+'"')).join('')+'</div>';
 $('#roomPanel').innerHTML=row('roomType',['Flat screen','Curved screen'],roomType)+row('roomSize',['Minimum','Standard','Optimal'],roomSize)+`<svg class="room" viewBox="0 0 310 184" role="img" aria-label="${r[0]} screen room">
 <g fill="none" stroke="#818896"><polygon points="${corners(0)}" fill="#303c39"/><polygon points="${corners(h)}" stroke-dasharray="3 3"/>
 ${[[0,0],[w,0],[w,d],[0,d]].map(([x,y])=>`<path d="M${pt(x,y,0)}L${pt(x,y,h)}"/>`).join('')}
 <path d="M${pt(0,0,0)}${shape(0)}L${pt(w,0,h)}${roomType?'Q'+pt(w/2,-.95,h)+' '+pt(0,0,h):'L'+pt(0,0,h)}Z" fill="#a1c1c9" stroke="#e4edf4"/>
 <path d="M${pt(w/2,0,0)}L${pt(w/2,d,0)}" stroke="#f4fcfd" stroke-dasharray="4 4"/></g></svg>
 <div class="dims">${['Depth','Width','Height'].map((n,i)=>`<span>${n}<b>${dims[i].toFixed(1)} m</b></span>`).join('')}</div><small class="muted">Whole-room dimensions. Confirm swing clearance and equipment placement with your installer.</small>`;
 animate($('.room'),[{opacity:.45,scale:.96},{opacity:1,scale:1}],310)
}
$('#results').addEventListener('pointermove',e=>{
 const f=e.target.closest('.frame');
 if(!f||e.pointerType!=='mouse'||layout!=='cards')return;
 let r=f.getBoundingClientRect();
 f.style.transform='perspective(750px) rotateX('+((.5-(e.clientY-r.top)/r.height)*6)+'deg) rotateY('+(((e.clientX-r.left)/r.width-.5)*7)+'deg)';
});
$('#results').addEventListener('pointerout',e=>{
 const f=e.target.closest('.frame');if(f&&!f.contains(e.relatedTarget))f.style.transform=''
});
