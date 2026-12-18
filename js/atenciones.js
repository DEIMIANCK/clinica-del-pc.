let TQ='',TS='';
const myTickets=()=>ME.role==='tecnico'?DB.tickets.filter(t=>!t.tech||t.tech===ME.id):DB.tickets;
const tkTable=(L,act)=>`<table><tr><th>Ficha<th>Propietario<th>Equipo<th>Marca<th>Servicio<th>Técnico<th>Recepción<th>Estado${act?'<th>':''}</tr>${L.map(t=>{const d=dev(t.deviceId);return `<tr><td>${t.num}<td>${ownerName(own(t.ownerId))}<td>${d.tipo}<td>${esc(d.marca)}<td>${t.services.join(', ')}<td>${esc(usr(t.tech)?.name)||'—'}<td>${t.date}<td>${badge(t.state)}${act?`<td><button class="btn s" onclick="tkOpen('${t.id}')">Abrir</button>`:''}</tr>`}).join('')||'<tr><td colspan="9">Sin registros</tr>'}</table>`;
const tkFilt=()=>tkTable(myTickets().filter(t=>(!TS||t.state===TS)&&(t.num+ownerName(own(t.ownerId))+Object.values(dev(t.deviceId)).join(' ')).toLowerCase().includes(TQ.toLowerCase())),1);
V.tickets=()=>`<h2>Atenciones técnicas</h2><div class="row"><input placeholder="Buscar ficha, propietario o equipo" value="${esc(TQ)}" oninput="TQ=this.value;$('#tl').innerHTML=tkFilt()"><select onchange="TS=this.value;$('#tl').innerHTML=tkFilt()"><option value="">Todos los estados</option>${ESTADOS.map(s=>`<option ${s===TS?'selected':''}>${s}</option>`).join('')}</select></div><div class="card tw" id="tl">${tkFilt()}</div>`;
/* H6 · A.8.3 y A.5.15: un técnico solo opera sus fichas o las sin asignar, aunque invoque las funciones directamente */
function tkAllowed(t){if(!t)return false;if(ME.role==='tecnico'&&t.tech&&t.tech!==ME.id){audit('Acceso denegado a ficha',`${ME.user} → ${t.num}`);toast('Esta ficha está asignada a otro técnico','e');return false;}return true;}
function setState(t,s){const ant=t.state;t.state=s;t.history.push({state:s,date:today(),by:ME.name});audit('Cambio de estado',`${t.num}: ${ant} → ${s}`);save();}
function tkOpen(id){const t=tk(id);if(!t)return toast('Ficha no encontrada','e');if(!tkAllowed(t))return;const d=dev(t.deviceId),o=own(t.ownerId);
 if(ME.role==='tecnico'&&!t.tech&&ESTADOS.indexOf(t.state)<4){t.tech=ME.id;audit('Técnico asumió ficha',t.num);save();refresh();}
 const ed=ME.role!=='recepcion'&&ESTADOS.indexOf(t.state)<4&&t.state!=='Resguardo legal',nx={'Registrado':'Pendiente de revisión','Pendiente de revisión':'En diagnóstico','En diagnóstico':'En proceso'}[t.state];
 modal(`Ficha ${t.num} ${badge(t.state)}`,`<p><b>Propietario:</b> ${ownerName(o)} · <b>RUT:</b> ${rutShow(o)}<br><b>Equipo:</b> ${d.tipo} ${esc(d.marca)} ${esc(d.modelo)} (${esc(d.serie||d.interno)})<br><b>Servicios:</b> ${t.services.join(', ')}<br><b>Accesorios:</b> ${esc(t.acc)||'—'} · <b>Observaciones:</b> ${esc(t.obs)||'—'}</p>
  ${t.state==='Resguardo legal'?`<p class="legal"><b>Resguardo legal.</b> Se detectó contenido que requiere revisión. No se examina, copia, reenvía ni borra contenido del equipo. ${ME.role==='admin'?`<button class="btn s" onclick="tkRelease('${id}')">Levantar resguardo</button>`:'Solo el administrador puede levantar el resguardo.'}</p>`:''}
  ${ME.role!=='tecnico'?`<label>Técnico asignado</label><select onchange="tkAsg('${id}',this.value)"><option value="">Sin asignar</option>${DB.users.filter(u=>u.role==='tecnico'&&u.active).map(u=>`<option value="${u.id}" ${u.id===t.tech?'selected':''}>${esc(u.name)}</option>`).join('')}</select>`:''}
  <h4>Prueba inicial</h4><p class="mut">${TESTS.map(x=>x+': '+(t.initial[x]||'—')).join(' · ')}${t.iobs?'<br>'+esc(t.iobs):''}</p>
  <h4>Checklist</h4><div id="ckw">${chkHTML(t,ed)}</div>${ed?`<div id="addw">${addPanel(t)}</div>`:''}
  <h4>Registro fotográfico</h4><div id="fotw"></div>
  <label>Observaciones técnicas y problemas detectados</label><textarea id="tob" maxlength="500" ${ed?'':'disabled'}>${esc(t.techObs)}</textarea>
  <h4>Prueba de funcionamiento final</h4><div class="tw"><table>${TESTS.map((x,n)=>`<tr><td>${x}<td>${sel('ft'+n,t.final[x]||'',ed)}</tr>`).join('')}</table></div><textarea id="fob" maxlength="500" placeholder="Observaciones finales" ${ed?'':'disabled'}>${esc(t.finalObs)}</textarea>
  <label><input type="checkbox" id="jt" ${t.joint?'checked':''} ${ed?'':'disabled'}>La prueba de funcionamiento se realizó junto al propietario</label>
  <div class="row">${ed?`<button class="btn" onclick="tkSave('${id}',1)">Guardar avance</button>${nx?`<button class="btn" onclick="tkNext('${id}')">Avanzar a: ${nx}</button>`:''}<button class="btn p" onclick="tkFinish('${id}')">Finalizar atención</button>`:''}${['En diagnóstico','En proceso'].includes(t.state)&&ME.role!=='recepcion'?`<button class="btn" onclick="tkLegal('${id}')">Registrar resguardo legal</button>`:''}<button class="btn" onclick="closeM()">Cerrar</button></div>
  <h4>Historial de estados</h4><p class="mut">${t.history.map(h=>`${h.date}: ${esc(h.state)} · ${esc(h.by)}`).join(' → ')}</p>`,1);fotoInit(id);}
