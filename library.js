'use strict';
const {products:raw,cats:categories,media,rooms}=window.DB;
window.roomSizes=rooms;
const catBy=Object.fromEntries(categories.map(c=>[c.id,c]));
const parts=x=>x.alt?[x,x.alt]:[x],group=x=>catBy[x.cat].sub[x.group],fmt=n=>n.toLocaleString('en-US');
const gallery=x=>{
 const out=[];
 for(const z of parts(x)){
  const items=z.gallery||[...z.variants.map((v,i)=>({file:v.file,caption:v.label,color:i})),...z.scene.map(file=>({file})),...z.details];
  for(let item of items)if(!out.some(p=>p.file===item.file))out.push({...item,cat:z.cat});
 }
 return out
};
function styleOption(x,i){
 const label=x.variants[i].label||'';
 if(x.id==='HKB010/06')return 'HKB010 · '+label+' · 2.40 kg';
 if(x.id==='QIAB001/2/3')return (label==='Black/silver'?'QIAB001':'QIAB002')+' · '+label;
 if(x.id==='QB134/QB174')return label==='Gray/black/red'?'QB174 · '+label+' · 3.94 kg':'QB134 · '+label+' · 3.12 kg';
 return label
}
const catalog=raw.map((r,i)=>{
 const c=catBy[r.cat],imgs=gallery(r),main=r.variants[0].file;
 const detail=r.details.find(d=>d.file!==main);
 const feature=detail?.file||r.scene[0]||r.variants[1]?.file||main;
 const caption=detail?.caption;
 return {...r,idx:i,groupName:group(r),category:c.name,cn:c.cn,imgs,title:r.id,subtitle:r.name,
  hero:r.scene.find(f=>f!==main)||feature,feature,focus:caption&&caption.length<26?caption:imgs.length>1?'View gallery':'Inspect photo',
  ...highlights[r.uid]}
});
const by=Object.fromEntries(catalog.map(x=>[x.uid,x]));
const P=[...Object.keys(highlights).map(k=>by[k]),...catalog.filter(x=>!highlights[x.uid])];
P.forEach((x,i)=>x.index=i);
const idCounts=new Map();
for(const x of P)idCounts.set(x.id,1+(idCounts.get(x.id)||0));
const repeated=x=>idCounts.get(x.id)>1;
const ref=x=>String(x.idx+1).padStart(4,'0');
const disambig=x=>repeated(x)?[x.tag,'#'+ref(x)].filter(Boolean).join(' · '):'';
const captionFor=x=>[x.id,disambig(x)].filter(Boolean).join(' · ');
const norm=s=>s.toLowerCase().replace(/['’]/g,'').replace(/[\s-]+/g,' ').trim();
const materialTerms={'钛合金 钛':'titanium','不锈钢':'stainless steel','铝合金':'alumini?um','碳纤维':'carbon fib','石墨':'graphite','皮革':'leather','防水':'waterproof','尼龙':'nylon','涤纶 聚酯纤维':'polyester','橡胶':'rubber','PP草':'PP (turf|grass)','PE草':'PE (turf|grass)'};
const searchIndex=catalog.map(x=>norm(parts(x).map(z=>{
 const c=catBy[z.cat],fields=[z.name,...Object.values(z.spec)].join(' ');
 const translated=Object.entries(materialTerms).filter(([,v])=>new RegExp(v,'i').test(fields)).map(([k])=>k);
 return [z.id,z.name,z.aliases,z.tag,c.cn,c.name,c.zh[z.group],group(z),z.desc,...Object.entries(z.spec).flat(),...(z.features||[]),...z.variants.map(v=>v.label),...translated,x.focus,'#'+ref(x),x.uid].join(' ')
}).join(' ')));
const record=(x,cat)=>x.alt?.cat===cat?x.alt:x;
function lookup(s='',cat='all',sub='',sort='',data=catalog){
 const query=norm(s).replace(/^([a-z]+) (\d+)$/,'$1$2'),terms=query.split(' ');
 const rows=data.filter(x=>(cat==='all'||parts(x).some(z=>z.cat===cat&&(sub===''||z.group===+sub)))&&terms.every(t=>searchIndex[x.idx].includes(t)));
 const rank=x=>x.id.toLowerCase()===query?0:x.id.toLowerCase().startsWith(query)?1:2;
 function number(x){
  const spec=record(x,cat).spec;
  if(sort==='photos')return -x.imgs.length;
  if(sort==='loft')return parseFloat(String(spec.Loft||spec['Driver loft']||'').match(/\d+(\.\d+)?/)?.[0]??'Infinity');
  let w=String(spec.Weight||spec['Weight per pair']||spec['Clubhead Weight']||'').match(/([\d.,]+)\s*(kg|g)\b/i);
  return w?Number(w[1].replace(/,/g,''))*(w[2].toLowerCase()==='kg'?1000:1):Infinity
 }
 if(sort==='id')rows.sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
 else if(sort)rows.sort((a,b)=>number(a)-number(b));
 else if(query)rows.sort((a,b)=>rank(a)-rank(b));
 return rows
}
function options(items,val=''){
 return items.map(([v,n])=>'<option value="'+esc(v)+'" '+(String(v)===val?'selected':'')+'>'+esc(n)+'</option>').join('')
}
function typeOptions(cat,val){
 const c=catBy[cat];return options([['','All product types'],...(c?c.sub.map((s,i)=>[i,s]):[])],val)
}
const categoryLabel=c=>c.name+' · '+c.n;
function pdfLink(c,label=c.name){
 return '<a class="pdfLink" href="'+esc(c.pdf)+'" target="_blank" rel="noopener">'+esc(label)+' '+icon('arrow',15)+'</a>'
}
function showPdfs(){openPanel('PDF catalogues','<div class="zones">'+categories.map(c=>'<a class="pdfTile" href="'+esc(c.pdf)+'" target="_blank" rel="noopener"><img src="'+url(c.tile,true)+'" alt=""><b>'+esc(c.name)+'</b><small>PDF '+icon('arrow',14)+'</small></a>').join('')+'</div>','catalogues')}
function junior(x){
 if(!x.fit)return '';
 return '<h3>Junior size guide</h3><div class="tablewrap"><table class="junior"><thead><tr>'+['Player height','Driver','Loft','Putter','Clubs'].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+x.fit.map(z=>'<tr>'+[z.height,z.driver,z.driverLoft||'—',z.putter,z.counts.join(' / ')].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function mergedSpecs(x){
 const spec={};for(const z of parts(x))for(const [k,v] of Object.entries(z.spec))spec[k]=[...new Set([spec[k],v].filter(v=>v!=null&&v!==''))].join(' / ');
 return spec
}
