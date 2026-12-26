import {config} from './config.js';
const V='https://www.gstatic.com/firebasejs/12.0.0/firebase-';
const $=i=>document.getElementById(i);
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
const [A,Au,F]=await Promise.all(['app','auth','firestore'].map(n=>import(V+n+'.js'))).catch(e=>{$('msg').textContent='Serve internet per il primo avvio.';throw e});
const app=A.initializeApp(config),auth=Au.getAuth(app);
const db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});

const ref=(k,id)=>F.doc(db,'azienda','dati',k,id);
const coll=k=>F.collection(db,'azienda','dati',k);
const num=n=>(+n||0).toLocaleString('it-IT',{maximumFractionDigits:2}),eur=n=>num(n)+' €';
const oggi=()=>new Date().toLocaleDateString('sv');
const day=s=>s?s.split('-').reverse().join('/'):'senza data';
const fail=()=>{$('msg').textContent='Operazione non riuscita: controlla connessione e regole Firebase.'};
const data={colture:[],vendite:[],prenotazioni:[],inventario:[]};
let user,me={},view='home',col=null,tab='vendite',subs=[],salutato=false;

const F_={
 colture:[['nome','Nome coltura','text',1],['icona','Icona (emoji)','text']],
 vendite:[['data','Data','date',1],['cliente','Cliente','text',1],['prodotto','Cosa ha comprato','text'],['qta','Quantità','number',1],['unita','Unità (kg, pz, cassette)','text'],['incasso','Incasso (€)','number',1]],
 prenotazioni:[['data','Scadenza consegna','date',1],['cliente','Cliente','text',1],['indirizzo','Indirizzo','text'],['prodotto','Cosa','text'],['qta','Quantità','number',1],['unita','Unità (kg, pz, cassette)','text']],
 inventario:[['nome','Articolo','text',1],['qta','Quantità','number',1],['unita','Unità','text']]};

const anima=f=>document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches?document.startViewTransition(f):f();
const vai=(v,c=col,t='vendite')=>anima(()=>{view=v;col=c;tab=t;$('menu').close();draw();scrollTo({top:0,behavior:'instant'})});
function btn(txt,fn,parent){const b=el('button',txt);b.type='button';b.onclick=fn;parent?.append(b);return b}
function item(a,b,c,fn){const d=el('div',null,'item'),t=el('div',a);t.append(el('small',b));d.append(t,el('span',c));if(fn){d.onclick=fn;d.tabIndex=0;d.onkeydown=e=>e.key==='Enter'&&fn()}$('list').append(d)}
const vuoto=t=>$('list').append(el('p',t));
const qta=r=>num(r.qta)+' '+(r.unita||'');
const nomeCol=id=>data.colture.find(c=>c.id===id)?.nome||'';
function calendario(){const d=new Date(),c=el('span',null,'cal');c.append(el('b',d.toLocaleDateString('it-IT',{month:'short'}).toUpperCase()),String(d.getDate()));return c}
function quando(s){const g=Math.round((new Date(s)-new Date(oggi()))/864e5);return g<0?'🔴 Scaduta':g===0?'🟠 Oggi':g===1?'🟡 Domani':`Tra ${g} giorni`}

