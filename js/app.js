const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const own=id=>DB.owners.find(o=>o.id===id)||{name:'?'},dev=id=>DB.devices.find(d=>d.id===id)||{},usr=id=>DB.users.find(u=>u.id===id),tk=id=>DB.tickets.find(t=>t.id===id);
const ownerName=o=>o.anon?'Datos anonimizados':esc(o.name);
const ownerLabel=o=>o.anon?'Datos anonimizados ('+o.id+')':esc(o.name);
const rutShow=o=>ME?.role==='tecnico'?'<i>Oculto</i>':ME?.role==='admin'?(esc(o.rut)||'—'):maskRut(o.rut);
const badge=s=>`<span class="b b${Math.max(0,ESTADOS.indexOf(s))}">${s}</span>`;
const sel=(id,v,ed=true)=>`<select id="${id}" ${ed?'':'disabled'}>${['','Funciona','No funciona','No aplica'].map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`;
/* RUT: puntos y guion automáticos mientras se escribe (el último carácter es el dígito verificador) */
function rutFmt(v,borrando){let c=String(v||'').replace(/[^0-9kK]/g,'').toUpperCase().replace(/K(?=.)/g,'').slice(0,9);const g=x=>x.replace(/\B(?=(\d{3})+(?!\d))/g,'.');
 /* al borrar el dígito verificador queda un guion final: se respeta y no se reacomoda el número */
 if(borrando&&/-\s*$/.test(String(v||'')))return g(c);
 if(c.length<2)return c;return g(c.slice(0,-1))+'-'+c.slice(-1);}
function rutMask(el,ev){const bor=/^delete/.test(ev?.inputType||''),sig=el.value.slice(0,el.selectionStart??el.value.length).replace(/[^0-9kK]/g,'').length,f=rutFmt(el.value,bor);el.value=f;
 let n=0,pos=f.length;if(sig===0)pos=0;else for(let i=0;i<f.length;i++){if(/[0-9K]/.test(f[i]))n++;if(n===sig){pos=i+1;break;}}
 try{el.setSelectionRange(pos,pos);}catch(_){}
 el.classList.remove('rok','rbad');rutMsg(el,'');if(f.replace(/[^0-9K]/g,'').length>=8&&validRut(f))el.classList.add('rok');}
document.addEventListener('input',e=>{if(e.target.matches?.('[data-rut]'))rutMask(e.target,e);});
/* el borde rojo solo aparece al salir del campo, para no marcar error mientras se escribe */
/* mensaje visible bajo el campo RUT (reutiliza el aviso .ferr que siga al campo o crea uno) */
function rutMsg(el,t){let m=el.nextElementSibling;if(!m||!m.classList.contains('ferr')){if(!t)return;m=document.createElement('div');m.className='ferr rmsg';el.after(m);}m.textContent=t;}
document.addEventListener('focusout',e=>{const el=e.target;if(el.matches?.('[data-rut]')&&el.value&&!el.classList.contains('rok')){el.classList.add('rbad');
 rutMsg(el,el.value.replace(/[^0-9K]/gi,'').length<8?'RUT incompleto: faltan números.':'RUT inválido: el dígito verificador no corresponde. Revise los números.');}});
