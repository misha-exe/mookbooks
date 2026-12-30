
  window.addEventListener("DOMContentLoaded", () => {
(() => {
const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const get=(k,d)=>{try{return JSON.parse(localStorage['mb_'+k])??d}catch{return d}};
const set=(k,v)=>{try{localStorage['mb_'+k]=JSON.stringify(v)}catch{alert('Browser storage is full.')}};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const CATS=['Arts','Biography','Business and Finance',"Children's",'Fiction','Health & Wellness','History','Science and Mathematics','Social Sciences','Short Stories','Textbooks'];
const main=$('#home'), view=$('#view'), header=$('header > div'), guestHeader=header.innerHTML;

/* Catalog is read from the home page cards, then joined with published works */
const bySection={Textbooks:'Textbooks',Kids:"Children's"};
const extra={'How Europe Underdeveloped Africa':['History'],'A Walk in the Night and Other Stories':['Short Stories'],'Modern Physics':['Science and Mathematics'],'Organic Chemistry':['Science and Mathematics'],Macroeconomics:['Business and Finance'],'Psychology 101':['Social Sciences']};
const base=new Map(window.BOOKS.map(b=>[b.id,{...b,cats:[...new Set([b.cat,...(extra[b.title]||[])])]}]));
$$('article',main||document.createElement('div')).forEach(x=>x.dataset.id=slug($('h3',x).textContent));
let S={me:null,books:[],data:{shelf:[],read:{}},spaces:[]};
const works=()=>S.books;
const books=()=>[...works().filter(w=>w.status==='published'),...base.values()];
const find=id=>books().find(b=>b.id===id)||works().find(w=>w.id===id&&w.owner===me()?.email);

/* Session and per-user data come from the server */
const me=()=>S.me;
const data=()=>S.data;
const save=d=>{S.data=d;api('data',d,{keepalive:true}).catch(e=>toast(e.message,true))};
const PAGE=document.body.dataset.page, ID=new URLSearchParams(location.search).get('id')||'';
const url=h=>{const [r,id]=h.slice(1).split('/');return ['discover','trending','categories'].includes(r)?'/#'+r:'/'+({signin:'sign-in',signup:'sign-up'}[r]||r)+(id?'?id='+encodeURIComponent(id):'')};
const go=h=>{location.href=url(h)};
const fix=()=>$$('a[href^="#"]').forEach(x=>{const h=x.getAttribute('href');if(h!=='#'||!x.closest('footer'))x.setAttribute('href',url(h))});
new MutationObserver(fix).observe(document.body,{childList:true,subtree:true});
const home=()=>({writer:'#works',reader:'#library'})[me().type]||'#admin';
const login=u=>{const n=get('next');set('next',null);go(n||home())};

/* UI pieces */
const btn='px-5 py-2.5 rounded-full text-sm font-semibold transition-colors ';
const dark=btn+'bg-slate-900 text-white hover:bg-slate-800', light=btn+'border border-slate-200 bg-white hover:border-brand-500';
const field='w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500';
const input=(n,l,t='text',x='')=>`<label class="block text-sm font-medium">${l}<input name="${n}" type="${t}" required class="${field} mt-1" ${x}></label>`;
const cover=b=>`<div class="book-hover aspect-[2/3] rounded-xl overflow-hidden bg-brand-100 flex items-center justify-center text-center">${b.img?`<img src="${esc(b.img)}" alt="Cover of ${esc(b.title)}" class="w-full h-full object-cover">`:`<span class="p-4 font-black text-brand-900">${esc(b.title)}</span>`}</div>`;
const card=(b,w='w-[150px] sm:w-[200px] flex-shrink-0 snap-start')=>`<a href="#book/${b.id}" class="block ${w}">${cover(b)}<h3 class="font-bold leading-tight mt-3 mb-1">${esc(b.title)}</h3><p class="text-sm text-slate-500">${esc(b.author)}</p></a>`;
const track=(title,list)=>`<section class="mt-10"><div class="flex justify-between items-center mb-4"><h2 class="text-2xl font-black tracking-tight">${title}</h2><div class="flex gap-2"><button class="${light}" data-scroll="-1" aria-label="Scroll left">‹</button><button class="${light}" data-scroll="1" aria-label="Scroll right">›</button></div></div><div class="track flex gap-5 overflow-x-auto scroll-smooth snap-x scrollbar-hide py-2">${list.map(b=>card(b)).join('')||'<p class="text-slate-500">No other books yet.</p>'}</div></section>`;
const grid=(list,empty='No books here yet.')=>list.length?`<div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-6">${list.map(b=>card(b,'')).join('')}</div>`:`<p class="text-slate-500">${empty}</p>`;
const page=(title,body,max='max-w-7xl')=>view.innerHTML=`<div class="${max} mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 min-h-screen">${me()?.type==='writer'?`<nav class="flex gap-6 border-b border-slate-200 mb-8 text-sm font-semibold">${tabs([['library','My Library'],['shelf','My Bookshelf'],['works','My Works']])}</nav>`:''}${title?`<h1 class="text-3xl sm:text-4xl font-black tracking-tight mb-6">${title}</h1>`:''}${body}</div>`;
const tabs=list=>{const h=PAGE==='index'?home().slice(1):PAGE;return list.map(([r,l])=>`<a href="#${r}" class="py-2 whitespace-nowrap border-b-2 ${h===r?'border-brand-600 text-brand-600':'border-transparent text-slate-600'}">${l}</a>`).join('')};

function drawHeader(){
  const u=me();
  if(!u){header.innerHTML=guestHeader;$$('button',header).forEach(b=>b.onclick=()=>go('#signin'));return}
  const colors=['#4f46e5','#0284c7','#059669','#d97706','#e11d48','#9333ea'];
  header.innerHTML=`<a href="${home()}" class="text-base sm:text-xl font-black tracking-tighter"><span class="text-brand-600">Mook</span>books<span class="text-amber-500">.</span></a>
  <nav class="flex gap-2 sm:gap-8 text-[11px] sm:text-sm font-medium">${tabs([['library','My Library'],['shelf','My Bookshelf'],['flipbook','My Flipbook']])}</nav>
  <div class="relative"><button id="avatar" aria-label="Account menu" class="w-9 h-9 rounded-full text-white font-bold ring-2 ring-white shadow" style="background:${colors[u.color]}">${esc(u.first[0].toUpperCase())}</button>
  <div id="menu" hidden class="absolute right-0 top-12 w-64 bg-white rounded-xl card-shadow overflow-hidden border border-slate-100"><div class="h-1.5 bg-gradient-to-r from-purple-400 via-brand-600 to-emerald-300"></div><div class="p-4 border-b"><p class="font-bold">${esc(u.first+' '+u.last)}</p><p class="text-sm text-slate-500 break-all">${esc(u.email)}</p></div>${['Profile','Notifications','Settings'].map(x=>`<a href="#${x.toLowerCase()}" class="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50">${icon(x)}${x}</a>`).join('')}<button id="logout" class="flex items-center gap-3 w-full px-4 py-3 text-sm border-t hover:bg-slate-50">${icon('Log out')}Log out</button></div></div>`;
  $('#avatar').onclick=e=>{e.stopPropagation();$('#menu').hidden^=1};
  $('#logout').onclick=()=>{api('logout',{}).then(()=>go('#'))};
}

/* For You feed: ranks unseen books by what the reader opens, lingers on, finishes and saves */
let watcher;
function ranked(seen){
  const d=data(),score={};
  books().forEach(b=>{const r=d.read[b.id]||{};const w=(r.opened?1:0)+Math.min((r.secs||0)/60,5)+(r.done?3:0)+(d.shelf.includes(b.id)?2:0);[b.author,...b.cats].forEach(k=>score[k]=(score[k]||0)+w)});
  (me().interests||[]).forEach(k=>score[k]=(score[k]||0)+3);
  const s=b=>[b.author,...b.cats].reduce((n,k)=>n+(score[k]||0),0);
  return books().filter(b=>!seen.has(b.id)).sort((a,b)=>s(b)-s(a));
}
function feed(){
  page('Curated for you','<div id="rows"></div><div id="more" class="py-6"></div>');
  const seen=new Set(),more=$('#more');let busy=false,n=0;
  watcher=new IntersectionObserver(([e])=>{if(!e.isIntersecting||busy)return;busy=true;
    more.innerHTML='<div class="flex gap-5 overflow-hidden animate-pulse">'+'<div class="w-[150px] sm:w-[200px] aspect-[2/3] flex-shrink-0 rounded-xl bg-slate-200"></div>'.repeat(5)+'</div>';
    setTimeout(()=>{if(!more.isConnected)return;const next=ranked(seen).slice(0,6);next.forEach(b=>seen.add(b.id));
      if(next.length)$('#rows').insertAdjacentHTML('beforeend',track(n++?'More you might like':'Start here',next));
      more.innerHTML='';busy=false;watcher.disconnect();
      if(ranked(seen).length)watcher.observe(more);else more.innerHTML='<p class="text-center text-slate-500">You’re all caught up. New books will appear here.</p>'},600)},{rootMargin:'200px'});
  watcher.observe(more);
}

function bookPage(b){
  const d=me()?data():{shelf:[],read:{}};
  page('',`<div class="grid md:grid-cols-[260px_1fr] gap-8"><div class="w-48 md:w-full mx-auto">${cover(b)}</div><div><h1 class="text-3xl sm:text-5xl font-black tracking-tight">${esc(b.title)}</h1><p class="text-brand-600 font-semibold mt-2">${esc(b.author)}</p>
  <p class="mt-4 text-slate-600 leading-relaxed">${esc(b.premise||`A ${b.cats[0]} title by ${b.author}. A full premise has not been added yet.`)}</p>
  <h2 class="font-bold mt-6">About the Author</h2><p class="text-slate-600">${esc(b.about||`${b.author} has not added an About section yet.`)}</p>
  <div class="flex flex-col gap-3 mt-6 max-w-xs"><button id="start" class="${dark}">${d.read[b.id]?.opened?'Continue Reading':'Start Reading'}</button><button id="add" class="${light}">${d.shelf.includes(b.id)?'On your Bookshelf':'Add to Bookshelf'}</button></div></div></div>
  ${track('See more books from this author',books().filter(x=>x.id!==b.id&&x.author===b.author))}${track('See more books like this',books().filter(x=>x.id!==b.id&&x.cats.some(c=>b.cats.includes(c))))}`);
  const gate=fn=>()=>{if(!me()){set('next','#book/'+b.id);go('#signin')}else fn()};
  $('#start').onclick=gate(()=>go('#read/'+b.id));
  $('#add').onclick=gate(()=>{const d=data();if(!d.shelf.includes(b.id))d.shelf.push(b.id);save(d);$('#add').textContent='On your Bookshelf'});
}

let leave;
async function reader(b){
  const d=data(),r=d.read[b.id]||={page:0,secs:0};r.opened=true;save(d);
  const file=b.fileUrl?{name:b.fileName||''}:null;
  const isTxt=file&&/\.txt$/i.test(file.name);
  const src=isTxt?b.fileUrl:b.textUrl;
  const text=src?await (await fetch(src)).text():'';
  const pages=text?text.match(/[\s\S]{1,1500}(\s|$)|[\s\S]{1,1500}/g):file?null:[1,2,3,4,5].map(i=>`Sample page ${i}. The full text of “${b.title}” has not been added yet.`);
  page(esc(b.title),pages?'<article id="pg" class="bg-white rounded-2xl border border-slate-100 p-6 sm:p-10 font-serif text-lg leading-relaxed whitespace-pre-wrap min-h-[50vh]"></article><div class="flex justify-between items-center mt-4"><button id="prev" class="'+light+'">Previous</button><span id="num" class="text-sm text-slate-500"></span><button id="next" class="'+dark+'">Next</button></div>':'<div id="doc"></div>','max-w-3xl');
  let i=pages?Math.min(r.page,pages.length-1):0,t=Date.now();
  const update=fn=>{const d=data();fn(d.read[b.id]);save(d)};
  leave=()=>{const s=(Date.now()-t)/1000;t=Date.now();if(me())update(x=>x.secs+=Math.min(s,600))};
  if(!pages){const url=b.fileUrl;$('#doc').innerHTML=(/pdf$/i.test(file.name)?`<iframe src="${url}" class="w-full h-[70vh] mb-4" title="Book"></iframe>`:'<p class="mb-4">This format can’t be shown in the browser yet.</p>')+`<a class="${dark}" href="${url}" download="${esc(file.name)}">Download file</a>`;return}
  const show=()=>{$('#pg').textContent=pages[i];$('#num').textContent=`Page ${i+1} of ${pages.length}`;update(x=>{x.page=i;if(i===pages.length-1)x.done=true})};
  $('#prev').onclick=()=>{if(i){i--;show()}};$('#next').onclick=()=>{if(i<pages.length-1){i++;show()}};show();
}

const api=async(a,body,opt={})=>{const r=await fetch('/api?a='+a,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),...opt}:{});const j=await r.json();if(!r.ok)throw Object.assign(new Error(j.error),j);return j};
const toast=(m,bad)=>{const t=document.createElement('div');t.setAttribute('role','status');t.className='toast '+(bad?'bg-rose-600':'bg-slate-900');t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),3500)};
const flash=m=>sessionStorage.mb_toast=m;
function showError(f,e){const m=$('#msg',f);m.textContent=e.message;$$('.err',f).forEach(x=>x.classList.remove('err','shake'));const x=e.field&&f.elements[e.field];if(x){const w=x.closest('label')||x;void w.offsetWidth;w.classList.add('err','shake');x.focus()}}
const submit=(fn)=>{const f=$('#f');f.noValidate=true;f.onsubmit=async e=>{e.preventDefault();const b=e.submitter;
  const miss=[...f.elements].find(x=>x.willValidate&&!x.validity.valid);if(miss)return showError(f,{field:miss.name,message:miss.validity.valueMissing?'Please fill in this field.':miss.validationMessage});
  b.disabled=true;try{await fn(Object.fromEntries(new FormData(f)),b,f)}catch(x){showError(f,x)}b.disabled=false}};
