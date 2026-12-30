'use strict';
let criteria={},picked={},undo7=null;
const facets={
 bags:['Material','Weight','Colors','Dimensions'],shoes:['Sizes','Colors','Weight per pair','Closure','Traction'],
 clubs:['Clubhead Material','Loft','Club Length','Clubhead Weight','Driver material'],apparel:['Sizes','Fabric','Colors'],rangefinders:['Magnification','Range','Weight','USB port'],
 practice:['Material','Dimensions','Weight'],balls:['Construction','Material','Pack size'],course:['Material','Weight','Dimensions','Ball capacity'],
 simulators:['Laser projector','Motion platform','Detector','Dimensions'],accessories:['Colors','Sizes','Material','Sold as']
};
function getWeight(x){
 let r=String(x.spec.Weight||x.spec['Weight per pair']||x.spec['Clubhead Weight']||'').match(/^(?:Approx\.\s*)?([\d.,]+)(?:\s*±\s*[\d.]+)?\s*(kg|g)$/i);
 if(!r)return Infinity;
 return Number(r[1].replaceAll(',',''))*(r[2].toLowerCase()==='kg'?1:.001)
}
const optionName=z=>[styleOption(by[z.id],z.v),z.opt].filter(Boolean).join(' · ');
const needsOptions=x=>x.variants.length>1||optionFields(x).length>0;
const cup=s=>s.charAt(0).toUpperCase()+s.slice(1);
function valuesFor(x,k){
 const s=x.spec;let v=s[k];
 if(k==='Material')v=v||s.Fabric||s['Clubhead Material']||s['Driver material']||s.Netting||s['Base material'];
 if(k==='Dimensions')v=v||s['Net dimensions'];
 if(k==='Range')v=s['Measuring range']||s['Range options'];
 if(k==='Weight'){
  let w=getWeight(x);if(!isFinite(w))return s.Weight?['Multiple weights']:[];
  return [w<1?'Under 1 kg':w<3?'1–3 kg':w<10?'3–10 kg':'10 kg and above']
 }
 if(k==='Colors'){
  const labels=x.variants.map(z=>z.label).filter(Boolean);
  if(labels.length>1)return labels.map(cup);
  v=v||s['Color shown']||labels[0];
  return v?String(v).split(/,\s*| or /i).map(t=>cup(t.trim())).filter(Boolean):[]
 }
 if(k==='Sizes'){
  v=s.Sizes||s.Size;
  if(!v)return [];
  const m=v.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if(m&&+m[2]>=+m[1]&&+m[2]-m[1]<30)return Array.from({length:+m[2]-m[1]+1},(_,i)=>String(i+Number(m[1])));
  return v.split(/,\s*/).map(a=>v.endsWith(' cm')&&!a.endsWith(' cm')?a+' cm':a)
 }
 if(!v)return [];
 return k==='Range'&&s['Range options']?v.split(' / '):[String(v)]
}
function filterState(){return {criteria,category,order,sub,page,layout,query:$('#search').value,y:mode==='grid'?scrollY:lastScroll}}
function remember(x){recent=[x.uid,...recent.filter(k=>k!==x.uid)].slice(0,40);persist()}
function initStudio(){
 initPlanets();
 category=catBy[initialState.category]?initialState.category:'all';
 layout=initialState.layout==='rows'?'rows':'cards';criteria=initialState.criteria||{};order=initialState.order||'';sub=initialState.sub||'';
 page=Number(initialState.page)||0;
 $('#search').value=initialState.query||'';lastScroll=initialState.y||0;
 $('div.ghead>div').insertAdjacentHTML('beforeend',btn('recent','','Recently viewed','link recentLink'));
 window.addEventListener('pagehide',persist)
}
function opts(values,selected){return values.map(v=>'<option '+(v===selected?'selected ':'')+'value="'+esc(v)+'">'+esc(v)+'</option>').join('')}
function renderFacets(){
 const all=lookup('',category).map(x=>record(x,category));
 const fields=facets[category]||['Material','Colors','Sizes','Weight'];
 $('#refine').innerHTML=fields.map(k=>{
  const a=all.map(x=>valuesFor(x,k)),vals=[...new Set(a.flat())];
  if(!vals.length)return '';
  if(k!=='Weight')vals.sort((a,b)=>a.localeCompare(b,'en',{numeric:true,sensitivity:'base'}));
  else vals.sort((a,b)=>['Under 1 kg','1–3 kg','3–10 kg','10 kg and above','Multiple weights'].indexOf(a)-['Under 1 kg','1–3 kg','3–10 kg','10 kg and above','Multiple weights'].indexOf(b));
  if(a.some(r=>!r.length))vals.push('Not specified');
  return '<label>'+esc(k)+'<select data-key="'+esc(k)+'"><option value="">All</option>'+opts(vals,criteria[k])+'</select></label>'
 }).join('')+btn('reset','','Reset filters','link');
}
function matches(){
 let compareWeight=['heavy','weight'].includes(order);
 const rows=lookup($('#search').value,category,sub,compareWeight?'':order).filter(x=>Object.entries(criteria).every(([k,v])=>{
  if(!v)return true;
  const vals=valuesFor(record(x,category),k);
  return v==='Not specified'?!vals.length:vals.includes(v)
 }));
 if(compareWeight)rows.sort((a,b)=>{let x=getWeight(record(a,category)),y=getWeight(record(b,category));return !isFinite(x)||!isFinite(y)?(x===y?0:x-y):order==='weight'?x-y:y-x});
 return rows
}
$('#refine').onchange=e=>{criteria[e.target.dataset.key]=e.target.value;page=0;results()};

