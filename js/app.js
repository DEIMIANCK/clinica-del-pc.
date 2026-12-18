const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const own=id=>DB.owners.find(o=>o.id===id)||{name:'?'},dev=id=>DB.devices.find(d=>d.id===id)||{},usr=id=>DB.users.find(u=>u.id===id),tk=id=>DB.tickets.find(t=>t.id===id);
const ownerName=o=>o.anon?'Registro anónimo':esc(o.name);
const ownerLabel=o=>o.anon?'Registro anónimo ('+o.id+')':esc(o.name);
const rutShow=o=>ME?.role==='tecnico'?'<i>Oculto</i>':ME?.role==='admin'?(esc(o.rut)||'—'):maskRut(o.rut);
const badge=s=>`<span class="b b${Math.max(0,ESTADOS.indexOf(s))}">${s}</span>`;
const sel=(id,v,ed=true)=>`<select id="${id}" ${ed?'':'disabled'}>${['','Funciona','No funciona','No aplica'].map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`;
function toast(m,e){const d=document.createElement('div');d.className='tt'+(e?' e':'');d.textContent=m;$('#toast').append(d);setTimeout(()=>d.remove(),3200);}
function modal(t,b,w){$('#modal').innerHTML=`<div class="mb"><div class="mc ${w?'w':''}"><h3>${t}<button class="x" onclick="closeM()">×</button></h3>${b}</div></div>`;}
const closeM=()=>{$('#modal').innerHTML=''};
function confirmBox(m,fn){window._cf=fn;modal('Confirmar',`<p>${m}</p><div class="row"><button class="btn" onclick="closeM()">Cancelar</button><button class="btn p" onclick="closeM();_cf()">Aceptar</button></div>`);}
let cur='dash';
function go(k){if(!ME||!getSession()){location.reload();return;}if(!MENU[ME.role].includes(k)){audit('Acceso denegado a módulo',`${ME.user} → ${k}`);toast('Acceso no autorizado a ese módulo','e');return;}touchSession();cur=k;$('#side').classList.remove('o');document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.id==='n_'+k));$('#main').innerHTML=V[k]();}
const refresh=()=>go(cur);
V.dash=()=>{const T=DB.tickets,c=(...s)=>T.filter(t=>s.includes(t.state)).length,mx=Math.max(1,...ESTADOS.map(s=>c(s)));
 const K=[['Equipos registrados',DB.devices.length],['Pendientes de revisión',c('Registrado','Pendiente de revisión')],['En proceso',c('En diagnóstico','En proceso')],['Finalizados',c('Finalizado')],['Pendientes de entrega',c('Pendiente de entrega')],['No retirados',c('No retirado')],['Resguardo legal',c('Resguardo legal')],['Entregados',c('Entregado')]];
 const L=myTickets().slice().sort((a,b)=>b.date.localeCompare(a.date)||b.num.localeCompare(a.num)).slice(0,6);
 return `<h2>Panel principal</h2><div class="grid">${K.map(k=>`<div class="card kpi"><span class="mut">${k[0]}</span><b>${k[1]}</b></div>`).join('')}</div><div class="card"><h3>Equipos por estado</h3>${ESTADOS.map(s=>`<div class="row"><span style="width:170px">${s}</span><div class="bar" style="width:${c(s)/mx*50}%"></div>${c(s)}</div>`).join('')}</div><div class="card tw"><h3>Últimas atenciones</h3>${tkTable(L)}</div>`};
V.audit=()=>`<h2>Registro de auditoría</h2><p class="mut">Eventos sensibles recientes (máximo 500). No se registran contraseñas ni datos de las fichas.</p><div class="card tw"><table><tr><th>Fecha<th>Usuario<th>Acción<th>Detalle</tr>${(DB.audit||[]).slice().reverse().map(a=>`<tr><td>${esc(new Date(a.fecha).toLocaleString('es-CL'))}<td>${esc(a.usuario)}<td>${esc(a.accion)}<td>${esc(a.detalle)||'—'}</tr>`).join('')||'<tr><td colspan="4">Sin eventos registrados</tr>'}</table></div>`;
(async function(){try{DB=loadDB();await migrate();save();
 if(DANADO){audit('Datos locales dañados',`Respaldo guardado en ${DANADO}`);$('#lerr').textContent='Los datos guardados estaban dañados: se respaldaron y se cargaron los datos de prueba.';}
 if(sessionStorage.cpc_me&&!getSession())audit('Sesión no válida rechazada','id '+cut(sessionStorage.cpc_me,20));sessionStorage.removeItem('cpc_me');
 const s=getSession();if(s){ME=usr(s.uid);if(ME&&ME.active)enter();else ME=null;}}catch(e){$('#lerr').textContent='No se pudo iniciar la aplicación. Recargue la página.';}})();