function toast(m,e){const d=document.createElement('div');d.className='tt'+(e?' e':'');d.textContent=m;$('#toast').append(d);setTimeout(()=>d.remove(),3200);}
function modal(t,b,w){$('#modal').innerHTML=`<div class="mb"><div class="mc ${w?'w':''}"><h3>${t}<button class="x" onclick="closeM()">×</button></h3>${b}</div></div>`;}
const closeM=()=>{if(typeof AUTO!=='undefined'&&AUTO.dirty)autoFlush();$('#modal').innerHTML=''};
function confirmBox(m,fn){window._cf=fn;modal('Confirmar',`<p>${m}</p><div class="row"><button class="btn" onclick="closeM()">Cancelar</button><button class="btn p" onclick="closeM();_cf()">Aceptar</button></div>`);}
let cur='dash';
function go(k){if(!ME||!getSession()){location.reload();return;}if(!MENU[ME.role].includes(k)){audit('Acceso denegado a módulo',`${ME.user} → ${k}`);toast('Acceso no autorizado a ese módulo','e');return;}touchSession();cur=k;$('#side').classList.remove('o');document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.id==='n_'+k));$('#main').innerHTML=V[k]();if(k==='qr')qrDraw();}
const refresh=()=>go(cur);
V.dash=()=>{const T=myTickets(),c=(...s)=>T.filter(t=>s.includes(t.state)).length,mx=Math.max(1,...ESTADOS.map(s=>c(s)));
 const K=[['Equipos registrados',DB.devices.length],['Pendientes de revisión',c('Registrado','Pendiente de revisión')],['En proceso',c('En diagnóstico','En proceso')],['Finalizados',c('Finalizado')],['Pendientes de entrega',c('Pendiente de entrega')],['No retirados',c('No retirado')],['Resguardo legal',c('Resguardo legal')],['Entregados',c('Entregado')]];
 const L=myTickets().slice().sort((a,b)=>b.date.localeCompare(a.date)||b.num.localeCompare(a.num)).slice(0,6);
 return `<h2>Panel principal</h2>${cargoCard()}<div class="grid">${K.map(k=>`<div class="card kpi"><span class="mut">${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div><div class="card"><h3>Equipos por estado</h3>${ESTADOS.map(s=>`<div class="row"><span style="width:170px">${s}</span><div class="bar" style="width:${c(s)/mx*50}%"></div>${c(s)}</div>`).join('')}</div><div class="card tw"><h3>Últimas atenciones</h3>${tkTable(L)}</div>`};
const cargoCard=()=>{const T=myTickets(),n=f=>T.filter(f).length,sin=t=>!t.tech&&ESTADOS.indexOf(t.state)<4&&t.state!=='Resguardo legal';
 const R={recepcion:[['Fichas sin técnico asignado',n(sin),'tickets'],['Equipos finalizados por coordinar con el propietario',n(t=>t.state==='Finalizado'),'deliveries'],['Entregas coordinadas pendientes de retiro',n(t=>t.state==='Pendiente de entrega'),'deliveries'],['Registros QR sin validar',DB.owners.filter(o=>!o.valid).length,'owners']],
  tecnico:[['Mis fichas en diagnóstico o en proceso',n(t=>t.tech===ME.id&&['En diagnóstico','En proceso'].includes(t.state)),'tickets'],['Fichas por tomar (sin técnico asignado)',n(sin),'tickets'],['Mis fichas finalizadas',n(t=>t.tech===ME.id&&t.state==='Finalizado'),'tickets']],
  admin:[['Resguardos legales por resolver',n(t=>t.state==='Resguardo legal'),'tickets'],['Pendientes de entrega con 3 o más intentos de contacto',n(t=>t.state==='Pendiente de entrega'&&(t.delivery?.attempts||[]).length>=3),'deliveries'],['Equipos no retirados',n(t=>t.state==='No retirado'),'deliveries'],['Fichas sin técnico asignado',n(sin),'tickets']]}[ME.role]||[];
 return `<div class="card"><h3>Su cargo: ${ROLE[ME.role]}</h3><p class="mut">${ROLE_DESC[ME.role]}</p><h4>Pendientes de su cargo</h4>${R.map(r=>`<div class="tarea"><span>${r[0]}</span><span><b>${r[1]}</b> <button class="btn s" onclick="go('${r[2]}')">Ir</button></span></div>`).join('')}</div>`};
V.audit=()=>`<h2>Registro de auditoría</h2><p class="mut">Eventos sensibles recientes (máximo 500). No se registran contraseñas ni datos de las fichas.</p><div class="card tw"><table><tr><th>Fecha<th>Usuario<th>Acción<th>Detalle</tr>${(DB.audit||[]).slice().reverse().map(a=>`<tr><td>${esc(new Date(a.fecha).toLocaleString('es-CL'))}<td>${esc(a.usuario)}<td>${esc(a.accion)}<td>${esc(a.detalle)||'—'}</tr>`).join('')||'<tr><td colspan="4">Sin eventos registrados</tr>'}</table></div>`;
(async function(){try{DB=loadDB();await migrate();save();
 if(DANADO){audit('Datos locales dañados',`Respaldo guardado en ${DANADO}`);$('#lerr').textContent='Los datos guardados estaban dañados: se respaldaron y se cargaron los datos de prueba.';}
 if(sessionStorage.cpc_me&&!getSession())audit('Sesión no válida rechazada','id '+cut(sessionStorage.cpc_me,20));sessionStorage.removeItem('cpc_me');
 const s=getSession();if(s){ME=usr(s.uid);if(ME&&ME.active)enter();else ME=null;}
 if(location.hash==='#registro'){history.replaceState(null,'',location.pathname+location.search);qrOpen();}
 else if(location.hash==='#estado'){history.replaceState(null,'',location.pathname+location.search);estadoOpen();}}catch(e){$('#lerr').textContent='No se pudo iniciar la aplicación. Recargue la página.';}})();