function draw(){
 const L=$('list');L.textContent='';
 if(view==='coltura'&&!data.colture.some(c=>c.id===col))view='home';
 $('back').hidden=view==='home';$('gear').hidden=$('burger').hidden=!user;
 $('nav').hidden=view!=='coltura';$('add').hidden=view==='scadenze'||(view==='coltura'&&tab==='conti');
 $('title').textContent={home:'I miei campi',coltura:nomeCol(col),inventario:'Inventario',scadenze:'Prenotazioni in scadenza'}[view];
 if(!user){$('add').hidden=true;return}
 if(view==='home'){
  const g=el('div',null,'grid');
  data.colture.forEach(c=>{const t=btn('',()=>vai('coltura',c.id),g);t.className='tile';t.style.color='var(--tx)';t.append(el('i',c.icona||'🌱'),c.nome)});
  L.append(g);if(!data.colture.length)vuoto('Tocca Aggiungi per creare la prima coltura, per esempio 🥬 Radicchio.');return;
 }
 if(view==='inventario'){data.inventario.forEach(r=>item(r.nome,'',qta(r),()=>form('inventario',r)));if(!data.inventario.length)vuoto('Inventario vuoto.');return}
 if(view==='scadenze'){
  const p=[...data.prenotazioni].sort((a,b)=>a.data.localeCompare(b.data));
  p.forEach(r=>item(r.cliente,`${nomeCol(r.coltura)}, ${day(r.data)}, ${quando(r.data)}`,qta(r),()=>form('prenotazioni',r)));
  if(!p.length)vuoto('Nessuna prenotazione in attesa.');return;
 }
 [...$('nav').children].forEach(b=>b.setAttribute('aria-current',b.dataset.t===tab));
 $('cal').replaceChildren(calendario());
 const mie=k=>data[k].filter(r=>r.coltura===col),c=data.colture.find(x=>x.id===col);
 if(tab!=='conti'){
  const r=mie(tab).sort((a,b)=>b.data.localeCompare(a.data));
  r.forEach(x=>item(x.cliente,`${day(x.data)} ${x.prodotto||''}${tab==='prenotazioni'?', '+quando(x.data):''}`,tab==='vendite'?`${qta(x)}, ${eur(x.incasso)}`:qta(x),()=>form(tab,x)));
  if(!r.length)vuoto('Ancora niente. Tocca Aggiungi.');return;
 }
 const v=mie('vendite'),tot=v.reduce((s,x)=>s+(+x.incasso||0),0),spese=+c.spese||0,utile=Math.max(0,tot-spese);
 item('Totale incassato','',eur(tot));
 item('Spese','Tocca per cambiare',eur(spese),()=>form('spese',c));
 item('Ancora da recuperare','',eur(Math.max(0,spese-tot)));
 item('Utile netto','',eur(utile));item('Quota per socio','',eur(utile/2));
 L.append(el('h2','Per cliente'));
 const per=Map.groupBy?Map.groupBy(v,x=>x.cliente.trim().toLowerCase()):v.reduce((m,x)=>{const k=x.cliente.trim().toLowerCase();return m.set(k,[...(m.get(k)||[]),x])},new Map());
 per.forEach(a=>item(a[0].cliente,a.map(x=>`${day(x.data)}: ${qta(x)} ${x.prodotto||''}`).join('; '),eur(a.reduce((s,x)=>s+(+x.incasso||0),0))));
}

function apri(titolo){const b=$('box');b.textContent='';b.append(el('h2',titolo));if(!$('dlg').open)$('dlg').showModal();return b}
function campo(parent,lab,type,val){const l=el('label',lab),i=el('input');i.type=type;i.value=val??'';l.append(i);parent.append(l);return i}
function conferma(testo,fn,parent){const b=btn(testo,()=>{if(b.textContent===testo)b.textContent='Confermi? Tocca ancora';else fn()},parent);return b}

function form(k,r={}){
 const spese=k==='spese',campi=spese?[['spese','Spese (€)','number',1]]:F_[k];
 const b=apri(spese?'Spese':r.id?'Modifica':'Aggiungi'),f=el('form');b.append(f);
 const inputs=campi.map(([n,lab,type,req])=>{const i=campo(f,lab,type,r[n]??(type==='date'?oggi():''));i.name=n;i.required=!!req;if(type==='number'){i.step='any';i.min=0}return i});
 f.append(el('button','Salva'));
 f.onsubmit=e=>{e.preventDefault();
  const o={};inputs.forEach(i=>o[i.name]=i.type==='number'?+i.value:i.value.trim());
  if(spese)F.setDoc(ref('colture',r.id),o,{merge:true}).catch(fail);
  else{if(k==='vendite'||k==='prenotazioni')o.coltura=r.coltura||col;F.setDoc(r.id?ref(k,r.id):F.doc(coll(k)),o,{merge:true}).catch(fail)}
  $('dlg').close();
 };
 if(k==='prenotazioni'&&r.id)btn('✅ Consegnata: passa a vendita',()=>{const x=prompt('Incasso in €');if(x===null)return;const n=+x.replace(',','.');if(Number.isNaN(n))return alert('Scrivi solo un numero');const {id,indirizzo,...v}=r,w=F.writeBatch(db);w.set(F.doc(coll('vendite')),{...v,data:oggi(),incasso:n});w.delete(ref(k,id));w.commit().catch(fail);$('dlg').close()},b);
 if(r.id&&!spese)conferma('Elimina',()=>{F.deleteDoc(ref(k,r.id)).catch(fail);$('dlg').close()},b);
 btn('Annulla',()=>$('dlg').close(),b);
}

