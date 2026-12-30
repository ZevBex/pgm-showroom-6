'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const pad=n=>String(n).padStart(2,'0');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=(key,thumb=false)=>'photos/'+key+'.webp';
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
const key='pgm.digital.tour.7.0.full1066';
let plans=[],plan=0,recent=[],initialState={},list=[],liked=[],vs=[],storage=true,slide=0,mode='show',category='all',layout='cards',playing=false,timer,msgTimer,selected,variant=0,photos=[],photo=0,view='',diff=false,origin='',lastScroll=0;
try{
 const data=JSON.parse(localStorage.getItem(key)||'{}');
 liked=(data.liked||[]).filter(id=>by[id]);vs=(data.vs||[]).filter(id=>by[id]).slice(0,4);
 plans=(data.plans||[]).map(p=>({name:p.name,items:p.items.filter(z=>by[z.id]?.variants[z.v]&&Number.isInteger(z.qty)&&z.qty>0)}))
 plan=plans[data.plan]?data.plan:0;recent=(data.recent||[]).filter(id=>by[id]);initialState=data.filters||{};
}catch{storage=false}
if(!plans.length)plans.push({name:'Selection 01',items:[]});list=plans[plan].items;
function flash(s){clearTimeout(msgTimer);(modal.open?modal:document.body).append(notice);notice.textContent=s;notice.className='on';msgTimer=setTimeout(()=>notice.className='',2200)}
function persist(){
 try{localStorage.setItem(key,JSON.stringify({liked,vs,plans,plan,recent,filters:filterState()}));storage=true}catch{storage=false;flash('Storage unavailable. Export your selection before closing.')}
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
 let on=list.some(z=>z.id===x.uid&&(detail?z.v===v&&(!modal.open||view!=='detail'||z.opt===optionText()):true));
 if(!detail&&needsOptions(x))return btn('detail',x.uid,icon('plus',16)+'Options');
 return btn(on?'list':'add',x.uid,icon(on?'check':'plus',17)+(detail?(on?'View selection':'Add to selection'):(on?'View':'Add')),detail?'pill dark':'')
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
 if(mode==='show'){restoreScene(i)}else{pauseScene();filters();results();const f=$('#filters'),active=f.querySelector('[aria-pressed=true]');f.scrollLeft+=active.getBoundingClientRect().left-f.getBoundingClientRect().left-24}
 scrollTo(0,mode==='grid'?lastScroll:0);
 animate($('#'+mode),[{opacity:.4},{opacity:1}],380)
}
let sub='',order='',page=0,found=[],photoSet=[],infoCat='',comparePackages=false;
const batch=32;
function filters(){
 renderFacets();
 const c=catBy[category];
 $('#filters').innerHTML=[['all','All products'],...categories.map(z=>[z.id,z.name])].map(([id,n])=>btn('filter',id,esc(n),'','','aria-pressed="'+(id===category)+'"')).join('');
 $('#sub').hidden=!c;$('#sub').innerHTML=typeOptions(category,sub);
 $('#order').innerHTML=options([['','Recommended'],['id','Model A–Z'],...(category==='clubs'?[['loft','Lowest loft first']]:[]),['weight','Lightest first'],['heavy','Heaviest first'],['photos','Most photos']],order);
 $('#categoryTools').innerHTML=(category==='simulators'?btn('packages','','Compare P8 packages','link'):'')+(c?pdfLink(c,'PDF catalogue'):btn('pdf','','PDF catalogues'+icon('arrow',15),'link'));
}
function card(x){
 const z=record(x,category),f=z.variants[0].file,alt=z===x?x.hero:z.scene[0];
 const title=[z.id,disambig(x),group(z)].filter(Boolean).join(' · ');
 const line=Object.entries(z.spec).slice(0,3).map(([k,v])=>'<span>'+esc(k)+' &nbsp; <b>'+esc(v)+'</b></span>').join('');
 const info='<span class="frame"><img loading="lazy" src="'+url(f,true)+'" alt="">'+(alt&&alt!==f?'<img loading="lazy" class="alt" src="'+url(alt,true)+'" alt="">':'')+'</span><span class="desc"><small>'+esc(title)+'</small><b>'+esc(z.name)+'</b></span><span class="lineSpecs">'+line+'</span>';
 return '<article class="card" data-id="'+x.uid+'">'+btn('detail',x.uid,info,'open')+heart(x.uid)+btn('quick',x.uid,icon('plus',15)+'Quick pick','quick7')+'<div class="actions">'+vsBtn(x.uid)+addBtn(x)+'</div></article>'
}
function empty(title,hint,a='reset',label='Browse collection'){return '<div class="empty"><h2>'+title+'</h2><p>'+hint+'</p>'+btn(a,'',label,'pill dark')+'</div>'}
function results(){
 found=matches();
 const total=Math.ceil(found.length/batch);
 page=Math.min(page,Math.max(0,total-1));persist();
 $('#count').textContent=fmt(found.length)+' product'+(found.length===1?'':'s');
 $('#results').className=layout;
 $('#results').innerHTML=found.slice(page*batch,(page+1)*batch).map(card).join('')||empty('No matches','Try another model or category.','reset','Reset filters');
 watchCards();$('#pages').hidden=total<2;
 $('#pages').innerHTML=btn('page',page-1,icon('left'),'icon','Previous page',page===0?'disabled':'')+'<label>Page <select aria-label="Go to page" id="pageNumber">'+options(Array.from({length:total},(_,i)=>[i,i+1]),String(page))+'</select> of '+total+'</label>'+btn('page',page+1,icon('right'),'icon','Next page',page+1>=total?'disabled':'');
 $('#tourResults').hidden=!found.length;
 $$('.layouts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.action===layout))
}
$('#sub').onchange=e=>{sub=e.target.value;page=0;results()};
$('#order').onchange=e=>{order=e.target.value;page=0;results()};
$('#pages').onchange=e=>goPage(+e.target.value);
function goPage(n){page=n;results();scrollTo(0,0)}
function categoryChange(v){
 criteria={};category=v;order=sub='';page=0;
 let el=$('#filters'),left=el.scrollLeft;
 filters();el.scrollLeft=left;results()
}
function openPanel(title,body,type,back=false){
 if(!modal.open)play(false);
 modal.dataset.panel=type;view=type;notice.className='';document.body.append(notice);
 modal.innerHTML=`<div class="mhead"><div>${back?btn('return','',icon('back'),'icon','Go back'):''}<h2 id="mtitle">${esc(title)}</h2></div>${btn('close','',icon('close'),'icon','Close')}</div><div class="mbody">${body}</div>`;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 animate($('.mbody'),[{opacity:.25,transform:'translateY(12px)'},{opacity:1,transform:'none'}],330)
}
function detailExtras(z,x){
 return (x.alt?'<div class="infoTabs">'+parts(x).map(a=>btn('source',a.cat,esc(catBy[a.cat].name),'','','aria-pressed="'+(a.cat===z.cat)+'"')).join('')+'</div>':'')+
 '<div class="kicker">'+esc(captionFor(x))+'</div><h2>'+esc(z.name)+'</h2><p>'+esc(z.desc)+'</p>'+
 (z.features?.length?'<ul>'+z.features.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul>':'')
}
function showInfo(z){
 const x=selected;infoCat=z.cat;
 $('#mtitle').textContent=catBy[z.cat].name+'  /  '+z.id;
 const planner=z.cat==='simulators'?'<details class="planner"><summary>P8 room dimensions</summary><div id="roomPanel"></div></details>':'';
 const nav=btn('adjacent',-1,icon('left',16)+'Previous style')+btn('adjacent',1,'Next style'+icon('right',16));
 $('.info').innerHTML=detailExtras(z,x)+'<div class="choices"></div><div id="custom"></div><div class="actions"></div>'+
 '<div class="infoLinks">'+btn('showItem',x.uid,'View in showroom'+icon('arrow',15),'link')+pdfLink(catBy[z.cat],'PDF catalogue')+(z.cat==='simulators'?btn('packages','','Compare P8 packages','link'):'')+'</div>'+planner+
 '<dl>'+Object.entries(z.spec).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'+junior(z)+
 (neighbours().length>1?'<div class="neighbours">'+nav+'</div>':'');
 if(planner)roomPanel()
}
function neighbours(){
 if(origin==='recent')return recent.map(id=>by[id]);
 if(origin==='saved')return liked.map(id=>by[id]);
 if(origin==='list')return [...new Set(list.map(z=>by[z.id]))];
 if(origin==='compare')return comparePackages?P.filter(x=>x.id==='P8'):vs.map(k=>by[k]);
 if(mode==='grid'&&found.includes(selected))return found;
 return tour.includes(selected.index)?tour.map(i=>P[i]):P
}
function adjacent(n){
 const a=neighbours(),x=a[(a.indexOf(selected)+n+a.length)%a.length],back=origin;
 detail(x,0,false,back)
}
function detail(x,v=0,feature=false,back){
 origin=back??(modal.open&&['saved','compare','list','recent'].includes(view)?view:'');
 remember(x);picked={};selected=x;variant=v;photoSet=x.imgs;photos=photoSet.map(p=>p.file);
 const z=origin==='list'?x:record(x,mode==='grid'?category:tourCategory);
 photo=photos.indexOf(feature?x.feature:z.variants[v]?.file||x.variants[v].file);
 if(photo<0)photo=0;
 const viewer='<div class="picture"><button data-action="zoom" aria-label="Enlarge photo"><img alt=""></button>'+btn('zoom','',icon('full',18),'icon','Zoom')+'</div>'+
 '<div class="line picbar">'+btn('photoPrev','',icon('left'),'icon','Previous photo',photos.length===1?'disabled':'')+'<span class="muted"></span>'+btn('photoNext','',icon('right'),'icon','Next photo',photos.length===1?'disabled':'')+'</div>'+
 '<div class="thumbs">'+photos.map((f,i)=>btn('photo',i,'<img src="'+url(f,true)+'" alt="">','','Photo '+(i+1))).join('')+'</div>';
 openPanel(x.category+' / '+x.id,'<div class="product"><div class="viewer">'+viewer+'</div><div class="info"></div></div>','detail',!!origin);
 infoCat='';picture(photo);swipes($('.picture'),d=>picture(photo+d))
}
function detailActions(){
 let x=selected;optionsFor(x);$('.info .actions').innerHTML=addBtn(x,variant,true)+heart(x.uid)+vsBtn(x.uid,true);
 const box=$('.info .choices');box.hidden=x.variants.length<2;
 box.innerHTML=x.variants.map((a,i)=>btn('photo',photos.indexOf(a.file),'<img width="30" height="30" alt="" src="'+url(a.file,true)+'">'+esc(styleOption(x,i)),'','','aria-pressed="'+(i===variant)+'"')).join('')
}
function picture(i){
 photo=(i+photos.length)%photos.length;
 const f=photos[photo],x=selected,pic=photoSet[photo];
 if(pic.cat!==infoCat)showInfo(record(x,pic.cat));
 if(pic.color!=null&&x.variants[pic.color])variant=pic.color;
 const label=pic.caption||'';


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
function compare(packages=comparePackages){
 comparePackages=packages;
 const xs=packages?catalog.filter(x=>x.id==='P8'):vs.map(id=>by[id]),specs=xs.map(mergedSpecs);
 const keys=[...new Set(specs.flatMap(a=>Object.keys(a)))];
 const rows=[['Type',xs.map(x=>parts(x).map(group).join(' / '))],...keys.map(k=>[k,specs.map(s=>s[k]??'—')])].filter(([,r])=>!diff||new Set(r).size>1);
 openPanel(packages?'Compare P8 packages':'Compare · '+vs.length+' / 4',xs.length?`<div class="tail"><div class="line">${(packages?'':btn('continue','','Add products','pill dark'))+btn('diff','',diff?'Show all specifications':'Differences only','pill outline','','aria-pressed="'+diff+'"')}</div>${packages?'':btn('clearVs','','Clear comparison','link')}</div>
 <p class="muted">${xs.length===1?'Choose one more product to see differences.':'Shaded rows show differences. A dash means the specification is unavailable.'}</p>
 <div class="tablewrap"><table style="min-width:${130+xs.length*185}px"><thead><tr><th scope="col">Product</th>${xs.map(x=>`<th scope="col">${btn('detail',x.uid,`<img src="${url(x.variants[0].file,true)}" alt=""><b>${esc(captionFor(x))}</b>${esc(x.name)}`,'open')}<div class="line">${(packages?'':btn('vs',x.uid,'Remove','link'))+btn('detail',x.uid,'Details','link')}</div></th>`).join('')}</tr></thead>
 <tbody>${rows.map(([k,r])=>`<tr class="${new Set(r).size>1?'diff':''}"><th scope="row">${esc(k)}</th>${r.map(v=>'<td>'+esc(v)+'</td>').join('')}</tr>`).join('')}</tbody></table></div>${rows.length?'':'<p>No differing specifications.</p>'}`:empty('Compare products','Choose up to four products using the compare icon.'),'compare')
}
function exportCSV(){
 const rows=[['Model','Category','Product','Variant','Quantity','Notes','Style reference','Type','Tag'],...list.map(z=>{let x=by[z.id];return [x.id,parts(x).map(y=>catBy[y.cat].name).join(' / '),x.name,optionName(z),z.qty,z.note,x.uid,parts(x).map(group).join(' / '),x.tag||'']})];
 const csv=rows.map(r=>r.map(v=>{let t=String(v);if(/^\s*[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}).join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));a.download='PGM-Selection.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
modal.addEventListener('input',e=>{
 const f=e.target;if(!f.matches('[data-i]'))return;
 const row=list[+f.dataset.i];
 if(f.type==='number'){if(!f.validity.valid||!f.value)return;row.qty=Number(f.value)}else row.note=f.value;
 undo7=null;$('.undo7')?.remove();f.nextElementSibling.textContent=f.value;persist();totals()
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
 const fromDetail=modal.open&&view==='detail';
 const opt=fromDetail?optionText():'';
 if(list.some(z=>z.id===id&&z.v===v&&z.opt===opt))return selection();
 if(fromDetail&&$('#custom :invalid')){$('#custom :invalid').reportValidity();return}
 const qty=fromDetail?Number($('#units').value):1;
 list.push({id,v,qty,note:'',opt});fly(b);sync();
 if(mode==='grid')results();
 undo7=null;if(modal.open){if(view==='detail')detailActions();if(view==='saved')favourites();if(view==='recent')historyView()}
 flash(by[id].id+' added to selection')
}
function reset(){criteria={};sub=order='';page=0;category='all';$('#search').value='';lastScroll=0;switchMode('grid');scrollTo(0,0);$('#filters').scrollLeft=0}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-action]');if(!b)return;
 let {action:a,v}=b.dataset;let n=Number(v);
 switch(a){
 case 'home':case 'teeOff':switchMode('show','tee');hit.focus({preventScroll:true});break;
 case 'show':switchMode('show','categories');break;
 case 'grid':if(mode!==a)switchMode(a);break;
 case 'showItem':showFromDetail(by[v]);break;
 case 'tourResults':showResults();break;
 case 'source':picture(photoSet.findIndex(p=>p.cat===v));break;
 case 'adjacent':adjacent(n);break;
 case 'packages':diff=false;compare(true);break;
 case 'pdf':showPdfs();break;
 case 'page':goPage(n);break;
 case 'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{flash('Full screen is unavailable in this browser.')}break;
 case 'feature':detail(P[slide],0,true);break;
 case 'detail':detail(by[v],modal.open?0:preferredVariant(by[v]));break;
 case 'photo':picture(n);break;
 case 'roomUnit':roomUnit=n;roomPanel();break;
 case 'roomType':roomType=n;roomPanel();break;
 case 'roomSize':roomSize=n;roomPanel();break;
 case 'photoPrev':case 'photoNext':picture(photo+(a==='photoPrev'?-1:1));break;
 case 'zoom':zoomPhoto();break;
 case 'closeZoom':zoom.close();break;
 case 'close':modal.close();break;
 case 'return':({list:selection,saved:favourites,compare,recent:historyView})[origin]();break;
 case 'filter':categoryChange(v);break;
 case 'cards':case 'rows':layout=a;results();break;
 case 'reset':reset();break;
 case 'top':scrollTo({top:0,behavior:'smooth'});break;
 case 'like':liked=liked.includes(v)?liked.filter(id=>id!==v):[...liked,v];sync();if(modal.open&&view==='saved')favourites();else flash(liked.includes(v)?'Saved to favourites':'Removed from favourites');break;
 case 'saved':favourites();break;
 case 'vs':
 if(vs.includes(v))vs=vs.filter(id=>id!==v);else if(vs.length<4)vs.push(v);else return flash('Compare up to four products at a time.');
 sync();if(modal.open&&view==='compare'){diff=false;compare()}else flash(vs.includes(v)?'Added to comparison · '+vs.length+' / 4':'Removed from comparison');break;
 case 'compare':diff=false;compare(false);break;
 case 'diff':diff=!diff;compare();break;
 case 'clearVs':vs=[];sync();compare();break;
 case 'list':selection();break;
 case 'add':add(v,b);break;
 case 'entry':detail(by[list[n].id],list[n].v);loadLine(list[n]);break;
 case 'remove':removeRows([n]);break;
 case 'export':exportCSV();break;
 case 'print':window.print();break
 }
});
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea,select')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='/'&&!modal.open){e.preventDefault();switchMode('grid');$('#search').focus();return}
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 const step=e.key==='ArrowRight'?1:-1;
 if(modal.open){if(view==='detail'){e.preventDefault();picture(photo+step)}}else if(mode==='show'){e.preventDefault();stepScene(step)}
});
document.addEventListener('fullscreenchange',()=>{const full=!!document.fullscreenElement;$('.full').innerHTML=icon(full?'shrink':'full');$('.full').setAttribute('aria-label',full?'Exit fullscreen':'Fullscreen')});
if(!document.fullscreenEnabled)$('.full').hidden=true;
modal.addEventListener('click',e=>{if(e.target!==modal)return;let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()});
modal.addEventListener('close',()=>{view='';notice.className='';document.body.append(notice)});
$('#search').oninput=()=>{page=0;results()};
function swipes(el,cb){
 let start;el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 el.addEventListener('touchend',e=>{if(!start)return;let t=e.changedTouches[0],dx=t.clientX-start.clientX;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(t.clientY-start.clientY)*1.6)cb(dx<0?1:-1);start=null},{passive:true})
}
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
tools();


