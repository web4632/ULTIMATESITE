const area=(n='t')=>`<textarea name="${n}" aria-label="Input" placeholder="Paste or type here"></textarea>`;
const num=(n,l,v='')=>`<label>${l}<input name="${n}" type="number" step="any" value="${v}"></label>`;
const pick=(n,a)=>`<select name="${n}" aria-label="${n}">${a.map(x=>`<option>${x}</option>`).join('')}</select>`;
const file=(accept,multi='')=>`<input type="file" name="f" accept="${accept}" ${multi} aria-label="Choose file">`;
const need=(c,m)=>{if(!c)throw Error(m)};
const n=(v,k)=>{need(v[k]!=='' && isFinite(v[k]),'Enter a number in every field.');return +v[k]};
const save=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return `Downloaded ${name} (${(blob.size/1024).toFixed(1)} KB)`};
const count=t=>`Words: ${(t.trim().match(/\S+/g)||[]).length}\nCharacters: ${[...t].length}\nWithout spaces: ${[...t.replace(/\s/g,'')].length}\nLines: ${t?t.split('\n').length:0}`;
const units={'km to miles':x=>x*0.621371,'miles to km':x=>x/0.621371,'kg to lb':x=>x*2.204623,'lb to kg':x=>x/2.204623,'°C to °F':x=>x*9/5+32,'°F to °C':x=>(x-32)*5/9};
const pdf=async f=>{need(f.type==='application/pdf'&&f.size<5e7,'Choose PDF files under 50 MB.');return PDFLib.PDFDocument.load(await f.arrayBuffer())};
const out=async(d,name)=>save(new Blob([await d.save()],{type:'application/pdf'}),name);

// [slug, name, category, fields, run(values, files, outputElement)]
export default [
['word-counter','Word counter','Text',area(),v=>count(v.t)],
['character-counter','Character counter','Text',area(),v=>count(v.t)],
['case-converter','Text case converter','Text',area()+pick('mode',['UPPERCASE','lowercase','Title Case']),v=>v.mode==='UPPERCASE'?v.t.toUpperCase():v.mode==='lowercase'?v.t.toLowerCase():v.t.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase())],
['password-generator','Password generator','Security',num('len','Length (8 to 64)',16),v=>{const l=n(v,'len');need(Number.isInteger(l)&&l>=8&&l<=64,'Length must be 8 to 64.');const s='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?',max=256-256%s.length;let r='';while(r.length<l){const b=crypto.getRandomValues(new Uint8Array(1))[0];if(b<max)r+=s[b%s.length]}return r}],
['percentage-calculator','Percentage calculator','Calculators',num('p','Percent')+num('x','Of value'),v=>String(n(v,'p')*n(v,'x')/100)],
['age-calculator','Age calculator','Calculators','<label>Date of birth<input type="date" name="d"></label>',v=>{const b=new Date(v.d+'T00:00'),t=new Date();need(v.d&&b<=t,'Choose a date in the past.');let a=t.getFullYear()-b.getFullYear();if(t<new Date(t.getFullYear(),b.getMonth(),b.getDate()))a--;return `${a} years old`}],
['unit-converter','Unit converter','Calculators',num('x','Value')+pick('u',Object.keys(units)),v=>units[v.u](n(v,'x')).toFixed(4)],
['file-size-calculator','File size calculator','Files',file('*'),(v,f)=>{need(f[0],'Choose a file.');return `${f[0].size} bytes\n${(f[0].size/1024).toFixed(2)} KiB\n${(f[0].size/1048576).toFixed(2)} MiB`}],
['json-formatter','JSON formatter','Developer',area(),v=>JSON.stringify(JSON.parse(v.t),null,2)],
['url-encoder','URL encoder and decoder','Developer',area()+pick('mode',['Encode','Decode']),v=>(v.mode==='Encode'?encodeURIComponent:decodeURIComponent)(v.t)],
['base64','Base64 encoder and decoder','Developer',area()+pick('mode',['Encode','Decode']),v=>v.mode==='Encode'?btoa(String.fromCharCode(...new TextEncoder().encode(v.t))):new TextDecoder().decode(Uint8Array.from(atob(v.t.trim()),c=>c.charCodeAt(0)))],
['qr-code-generator','QR code generator','Files','<input name="t" aria-label="Text or link" placeholder="Text or link" maxlength="500">',(v,f,el)=>{need(v.t,'Enter text or a link.');el.textContent='';new QRCode(el,{text:v.t,width:220,height:220});return null}],
['image-converter','Image converter and resizer','Files',file('image/*')+num('w','Width in pixels (blank keeps original)')+pick('type',['png','jpeg','webp']),async(v,f)=>{need(f[0],'Choose an image.');const i=await createImageBitmap(f[0]),c=document.createElement('canvas');c.width=v.w?Math.round(n(v,'w')):i.width;need(c.width>0&&c.width<=8000,'Width must be 1 to 8000.');c.height=Math.max(1,Math.round(i.height*c.width/i.width));const x=c.getContext('2d');if(v.type==='jpeg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(i,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/'+v.type,.9));return save(b,'ultimateweb.'+b.type.split('/')[1])}],
['pdf-merger','PDF merger','PDF',file('application/pdf','multiple'),async(v,f)=>{need(f.length>1,'Choose at least two PDFs. They merge in the order listed.');const d=await PDFLib.PDFDocument.create();for(const x of f){const s=await pdf(x);(await d.copyPages(s,s.getPageIndices())).forEach(p=>d.addPage(p))}return out(d,'merged.pdf')}],
['pdf-splitter','PDF splitter','PDF',file('application/pdf')+num('a','From page',1)+num('b','To page',1),async(v,f)=>{need(f[0],'Choose a PDF.');const s=await pdf(f[0]),a=n(v,'a'),b=n(v,'b');need(Number.isInteger(a)&&Number.isInteger(b)&&a>=1&&b>=a&&b<=s.getPageCount(),`Pages must be within 1 to ${s.getPageCount()}.`);const d=await PDFLib.PDFDocument.create();(await d.copyPages(s,Array.from({length:b-a+1},(_,i)=>a-1+i))).forEach(p=>d.addPage(p));return out(d,'pages.pdf')}]
];