const eye=off=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>${off?'<path d="M4 4l16 16"/>':''}</svg>`;
const secret=(n,l)=>`<div class="relative">${input(n,l,'password','minlength="8"')}<button type="button" data-eye aria-label="Show password" class="absolute right-3 top-9 text-slate-500">${eye()}</button></div>`;
const eyes=()=>$$('[data-eye]').forEach(b=>b.onclick=()=>{const i=$('input',b.parentNode),show=i.type==='password';i.type=show?'text':'password';b.innerHTML=eye(show);b.setAttribute('aria-label',show?'Hide password':'Show password')});

function auth(up){
  const shell=(h,body,fn)=>{page(h,`<form id="f" class="space-y-4">${body}<p id="msg" role="alert" class="text-sm text-rose-600 text-center"></p></form>`,'max-w-md');submit(fn);eyes()};
  const alt=(q,h,l)=>`<p class="text-sm text-center">${q} <a class="text-brand-600 font-semibold" href="#${h}">${l}</a></p>`;
  if(!up){shell('Sign in',input('email','Email','email')+secret('pass','Password')+`<button class="${dark} w-full">Sign in</button>`+['Google','Apple','Facebook'].map(p=>`<button type="button" data-social="${p}" class="${light} w-full flex justify-center items-center gap-2"><img src="https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${p.toLowerCase()}.svg" alt="" class="w-4 h-4">Sign in with ${p}</button>`).join('')+alt('New here?','signup','Create an account'),
    async v=>{const {me}=await api('signin',v);S.me=me;login(me)});
    $$('[data-social]').forEach(b=>b.onclick=()=>{location.href='/api?a=oauth&p='+b.dataset.social.toLowerCase()});return}
  const u={},link=alt('Have an account?','signin','Sign in');
  const one=()=>shell('Sign up: step 1 of 3',['reader','writer'].map(t=>`<label class="flex gap-3 p-5 rounded-2xl border border-slate-200 bg-white font-semibold"><input type="radio" name="type" value="${t}" required> I’m a ${t==='reader'?'Reader':'Writer'}</label>`).join('')+`<button class="${dark} w-full">Continue</button>`+link,v=>{u.type=v.type;two()});
  const two=()=>shell('Sign up: step 2 of 3',input('first','First name')+input('last','Last name')+input('email','Email','email')+secret('pass','Password')+secret('confirm','Confirm password')+`<button class="${dark} w-full">Continue</button>`+link,
    async v=>{if(v.pass!==v.confirm)throw {field:'confirm',message:'Passwords don’t match.'};Object.assign(u,v);await api('signup',u);three()});
  const three=()=>shell('Sign up: step 3 of 3',input('code',`6-digit code sent to ${esc(u.email)}`,'text','inputmode="numeric" maxlength="6"')+`<button class="${dark} w-full">Verify email</button>`,async v=>{const {me}=await api('verify',{email:u.email,code:v.code});S.me=me;go('#onboarding')});
  one();
}

function editor(id){
  const w=S.books.find(x=>x.id===id&&x.owner)||{cats:[],status:'draft'};
  page('Your book',`<form id="f" class="space-y-4">${input('title','Title','text',`value="${esc(w.title)}"`)}
  <label class="block text-sm">Book cover (JPG, PNG or WebP)${w.img?`<img src="${esc(w.img)}" alt="Current cover" class="w-24 rounded-lg my-2">`:''}<input type="file" name="cover" accept=".jpg,.jpeg,.png,.webp" class="block mt-1"></label>
  <label class="block text-sm">Publish under<select name="by" class="${field}"><option value="">My account name</option><option value="pen" ${w.pen?'selected':''}>A pen name</option></select></label>
  <input name="pen" aria-label="Pen name" placeholder="Pen name" value="${esc(w.pen)}" class="${field}" ${w.pen?'':'hidden'}>
  <label class="block text-sm">Premise<textarea name="premise" required class="${field}">${esc(w.premise)}</textarea></label>
  <fieldset class="grid grid-cols-2 gap-2 text-sm"><legend class="font-bold mb-2">Categories</legend>${CATS.map(c=>`<label><input type="checkbox" name="cats" value="${esc(c)}" ${w.cats.includes(c)?'checked':''}> ${c}</label>`).join('')}</fieldset>
  <input name="sub" placeholder="Subcategories, separated by commas" value="${esc(w.sub)}" class="${field}">
  <label class="block text-sm">Write with Mookbooks<textarea name="text" rows="10" class="${field} font-serif"></textarea></label>
  <label class="block text-sm">Or upload a file ${w.fileName?`(${esc(w.fileName)})`:''}<input type="file" name="file" accept=".doc,.docx,.pdf,.epub,.txt" class="block mt-1"></label>
  <div class="flex flex-wrap gap-3"><button value="draft" class="${light}">Save</button><button value="review" class="${light}">Review</button><button value="published" class="${dark}">Publish</button>${w.id?`<button type="button" id="del" class="${btn}text-rose-600">Delete</button>`:''}</div><p id="msg" role="alert" class="text-rose-600 text-sm"></p></form>`,'max-w-2xl');
  const f=$('#f');
  f.elements.by.onchange=e=>{const p=f.elements.pen;p.hidden=!e.target.value;if(p.hidden)p.value=''};
  const save=$$('button[value]',f);
  if(w.textUrl){save.forEach(b=>b.disabled=true);fetch(w.textUrl,{cache:'no-store'}).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{f.elements.text.value=t;save.forEach(b=>b.disabled=false)}).catch(()=>toast('Couldn’t load your text. Reload before editing.',true))}
  const put=async(file,kind)=>{const {key,url,type}=await api('upload',{name:file.name,size:file.size,kind});const r=await fetch(url,{method:'PUT',headers:{'Content-Type':type},body:file});if(!r.ok)throw new Error('Upload failed.');return key};
  submit(async(v,b)=>{const to=b.value,body={...v,id:w.id,cats:new FormData(f).getAll('cats'),pen:v.by?v.pen.trim():'',status:to==='review'?w.status:to,taken:[...base.keys()],cover:undefined,file:undefined};
    if(v.by&&!body.pen)throw {field:'pen',message:'Enter your pen name.'};
    if(!body.cats.length)throw new Error('Choose at least one category.');
    try{if(v.cover.size)body.coverKey=await put(v.cover,'cover');if(v.file.size){body.fileKey=await put(v.file,'file');body.fileName=v.file.name}
      const r=await api('saveBook',body);flash(to==='published'?'Book published.':w.id?'Book saved.':'Book created.');go(to==='review'?'#book/'+r.id:'#works')}
    catch(x){toast('Your book wasn’t saved: '+x.message,true);throw x}});
  if(w.id)$('#del').onclick=async()=>{if(!confirm('Delete this book permanently?'))return;try{await api('deleteBook',{id:w.id});flash('Book deleted.');go('#works')}catch(x){toast(x.message,true)}};
}

function onboarding(){
  // row by row, so that every category appears; a few repeat to fill the edges
  const rows=[['Arts','Science and Mathematics','History'],['Biography','Fiction',"Children's"],['History','Business and Finance','Short Stories'],['Social Sciences','Textbooks','Arts'],['Fiction','Health & Wellness','Biography']];
  const picked=new Set(),colors=['#a7f3c0','#f5b330','#8583ff','#fda4af','#7dd3fc'];
  view.innerHTML=`<div id="ob" role="dialog" aria-label="Choose your interests"><div class="ob-inner">
  <h1><svg class="ob-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l3 5 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/></svg><span class="ob-line"><span>Choose</span></span><span class="ob-line"><span>your <b>goals!</b></span></span><svg class="ob-arrow" viewBox="0 0 30 50" aria-hidden="true"><path d="M20 2C26 18 16 30 10 24s10-10 10 4S12 42 6 46m0-8v9h9"/></svg></h1>
  <div>${rows.map(r=>`<div class="ob-row scrollbar-hide"><div>${r.map(c=>`<button type="button" aria-pressed="false" data-c="${esc(c)}">${c}</button>`).join('')}</div></div>`).join('')}</div>
  <button id="ob-go" disabled>Continue</button></div></div>`;
  document.body.style.overflow='hidden';
  $$('.ob-row').forEach((row,i)=>{row.scrollLeft=(row.scrollWidth-row.clientWidth)/2+(i%2?18:-18);
    let x=null,moved=0;row.onpointerdown=e=>{moved=0;if(e.pointerType==='mouse')x=e.clientX};
    row.onpointermove=e=>{if(x!==null&&e.buttons){row.scrollLeft-=e.clientX-x;moved+=Math.abs(e.clientX-x);x=e.clientX}};
    row.onpointerup=row.onpointerleave=()=>x=null;row.addEventListener('click',e=>{if(moved>6)e.stopPropagation()},true)});
  let n=0;
  $$('[data-c]').forEach(b=>b.onclick=()=>{const c=b.dataset.c,on=!picked.has(c),color=colors[n++%colors.length];on?picked.add(c):picked.delete(c);
    $$('[data-c]').filter(x=>x.dataset.c===c).forEach(x=>{x.setAttribute('aria-pressed',on);x.style.background=on?color:''});$('#ob-go').disabled=!picked.size});
  $('#ob-go').onclick=async()=>{try{await api('interests',{list:[...picked]});$('#ob').classList.add('out');sessionStorage.mb_fade=1;const next=get('next');set('next',null);setTimeout(()=>go(next||home()),500)}catch(x){toast(x.message,true)}};
}

function icon(n){const d={Profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',Notifications:'<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 8H4c0-1 2-2 2-8m4 11h4"/>',Settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M19 5l-3 3m-8 8-3 3"/>','Log out':'<path d="M10 4H5v16h5m4-12 4 4-4 4m4-4H9"/>'};
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-brand-600" aria-hidden="true">${d[n]}</svg>`}