function tkLegal(id){const t=tk(id);if(!tkAllowed(t))return;if(!['En diagnóstico','En proceso'].includes(t.state))return toast('El resguardo solo se registra en diagnóstico o proceso','e');
 confirmBox('¿Registrar resguardo legal? Se anotará solo la fecha y que se detectó contenido que requiere revisión; no se copiará ni describirá el contenido.',()=>{t.legal={fecha:new Date().toISOString(),por:ME.id,nota:'Contenido detectado que requiere revisión; no se examina ni se copia'};setState(t,'Resguardo legal');audit('Resguardo legal registrado',t.num);save();closeM();refresh();toast('Resguardo registrado y ficha bloqueada');});}
function tkRelease(id){if(ME.role!=='admin')return toast('Solo el administrador puede levantar el resguardo','e');const t=tk(id);
 confirmBox('¿Levantar el resguardo legal y volver la ficha a "En proceso"? Debe existir autorización institucional previa.',()=>{t.legal=null;setState(t,'En proceso');audit('Resguardo legal levantado',t.num);save();closeM();refresh();toast('Resguardo levantado');});}
function ckSet(id,k,c){resSet(id,k,c?'Completado':'Pendiente');}
function tkAsg(id,u){tk(id).tech=u;audit('Técnico asignado',`${tk(id).num} → ${usr(u)?.name||'sin asignar'}`);save();refresh();toast('Técnico asignado');}
function tkSave(id,msg){const t=tk(id);if(!tkAllowed(t))return false;t.techObs=cut($('#tob').value,500);t.finalObs=cut($('#fob').value,500);t.joint=$('#jt').checked;TESTS.forEach((x,n)=>t.final[x]=$('#ft'+n).value);save();if(msg){audit('Avance guardado',t.num);toast('Avance guardado');}}
function tkNext(id){if(tkSave(id)===false)return;const t=tk(id);setState(t,{'Registrado':'Pendiente de revisión','Pendiente de revisión':'En diagnóstico','En diagnóstico':'En proceso'}[t.state]);refresh();tkOpen(id);toast('Estado actualizado');}
function tkFinish(id){if(tkSave(id)===false)return;const t=tk(id),n=pending(t).length,e=m=>toast(m,'e');
 if(t.state!=='En proceso')return e('La atención debe estar "En proceso" para finalizar.');
 if(n)return e(`Hay ${n} tarea(s) obligatoria(s) pendiente(s), no realizada(s) o sin justificar.`);
 if(TESTS.some(x=>!t.final[x]))return e('Complete la prueba de funcionamiento final.');
 if(!t.joint)return e('Confirme la prueba realizada junto al propietario.');
 setState(t,'Finalizado');audit('Atención finalizada',t.num);closeM();refresh();toast('Atención finalizada');}
 