function optionFields(x){
 let pairs=[];
 if(x.spec.Sizes||x.spec.Size)pairs.push(['Size',valuesFor(x,'Sizes')]);
 if(x.spec.Colors&&x.variants.length===1&&valuesFor(x,'Colors').length>1)pairs.push(['Colour',valuesFor(x,'Colors')]);
 if(x.spec['Range options'])pairs.push(['Range',valuesFor(x,'Range')]);
 return pairs
}
function optionText(){return optionFields(selected).filter(([k])=>picked[k]).map(([k])=>k+' '+picked[k]).join(' · ')}
function optionsFor(x){
 const box=$('#custom');if(box.childElementCount)return;
 box.innerHTML=optionFields(x).map(([k,v])=>'<label>'+k+'<select data-choice="'+k+'"><option value="">Any</option>'+opts(v)+'</select></label>').join('')+'<label>Qty<input id="units" type="number" min="1" max="999999" step="1" required value="1"></label>';
 defaults7(x,box,true);box.onchange=e=>{let k=e.target.dataset.choice;if(k){picked[k]=e.target.value;detailActions()}}
}
function loadLine(z){
 for(const f of $$('#custom select')){const k=f.dataset.choice;const v=optionFields(selected).find(([n])=>n===k)[1].find(v=>z.opt?.split(' · ').includes(k+' '+v))||'';f.value=picked[k]=v}
 $('#units').value=z.qty;detailActions()
}
function historyView(){openPanel('Recently viewed',recent.length?'<div class="rows">'+recent.map(id=>card(by[id])).join('')+'</div>':empty('No recent products','Open a product to see it here.','continue'),'recent')}
function summary(){let n=list.reduce((n,z)=>n+z.qty,0);return list.length+(list.length===1?' line · ':' lines · ')+n.toLocaleString('en-US')+(n===1?' unit':' units')}
function totals(){
 if(!modal.open||view!=='list')return;
 $('#sum7').textContent=summary();
 const count=$$('#lines7 [data-check]:checked').length;
 $('#check7').checked=!!count&&count===list.length;$('#check7').indeterminate=!!count&&count<list.length;
 $$('#mass button').forEach(b=>b.disabled=!count);$('#mark7').textContent=count?count+' selected':'Select all'
}
function line7(z,i){
 const x=by[z.id],title=optionName(z)||x.groupName;
 return '<div class="item7"><input type="checkbox" data-check="'+i+'" aria-label="Select '+z.id+'">'+btn('entry',i,'<img loading="lazy" src="'+url(x.variants[z.v].file,true)+'" alt=""><span><b>'+esc(captionFor(x))+'</b><small>'+esc(title)+'</small></span>','itemLink')+
 '<label>Qty<input type="number" min="1" max="999999" required step="1" data-i="'+i+'" value="'+z.qty+'"><span hidden>'+z.qty+'</span></label>'+btn('remove',i,icon('close',16),'icon','Remove '+z.id)+
 '<textarea maxlength="500" rows="1" data-i="'+i+'" placeholder="Add notes…" aria-label="Notes for '+z.id+'">'+esc(z.note)+'</textarea><span hidden></span></div>'
}
function selection(){
 let groups=categorySet.map(([id,title])=>{let items=list.map((z,i)=>by[z.id].cat===id?line7(z,i):'').join('');return items?'<h3>'+esc(title)+'</h3>'+items:''}).join('');
 let save=storage?'Saved on this browser':'Storage unavailable. Export before closing.';
 openPanel('Selection centre',
 '<div id="planBar"><select id="plan7" aria-label="Active list">'+plans.map((p,i)=>'<option value="'+i+'" '+(i===plan?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select>'+btn('newPlan','','+ New','link')+btn('rename','','Rename','link')+btn('duplicate','','Copy','link')+'</div>'+
 '<form id="namer" hidden><input maxlength="60" required placeholder="List name" aria-label="List name"><button class="pill dark" type="submit">Save</button>'+btn('cancelPlan','','Cancel','link')+'</form>'+
 '<div class="saved7">'+save+'<b id="sum7"></b></div>'+
 '<div id="mass" '+(!list.length?'hidden':'')+'><label><input type="checkbox" id="check7"><span id="mark7"></span></label><input type="number" min="1" max="999999" required step="1" value="1" id="qty7" aria-label="Bulk quantity">'+btn('bulk','','Set qty')+btn('drop','','Remove')+'</div>'+
 (undo7?.plan===plan?'<div class="undo7">Items removed '+btn('undo','','Undo','link')+'</div>':'')+
 '<div id="lines7">'+(groups||'<div class="blank7">'+icon('bag',40)+'<h2>Start your selection</h2><p>Add products from the collection or showroom.</p></div>')+'</div>'+
 '<div class="bottom7"><div class="exports7" '+(!list.length?'hidden':'')+'>'+btn('xlsx','',icon('download',16)+'Excel')+btn('pdf7','',icon('download',16)+'PDF')+btn('export','','CSV')+btn('print','','Print')+'</div>'+btn('continue','','Continue browsing'+icon('right',17),'pill dark')+'</div>','list');
 totals();
 $('#plan7').onchange=e=>{plan=+e.target.value;replaceList(plans[plan].items)};
 $('#check7').onchange=e=>{$$('[data-check]').forEach(f=>f.checked=e.target.checked);totals()};
 $('#lines7').onchange=totals;
 $('#namer').onsubmit=e=>{
  e.preventDefault();let name=$('#namer input').value.trim();if(!name||plans.some((p,i)=>p.name===name&&(i!==plan||e.target.dataset.cmd!=='rename')))return flash('Enter a unique list name.');
  let cmd=e.target.dataset.cmd;
  if(cmd==='rename')plans[plan].name=name;
  else{plans.push({name,items:cmd==='duplicate'?list.map(z=>({...z})):[]});plan=plans.length-1}
  replaceList(plans[plan].items)
 }
}
function replaceList(items){plans[plan].items=list=items;sync();if(mode==='grid')results();selection()}
function removeRows(ids){undo7={plan,items:list.map(z=>({...z}))};replaceList(list.filter((z,i)=>!ids.includes(i)))}
function checkedIds(){return $$('[data-check]:checked').map(f=>+f.dataset.check)}
document.addEventListener('click',e=>{
 let a=e.target.closest('[data-action]')?.dataset.action;
 if(a==='recent')historyView();
 if(a==='continue'){if(mode==='grid'){modal.close()}else{switchMode('grid')}}
 if(['newPlan','rename','duplicate'].includes(a)){
  let f=$('#namer'),inp=$('#namer input');f.hidden=false;f.dataset.cmd=a;inp.value=a==='rename'?plans[plan].name:a==='duplicate'?plans[plan].name+' copy':'';inp.focus();inp.select()
 }
 if(a==='cancelPlan')$('#namer').hidden=true;
 if(a==='drop')removeRows(checkedIds());
 if(a==='undo'&&undo7){let rows=undo7.items;undo7=null;replaceList(rows)}
 if(a==='bulk'&&$('#qty7').reportValidity()){undo7=null;const n=+$('#qty7').value;checkedIds().forEach(i=>list[i].qty=n);sync();selection()}
 if(a==='quick')quickPick(e.target.closest('button'))
});
function quickPick(b){
 const x=by[b.dataset.v],f=document.createElement('form');f.id='quickForm';f.setAttribute('popover','auto');
 f.innerHTML='<div><b>'+esc(captionFor(x))+'</b>'+btn('hideQuick','',icon('close',16),'icon','Close')+'</div>'+
 (x.variants.length>1?'<label>Colour<select id="fastVariant">'+x.variants.map((z,i)=>'<option value="'+i+'">'+esc(styleOption(x,i))+'</option>').join('')+'</select></label>':'')+
 optionFields(x).map(([k,v])=>'<label>'+k+'<select data-facet="'+k+'"><option value="">Any</option>'+opts(v)+'</select></label>').join('')+
 '<label>Qty<input type="number" min="1" max="999999" required step="1" value="1"></label><button class="pill dark" type="submit">Add to selection</button>';
 defaults7(x,f,false);document.body.append(f);
 f.ontoggle=e=>{if(e.newState==='closed')f.remove()};
 f.querySelector('.icon').onclick=()=>f.hidePopover();
 f.onsubmit=e=>{
  e.preventDefault();
  const opt=Array.from(f.querySelectorAll('[data-facet]')).filter(el=>el.value).map(el=>el.dataset.facet+' '+el.value).join(' · ');
  const v=Number(f.querySelector('#fastVariant')?.value||0),qty=Number(f.querySelector('input').value);
  let z=list.find(z=>z.id===x.uid&&z.v===v&&z.opt===opt);
  if(z){if(z.qty+qty>999999){f.querySelector('input').max=999999-z.qty;f.querySelector('input').reportValidity();return}z.qty+=qty}
  else list.push({id:x.uid,v,qty,opt,note:''});
  undo7=null;f.hidePopover();fly(b);sync();results();flash(x.id+'  ×  '+qty+' added to selection')
 };
 const r=b.getBoundingClientRect();f.showPopover();f.style.left=Math.max(8,Math.min(r.left,innerWidth-f.offsetWidth-10))+'px';
 f.style.top=Math.max(8,Math.min(r.top,innerHeight-f.offsetHeight-10))+'px'
}


const frontArt=new IntersectionObserver(entries=>{
 for(let {target:img,isIntersecting} of entries){
  if(!isIntersecting)continue;
  frontArt.unobserve(img);
  const x=by[img.closest('.card')?.dataset.id];
  if(!x||photoArt.has(x.idx)||record(x,category)!==x)continue;
  prepare(x.index).then(ok=>{
   if(ok&&img.isConnected&&assets[x.index]){img.src=assets[x.index].src;img.classList.add('cut')}
  })
 }
},{rootMargin:'160px 0px'});
function watchCards(){
 frontArt.disconnect();
 if(mode==='grid')for(const img of $$('#results.cards .frame img:first-child'))frontArt.observe(img)
}
function preferred(x,k){
 if(mode!=='grid'||!found.includes(x))return '';
 return criteria[k==='Colour'?'Colors':k==='Size'?'Sizes':k]||''
}
function preferredVariant(x){
 const label=preferred(x,'Colour');
 return Math.max(0,x.variants.findIndex(v=>label&&cup(v.label)===label))
}
function defaults7(x,container,detail){
 const variantField=container.querySelector('#fastVariant');
 if(variantField)variantField.value=preferredVariant(x);
 for(const f of container.querySelectorAll('select[data-facet],select[data-choice]')){
  const k=f.dataset.facet||f.dataset.choice,v=preferred(x,k);
  if(!v||![...f.options].some(o=>o.value===v))continue;
  f.value=v;if(detail)picked[k]=v
 }
}