function connected(){
  const u=me();
  view.firstElementChild.insertAdjacentHTML('beforeend',`<section class="mt-10"><h2 class="text-xl font-bold">Connected social accounts</h2><p class="text-sm text-slate-500 mb-4">Connect an account for a simple and secure login.</p>${['Google','Apple','Facebook'].map(p=>{const k=p.toLowerCase(),on=u.social?.[k];return `<div class="flex items-center justify-between bg-white border border-slate-100 rounded-xl p-3 mb-2"><span class="flex items-center gap-3"><img src="https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${k}.svg" alt="" class="w-5 h-5">${p}</span><button type="button" data-link="${k}" data-on="${on?1:''}" class="${on?light:dark}">${on?'Disconnect':'Connect'}</button></div>`}).join('')}</section>`);
  $$('[data-link]').forEach(b=>b.onclick=async()=>{const p=b.dataset.link;if(!b.dataset.on){location.href='/api?a=oauth&p='+p;return}
    try{await api('unlink',{p});flash('Account disconnected.');go('#profile')}catch(x){toast(x.message,true)}});
}

function notifications(){
  const u=me(),p={book:true,newBooks:true,weekly:true,marketing:false,...u.prefs};
  const list=[...(u.type==='writer'?[['book','My Book is created/updated']]:[]),['newBooks','New books alert'],['weekly','Weekly stats report'],['marketing','Marketing emails']];
  page('Notifications',`<p class="text-slate-500 mb-6">Manage the messages you’d like to receive from Mookbooks. Please note that we may send you important information about your account outside of your preferred settings.</p><form id="f" class="space-y-3">${list.map(([k,l])=>`<label class="flex items-center gap-3"><input type="checkbox" name="${k}" class="w-4 h-4 accent-indigo-600" ${p[k]?'checked':''}> ${l}</label>`).join('')}<button class="${dark}">Save changes</button><p id="msg" class="text-sm text-rose-600"></p></form>`,'max-w-lg');
  submit(async(v,b,f)=>{const prefs={...p};list.forEach(([k])=>prefs[k]=f.elements[k].checked);await api('prefs',prefs);S.me.prefs=prefs;toast('Notification settings saved.')});
}

