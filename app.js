'use strict';
(()=>{
/* =========================================================
   گفته‌نگار — ثبت هم‌زمان گفتگو به متن
   ========================================================= */
const $=id=>document.getElementById(id);
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const fmt=s=>{s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60,p=n=>String(n).padStart(2,'0');return (h?h+':':'')+p(m)+':'+p(x)};
const dur=s=>{s=Math.round(s||0);if(s<60)return fa(s)+' ثانیه';const h=Math.floor(s/3600),m=Math.round(s%3600/60);return h?fa(h)+' ساعت'+(m?' و '+fa(m)+' دقیقه':''):fa(m)+' دقیقه'};
const ago=s=>s<60?fa(Math.round(s))+' ثانیه':fa(Math.round(s/60))+' دقیقه';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=d=>{d=d?new Date(d):new Date();const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`};
const clock=()=>new Date().toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'});
const dateFa=(t,o)=>new Date(t).toLocaleDateString('fa-IR',o||{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const words=t=>(t||'').trim()?t.trim().split(/\s+/).length:0;
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
let tt;const toast=(m,bad)=>{const t=$('toast');t.textContent=m;t.className='toast'+(bad?' bad':'');clearTimeout(tt);tt=setTimeout(()=>t.classList.add('off'),bad?7000:3200)};
const pill=(el,txt,cls)=>{el.textContent=txt;el.className='pill'+(cls?' '+cls:'')};
const buzz=ms=>{if($('vib').checked&&navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}};
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const icon=id=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#'+id);s.append(u);return s};
const UA=navigator.userAgent,inApp=/; wv\)|FBAN|FBAV|Instagram|Telegram|WhatsApp/i.test(UA),isAndroid=/Android/i.test(UA);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
async function copy(t,msg){try{await navigator.clipboard.writeText(t);toast(msg)}catch(e){const ta=el('textarea');ta.value=t;document.body.append(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}ta.remove();toast(ok?msg:'کپی ممکن نشد؛ متن را دستی انتخاب کنید.',!ok)}}
const openD=d=>{try{d.showModal()}catch(e){d.setAttribute('open','')}};
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()}));
function ask(title,body,ok,danger,no){return new Promise(res=>{const d=$('dAsk');$('askT').textContent=title;$('askB').textContent=body;$('askOk').textContent=ok;$('askOk').className='btn'+(danger?' red':'');$('askNo').textContent=no||'انصراف';
  let r=false;$('askOk').onclick=()=>{r=true;d.close()};d.onclose=()=>res(r);openD(d)})}

/* ---------- storage (IndexedDB) ---------- */
const DB=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('goftenegar',1);
  r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('ses',{keyPath:'id'});d.createObjectStore('fld',{keyPath:'id'});d.createObjectStore('aud')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=async(st,mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(st,mode),q=fn(t.objectStore(st));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})};
  return{get:(s,k)=>tx(s,'readonly',o=>o.get(k)),all:s=>tx(s,'readonly',o=>o.getAll()),put:(s,v,k)=>tx(s,'readwrite',o=>k===undefined?o.put(v):o.put(v,k)),del:(s,k)=>tx(s,'readwrite',o=>o.delete(k)),clear:s=>tx(s,'readwrite',o=>o.clear())}})();
const dbFail=e=>toast('ذخیره‌سازی ممکن نشد: '+(e&&e.name==='QuotaExceededError'?'حافظهٔ دستگاه پر است.':(e&&e.message||'خطای ناشناخته')),1);

/* ---------- modes & tags ---------- */
const MODES={
  class:{n:'کلاس درس',ic:'i-cap',out:'جزوه',tags:['imp','q','hw','note']},
  meet:{n:'جلسهٔ کاری',ic:'i-users',out:'صورت‌جلسه',tags:['dec','act','issue','note'],people:'حاضران',agenda:1,consent:1},
  inter:{n:'مصاحبه و مشاوره',ic:'i-chat',out:'خلاصهٔ مصاحبه',tags:['key','quote','fu','note'],people:'افراد گفتگو',consent:1},
  talk:{n:'سخنرانی و وبینار',ic:'i-mega',out:'خلاصهٔ محتوا',tags:['pt','ref','q','note']},
  free:{n:'یادداشت آزاد',ic:'i-pen',out:'متن مرتب',tags:['idea','todo','imp','note']}
};
const TAGS={imp:['مهم','a','i-star'],q:['سؤال','b','i-q'],hw:['تکلیف','v','i-flag'],note:['یادداشت','n','i-pen'],dec:['تصمیم','g','i-check'],act:['اقدام','v','i-arrow'],issue:['مسئلهٔ باز','b','i-alert'],
  key:['نکتهٔ کلیدی','a','i-star'],quote:['نقل‌قول','g','i-quote'],fu:['پیگیری','v','i-flag'],pt:['نکته','a','i-star'],ref:['منبع','g','i-link'],idea:['ایده','a','i-bulb'],todo:['کار','v','i-check']};
const PLURAL={imp:'نکته‌های مهم',q:'سؤال‌ها',hw:'تکالیف',note:'یادداشت‌ها',dec:'تصمیم‌ها',act:'اقدام‌ها',issue:'مسائل باز',key:'نکته‌های کلیدی',quote:'نقل‌قول‌ها',fu:'موارد پیگیری',pt:'نکته‌ها',ref:'منابع',idea:'ایده‌ها',todo:'کارها'};
const GC={a:'ta',b:'tb',v:'tv',g:'tg_',n:'tn'};
const TAG_BY_LABEL=Object.fromEntries(Object.entries(TAGS).map(([k,v])=>[v[0],k]));

/* ---------- settings ---------- */
const S_TXT=['lang','srMode','gapSec','silWarn'],S_CHK=['punct','keepAwake','confirmStop','consent','saveAudio','vib'];
const DEF={};S_TXT.forEach(i=>DEF[i]=$(i).value);S_CHK.forEach(i=>DEF[i]=$(i).checked);DEF.saveAudio=false;
if(!LS.get('gn_v14')){LS.del('gn_srMode');LS.set('gn_v14','1')}
S_TXT.forEach(i=>{const v=LS.get('gn_'+i);if(v!==null)$(i).value=v;$(i).addEventListener('change',()=>LS.set('gn_'+i,$(i).value))});
if(!LS.get('gn_v12')){LS.del('gn_saveAudio');LS.set('gn_v12','1')}
S_CHK.forEach(i=>{const v=LS.get('gn_'+i);$(i).checked=v!==null?v==='1':DEF[i];$(i).addEventListener('change',()=>LS.set('gn_'+i,$(i).checked?'1':'0'))});
if(isAndroid){$('saveAudio').checked=false;$('saveAudio').disabled=true}
$('rsSet').onclick=async()=>{if(!await ask('بازگرداندن تنظیمات','تنظیمات به حالت اول برمی‌گردد. جلسه‌ها و پوشه‌ها دست نمی‌خورند.','بازگرداندن'))return;
  S_TXT.forEach(i=>{LS.del('gn_'+i);$(i).value=DEF[i]});S_CHK.forEach(i=>{LS.del('gn_'+i);$(i).checked=DEF[i]});toast('تنظیمات به حالت پیش‌فرض برگشت.')};


/* ---------- appearance ---------- */
const PAL={
  grey:{n:'خاکستری مخملی',v:['#3a3641','#29262f','#1e1c23','#26232b','#f1eff4','#a9a4b2'],L:['#ebe9ed','#f7f6f8','#e3e1e6','#d8d5dc'],D:['#121115','#1b1a1f','#25232b','#2f2d36']},
  coal:{n:'زغالی گرم',v:['#3d3733','#2b2724','#1f1c1a','#2a2522','#f4efea','#b1a79f'],L:['#ece9e6','#f8f6f4','#e4e0dc','#d9d3ce'],D:['#13110f','#1c1917','#26221f','#312c28']},
  forest:{n:'سبز جنگلی',v:['#2f4a40','#21352e','#172520','#1f3129','#eaf3ee','#9fbcae'],L:['#e7ece9','#f5f8f6','#dde5e0','#cfdad4'],D:['#0f1412','#171e1b','#202a25','#2a3631']},
  petrol:{n:'آبی نفتی',v:['#2c4452','#1f313c','#16232b','#1d2e38','#e9f1f5','#9bb3c0'],L:['#e7ebee','#f5f7f9','#dde3e8','#ced7de'],D:['#0f1316','#161c21','#1f272d','#29333a']},
  wine:{n:'شرابی',v:['#4a2c38','#36202a','#25161d','#331e27','#f6ecf0','#c3a3b0'],L:['#ede8ea','#f8f5f6','#e5dde0','#dacfd3'],D:['#141012','#1d171a','#282024','#34292e']}
};
const ACC={red:{n:'قرمز',c:['#d63447','#ec4a5c']},coral:{n:'مرجانی',c:['#d4552f','#f07450']},blue:{n:'آبی',c:['#2f68d0','#5b93f0']},green:{n:'سبز',c:['#2a8a58','#4cc283']},violet:{n:'بنفش',c:['#7449c4','#a17ef0']}};
let ACC_RGB='236,74,92';
const mq=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
  const mode=LS.get('gn_mode')||'auto',dark=mode==='dark'||(mode==='auto'&&mq.matches),P=PAL[LS.get('gn_pal')]||PAL.grey,A=ACC[LS.get('gn_acc')]||ACC.red,r=document.documentElement,st=r.style;
  r.dataset.mode=dark?'dark':'light';st.colorScheme=dark?'dark':'light';
  const s=dark?P.D:P.L;['--bg','--sur','--sur2','--line'].forEach((k,i)=>st.setProperty(k,s[i]));
  ['--v1','--v2','--v3','--vel','--velInk','--velMut'].forEach((k,i)=>st.setProperty(k,P.v[i]));
  const c=A.c[dark?1:0];st.setProperty('--red',c);ACC_RGB=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)).join(',');
  document.querySelector('meta[name=theme-color]').content=P.v[3];
  try{if(!R.on)draw()}catch(e){}
}
mq.addEventListener('change',applyTheme);
function renderTheme(){
  const mode=LS.get('gn_mode')||'auto';$('thMode').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v===mode);b.onclick=()=>{LS.set('gn_mode',b.dataset.v);applyTheme();renderTheme()}});
  const mk=(box,obj,key,col)=>{box.innerHTML='';const cur=LS.get(key)||Object.keys(obj)[0];Object.entries(obj).forEach(([k,o])=>{const b=el('button');const i=el('i');i.style.background=col(o);b.append(i,o.n);b.setAttribute('aria-pressed',k===cur);b.onclick=()=>{LS.set(key,k);applyTheme();renderTheme()};box.append(b)})};
  mk($('thPal'),PAL,'gn_pal',o=>`radial-gradient(circle at 50% 0%,${o.v[0]},${o.v[2]})`);
  mk($('thAcc'),ACC,'gn_acc',o=>o.c[0]);
}
applyTheme();

/* ---------- folders ---------- */
let FOLD=[];
const fName=id=>(FOLD.find(f=>f.id===id)||{name:'عمومی'}).name;
async function loadFolders(){
  try{FOLD=await DB.all('fld')}catch(e){FOLD=[]}
  if(!FOLD.find(f=>f.id==='f0')){const f={id:'f0',name:'عمومی',fix:'',at:0};FOLD.push(f);DB.put('fld',f).catch(dbFail)}
  FOLD.sort((a,b)=>a.at-b.at);fillFolderSelects();
}
function fillFolderSelects(){
  [$('folder'),$('sFolder')].forEach(s=>{const v=s.value;s.innerHTML='';FOLD.forEach(f=>{const o=el('option',null,f.name);o.value=f.id;s.append(o)});if(v&&FOLD.find(f=>f.id===v))s.value=v});
  $('folder').value=DRAFT.folderId&&FOLD.find(f=>f.id===DRAFT.folderId)?DRAFT.folderId:'f0';
}
function fixesFor(fid){const f=FOLD.find(x=>x.id===fid);return (f&&f.fix||'').split('\n').map(l=>l.split(/\s*(?:=>|→|=)\s*/)).filter(p=>p.length===2&&p[0].trim()).map(p=>[p[0].trim(),p[1].trim()])}
const fixText=(t,fid)=>{for(const [a,b] of fixesFor(fid))t=t.split(a).join(b);return t};
let editF=null;
function editFolder(f){editF=f;$('fT').textContent=f?'ویرایش پوشه':'پوشهٔ جدید';$('fName').value=f?f.name:'';$('fFix').value=f?f.fix||'':'';$('fDel').classList.toggle('hide',!f||f.id==='f0');openD($('dFolder'))}
$('fAdd').onclick=()=>editFolder(null);
$('fSave').onclick=async()=>{const name=$('fName').value.trim();if(!name)return toast('یک نام برای پوشه بنویسید.',1);
  const f=editF||{id:'f'+Date.now(),at:Date.now()};f.name=name;f.fix=$('fFix').value;if(!editF)FOLD.push(f);
  await DB.put('fld',f).catch(dbFail);$('dFolder').close();fillFolderSelects();renderSettings();
  if(CUR&&CUR.folderId===f.id)applyFixesLive();toast('پوشه ذخیره شد.')};
$('fDel').onclick=async()=>{const f=editF;if(!f||f.id==='f0')return;$('dFolder').close();
  if(!await ask('حذف پوشه','پوشهٔ «'+f.name+'» حذف می‌شود و جلسه‌هایش به پوشهٔ «عمومی» می‌روند.','حذف پوشه',true))return;
  const all=await DB.all('ses');for(const s of all)if(s.folderId===f.id){s.folderId='f0';await DB.put('ses',s)}
  await DB.del('fld',f.id);FOLD=FOLD.filter(x=>x.id!==f.id);if(DRAFT.folderId===f.id){DRAFT.folderId='f0';saveDraft()}fillFolderSelects();renderSettings();toast('پوشه حذف شد.')};

/* ---------- draft (setup before recording) ---------- */
let DRAFT={mode:'class',title:'',folderId:'f0',people:[],agenda:[],lang:null};
try{Object.assign(DRAFT,JSON.parse(LS.get('gn_draft')||'{}'))}catch(e){}
const saveDraft=()=>LS.set('gn_draft',JSON.stringify(DRAFT));
function renderModes(){
  const box=$('modes');box.innerHTML='';
  Object.entries(MODES).forEach(([k,m])=>{const b=el('button');b.append(icon(m.ic),m.n);b.setAttribute('aria-pressed',k===DRAFT.mode);b.onclick=()=>{DRAFT.mode=k;saveDraft();renderSetup()};box.append(b)});
}
function renderSetup(){
  renderModes();const m=MODES[DRAFT.mode];
  $('title').value=DRAFT.title||'';$('title').placeholder={class:'نام درس یا موضوع کلاس',meet:'موضوع جلسه',inter:'با چه کسی، دربارهٔ چه؟',talk:'عنوان سخنرانی',free:'عنوان یادداشت'}[DRAFT.mode];
  $('peopleBox').classList.toggle('hide',!m.people);$('agendaBox').classList.toggle('hide',!m.agenda);
  if(m.people)$('peopleLbl').textContent=m.people;
  const pb=$('people');pb.innerHTML='';DRAFT.people.forEach((n,i)=>{const c=el('span','chip',n);const x=el('button');x.setAttribute('aria-label','حذف '+n);x.append(icon('i-x'));x.firstChild.setAttribute('width','14');x.firstChild.setAttribute('height','14');x.onclick=()=>{DRAFT.people.splice(i,1);saveDraft();renderSetup()};c.append(x);pb.append(c)});
  $('peopleCnt').textContent=DRAFT.people.length?fa(DRAFT.people.length)+' نفر':'';
  const al=$('agList');al.innerHTML='';DRAFT.agenda.forEach((t,i)=>{const li=el('li');li.append(el('span',null,t));const x=el('button');x.setAttribute('aria-label','حذف موضوع');x.append(icon('i-x'));x.firstChild.setAttribute('width','16');x.firstChild.setAttribute('height','16');x.onclick=()=>{DRAFT.agenda.splice(i,1);saveDraft();renderSetup()};li.append(x);al.append(li)});
  $('agCnt').textContent=DRAFT.agenda.length?fa(DRAFT.agenda.length)+' موضوع':'';
  langUI();renderMarks();
}
$('title').addEventListener('input',()=>{DRAFT.title=$('title').value;saveDraft()});
$('folder').addEventListener('change',()=>{DRAFT.folderId=$('folder').value;saveDraft()});
const addPerson=()=>{const v=$('personIn').value.trim();if(!v)return;v.split(/[،,]/).map(s=>s.trim()).filter(Boolean).forEach(n=>{if(!DRAFT.people.includes(n))DRAFT.people.push(n)});$('personIn').value='';saveDraft();renderSetup();$('personIn').focus()};
$('personAdd').onclick=addPerson;$('personIn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addPerson()}});
const addAg=()=>{const v=$('agIn').value.trim();if(!v)return;DRAFT.agenda.push(v);$('agIn').value='';saveDraft();renderSetup();$('agIn').focus()};
$('agAdd').onclick=addAg;$('agIn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addAg()}});
const curLang=()=>CUR&&R.on?CUR.lang:(DRAFT.lang||$('lang').value);
function langUI(){$('btnLang').textContent={'fa-IR':'فا','en-US':'EN','ar-SA':'عر'}[curLang()]||'فا'}
$('btnLang').onclick=()=>{const o=['fa-IR','en-US'],v=o[(o.indexOf(curLang())+1)%o.length];
  if(CUR&&R.on){CUR.lang=v;restartSR()}else{DRAFT.lang=v;saveDraft()}langUI();toast(v==='fa-IR'?'زبان گفتگو: فارسی':'زبان گفتگو: انگلیسی')};

/* ---------- live notebook ---------- */
let CUR=null;
const L={el:null,int:null,last:-99,hasText:false,force:false,saveT:0,base:0};
const book=$('book'),lt=$('lt');
const MAXDOM=220;let olderEl=null;
const nearBottom=()=>book.scrollHeight-book.scrollTop-book.clientHeight<100;
book.addEventListener('scroll',()=>$('btnJump').classList.toggle('hide',nearBottom()));
$('btnJump').onclick=()=>{book.scrollTop=book.scrollHeight};
const fsSet=v=>{v=Math.min(28,Math.max(14,v));FS=v;document.documentElement.style.setProperty('--fsU',v);book.style.setProperty('--fs',v+'px');$('sBook').style.setProperty('--fs',v+'px');LS.set('gn_fs',v)};
let FS=+LS.get('gn_fs')||18;fsSet(FS);$('fsUp').onclick=()=>fsSet(FS+2);$('fsDown').onclick=()=>fsSet(FS-2);

function fillPara(p,q){
  const r=p._rec,t=TAGS[r.tag];p.className='pp'+(t?' '+GC[t[1]]:'');p.innerHTML='';
  const m=el('div','meta');m.append(el('span','ts',fa(fmt(r.t))));
  if(r.who)m.append(el('span','who',r.who));
  if(t){const g=el('span','tg');g.append(icon(t[2]),t[0]);m.append(g)}
  if(r.tag==='act'&&(r.owner||r.due))m.append(el('span','own',[r.owner&&'مسئول: '+r.owner,r.due&&'مهلت: '+r.due].filter(Boolean).join('، ')));
  const tx=el('div','tx');
  if(q&&r.text.includes(q))r.text.split(q).forEach((s,i,a)=>{tx.append(s);if(i<a.length-1)tx.append(el('mark',null,q))});else tx.textContent=r.text;
  p.append(m,tx);p._tx=tx;if(L.int&&L.el===p)tx.append(L.int);
}
function paraEl(r,q){const p=el('div');p._rec=r;fillPara(p,q);return p}
function gapEl(g){if(g.kind==='ag'){const h=el('div','agh');h.append(g.gap);return h}return el('div','gp',g.gap)}
function capDom(){if(lt.children.length<=MAXDOM)return;while(lt.children.length>MAXDOM)lt.firstElementChild.remove();
  if(!olderEl){olderEl=el('div','older','بندهای قدیمی‌تر در صفحهٔ همین جلسه (زبانهٔ «جلسه‌ها») کامل دیده می‌شوند.');book.insertBefore(olderEl,lt)}}
function renderLive(){
  lt.innerHTML='';L.el=null;L.int=null;if(olderEl){olderEl.remove();olderEl=null}
  const ps=CUR?CUR.paras:[];ps.slice(-MAXDOM).forEach(p=>lt.append(p.gap!=null?gapEl(p):paraEl(p)));
  if(ps.length>MAXDOM)capDom();
  $('empty').classList.toggle('hide',!!ps.length);book.scrollTop=book.scrollHeight;
}
const now=()=>R.fileEl?R.fileEl.currentTime:L.base+(R.t0?(Date.now()-R.t0)/1000:0);
function newPara(t,tag,text,extra){
  const r=Object.assign({t,text:text||'',tag:tag||'',who:R.who||''},extra||{});if(R.ag>=0)r.ag=R.ag;
  CUR.paras.push(r);const p=paraEl(r);lt.append(p);capDom();L.el=p;L.hasText=!!r.text;$('empty').classList.add('hide');return p;
}
function addGap(label,kind){if(!CUR)return;const g={gap:label};if(kind)g.kind=kind;if(R.ag>=0)g.ag=R.ag;CUR.paras.push(g);lt.append(gapEl(g));capDom();L.el=null;$('empty').classList.add('hide');saveCur()}
function ensurePara(t){if(!L.el||!L.el.isConnected||L.force||(t-L.last>+$('gapSec').value&&L.hasText)||L.el._rec.tag==='note'){newPara(t);L.force=false}L.last=t}
function onInterim(text){
  $('heard').textContent=text;if(!text.trim())return;
  const stick=nearBottom();ensurePara(now());
  if(!L.int)L.int=el('span','int');L.el._tx.append(L.int);L.int.textContent=' '+text;if(stick)book.scrollTop=book.scrollHeight;
}
function onFinal(text){
  text=fixText(text.trim(),CUR.folderId);if(!text)return;
  if($('punct').checked&&!/[.!?؟،:;…]$/.test(text))text+='.';
  const stick=nearBottom();ensurePara(now());
  const r=L.el._rec;r.text+=(r.text?' ':'')+text;
  if(L.int)L.int.remove();L.el._tx.append((L.hasText?' ':'')+text);if(L.int){L.int.textContent='';L.el._tx.append(L.int)}
  L.hasText=true;$('heard').textContent=text;R.lastFinal=Date.now();R.gotFinal=true;if(stick)book.scrollTop=book.scrollHeight;saveCur();
}
function saveCur(now_){if(!CUR)return;clearTimeout(L.saveT);const go=()=>{CUR.dur=R.on?now():CUR.dur;CUR.updated=Date.now();DB.put('ses',CUR).catch(dbFail)};if(now_)go();else L.saveT=setTimeout(go,1200)}
function applyFixesLive(){if(!CUR)return;CUR.paras.forEach(p=>{if(p.gap==null)p.text=fixText(p.text,CUR.folderId)});renderLive();saveCur()}

/* ---------- paragraph editor (live + session view) ---------- */
let EDIT=null;
function openPara(ses,p){
  EDIT={ses,p};const r=p._rec,m=MODES[ses.mode]||MODES.free;
  $('paraTime').textContent='لحظهٔ '+fa(fmt(r.t))+' از جلسه';$('paraText').value=r.text;
  const tp=$('paraTags');tp.innerHTML='';
  ['',...new Set([...m.tags,...(r.tag&&!m.tags.includes(r.tag)?[r.tag]:[])])].forEach(k=>{const b=el('button',null,k?TAGS[k][0]:'بدون نشانه');b.dataset.t=k;b.setAttribute('aria-pressed',k===(r.tag||''));
    b.onclick=()=>{tp.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('paraActBox').classList.toggle('hide',k!=='act')};tp.append(b)});
  const w=$('paraWho');w.innerHTML='';const ppl=ses.people||[];$('paraWhoBox').classList.toggle('hide',!ppl.length&&!r.who);
  ['',...new Set([...ppl,...(r.who?[r.who]:[])])].forEach(n=>{const o=el('option',null,n||'نامشخص');o.value=n;w.append(o)});w.value=r.who||'';
  $('paraActBox').classList.toggle('hide',r.tag!=='act');$('paraOwner').value=r.owner||'';$('paraDue').value=r.due||'';
  fillPeopleList(ppl);openD($('dPara'));
}
const fillPeopleList=ppl=>{$('peopleList').innerHTML='';ppl.forEach(n=>{const o=el('option');o.value=n;$('peopleList').append(o)})};
async function persistSes(ses){if(ses===CUR)saveCur(true);else await DB.put('ses',ses).catch(dbFail)}
$('paraSave').onclick=()=>{if(!EDIT)return;const {ses,p}=EDIT,r=p._rec;
  r.text=$('paraText').value.trim();r.tag=($('paraTags').querySelector('[aria-pressed=true]')||{dataset:{}}).dataset.t||'';r.who=$('paraWho').value;
  if(r.tag==='act'){r.owner=$('paraOwner').value.trim();r.due=$('paraDue').value.trim()}else{delete r.owner;delete r.due}
  if(p===L.el)L.hasText=!!r.text;fillPara(p);persistSes(ses);$('dPara').close();if(VIEW==='ses')renderSesSide(ses);toast('بند به‌روز شد.')};
$('paraDel').onclick=async()=>{if(!EDIT)return;const {ses,p}=EDIT;$('dPara').close();if(!await ask('حذف بند','این بند از متن جلسه حذف می‌شود.','حذف',true))return;
  const i=ses.paras.indexOf(p._rec);if(i>-1)ses.paras.splice(i,1);if(L.el===p)L.el=null;p.remove();persistSes(ses);if(VIEW==='ses')renderSesSide(ses);
  if(ses===CUR&&!CUR.paras.length)$('empty').classList.remove('hide')};
lt.addEventListener('click',e=>{const p=e.target.closest('.pp');if(p&&p._rec&&CUR)openPara(CUR,p)});

/* ---------- engine event log (technical report) ---------- */
const LOG=[];const T0=Date.now();
function lg(ev,d){LOG.push([((Date.now()-T0)/1000).toFixed(1),ev,d||'']);if(LOG.length>400)LOG.splice(0,100)}
function logText(){return 'گزارش فنی گفته‌نگار '+($('verTxt')?.textContent||'')+'\n'+UA+'\nزبان: '+curLang()+' | روش: '+$('srMode').value+' | آنلاین: '+navigator.onLine+'\n'+LOG.map(x=>x.join(' ')).join('\n')}

/* ---------- speech engine ---------- */
const R={on:false,paused:false,sr:null,t0:0,tick:0,raf:0,wake:null,net:0,restartT:0,stream:null,rec:null,ac:null,an:null,parts:null,hiddenAt:0,offAt:0,
  ever:false,needTap:false,audioTried:false,fails:0,lastEvt:0,lastFinal:0,batWarned:false,who:'',ag:-1,lastTick:0,lastSave:0};
const ST={off:['خاموش',''],start:['در حال شروع…','warn'],live:['در حال شنیدن','ok'],retry:['اتصال دوباره…','warn'],hidden:['بیرون از صفحه','warn'],pause:['مکث','warn'],tap:['منتظر لمس شما','warn'],offline:['منتظر اینترنت','bad'],bad:['خطا','bad']};
const ERR={'not-allowed':'Chrome اجازهٔ تشخیص گفتار را نداد','service-not-allowed':'سرویس تشخیص گفتار گوگل روی این دستگاه در دسترس نیست','language-not-supported':'تشخیص گفتار این زبان روی دستگاه نصب نیست','network':'اتصال به سرور گفتار گوگل برقرار نشد','audio-capture':'میکروفون در اختیار برنامهٔ دیگری است یا پیدا نشد','no-speech':'صدایی شنیده نشد','aborted':'متوقف شد','no-result':'متنی برنگشت','timeout':'پاسخی نیامد'};
const status=s=>{const p=ST[s];pill($('livePill'),p[0],p[1]);if(R.on)pill($('pill'),s==='live'?'در حال ثبت':p[0],s==='live'?'rec':p[1])};
function srStart(){
  if(!R.on||R.paused||R.needTap||document.hidden||R.sr)return;
  if(!navigator.onLine){status('offline');return}
  const r=new SR();r.lang=CUR.lang;const sm=$('srMode').value;R.contUsed=(sm==='cont'||(sm==='auto'&&!isAndroid))&&!R.single;r.continuous=R.contUsed;r.interimResults=true;r.maxAlternatives=1;
  const done=new Map();let lastF='';const ev=()=>{R.lastEvt=Date.now()};ev();
  lg('start',r.lang+(r.continuous?' پیوسته':' جمله‌ای'));
  r.onaudiostart=()=>{ev();lg('audiostart')};r.onsoundstart=()=>{lg('soundstart');R.soundSeen=true};r.onspeechstart=()=>{ev();lg('speechstart');R.soundSeen=true;heardSound()};r.onaudioend=()=>lg('audioend');
  r.onstart=()=>{ev();lg('onstart');R.fails=0;R.ever=true;status('live');srChip();if(!R.audioTried&&$('saveAudio').checked){R.audioTried=true;startAudio()}};
  r.onresult=e=>{ev();lg('result',[...e.results].slice(e.resultIndex).map(x=>(x.isFinal?'F:':'i:')+x[0].transcript.slice(0,30)).join(' | '));R.noSpeech=0;R.net=0;R.lastResult=Date.now();R.soundFirst=0;R.err='';srChip();$('srHelp').classList.add('hide');if(R.fixStage>=3)R.fixStage=2;let it='';
    for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i],t=x[0].transcript.trim();
      if(x.isFinal){if(done.get(i)===t)continue;done.set(i,t);let add=t;if(lastF&&add.startsWith(lastF))add=add.slice(lastF.length).trim();if(add){onFinal(add);lastF=t}}
      else it+=' '+x[0].transcript}
    it=it.trim();if(lastF&&it.startsWith(lastF))it=it.slice(lastF.length).trim();onInterim(it)};
  r.onerror=e=>{ev();lg('error',e.error+(e.message?' '+e.message:''));
    if(e.error==='no-speech'){R.noSpeech=(R.noSpeech||0)+1;if(R.noSpeech>=3&&!R.soundSeen)deafHelp();return}
    if(e.error==='aborted')return;
    R.err=e.error;srChip();
    if(e.error==='network'){R.net++;status(navigator.onLine?'retry':'offline');if(R.net===4)toast('اتصال به سرویس گفتار گوگل برقرار نمی‌شود. اینترنت را بررسی کنید یا با VPN امتحان کنید.',1);return}
    if(e.error==='audio-capture'){
      if(R.stream||R.audioTried&&!R.ever){stopAudio();$('saveAudio').checked=false;LS.set('gn_saveAudio','0');toast('این دستگاه ضبط صدا و تشخیص گفتار را با هم اجازه نمی‌دهد؛ ذخیرهٔ فایل صدا خاموش شد.',1);return}
      stopAll(true);status('bad');toast(ERR['audio-capture']+'. اگر برنامهٔ جلسه روی همین گوشی است، میکروفون خودتان را در آن خاموش کنید.',1);return}
    if(e.error==='not-allowed'&&R.ever){R.needTap=true;status('tap');$('recLabel').textContent='برای ادامه یک بار دکمه را بزنید';buzz([80,60,80]);toast('تشخیص گفتار مکث کرد؛ برای ادامه یک بار دکمهٔ قرمز را بزنید.',1);return}
    stopAll(true);status('bad');toast((ERR[e.error]||e.error)+'. از «تنظیمات ← عیب‌یابی» علت را پیدا کنید.',1)};
  r.onend=()=>{lg('end');if(R.sr===r)R.sr=null;if(!R.on||R.paused||R.needTap)return;if(document.hidden){status('hidden');return}
    if(L.int&&L.int.textContent.trim()){const t=L.int.textContent;L.int.textContent='';onFinal(t)}
    clearTimeout(R.restartT);R.restartT=setTimeout(srStart,R.net?Math.min(10000,1000*R.net):30)};
  try{r.start();R.sr=r}catch(e){lg('start-throw',e.name+' '+e.message);R.fails++;if(R.fails>5){stopAll(true);toast('تشخیص گفتار شروع نشد: '+(e.message||e.name),1);status('bad');return}clearTimeout(R.restartT);R.restartT=setTimeout(srStart,600)}
}
function deafHelp(){if(R.fixStage>=4)return;R.fixStage=4;buzz(150);$('srHelpT').textContent='موتور گفتار روشن است ولی هیچ صدایی به آن نمی‌رسد (گزارش فنی: پیاپی no-speech بدون soundstart). یعنی میکروفون به موتور گفتار گوگل صدا نمی‌دهد. به‌ترتیب بررسی کنید:';$('srHelpL').innerHTML='<li><b>مجوز میکروفون برنامهٔ «Google»:</b> تنظیمات گوشی ← برنامه‌ها ← Google ← مجوزها ← میکروفون ← اجازه. تشخیص گفتار Chrome روی اندروید از این برنامه استفاده می‌کند، نه از خود Chrome.</li><li><b>برنامهٔ کلاس یا تماس باز است.</b> آن را کامل ببندید.</li><li><b>هدفون بلوتوث وصل است.</b> قطعش کنید.</li>';$('srHelp').classList.remove('hide')}
function heardSound(){if(!R.soundFirst&&R.on&&!R.paused)R.soundFirst=Date.now()}
function srChip(){const c=$('hSR');if(!R.on){c.classList.add('hide');return}c.classList.remove('hide');const s=c.lastElementChild;
  if(R.err==='network'||R.net>=2){c.className='hc bad';s.textContent='تبدیل به متن: سرور گوگل در دسترس نیست'}
  else if(R.err&&R.err!=='no-speech'){c.className='hc bad';s.textContent='تبدیل به متن: خطا ('+R.err+')'}
  else if(R.sr){c.className='hc ok';s.textContent='تبدیل به متن: فعال — '+({'fa-IR':'فارسی','en-US':'انگلیسی','ar-SA':'عربی'}[CUR.lang]||CUR.lang)+(R.contUsed?'، پیوسته':'، جمله‌به‌جمله')}
  else{c.className='hc warn';s.textContent='تبدیل به متن: در حال اتصال'}}
function autoFix(){
  R.soundFirst=0;
  if(R.stream){stopAudio();$('saveAudio').checked=false;LS.set('gn_saveAudio','0');R.fixStage=1;buzz([60,40,60]);
    toast('صدا شنیده می‌شد ولی متنی نمی‌آمد؛ ضبط فایل صدا میکروفون را گرفته بود. ضبط فایل صدا خاموش شد تا متن نوشته شود.',1);restartSR();return}
  if(!R.single&&R.contUsed){R.single=true;R.fixStage=2;toast('روش شنیدن برای این جلسه به «جمله‌به‌جمله» تغییر کرد تا متن برگردد.',1);restartSR();return}
  if(R.fixStage<3){R.fixStage=3;buzz(200);$('srHelp').classList.remove('hide')}
}
function restartSR(){const r=R.sr;R.sr=null;try{r&&r.abort()}catch(e){}clearTimeout(R.restartT);R.restartT=setTimeout(srStart,150)}
async function startAudio(){
  if(isAndroid)return;
  try{const ms=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true}});R.stream=ms;
    const mt=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t))||'';
    const rec=new MediaRecorder(ms,mt?{mimeType:mt,audioBitsPerSecond:64000}:{}),parts=R.parts||(R.parts=[]),type=(rec.mimeType||mt||'audio/webm').split(';')[0],id=CUR.id;
    rec.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data)};
    rec.onstop=()=>{if(parts.length)DB.put('aud',new Blob(parts,{type}),id).catch(dbFail)};
    rec.start(5000);R.rec=rec;
    R.ac=new (window.AudioContext||window.webkitAudioContext)();R.an=R.ac.createAnalyser();R.an.fftSize=1024;R.ac.createMediaStreamSource(ms).connect(R.an);
  }catch(e){R.stream=null;toast('فایل صدا ذخیره نمی‌شود، ولی متن نوشته می‌شود.',1)}
}
function stopAudio(){try{R.rec&&R.rec.state!=='inactive'&&R.rec.stop()}catch(e){}R.rec=null;if(R.stream)R.stream.getTracks().forEach(t=>t.stop());R.stream=null;try{R.ac&&R.ac.close()}catch(e){}R.ac=null;R.an=null}

function defaultTitle(m){return MODES[m].n+'، '+new Date().toLocaleDateString('fa-IR',{day:'numeric',month:'long'})}
function startNew(){
  const m=DRAFT.mode;
  CUR={id:Date.now(),mode:m,title:(DRAFT.title||'').trim()||defaultTitle(m),folderId:$('folder').value||'f0',start:Date.now(),dur:0,lang:DRAFT.lang||$('lang').value,
    people:MODES[m].people?[...DRAFT.people]:[],agenda:MODES[m].agenda?DRAFT.agenda.map(t=>({t,spent:0})):[],paras:[],updated:Date.now()};
  L.base=0;R.ag=CUR.agenda.length?0:-1;R.who='';renderLive();
  if(R.ag===0)addGap(CUR.agenda[0].t,'ag');
  begin();
}
function begin(){
  Object.assign(R,{noSpeech:0,soundSeen:false,gotFinal:false,contUsed:false,single:false,soundFirst:0,lastResult:Date.now(),fixStage:0,err:'',on:true,paused:false,net:0,ever:false,needTap:false,audioTried:false,fails:0,parts:null,lastFinal:Date.now(),batWarned:false,lastTick:Date.now(),lastEvt:Date.now()});
  status('start');LS.set('gn_running',String(CUR.id));$('resume').classList.add('hide');
  R.t0=Date.now();srStart();R.tick=setInterval(tick,500);
  if($('keepAwake').checked)wakeOn();
  setUI(true);draw();buzz(30);saveCur(true);
}
function stopAll(silent){
  if(!R.on)return;
  const r=R.sr;R.sr=null;R.on=false;R.needTap=false;R.paused=false;clearTimeout(R.restartT);try{r&&r.stop()}catch(e){}
  CUR.dur=now();L.base=CUR.dur;R.t0=0;stopAudio();clearInterval(R.tick);
  if(R.fileEl){try{R.fileEl.pause()}catch(e){}R.fileEl.onpause=R.fileEl.onended=R.fileEl.ontimeupdate=null;R.fileEl=null;clearFile()}
  try{R.wake&&R.wake.release()}catch(e){}R.wake=null;LS.del('gn_running');setUI(false);draw();srChip();$('srHelp').classList.add('hide');
  const id=CUR.id;
  setTimeout(()=>{if(L.int&&L.int.textContent.trim()){const t=L.int.textContent;L.int.textContent='';R.on=false;onFinal(t)}$('heard').textContent='';
    saveCur(true);status('off');pill($('pill'),'آماده','');
    DRAFT.title='';DRAFT.agenda=[];saveDraft();renderSetup();
    if(!silent){toast('جلسه ذخیره شد.');location.hash='s-'+id}},1300);
}
function setPause(p){
  if(!R.on)return;R.paused=p;
  if(p){const r=R.sr;R.sr=null;try{r&&r.stop()}catch(e){}status('pause');if(R.fileEl){R.fileHold=true;R.fileEl.pause()}else addGap('مکث — ساعت '+clock())}
  else{R.needTap=false;if(R.fileEl){R.fileHold=false;R.fileEl.play().catch(()=>{})}else addGap('ادامه — ساعت '+clock());srStart()}
  $('pauseTxt').textContent=p?'ادامه':'مکث';$('pauseIcon').innerHTML=p?'<use href="#i-play"/>':'<use href="#i-pause"/>';
  $('stage').classList.toggle('paused',p);$('recLabel').textContent=p?'در مکث؛ «ادامه» را بزنید':'در حال ثبت؛ برای پایان بزنید';
}
async function wakeOn(){try{R.wake=await navigator.wakeLock.request('screen');R.wake.addEventListener('release',()=>{R.wake=null})}catch(e){}}
function setUI(on){
  $('stage').classList.remove('paused');$('setup').classList.toggle('hide',on);$('liveCtl').classList.toggle('hide',!on);
  $('btnRec').setAttribute('aria-label',on?'پایان جلسه':'شروع ثبت');$('recIcon').innerHTML=on?'<use href="#i-stop"/>':'<use href="#i-mic"/>';
  $('recLabel').textContent=on?'در حال ثبت؛ برای پایان بزنید':'برای شروع ثبت بزنید';
  $('pauseTxt').textContent='مکث';$('pauseIcon').innerHTML='<use href="#i-pause"/>';
  $('hHeard').classList.toggle('hide',!on);$('tDot').classList.toggle('hide',!on);document.title=on?'● در حال ثبت — گفته‌نگار':'گفته‌نگار';
  if(on){renderSpk();renderAg();renderMarks()}
  langUI();
}
function renderMarks(){
  const mode=CUR&&R.on?CUR.mode:DRAFT.mode,box=$('marks');box.innerHTML='';
  MODES[mode].tags.forEach((k,i)=>{const t=TAGS[k],b=el('button','mk '+t[1]);b.dataset.tag=k;b.append(icon(t[2]),t[0],el('span','k',fa(i+1)));b.onclick=()=>mark(k);box.append(b)});
}
function mark(tag){
  if(!R.on)return;buzz(35);
  if(tag==='note'){$('noteText').value='';openD($('dNote'));setTimeout(()=>$('noteText').focus(),80);return}
  if(tag==='act'){$('actText').value='';$('actOwner').value=R.who||'';$('actDue').value='';fillPeopleList(CUR.people);openD($('dAct'));return}
  newPara(now(),tag);L.last=now();book.scrollTop=book.scrollHeight;saveCur();toast('«'+TAGS[tag][0]+'» از همین لحظه علامت خورد.');
}
$('noteSave').onclick=()=>{const t=$('noteText').value.trim();$('dNote').close();if(!t||!CUR)return;newPara(R.on?now():L.base,'note',t);L.el=null;book.scrollTop=book.scrollHeight;saveCur();toast('یادداشت به متن اضافه شد.')};
$('actSave').onclick=()=>{const t=$('actText').value.trim(),o=$('actOwner').value.trim(),d=$('actDue').value.trim();$('dAct').close();if(!CUR)return;
  newPara(now(),'act',t,{owner:o,due:d});if(t)L.el=null;else L.last=now();book.scrollTop=book.scrollHeight;saveCur();toast('اقدام ثبت شد.')};
function renderSpk(){
  const box=$('spk');box.innerHTML='';const ppl=CUR.people||[];box.classList.toggle('hide',!ppl.length);
  ppl.forEach(n=>{const b=el('button',null,n);b.setAttribute('aria-pressed',R.who===n);b.onclick=()=>{R.who=R.who===n?'':n;L.force=true;renderSpk();buzz(20)};box.append(b)});
}
function renderAg(){
  const has=CUR.agenda&&CUR.agenda.length;$('agBar').classList.toggle('hide',!has);if(!has)return;
  const a=CUR.agenda[R.ag];$('agNow').textContent=fa(R.ag+1)+' از '+fa(CUR.agenda.length)+': '+a.t;$('agTime').textContent='زمان صرف‌شده: '+fa(fmt(a.spent));
  const last=R.ag>=CUR.agenda.length-1;$('agNext').textContent=last?'آخرین موضوع':'موضوع بعد';$('agNext').disabled=last;
}
function agMove(d){if(!R.on||!CUR.agenda.length)return;const n=R.ag+d;if(n<0)return;
  if(n>=CUR.agenda.length){toast('این آخرین موضوع دستور جلسه است.');return}
  R.ag=n;addGap(CUR.agenda[n].t,'ag');renderAg();buzz(25)}
$('agNext').onclick=()=>agMove(1);

/* ---------- audio file → text (played aloud, recognizer listens) ---------- */
let FILE=null;
function prepFile(blob,name){
  if(R.on)return toast('اول ثبت فعلی را تمام کنید.',1);
  clearFile();FILE={blob,name:name||'فایل صوتی',url:URL.createObjectURL(blob)};
  const a=new Audio();a.preload='metadata';a.src=FILE.url;
  a.onloadedmetadata=()=>{if(FILE&&isFinite(a.duration))$('fDur').textContent=fa(fmt(a.duration))};
  a.onerror=()=>{toast('این فایل در مرورگر پخش نمی‌شود. فایل MP3، M4A، WAV، OGG یا WEBM انتخاب کنید.',1);clearFile()};
  FILE.el=a;$('fileName').textContent=FILE.name;$('fCur').textContent='۰۰:۰۰';$('fDur').textContent='';$('fBar').style.width='0';
  $('fPanel').classList.remove('hide');$('recLabel').textContent='برای شروع تبدیل فایل بزنید';
  if(!DRAFT.title){$('title').value=FILE.name.replace(/\.[^.]+$/,'');DRAFT.title=$('title').value;saveDraft()}
  location.hash='rec';
}
function clearFile(){if(FILE&&FILE.url&&!R.fileEl)setTimeout(()=>URL.revokeObjectURL(FILE.url),60000);FILE=null;$('fPanel').classList.add('hide');if(!R.on)$('recLabel').textContent='برای شروع ثبت بزنید'}
$('fileIn').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)prepFile(f,f.name)};
$('fCancel').onclick=()=>{if(R.on&&R.fileEl){toast('برای توقف، دکمهٔ قرمز را بزنید.');return}clearFile()};
function startFile(){
  const F=FILE,a=F.el;R.fileEl=a;R.fileHold=false;
  startNew();
  CUR.source='file';CUR.fileName=F.name;DB.put('aud',F.blob,CUR.id).catch(dbFail);
  a.currentTime=0;a.volume=1;
  a.ontimeupdate=()=>{if(!isFinite(a.duration))return;$('fBar').style.width=(a.currentTime/a.duration*100).toFixed(1)+'%';$('fCur').textContent=fa(fmt(a.currentTime))};
  a.onended=()=>{toast('پخش فایل تمام شد؛ چند ثانیه برای آخرین جمله صبر می‌کنم…');setTimeout(()=>{if(R.on&&R.fileEl===a)stopAll()},2500)};
  a.onpause=()=>{if(!R.on||R.fileEl!==a||R.fileHold||a.ended||R.paused)return;
    setTimeout(()=>{if(R.on&&R.fileEl===a&&a.paused&&!a.ended&&!R.paused)a.play().catch(()=>{setPause(true);toast('دستگاه پخش فایل را متوقف کرد؛ برای ادامه دکمهٔ «ادامه» را بزنید.',1)})},500)};
  a.play().then(()=>{$('fPanel').classList.remove('hide');$('fHint').textContent='در حال پخش و نوشتن… صدای دستگاه را بلند نگه دارید و هدفون وصل نکنید.'}).catch(()=>{setPause(true);toast('پخش فایل شروع نشد؛ دکمهٔ «ادامه» را بزنید.',1)});
}

/* ring visual */
function draw(){
  const cv=$('ring'),cx=cv.getContext('2d');let ph=0,buf=null;cancelAnimationFrame(R.raf);
  const loop=()=>{
    const w=cv.clientWidth,dpr=devicePixelRatio||1;if(!w){R.raf=requestAnimationFrame(loop);return}
    if(cv.width!==Math.round(w*dpr)){cv.width=cv.height=Math.round(w*dpr)}
    cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,w,w);
    const c=w/2,r0=w*.27,N=84;ph+=.045;
    if(R.an&&(!buf||buf.length!==R.an.fftSize))buf=new Float32Array(R.an.fftSize);if(R.an)R.an.getFloatTimeDomainData(buf);
    const act=R.on&&!R.paused&&Date.now()-R.lastEvt<2500&&$('heard').textContent?1:0;
    cx.lineCap='round';cx.lineWidth=Math.max(1.6,w/150);
    for(let i=0;i<N;i++){
      const a=i/N*Math.PI*2-Math.PI/2;let amp=0;
      if(R.on&&!R.paused){if(R.an){const st=Math.floor(buf.length/N);let m=0;for(let j=i*st;j<(i+1)*st;j++)m=Math.max(m,Math.abs(buf[j]));amp=Math.min(1,m*3)}
        else amp=act*(.25+.75*Math.abs(Math.sin(ph*1.2+i*.37))*Math.abs(Math.sin(ph*.55+i*.11)))}
      const len=w*.012+amp*w*.15;
      cx.strokeStyle=R.on&&!R.paused?`rgba(${ACC_RGB},${.35+amp*.6})`:R.paused?'rgba(227,178,97,.5)':'rgba(169,164,178,.32)';
      cx.beginPath();cx.moveTo(c+Math.cos(a)*(r0+w*.07),c+Math.sin(a)*(r0+w*.07));cx.lineTo(c+Math.cos(a)*(r0+w*.07+len),c+Math.sin(a)*(r0+w*.07+len));cx.stroke();
    }
    if(R.on)R.raf=requestAnimationFrame(loop);
  };loop();
}
addEventListener('resize',()=>{if(!R.on)draw()});

$('btnRec').onclick=async()=>{
  if(R.on&&R.needTap){R.needTap=false;$('recLabel').textContent='در حال ثبت؛ برای پایان بزنید';srStart();return}
  if(R.on&&R.paused){setPause(false);return}
  if(R.on){if($('confirmStop').checked&&!await ask('پایان جلسه؟','ثبت متوقف می‌شود و جلسه در «جلسه‌ها» ذخیره می‌شود.','پایان و ذخیره',false,'ادامهٔ جلسه'))return;stopAll();return}
  if(FILE){startFile();return}
  if(MODES[DRAFT.mode].consent&&$('consent').checked&&!await ask('پیش از شروع','به حاضران بگویید که گفتگو برای ثبت متن شنیده و ذخیره می‌شود.','اطلاع دادم، شروع کن'))return;
  startNew();
};
$('btnPause').onclick=()=>setPause(!R.paused);

/* ---------- health ---------- */
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){LS.set('gn_hid',String(Date.now()));if(!R.on)return;if(R.fileEl&&!R.paused){R.fileHold=true;R.fileEl.pause()}R.hiddenAt=now();const r=R.sr;R.sr=null;try{r&&r.stop()}catch(e){}if(!R.paused)status('hidden');saveCur(true);return}
  maybeLock();if(!R.on)return;
  if(R.fileEl&&!R.paused){R.fileHold=false;R.fileEl.play().catch(()=>setPause(true))}
  const g=R.fileEl?0:now()-R.hiddenAt;if(g>5&&!R.paused){addGap('گفته‌نگار '+ago(g)+' روی صفحه نبود؛ این بخش ثبت نشد');buzz(60)}
  if($('keepAwake').checked&&!R.wake)wakeOn();srStart();draw();
});
function netUI(){const on=navigator.onLine,c=$('hNet');c.className='hc '+(on?'ok':'bad');c.lastElementChild.textContent=on?'اینترنت وصل':'اینترنت قطع'}
addEventListener('offline',()=>{netUI();if(!R.on)return;R.offAt=now();status('offline');buzz([100,80,100]);toast('اینترنت قطع شد. گفته‌نگار منتظر می‌ماند و با وصل شدن خودش ادامه می‌دهد.',1)});
addEventListener('online',()=>{netUI();if(!R.on)return;if(R.offAt){const g=now()-R.offAt;if(g>3)addGap('اینترنت '+ago(g)+' قطع بود؛ این بخش ثبت نشد');R.offAt=0}R.net=0;toast('اینترنت وصل شد؛ ثبت ادامه دارد.');restartSR()});
netUI();
if(navigator.getBattery)navigator.getBattery().then(b=>{const u=()=>{const c=$('hBat'),l=Math.round(b.level*100);c.classList.remove('hide');c.lastElementChild.textContent='باتری '+fa(l)+'٪'+(b.charging?'، در حال شارژ':'');
  c.className='hc '+(b.charging?'ok':l<=15?'bad':l<=30?'warn':'');
  if(R.on&&!b.charging&&l<=15&&!R.batWarned){R.batWarned=true;buzz(200);toast('باتری کمتر از ۱۵٪ است. دستگاه را به شارژ بزنید تا جلسه نیمه‌کاره نماند.',1)}};
  u();b.addEventListener('levelchange',u);b.addEventListener('chargingchange',u)}).catch(()=>{});
function tick(){
  const t=Date.now(),dt=(t-R.lastTick)/1000;R.lastTick=t;
  $('timer').textContent=fa(fmt(now()));if(!R.on)return;
  if(!R.paused&&R.ag>=0&&CUR.agenda[R.ag]){CUR.agenda[R.ag].spent+=dt;$('agTime').textContent='زمان صرف‌شده: '+fa(fmt(CUR.agenda[R.ag].spent))}
  if(R.an&&!R.paused){const b=new Float32Array(R.an.fftSize);R.an.getFloatTimeDomainData(b);let s=0;for(let i=0;i<b.length;i+=4)s+=b[i]*b[i];if(Math.sqrt(s/(b.length/4))>0.02)heardSound()}
  if(!R.paused&&R.soundFirst&&t-R.soundFirst>12000&&t-R.lastResult>12000)autoFix();
  else if(!R.paused&&!R.single&&R.contUsed&&R.sr&&t-R.lastResult>20000&&navigator.onLine){R.single=true;R.fixStage=2;restartSR();toast('در ۲۰ ثانیه متنی نیامد؛ روش شنیدن به «جمله‌به‌جمله» تغییر کرد.',1)}
  if(!R.paused&&R.sr&&navigator.onLine&&t-R.lastResult>60000&&R.fixStage<3){R.fixStage=3;$('srHelp').classList.remove('hide');buzz(150)}
  srChip();
  const h=$('hHeard'),since=(t-R.lastFinal)/1000,lim=+$('silWarn').value;
  if(R.paused){h.className='hc';h.lastElementChild.textContent='در مکث'}
  else if(lim&&since>lim){h.className='hc warn';h.lastElementChild.textContent=ago(since)+' است چیزی ثبت نشده'}
  else if(!R.gotFinal){h.className='hc';h.lastElementChild.textContent='منتظر اولین جمله'}
  else{h.className='hc ok';h.lastElementChild.textContent=since<5?'در حال شنیدن':'آخرین جمله: '+ago(since)+' پیش'}
  if(!R.paused&&!R.needTap&&!document.hidden&&navigator.onLine){
    if(R.sr&&t-R.lastEvt>45000)restartSR();else if(!R.sr&&t-R.lastEvt>8000){R.lastEvt=t;srStart()}}
  if(t-R.lastSave>15000){R.lastSave=t;saveCur(true)}
}
addEventListener('beforeunload',e=>{if(R.on){saveCur(true);e.preventDefault();e.returnValue=''}});
addEventListener('pagehide',()=>{if(R.on)saveCur(true)});

/* keyboard */
document.addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(!R.on||VIEW!=='rec')return;
  const n=+fa(e.key).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  if(e.code==='Space'){e.preventDefault();setPause(!R.paused)}
  else if(n>=1&&n<=4){const k=MODES[CUR.mode].tags[n-1];if(k){e.preventDefault();mark(k)}}
  else if(e.key==='ArrowLeft'){e.preventDefault();agMove(1)}else if(e.key==='ArrowRight'){e.preventDefault();agMove(-1)}
});

/* ---------- crash resume ---------- */
async function checkResume(){
  const id=+LS.get('gn_running');if(!id)return;
  const s=await DB.get('ses',id).catch(()=>null);if(!s){LS.del('gn_running');return}
  $('resumeT').textContent='جلسهٔ «'+s.title+'» ناگهان بسته شد.';$('resume').classList.remove('hide');
  $('btnResume').onclick=()=>{CUR=s;L.base=s.dur||0;R.ag=s.agenda&&s.agenda.length?Math.max(0,...s.paras.filter(p=>p.ag!=null).map(p=>p.ag),0):-1;R.who='';renderLive();addGap('ادامهٔ جلسه — ساعت '+clock());begin()};
  $('btnResumeEnd').onclick=()=>{LS.del('gn_running');$('resume').classList.add('hide');toast('جلسه ذخیره شد.');location.hash='s-'+s.id};
}

/* ---------- views & router ---------- */
let VIEW='rec';
function route(){
  const h=location.hash.slice(1)||'rec';let v=h.startsWith('s-')?'ses':(['rec','lib','set'].includes(h)?h:'rec');
  VIEW=v;['rec','lib','ses','set'].forEach(x=>$('v-'+x).classList.toggle('hide',x!==v));
  $('tRec').toggleAttribute('aria-current',v==='rec');$('tLib').toggleAttribute('aria-current',v==='lib'||v==='ses');$('tSet').toggleAttribute('aria-current',v==='set');
  ['tRec','tLib','tSet'].forEach(i=>{if($(i).hasAttribute('aria-current'))$(i).setAttribute('aria-current','page')});
  if(v==='lib')renderLib();if(v==='set')renderSettings();if(v==='ses')openSes(+h.slice(2));if(v==='rec'&&!R.on)draw();
  window.scrollTo(0,0);
}
addEventListener('hashchange',route);

/* ---------- library ---------- */
let LIBF='all';
async function renderLib(){
  let all=[];try{all=await DB.all('ses')}catch(e){dbFail(e)}
  all.sort((a,b)=>b.start-a.start);
  const fc=$('fchips');fc.innerHTML='';
  [{id:'all',name:'همه'},...FOLD].forEach(f=>{const n=f.id==='all'?all.length:all.filter(s=>s.folderId===f.id).length;if(f.id!=='all'&&f.id!=='f0'&&!n&&LIBF!==f.id)return;
    const b=el('button',null,f.name+' '+fa(n));b.setAttribute('aria-pressed',LIBF===f.id);b.onclick=()=>{LIBF=f.id;renderLib()};fc.append(b)});
  const q=$('libQ').value.trim(),list=$('libList');list.innerHTML='';
  const rows=all.filter(s=>LIBF==='all'||s.folderId===LIBF).filter(s=>!q||(s.title+' '+(s.people||[]).join(' ')).includes(q)||s.paras.some(p=>p.gap==null&&p.text.includes(q)));
  rows.forEach(s=>{
    const b=el('button','si');b.onclick=()=>{location.hash='s-'+s.id+(q?'':'');QHL=q};
    b.append(el('div','t',s.title));
    const w=s.paras.reduce((n,p)=>n+(p.gap==null?words(p.text):0),0);
    b.append(el('div','m',[MODES[s.mode]?.n,dateFa(s.start,{weekday:'long',day:'numeric',month:'long'}),dur(s.dur),fa(w)+' کلمه',s.folderId!=='f0'?fName(s.folderId):''].filter(Boolean).join(' — ')));
    const pv=el('div','p');
    if(q){const hit=s.paras.find(p=>p.gap==null&&p.text.includes(q));if(hit){const i=hit.text.indexOf(q),a=Math.max(0,i-60);const pre=(a?'…':'')+hit.text.slice(a,i),post=hit.text.slice(i+q.length,i+q.length+100);pv.append(pre,el('mark',null,q),post)}}
    else pv.textContent=s.paras.filter(p=>p.gap==null).map(p=>p.text).join(' ').slice(0,220);
    if(pv.textContent)b.append(pv);
    const cn=el('div','cn');if(String(s.id)===LS.get('gn_running')||CUR&&R.on&&CUR.id===s.id)cn.append(el('span','badge v','در حال ثبت'));
    const cnt={};s.paras.forEach(p=>{if(p.tag)cnt[p.tag]=(cnt[p.tag]||0)+1});
    Object.entries(cnt).forEach(([k,n])=>cn.append(el('span','badge '+TAGS[k][1],TAGS[k][0]+' '+fa(n))));
    if(cn.children.length)b.append(cn);list.append(b);
  });
  $('libEmpty').classList.toggle('hide',!!rows.length);
  $('libEmptyT').textContent=q?'چیزی پیدا نشد':'هنوز جلسه‌ای ثبت نشده';$('libEmptyS').textContent=q?'عبارت دیگری را جستجو کنید.':'اولین جلسه را از زبانهٔ «ثبت» شروع کنید.';
}
let lqT;$('libQ').addEventListener('input',()=>{clearTimeout(lqT);lqT=setTimeout(renderLib,250)});

/* ---------- session view ---------- */
let SES=null,QHL='',sShown=0;const CHUNK=150;
async function openSes(id){
  SES=CUR&&CUR.id===id?CUR:await DB.get('ses',id).catch(()=>null);
  if(!SES){toast('این جلسه پیدا نشد.',1);location.hash='lib';return}
  const m=MODES[SES.mode]||MODES.free;
  $('sTitle').value=SES.title;
  $('sMeta').textContent=[m.n,dateFa(SES.start),'ساعت '+new Date(SES.start).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'}),dur(SES.dur)].join(' — ');
  fillFolderSelects();$('sFolder').value=SES.folderId||'f0';
  const sm=$('sMode');sm.innerHTML='';Object.entries(MODES).forEach(([k,x])=>{const o=el('option',null,x.n);o.value=k;sm.append(o)});sm.value=SES.mode;
  $('sClaudeT').textContent='کپی برای ساختن '+m.out+' با Claude';
  $('sSum').value=SES.summary||'';
  const sb=$('sBook');sb.innerHTML='';sShown=0;moreSes();
  renderSesSide(SES);
  $('sAudioCard').classList.add('hide');
  DB.get('aud',SES.id).then(b=>{if(b&&VIEW==='ses'&&SES){$('sAudio').src=URL.createObjectURL(b);$('sAudioCard').classList.remove('hide');$('sAudioDl').onclick=()=>dl(b,'goftenegar_'+stamp(SES.start)+'.'+(/mp4/.test(b.type)?'m4a':'webm'));const sTitle=SES.title,sMode=SES.mode,sFolder=SES.folderId;$('sReTx').onclick=()=>{DRAFT.mode=sMode;DRAFT.title=sTitle+' — تبدیل از صدا';DRAFT.folderId=sFolder;saveDraft();renderSetup();fillFolderSelects();prepFile(b,sTitle)}}}).catch(()=>{});
  if(QHL){const mk=sb.querySelector('mark');if(mk)setTimeout(()=>mk.scrollIntoView({block:'center'}),50);QHL=''}
}
function moreSes(){
  const sb=$('sBook'),ps=SES.paras;let n=0;
  if(!ps.length){sb.append(Object.assign(el('div','empty'),{textContent:'این جلسه متنی ندارد.'}));$('sMore').classList.add('hide');return}
  while(sShown<ps.length&&n<CHUNK){const p=ps[sShown++];sb.append(p.gap!=null?gapEl(p):paraEl(p,QHL));n++}
  $('sMore').classList.toggle('hide',sShown>=ps.length);
}
$('sMore').onclick=moreSes;
$('sBook').addEventListener('click',e=>{const p=e.target.closest('.pp');if(p&&p._rec&&SES)openPara(SES,p)});
function renderSesSide(s){
  const acts=s.paras.filter(p=>p.tag==='act');$('sActsCard').classList.toggle('hide',!acts.length);
  const tb=$('sActs');tb.innerHTML='';acts.forEach(a=>{const tr=el('tr');tr.append(el('td',null,a.text||'—'),el('td',null,a.owner||'—'),el('td',null,a.due||'—'));tb.append(tr)});
  const kv=$('sKv');kv.innerHTML='';const add=(k,v)=>{if(!v)return;kv.append(el('dt',null,k),el('dd',null,v))};
  add('مدت',dur(s.dur));add('کلمه',fa(s.paras.reduce((n,p)=>n+(p.gap==null?words(p.text):0),0)));add('پوشه',fName(s.folderId));
  if(s.people&&s.people.length)add(MODES[s.mode]?.people||'افراد',s.people.join('، '));
  if(s.agenda&&s.agenda.length)add('دستور جلسه',s.agenda.map(a=>a.t+' ('+fa(fmt(a.spent))+')').join('، '));
  const bd=$('sBadges');bd.innerHTML='';const cnt={};s.paras.forEach(p=>{if(p.tag)cnt[p.tag]=(cnt[p.tag]||0)+1});
  Object.entries(cnt).forEach(([k,n])=>bd.append(el('span','badge '+TAGS[k][1],TAGS[k][0]+' '+fa(n))));
}
$('sBack').onclick=()=>{location.hash='lib'};
$('sTitle').addEventListener('change',()=>{if(!SES)return;SES.title=$('sTitle').value.trim()||SES.title;persistSes(SES);toast('عنوان ذخیره شد.')});
$('sFolder').addEventListener('change',()=>{if(!SES)return;SES.folderId=$('sFolder').value;persistSes(SES);renderSesSide(SES);toast('به پوشهٔ «'+fName(SES.folderId)+'» منتقل شد.')});
$('sMode').addEventListener('change',()=>{if(!SES)return;SES.mode=$('sMode').value;persistSes(SES);openSes(SES.id)});
$('sDel').onclick=async()=>{if(!SES)return;if(CUR&&R.on&&CUR.id===SES.id)return toast('اول ثبت این جلسه را تمام کنید.',1);
  if(!await ask('حذف جلسه','«'+SES.title+'» با متن و صدایش برای همیشه حذف می‌شود.','حذف',true))return;
  await DB.del('ses',SES.id).catch(dbFail);DB.del('aud',SES.id).catch(()=>{});if(CUR&&CUR.id===SES.id){CUR=null;renderLive()}SES=null;toast('جلسه حذف شد.');location.hash='lib'};

/* ---------- export ---------- */
function sesText(s){
  const out=[];s.paras.forEach(p=>{
    if(p.gap!=null){out.push(p.kind==='ag'?'## '+p.gap:'— '+p.gap+' —');return}
    if(!p.text.trim()&&!p.tag)return;
    let h='['+fmt(p.t)+']';if(p.who)h+=' ('+p.who+')';if(p.tag)h+=' ['+TAGS[p.tag][0]+']';
    if(p.tag==='act'){const o=[p.owner&&'مسئول: '+p.owner,p.due&&'مهلت: '+p.due].filter(Boolean).join('، ');if(o)h+=' {'+o+'}'}
    out.push(h+' '+p.text.trim());
  });return out.join('\n\n');
}
const PROMPT={
  class:'یک جزوهٔ کامل و مرتب فارسی برای دانشجویی که می‌خواهد با آن برای امتحان بخواند بساز: خلاصهٔ جلسه، فهرست مطالب، بخش‌های اصلی با تیتر به ترتیب کلاس، تعریف‌ها در کادر جدا، نکته‌های مهم و تأکیدهای استاد با برچسب «نکتهٔ مهم»، جدول اصطلاحات کلیدی (اصطلاح، معادل انگلیسی، توضیح)، تکالیف و اطلاعیه‌ها، سؤال‌های علامت‌خورده با توضیح ساده‌تر، و ۵ تا ۱۰ سؤال مرور با پاسخ. کامل بودن از کوتاه بودن مهم‌تر است.',
  meet:'یک صورت‌جلسهٔ رسمی و دقیق فارسی بساز: عنوان، تاریخ، حاضران، خلاصهٔ جلسه در چند جمله، برای هر موضوع دستور جلسه یک جمع‌بندی کوتاه، فهرست تصمیم‌ها، جدول اقدام‌ها (شرح، مسئول، مهلت؛ اگر مسئول یا مهلت گفته نشده «تعیین نشده» بنویس)، مسائل باز و موارد جلسهٔ بعد. لحن اداری و بی‌طرف باشد و چیزی که گفته نشده اضافه نکن.',
  inter:'یک خلاصهٔ مصاحبه/مشاورهٔ فارسی بساز: موضوع و افراد، خلاصهٔ کلی، موضوعات اصلی گفتگو با جمع‌بندی هر کدام، نکته‌های کلیدی، نقل‌قول‌های علامت‌خورده با همان عبارت (فقط اشتباه‌های آشکار تشخیص گفتار را درست کن)، و فهرست موارد پیگیری.',
  talk:'یک خلاصهٔ محتوای فارسی از این سخنرانی/وبینار بساز: ایدهٔ اصلی در یک پاراگراف، بخش‌های اصلی با تیتر و نکته‌ها، مثال‌ها و آمارها، منابع معرفی‌شده، پرسش‌وپاسخ، و جمع‌بندی برای کسی که در جلسه نبوده است.',
  free:'این متن را به یک متن فارسی روان و مرتب تبدیل کن: تیترگذاری، پاراگراف‌بندی و علامت‌گذاری درست، بدون تغییر محتوا، و در پایان فهرست ایده‌ها و کارهای علامت‌خورده.'
};
function claudePrompt(s){
  const m=MODES[s.mode]||MODES.free,txt=sesText(s),used=[...new Set(s.paras.map(p=>p.tag).filter(Boolean))];
  const info=[s.title&&'عنوان: '+s.title,'تاریخ: '+dateFa(s.start),s.people&&s.people.length&&(m.people||'افراد')+': '+s.people.join('، '),s.agenda&&s.agenda.length&&'دستور جلسه: '+s.agenda.map((a,i)=>(i+1)+'. '+a.t).join('؛ ')].filter(Boolean).join('\n');
  return `این متن، پیاده‌شدهٔ خودکار یک ${m.n} است که با تشخیص گفتار نوشته شده؛ پس ممکن است بعضی کلمات اشتباه شنیده شده یا علامت‌گذاری نداشته باشد.
${info}
راهنمای متن: [۰۰:۰۰] زمان آن بخش است، (نام) گوینده است${used.length?'، و برچسب‌های '+used.map(k=>'['+TAGS[k][0]+']').join(' ')+' را کاربر هنگام جلسه علامت زده است':''}${s.agenda&&s.agenda.length?'. خط‌های ## شروع هر موضوع دستور جلسه است':''}.

${PROMPT[s.mode]||PROMPT.free}
فقط از محتوای همین متن استفاده کن. اشتباه‌های آشکار تشخیص گفتار را از روی متن درست کن و هر جا مطمئن نیستی «(نیاز به بررسی)» بگذار.

متن:
"""
${txt}
"""`;
}
function exportHtml(s){
  const m=MODES[s.mode]||MODES.free,ps=s.paras;
  const cnt=t=>ps.filter(p=>p.tag===t);
  let sum='';
  if(s.people&&s.people.length)sum+=`<section><h2>${esc(m.people||'افراد')}</h2><p>${esc(s.people.join('، '))}</p></section>`;
  if(s.agenda&&s.agenda.length)sum+=`<section><h2>دستور جلسه</h2><ol>${s.agenda.map(a=>`<li>${esc(a.t)} <small>${fa(fmt(a.spent))}</small></li>`).join('')}</ol></section>`;
  m.tags.forEach(t=>{const L_=cnt(t);if(!L_.length)return;
    if(t==='act')sum+=`<section><h2>اقدام‌ها</h2><table><thead><tr><th>شرح</th><th>مسئول</th><th>مهلت</th></tr></thead><tbody>${L_.map(a=>`<tr><td>${esc(a.text||'—')}</td><td>${esc(a.owner||'—')}</td><td>${esc(a.due||'—')}</td></tr>`).join('')}</tbody></table></section>`;
    else sum+=`<section><h2>${PLURAL[t]}</h2><ul>${L_.map(p=>`<li><span class="t">${fa(fmt(p.t))}</span>${p.who?'<b>'+esc(p.who)+': </b>':''}${esc(p.text||'—')}</li>`).join('')}</ul></section>`});
  const body=ps.map(p=>{if(p.gap!=null)return p.kind==='ag'?`<h3>${esc(p.gap)}</h3>`:`<div class="gp">${esc(p.gap)}</div>`;if(!p.text.trim()&&!p.tag)return'';
    const t=TAGS[p.tag];return `<p class="${t?'k'+t[1]:''}"><span class="t">${fa(fmt(p.t))}</span>${p.who?'<b>'+esc(p.who)+'</b> ':''}${t?'<em>'+esc(t[0])+'</em> ':''}${esc(p.text)}</p>`}).join('\n');
  const doc=`<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(s.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700;800&display=swap" rel="stylesheet"><style>
:root{color-scheme:light dark;--bg:light-dark(#ebe9ed,#121115);--sur:light-dark(#f7f6f8,#1b1a1f);--ink:light-dark(#1c1a20,#ecebef);--mut:light-dark(#6c6873,#9c98a5);--line:light-dark(#d8d5dc,#2f2d36);--a2:light-dark(#f4ead8,#33291a);--b2:light-dark(#e2e8f4,#1d2536);--v2:light-dark(#ede5f5,#2a2135);--g2:light-dark(#e0eee6,#1a2c22);--n2:light-dark(#e3e1e6,#25232b)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16.5px/2 Vazirmatn,Tahoma,sans-serif}
.w{max-width:820px;margin:auto;padding:24px 16px 60px}
header{background:radial-gradient(120% 90% at 50% 0%,#3a3641,#26232b 55%,#1e1c23);color:#f1eff4;border-radius:24px;padding:26px 24px}
header small{color:#a9a4b2;font-weight:700}header h1{margin:2px 0 4px;font-size:30px;line-height:1.35}header p{margin:0;color:#c9c5d0}
.pb{font:inherit;font-weight:700;margin-top:14px;padding:7px 16px;border-radius:12px;border:0;background:#d63447;color:#fff;cursor:pointer}
section,.full{background:var(--sur);border:1px solid var(--line);border-radius:20px;padding:16px 20px;margin-top:14px}
h2{font-size:18px;margin:0 0 6px}h3{font-size:17px;margin:20px 0 6px;padding-top:12px;border-top:1px solid var(--line)}
ul,ol{margin:0;padding-inline-start:22px}li{margin:3px 0}small,.t{color:var(--mut);font-size:12.5px;font-weight:700;margin-left:8px}
table{width:100%;border-collapse:collapse}th,td{text-align:start;padding:7px 6px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--mut);font-size:13px}
.full p{margin:0 0 6px;padding:4px 10px;border-radius:12px}.ka{background:var(--a2)}.kb{background:var(--b2)}.kv{background:var(--v2)}.kg{background:var(--g2)}.kn{background:var(--n2)}
em{font-style:normal;font-weight:800;font-size:13px}.gp{text-align:center;color:var(--mut);font-size:13px;margin:8px 0}
@media print{.pb{display:none}body{background:#fff}header{background:none;color:#000;padding:0}header p,header small{color:#555}section,.full{border:0;padding:0}}</style></head>
<body><div class="w"><header><small>${esc(m.n)}</small><h1>${esc(s.title)}</h1><p>${esc(dateFa(s.start))} — ${esc(dur(s.dur))}</p><button class="pb" onclick="print()">چاپ یا ذخیره به PDF</button></header>
${sum}<div class="full"><h2>متن کامل</h2>${body}</div></div></body></html>`;
  dl(new Blob([doc],{type:'text/html;charset=utf-8'}),'goftenegar_'+stamp(s.start)+'.html');
}
$('sClaude').onclick=()=>{if(SES)copy(claudePrompt(SES),'کپی شد. حالا در گفتگوی تازه با Claude جای‌گذاری کنید.')};
$('sTxt').onclick=()=>{if(SES)dl(new Blob([SES.title+'\n'+dateFa(SES.start)+'\n\n'+sesText(SES)],{type:'text/plain;charset=utf-8'}),'goftenegar_'+stamp(SES.start)+'.txt')};
$('sCopy').onclick=()=>{if(SES)copy(sesText(SES),'متن جلسه کپی شد.')};


/* ---------- A4 report: model ---------- */
const GRP={a:'ga',b:'gb',v:'gv',g:'gg',n:'gn'},FILL={a:'F6EEDD',b:'E6ECF6',v:'EFE8F6',g:'E3F0E8',n:'EFEDF1'},LBLC={a:'8A5A10',b:'2F4F8C',v:'653F8C',g:'2A6747',n:'55515C'};
const RO=['roCover','roSums','roFull','roFullNP','roTimes','roSpk'];
try{const o=JSON.parse(LS.get('gn_rep')||'{}');RO.forEach(k=>{if(k in o)$(k).checked=o[k]});if(o.font)$('roFont').value=o.font}catch(e){}
const saveRO=()=>{const o={font:$('roFont').value};RO.forEach(k=>o[k]=$(k).checked);LS.set('gn_rep',JSON.stringify(o))};
[...RO,'roFont'].forEach(k=>$(k).addEventListener('change',saveRO));
let sumT;$('sSum').addEventListener('input',()=>{if(!SES)return;SES.summary=$('sSum').value;clearTimeout(sumT);sumT=setTimeout(()=>persistSes(SES),700)});
function buildReport(s){
  const o={cover:$('roCover').checked,sums:$('roSums').checked,full:$('roFull').checked,np:$('roFullNP').checked,times:$('roTimes').checked,spk:$('roSpk').checked};
  const m=MODES[s.mode]||MODES.free,ps=s.paras,B=[];
  const w=ps.reduce((n,p)=>n+(p.gap==null?words(p.text):0),0);
  const meta=[['نوع',m.n],['تاریخ',dateFa(s.start)],['ساعت شروع',new Date(s.start).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})],['مدت',dur(s.dur)],['پوشه',fName(s.folderId)]];
  if(s.people&&s.people.length)meta.push([m.people||'افراد',s.people.join('، ')]);
  meta.push(['حجم متن',fa(w)+' کلمه']);
  B.push({k:'cover',kind:m.n,title:s.title,meta,page:o.cover});
  if((s.summary||'').trim()){B.push({k:'h',t:'جمع‌بندی'});s.summary.trim().split(/\n+/).forEach(t=>B.push({k:'p',t:t.trim()}))}
  if(o.sums){
    if(s.agenda&&s.agenda.length)B.push({k:'h',t:'دستور جلسه'},{k:'tbl',head:['ردیف','موضوع','زمان صرف‌شده'],w:[12,64,24],rows:s.agenda.map((a,i)=>[fa(i+1),a.t,fa(fmt(a.spent))])});
    const used=[...new Set([...m.tags,...ps.map(p=>p.tag).filter(Boolean)])];
    used.forEach(t=>{const L_=ps.filter(p=>p.tag===t);if(!L_.length)return;
      if(t==='act')B.push({k:'h',t:PLURAL.act},{k:'tbl',head:['ردیف','شرح','مسئول','مهلت'],w:[10,54,18,18],rows:L_.map((a,i)=>[fa(i+1),a.text||'—',a.owner||'تعیین نشده',a.due||'تعیین نشده'])});
      else B.push({k:'h',t:PLURAL[t]},{k:'ol',items:L_.map(p=>({t:p.text||'—',sub:[o.times&&fa(fmt(p.t)),o.spk&&p.who].filter(Boolean).join('، ')}))});
    });
  }
  if(o.full&&ps.length){B.push({k:'h',t:'متن کامل',np:o.np});
    ps.forEach(p=>{if(p.gap!=null){B.push(p.kind==='ag'?{k:'h3',t:p.gap}:{k:'gap',t:p.gap});return}
      if(!p.text.trim()&&!p.tag)return;const T=TAGS[p.tag];
      B.push({k:'tp',time:o.times?fa(fmt(p.t)):'',who:o.spk?p.who||'':'',label:T?T[0]+(p.tag==='act'&&(p.owner||p.due)?' ('+[p.owner&&'مسئول: '+p.owner,p.due&&'مهلت: '+p.due].filter(Boolean).join('، ')+')':''):'',g:T?T[1]:'',text:p.text})});
  }
  B.push({k:'foot',t:'این گزارش با «گفته‌نگار» و از روی تشخیص خودکار گفتار تهیه شده است و ممکن است خطای شنیداری داشته باشد.'});
  return B;
}
/* ---------- A4 report: print / PDF ---------- */
function reportHTML(B){
  return '<article class="rep">'+B.map(b=>{switch(b.k){
    case 'cover':return `<div class="cover${b.page?' page':''}"><div class="kind">${esc(b.kind)}</div><h1>${esc(b.title)}</h1><div class="acc" style="background:var(--red)"></div><table class="meta">${b.meta.map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>${b.page?'<div class="brand">گفته‌نگار</div>':''}</div>`;
    case 'h':return `<h2${b.np?' class="np"':''}>${esc(b.t)}</h2>`;
    case 'h3':return `<h3>${esc(b.t)}</h3>`;
    case 'p':return `<p>${esc(b.t)}</p>`;
    case 'ol':return '<ol>'+b.items.map(i=>`<li>${esc(i.t)}${i.sub?`<span class="sub">(${esc(i.sub)})</span>`:''}</li>`).join('')+'</ol>';
    case 'tbl':return `<table class="t"><colgroup>${b.w.map(x=>`<col style="width:${x}%">`).join('')}</colgroup><thead><tr>${b.head.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r=>'<tr>'+r.map(c=>`<td>${esc(c)}</td>`).join('')+'</tr>').join('')}</tbody></table>`;
    case 'tp':return `<p class="tp ${b.g?GRP[b.g]:''}">${b.time?`<span class="tm">${b.time}</span>`:''}${b.who?`<span class="wh">${esc(b.who)}:</span>`:''}${b.label?`<span class="lb">${esc(b.label)}</span>`:''}${esc(b.text)}</p>`;
    case 'gap':return `<div class="gap">— ${esc(b.t)} —</div>`;
    case 'foot':return `<div class="foot">${esc(b.t)}</div>`;}}).join('')+'</article>';
}
function printReport(s){
  const css=s.title.replace(/["\\\n]/g,' ');
  $('pgCss').textContent=`@media print{@page{@top-right{content:"${css}";font:8.5pt Vazirmatn,Tahoma,sans-serif;color:#8a8692}@bottom-center{content:"صفحهٔ " counter(page,persian) " از " counter(pages,persian);font:8.5pt Vazirmatn,Tahoma,sans-serif;color:#8a8692}}@page:first{@top-right{content:none}}}`;
  $('printArea').innerHTML=reportHTML(buildReport(s));
  const old=document.title;document.title=s.title+' — گفته‌نگار';
  setTimeout(()=>{try{window.print()}catch(e){toast('چاپ در این مرورگر ممکن نشد.',1)}document.title=old},120);
}
/* ---------- A4 report: Word (.docx) ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}})();
function zip(files){
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  const d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF,dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  for(const [name,str] of files){
    const nb=enc.encode(name),data=enc.encode(str),crc=CRC(data);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);
    h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nb.length,true);h.setUint16(28,0,true);
    parts.push(h.buffer,nb,data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);
    c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);
    cen.push(c.buffer,nb);off+=30+nb.length+data.length;
  }
  const csz=cen.reduce((n,x)=>n+(x.byteLength||x.length),0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,csz,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
function buildDocx(s){
  const X=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
  const accent=(getComputedStyle(document.documentElement).getPropertyValue('--red').trim()||'#d63447').replace('#','').toUpperCase();
  const run=(t,o={})=>`<w:r><w:rPr>${o.b?'<w:b/><w:bCs/>':''}${o.c?`<w:color w:val="${o.c}"/>`:''}${o.sz?`<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>`:''}<w:rtl/></w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r>`;
  const para=(runs,o={})=>`<w:p><w:pPr>${o.st?`<w:pStyle w:val="${o.st}"/>`:''}${o.keep?'<w:keepNext/>':''}${o.pb?'<w:pageBreakBefore/>':''}${o.fill?`<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>`:''}${o.sp?`<w:spacing ${o.sp}/>`:''}${o.ind?`<w:ind ${o.ind}/>`:''}<w:bidi/>${o.jc?`<w:jc w:val="${o.jc}"/>`:''}</w:pPr>${runs}</w:p>`;
  const W=9638;
  const tbl=(head,rows,wp,metaStyle)=>{const ws=wp.map(p=>Math.round(W*p/100));const bd=metaStyle?'<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>':'<w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(x=>`<w:${x} w:val="single" w:sz="4" w:space="0" w:color="CFCCD4"/>`).join('')+'</w:tblBorders>';
    const cell=(t,i,h)=>`<w:tc><w:tcPr><w:tcW w:w="${ws[i]}" w:type="dxa"/>${h?'<w:shd w:val="clear" w:color="auto" w:fill="EFEDF1"/>':''}</w:tcPr>${para(run(t,{b:h||(metaStyle&&i===1),sz:metaStyle?20:19,c:metaStyle&&i===0?'6C6873':null}),{sp:'w:before="40" w:after="40"'})}</w:tc>`;
    return `<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="${metaStyle?0:W}" w:type="${metaStyle?'auto':'dxa'}"/>${bd}<w:tblLayout w:type="${metaStyle?'autofit':'fixed'}"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map(x=>`<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>`+
      (head?`<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${head.map((h,i)=>cell(h,i,true)).join('')}</w:tr>`:'')+rows.map(r=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((c,i)=>cell(c,i,false)).join('')}</w:tr>`).join('')+'</w:tbl>'+para('',{sp:'w:after="60"'});};
  const B=buildReport(s);let body='';
  B.forEach(b=>{switch(b.k){
    case 'cover':
      if(b.page)body+=para('',{sp:'w:before="3600"'});
      body+=para(run(b.kind,{c:'6C6873',sz:20,b:1}),{sp:'w:after="60"'})+para(run(b.title,{b:1,sz:b.page?56:44}),{st:'Title'})+para(run('▬▬',{c:accent,sz:22}),{sp:'w:after="160"'})+tbl(null,b.meta,[22,78],true);
      body+=b.page?para(run('گفته‌نگار',{c:'9C98A5',sz:18}),{sp:'w:before="3000"'})+'<w:p><w:r><w:br w:type="page"/></w:r></w:p>':para('',{sp:'w:after="120"',st:'Rule'});
      break;
    case 'h':body+=para(run(b.t),{st:'Heading1',pb:b.np});break;
    case 'h3':body+=para(run(b.t),{st:'Heading2'});break;
    case 'p':body+=para(run(b.t),{jc:'both'});break;
    case 'ol':b.items.forEach((it,i)=>{body+=para(run(fa(i+1)+'. ',{b:1})+run(it.t)+(it.sub?run('  ('+it.sub+')',{c:'8A8692',sz:17}):''),{ind:'w:right="240"',sp:'w:after="80"',jc:'both'})});break;
    case 'tbl':body+=tbl(b.head,b.rows,b.w,false);break;
    case 'tp':body+=para((b.time?run(b.time+'  ',{c:'8A8692',sz:16,b:1}):'')+(b.who?run(b.who+': ',{b:1}):'')+(b.label?run(b.label+'  ',{b:1,sz:17,c:LBLC[b.g]||'55515C'}):'')+run(b.text),{fill:b.g?FILL[b.g]:null,sp:'w:after="80"',jc:'both'});break;
    case 'gap':body+=para(run('— '+b.t+' —',{c:'8A8692',sz:17}),{jc:'center',sp:'w:before="60" w:after="100"'});break;
    case 'foot':body+=para(run(b.t,{c:'8A8692',sz:17}),{st:'Foot'});break;}});
  const F=$('roFont').value,NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/><w:footerReference w:type="default" r:id="rIdF"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1361" w:right="1134" w:bottom="1361" w:left="1134" w:header="624" w:footer="567" w:gutter="0"/><w:bidi/><w:titlePg/></w:sectPr></w:body></w:document>`;
  const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${X(F)}" w:hAnsi="${X(F)}" w:eastAsia="${X(F)}" w:cs="${X(F)}"/><w:color w:val="1D1B20"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-US" w:bidi="fa-IR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:bidi/><w:spacing w:after="100" w:line="336" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="44"/><w:szCs w:val="44"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="3" w:color="CFCCD4"/></w:pBdr><w:spacing w:before="360" w:after="140"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="3B3842"/><w:sz w:val="23"/><w:szCs w:val="23"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Rule"><w:name w:val="Rule"/><w:basedOn w:val="Normal"/><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="1" w:color="1D1B20"/></w:pBdr></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Foot"><w:name w:val="Foot"/><w:basedOn w:val="Normal"/><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="CFCCD4"/></w:pBdr><w:spacing w:before="360"/></w:pPr></w:style>
</w:styles>`;
  const hdr=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${para(run(s.title,{c:'8A8692',sz:16})+run('    '+dateFa(s.start,{day:'numeric',month:'long',year:'numeric'}),{c:'B0ACB6',sz:16}),{sp:'w:after="0"'})}</w:hdr>`;
  const fld=i=>`<w:fldSimple w:instr="${i}"><w:r><w:rPr><w:color w:val="8A8692"/><w:sz w:val="16"/><w:szCs w:val="16"/><w:rtl/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>`;
  const ftr=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}><w:p><w:pPr><w:bidi/><w:jc w:val="center"/></w:pPr>${run('صفحهٔ ',{c:'8A8692',sz:16})}${fld('PAGE')}${run(' از ',{c:'8A8692',sz:16})}${fld('NUMPAGES')}${run('  —  گفته‌نگار',{c:'B0ACB6',sz:16})}</w:p></w:ftr>`;
  const ct=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const rels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
  const drels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdH" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdF" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>`;
  const settings=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings ${NS}><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;
  const core=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(s.title)}</dc:title><dc:creator>گفته‌نگار</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date(s.start).toISOString().slice(0,19)}Z</dcterms:created></cp:coreProperties>`;
  return zip([['[Content_Types].xml',ct],['_rels/.rels',rels],['word/document.xml',doc],['word/styles.xml',styles],['word/settings.xml',settings],['word/header1.xml',hdr],['word/footer1.xml',ftr],['word/_rels/document.xml.rels',drels],['docProps/core.xml',core]]);
}
$('sPdf').onclick=()=>{if(SES)printReport(SES)};
$('sDocx').onclick=()=>{if(!SES)return;try{dl(buildDocx(SES),'goftenegar_'+stamp(SES.start)+'.docx');toast('فایل Word دریافت شد.')}catch(e){toast('ساختن فایل Word ممکن نشد: '+e.message,1)}};

/* ---------- settings view ---------- */
async function renderSettings(){
  let all=[];try{all=await DB.all('ses')}catch(e){}
  const ul=$('flist');ul.innerHTML='';
  FOLD.forEach(f=>{const li=el('li');const ic=icon('i-folder');ic.setAttribute('width','20');ic.setAttribute('height','20');li.append(ic,el('b',null,f.name),el('small',null,fa(all.filter(s=>s.folderId===f.id).length)+' جلسه'));
    const b=el('button','btn text','ویرایش');b.onclick=()=>editFolder(f);li.append(b);ul.append(li)});
  renderTheme();
  const pin=!!LS.get('gn_pin');$('pinSetT').textContent=pin?'تغییر رمز':'قفل با رمز';$('pinOff').classList.toggle('hide',!pin);
}

/* lock */
const sha=async t=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('gn:'+t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')};
function maybeLock(){if(!LS.get('gn_pin')||R.on)return;const h=+LS.get('gn_hid')||0;if(h&&Date.now()-h>5*60000)showLock()}
function showLock(){$('lock').classList.remove('hide');$('pinIn').value='';setTimeout(()=>$('pinIn').focus(),50)}
$('pinGo').onclick=async()=>{if(await sha($('pinIn').value)===LS.get('gn_pin')){$('lock').classList.add('hide');LS.del('gn_hid')}else{$('pinIn').value='';toast('رمز درست نیست.',1);buzz(120)}};
$('pinIn').addEventListener('keydown',e=>{if(e.key==='Enter')$('pinGo').click()});
$('pinForgot').onclick=async()=>{if(await ask('فراموشی رمز','تنها راه باز کردن، پاک کردن همهٔ جلسه‌ها، پوشه‌ها و تنظیمات است. این کار برگشت‌پذیر نیست.','پاک کردن همه و باز کردن',true))wipeAll()};
$('pinSet').onclick=()=>{$('pin1').value=$('pin2').value='';openD($('dPin'))};
$('pinSave').onclick=async()=>{const a=$('pin1').value,b=$('pin2').value;if(!/^\d{4,}$/.test(a))return toast('رمز باید حداقل ۴ رقم باشد.',1);if(a!==b)return toast('دو رمز یکی نیستند.',1);
  LS.set('gn_pin',await sha(a));$('dPin').close();renderSettings();toast('قفل فعال شد. از این پس با باز کردن گفته‌نگار رمز خواسته می‌شود.')};
$('pinOff').onclick=async()=>{if(!await ask('برداشتن قفل','گفته‌نگار بدون رمز باز می‌شود.','برداشتن قفل'))return;LS.del('gn_pin');renderSettings();toast('قفل برداشته شد.')};

/* backup / wipe */
$('bkOut').onclick=async()=>{const data={app:'goftenegar',v:1,at:Date.now(),folders:await DB.all('fld'),sessions:await DB.all('ses')};
  dl(new Blob([JSON.stringify(data)],{type:'application/json'}),'goftenegar-backup_'+stamp()+'.json');toast('فایل پشتیبان دریافت شد (بدون فایل‌های صوتی).')};
$('bkIn').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const d=JSON.parse(await f.text());if(d.app!=='goftenegar'||!Array.isArray(d.sessions))throw 0;
    for(const x of d.folders||[])if(!FOLD.find(y=>y.id===x.id)){await DB.put('fld',x);FOLD.push(x)}
    const have=new Set((await DB.all('ses')).map(s=>s.id));let n=0;for(const s of d.sessions)if(!have.has(s.id)){await DB.put('ses',s);n++}
    fillFolderSelects();renderSettings();toast(fa(n)+' جلسه بازگردانی شد.')}catch(err){toast('این فایل، پشتیبان گفته‌نگار نیست.',1)}};
async function wipeAll(){try{await DB.clear('ses');await DB.clear('fld');await DB.clear('aud')}catch(e){}Object.keys(localStorage).filter(k=>k.startsWith('gn_')).forEach(k=>LS.del(k));location.hash='';location.reload()}
$('rsAll').onclick=async()=>{if(R.on)return toast('اول ثبت جلسه را تمام کنید.',1);
  if(!await ask('پاک کردن همه‌چیز','همهٔ جلسه‌ها، صداها، پوشه‌ها و تنظیمات برای همیشه پاک می‌شوند. اگر لازم دارید، اول فایل پشتیبان بگیرید.','همه را پاک کن',true))return;wipeAll()};

/* ---------- diagnostics ---------- */
function dItem(state,title,tip){const li=el('li',state),b=el('b',null,state==='ok'?'✓':state==='no'?'✕':'!'),s=el('span',null,title);if(tip)s.append(el('small',null,tip));li.append(b,s);$('diagList').append(li);return li}
function srTest(onStart){return new Promise(res=>{if(!SR)return res({err:'unsupported',ev:[]});let r,done=false,started=false;const ev=[];const e_=(n,d)=>{ev.push(n);lg('test:'+n,d)};
  const fin=v=>{if(done)return;done=true;try{r.abort()}catch(e){}v.ev=ev;res(v)};
  try{r=new SR();r.lang=curLang();r.interimResults=true;r.continuous=false;e_('start',r.lang);
    r.onstart=()=>{started=true;e_('onstart');onStart&&onStart()};
    r.onaudiostart=()=>e_('audiostart');r.onsoundstart=()=>e_('soundstart');r.onspeechstart=()=>e_('speechstart');r.onaudioend=()=>e_('audioend');
    r.onresult=e=>{const t=[...e.results].map(x=>x[0].transcript).join(' ').trim();e_('result',t);if(t)fin({ok:true,text:t})};
    r.onerror=e=>{e_('error:'+e.error);if(e.error==='aborted')return;fin({err:e.error,started})};
    r.onend=()=>{e_('end');fin(started?{err:'no-result',started}:{err:'timeout'})};
    r.start()}catch(e){e_('start-throw',e.name);fin({err:e.name+': '+e.message})}
  setTimeout(()=>fin(started?{err:'no-result',started}:{err:'timeout'}),12000)})}
function runDiag(){
  if(R.on)return toast('اول ثبت جلسه را تمام کنید.',1);
  $('diagList').innerHTML='';$('diagUA').textContent=UA;let say=null;const pending=srTest(()=>{if(say){say.querySelector('span').firstChild.textContent='اکنون یک جملهٔ کوتاه بگویید، مثلاً «سلام، امتحان می‌کنم»…'}});openD($('dDiag'));
  (async()=>{
    const isChrome=/Chrome\//.test(UA)&&!/Edg\/|OPR\/|SamsungBrowser|YaBrowser/.test(UA);
    if(inApp)dItem('no','صفحه داخل یک برنامهٔ دیگر باز شده','از منوی ⋮ «باز کردن در Chrome» را بزنید.');else dItem(isChrome?'ok':'mid',isChrome?'مرورگر: Chrome':'مرورگر Chrome نیست',isChrome?'':'تشخیص گفتار فقط در Google Chrome مطمئن کار می‌کند.');
    dItem(window.isSecureContext?'ok':'no',window.isSecureContext?'آدرس صفحه امن است':'آدرس صفحه امن (https) نیست',window.isSecureContext?'':'صفحه را از لینک https باز کنید.');
    dItem(navigator.onLine?'ok':'no',navigator.onLine?'اینترنت وصل است':'اینترنت قطع است',navigator.onLine?'':'تشخیص گفتار گوگل به اینترنت نیاز دارد.');
    dItem(SR?'ok':'no',SR?'موتور تشخیص گفتار در مرورگر هست':'این مرورگر تشخیص گفتار ندارد',SR?'':'Google Chrome را نصب یا به‌روز کنید.');
    try{const ps=await navigator.permissions.query({name:'microphone'});dItem(ps.state==='granted'?'ok':ps.state==='denied'?'no':'mid',ps.state==='granted'?'مجوز میکروفون داده شده':ps.state==='denied'?'مجوز میکروفون بسته است':'مجوز میکروفون هنوز پرسیده نشده',ps.state==='denied'?'نماد کنار نوار آدرس ← مجوزها ← میکروفون ← اجازه.':'')}catch(e){}
    say=dItem('mid','در حال آماده شدن موتور گفتار…','آزمون تا ۱۲ ثانیه طول می‌کشد.');const r=await pending;say.remove();
    if(r.ok)dItem('ok','تبدیل به متن کار می‌کند','شنیده شد: «'+r.text+'»');
    else{const tip={'not-allowed':'مطمئن شوید صفحه در خود Chrome و با لینک https باز شده و مجوز میکروفون سایت «اجازه» است.','service-not-allowed':'برنامهٔ «Google» را نصب یا به‌روز و فعال کنید؛ در تنظیمات گوشی ← زبان و ورودی ← تشخیص گفتار، سرویس گوگل را انتخاب کنید. اگر درست است، با VPN امتحان کنید.','language-not-supported':'در برنامهٔ Google ← تنظیمات ← صدا، زبان فارسی را اضافه کنید.','network':'سرور گفتار گوگل در دسترس نیست؛ با VPN امتحان کنید.','audio-capture':'برنامهٔ دیگری میکروفون را گرفته است.','timeout':'موتور گفتار پاسخی نداد؛ صفحه را دوباره باز کنید.','no-result':'موتور روشن شد ولی متنی برنگشت. یا صدایتان به میکروفون نرسید (نزدیک‌تر و بلندتر بگویید)، یا ارتباط با سرور گفتار گوگل برقرار نیست؛ با VPN دوباره امتحان کنید. همچنین برنامهٔ «Google» را به‌روز کنید.'}[r.err]||'';
      const has=k=>r.ev.includes(k);let why=tip;
      if(r.started&&!has('soundstart')&&!has('speechstart')&&(r.err==='no-speech'||r.err==='no-result'))why='موتور گفتار روشن شد ولی هیچ صدایی به آن نرسید. تشخیص گفتار Chrome روی اندروید از برنامهٔ «Google» استفاده می‌کند: تنظیمات گوشی ← برنامه‌ها ← Google ← مجوزها ← میکروفون ← «اجازه». برنامهٔ کلاس/تماس را ببندید و بلوتوث را قطع کنید.';
      else if(has('speechstart')&&!has('result'))why='صدای شما به موتور رسید ولی متنی برنگشت؛ یعنی سرور گفتار گوگل پاسخ نمی‌دهد. با VPN دوباره امتحان کنید و برنامهٔ «Google» را به‌روز کنید.';
      dItem('no',(r.started?'موتور گفتار روشن شد ولی تبدیل به متن انجام نشد (':'موتور گفتار شروع نشد (')+(ERR[r.err]||r.err)+')',why+' [کد: '+r.err+'] [رویدادها: '+r.ev.join(' ← ')+']')}
    try{const ms=await navigator.mediaDevices.getUserMedia({audio:true}),ac=new (window.AudioContext||window.webkitAudioContext)(),an=ac.createAnalyser();ac.createMediaStreamSource(ms).connect(an);
      const lab=ms.getAudioTracks()[0]?.label||'';const mt=dItem('mid','آزمون میکروفون: اکنون ۴ ثانیه بلند صحبت کنید…',lab?'میکروفون: '+lab:'');
      const buf=new Float32Array(an.fftSize);let pk=0;const t0=Date.now();
      await new Promise(rs=>{const f=()=>{an.getFloatTimeDomainData(buf);for(const v of buf)pk=Math.max(pk,Math.abs(v));Date.now()-t0<4000?setTimeout(f,50):rs()};f()});
      ms.getTracks().forEach(t=>t.stop());ac.close();mt.remove();
      dItem(pk>0.01?'ok':'no',pk>0.01?'میکروفون صدا را می‌گیرد':'میکروفون باز شد ولی صدایی به آن نرسید',pk>0.01?(lab?'میکروفون: '+lab:''):'اندروید وقتی برنامهٔ کلاس یا تماس (مثل vadana60) میکروفون را دارد، به بقیهٔ برنامه‌ها فقط سکوت می‌دهد؛ حتی اگر میکروفون خودتان در آن بسته باشد. آن برنامه را کامل ببندید (از فهرست برنامه‌های اخیر هم بیرون بکشید)، هدفون بلوتوث را قطع کنید و آزمون را دوباره اجرا کنید.'+(lab?' (میکروفون: '+lab+')':''));
    }catch(e){dItem('no','دسترسی مستقیم به میکروفون ممکن نشد ('+e.name+')',e.name==='NotAllowedError'?'تنظیمات گوشی ← برنامه‌ها ← Chrome ← مجوزها ← میکروفون.':e.name==='NotReadableError'?'برنامهٔ دیگری میکروفون را در اختیار دارد.':'')}
  })();
}
$('btnDiag').onclick=runDiag;$('diagAgain').onclick=runDiag;$('diagCopy').onclick=()=>copy(logText(),'گزارش فنی کپی شد؛ آن را در گفتگو بفرستید.');

/* ---------- migration from ClassNegar ---------- */
async function migrate(){
  if(LS.get('gn_mig'))return;const raw=LS.get('kn_hist');LS.set('gn_mig','1');if(!raw)return;
  let h=[];try{h=JSON.parse(raw)}catch(e){return}let n=0;
  const tm={'مهم':'imp','سؤال من':'q','تکلیف':'hw','یادداشت من':'note'};
  for(const x of h){
    const paras=[];(x.text||'').split(/\n\s*\n/).forEach(b=>{b=b.trim();if(!b)return;const m=b.match(/^\[(\d[\d:]*)\]\s*(?:\[([^\]]+)\])?\s*([\s\S]*)$/);
      if(m){const pt=m[1].split(':').map(Number);const t=pt.reduce((a,v)=>a*60+v,0);paras.push({t,text:m[3].trim(),tag:tm[m[2]]||'',who:''})}
      else if(/^—.*—$/.test(b))paras.push({gap:b.replace(/^—\s*|\s*—$/g,'')});else paras.push({t:0,text:b,tag:'',who:''})});
    await DB.put('ses',{id:x.id,mode:'class',title:[x.course||'کلاس',x.topic].filter(Boolean).join('، '),folderId:'f0',start:x.start,dur:x.dur||0,lang:'fa-IR',people:[],agenda:[],paras,updated:Date.now()}).catch(()=>{});n++;
  }
  if(n)toast(fa(n)+' جلسه از کلاس‌نگار به گفته‌نگار منتقل شد.');
}

/* ---------- install, onboarding, boot ---------- */
let inst=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;$('btnInstall').classList.remove('hide')});
$('btnInstall').onclick=async()=>{if(!inst)return;inst.prompt();const r=await inst.userChoice;if(r.outcome==='accepted')toast('گفته‌نگار نصب شد؛ از صفحهٔ اصلی دستگاه بازش کنید.');$('btnInstall').classList.add('hide');inst=null};
addEventListener('appinstalled',()=>$('btnInstall').classList.add('hide'));

(async function boot(){
  if(inApp)$('inapp').classList.remove('hide');
  if(!SR){$('noSR').classList.remove('hide');$('btnRec').disabled=true}else if(window.isSecureContext===false){$('insecure').classList.remove('hide');$('btnRec').disabled=true}
  if(LS.get('gn_pin'))showLock();
  await loadFolders();renderSetup();renderLive();
  await migrate().catch(()=>{});
  await checkResume().catch(()=>{});
  route();draw();
  if(!LS.get('gn_seen')&&!LS.get('gn_running')){openD($('dWel'));$('dWel').addEventListener('close',()=>LS.set('gn_seen','1'),{once:true})}
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
})();