const COLORI={Orto:'#2f6b3f',Radicchio:'#7b2350',Vigna:'#4b3f8f',Grano:'#8a6512',Terra:'#8b4a2b'};
function tema(){
 const p=COLORI[me.tema]||COLORI.Orto;
 document.documentElement.style.setProperty('--p',p);
 document.documentElement.toggleAttribute('data-scuro',!!me.scuro);
 document.querySelector('[name=theme-color]').content=p;
}
const salva=o=>{Object.assign(me,o);tema();F.setDoc(F.doc(db,'utenti',user.uid),o,{merge:true}).catch(fail)};

function impostazioni(){
 const b=apri('Impostazioni');
 const img=el('img',null,'foto');img.alt='Foto profilo';img.src=me.foto||'icon-192.png';b.append(img);
 const file=campo(b,'Cambia foto','file');file.accept='image/*';
 file.onchange=async()=>{const m=await createImageBitmap(file.files[0]),s=Math.min(m.width,m.height),c=el('canvas');c.width=c.height=160;c.getContext('2d').drawImage(m,(m.width-s)/2,(m.height-s)/2,s,s,0,0,160,160);salva({foto:c.toDataURL('image/jpeg',.8)});img.src=me.foto};
 const nome=campo(b,'Il tuo nome','text',me.nome);nome.onchange=()=>salva({nome:nome.value.trim()});
 b.append(el('p','Email: '+user.email));
 btn(me.scuro?'☀️ Modalità chiara':'🌙 Modalità scura',()=>{salva({scuro:!me.scuro});impostazioni()},b);
 b.append(el('h2','Colore'));const pal=el('div',null,'pal');b.append(pal);
 for(const [n,c] of Object.entries(COLORI)){const x=btn(me.tema===n?'✓':'',()=>{salva({tema:n});impostazioni()},pal);x.style.background=c;x.title=n;x.ariaLabel=n}
 btn('Esci dall’account',()=>{$('dlg').close();Au.signOut(auth)},b);
 btn('Chiudi',()=>$('dlg').close(),b);
}
function saluta(){
 salutato=true;const s=$('ciao');s.querySelector('h2').textContent='Ciao'+(me.nome?' '+me.nome:'');s.hidden=false;
 s.onclick=()=>{s.classList.add('via');setTimeout(()=>s.hidden=true,600)};
}

for(const [t,ic,n] of [['vendite','🛒','Vendite'],['prenotazioni','','Prenotazioni'],['conti','💶','Contabilità']]){
 const b=btn('',()=>vai('coltura',col,t),$('nav')),i=el('i',ic);if(t==='prenotazioni')i.id='cal';b.dataset.t=t;b.append(i,n);
}
const M=$('menu');
[['🌱 Colture','home'],['📦 Inventario','inventario'],['⏰ Scadenze','scadenze']].forEach(([n,v])=>btn(n,()=>vai(v),M));
btn('Chiudi',()=>M.close(),M);
M.onclick=e=>{if(e.target===M)M.close()};
$('burger').onclick=()=>M.showModal();
$('gear').onclick=impostazioni;
$('back').onclick=()=>vai('home');
$('add').onclick=()=>form(view==='home'?'colture':view==='coltura'?tab:'inventario');
// Modifica o elimina coltura: tocca il titolo
$('title').onclick=()=>{
 if(view!=='coltura')return;const c=data.colture.find(x=>x.id===col);form('colture',c);
 // l'eliminazione cancella anche vendite e prenotazioni collegate
 const del=[...$('box').querySelectorAll(':scope>button')].find(b=>b.textContent==='Elimina');
 let si=false;del.onclick=()=>{if(!si){si=true;del.textContent='Elimina coltura e tutti i suoi dati?';return}
  const w=F.writeBatch(db);for(const k of ['vendite','prenotazioni'])data[k].filter(r=>r.coltura===c.id).forEach(r=>w.delete(ref(k,r.id)));w.delete(ref('colture',c.id));w.commit().catch(fail);$('dlg').close()};
};
$('login').onsubmit=async e=>{e.preventDefault();try{await Au.signInWithEmailAndPassword(auth,$('em').value,$('pw').value);$('pw').value=''}catch{$('msg').textContent='Email o password errate.'}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&user)draw()});

Au.onAuthStateChanged(auth,u=>{
 subs.forEach(s=>s());subs=[];user=u;view='home';salutato=false;me={};tema();$('msg').textContent='';$('login').hidden=!!u;draw();
 if(!u)return;
 subs.push(F.onSnapshot(F.doc(db,'utenti',u.uid),d=>{me=d.data()||{};tema();if(!salutato)saluta()},fail));
 for(const k in data)subs.push(F.onSnapshot(coll(k),s=>{data[k]=s.docs.map(d=>({...d.data(),id:d.id}));draw()},fail));
});