function popup(html){const d=document.createElement('dialog');d.className='rounded-2xl p-6 w-[90vw] max-w-sm card-shadow backdrop:bg-slate-900/60';d.innerHTML=html;view.append(d);d.showModal();return d}

function settings(){
  page('Security settings',`<h2 class="font-bold mb-3">Reset password</h2><form id="f" class="space-y-4">${secret('current','Current password')+secret('pass','New password')+secret('confirm','Confirm new password')}<button class="${dark}">Reset password</button><p id="msg" role="alert" class="text-sm text-rose-600"></p></form>${me().type==='superadmin'?'':`<div class="border-t mt-10 pt-6 text-left"><button id="kill" class="${btn}bg-rose-600 text-white">Delete my account</button></div>`}`,'max-w-lg');
  submit(async(v,b,f)=>{await api('password',v);f.reset();toast('Password changed.')});eyes();
  const k=$('#kill');if(!k)return;
  k.onclick=()=>{const d=popup(`<h2 class="text-xl font-black mb-2">Delete your account?</h2><p class="text-sm text-slate-600 mb-4">This permanently removes your account, reading history${me().type==='writer'?' and all your books':''}. Type <b>DELETE MY ACCOUNT</b> to confirm.</p><input id="phrase" aria-label="Confirmation phrase" class="${field} mb-4" autocomplete="off"><div class="flex gap-3 justify-end"><button id="no" class="${light}">Cancel</button><button id="yes" class="${btn}bg-rose-600 text-white disabled:opacity-40" disabled>Delete</button></div>`);
    d.onclose=()=>d.remove();$('#no',d).onclick=()=>d.close();$('#phrase',d).oninput=e=>$('#yes',d).disabled=e.target.value!=='DELETE MY ACCOUNT';
    $('#yes',d).onclick=async e=>{e.target.disabled=true;try{await api('deleteAccount',{confirm:$('#phrase',d).value});d.close();
      const ok=popup(`<div class="text-center"><h2 class="text-xl font-black mb-2">Account deleted</h2><p class="text-sm text-slate-600 mb-4">Your account has been permanently deleted.</p><button id="done" class="${dark}">OK</button></div>`);
      ok.onclose=()=>{location.href='/'};$('#done',ok).onclick=()=>ok.close()}catch(x){toast(x.message,true);e.target.disabled=false}}};
}

