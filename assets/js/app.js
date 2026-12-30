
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
const works=()=>get('works',[]);
const books=()=>[...works().filter(w=>w.status==='published'),...base.values()];
const find=id=>books().find(b=>b.id===id)||works().find(w=>w.id===id&&w.owner===me()?.email);

/* Session and per-user data */
const users=()=>get('users',{});
const me=()=>users()[get('session')];
const data=()=>({shelf:[],read:{},spaces:[],...get('data_'+me()?.email,{})});
const save=d=>set('data_'+me().email,d);
const PAGE=document.body.dataset.page, ID=new URLSearchParams(location.search).get('id')||'';
const url=h=>{const [r,id]=h.slice(1).split('/');return ['discover','trending','categories'].includes(r)?'index.html#'+r:(r||'index')+'.html'+(id?'?id='+encodeURIComponent(id):'')};
const go=h=>{location.href=url(h)};
const fix=()=>$$('a[href^="#"]').forEach(x=>{const h=x.getAttribute('href');if(h!=='#'||!x.closest('footer'))x.setAttribute('href',url(h))});
new MutationObserver(fix).observe(document.body,{childList:true,subtree:true});
const home=()=>me().type==='writer'?'#works':'#library';
const login=u=>{set('session',u.email);const n=get('next');set('next',null);drawHeader();go(n||home())};

