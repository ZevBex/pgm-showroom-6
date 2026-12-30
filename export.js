'use strict';
async function reportPics(idx){
 return Promise.all(raw[idx].variants.map(async v=>{
 const img=new Image();img.src=url(v.file);await img.decode();
 const cv=document.createElement('canvas'),scale=Math.min(1,480/Math.max(img.naturalWidth,img.naturalHeight));
 cv.width=Math.max(1,Math.round(img.naturalWidth*scale));cv.height=Math.max(1,Math.round(img.naturalHeight*scale));
 const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
 ctx.drawImage(img,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',0.93)
 }))
}
async function rows7(progress){
 const data=[],source=list.map(z=>({...z})),pending=new Map();
 for(let i=0;i<source.length;i+=8){
 const rows=await Promise.all(source.slice(i,i+8).map(async z=>{
  const x=by[z.id];
  if(!pending.has(x.idx))pending.set(x.idx,reportPics(x.idx));
  const pics=await pending.get(x.idx),spec=Object.entries(mergedSpecs(x)).map(([k,v])=>k+': '+v);
  if(!pics[z.v])throw Error('Missing colour '+x.uid);
  return {id:x.id,ref:captionFor(x),category:parts(x).map(k=>catBy[k.cat].name).join(' / '),name:x.name,qty:z.qty,variant:[disambig(x),optionName(z)].filter(Boolean).join(' · '),note:z.note,photo:pics[z.v],spec,uid:x.uid}
 }));
 data.push(...rows);progress(Math.round(data.length*100/source.length))
 }
 return data
}

function download7(bytes,type,name){
 let a=document.createElement('a');a.download=name.replace(/[\\/:*?"<>|]/g,'-');a.href=URL.createObjectURL(new Blob([bytes],{type}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
async function excel7(data,title){
 const zip=new JSZip(),std='http://schemas.openxmlformats.org/',rel=std+'officeDocument/2006/relationships',sml=std+'spreadsheetml/2006/main',pic=std+'drawingml/2006/',root=std+'package/2006/relationships';
 const xml=(path,content)=>zip.file(path,'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+content);
 const links=(path,pairs)=>xml(path,'<Relationships xmlns="'+root+'">'+pairs.map(([t,target],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+t+'" Target="'+target+'"/>').join('')+'</Relationships>');
 const mime='application/vnd.openxmlformats-officedocument.';
 xml('[Content_Types].xml','<Types xmlns="'+std+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/>'+[['workbook','spreadsheetml.sheet.main'],['styles','spreadsheetml.styles'],['worksheets/sheet1','spreadsheetml.worksheet'],['drawings/drawing1','drawing']].map(([part,type])=>'<Override PartName="/xl/'+part+'.xml" ContentType="'+mime+type+'+xml"/>').join('')+'</Types>');
 links('_rels/.rels',[['officeDocument','xl/workbook.xml']]);
 xml('xl/workbook.xml','<workbook xmlns="'+sml+'" xmlns:r="'+rel+'"><sheets><sheet name="PGM Selection" sheetId="1" r:id="rId1"/></sheets></workbook>');
 links('xl/_rels/workbook.xml.rels',[['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']]);
 links('xl/worksheets/_rels/sheet1.xml.rels',[['drawing','../drawings/drawing1.xml']]);
 links('xl/drawings/_rels/drawing1.xml.rels',data.map((z,i)=>['image','../media/p'+i+'.jpeg']));
 const styles=['0,0','1,2','2,3','3,0','0,4'].map(s=>{let [f,c]=s.split(',');return '<xf numFmtId="0" fontId="'+f+'" fillId="'+c+'" borderId="0" xfId="0" applyAlignment="1" applyFill="1" applyFont="1"><alignment vertical="center" wrapText="1" indent="1"/></xf>'}).join('');
 xml('xl/styles.xml','<styleSheet xmlns="'+sml+'"><fonts count="4">'+['11,1B293A','17,FFFFFF','11,FFFFFF','12,162D46'].map((t,i)=>'<font>'+(i?'<b/>':'')+'<sz val="'+t.split(',')[0]+'"/><color rgb="FF'+t.split(',')[1]+'"/><name val="Calibri"/></font>').join('')+'</fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+['0B1930','CD263F','F2F5F8'].map(c=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>').join('')+'</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5">'+styles+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
 const row=(r,ht,arr,style)=>'<row r="'+r+'" ht="'+ht+'" customHeight="1">'+arr.map((v,i)=>'<c s="'+style+'" r="'+String.fromCharCode(65+i)+r+'" '+(typeof v==='number'? 't="n"><v>'+v+'</v>':'t="inlineStr"><is><t xml:space="preserve">'+esc(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'')+'</t></is>')+'</c>').join('')+'</row>';
 let body=row(1,40,['PGM GOLF     /     '+title],1)+row(2,29,['Photo','Model','Category','Product','Option','Qty','Notes','Specifications','Style reference'],2),drawing='';
 for(const [i,z] of data.entries()){
  let img=new Image();img.src=z.photo;await img.decode();
  let r=i+3,ht=Math.min(405,Math.max(100,z.spec.reduce((n,k)=>n+Math.ceil(k.length/46),0)*17+14,Math.ceil(z.note.length/18)*14+14));
  body+=row(r,ht,['',z.id,z.category,z.name,z.variant,z.qty,z.note,z.spec.join('\n'),z.uid],i%2?4:0);
  let ratio=Math.min(111/img.width,107/img.height),w=img.width*ratio,h=img.height*ratio,emu=n=>Math.round(n*9525);
  zip.file('xl/media/p'+i+'.jpeg',z.photo.split(',')[1],{base64:true});
  drawing+='<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>'+emu((132-w)/2)+'</xdr:colOff><xdr:row>'+(r-1)+'</xdr:row><xdr:rowOff>'+emu((ht*4/3-h)/2)+'</xdr:rowOff></xdr:from><xdr:ext cx="'+emu(w)+'" cy="'+emu(h)+'"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="'+(i+1)+'" name="'+esc(z.id)+'"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId'+(i+1)+'"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>'
 }
 body+=row(data.length+3,34,['','Total','','','',data.reduce((s,z)=>s+z.qty,0),'',''],3);
 xml('xl/worksheets/sheet1.xml','<worksheet xmlns="'+sml+'" xmlns:r="'+rel+'"><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+[20,17,21,32,26,11,40,56,34].map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+body+'</sheetData><autoFilter ref="A2:I'+(data.length+2)+'"/><mergeCells count="1"><mergeCell ref="A1:I1"/></mergeCells><drawing r:id="rId1"/></worksheet>');
 xml('xl/drawings/drawing1.xml','<xdr:wsDr xmlns:xdr="'+pic+'spreadsheetDrawing" xmlns:a="'+pic+'main" xmlns:r="'+rel+'">'+drawing+'</xdr:wsDr>');
 download7(await zip.generateAsync({type:'uint8array'}),mime+'spreadsheetml.sheet','PGM - '+title+'.xlsx')
}
async function pdf7(data,title){
 const doc=await PDFLib.PDFDocument.create(),canvas=document.createElement('canvas');canvas.width=1488;canvas.height=2105;
 const g=canvas.getContext('2d'),red='#e6213b',dark='#0c192c',fade='#516278';
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const text=(s,x,y,size,weight=500,color=dark,width=1300)=>{g.fillStyle=color;g.font=weight+' '+size+'px Inter, Arial, sans-serif';g.fillText(s,x,y,width)};
 function lines(s,size,width){
  g.font='500 '+size+'px Inter, Arial, sans-serif';let out=[];
  for(let para of s.split(/\r?\n/)){let line='';for(const token of para.split(/(\s+|[\u3400-\u9fff])/u)){if(!token)continue;
   if(g.measureText(line+token).width>width){if(line)out.push(line);line=''}
   for(const ch of token){if(g.measureText(line+ch).width>width){out.push(line);line=''}line+=ch}
  }out.push(line)}return out
 }
 let y,no=0;
 function start(){no++;rect(0,0,1488,2105,'white');rect(0,0,1488,200,dark);rect(92,65,10,74,red);
 text('PGM  GOLF',130,119,54,800,'white');text('PRODUCT SELECTION     /     '+pad(no),938,113,25,600,'white',450);
 text(title,92,303,55,680,dark,980);text(data.length+' lines  /  '+data.reduce((n,z)=>n+z.qty,0)+' units',1110,298,26,520,fade,288);
 rect(92,360,1304,2,'#cad3de');y=390}
 async function finish(){rect(92,1990,1304,2,'#d7dce5');text('PGM GOLF     /     DIGITAL SHOWROOM  7.0',92,2048,21,650,fade);
 let jpg=await doc.embedJpg(canvas.toDataURL('image/jpeg',.95));doc.addPage([595,842]).drawImage(jpg,{x:0,y:0,width:595,height:842})}
 start();
 for(let z of data){
 const notes=z.note?lines('Notes   /   '+z.note,25,912):[];
 const specs=lines(z.spec.join('    ·    '),23,912);
 let size=Math.max(300,185+31*specs.length+35*notes.length);
 if(y+size>1970&&y>390){await finish();start()}
 let im=new Image();im.src=z.photo;await im.decode();let scale=Math.min(285/im.width,235/im.height);
 g.drawImage(im,245-im.width*scale/2,y+142-im.height*scale/2,im.width*scale,im.height*scale);
 text(z.category.toUpperCase()+'    /    '+z.ref,451,y+45,24,670,red,740);text('Qty   '+z.qty,1190,y+45,27,650,dark,201);
 text(z.name,451,y+98,36,660,dark,934);text(z.variant,451,y+141,26,560,fade,915);
 let lineY=y+174;
 for(let [arr,font,space,c] of [[specs,23,31,fade],[notes,25,35,dark]]){
 for(let line of arr){if(lineY>1956){await finish();start();text(z.id+'    /    continued',92,y+24,24,600,red);lineY=y+78}text(line,451,lineY,font,500,c,925);lineY+=space}}
 y=Math.max(y+300,lineY+16);rect(92,y-12,1304,2,'#dce1e7')
 }
 await finish();download7(await doc.save(),'application/pdf','PGM - '+title+'.pdf')
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action=xlsx],[data-action=pdf7]');if(!b||!list.length)return;
 b.disabled=true;
 const label=b.innerHTML;try{const title=plans[plan].name;const data=await rows7(n=>b.textContent=n+'%');b.textContent='Saving…';await (b.dataset.action==='xlsx'?excel7:pdf7)(data,title)}
 catch(err){console.error(err);flash('Export failed. Try CSV or Print.')}finally{b.disabled=false;b.innerHTML=label}
});