async function admin(){
  if(!['superadmin','volunteer'].includes(me().type))return go(home());
  const boss=me().type==='superadmin',row=(a,b,k,v)=>`<div class="flex justify-between gap-3 bg-white border rounded-xl p-3 mb-2 text-sm"><span class="break-all">${esc(a)} · ${esc(b)}</span><button class="text-rose-600" data-${k}="${esc(v)}">Delete</button></div>`;
  const users=boss?(await api('users',{})).users:[];
  page('Administration',(boss?`<h2 class="font-bold mb-3">Add a volunteer</h2><form id="f" class="space-y-3 mb-8">${input('first','Name')+input('email','Email','email')+secret('pass','Temporary password')}<button class="${dark}">Add volunteer</button><p id="msg" class="text-rose-600 text-sm"></p></form><h2 class="font-bold mb-3">Users</h2>${users.map(u=>row(u.email,u.type,'user',u.email)).join('')}`:'')+`<h2 class="font-bold my-3">Published books</h2>${S.books.map(b=>row(b.title,b.author,'book',b.id)).join('')||'<p>None yet.</p>'}`,'max-w-3xl');
  if(boss){submit(async v=>{await api('addVolunteer',v);flash('Volunteer added.');go('#admin')});eyes()}
  $$('[data-user],[data-book]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete permanently?'))return;try{b.dataset.user?await api('removeUser',{email:b.dataset.user}):await api('deleteBook',{id:b.dataset.book});flash('Deleted.');go('#admin')}catch(x){toast(x.message,true)}});
}

