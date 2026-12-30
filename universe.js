'use strict';
const categorySet=[...new Map(P.map(x=>[x.cat,x.category]))];
let spot=0;
const families=categorySet.map(([cat])=>P.filter(x=>parts(x).some(z=>z.cat===cat)).map(x=>x.index));
function planetVisit(j,focus){
 const pool=families[j];if(!pool)return;
 useTour(pool,categorySet[j][0]);enter('universe',pool.includes(focus)?focus:pool[0])
}
function productActions(x){
 const selected=list.some(z=>z.id===x.uid);
 const select=selected?btn('list','',icon('check',17)+'View selection','pick7'):
  needsOptions(x)?btn('detail',x.uid,icon('bag',17)+'Choose options','pick7'):
  btn('add',x.uid,icon('plus',17)+'Add to selection','pick7');
 $('#productOps').innerHTML=btn('detail',x.uid,'View details'+icon('arrow',17),'primary')+select+
  heart(x.uid,'circle')+vsBtn(x.uid,true).replace('class="icon ','class="circle ')
}
function showWorld(j,change){
 spot=slide;
 const [cat,title]=categorySet[j],x=P[slide],z=record(x,cat),hero=$('#hero7');
 $('#globe').setAttribute('aria-label','Open Product Universe for '+captionFor(x));
 const categoryLink=$('#categoryName');
 categoryLink.innerHTML=esc(title)+icon('arrow',14);
 categoryLink.setAttribute('aria-label','View all '+fmt(families[j].length)+' '+title+' in collection');
 $('#productType').textContent=disambig(x)||group(z);
 $('#model7').textContent=z.id;
 $('#model7').style.setProperty('--chars',Math.max(7,z.id.length));
 $('#productName').textContent=z.name;
 productActions(x);
 $('#productIndex').innerHTML='<strong>'+pad(cursor+1)+'</strong> / '+fmt(tour.length);
 $('[data-action=allProducts]').setAttribute('aria-pressed',tourCategory==='all'&&!tourTitle);
 for(const b of $$('#universe .productStep,#universe [data-do=play]'))b.disabled=tour.length===1;
 for(const i of new Set([at(cursor-1),at(cursor+1)]))prepare(i);
 hero.src=currentArt(slide);hero.alt=z.name;hero.dataset.style=slide;
 const im=assets[slide],ratio=im?.naturalWidth/im?.naturalHeight||1;
 const framed=photoArt.has(x.idx);
 const width=framed?.86:slide===0?1.05:.96;
 const height=framed?.74:[9,10,11].includes(slide)?.78:slide===0?.9:.87;
 const fill=Math.min(width/ratio,height);
 $('#system').style.setProperty('--floorY',(55+fill*50)+'%');
 $('#system').style.setProperty('--floorW',Math.max(.56,Math.min(.98,fill*ratio)));
 if(!change)hero.animate([{scale:.92},{scale:1}],{duration:600,easing:'ease-out'});
 const bar=$('#planets'),current=bar.children[j];
 const changed=current.getAttribute('aria-pressed')!=='true';
 $$('#planets button').forEach((b,i)=>b.setAttribute('aria-pressed',i===j));
 if(changed||!change)bar.scrollLeft+=current.getBoundingClientRect().left-bar.getBoundingClientRect().left+(current.offsetWidth-bar.clientWidth)/2;

}
// Shared 48-unit icons for the category strip. Use the category key so sorting cannot change the artwork.
const golfMarks={
 clubs:'<path d="M39 4 26 28c-1 2-3 2-5 1l-10-4c-3-1-6 1-6 4v6c0 4 3 6 7 6h12c4 0 6-2 8-6l11-29-4-2Z M35 12l4 2M32 18l5 2"/><path d="m10 30 9 3m-9 1 11 3m-10 0 4 1" stroke-width="1.5"/><circle cx="38" cy="37" r="4.5"/>',
 bags:'<g transform="rotate(14 22 24)"><path d="M11 15h20v5H11zM12 20l2 22h14l2-22M14 38h14M16 15V6h-5c-1 0-2 1-2 2v2h7m6 5V3h5c2 0 2 2 2 4h-7m5 8v-4h6m-15 9v13M23 24h6M23 24v8h6"/></g><path d="m32 21 10 21M31 25l2 17M31 42h4m5 0h4"/>',
 shoes:'<path d="M4 32c0-5 5-5 10-7l9-10 5 2c5 3 8 0 11-4l3 1 2 15v6c-4 2-10 1-14 0l-6 2H8c-3 0-4-2-4-5Zm0-1c5 2 12 1 17 1l9-3c4 0 9 2 14 0M14 25l6 7m9-14 4 11m4-8 5-2M18 21l4 2m-1-5 4 2M11 37v2m8-2v2m16-3v2m6-2v2"/>',
 simulators:'<path d="M4 35V8h40v27M8 31V12h32v19M4 39l6-8h28l6 8H4ZM19 39l2-5h6l2 5M10 26l7-6 6 5m15 1-5-4-3 2M26 28V16l6 2-6 2M22 28h7"/>',
 rangefinders:'<path d="M4 17c0-5 4-8 10-8h12l13 5c3 1 5 4 5 8v7c0 5-4 8-8 8H12c-5 0-8-4-8-8V17Zm13-8c4 0 7 4 7 9v10c0 5-3 9-7 9m7-17h8m-8 4h5m4-11v-2l5 2v2"/><circle cx="14" cy="18" r="4.8"/><circle cx="14" cy="29" r="3"/><path d="M37 21h3v8h-3"/>',
 practice:'<path d="M3 41 7 15C8 9 12 6 18 6h12c6 0 10 3 11 9l4 26M4 40l7-7h26l7 7M11 33l1-15c0-4 3-7 7-7h10c4 0 7 3 7 7l1 15M5 41h11m16 0h12"/><circle cx="24" cy="22" r="7"/><circle cx="24" cy="22" r="2.4"/><circle cx="24" cy="39.5" r="2.7"/>',
 balls:'<circle cx="24" cy="18" r="14.5"/><path d="M16 32c5 4 6 5 6 11h4c0-6 1-7 6-11M20 43h8"/><g stroke-width="1.6"><path d="M14 17q1 2 3 1m-2 4q1 2 3 1m2 3q2 2 4 1m-4-13q1 2 3 1m-3 5q2 2 4 1m2-4q2 2 4 0m-4 6q2 2 4 0m-4-12q2 1 3-1m3 4q2 1 3-1m-3 6q2 1 3-1"/></g>',
 apparel:'<path d="M17 6h14l9 5 5 12-8 4-3-7v22H14V20l-3 7-8-4 5-12 9-5ZM17 6l-2 8 5 2 4-5 4 5 5-2-2-8m-14 0 7 5 7-5m-7 5v13M14 38h20M5 20l7 3m24 0 7-3m-8 0h4"/>',
 accessories:'<path d="M3 19c6-2 13-2 19 0h4c6-2 13-2 19 0l-2 9c-1 5-5 7-10 6-4-1-6-5-7-9h-4c-1 4-3 8-7 9-5 1-9-1-10-6L3 19Zm1 0 8-8c2-2 4-2 6 0m26 8-8-8c-2-2-4-2-6 0m-8 8v6m4-6v6"/><path d="m9 25 4-4m-1 7 6-6m13 3 3-3m0 6 6-6" stroke-width="1.5"/>',
 course:'<path d="M18 36V5l18 6-18 6m-6 19h12m-10-8c-7 1-11 4-11 8 0 5 9 8 21 8s21-3 21-8c0-3-3-5-7-6m-16-3h3"/><circle cx="32" cy="31" r="4.8"/>'
};
function categoryIcon(cat){
 return '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+golfMarks[cat]+'</svg>'
}


function initPlanets(){
 $('#planets').innerHTML=categorySet.map(([cat,title],j)=>btn('planet',j,categoryIcon(cat)+'<span>'+esc(title)+'</span>','','','data-cat="'+cat+'"')).join('');
 swipes($('#copy7'),d=>stepScene(d));
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');if(!b)return;
 const {action:a,v}=b.dataset;
 if(a==='planet'){play(false);planetVisit(+v)}
 if(a==='allProducts'){play(false);useTour(allTour);enter('universe',spot)}
 if(a==='browseCategory'){criteria={};sub=order='';page=0;category=categorySet[chosen][0];$('#search').value='';lastScroll=0;switchMode('grid');scrollTo(0,0)}
});