let roomType=0,roomSize=1,roomUnit=0;
function roomPanel(){
 const r=window.roomSizes[roomType],dims=r.slice(1+3*roomSize,4+3*roomSize),[d,w,h]=dims;
 const pt=(x,y,z)=>[155+(x-w/2)*20-(y-d/2)*16,119+(x-w/2)*6+(y-d/2)*6-z*21].join(',');
 const corners=z=>[pt(0,0,z),pt(w,0,z),pt(w,d,z),pt(0,d,z)].join(' ');
 const shape=z=>roomType?'Q'+pt(w/2,-.95,z)+' '+pt(w,0,z):'L'+pt(w,0,z);
 const row=(action,labels,value)=>'<div class="choices">'+labels.map((n,i)=>btn(action,i,n,'','','aria-pressed="'+(i===value)+'"')).join('')+'</div>';
 $('#roomPanel').innerHTML=row('roomType',['Flat screen','Curved screen'],roomType)+row('roomSize',['Minimum','Standard','Optimal'],roomSize)+row('roomUnit',['Metres','Feet'],roomUnit)+`<svg class="room" viewBox="0 0 310 184" role="img" aria-label="${r[0]} screen room">
 <g fill="none" stroke="#818896"><polygon points="${corners(0)}" fill="#303c39"/><polygon points="${corners(h)}" stroke-dasharray="3 3"/>
 ${[[0,0],[w,0],[w,d],[0,d]].map(([x,y])=>`<path d="M${pt(x,y,0)}L${pt(x,y,h)}"/>`).join('')}
 <path d="M${pt(0,0,0)}${shape(0)}L${pt(w,0,h)}${roomType?'Q'+pt(w/2,-.95,h)+' '+pt(0,0,h):'L'+pt(0,0,h)}Z" fill="#a1c1c9" stroke="#e4edf4"/>
 <path d="M${pt(w/2,0,0)}L${pt(w/2,d,0)}" stroke="#f4fcfd" stroke-dasharray="4 4"/></g></svg>
 <div class="dims">${['Depth','Width','Height'].map((n,i)=>`<span>${n}<b>${roomUnit?(dims[i]/.3048).toFixed(1)+' ft':dims[i].toFixed(1)+' m'}</b></span>`).join('')}</div><small class="muted">Whole-room dimensions. Confirm swing clearance and equipment placement with your installer.</small>`;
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