function myWorks(){
  const mine=works().filter(w=>w.owner===me().email);
  page('My Works',(mine.length?`<div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-6">${mine.map(w=>`<div>${card(w,'')}<p class="text-xs my-2">${w.status}</p><a class="text-sm font-semibold text-brand-600" href="#edit/${w.id}">Edit</a></div>`).join('')}</div>`:'<div class="h-[50vh] flex items-center justify-center text-slate-500">You have no works yet.</div>')+'<a href="#edit/new" aria-label="Add a work" class="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-brand-600 text-white text-3xl flex items-center justify-center card-shadow">+</a>');
}
const INFO={
vision:['Our vision',['Mookbooks is a free online library uploaded and maintained by a community of volunteers, known as Mookies, through open collaboration.','It is hosted by the Mookie Society, a Nigerian-Sierra Leonean nonprofit funded mainly by donations from readers, and caters mostly to African readers.','Its large catalog of books, academic materials and reading resources, including classics and scanned editions, can be borrowed or read online.']],
privacy:['Privacy Policy',['We collect your name, email address, account type and reading activity to run your account and recommend books.','We do not sell personal information. You can ask us to correct or delete your data at any time.']],
terms:['Terms of Service',['Upload only work you wrote or have the right to share. You keep ownership of your work.','Be respectful in MookSpaces. We may remove content or accounts that break these terms or the law.']],
partner:['Partner with Us',['We welcome schools, libraries, publishers and donors who want to widen access to reading in Africa.']],
blog:['Blog',['No posts yet. News from the Mookie Society will appear here.']],
careers:['Careers',['There are no open paid roles right now. Volunteers can join as Mookies to upload, edit and organise books.']],
help:['Help Centre',['To read a book, sign in, open it and choose Start Reading.','To save it, choose Add to Bookshelf.','To publish, create a Writer account and use the plus button in My Works.']],
editing:['Editing Guide',['Check the title and author name against the source.','Write a short premise without spoilers.','Proofread scanned text and keep the author’s spelling.','Upload only material you have permission to share.']],
contact:['Contact Us',['Our contact channels will be listed here soon.']]};
const links={'Collections':'collections','MookSpaces':'mookspaces','Advanced Search':'search','Vision':'vision','Blog':'blog','Careers':'careers','Privacy Policy':'privacy','Terms of Service':'terms','Partner with Us':'partner','Help Centre':'help','Editing Guide':'editing','Contact Us':'contact'};
$$('footer li a').forEach(a=>a.href='#'+links[a.textContent]);

