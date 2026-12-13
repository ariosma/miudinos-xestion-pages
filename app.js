const $=q=>document.querySelector(q),V=$('#view'),M=$('#modal'),F=$('#form'),P=$('#profile')
const base=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'}),types=['Bebeteca · 0–3 con adulto','Juego por hora · 3–8','Tarde completa · 3–8','Cumpleaños · 0–8','Campamento de Nadal · 3–8'],pages=['Resumen','Agenda','Familias','Cumpleaños','Campamentos','Caja','Viabilidad','Ajustes'],icons=['M3 11L12 3L21 11V21H3Z M9 21V13H15V21','M3 5H21V21H3Z M3 10H21M7 3V7M17 3V7','M16 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21q0-12 16-6l1 6','M3 10H21V21H3Z M3 15H21M12 5V10M6 6V10M18 6V10','M2 21L15 3M22 21L9 3M2 21H22M9 21L12 16L15 21','M3 5H21V20H3ZM3 10H21M15 15H18','M3 21H22M6 17V11M12 17V4M18 17V8','M3 7H21M3 17H21M8 4V10M16 14V20']
let day=base,page=0,timer
let db
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),eur=n=>n.toLocaleString('es-ES',{style:'currency',currency:'EUR'}),btn=(l,a,c='')=>'<button type="button" class="'+c+'" onclick="'+a+'">'+l+'</button>',card=(l,n)=>'<div class="card"><small>'+l+'</small><b>'+n+'</b></div>',input=(l,n,v='',t='number',attrs='min="0"')=>'<label>'+l+'<input required name="'+n+'" type="'+t+'" value="'+esc(v)+'" '+attrs+'></label>',sel=(l,n,arr,i=0)=>'<label>'+l+'<select name="'+n+'">'+arr.map((x,j)=>'<option value="'+j+'" '+(i==j?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>',panel=(title,body,act='')=>'<section><header><h2>'+title+'</h2>'+act+'</header>'+(body||'<small>Sin registros</small>')+'</section>'
function edit(title,fields,cb){F.innerHTML='<h2>'+title+'</h2>'+fields+'<p role="alert" style="color:#a43f28"></p><header>'+btn('Cancelar','M.close()')+'<button class="primary">Guardar</button></header>';F.onsubmit=e=>{e.preventDefault();let err=cb(Object.fromEntries(new FormData(F)));if(err)return F.querySelector('p').textContent=err;M.close();save()};M.showModal()}
function family(i){let [n,a,f,b]=db.kids[i]||['','','',0];edit('Ficha familiar',input('Nombre ficticio','n',n,'text')+input('Edad','a',a,'number','min=0 max=8')+input('Adulto de referencia','f',f,'text')+input('Sesiones de una hora disponibles','b',b),x=>{db.kids[i??db.kids.length]=[x.n,+x.a,x.f,+x.b]})}
function count(d,t){return db.rows.filter(r=>r.d===d&&r.s!==3&&(r.t===t||([1,2].includes(t)&&[1,2].includes(r.t)))).length}
function book(t=page===3?3:page===4?4:0,k=0){
if(!db.kids.length){return family()}
edit('Nueva reserva',sel('Familia','k',db.kids.map(x=>x[0]+' · '+x[1]+' años'),k)+sel('Actividad','t',types,t)+input('Fecha','d',day,'date')+input('Importe (€)','a',db.price[t],'number','min=0 step=.01')+'<small>Si se llena el grupo, pasará a espera. Para fiestas y campamentos introduce el precio acordado.</small>',x=>{
let k=+x.k,t=+x.t,d=x.d,a=+x.a,age=db.kids[k][1]
if(t===0?age>3:t!==3&&age<3)return 'Revisa la edad para esta actividad.'
if(t===3&&new Date(d+'T12:00').getDay()!==5)return 'Elige un viernes para la fiesta.'
if(db.rows.some(r=>r.k===k&&r.t===t&&r.d===d))return 'Ya existe esa reserva.'
db.rows.push({k,t,d,a,s:count(d,t)>=db.cap[t]?3:0});day=d;page=1})
F.elements.t.onchange=e=>F.elements.a.value=db.price[e.target.value]}
function step(i){let r=db.rows[i];if(r.s===3){if(count(r.d,r.t)>=db.cap[r.t])return alert('Todavía no hay plazas.');r.s=0}else r.s++;save()}
function cancelRow(i){if(confirm('¿Cancelar esta reserva?')){db.rows.splice(i,1);save()}}
const methods=['Efectivo','Tarjeta','Bizum']
function charge(i){let r=db.rows[i],k=db.kids[r.k],opts=methods.concat(r.t===1&&k[3]?['Bono']:[])
edit('Cobrar · '+esc(k[0]),sel('Método','m',opts)+input('Total (€)','a',r.a,'number','min=.01 step=.01')+'<small>Registro de prueba en la fecha de la actividad. El bono descuenta una sesión sin sumar dinero.</small>',x=>{r.p=opts[x.m];if(x.m==3)k[3]--;else{r.a=+x.a;db.cash.push([r.d,k[0]+' · '+types[r.t],r.a,r.p])}})
F.elements.m.onchange=e=>F.elements.a.disabled=e.target.value==3}
function move(i){edit(i==null?'Nuevo gasto':'Vender bono por horas',input('Fecha','d',day,'date')+(i==null?input('Concepto','l','','text'):input('Sesiones','b',5,'number','min=1'))+input('Importe (€)','a','','number','min=.01 step=.01')+sel('Método','m',methods),x=>{if(i!=null)db.kids[i][3]+=+x.b;db.cash.push([x.d,i==null?x.l:'Bono · '+db.kids[i][0],i==null?-x.a:+x.a,methods[x.m]])})}
function row(r){let i=db.rows.indexOf(r),k=db.kids[r.k];return '<div class="row"><span class="avatar" style="background:'+['#ffdeca','#dcf0eb','#eee3fa','#ffefc6','#d8e7fc'][r.t]+'">'+esc(k[0][0])+'</span><div class="grow"><b>'+esc(k[0])+' · '+k[1]+' años</b><small>'+types[r.t]+' · '+r.d.split('-').reverse().join('/')+'</small></div><span class="badge s'+r.s+'">'+['Reserva','Dentro','Salida','Espera'][r.s]+'</span>'+(r.p?esc(r.p):r.s===3?'':btn('Cobrar '+(r.a?eur(r.a):''),'charge('+i+')'))+(r.s===2?'':btn(['Entrada','Salida','','Admitir'][r.s],'step('+i+')','primary'))+(!r.p&&[0,3].includes(r.s)?btn('Cancelar','cancelRow('+i+')'):'')+'</div>'}
function go(i){page=i;render()}
P.onchange=()=>go(0)
function render(){
let dir=P.selectedIndex,rs=db.rows.filter(r=>r.d===day),cs=db.cash.filter(c=>c[0]===day),sum=cs.reduce((v,c)=>v+c[2],0),html=''
$('nav').innerHTML=pages.slice(0,dir?8:6).map((l,i)=>btn('<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+l,'go('+i+')',page===i?'on':'')).join('')
if(!page)html='<div class="banner">'+$('#art').innerHTML+'<div><small>MIUDIÑOS · CEE</small><h1>Bo día, '+(dir?'Alexandre':'Inés')+'</h1><p>'+new Date(day+'T12:00').toLocaleDateString('es-ES',{dateStyle:'full'})+'</p></div></div>'
html+='<header><h2>'+pages[page]+'</h2>'+([0,1,5].includes(page)?'<input aria-label="Día" type=date value="'+day+'" onchange="if(this.value){day=this.value;render()}">':'')+'</header>'
if(page<2){
html+='<div class="stats">'+card('Dentro',rs.filter(r=>r.s===1).length)+card('Por llegar',rs.filter(r=>!r.s).length)+card('En espera',rs.filter(r=>r.s===3).length)+card('Caja neta del día',eur(sum))+'</div>'
if(page)html+=panel('Plazas reservadas', [0,1,3,4].map(t=>'<small>'+(t===1?'Tardes · hora y completa':types[t])+' · '+count(day,t)+' / '+db.cap[t]+'</small><progress value="'+count(day,t)+'" max="'+db.cap[t]+'"></progress>').join(''))
html+=panel('Lista del día',rs.map(row).join(''),btn('＋ Familia','family()'))
if(page)html+=panel('Otras fechas',[...new Set(db.rows.map(r=>r.d))].sort().filter(d=>d!==day).map(d=>btn(d.split('-').reverse().join('/'),'day=&quot;'+d+'&quot;;render()')).join(' '))}
if(page===2)html+=panel('Familias y bonos',db.kids.map(([n,a,f,b],i)=>'<div class="row"><div class="grow"><b>'+esc(n)+' · '+a+' años</b><small>'+esc(f)+' · '+b+' sesiones</small></div>'+btn('Editar','family('+i+')')+btn('＋ Bono','move('+i+')')+btn('Reservar','book(0,'+i+')','primary')+'</div>').join(''),btn('＋ Familia','family()'))
if(page===3||page===4)html+=panel(page===3?'Viernes · 0–8 años':'Nadal · 3–8 años',db.rows.filter(r=>r.t===page).sort((a,b)=>a.d.localeCompare(b.d)).map(row).join(''))
if(page===5)html+=panel('Saldo del día · '+eur(sum),cs.map(([d,l,a,m])=>'<div class="row"><div class="grow">'+esc(l)+'<small>'+m+'</small></div><b>'+eur(a)+'</b></div>').join(''),btn('＋ Gasto','move()'))
if(page===6)html+=panel('Simulación mensual', '<small>Supuestos editables en euros. Estimación antes de impuestos.</small><form id="sim">'+['Alquiler','Personal','Otros gastos fijos','Días de apertura','Ingreso medio por visita','Coste variable por visita'].map((l,i)=>input(l,i,db.sim[i],'number','min=0 step=any')).join('')+'<button>Guardar escenario</button></form><br><div id="result"></div>')
if(page===7)html+=panel('Configuración de prueba','<form id="settings">'+input('Aviso de portada · uso interno','web',db.web,'text')+[0,1,3,4].map(i=>input('Cupo diario · '+(i===1?'Tardes':types[i]),'c'+i,db.cap[i],'number','min=1')).join('')+types.map((l,i)=>input('Precio · '+l,'p'+i,db.price[i],'number','min=0 step=.01')).join('')+'<button>Guardar ajustes</button></form><p>'+esc(db.web)+'</p>')
V.innerHTML=html
if(page===6){let f=$('#sim'),values=()=>Array.from(new FormData(f).values(),Number);f.oninput=()=>{let [a,b,c,d,e,g]=values();$('#result').innerHTML=card('Gastos fijos',eur(a+b+c))+card('Visitas diarias para cubrir gastos',d&&e>g?Math.ceil((a+b+c)/d/(e-g)):'Revisa días y margen')};f.oninput();f.onsubmit=e=>{e.preventDefault();db.sim=values();save()}}
if(page===7)$('#settings').onsubmit=e=>{e.preventDefault();let x=Object.fromEntries(new FormData(e.target));db.web=x.web;db.cap=db.cap.map((_,i)=>+x['c'+(i===2?1:i)]);db.price=db.price.map((_,i)=>+x['p'+i]);save()}
}
const url='https://gitinlssxetgdlayziou.supabase.co',apikey='sb_publishable_rmci3s6hDSe8teQ3Z5M11w_BSiziX1D'
let session,version,busy=false,refreshing
const stateEl=$('#sync'),endpoint='/rest/v1/xestion_proba'
async function auth(kind,body){
 const res=await fetch(url+'/auth/v1/token?grant_type='+kind,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error(res.status===429?'Demasiados intentos. Espera un momento.':'Revisa el correo y la contraseña.')
 return res.json()
}
async function request(path,method='GET',body){
 if(Date.now()>session.expires_at*1000-60000){
 refreshing??=auth('refresh_token',{refresh_token:session.refresh_token}).finally(()=>refreshing=null)
 session=await refreshing
 }
 const res=await fetch(url+path,{method,headers:{apikey,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json',Prefer:'return=representation'},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error('Error de conexión ('+res.status+'). Vuelve a entrar.')
 return res.status===204?[]:res.json()
}
function applyRow(r){
 if(!r)throw Error('Esta cuenta no tiene acceso al entorno de pruebas.')
 version=r.version;db=r.datos;render();stateEl.textContent='Sincronizado · versión '+version
}
async function loadCloud(){applyRow((await request(endpoint+'?select=version,datos'))[0])}
$('#auth').onsubmit=async e=>{
 e.preventDefault();const [email,pw,b]=e.target.elements,msg=$('#msg')
 b.disabled=true;msg.textContent='Conectando con Supabase…'
 try{
 session=await auth('password',{email:email.value.trim(),password:pw.value.normalize('NFC')})
 pw.value='';await loadCloud();document.body.classList.add('open')
 }catch(err){session=null;msg.textContent=err.message}finally{b.disabled=false}
}
async function salir(){try{await request('/auth/v1/logout?scope=local','POST',{})}finally{location.reload()}}
async function save(){
 if(busy)return
 busy=true;$('main').inert=true;stateEl.textContent='Guardando…'
 try{
 const [r]=await request(endpoint+'?version=eq.'+version+'&select=version,datos','PATCH',{datos:db})
 if(!r)throw Error('Otra sesión ha cambiado los datos.')
 applyRow(r);$('#notice').textContent='Guardado en Supabase'
 clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',1700)
 }catch(err){
 try{await loadCloud();alert('No se confirmó la operación. Revisa la versión recuperada antes de repetir. '+err.message)}
 catch{alert('No se pudo verificar el guardado. Vuelve a entrar para comprobarlo.');location.reload()}
 }finally{busy=false;$('main').inert=false}
}
let checking=false
function canCheck(){return db&&session&&!busy&&!M.open&&page<6&&!document.hidden}
async function checkCloud(){
 if(checking||!canCheck())return
 checking=true;const v=version
 try{const [r]=await request(endpoint+'?select=version,datos&version=gt.'+v)
 if(canCheck()&&v===version){if(r)applyRow(r);else stateEl.textContent='Sincronizado · versión '+v}}
 catch{stateEl.textContent='Sin conexión · vuelve a entrar si el problema continúa'}
 finally{checking=false}
}
setInterval(checkCloud,5000)
document.addEventListener('visibilitychange',checkCloud)