/* Uploaded files live in IndexedDB */
const idb=(mode,fn)=>new Promise((ok,no)=>{const o=indexedDB.open('mookbooks',1);o.onupgradeneeded=()=>o.result.createObjectStore('f');o.onerror=no;o.onsuccess=()=>{const t=o.result.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>ok(r.result);t.onerror=no}});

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
  <div id="menu" hidden class="absolute right-0 top-12 w-64 bg-white rounded-xl card-shadow overflow-hidden border border-slate-100"><div class="h-1.5 bg-gradient-to-r from-purple-400 via-brand-600 to-emerald-300"></div><div class="p-4 border-b"><p class="font-bold">${esc(u.first+' '+u.last)}</p><p class="text-sm text-slate-500 break-all">${esc(u.email)}</p></div>${['Profile','Notifications','Settings'].map(x=>`<a href="#${x.toLowerCase()}" class="block px-4 py-2.5 text-sm hover:bg-slate-50">${x}</a>`).join('')}<button id="logout" class="block w-full text-left px-4 py-3 text-sm border-t hover:bg-slate-50">Log out</button></div></div>`;
  $('#avatar').onclick=e=>{e.stopPropagation();$('#menu').hidden^=1};
  $('#logout').onclick=()=>{set('session',null);drawHeader();go('#')};
}

/* For You feed: ranks unseen books by what the reader opens, lingers on, finishes and saves */
let watcher;
function ranked(seen){
  const d=data(),score={};
  books().forEach(b=>{const r=d.read[b.id]||{};const w=(r.opened?1:0)+Math.min((r.secs||0)/60,5)+(r.done?3:0)+(d.shelf.includes(b.id)?2:0);[b.author,...b.cats].forEach(k=>score[k]=(score[k]||0)+w)});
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
  const d=me()?data():{shelf:[],read:{}},owner=users()[b.owner];
  page('',`<div class="grid md:grid-cols-[260px_1fr] gap-8"><div class="w-48 md:w-full mx-auto">${cover(b)}</div><div><h1 class="text-3xl sm:text-5xl font-black tracking-tight">${esc(b.title)}</h1><p class="text-brand-600 font-semibold mt-2">${esc(b.author)}</p>
  <p class="mt-4 text-slate-600 leading-relaxed">${esc(b.premise||`A ${b.cats[0]} title by ${b.author}. A full premise has not been added yet.`)}</p>
  <h2 class="font-bold mt-6">About the Author</h2><p class="text-slate-600">${esc(owner?.about||`${b.author} has not added an About section yet.`)}</p>
  <div class="flex flex-col gap-3 mt-6 max-w-xs"><button id="start" class="${dark}">${d.read[b.id]?.opened?'Continue Reading':'Start Reading'}</button><button id="add" class="${light}">${d.shelf.includes(b.id)?'On your Bookshelf':'Add to Bookshelf'}</button></div></div></div>
  ${track('See more books from this author',books().filter(x=>x.id!==b.id&&x.author===b.author))}${track('See more books like this',books().filter(x=>x.id!==b.id&&x.cats.some(c=>b.cats.includes(c))))}`);
  const gate=fn=>()=>{if(!me()){set('next','#book/'+b.id);go('#signin')}else fn()};
  $('#start').onclick=gate(()=>go('#read/'+b.id));
  $('#add').onclick=gate(()=>{const d=data();if(!d.shelf.includes(b.id))d.shelf.push(b.id);save(d);$('#add').textContent='On your Bookshelf'});
}

let leave;
async function reader(b){
  const d=data(),r=d.read[b.id]||={page:0,secs:0};r.opened=true;save(d);
  const file=b.file?await idb('readonly',s=>s.get(b.id)):null;
  const isTxt=file&&/\.txt$/i.test(file.name);
  const text=isTxt?await file.text():b.text;
  const pages=text?text.match(/[\s\S]{1,1500}(\s|$)|[\s\S]{1,1500}/g):file?null:[1,2,3,4,5].map(i=>`Sample page ${i}. The full text of “${b.title}” has not been added yet.`);
  page(esc(b.title),pages?'<article id="pg" class="bg-white rounded-2xl border border-slate-100 p-6 sm:p-10 font-serif text-lg leading-relaxed whitespace-pre-wrap min-h-[50vh]"></article><div class="flex justify-between items-center mt-4"><button id="prev" class="'+light+'">Previous</button><span id="num" class="text-sm text-slate-500"></span><button id="next" class="'+dark+'">Next</button></div>':'<div id="doc"></div>','max-w-3xl');
  let i=pages?Math.min(r.page,pages.length-1):0,t=Date.now();
  const update=fn=>{const d=data();fn(d.read[b.id]);save(d)};
  leave=()=>{const s=(Date.now()-t)/1000;t=Date.now();if(me())update(x=>x.secs+=Math.min(s,600))};
  if(!pages){const url=URL.createObjectURL(file);$('#doc').innerHTML=(/pdf$/i.test(file.name)?`<iframe src="${url}" class="w-full h-[70vh] mb-4" title="Book"></iframe>`:'<p class="mb-4">This format can’t be shown in the browser yet.</p>')+`<a class="${dark}" href="${url}" download="${esc(file.name)}">Download file</a>`;return}
  const show=()=>{$('#pg').textContent=pages[i];$('#num').textContent=`Page ${i+1} of ${pages.length}`;update(x=>{x.page=i;if(i===pages.length-1)x.done=true})};
  $('#prev').onclick=()=>{if(i){i--;show()}};$('#next').onclick=()=>{if(i<pages.length-1){i++;show()}};show();
}

function auth(up){
  const social=`<div class="grid gap-2 mt-5">${['Google','Apple','Facebook'].map(p=>`<button type="button" data-social="${p}" class="${light}">${up?'Sign up':'Sign in'} with ${p}</button>`).join('')}</div>`;
  const shell=(h,body)=>page(h,`<form id="f" class="space-y-4">${body}<p id="msg" role="alert" class="text-sm text-rose-600"></p></form>`,'max-w-md');
  const wire=fn=>{$('#f').onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.target)))};$$('[data-social]').forEach(b=>b.onclick=()=>$('#msg').textContent=`${b.dataset.social} sign-in needs to be connected to a server first. Use email for now.`)};
  const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].join('.');
  if(!up){shell('Sign in',input('email','Email','email')+input('pass','Password','password')+`<button class="${dark} w-full">Sign in</button>${social}<p class="text-sm">New here? <a class="text-brand-600 font-semibold" href="#signup">Create an account</a></p>`);
    return wire(async v=>{const u=users()[v.email.toLowerCase()];u&&u.pass===await hash(v.pass)?login(u):$('#msg').textContent='Email or password is incorrect.'})}
  const u={},link='<p class="text-sm">Have an account? <a class="text-brand-600 font-semibold" href="#signin">Sign in</a></p>';
  const one=()=>{shell('Sign up: step 1 of 3',['reader','writer'].map(t=>`<label class="flex gap-3 p-5 rounded-2xl border border-slate-200 bg-white font-semibold"><input type="radio" name="type" value="${t}" required> I’m a ${t==='reader'?'Reader':'Writer'}</label>`).join('')+`<button class="${dark} w-full">Continue</button>${social}${link}`);wire(v=>{u.type=v.type;two()})};
  const two=()=>{shell('Sign up: step 2 of 3',input('first','First name')+input('last','Last name')+input('email','Email','email')+['pass','confirm'].map((n,i)=>`<div class="relative">${input(n,i?'Confirm password':'Password','password','minlength="8"')}<button type="button" data-eye aria-label="Show password" class="absolute right-3 bottom-3">👁</button></div>`).join('')+`<button class="${dark} w-full">Continue</button>${link}`);
    $$('[data-eye]').forEach(b=>b.onclick=()=>{const i=$('input',b.parentNode);i.type=i.type==='text'?'password':'text'});
    wire(async v=>{const email=v.email.toLowerCase();if(v.pass!==v.confirm)return $('#msg').textContent='Passwords don’t match.';if(users()[email])return $('#msg').textContent='That email already has an account.';
      Object.assign(u,{first:v.first.trim()||'Reader',last:v.last.trim(),email,pass:await hash(v.pass),color:Math.floor(Math.random()*6),about:''});three()})};
  const three=()=>{const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1e6).padStart(6,'0');
    shell('Sign up: step 3 of 3',`<p class="text-sm bg-amber-400/20 rounded-xl p-3">Demo: email sending isn’t connected. Your code is <b>${code}</b>.</p>`+input('code',`6-digit code for ${esc(u.email)}`,'text','inputmode="numeric" maxlength="6"')+`<button class="${dark} w-full">Verify email</button>`);
    wire(v=>{if(v.code!==code)return $('#msg').textContent='That code doesn’t match.';set('users',{...users(),[u.email]:u});login(u)})};
  one();
}

function myWorks(){
  const mine=works().filter(w=>w.owner===me().email);
  page('My Works',(mine.length?`<div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-6">${mine.map(w=>`<div>${card(w,'')}<p class="text-xs my-2">${w.status}</p><a class="text-sm font-semibold text-brand-600" href="#edit/${w.id}">Edit</a></div>`).join('')}</div>`:'<div class="h-[50vh] flex items-center justify-center text-slate-500">You have no works yet.</div>')+'<a href="#edit/new" aria-label="Add a work" class="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-brand-600 text-white text-3xl flex items-center justify-center card-shadow">+</a>');
}
function editor(id){
  const u=me(),w=works().find(x=>x.id===id&&x.owner===u.email)||{id:'w'+Date.now(),cats:[],owner:u.email,status:'draft'};
  page('Your book',`<form id="f" class="space-y-4">${input('title','Title','text',`value="${esc(w.title)}"`)}
  <label class="block text-sm">Publish under<select name="by" class="${field}"><option value="">My account name</option><option value="pen" ${w.pen?'selected':''}>A pen name</option></select></label>
  <input name="pen" placeholder="Pen name (if chosen)" value="${esc(w.pen)}" class="${field}">
  <label class="block text-sm">Premise<textarea name="premise" required class="${field}">${esc(w.premise)}</textarea></label>
  <fieldset class="grid grid-cols-2 gap-2 text-sm"><legend class="font-bold mb-2">Categories</legend>${CATS.map(c=>`<label><input type="checkbox" name="cats" value="${esc(c)}" ${w.cats.includes(c)?'checked':''}> ${c}</label>`).join('')}</fieldset>
  <input name="sub" placeholder="Subcategories, separated by commas" value="${esc(w.sub)}" class="${field}">
  <label class="block text-sm">Write with Mookbooks<textarea name="text" rows="10" class="${field} font-serif">${esc(w.text)}</textarea></label>
  <label class="block text-sm">Or upload a file ${w.file?'(one is attached)':''}<input type="file" name="upload" accept=".doc,.docx,.pdf,.epub,.txt" class="block mt-1"></label>
  <div class="flex flex-wrap gap-3"><button value="draft" class="${light}">Save</button><button value="review" class="${light}">Review</button><button value="published" class="${dark}">Publish</button></div><p id="msg" role="alert" class="text-rose-600 text-sm"></p></form>`,'max-w-2xl');
  $('#f').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),to=e.submitter.value,file=f.get('upload'),cats=f.getAll('cats');
    const text=f.get('text').trim(),pen=f.get('by')?f.get('pen').trim():'';
    const fail=m=>$('#msg').textContent=m;
    if(f.get('by')&&!pen)return fail('Enter your pen name.');
    if(!cats.length)return fail('Choose at least one category.');
    if(to==='published'&&!text&&!file.size&&!w.file)return fail('Write the book or upload a file first.');
    if(file.size){await idb('readwrite',s=>s.put(file,w.id));w.file=true;}
    Object.assign(w,{title:f.get('title'),premise:f.get('premise'),sub:f.get('sub'),cats,pen,author:pen||u.first+' '+u.last,text,status:to==='review'?w.status:to});
    set('works',[w,...works().filter(x=>x.id!==w.id)]);go(to==='review'?'#book/'+w.id:'#works')};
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
  if(r==='spaces'){const all=get('spaces',[]);page('Spaces',`<form id="f" class="flex gap-2 mb-6">${`<input name="n" required placeholder="Name your space" class="${field}">`}<button class="${dark}">Create</button></form>${all.map(s=>`<div class="bg-white p-4 rounded-xl border mb-3"><b>${esc(s.n)}</b><p class="text-sm text-slate-500">Started by ${esc(s.by)}</p></div>`).join('')||'<p class="text-slate-500">No spaces yet. Create the first one.</p>'}`,'max-w-3xl');
    $('#f').onsubmit=e=>{e.preventDefault();set('spaces',[{n:e.target.n.value,by:u.first},...all]);route()};return}
  if(r==='shelf')return page('My Bookshelf',grid(data().shelf.map(find).filter(Boolean),'Books you add from their preview pages appear here.'));
  if(r==='flipbook')return page('My Flipbook',grid(Object.keys(data().read).map(find).filter(Boolean),'Books you start reading appear here so you can flip back into them.'));
  if(r==='works'&&u.type==='writer')return myWorks();
  if(r==='edit'&&u.type==='writer')return editor(arg);
  if(r==='profile'){page('Profile',`<form id="f" class="space-y-4">${input('first','First name','text',`value="${esc(u.first)}"`)}${input('last','Last name','text',`value="${esc(u.last)}"`)}${u.type==='writer'?`<label class="block text-sm">About (shown on your books)<textarea name="about" rows="5" class="${field}">${esc(u.about)}</textarea></label>`:''}<button class="${dark}">Save changes</button></form>`,'max-w-lg');
    $('#f').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));v.first=v.first.trim()||u.first;set('users',{...users(),[u.email]:{...u,...v}});route()};return}
  if(r==='notifications')return page('Notifications','<p class="text-slate-500">You have no notifications.</p>');
  if(r==='settings'){page('Settings',`<label class="flex gap-3"><input id="mail" type="checkbox" ${u.mail?'checked':''}> Email me about new books</label>`);$('#mail').onchange=e=>set('users',{...users(),[u.email]:{...u,mail:e.target.checked}});return}
  go(home());
}

/* Home page additions */
function drawNew(){
  $('#new')?.remove();const w=books().filter(b=>b.owner);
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
drawHeader();fix();route();
})();
  });
  