function route(){
  leave?.();leave=null;watcher?.disconnect();
  const r=PAGE==='index'?'':PAGE,arg=ID,u=me();
  if(u)drawHeader();
  if(r==='admin'&&u)return admin();
  if(r==='onboarding'&&u)return u.interests?go(home()):onboarding();
  if(sessionStorage.mb_fade){sessionStorage.removeItem('mb_fade');view.classList.add('fade-in')}
  const isHome=PAGE==='index'&&!u;
  if(main)main.hidden=!isHome;view.innerHTML='';
  if(isHome){window.startHero?.();drawNew();if(location.hash)$(location.hash)?.scrollIntoView();return}
  scrollTo(0,0);
  if(u&&['','library','signin','signup'].includes(r))return r===''&&u.type==='writer'?myWorks():feed();
  if(r==='signin'||r==='signup')return auth(r==='signup');
  if(r==='book'&&find(arg))return bookPage(find(arg));
  if(INFO[r])return page(INFO[r][0],INFO[r][1].map(p=>`<p class="mb-4 text-slate-600 leading-relaxed">${p}</p>`).join(''),'max-w-3xl');
  if(r==='collections')return page('Collections',`<div class="grid sm:grid-cols-3 gap-4">${CATS.map(c=>`<a href="#category/${slug(c)}" class="category-pill bg-white rounded-2xl p-6 border border-slate-100 font-bold">${c}</a>`).join('')}</div>`);
  if(r==='category'){const c=CATS.find(c=>slug(c)===arg);if(c)return page(c,grid(books().filter(b=>b.cats.includes(c))))}
  if(r==='search'){page('Advanced Search',`<form id="f" class="grid sm:grid-cols-3 gap-3 mb-8"><input name="t" placeholder="Title" class="${field}"><input name="a" placeholder="Author" class="${field}"><select name="c" class="${field}"><option value="">Any category</option>${CATS.map(c=>`<option>${c}</option>`).join('')}</select></form><div id="res"></div>`);
    const f=$('#f'),run=()=>{const v=Object.fromEntries(new FormData(f)),has=(x,y)=>x.toLowerCase().includes(y.toLowerCase());$('#res').innerHTML=grid(books().filter(b=>has(b.title,v.t)&&has(b.author,v.a)&&(!v.c||b.cats.includes(v.c))),'No books match your search.')};
    f.oninput=run;f.onsubmit=e=>e.preventDefault();return run()}
  if(r==='mookspaces')return page('MookSpaces',`<p class="text-slate-600 mb-6 leading-relaxed">MookSpaces is our community, where editors, readers and writers create spaces to talk about books and about Mookbooks.</p><a href="#spaces" class="${dark}">Go to MookSpaces</a>`,'max-w-3xl');
  if(!u){set('next','#'+PAGE+(ID?'/'+ID:''));return go('#signin')}
  if(r==='read'&&find(arg))return reader(find(arg));
  if(r==='spaces'){const all=S.spaces;page('Spaces',`<form id="f" class="flex gap-2 mb-6">${`<input name="n" required placeholder="Name your space" class="${field}">`}<button class="${dark}">Create</button></form>${all.map(s=>`<div class="bg-white p-4 rounded-xl border mb-3"><b>${esc(s.n)}</b><p class="text-sm text-slate-500">Started by ${esc(s.by)}</p></div>`).join('')||'<p class="text-slate-500">No spaces yet. Create the first one.</p>'}`,'max-w-3xl');
    $('#f').onsubmit=e=>{e.preventDefault();api('space',{n:e.target.n.value}).then(()=>{flash('Space created.');go('#spaces')})};return}
  if(r==='shelf')return page('My Bookshelf',grid(data().shelf.map(find).filter(Boolean),'Books you add from their preview pages appear here.'));
  if(r==='flipbook')return page('My Flipbook',grid(Object.keys(data().read).map(find).filter(Boolean),'Books you start reading appear here so you can flip back into them.'));
  if(r==='works'&&u.type==='writer')return myWorks();
  if(r==='edit'&&u.type==='writer')return editor(arg);
  if(r==='profile'){page('Profile',`<form id="f" class="space-y-4">${input('first','First name','text',`value="${esc(u.first)}"`)}${input('last','Last name','text',`value="${esc(u.last)}"`)}${u.type==='writer'?`<label class="block text-sm">About (shown on your books)<textarea name="about" rows="5" class="${field}">${esc(u.about)}</textarea></label>`:''}<button class="${dark}">Save changes</button></form>`,'max-w-lg');
    $('#f').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));v.first=v.first.trim()||u.first;api('profile',v).then(()=>{flash('Profile saved.');go('#profile')}).catch(x=>toast(x.message,true))};connected();return}
  if(r==='notifications')return notifications();
  if(r==='settings')return settings();
  go(home());
}

