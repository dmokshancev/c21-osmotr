/* Client-side A4 PDF. No network, fonts or external dependencies. */
function buildInspectionPDF(){
 const W=620,H=877,M=36,B=825,scale=2,ink='#252522',gold='#a28c55',muted='#66635d';
 const pages=[];let canvas,ctx,y,page=0;
 function font(size,bold=false){ctx.font=(bold?'600 ':'400 ')+size+'px Arial, sans-serif';}
 function text(s,x,top,size=13,bold=false,color=ink){font(size,bold);ctx.fillStyle=color;ctx.fillText(String(s),x,top);}
 function wrap(s,width,size,bold=false){font(size,bold);let lines=[];for(const para of String(s??'').replace(/\r/g,'').split('\n')){let line='';for(const word of para.split(/\s+/)){if(!word)continue;let next=line?line+' '+word:word;if(ctx.measureText(next).width<=width){line=next;continue}if(line){lines.push(line);line=''}for(const ch of word){if(line&&ctx.measureText(line+ch).width>width){lines.push(line);line=''}line+=ch}}lines.push(line)}return lines.length?lines:[''];}
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 function line(x1,y1,x2,y2,c='#dedbd3'){ctx.strokeStyle=c;ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
 function seal(){line(M,838,W-M,838);text('CENTURY 21  /  ЛИСТ ПРОСМОТРА',M,857,9,true,muted);ctx.textAlign='right';text('Страница '+page,W-M,857,9,false,muted);ctx.textAlign='left';const b=atob(canvas.toDataURL('image/jpeg',.91).split(',')[1]);pages.push(Uint8Array.from(b,c=>c.charCodeAt(0)));canvas.width=1;canvas.height=1;}
 function newPage(){if(canvas)seal();canvas=document.createElement('canvas');canvas.width=W*scale;canvas.height=H*scale;ctx=canvas.getContext('2d',{alpha:false});ctx.scale(scale,scale);ctx.textBaseline='top';page++;rect(0,0,W,H,'#fff');rect(0,0,W,65,ink);rect(0,65,W,3,gold);text('CENTURY 21',M,18,23,true,'#d4c18c');ctx.textAlign='right';text('ОСМОТР КВАРТИРЫ',W-M,26,12,true,'#fff');ctx.textAlign='left';y=88;}
 function heading(s){if(y+78>B)newPage();rect(M,y,W-2*M,27,'#f1ede2');rect(M,y,3,27,gold);text(s,M+11,y+7,13,true);y+=36;}
 function row(label,value){let L=wrap(label,210,11,true),R=wrap(value,318,13),n=Math.max(L.length,R.length);if(y+Math.min(n,3)*18+14>B)newPage();let k=0;while(k<n){let fit=Math.floor((B-y-14)/18);if(fit<1){newPage();fit=Math.floor((B-y-14)/18)}let take=Math.min(fit,n-k);for(let i=0;i<take;i++){if(L[k+i]!==undefined)text(L[k+i],M+4,y+5+i*18,11,true,muted);if(R[k+i]!==undefined)text(R[k+i],M+226,y+4+i*18,13)}y+=take*18+12;line(M,y-3,W-M,y-3);k+=take;if(k<n)newPage();}}
 function value(f){let s=String(val(f.id)??'').trim();if(!s)return '';if(f.type==='date')return dateLabel(s);if(f.type==='number'&&/₽/.test(f.label)&&Number.isFinite(num(s)))return fmt(num(s))+' ₽';return s;}
 newPage();text('ЛИСТ ПРОСМОТРА',M,y,12,true,gold);y+=22;
 for(const a of wrap(val('address')||'Адрес не указан',W-2*M,22,true)){if(y+30>B)newPage();text(a,M,y,22,true);y+=29;}y+=5;
 row('Агент',val('agent')||'Не указан');row('Дата и время встречи',[val('date')?dateLabel(val('date')):'',val('time')].filter(Boolean).join(' · ')||'Не указаны');y+=10;
 for(const [i,s] of sections.entries()){const fs=fields(s).filter(f=>!['agent','date','time','address'].includes(f.id)&&value(f)!=='');if(!fs.length&&!(s.id==='contact'&&sqm()))continue;heading(String(i+1).padStart(2,'0')+'  '+s.name);for(const f of fs){row(f.label,value(f));if(f.id==='price'&&sqm())row('Цена за м²',sqm()+' ₽');}y+=8;}
 if(current.logs.length){heading('История контактов');for(const l of current.logs)row(dateLabel(l.date)+' · '+l.type,l.note);}
 seal();
 const enc=new TextEncoder(),parts=[],offsets=[0];let length=0;
 function push(v){const b=typeof v==='string'?enc.encode(v):v;parts.push(b);length+=b.length;}
 function obj(id,body,bin){offsets[id]=length;push(id+' 0 obj\n'+body);if(bin){push('\nstream\n');push(bin);push('\nendstream')}push('\nendobj\n');}
 push('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 pages.forEach((img,i)=>{let p=3+i*3,c=p+1,im=p+2;obj(p,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im '+im+' 0 R >> >> /Contents '+c+' 0 R >>');let draw=enc.encode('q 595.28 0 0 841.89 0 0 cm /Im Do Q');obj(c,'<< /Length '+draw.length+' >>',draw);obj(im,'<< /Type /XObject /Subtype /Image /Width '+W*scale+' /Height '+H*scale+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>',img);});
 let xref=length;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}
function inspectionPDFName(){const clean=s=>String(s||'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').replace(/\s+/g,' ').trim();return [clean(val('address')).slice(0,95)||'Осмотр',clean(val('agent')).split(' ')[0]||'Агент',clean(val('date'))||localDate()].join(' — ')+'.pdf';}
function exportInspectionPDF(share=false){if(!String(val('agent')).trim()){alert('Укажите ФИО агента в первом разделе.');showSection(0);return;}try{const blob=buildInspectionPDF(),name=inspectionPDFName();if(share&&typeof File==='function'&&navigator.share&&navigator.canShare){const file=new File([blob],name,{type:'application/pdf'});if(navigator.canShare({files:[file]})){navigator.share({files:[file],title:'Лист просмотра'}).catch(e=>{if(e.name!=='AbortError')saveInspectionPDF(blob,name)});return;}}saveInspectionPDF(blob,name);}catch(e){console.error(e);alert('Не удалось сформировать PDF. Попробуйте ещё раз.');}}
function saveInspectionPDF(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