const TIPOC={predeterminado:'b0',personalizado:'b2',puntual:'b5'};
const bar=p=>`<div class="pb"><div style="width:${p}%"></div></div>`;
function chkHTML(t,ed){const all=items(t),p=pct(t,all);
 return `<div class="card"><b>Progreso general: ${p}%</b>${bar(p)}</div>`+secs(t).map(c=>{const L=c.tareas,q=pct(t,L);
  return `<div class="card"><b>${esc(c.nombre)}</b> <span class="b ${TIPOC[c.tipo]}">${c.tipo}</span> · ${L.length} tarea(s) · ${q}% · <span class="mut">${q===100?'Completo':'En curso'}</span>${bar(q)}${L.map(a=>rowT(t,a,ed)).join('')}</div>`}).join('');}
const rowT=(t,a,ed)=>{const x=resOf(t,a.k);return `<div class="tk"><div><b>${esc(a.x)}</b> ${a.opt?'<i class="mut">(opcional)</i>':'<span class="req">*</span>'}<br><span class="mut">${esc(a.d)}</span></div><select class="rs ${RC[x.r]}" ${ed?'':'disabled'} onchange="resSet('${t.id}','${a.k}',this.value)">${RES.map(o=>`<option ${o===x.r?'selected':''}>${o}</option>`).join('')}</select><input maxlength="200" placeholder="Observación" value="${esc(x.o)}" ${ed?'':'disabled'} onchange="obsSet('${t.id}','${a.k}',this.value)"></div>`};
function chkRender(t){$('#ckw').innerHTML=chkHTML(t,true);$('#addw').innerHTML=addPanel(t);}
function resSet(id,k,r){const t=tk(id);if(!tkAllowed(t))return;t.res[k]={...resOf(t,k),r};t.checklist[k]=r==='Completado';save();chkRender(t);}
function obsSet(id,k,o){const t=tk(id);if(!tkAllowed(t))return;t.res[k]={...resOf(t,k),o:cut(o,200)};save();chkRender(t);}
function addPanel(t){const av=DB.plantillas.filter(p=>p.estado==='Activa'&&!t.extra.some(c=>c.origen===p.id));
 return `<h4>Agregar checklist adicional</h4>${av.map(p=>`<label><input type="checkbox" class="pl" value="${p.id}">${esc(p.nombre)} <span class="b b3">${esc(p.cat)}</span> <span class="mut">${p.tareas.length} tareas</span></label><br>`).join('')||'<p class="mut">No hay plantillas disponibles para agregar.</p>'}${av.length?`<button class="btn" onclick="chAdd('${t.id}')">Agregar seleccionadas</button>`:''}
 <h4>Agregar tarea puntual</h4><input id="pkn" maxlength="120" placeholder="Nombre de la tarea *"><input id="pkd" maxlength="200" placeholder="Descripción"><select id="pko"><option value="1">Obligatoria</option><option value="0">Opcional</option></select><button class="btn" onclick="pkAdd('${t.id}')">Agregar tarea puntual</button>`;}
function chAdd(id){if(!tkAllowed(tk(id)))return;const t=tk(id),ids=[...document.querySelectorAll('.pl:checked')].map(x=>x.value);if(!ids.length)return toast('Seleccione al menos una plantilla','e');
 ids.forEach(i=>{const p=DB.plantillas.find(x=>x.id===i);if(p&&!t.extra.some(c=>c.origen===i))t.extra.push({id:uid('c'),tipo:'personalizado',origen:i,nombre:p.nombre,cat:p.cat,fecha:today(),tareas:p.tareas.map(a=>({id:uid('k'),nombre:a.nombre,desc:a.desc,obl:a.obl}))});});
 save();chkRender(t);toast('Checklist agregado a la atención');}
function pkAdd(id){if(!tkAllowed(tk(id)))return;const t=tk(id),n=$('#pkn').value.trim();if(!n)return toast('Indique el nombre de la tarea','e');
 let c=t.extra.find(x=>x.tipo==='puntual');if(!c){c={id:uid('c'),tipo:'puntual',origen:null,nombre:'Tareas puntuales',cat:'Otros',fecha:today(),tareas:[]};t.extra.push(c);}
 c.tareas.push({id:uid('k'),nombre:cut(n,120),desc:cut($('#pkd').value,200),obl:$('#pko').value==='1'});save();chkRender(t);toast('Tarea puntual agregada');}