/* Home page additions */
function drawNew(){
  $('#new')?.remove();const w=books().filter(b=>b.status);
  if(w.length)$('#trending').insertAdjacentHTML('beforebegin',`<div id="new" class="max-w-7xl mx-auto px-4 pb-10">${track('New from our writers',w)}</div>`);
}
if(main){
const grid_=$('#categories .carousel-track'),pills=$$('.category-pill',grid_);
const names={Business:'Business and Finance',Children:"Children's",Health:'Health & Wellness',Science:'Science and Mathematics',Sociology:'Social Sciences'};
const short=pills.at(-1).cloneNode(true);$('h3',short).textContent='Short Stories';$('p',short).textContent='Explore';grid_.insertBefore(short,pills.at(-1));
$$('.category-pill',grid_).forEach(p=>{const h=$('h3',p),n=names[h.textContent]||h.textContent;if(!CATS.includes(n))return p.remove();h.textContent=h.title=n;h.classList.add('truncate','w-full');p.onclick=()=>go('#category/'+slug(n))});

}
document.addEventListener('click',e=>{
  const a=e.target.closest('article[data-id]'),s=e.target.closest('[data-scroll]');
  if(a)go('#book/'+a.dataset.id);
  if(s)$('.track',s.closest('section')).scrollBy({left:s.dataset.scroll*300,behavior:'smooth'});
  if($('#menu')&&!e.target.closest('#avatar'))$('#menu').hidden=true;
});
addEventListener('pagehide',()=>leave?.());
['works','users','session','data_','spaces'].forEach(k=>Object.keys(localStorage).filter(x=>x.startsWith('mb_'+k)).forEach(x=>localStorage.removeItem(x)));
api('state').then(s=>{S=s}).catch(()=>toast('Couldn’t reach the server.',true)).finally(()=>{drawHeader();fix();route();
  const soc={off:'That sign-in option isn’t set up yet.',failed:'Social sign-in didn’t work. Try again.',taken:'That account is already connected.',linked:'Account connected.',nolink:'Sign in with email first, then connect this account in Profile.'}[new URLSearchParams(location.search).get('social')];
  if(soc){toast(soc);history.replaceState(null,'',location.pathname)}
  if(sessionStorage.mb_toast){toast(sessionStorage.mb_toast);sessionStorage.removeItem('mb_toast')}});
})();
  });
  