'use strict';
const XL='lib/xlsx.full.min.js';
const PM='lib/pdfmake.min.js';
const PF='lib/vfs_fonts.js';
const libs={};
const lib=u=>libs[u]||(libs[u]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{delete libs[u];s.remove();no(new Error('lib'))};document.head.append(s)}));
const chips=(act,list,cur)=>'<div class="tabs">'+list.map(([k,n])=>'<button data-a="'+act+'" data-t="'+k+'" aria-pressed="'+(k===cur)+'">'+n+'</button>').join('')+'</div>';
const select=(id,label,list,cur)=>'<label>'+label+'<select id="'+id+'">'+list.map(([k,n])=>'<option value="'+esc(k)+'"'+(k===cur?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>';
const dateIn=(id,label,v)=>'<label>'+label+'<input id="'+id+'" type="date" value="'+esc(v)+'"></label>';
const total=l=>l.reduce((s,o)=>s+o.amount,0);
const line=(n,v,c)=>'<div class="row"><span>'+n+'</span><b class="'+(c||'')+'">'+v+'</b></div>';
function range(k){const n=new Date(),d=(y,m,x)=>iso(new Date(y,m,x)),y=n.getFullYear(),m=n.getMonth(),x=n.getDate(),w=(n.getDay()+6)%7;
 return {today:[today(),today()],yesterday:[d(y,m,x-1),d(y,m,x-1)],week:[d(y,m,x-w),d(y,m,x-w+6)],month:[d(y,m,1),d(y,m+1,0)],year:[d(y,0,1),d(y,11,31)],prev:[d(y,m-1,1),d(y,m,0)],all:['','']}[k]}
const between=(o,a,b)=>(!a||o.date>=a)&&(!b||o.date<=b);
const rangeName=(a,b)=>!a&&!b?'весь час':(a?dmy(a):'…')+' – '+(b?dmy(b):'…');
const note=t=>{const n=$('note');if(n)n.textContent=t};
async function give(filename,make){
 try{note('Готую файл…');const d=window.claude&&await window.claude.use('downloads');
  if(!d){note('Тут збереження файлів недоступне.');return false}
  await d.save({filename,data:await make()});note('Запит на збереження надіслано.');return true
 }catch(e){note('Файл не збережено.');return false}}

/* ---------- Баланс по місяцях ---------- */
const MONTHS=['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
EXT.months=()=>{const l=counted(),keys=[...new Set(l.map(o=>o.date.slice(0,7)))].sort().reverse();
 return '<button class="full" data-a="go" data-t="home">‹ На головну</button><p class="muted">Дохід мінус витрати за кожен місяць.</p>'
 +(keys.map(k=>{const m=l.filter(o=>o.date.slice(0,7)===k),d=sum(m,'in')-sum(m,'out');
  return '<div class="card row"><span>'+MONTHS[Number(k.slice(5))-1]+' '+k.slice(0,4)+'</span><b class="'+(d<0?'out':'in')+'">'+(d>0?'+':'')+money(d)+'</b></div>'}).join('')||'<p class="muted">Операцій поки немає.</p>')
 +(S.start?'<p class="muted">Початковий баланс '+money(S.start)+' входить у баланс загалом, але не в різницю за місяці.</p>':'')};
$('bal').addEventListener('click',()=>{view='months';render();scrollTo(0,0)});

/* ---------- Операції ---------- */
const F0={q:'',type:'all',sup:'',cat:'',from:'',to:''};
let F={...F0};
const found=()=>{const q=F.q.trim().toLowerCase().replace(/\s/g,' ');
 return sorted(live().filter(o=>(F.type==='all'||o.type===F.type)&&(!F.sup||o.supplier===F.sup)&&(!F.cat||o.type+':'+o.cat===F.cat)&&between(o,F.from,F.to)
  &&(!q||[o.comment,o.cat,o.supplier,plain(o.amount),money(o.amount)].join(' ').toLowerCase().includes(q))))};
function opsResult(){const l=found(),i=sum(l,'in'),o=sum(l,'out');let day='';
 return '<div class="card">'+line('Дохід',money(i),'in')+line('Витрати',money(o),'out')+line('Різниця',money(i-o))+'</div>'
 +(l.map(x=>{const h=x.date===day?'':(day?'<hr class="sep">':'')+'<h3>'+dayLabel(day=x.date)+'</h3>';return h+opBtn(x)}).join('')||'<p class="muted">Нічого не знайдено.</p>')}
let filtersOpen=false;
EXT.ops=()=>'<div class="two"><button class="out" data-a="list" data-t="out">Витрати ›</button><button class="in" data-a="list" data-t="in">Дохід ›</button></div><button class="full primary" data-a="choose">+ Додати операцію</button><input id="fq" class="gap" placeholder="Сума, коментар, постачальник, категорія" aria-label="Пошук" value="'+esc(F.q)+'">'
 +chips('quick',[['today','Сьогодні'],['yesterday','Вчора'],['week','Тиждень'],['month','Місяць'],['all','Увесь час']],['today','yesterday','week','month','all'].find(k=>range(k).join()===[F.from,F.to].join()))
 +'<details class="card"'+(filtersOpen?' open':'')+'><summary>Фільтри</summary>'
 +select('ft','Тип',[['all','Усі'],['in','Дохід'],['out','Витрати']],F.type)
 +select('fs','Постачальник',[['','Усі'],...S.suppliers.map(n=>[n,n])],F.sup)
 +select('fc','Категорія',[['','Усі'],...S.inCats.map(c=>['in:'+c,'Дохід: '+c]),...S.outCats.map(c=>['out:'+c,'Витрата: '+c])],F.cat)
 +'<div class="two">'+dateIn('ff','Від дати',F.from)+dateIn('fto','До дати',F.to)+'</div><button class="full" data-a="freset">Скинути фільтри</button></details><div id="opsres">'+opsResult()+'</div>';

/* ---------- Категорії ---------- */
let ct='out';
const catsOf=t=>t==='in'?S.inCats:S.outCats;
const used=(t,c)=>S.ops.some(o=>o.type===t&&o.cat===c);
EXT.cats=()=>{const a=catsOf(ct),arch=S.arch[ct];
 const row=(c,off)=>'<div class="srow" data-c="'+a.indexOf(c)+'">'+(off?'':'<span class="grip cgrip" aria-label="Перетягнути">≡</span>')+'<button class="op" data-a="cat" data-t="'+a.indexOf(c)+'">'+esc(c)+'</button></div>';
 return chips('ctype',[['out','Витрати'],['in','Дохід']],ct)+'<button class="full primary" data-a="catNew">+ Нова категорія</button><button class="full" data-a="catMerge">Об’єднати дві категорії</button><div>'+a.filter(c=>!arch.includes(c)).map(c=>row(c)).join('')+'</div>'
 +(arch.length?'<h3>Архів</h3>'+arch.map(c=>row(c,true)).join(''):'')};
function renameCat(t,old,n){const a=catsOf(t);a[a.indexOf(old)]=n;S.ops.forEach(o=>{if(o.type===t&&o.cat===old)o.cat=n});
 S.arch[t]=S.arch[t].map(c=>c===old?n:c);if(t==='out'){if(old===BUY)S.buyName=BUY=n;if(S.lastCat===old)S.lastCat=n}
 if(F.cat===t+':'+old)F.cat=t+':'+n}
function catName_(old){
 open('<h2>'+(old?'Перейменувати':'Нова категорія')+'</h2><form id="cf"><label>Назва<input id="cn" value="'+esc(old||'')+'"></label><p id="err" class="out" role="alert"></p><button class="full primary" type="submit">Зберегти</button><button class="full" type="button" data-a="close">Скасувати</button></form>');
 $('cn').focus();$('cf').onsubmit=e=>{e.preventDefault();const n=$('cn').value.trim();
  if(!n||(n!==old&&catsOf(ct).includes(n))){$('err').textContent='Вкажіть нову, унікальну назву.';return}
  if(old)renameCat(ct,old,n);else catsOf(ct).push(n);save();close();render()}}
let curCat='';
function catCard(c){curCat=c;const off=S.arch[ct].includes(c),special=ct==='out'&&c===BUY;
 open('<h2>'+esc(c)+'</h2><button class="full" data-a="catRen">Перейменувати</button>'
 +(special?'<p class="muted">Це категорія закупівель: її не можна архівувати, видаляти чи об’єднувати.</p>':'<button class="full" data-a="catArch">'+(off?'Відновити з архіву':'В архів')+'</button>'+(used(ct,c)?'':'<button class="full out" data-a="catDel">Видалити</button>'))
 +'<p id="err" class="out" role="alert"></p><button class="full" data-a="close">Закрити</button>')}
const lastActive=c=>!S.arch[ct].includes(c)&&catsOf(ct).filter(x=>!S.arch[ct].includes(x)).length<2;
function dropCat(c){if(ct==='in')S.inCats=S.inCats.filter(x=>x!==c);else{S.outCats=S.outCats.filter(x=>x!==c);if(S.lastCat===c)S.lastCat=''}S.arch[ct]=S.arch[ct].filter(x=>x!==c);if(F.cat===ct+':'+c)F.cat=''}
function mergeForm(){const l=catsOf(ct).filter(c=>!(ct==='out'&&c===BUY)).map(c=>[c,c]);
 if(l.length<2){open('<p>Потрібно щонайменше дві категорії.</p><button class="full" data-a="close">Добре</button>');return}
 open('<h2>Об’єднання</h2>'+select('m1','Яка залишиться',l,l[0][0])+select('m2','Яку приєднати (зникне зі списку)',l,l[1][0])+'<p id="err" class="out" role="alert"></p><button class="full primary" data-a="mergeGo">Об’єднати</button><button class="full" data-a="close">Скасувати</button>')}

/* ---------- Кошик ---------- */
let tq='',tfrom='',tto='';const tsel=new Set();
const daysOf=t=>iso(new Date(t));
const binOps=()=>S.ops.filter(o=>o.deleted&&(!tq||[o.comment,o.supplier,plain(o.amount)].join(' ').toLowerCase().includes(tq.trim().toLowerCase()))&&(!tfrom||daysOf(o.deleted)>=tfrom)&&(!tto||daysOf(o.deleted)<=tto)).sort((a,b)=>b.deleted-a.deleted);
function binList(){const ph=S.delPhotos;
 return (binOps().map(o=>'<div class="card"><label class="check"><input type="checkbox" data-sel="'+o.id+'"'+(tsel.has(o.id)?' checked':'')+'> '+dmy(o.date)+' · '+catName(o)+' · <b class="'+o.type+'">'+money(o.amount)+'</b></label><div class="muted">Видалено '+dmy(daysOf(o.deleted))+'</div><button data-a="restore" data-id="'+o.id+'">Відновити</button></div>').join('')||'<p class="muted">Видалених операцій немає.</p>')
 +(ph.length?'<h3>Видалені фото</h3><div class="grid">'+ph.map(p=>'<div class="card"><img class="big" data-ph="'+p.id+'" alt="Видалене фото"><div class="muted">Видалено '+dmy(daysOf(p.at))+'</div><button class="full" data-a="phBack" data-p="'+p.id+'">Відновити</button><button class="full out" data-a="phKill" data-p="'+p.id+'">Видалити назавжди</button></div>').join('')+'</div>':'')}
EXT.trash=()=>'<p class="muted">Видалене зберігається 30 днів. Остаточно видалене можна повернути лише з резервної копії.</p><input id="tq" class="gap" placeholder="Сума, коментар, постачальник" aria-label="Пошук у кошику" value="'+esc(tq)+'"><div class="two">'+dateIn('tfrom','Видалено від',tfrom)+dateIn('tto','Видалено до',tto)+'</div><div id="binres">'+binList()+'</div><button class="full" data-a="killSel">Видалити вибрані назавжди</button><button class="full out" data-a="killAll">Очистити кошик</button>';
function kill(ids){const gone_=S.ops.filter(o=>o.deleted&&ids.has(o.id)),ph=[...gone_.flatMap(o=>o.photos||[]),...S.delPhotos.filter(p=>ids.has(p.op)).map(p=>p.id)];
 S.ops=S.ops.filter(o=>!gone_.includes(o));S.delPhotos=S.delPhotos.filter(p=>!ph.includes(p.id));ph.forEach(dropPhoto);tsel.clear()}

/* ---------- Звіти ---------- */
let R={kind:'',from:range('month')[0],to:range('month')[1],step:'day',from2:range('prev')[0],to2:range('prev')[1]};
const KINDS={income:'Статистика доходу',expense:'Статистика витрат',sups:'Звіт за постачальниками',compare:'Порівняння періодів',export:'Експорт Excel і PDF'};
const inRange=(a=R.from,b=R.to)=>counted().filter(o=>between(o,a,b));
function figures(l){const inc=l.filter(o=>o.type==='in'),out=l.filter(o=>o.type==='out'),sp=inc.filter(o=>o.split);
 const group=(a,key)=>{const m=new Map();a.forEach(o=>m.set(o[key],(m.get(o[key])||0)+o.amount));return [...m].sort((x,y)=>y[1]-x[1])};
 const sups=new Map(S.suppliers.map(n=>[n,0]));out.filter(o=>o.cat===BUY).forEach(o=>sups.set(o.supplier,(sups.get(o.supplier)||0)+o.amount));
 return {in:total(inc),out:total(out),cash:sp.reduce((s,o)=>s+o.cash,0),card:sp.reduce((s,o)=>s+o.card,0),rest:total(inc.filter(o=>!o.split)),cats:group(out,'cat'),sups:[...sups].sort((x,y)=>y[1]-x[1]),ops:sorted(l)}}
const color=i=>i<PAL.length?PAL[i]:'hsl('+(i*137)%360+' 55% 50%)';
const slices=(items,label)=>{const t=items.reduce((s,x)=>s+x[1],0);if(!t)return '';
 return pie(items.map(x=>x[1]),items.map((_,i)=>color(i)),label)+items.map(([n,v,attrs],i)=>'<button class="bar" '+attrs+'><span class="row"><span>'+dot(color(i))+n+' · '+pct(v,t)+'</span><b>'+money(v)+'</b></span></button>').join('')};
const drill=(a,v)=>'data-a="drill" data-t="'+a+'" data-v="'+esc(v)+'"';
function bucket(o){if(R.step==='month')return o.date.slice(0,7);if(R.step==='week'){const[y,m,d]=o.date.split('-').map(Number),x=new Date(y,m-1,d);x.setDate(d-(x.getDay()+6)%7);return iso(x)}return o.date}
const bucketName=k=>k.length===7?k.slice(5)+'.'+k.slice(0,4):(R.step==='week'?'з ':'')+dmy(k);
const periodPick=()=>chips('rq',[['today','День'],['week','Тиждень'],['month','Місяць'],['year','Рік'],['all','Весь час']],['today','week','month','year','all'].find(k=>range(k).join()===[R.from,R.to].join()))+'<div class="two">'+dateIn('rf','Від дати',R.from)+dateIn('rt','До дати',R.to)+'</div>';
function reportBody(){const f=figures(inRange());
 if(R.kind==='income'){const l=f.ops.filter(o=>o.type==='in'),keys=[...new Set(l.map(bucket))].sort(),vals=keys.map(k=>total(l.filter(o=>bucket(o)===k)));
  return chips('step',[['day','За днями'],['week','За тижнями'],['month','За місяцями']],R.step)+'<div class="card">'+line('Загальна сума',money(f.in),'in')+line('Готівка',money(f.cash))+line('Безготівка',money(f.card))+line('Нерозподілені',money(f.rest))+'</div>'+(slices(keys.map((k,i)=>[bucketName(k),vals[i],drill('bucket',k)]),'Діаграма надходжень')||'<p class="muted">Немає надходжень.</p>')}
 if(R.kind==='expense')return '<div class="card">'+line('Усього витрат',money(f.out),'out')+'</div>'+(slices(f.cats.map(([c,v])=>[esc(c),v,drill('cat',c)]),'Діаграма витрат за категоріями')||'<p class="muted">Немає витрат.</p>')
 if(R.kind==='sups')return '<table><tr><th>Постачальник</th><th>Сума</th></tr>'+f.sups.map(([n,v])=>'<tr><td><button class="link" '+drill('sup',n)+'>'+esc(n)+'</button></td><td>'+money(v)+'</td></tr>').join('')+'<tr><th>Разом</th><th>'+money(total(f.sups.map(x=>({amount:x[1]}))))+'</th></tr></table>';
 if(R.kind==='compare'){const g=figures(inRange(R.from2,R.to2));
  const block=(n,a,b,t)=>{const d=a-b,p=b?(d/Math.abs(b)*100).toFixed(1).replace('.',','):null;return '<div class="card"><h3>'+n+'</h3><button class="link row" '+drill('p1',t)+'><span>Перший</span><b>'+money(a)+'</b></button><button class="link row" '+drill('p2',t)+'><span>Другий</span><b>'+money(b)+'</b></button>'+line('Зміна',(d>0?'+':'')+money(d)+(p===null?'':' ('+(d>0?'+':'')+p+'%)'))+'</div>'};
  return '<p class="muted">Зміна: перший період порівняно з другим.</p>'+block('Дохід',f.in,g.in,'in')+block('Витрати',f.out,g.out,'out')+block('Різниця',f.in-f.out,g.in-g.out,'all')}
 return '<div class="card">'+line('Дохід',money(f.in),'in')+line('Витрати',money(f.out),'out')+line('Різниця',money(f.in-f.out))+line('Операцій',f.ops.length)+'</div>'}
const exportBtns=()=>'<div class="two"><button data-a="xlsx">Excel</button><button data-a="pdf">PDF</button></div><div id="note" class="muted" role="status"></div>';
EXT.reports=()=>Object.entries(KINDS).map(([k,n])=>'<button class="full" data-a="report" data-t="'+k+'">'+n+' ›</button>').join('')
 +'<h3>Збережені звіти</h3>'+(S.reports.map(r=>'<button class="op" data-a="saved" data-t="'+r.id+'"><span>'+esc(r.name)+'<span class="muted" style="display:block">'+KINDS[r.kind]+' · '+rangeName(r.from,r.to)+' · створено '+dmy(r.created)+'</span></span></button>').join('')||'<p class="muted">Поки немає.</p>');
let openSaved='';
EXT.report=()=>'<button class="full" data-a="go" data-t="reports">‹ Звіти</button><h2>'+KINDS[R.kind]+'</h2>'+(R.kind==='compare'?'<h3>Перший період</h3>':'')+periodPick()
 +(R.kind==='compare'?'<h3>Другий період</h3><div class="two">'+dateIn('rf2','Від дати',R.from2)+dateIn('rt2','До дати',R.to2)+'</div>':'')
 +'<div id="rep">'+reportBody()+'</div>'+exportBtns()+'<button class="full" data-a="repSave">Зберегти звіт у застосунку</button>'+(openSaved?'<button class="full out" data-a="repDel">Видалити збережений звіт</button>':'');

/* ---------- Excel і PDF ---------- */
function sheets(f){const u=v=>v/100;
 return [['Загальний звіт',[['Період',rangeName(R.from,R.to)],['Дохід',u(f.in)],['Витрати',u(f.out)],['Різниця',u(f.in-f.out)]]],
 ['Готівка і безготівка',[['Вид','Сума'],['Готівка',u(f.cash)],['Безготівка',u(f.card)],['Нерозподілені',u(f.rest)],['Разом',u(f.in)]]],
 ['Витрати за категоріями',[['Категорія','Сума'],...f.cats.map(([c,v])=>[c,u(v)]),['Разом',u(f.out)]]],
 ['Закупівлі',[['Постачальник','Сума'],...f.sups.map(([n,v])=>[n,u(v)]),['Разом',u(f.sups.reduce((s,x)=>s+x[1],0))]]],
 ['Усі операції',[['Дата','Тип','Категорія','Сума','Постачальник','Коментар'],...f.ops.map(o=>[dmy(o.date),o.type==='in'?'Дохід':'Витрата',o.cat,u(o.amount),o.supplier,o.comment])]]]}
const fileName=ext=>'Мій магазин_Звіт_'+(R.from?dmy(R.from):'початок')+'-'+(R.to?dmy(R.to):dmy(today()))+'.'+ext;
async function xlsx(){await lib(XL);const wb=XLSX.utils.book_new();
 for(const[n,rows]of sheets(figures(inRange()))){const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=rows[0].map((_,i)=>({wch:Math.min(50,Math.max(...rows.map(r=>String(r[i]??'').length))+2)}));XLSX.utils.book_append_sheet(wb,ws,n)}
 return new Blob([XLSX.write(wb,{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
async function pdf(){await lib(PM);await lib(PF);
 const content=[{text:'Мій магазин. Звіт за '+rangeName(R.from,R.to),style:'h'}];
 for(const[n,rows]of sheets(figures(inRange()))){content.push({text:n,style:'s'},{table:{headerRows:rows.length>1?1:0,widths:rows[0].length===6?[52,40,'*',50,'*','*']:['*','auto'],body:rows.map(r=>r.map(c=>({text:typeof c==='number'?money(Math.round(c*100)):String(c??'')})))},fontSize:rows[0].length===6?8:10,layout:'lightHorizontalLines'})}
 return new Promise((ok,no)=>{try{pdfMake.createPdf({content,styles:{h:{fontSize:15,bold:true},s:{fontSize:12,bold:true,margin:[0,12,0,4]}}}).getBlob(ok)}catch(e){no(e)}})}

/* ---------- Резервна копія ---------- */
async function zipBackup(){const z=new JSZip(),ids=[...S.ops.flatMap(o=>o.photos||[]),...S.delPhotos.map(p=>p.id)],types={};
 for(const id of ids){const b=await getPhoto(id);if(b){types[id]=b.type||'image/jpeg';z.file('photos/'+id,await b.arrayBuffer())}}
 z.file('data.json',JSON.stringify({app:'mii-mahazyn',data:S,types}));return z.generateAsync({type:'blob'})}
const str=v=>typeof v==='string', id_=v=>str(v)&&/^[a-z0-9]+$/.test(v), day=v=>str(v)&&/^(\d{4}-\d\d-\d\d)?$/.test(v), strs=v=>Array.isArray(v)&&v.every(str);
function valid(d){return !!d&&d.version===1&&Array.isArray(d.ops)&&strs(d.inCats)&&strs(d.outCats)&&strs(d.suppliers)&&Number.isInteger(d.start)&&day(d.startDate)
 &&d.ops.every(o=>id_(o.id)&&(o.type==='in'||o.type==='out')&&Number.isInteger(o.amount)&&day(o.date)&&/^\d\d:\d\d$/.test(o.time)&&str(o.cat)&&(o.photos||[]).every(id_))
 &&(d.delPhotos||[]).every(p=>id_(p.id)&&id_(p.op)&&Number.isFinite(p.at))&&(d.reports||[]).every(r=>id_(r.id)&&str(r.name)&&r.kind in KINDS&&day(r.from)&&day(r.to)&&day(r.created))
 &&Object.values(d.supInfo||{}).every(i=>i&&str(i.phones)&&str(i.comment))}
async function restore(file){
 try{const z=await JSZip.loadAsync(await file.arrayBuffer()),m=JSON.parse(await z.file('data.json').async('string')),d=m.data;
  if(m.app!=='mii-mahazyn'||!valid(d))throw 0;
  const ids=[...d.ops.flatMap(o=>o.photos||[]),...(d.delPhotos||[]).map(p=>p.id)],blobs=[];
  for(const id of ids){const f=z.file('photos/'+id),type=m.types[id];if(!f||!/^image\/[a-z0-9.+-]+$/.test(type))throw 0;blobs.push([id,new Blob([await f.async('arraybuffer')],{type})])}
  ask('Поточні дані на iPhone будуть замінені даними з резервної копії.',async()=>{
   try{for(const[id,b]of blobs)await putPhoto(id,b)}catch(e){note('Не вдалося відновити фото. Дані не змінено.');return}
   S=Object.assign(fresh(),d);save();render()})
 }catch(e){note('Копія пошкоджена або несумісна. Дані не змінено.')}}
EXT.set=()=>'<div class="card"><h3>Початок обліку</h3><label>Початковий баланс, грн<input id="sb" inputmode="decimal" value="'+plain(S.start)+'" placeholder="0"></label>'+dateIn('sd','Дата початку обліку',S.startDate)+'<button class="full primary" data-a="saveStart">Зберегти</button></div>'
 +'<div class="card">'+select('theme','Тема',[['auto','Як в iPhone'],['light','Світла'],['dark','Темна']],S.theme)+'<button class="full" data-a="go" data-t="cats">Категорії ›</button></div>'
 +'<div class="card"><h3>Резервна копія</h3><p class="muted">Остання копія: '+(S.lastBackup?dmy(S.lastBackup):'ще не створювалась')+'. Зберігайте ZIP у «Файли» → iCloud Drive.</p><button class="full primary" data-a="zip">Створити копію зараз (ZIP)</button><label>Відновити з копії (ZIP)<input id="zipf" type="file" accept=".zip,application/zip"></label><div id="note" class="muted" role="status"></div></div>'
 +'<div class="card"><button class="full out" data-a="wipe">Скинути всі дані</button></div>';

/* ---------- Події ---------- */
document.addEventListener('click',async e=>{
 if(e.target.id==='veil'&&$('box').querySelector('[data-a=go]')){close();return}
 const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,t=b.dataset.t;
 if(a==='quick'){[F.from,F.to]=range(t);render()}
 else if(a==='freset'){F={...F0};render()}
 else if(a==='ctype'){ct=t;render()}
 else if(a==='cat')catCard(catsOf(ct)[t]);
 else if(a==='catNew')catName_('');
 else if(a==='catRen')catName_(curCat);
 else if(a==='catArch'){const i=S.arch[ct].indexOf(curCat);if(i<0&&lastActive(curCat)){$('err').textContent='Має лишитися хоча б одна категорія.';return}if(i<0)S.arch[ct].push(curCat);else S.arch[ct].splice(i,1);save();close();render()}
 else if(a==='catDel'){if(lastActive(curCat)){$('err').textContent='Має лишитися хоча б одна категорія.';return}ask('Видалити категорію «'+curCat+'»?',()=>dropCat(curCat))}
 else if(a==='catMerge')mergeForm();
 else if(a==='mergeGo'){const k=$('m1').value,x=$('m2').value;if(k===x){$('err').textContent='Виберіть дві різні категорії.';return}
  ask('Перенести всі операції з «'+x+'» до «'+k+'»?',()=>{S.ops.forEach(o=>{if(o.type===ct&&o.cat===x)o.cat=k});S.arch[ct]=S.arch[ct].filter(c=>c!==k);dropCat(x)})}
 else if(a==='phBack'){const p=S.delPhotos.find(p=>p.id===b.dataset.p),o=S.ops.find(o=>o.id===p.op);if(o){o.photos=(o.photos||[]).concat(p.id);S.delPhotos=S.delPhotos.filter(x=>x!==p);save();render();if(o.deleted)open('<p>Фото повернено в операцію, яка теж у кошику.</p><button class="full" data-a="close">Добре</button>')}}
 else if(a==='phKill')ask('Видалити фото назавжди?',()=>{S.delPhotos=S.delPhotos.filter(p=>p.id!==b.dataset.p);dropPhoto(b.dataset.p)});
 else if(a==='killSel'){if(tsel.size)ask('Видалити вибрані записи назавжди?',()=>kill(new Set(tsel)))}
 else if(a==='killAll')ask('Очистити весь кошик?',()=>setTimeout(()=>ask('Точно? Це видалить усе з кошика назавжди.',()=>{kill(new Set(S.ops.filter(o=>o.deleted).map(o=>o.id)));S.delPhotos.forEach(p=>dropPhoto(p.id));S.delPhotos=[]})));
 else if(a==='report'){R.kind=t;openSaved='';view='report';render();scrollTo(0,0)}
 else if(a==='saved'){const r=S.reports.find(r=>r.id===t);Object.assign(R,{kind:r.kind,from:r.from,to:r.to,from2:r.from2||R.from2,to2:r.to2||R.to2,step:r.step||'day'});openSaved=r.id;view='report';render();scrollTo(0,0)}
 else if(a==='rq'){[R.from,R.to]=range(t);render()}
 else if(a==='step'){R.step=t;render()}
 else if(a==='drill'){const v=b.dataset.v;F={...F0,from:R.from<S.startDate?S.startDate:R.from,to:R.to};
  if(t==='bucket'){F.type='in';const l=inRange().filter(o=>o.type==='in'&&bucket(o)===v).map(o=>o.date).sort();F.from=l[0];F.to=l[l.length-1]}
  if(t==='cat'){F.type='out';F.cat='out:'+v}
  if(t==='sup'){F.sup=v;F.cat='out:'+BUY;F.type='out'}
  if(t==='p1'||t==='p2'){if(t==='p2'){F.from=R.from2<S.startDate?S.startDate:R.from2;F.to=R.to2}F.type=v}
  view='ops';render();scrollTo(0,0)}
 else if(a==='repSave'){open('<h2>Зберегти звіт</h2><label>Назва<input id="rn" value="'+esc(KINDS[R.kind]+', '+rangeName(R.from,R.to))+'"></label><button class="full primary" data-a="repOk">Зберегти</button><button class="full" data-a="close">Скасувати</button>')}
 else if(a==='repOk'){const r={id:uid(),name:$('rn').value.trim()||KINDS[R.kind],kind:R.kind,from:R.from,to:R.to,from2:R.from2,to2:R.to2,step:R.step,created:today()};S.reports.push(r);openSaved=r.id;save();close();render()}
 else if(a==='repDel')ask('Видалити збережений звіт?',()=>{S.reports=S.reports.filter(r=>r.id!==openSaved);openSaved='';view='reports'});
 else if(a==='xlsx')give(fileName('xlsx'),xlsx);
 else if(a==='pdf')give(fileName('pdf'),pdf);
 else if(a==='zip'){if(await give('Мій магазин_Резервна копія_'+dmy(today())+'.zip',zipBackup)){S.lastBackup=today();save();render();note('Копію передано на збереження.')}}
 else if(a==='wipe')ask('Скинути всі дані? Повернути їх можна лише з резервної копії.',()=>setTimeout(()=>ask('Останнє підтвердження: видалити всі операції, постачальників і фото?',()=>{idb('readwrite',st=>st.clear()).catch(()=>{});S=fresh()})));
});
document.addEventListener('input',e=>{const t=e.target;
 if(['fq','ft','fs','fc','ff','fto'].includes(t.id)){F={q:$('fq').value,type:$('ft').value,sup:$('fs').value,cat:$('fc').value,from:$('ff').value,to:$('fto').value};$('opsres').innerHTML=opsResult()}
 if(['tq','tfrom','tto'].includes(t.id)){tq=$('tq').value;tfrom=$('tfrom').value;tto=$('tto').value;tsel.clear();$('binres').innerHTML=binList();hydrate()}
 if(['rf','rt','rf2','rt2'].includes(t.id)){R.from=$('rf').value;R.to=$('rt').value;if($('rf2')){R.from2=$('rf2').value;R.to2=$('rt2').value}$('rep').innerHTML=reportBody()}});
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset.sel)t.checked?tsel.add(t.dataset.sel):tsel.delete(t.dataset.sel);
 if(t.id==='zipf'&&t.files[0])restore(t.files[0])});
document.addEventListener('toggle',e=>{if(e.target.matches('details'))filtersOpen=e.target.open},true);
document.addEventListener('pointerdown',e=>{const g=e.target.closest('.cgrip');if(!g)return;e.preventDefault();
 const row=g.parentElement,list=row.parentElement;
 const move=ev=>{let p;while((p=row.previousElementSibling)&&ev.clientY<p.getBoundingClientRect().top+p.offsetHeight/2)list.insertBefore(p,row.nextSibling);
  while((p=row.nextElementSibling)&&ev.clientY>p.getBoundingClientRect().top+p.offsetHeight/2)list.insertBefore(p,row);if(ev.clientY<200)scrollBy(0,-12);else if(ev.clientY>innerHeight-60)scrollBy(0,12)};
 const end=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);
  const a=catsOf(ct),names=[...list.children].map(r=>a[r.dataset.c]);let k=0;const res=a.map(c=>names.includes(c)?names[k++]:c);if(ct==='in')S.inCats=res;else S.outCats=res;save();render()};
 addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end)});
S.ops.forEach(o=>{o.comment=o.comment||''});
render();
