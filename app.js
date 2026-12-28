{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const r2=n=>Math.round((n+Number.EPSILON)*100)/100,num=v=>{const n=parseFloat(String(v??'').replace(/[^0-9.\-]/g,''));return isFinite(n)?n:0};
const nf=new Intl.NumberFormat('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2}),m$=n=>{n=r2(n);return(n<0?'−$':'$')+nf.format(Math.abs(n))};
const p2=n=>String(n).padStart(2,'0'),today=()=>{const d=new Date;return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const MN='January,February,March,April,May,June,July,August,September,October,November,December'.split(',');
const dd=s=>{const[y,m,d]=(s||'').split('-');return d?+d+' '+MN[m-1].slice(0,3)+' '+y:''},ms=s=>{const[y,m,d]=s.split('-');return Date.UTC(y,m-1,d)},days=(a,b)=>a&&b?Math.max(0,Math.round((ms(b)-ms(a))/864e5)):0;
const fy=s=>{const[y,m]=s.split('-');return m>='07'?+y:y-1},sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const CAT=['Tops','Bottoms','Dresses','Jackets','Knitwear','Activewear','Shoes','Bags','Accessories','Other'],BC=['Stock','Postage','Packaging','Promotion','Supplies','Equipment','Travel','Other'];
const PF=[{n:'Depop',pct:2.6,fix:.3,boost:8}];
let items=[],costs=[],set={},setOK=false,got={},tab='home',per='m'+today().slice(0,7),sf='stock',show=60,mode='goal',sheet=null,db=null,meta={},setDirty=false;
const plats=()=>set.platforms?.length?set.platforms:PF,plat=n=>plats().find(p=>p.n===n)||plats()[0];

/* one sale: postage on a platform label passes straight through to the carrier */
const calc=s=>{const p=num(s.price),q=num(s.post),rev=p+(s.label?0:q);
 let fee=p+q>0?r2((p+q)*num(s.pct)/100+num(s.fix)):0,boost=s.boosted?r2((s.label?p:p+q)*num(s.boost)/100):0;
 if(s.actual!==''&&s.actual!=null){fee=num(s.actual);boost=0}
 const net=r2(rev-fee-boost-num(s.postPaid));return{rev,fee,boost,ship:num(s.postPaid),net}};
const inP=(d,k=per)=>!!d&&(k==='all'||(k[0]==='m'?d.slice(0,7)===k.slice(1):fy(d)===+k.slice(1)));
const pname=k=>k==='all'?'all time':k[0]==='m'?MN[+k.slice(6)-1]+' '+k.slice(1,5):k.slice(1)+'–'+String(+k.slice(1)+1).slice(2)+' financial year';
const tot=k=>{const so=items.filter(i=>i.status==='sold'&&inP(i.sale?.date,k)),go=items.filter(i=>i.status==='gone'&&inP(i.gone,k)),ex=costs.filter(c=>inP(c.date,k)),c=so.map(i=>calc(i.sale));
 const t={n:so.length,so,rev:sum(c,x=>x.rev),fees:sum(c,x=>x.fee+x.boost),ship:sum(c,x=>x.ship),cogs:sum(so,i=>num(i.cost))+sum(go,i=>num(i.cost)),ex:sum(ex,x=>num(x.amt)),bought:sum(items.filter(i=>inP(i.bought,k)),i=>num(i.cost)),by:{}};
 t.profit=r2(t.rev-t.fees-t.ship-t.cogs-t.ex);BC.forEach(b=>t.by[b]=sum(ex.filter(x=>x.cat===b),x=>num(x.amt)));t.by.Stock+=t.bought;t.by.Postage+=t.ship;return t};

const drawPer=()=>{const cur=today(),ds=[cur,...items.flatMap(i=>[i.bought,i.sale?.date,i.gone]),...costs.map(c=>c.date)].filter(Boolean);if(per!=='all')ds.push(per[0]==='m'?per.slice(1)+'-01':per.slice(1)+'-07-01');
 const M=[...new Set(ds.map(d=>'m'+d.slice(0,7)))].sort().reverse(),Y=[...new Set(ds.map(d=>'y'+fy(d)))].sort().reverse();
 $('per').innerHTML=[...M,...Y,'all'].map(k=>`<option value="${esc(k)}">${esc(k==='all'?'All time':k[0]==='y'?'Year '+pname(k).slice(0,7):pname(k))}</option>`).join('');$('per').value=per;
 const x=$('xy').value;$('xy').innerHTML=Y.map(k=>`<option value="${esc(k)}">July ${+k.slice(1)} to June ${+k.slice(1)+1}</option>`).join('');if(Y.includes(x))$('xy').value=x};

const home=()=>{const t=tot(per),any=got.items||got.costs,mx=Math.max(t.rev,t.cogs,t.fees,t.ship,t.ex,1);
 $('pl').textContent='Profit, '+pname(per);$('pv').textContent=m$(t.profit);$('pv').className='num big'+(t.profit<0?' red':'')+(m$(t.profit).length>8?' long':'');
 const g=num(set.goal);$('ps').textContent=!any?'Loading your records':per[0]==='m'&&g?(t.profit>=g?'You passed your '+m$(g)+' goal':m$(g-t.profit)+' to go to your '+m$(g)+' goal'):t.n+(t.n===1?' item':' items')+' sold';
 $('pb').innerHTML=[['Sales',t.rev,'y'],['Item cost',t.cogs],['Fees',t.fees],['Postage',t.ship],['Other costs',t.ex]].map(([l,v,c],i)=>`<span>${l}</span><div class="bar"><i class="${c||''}" style="width:${v/mx*100}%"></i></div><span class="num">${i&&v?'−':''}${m$(v)}</span>`).join('');
 $('start').hidden=!(got.items&&got.costs)||items.length+costs.length>0;
 const k=per==='all'?0:per[0]==='y'?12:1,B=set.budgets||{},tb=sum(BC,b=>num(B[b]))*k,sp=sum(BC.filter(b=>num(B[b])),b=>t.by[b]);
 $('bh').textContent=tb?(sp>tb?m$(sp-tb)+' over budget':m$(tb-sp)+' left to spend'):'Spending';
 $('bn').textContent=tb?`${m$(sp)} spent of ${m$(tb)}${k===12?', twelve months of your budget':''}`:k?'No budget set yet. Tap Edit to add monthly limits.':'Budgets apply to a month or a year.';
 const rows=BC.filter(b=>num(B[b])*k||t.by[b]),bm=Math.max(...rows.map(b=>t.by[b]),1);
 $('bl').innerHTML=rows.map(b=>{const l=num(B[b])*k,s=t.by[b],o=l&&s>l;return`<div><div class="row"><b>${b}</b><span class="${o?'red':''}">${l?(o?m$(s-l)+' over':m$(l-s)+' left of '+m$(l)):m$(s)+' spent'}</span></div><div class="bar"><i class="${o?'r':'y'}" style="width:${Math.min(100,s/(l||bm)*100)}%"></i></div></div>`}).join('');
 const a=tot('all'),st=items.filter(i=>i.status==='stock');$('cash').textContent=m$(num(set.start)+a.rev-a.fees-a.ship-a.ex-sum(items,i=>num(i.cost)));$('cash').className='num'+($('cash').textContent[0]==='−'?' red':'');
 $('tied').textContent=m$(sum(st,i=>num(i.cost)));$('tiedn').textContent=`Tied up in ${st.length} unsold item${st.length===1?'':'s'}`;$('ask').textContent=m$(sum(st,i=>num(i.ask)));
 const n=new Date,L=[5,4,3,2,1,0].map(x=>{const d=new Date(n.getFullYear(),n.getMonth()-x,1);return{l:MN[d.getMonth()].slice(0,3),v:tot('m'+d.getFullYear()+'-'+p2(d.getMonth()+1)).profit}}),mm=Math.max(...L.map(x=>Math.abs(x.v)),1);
 $('mo').innerHTML=L.map(x=>`<div><div class="cl"><i class="${x.v<0?'n':''}" style="height:${Math.abs(x.v)/mm*100}%"></i></div><b class="num${x.v<0?' red':''}">${(x.v<0?'−$':'$')+Math.round(Math.abs(x.v)).toLocaleString('en-AU')}</b><br><span class="mut">${x.l}</span></div>`).join('');
 const by={};t.so.forEach(i=>{const c=by[i.cat||'Other']??={n:0,p:0,d:0};c.n++;c.p+=calc(i.sale).net-num(i.cost);c.d+=days(i.bought,i.sale.date)});const E=Object.entries(by).sort((a,b)=>b[1].p-a[1].p),em=Math.max(...E.map(e=>Math.abs(e[1].p)),1);
 $('best').hidden=!E.length;$('bestl').innerHTML=E.map(([c,x])=>`<div><div class="row"><b>${esc(c)}</b><span class="${x.p<0?'red':''}">${m$(x.p)}</span></div><div class="bar"><i class="${x.p<0?'r':'y'}" style="width:${Math.abs(x.p)/em*100}%"></i></div><span class="mut">${x.n} sold, about ${Math.round(x.d/x.n)} days to sell</span></div>`).join('')};

const pro=i=>i.status==='sold'?r2(calc(i.sale).net-num(i.cost)):r2(num(i.ask)-num(i.cost)),when=i=>(i.status==='sold'?i.sale.date:i.status==='gone'?i.gone:i.bought)||'';
const stock=()=>{const q=$('q').value.trim().toLowerCase(),o=$('so').value;let L=items.filter(i=>i.status===sf&&(!q||[i.name,i.cat,i.size,i.src,i.note,i.sale?.on].join(' ').toLowerCase().includes(q)));
 const v=i=>i.status==='sold'?num(i.sale.price):num(i.ask)||num(i.cost);L.sort((a,b)=>o==='old'?when(a).localeCompare(when(b)):o==='val'?v(b)-v(a):o==='pro'?pro(b)-pro(a):when(b).localeCompare(when(a))||(b.at||0)-(a.at||0));
 $('sn').textContent=`${L.length} item${L.length===1?'':'s'}, ${sf==='sold'?m$(sum(L,pro))+' profit':m$(sum(L,i=>num(i.cost)))+' cost'}`;
 document.querySelectorAll('#sf button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===sf));
 $('sl').innerHTML=L.slice(0,show).map(i=>{const sub=[i.size&&'Size '+i.size,i.cat,sf==='sold'?i.sale.on+', '+dd(i.sale.date):sf==='gone'?dd(i.gone):days(i.bought,today())+' days in stock'].filter(Boolean).join(' · ');
  return`<div class="li"><button class="op" data-id="${esc(i.id)}"><span><b>${esc(i.name)}</b><small>${esc(sub)}</small></span><span class="amt">${sf==='sold'?`<b class="${pro(i)<0?'red':''}">${pro(i)<0?'':'+'}${m$(pro(i))}</b><small>sold ${m$(num(i.sale.price))}</small>`:sf==='gone'?`<b class="red">${m$(-num(i.cost))}</b>`:`<b>${num(i.ask)?m$(num(i.ask)):'No price'}</b><small>cost ${m$(num(i.cost))}</small>`}</span></button>${sf==='stock'?`<button class="sold" data-sell="${esc(i.id)}" aria-label="Mark ${esc(i.name)} as sold">Sold</button>`:''}</div>`}).join('')+(L.length>show?'<p class="none"><button id="more">Show more</button></p>':'')||`<p class="none">${q?'Nothing matches that search.':sf==='stock'?'No stock yet. Add an item to start tracking what it cost you.':sf==='sold'?'No sales yet. Tap Sold beside an item when it sells.':'Items you donate, lose or bin show up here as a loss.'}</p>`};

const drawCosts=()=>{const L=costs.filter(c=>inP(c.date)).sort((a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0));$('cn').textContent=`${m$(sum(L,c=>num(c.amt)))} in ${pname(per)}`;
 $('cl').innerHTML=L.map(c=>`<div class="li"><button class="op" data-cost="${esc(c.id)}"><span><b>${esc(c.what||c.cat)}</b><small>${esc(c.cat)} · ${dd(c.date)}</small></span><span class="amt"><b>${m$(num(c.amt))}</b></span></button></div>`).join('')||'<p class="none">No costs logged for this period.</p>'};

/* form pieces */
const F=(id,l,v='',o={})=>`<label for="${id}">${l}<input id="${id}" value="${esc(v)}" ${o.a||''} ${o.t==='date'?'type="date"':o.txt?'type="text" autocomplete="off"':'inputmode="decimal" autocomplete="off" placeholder="0.00"'}>${o.h?`<span class="h">${o.h}</span>`:''}</label>`;
const S=(id,l,L,v)=>`<label for="${id}">${l}<select id="${id}">${L.map(x=>{const[a,b]=Array.isArray(x)?x:[x,x];return`<option value="${esc(a)}"${a===v?' selected':''}>${esc(b)}</option>`}).join('')}</select></label>`;
const C=(id,l,on)=>`<label class="ck" for="${id}"><input type="checkbox" id="${id}"${on?' checked':''}>${l}</label>`;
const vals=el=>Object.fromEntries([...el.querySelectorAll('input[id],select[id],textarea[id]')].map(e=>[e.id,e.type==='checkbox'?e.checked:e.value])),fill=v=>Object.entries(v||{}).forEach(([k,x])=>{const e=$(k);if(e)e.type==='checkbox'?e.checked=x:e.value=x});
const pn=()=>plats().map(p=>p.n);

const platFields=(p,s={})=>S(p+'on','Sold on',s.on&&!pn().includes(s.on)?[s.on,...pn()]:pn(),s.on||pn()[0])+`<div class="pair">${F(p+'post','Postage buyer pays',s.post)}${F(p+'paid','Postage you pay',s.postPaid)}</div>`+C(p+'label',"The buyer’s postage pays for a platform label",s.label??true)+C(p+'boosted','Boosted listing',s.boosted);
const readPlat=(p,old)=>{const on=$(p+'on').value,k=old&&old.on===on?old:plat(on);return{on,pct:num(k.pct),fix:num(k.fix),boost:num(k.boost),post:num($(p+'post').value),postPaid:num($(p+'paid').value),label:$(p+'label').checked,boosted:$(p+'boosted').checked}};

const open=(kind,id,pre)=>{const it=items.find(i=>i.id===id),co=costs.find(c=>c.id===id);let h='',b='',x='';sheet={kind,id:id||null,touched:{}};
 if(kind==='item'){const i=it||pre||{};h=it?'Edit item':'Add item';
  b=F('iname','Item',i.name,{txt:1,a:'maxlength="120" placeholder="Levi’s 501 jeans"'})+`<div class="pair">${S('icat','Category',CAT,i.cat||'Tops')}${F('isize','Size',i.size,{txt:1,a:'maxlength="20"'})}</div><div class="pair">${F('icost',it?'What you paid':'What you paid, each',i.cost)}${F('iask','Asking price',i.ask)}</div><div class="pair">${F('ibought','Date bought',i.bought||today(),{t:'date'})}${it?F('isrc','Bought from',i.src,{txt:1}):F('iqty','How many',1,{a:'inputmode="numeric"'})}</div>${it?'':F('isrc','Bought from',i.src,{txt:1,a:'placeholder="Op shop, supplier, own wardrobe"'})}`+F('inote','Notes',i.note,{txt:1});
  if(it)x=(it.status==='stock'?'<button type="button" data-x="sell">Mark as sold</button><button type="button" data-x="gone">Write off</button>':it.status==='gone'?'<button type="button" data-x="back">Put back in stock</button>':'')+'<button type="button" class="bad" data-x="del">Delete</button>'}
 if(kind==='sale'){const s=it?.sale||{},st=items.filter(i=>i.status==='stock').sort((a,b)=>a.name.localeCompare(b.name));h=it?(it.sale?'Sale: ':'Sell ')+it.name:'Log a sale';
  b=(it?'':S('spick','Item',[['','Not in my stock list'],...st.map(i=>[i.id,i.name+(i.size?' ('+i.size+')':'')])],st[0]?.id||'')+`<div class="pair" id="snew">${F('sname','Item name','',{txt:1,a:'maxlength="120"'})}${F('scost','What you paid')}</div>`)
  +`<div class="pair">${F('sprice','Sold for',s.price??(it?.ask||''))}${F('sdate','Date sold',s.date||today(),{t:'date'})}</div>`+platFields('s',s)+F('sactual','Actual fees, if you know them',s.actual??'',{h:'Leave empty to use the rates in Setup.',a:'placeholder="Worked out for you"'})+'<div class="pv" id="spv"></div>';
  if(it?.sale)x='<button type="button" data-x="edit">Item details</button><button type="button" data-x="back">Returned, back to stock</button>'}
 if(kind==='cost'){const c=co||{};h=co?'Edit cost':'Add cost';b=`<div class="pair">${F('camt','Amount',c.amt)}${S('ccat','Category',BC.slice(1),c.cat||'Packaging')}</div>`+F('cwhat','What was it?',c.what,{txt:1,a:'maxlength="120" placeholder="Mailing bags"'})+F('cdate','Date',c.date||today(),{t:'date'});
  if(co)x='<button type="button" data-x="again">Log again today</button><button type="button" class="bad" data-x="delc">Delete</button>'}
 $('df').innerHTML=`<div class="row"><h2 id="dh" style="overflow-wrap:anywhere">${esc(h)}</h2><button type="button" data-x="close">Close</button></div><div class="f">${b}<p id="derr" class="red" role="alert" hidden></p><button class="go">Save</button>${x?`<div class="row wrap" style="justify-content:flex-start">${x}</div>`:''}</div>`;
 if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0;if(kind==='sale')pickSale(!it);sheetPrev()};
const pickSale=f=>{const p=$('spick');if(!p)return;const i=items.find(x=>x.id===p.value);$('snew').hidden=!!i;if(f)$('sprice').value=i?.ask||''};
const saleOf=()=>({...readPlat('s',items.find(i=>i.id===sheet.id)?.sale),price:num($('sprice').value),actual:$('sactual').value.trim()===''?null:num($('sactual').value),date:$('sdate').value||today()});
const sheetPrev=()=>{if(sheet?.kind!=='sale')return;const s=saleOf(),c=calc(s),i=items.find(x=>x.id===(sheet.id||$('spick')?.value)),cost=i?num(i.cost):num($('scost')?.value),p=r2(c.net-cost);
 $('spv').innerHTML=`<dl><dt>Fees${s.boosted&&s.actual==null?' and boosting':''}</dt><dd>${m$(-(c.fee+c.boost))}</dd><dt>You receive</dt><dd>${m$(c.net)}</dd><dt>Item cost</dt><dd>${m$(-cost)}</dd><dt><b>${p<0?'Loss':'Profit'}</b></dt><dd>${m$(p)}</dd></dl>`};

/* saving */
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let tm;const toast=(t,l,fn)=>{clearTimeout(tm);$('tt').textContent=t;$('tb').hidden=!fn;$('tb').textContent=l||'Undo';$('tb').onclick=()=>{$('toast').hidden=true;fn?.()};($('dlg').open?$('dlg'):document.body).append($('toast'));$('toast').hidden=false;tm=setTimeout(()=>$('toast').hidden=true,fn?8000:4000)};
/* Everything is kept in IndexedDB on this device. One call is one transaction: all of it saves, or none. */
const ST=['items','costs','settings','meta'];
const openDB=()=>new Promise((ok,no)=>{const r=indexedDB.open('shop-budget',1);r.onupgradeneeded=()=>ST.forEach(s=>r.result.objectStoreNames.contains(s)||r.result.createObjectStore(s));r.onsuccess=()=>{r.result.onclose=()=>db=null;r.result.onversionchange=()=>{r.result.close();db=null};ok(r.result)};r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blocked'))});
const readAll=async()=>{db??=await openDB();const t=db.transaction(ST),o={};await Promise.all(ST.map(s=>new Promise((ok,no)=>{const m={},c=t.objectStore(s).openCursor();c.onsuccess=()=>{const x=c.result;if(x){m[x.key]=x.value;x.continue()}else{o[s]=m;ok()}};c.onerror=()=>no(c.error)})));return o};
const refresh=async()=>{const o=await readAll();items=Object.entries(o.items).map(([id,v])=>({...v,id}));costs=Object.entries(o.costs).map(([id,v])=>({...v,id}));set=o.settings.main||{};meta=o.meta.main||{};setOK=true;got={items:1,costs:1};note('');if(tab==='setup'&&!setDirty)drawSetup();draw()};
const write=async(jobs,wipe,nm)=>{db??=await openDB();const m=nm||{...meta,edits:(meta.edits||0)+1};await new Promise((ok,no)=>{const t=db.transaction(ST,'readwrite');t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error||new Error('aborted'));try{if(wipe)['items','costs','settings'].forEach(s=>t.objectStore(s).clear());for(const[s,k,d]of jobs){if(d){const{id,...v}=JSON.parse(JSON.stringify(d));t.objectStore(s).put(v,k)}else t.objectStore(s).delete(k)}t.objectStore('meta').put(m,'main')}catch(e){t.abort();no(e)}});meta=m;bc?.postMessage(1);await refresh()};
const bc=self.BroadcastChannel?new BroadcastChannel('shop-budget'):null;if(bc)bc.onmessage=()=>refresh().catch(()=>{});
const failed=(e,again)=>toast(e?.name==='QuotaExceededError'?'This device is out of space, so that didn’t save.':'That didn’t save.','Try again',again);
const run=async jobs=>{try{await write(jobs);return true}catch(e){return e}};
let busy=false;const change=async(msg,jobs,undo)=>{if(busy)return false;busy=true;const r=await run(jobs);busy=false;if(r!==true){failed(r,()=>change(msg,jobs,undo));return false}const un=async()=>{const u=await run(undo);if(u!==true)failed(u,un)};toast(msg,'Undo',undo&&un);return true};
const err=t=>{$('derr').textContent=t;$('derr').hidden=false;$('derr').scrollIntoView({block:'center'})},shut=()=>{sheet=null;$('dlg').close()};
const dateOf=id=>sheet.touched[id]||sheet.id&&$(id).value?$(id).value||today():today();

$('df').addEventListener('submit',async e=>{e.preventDefault();const k=sheet.kind,old=items.find(i=>i.id===sheet.id);let ok;
 if(k==='item'){const n=$('iname').value.trim();if(!n)return err('Give the item a name so you can find it later.');
  const d={status:'stock',at:Date.now(),...old,name:n,cat:$('icat').value,size:$('isize').value.trim(),cost:num($('icost').value),ask:num($('iask').value),bought:dateOf('ibought'),src:$('isrc').value.trim(),note:$('inote').value.trim()};
  if(old)ok=await change('Item saved',[['items',old.id,d]],[['items',old.id,old]]);
  else{const q=Math.max(1,Math.round(num($('iqty').value)||1));if(q>50)return err('Add up to 50 at a time.');const ids=Array.from({length:q},newId);ok=await change(q>1?q+' items added':'Item added',ids.map(i=>['items',i,d]),ids.map(i=>['items',i,null]))}}
 if(k==='sale'){let i=old||items.find(x=>x.id===$('spick')?.value),isNew=!i;if(num($('sprice').value)<=0)return err('Enter what it sold for.');const s=saleOf();s.date=dateOf('sdate');
  if(isNew){const n=$('sname').value.trim();if(!n)return err('Enter the item name, or choose one from your stock.');i={id:newId(),name:n,cost:num($('scost').value),cat:'Other',bought:s.date,ask:s.price,at:Date.now()}}
  const p=r2(calc(s).net-num(i.cost));ok=await change(`Sale saved, ${m$(p)} ${p<0?'loss':'profit'}`.replace('−',p<0?'':'−'),[['items',i.id,{...i,status:'sold',sale:s}]],[['items',i.id,isNew?null:i]])}
 if(k==='cost'){const a=num($('camt').value);if(a<=0)return err('Enter the amount you spent.');const o=costs.find(c=>c.id===sheet.id),id=o?.id||newId();ok=await change('Cost saved',[['costs',id,{at:Date.now(),...o,amt:a,cat:$('ccat').value,what:$('cwhat').value.trim(),date:dateOf('cdate')}]],[['costs',id,o||null]])}
 if(ok)shut()});
$('df').addEventListener('input',e=>{if(sheet)sheet.touched[e.target.id]=1;if(e.target.id==='spick')pickSale(true);sheetPrev()});
$('df').addEventListener('click',async e=>{const x=e.target.closest('[data-x]')?.dataset.x;if(!x)return;const id=sheet.id,i=items.find(y=>y.id===id),c=costs.find(y=>y.id===id);
 if(x==='close')return shut();if(x==='sell')return open('sale',id);if(x==='edit')return open('item',id);let ok;
 if(x==='del')ok=await change('Item deleted',[['items',id,null]],[['items',id,i]]);
 if(x==='gone')ok=await change('Written off as a loss',[['items',id,{...i,status:'gone',gone:today()}]],[['items',id,i]]);
 if(x==='back'){const{sale,gone,...r}=i;ok=await change('Back in stock',[['items',id,{...r,status:'stock'}]],[['items',id,i]])}
 if(x==='delc')ok=await change('Cost deleted',[['costs',id,null]],[['costs',id,c]]);
 if(x==='again'){const n=newId();ok=await change('Logged again for today',[['costs',n,{...c,date:today(),at:Date.now()}]],[['costs',n,null]])}
 if(ok)shut()});
$('dlg').addEventListener('close',()=>{document.body.append($('toast'));if(!$('dlg').open)sheet=null});

/* price calculator */
const drawPrice=()=>{let v=vals($('pf'));if(!Object.keys(v).length)try{const o=JSON.parse(localStorage.getItem('calc')||'{}');v=o.v||{};mode=o.m||mode}catch{}
 $('pf').innerHTML=`<div class="pair">${F('kcost','Item cost','8.00')}${F('kpack','Packaging and extras','1.00')}</div><div id="kg">${F('ktarget','Profit you want','15.00')}</div><div id="kt">${F('kprice','Price to test','30.00')}</div>`+platFields('k',{post:'10.00'})+F('koffer','Room for offers, %','10',{h:'Adds to the listing price so you can accept a lower offer.'});
 if(v.kon&&!pn().includes(v.kon))delete v.kon;fill(v);doPrice()};
let kp=0;const doPrice=()=>{if(!$('kcost'))return;document.querySelectorAll('#pm button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode));const g=mode==='goal';$('kg').hidden=!g;$('kt').hidden=g;
 const s=readPlat('k'),r=s.pct/100,b=s.boosted?s.boost/100:0,P=s.post,L=s.label,cst=num($('kcost').value)+num($('kpack').value);
 let p=num($('kprice').value);if(g)p=Math.max(0,Math.ceil(((num($('ktarget').value)+cst+s.postPaid+s.fix+r*P-(L?0:P)+(L?0:b*P))/Math.max(.01,1-r-b))*100-1e-6)/100);
 const c=calc({...s,price:p}),pr=r2(c.net-cst),of=Math.min(90,Math.max(0,num($('koffer').value)));kp=of&&g?Math.ceil(p/(1-of/100)):p;
 $('oh').textContent=g?'Sell it for at least':pr<0?'You would lose':'You would make';$('ov').textContent=m$(g?p:Math.abs(pr));$('oo').textContent=g?(of?`List it at ${m$(kp)} to leave ${of}% for offers`:''):of?`Lowest offer at ${of}% off is ${m$(p*(1-of/100))}, which makes ${m$(calc({...s,price:r2(p*(1-of/100))}).net-cst)}`:'';
 $('od').innerHTML=[['Platform fee',m$(-c.fee)],...(c.boost?[['Boosting',m$(-c.boost)]]:[]),['You receive',m$(c.net)],['Item, packaging',m$(-cst)],['Profit',m$(pr)],['Margin',(p?Math.round(pr/p*100):0)+'%']].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
 try{localStorage.setItem('calc',JSON.stringify({v:vals($('pf')),m:mode}))}catch{}};
$('pf').addEventListener('input',doPrice);$('pm').addEventListener('click',e=>{const m=e.target.dataset.m;if(m){mode=m;doPrice()}});
$('padd').onclick=()=>open('item',null,{cost:$('kcost').value,ask:nf.format(kp).replace(/,/g,'')});

/* setup */
const prow=(p,i)=>`<div class="pl">${[['n',p.n,'Platform'],['pct',p.pct,'Fee percent'],['fix',p.fix,'Fixed fee in dollars'],['boost',p.boost,'Boost percent']].map(([k,v,l],j)=>`<input id="p${i}${k}" value="${esc(v)}" aria-label="${l}" ${j?'inputmode="decimal"':'maxlength="30"'}>`).join('')}<button type="button" data-rm="${i}" aria-label="Remove ${esc(p.n)}">✕</button></div>`;
let PL=[];const readPL=()=>PL.map((p,i)=>({n:$(`p${i}n`).value.trim(),pct:num($(`p${i}pct`).value),fix:num($(`p${i}fix`).value),boost:num($(`p${i}boost`).value)}));
const drawPL=()=>$('pls').innerHTML='<div class="pl"><span>Name</span><span>Fee %</span><span>Plus $</span><span>Boost %</span><span></span></div>'+PL.map(prow).join('');
const drawSetup=()=>{const B=set.budgets||{};PL=plats().map(p=>({...p}));$('sform').innerHTML=F('xshop','Shop name',set.shop||'',{txt:1,a:'maxlength="40" placeholder="My shop"'})+`<div class="pair">${F('xstart','Starting cash',set.start||'')}${F('xgoal','Monthly profit goal',set.goal||'')}</div><h2 style="margin-top:12px">Monthly budget</h2><div class="pair">${BC.map((b,i)=>F('b'+i,b,B[b]||'')).join('')}</div><p class="mut" id="bsum"></p><h2 style="margin-top:12px">Selling fees</h2><p class="mut">Depop is set to its Australian rates from late 2026. Check these against the app now and then. Changing them leaves past sales as they were.</p><div id="pls" class="f" style="gap:8px"></div><button type="button" id="padd2">Add a platform</button><button class="go" id="xsave">Save setup</button>`;drawPL();bsum();setDirty=false};
const bsum=()=>$('bsum').textContent='Adds up to '+m$(sum(BC,(b)=>num($('b'+BC.indexOf(b)).value)))+' a month';
$('sform').addEventListener('input',()=>{setDirty=true;bsum()});
$('sform').addEventListener('click',e=>{const r=e.target.closest('[data-rm]');if(r||e.target.id==='padd2'){PL=readPL();if(r){if(PL.length>1)PL.splice(+r.dataset.rm,1)}else PL.push({n:'',pct:0,fix:0,boost:0});drawPL();setDirty=true;if(!r)$(`p${PL.length-1}n`).focus()}});
$('sform').addEventListener('submit',async e=>{e.preventDefault();if(!setOK)return toast('Your records are still loading. Try again in a moment.');const old=set,d={shop:$('xshop').value.trim(),start:num($('xstart').value),goal:num($('xgoal').value),budgets:Object.fromEntries(BC.map((b,i)=>[b,num($('b'+i).value)])),platforms:readPL().filter(p=>p.n)};if(!d.platforms.length)d.platforms=PF;
 if(await change('Setup saved',[['settings','main',d]],[['settings','main',Object.keys(old).length?old:null]])){setDirty=false;go('home')}});

/* export */
const csv=()=>{const k=$('xy').value||'y'+fy(today()),q=v=>{v=String(v??'');if(/^[=+@]/.test(v))v="'"+v;return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},R=[];
 items.forEach(i=>{if(inP(i.bought,k))R.push([i.bought,'Stock bought',i.name,i.cat,i.src,'',num(i.cost)]);if(i.status==='sold'&&inP(i.sale.date,k)){const c=calc(i.sale);R.push([i.sale.date,'Sale',i.name,i.cat,i.sale.on,c.rev,'',r2(c.fee+c.boost),c.ship,num(i.cost),r2(c.net-num(i.cost))])}if(i.status==='gone'&&inP(i.gone,k))R.push([i.gone,'Written off',i.name,i.cat,'','','','','',num(i.cost),-num(i.cost)])});
 costs.filter(c=>inP(c.date,k)).forEach(c=>R.push([c.date,'Cost',c.what,c.cat,'','',num(c.amt)]));R.sort((a,b)=>a[0].localeCompare(b[0]));
 return{k,n:R.length,t:[['Date','Type','Description','Category','Platform or source','Sales','Spent','Fees','Postage paid','Item cost','Profit on item'],...R.map(r=>[...r,...Array(11-r.length).fill('')])].map(r=>r.map(q).join(',')).join('\r\n')}};
$('xd').onclick=async()=>{const c=csv();if(!c.n)return toast('Nothing recorded in that year yet.');saveFile(`shop-records-${c.k.slice(1)}-${+c.k.slice(1)+1}.csv`,'\ufeff'+c.t,'text/csv')};
$('xc').onclick=async()=>{const c=csv();if(!c.n)return toast('Nothing recorded in that year yet.');try{await navigator.clipboard.writeText(c.t);toast(c.n+' records copied. Paste them into a spreadsheet.')}catch{toast('Copying isn’t allowed here.')}};

/* files: the share sheet on a phone, a download elsewhere */
const saveFile=async(name,text,type)=>{const f=new File([text],name,{type});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}
 const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);return true};
const backup=async()=>{d={app:'clothes-shop-budget',version:1,saved:new Date().toISOString(),items:items,costs:costs,settings:set},n=today();if(await saveFile(`shop-backup-${n}.json`,JSON.stringify(d),'application/json')){try{await write([],false,{...meta,edits:0,last:n});toast('Backup made. Check that the file is where you saved it.')}catch(e){failed(e,backup)}}};
/* a backup file is outside data: keep only known fields, with the types the app expects */
const D=v=>/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)?v:today(),TX=(v,n=200)=>typeof v==='string'||typeof v==='number'?String(v).slice(0,n):'',ID=v=>typeof v==='string'&&/^[\w-]{1,60}$/.test(v)?v:newId();
const tidy=o=>{if(o?.app!=='clothes-shop-budget'||!Array.isArray(o.items)||!Array.isArray(o.costs))throw 0;const J=[];
 o.items.slice(0,20000).forEach(i=>{if(!i||typeof i!=='object')return;const s=i.sale,st=i.status==='sold'&&s?'sold':i.status==='gone'?'gone':'stock',x={name:TX(i.name)||'Unnamed item',cat:TX(i.cat,40)||'Other',size:TX(i.size,20),cost:num(i.cost),ask:num(i.ask),bought:D(i.bought),src:TX(i.src),note:TX(i.note,2000),status:st,at:num(i.at)};
  if(st==='sold')x.sale={on:TX(s.on,40)||'Other',pct:num(s.pct),fix:num(s.fix),boost:num(s.boost),post:num(s.post),postPaid:num(s.postPaid),label:!!s.label,boosted:!!s.boosted,price:num(s.price),actual:s.actual==null||s.actual===''?null:num(s.actual),date:D(s.date)};if(st==='gone')x.gone=D(i.gone);J.push(['items',ID(i.id),x])});
 o.costs.slice(0,20000).forEach(c=>{if(c&&typeof c==='object')J.push(['costs',ID(c.id),{amt:num(c.amt),cat:BC.includes(c.cat)?c.cat:'Other',what:TX(c.what),date:D(c.date),at:num(c.at)}])});
 const s=o.settings||{},P=(Array.isArray(s.platforms)?s.platforms:[]).filter(p=>p&&TX(p.n)).slice(0,30).map(p=>({n:TX(p.n,30),pct:num(p.pct),fix:num(p.fix),boost:num(p.boost)}));
 J.push(['settings','main',{shop:TX(s.shop,40),start:num(s.start),goal:num(s.goal),budgets:Object.fromEntries(BC.map(b=>[b,num(s.budgets?.[b])])),platforms:P.length?P:PF}]);return J};
$('rs').onclick=()=>$('rf').click();
$('rf').onchange=async()=>{const f=$('rf').files[0];$('rf').value='';if(!f)return;let J;try{J=tidy(JSON.parse(await f.text()))}catch{return toast('That isn’t a backup from this app.')}
 const n=J.filter(j=>j[0]==='items').length,c=J.filter(j=>j[0]==='costs').length,put=async()=>{const was=[...items.map(i=>['items',i.id,i]),...costs.map(x=>['costs',x.id,x]),...(Object.keys(set).length?[['settings','main',set]]:[])],mt=meta;try{await write(J,true,{edits:0,last:meta.last||today()});setDirty=false;shut();go('home');toast('Backup restored','Undo',()=>write(was,true,mt).catch(e=>failed(e)))}catch(e){failed(e,put)}};
 sheet={kind:'restore',touched:{}};$('df').innerHTML=`<div class="row"><h2 id="dh">Restore backup</h2><button type="button" data-x="close">Close</button></div><div class="f"><p>This file holds ${n} item${n===1?'':'s'} and ${c} cost${c===1?'':'s'}. It replaces the ${items.length} item${items.length===1?'':'s'} and ${costs.length} cost${costs.length===1?'':'s'} on this device now.</p><button type="button" class="go" id="rgo">Replace my records</button></div>`;$('rgo').onclick=put;$('dlg').showModal()};
document.addEventListener('click',e=>{if(e.target.closest('[data-bk]'))backup()});

/* install */
const installed=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone===true,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;let ask=null;
const drawInst=()=>{const on=installed();$('inst').hidden=on;if(!on){$('instT').textContent=ios?'The installed app keeps its own records, separate from this browser page. Install it before you add anything.':'It then opens from its own icon and works without internet.';$('instL').innerHTML=(ios?['Tap the Share button in Safari','Choose Add to Home Screen','Open Shop budget from its new icon']:['Open the browser menu','Choose Install app or Add to Home screen','Open Shop budget from its new icon']).map(x=>`<li>${x}</li>`).join('');$('instL').hidden=!!ask;$('instB').hidden=!ask}
 const n=meta.edits||0,d=meta.last?days(meta.last,today()):0,due=meta.last?n>0&&(d>=14||n>=40):n>=10;$('nag').hidden=!due;$('nagH').textContent=meta.last?`Last backup was ${d===0?'today':d+(d===1?' day':' days')+' ago'}`:'You haven’t backed up yet';
 $('bkT').textContent=(meta.last?`Last backup ${dd(meta.last)}, ${n} change${n===1?'':'s'} since. `:'No backup yet. ')+'Your records are only on this device, so keep a copy somewhere else.'};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;drawInst()});addEventListener('appinstalled',()=>{ask=null;drawInst()});$('instB').onclick=async()=>{const a=ask;ask=null;await a?.prompt();drawInst()};

/* views */
const T={stock:'Stock',costs:'Costs',price:'Price calculator',setup:'Setup'};
const draw=()=>{drawPer();$('title').textContent=T[tab]||set.shop||'My shop';$('per').hidden=!['home','costs'].includes(tab);drawInst();if(tab==='home')home();if(tab==='stock')stock();if(tab==='costs')drawCosts()};
const go=(t,top=true)=>{if(tab==='setup'&&t!=='setup'&&setDirty)toast('Your setup changes aren’t saved yet.','Go back',()=>go('setup'));tab=t;for(const s of['home','stock','costs','price','setup'])$(s).hidden=s!==t;document.querySelectorAll('nav button').forEach(b=>b.dataset.go===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));if(t==='price')drawPrice();if(t==='setup'&&!setDirty)drawSetup();draw();if(top)scrollTo(0,0)};
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]'),d=e.target.closest('[data-do]'),i=e.target.closest('[data-id]'),s=e.target.closest('[data-sell]'),c=e.target.closest('[data-cost]');if(g)go(g.dataset.go);else if(d)open(d.dataset.do);else if(s)open('sale',s.dataset.sell);else if(i)open(items.find(x=>x.id===i.dataset.id)?.status==='sold'?'sale':'item',i.dataset.id);else if(c)open('cost',c.dataset.cost);else if(e.target.id==='more'){show+=60;stock()}});
$('per').onchange=()=>{per=$('per').value;draw()};$('sf').onclick=e=>{if(e.target.dataset.f){sf=e.target.dataset.f;show=60;stock()}};$('q').oninput=$('so').onchange=()=>{show=60;stock()};

const note=t=>{$('note').hidden=!t;$('noteT').textContent=t||''};
const boot=()=>refresh().then(()=>navigator.storage?.persist?.()).catch(()=>{note('Your records can’t be opened. Private browsing blocks saving. Otherwise, close the app fully and open it again.')});
$('ver').textContent='Version 1.0. Nothing you enter leaves this device unless you save a file.';
go('home',false);boot();
/* iOS can drop the database while the app sleeps, and a new day changes the month */
let mon='m'+today().slice(0,7);document.addEventListener('visibilitychange',()=>{const m='m'+today().slice(0,7);if(!document.hidden&&m!==mon){if(per===mon)per=m;mon=m}if(!document.hidden&&!sheet)refresh().catch(()=>{db=null;boot()})});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(r=>{const had=!!navigator.serviceWorker.controller,tell=w=>{if(w&&had)toast('An update is ready','Reload',()=>{navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});w.postMessage('go')})};tell(r.waiting);r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>w.state==='installed'&&tell(w))});document.addEventListener('visibilitychange',()=>document.hidden||r.update().catch(()=>{}))}).catch(()=>{});
}
