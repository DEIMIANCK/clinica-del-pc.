/* ===== Teléfono: formato automático +56 9 1234 5678 ===== */
const telDig=v=>String(v||'').replace(/\D/g,'');
function telFmt(v){let d=telDig(v);while(d.startsWith('56'))d=d.slice(2);d=d.slice(0,9);if(!d)return '';
 if(d[0]==='9'){const r=d.slice(1);return '+56 9'+(r?' '+r.slice(0,4)+(r.length>4?' '+r.slice(4):''):'');}
 const a=d[0]==='2'?1:2,x=d.slice(0,a),r=d.slice(a);
 return '+56 '+x+(r?' '+(r.length>4?r.slice(0,r.length-4)+' '+r.slice(-4):r):'');}
const telNat=v=>{let d=telDig(v);if(d.length>9&&d.startsWith('56'))d=d.slice(2);return d;};
const phoneOk=v=>telNat(v).length===9;
function telMask(el){const pos=el.selectionStart??el.value.length,fin=pos>=el.value.length,sig=telDig(el.value.slice(0,pos)).length,f=telFmt(el.value);el.value=f;
 let p=f.length;if(!fin){let n=0;p=0;for(let i=0;i<f.length&&n<sig;i++){if(/\d/.test(f[i]))n++;p=i+1;}}
 try{el.setSelectionRange(p,p);}catch(_){}
 el.classList.remove('rbad');el.classList.toggle('rok',phoneOk(f));}
document.addEventListener('input',e=>{if(e.target.matches?.('[data-tel]'))telMask(e.target);});
document.addEventListener('focusout',e=>{const el=e.target;if(el.matches?.('[data-tel]')&&el.value&&!phoneOk(el.value))el.classList.add('rbad');});

/* ===== Consulta pública del estado del equipo (N° de ficha + RUT) ===== */
const EST_PASOS=['Recibido','En diagnóstico','En proceso','Listo para retiro','Entregado'];
const EST_MSG=['Su equipo fue recibido y está en espera de revisión.','Un técnico está revisando su equipo.','Su equipo está recibiendo la mantención o reparación.','Su equipo está listo para retiro. Si aún no coordinó la entrega, comuníquese con la clínica.','Su equipo fue entregado. ¡Gracias por confiar en nosotros!'];
const estPaso=s=>({'Registrado':0,'Pendiente de revisión':0,'En diagnóstico':1,'En proceso':2,'Finalizado':3,'Pendiente de entrega':3,'Entregado':4})[s];
const fechaDMA=iso=>String(iso||'').split('-').reverse().join('-');
function fichaFmt(v){const s=String(v||'').trim().toUpperCase().replace(/\s/g,'');if(/^\d+$/.test(s))return 'F-'+s.padStart(4,'0');const m=s.match(/^F-?(\d+)$/);return m?'F-'+m[1].padStart(4,'0'):s;}
function estadoOpen(){modal('Consultar estado de mi equipo',`<p class="mut">Ingrese el número de ficha que le entregaron en Recepción y el RUT del propietario.</p><label>N° de ficha *</label><input id="es_n" placeholder="Ej.: F-0003" maxlength="10" autocomplete="off"><label>RUT del propietario *</label><input id="es_r" placeholder="Ej.: 12.345.678-5" maxlength="12" data-rut autocomplete="off"><div id="es_e" class="err"></div><div class="row"><button class="btn" onclick="closeM()">Cerrar</button><button class="btn p" onclick="estadoVer()">Consultar</button></div><div id="es_res"></div>`);}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.id==='es_r'||e.target.id==='es_n'))estadoVer();});
function estadoVer(){const e=m=>{$('#es_e').textContent=m;$('#es_res').innerHTML='';};
 let L={n:0,hasta:0};try{L=JSON.parse(localStorage.getItem('cpc_est')||'null')||L;}catch(_){}
 if(L.hasta>Date.now())return e(`Demasiados intentos. Intente nuevamente en ${Math.ceil((L.hasta-Date.now())/60000)} min.`);
 const num=fichaFmt($('#es_n').value),rut=normRut($('#es_r').value);
 if(!$('#es_n').value.trim()||!rut)return e('Ingrese el N° de ficha y un RUT válido.');
 const t=DB.tickets.find(x=>x.num===num),o=t&&own(t.ownerId);
 if(!t||!o||o.anon||normRut(o.rut)!==rut){L.n=(L.n||0)+1;if(L.n>=5){L.hasta=Date.now()+2*60000;L.n=0;}try{localStorage.setItem('cpc_est',JSON.stringify(L));}catch(_){}
  audit('Consulta pública fallida',num);return e('No encontramos una ficha con esos datos. Revise el N° de ficha y el RUT.');}
 try{localStorage.removeItem('cpc_est');}catch(_){}
 audit('Consulta pública de estado',t.num);$('#es_e').textContent='';
 const d=dev(t.deviceId),cur=estPaso(t.state),ult=t.history[t.history.length-1];
 let h;
 if(t.state==='Resguardo legal')h='<div class="legal">Su equipo está en revisión interna. Comuníquese con la clínica para más información.</div>';
 else if(t.state==='No retirado')h='<div class="legal">Su equipo no fue retirado dentro del plazo. Comuníquese con la clínica.</div>';
 else{const fe=EST_PASOS.map((_,i)=>{const x=t.history.find(y=>estPaso(y.state)===i);return x?fechaDMA(x.date):'';});
  h=`<div class="tlv">${EST_PASOS.map((p,i)=>{const ok=i<cur||cur===4;return `<div class="s ${ok?'done':i===cur?'cur':''}"><i>${ok?'✓':i+1}</i>${p}<br><small>${fe[i]}</small></div>`;}).join('')}</div><p><b>${EST_MSG[cur]}</b></p>`;}
 $('#es_res').innerHTML=`<hr><p><b>Ficha ${esc(t.num)}</b> · ${esc(d.tipo)} ${esc(d.marca)} ${esc(d.modelo)}<br><span class="mut">Ingreso: ${fechaDMA(t.date)}${ult?' · Última actualización: '+fechaDMA(ult.date):''}</span></p>${h}`;}

/* ===== Etiqueta imprimible del equipo (sin datos personales) ===== */
function etiqueta(devId,tid){const d=dev(devId),t=tid?tk(tid):null;if(!d||!d.interno)return toast('Equipo no encontrado','e');
 const q=qrcode(0,'M');q.addData(d.interno);q.make();
 window._etq=`<div class="etq"><div class="etqq">${q.createSvgTag({scalable:true,margin:0})}</div><div><b>${esc(d.interno)}</b>${t?`<small>Ficha ${esc(t.num)}</small>`:''}<small>${esc(d.tipo)} ${esc(d.marca)} ${esc(d.modelo)}</small><small>Serie: ${esc(d.serie)||'sin serie'}</small><small>Clínica del PC · INACAP</small></div></div>`;
 modal('Etiqueta del equipo',`<p class="mut">Solo incluye datos del equipo, sin datos personales. Imprímala y péguela en el computador.</p>${_etq}<div class="row"><button class="btn" onclick="closeM()">Cerrar</button><button class="btn p" onclick="etqPrint()">🖨️ Imprimir</button></div>`);}
function etqPrint(){let p=$('#plabel');if(!p){p=document.createElement('div');p.id='plabel';document.body.append(p);}
 p.innerHTML=window._etq;document.body.classList.add('print-label');
 const fin=()=>{document.body.classList.remove('print-label');p.innerHTML='';window.removeEventListener('afterprint',fin);};
 window.addEventListener('afterprint',fin);window.print();}

/* ===== Aviso por WhatsApp con el mensaje ya escrito (editable antes de enviar) ===== */
const urlEstado=()=>{const u=typeof qrUrl==='function'?qrUrl():'';return /^https?:/i.test(u)?u.split('#')[0]+'#estado':'';};
function waLink(ph,msg){const d=telNat(ph);return d.length===9?'https://wa.me/56'+d+'?text='+encodeURIComponent(msg):'';}
function waModal(id,tipo){if(!need('admin','recepcion'))return;const t=tk(id),o=own(t.ownerId),d=dev(t.deviceId),ph=t.delivery?.phone||o.phone||'';
 const nom=cut(o.name,80).split(' ')[0]||'',eq=`${d.marca} ${d.modelo}`.trim(),ue=urlEstado();
 const msg=tipo==='recibido'
  ?`Hola ${nom}, le escribimos de la Clínica del PC (INACAP). Recibimos su equipo ${eq}. Su N° de ficha es ${t.num}.${ue?` Puede consultar el estado en ${ue} con ese número y su RUT.`:''} ¡Gracias!`
  :`Hola ${nom}, le escribimos de la Clínica del PC (INACAP). Su equipo ${eq} (ficha ${t.num}) ya está listo para retiro. Por favor responda este mensaje para coordinar la entrega y recuerde traer su cédula de identidad. ¡Gracias!`;
 window._wa={id,ph};const ok=phoneOk(ph);
 modal('Avisar por WhatsApp',`<p><b>Para:</b> ${esc(o.name)} · ${esc(ph)||'sin teléfono'}</p><label>Mensaje (puede editarlo antes de enviar)</label><textarea id="wam" rows="7" maxlength="600">${esc(msg)}</textarea><div id="wae" class="err">${ok?'':'El teléfono no es válido o no está registrado: corríjalo antes de enviar.'}</div><div class="row"><button class="btn" onclick="${tipo==='recibido'?'fichaCreada':'dlOpen'}('${id}')">← Volver</button><button class="btn p" ${ok?'':'disabled'} onclick="waOpen()">💬 Abrir WhatsApp</button></div>`);}
function waOpen(){if(!need('admin','recepcion'))return;const w=window._wa,t=tk(w.id),txt=cut($('#wam').value,600),u=waLink(w.ph,txt);
 if(!txt)return $('#wae').textContent='Escriba un mensaje.';if(!u)return $('#wae').textContent='El teléfono no es válido.';
 window.open(u,'_blank','noopener');audit('Aviso por WhatsApp preparado',t.num);toast('Se abrió WhatsApp. Si envió el aviso, registre el intento de contacto en Entrega.');}

/* ===== Ficha creada: número para el propietario, etiqueta y comprobante ===== */
function fichaCreada(id){const t=tk(id),d=dev(t.deviceId);
 modal('Ficha creada',`<div class="card" style="text-align:center"><div class="mut">N° de ficha</div><div style="font-size:34px;font-weight:700;color:var(--r)">${esc(t.num)}</div><div>${esc(d.tipo)} ${esc(d.marca)} ${esc(d.modelo)} · ${esc(d.interno)}</div></div><p class="mut">Entregue este número al propietario: con él y su RUT puede consultar el estado de su equipo desde «Consultar estado de mi equipo».</p><div class="row"><button class="btn" onclick="etiqueta('${d.id}','${t.id}')">🏷️ Imprimir etiqueta</button><button class="btn" onclick="waModal('${t.id}','recibido')">💬 Comprobante por WhatsApp</button></div><div class="row"><button class="btn p" onclick="closeM()">Listo</button></div>`);}

/* ===== Buscador global (Ctrl+K) ===== */
let GS={i:0,L:[]};
function gsOpen(){if(!ME)return;modal('Buscar',`<input id="gsq" placeholder="Ficha, equipo, serie${ME.role!=='tecnico'?', propietario o RUT':''}…" autocomplete="off" oninput="gsRun(this.value)" onkeydown="gsKey(event)"><div id="gsl" style="max-height:55vh;overflow:auto"></div><p class="mut">↑ ↓ moverse · Enter abrir · Esc cerrar</p>`,1);gsRun('');$('#gsq').focus();}
function gsRun(q){q=String(q||'').trim();const el=$('#gsl');GS={i:0,L:[]};
 if(q.length<2){el.innerHTML='<p class="mut">Escriba al menos 2 caracteres.</p>';return;}
 const ql=q.toLowerCase(),staff=ME.role!=='tecnico',lookRut=/^[\d.\-kK\s]+$/.test(q),rq=rutNum(q),useRut=staff&&lookRut&&rq.length>=4,G=[];
 const T=myTickets().filter(t=>{const d=dev(t.deviceId),o=own(t.ownerId);return [t.num,t.state,t.services.join(' '),d.tipo,d.marca,d.modelo,d.serie,d.interno,staff&&!o.anon?o.name:''].join(' ').toLowerCase().includes(ql)||(useRut&&!o.anon&&rutNum(o.rut).includes(rq));}).slice(0,8);
 if(T.length)G.push(['Fichas',T.map(t=>({a:`<b>${esc(t.num)}</b> · ${esc(dev(t.deviceId).marca)} ${esc(dev(t.deviceId).modelo)}${staff?' · '+ownerName(own(t.ownerId)):''}`,b:badge(t.state),go:()=>tkOpen(t.id)}))]);
 const D=DB.devices.filter(d=>match(d,q)).slice(0,6);
 if(D.length)G.push(['Equipos',D.map(d=>({a:`<b>${esc(d.interno)}</b> · ${esc(d.tipo)} ${esc(d.marca)} ${esc(d.modelo)}`,b:`<span class="mut">${esc(d.serie)||'sin serie'}</span>`,go:()=>{HQ=d.interno;go('history');}}))]);
 if(staff){const O=DB.owners.filter(o=>!o.anon&&((o.name+' '+o.comuna).toLowerCase().includes(ql)||(useRut&&rutNum(o.rut).includes(rq)))).slice(0,6);
  if(O.length)G.push(['Propietarios',O.map(o=>({a:`<b>${esc(o.name)}</b> · ${esc(o.comuna)||'—'}`,b:`<span class="mut">${rutShow(o)}</span>`,go:()=>{go('owners');const i=document.querySelector('#main input');if(i){i.value=q;i.dispatchEvent(new Event('input'));}}}))]);}
 let n=0;el.innerHTML=G.map(g=>`<div class="gsg">${g[0]}</div>`+g[1].map(r=>{GS.L.push(r);return `<div class="gsr ${n===0?'on':''}" data-i="${n}" onclick="gsGo(${n++})"><span>${r.a}</span><span>${r.b}</span></div>`;}).join('')).join('')||'<p class="mut">Sin resultados.</p>';}
function gsGo(n){const r=GS.L[n];if(!r)return;closeM();r.go();}
function gsKey(e){if(e.key==='Escape'){closeM();return;}if(!GS.L.length)return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();GS.i=(GS.i+(e.key==='ArrowDown'?1:-1)+GS.L.length)%GS.L.length;
  document.querySelectorAll('.gsr').forEach((r,i)=>{r.classList.toggle('on',i===GS.i);if(i===GS.i)r.scrollIntoView({block:'nearest'});});}
 if(e.key==='Enter'){e.preventDefault();gsGo(GS.i);}}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&typeof ME!=='undefined'&&ME&&!$('#app').hidden){e.preventDefault();gsOpen();}});

/* ===== Ayuda por pantalla ===== */
const HELP={
 dash:{all:['Aquí ve el resumen de su cargo y los pendientes que le corresponden: «Ir» lo lleva directo al módulo.','Los contadores consideran solo las fichas que usted puede ver.','Use 🔍 Buscar (Ctrl+K) para encontrar una ficha, un equipo o un propietario desde cualquier pantalla.']},
 qr:{all:['Muestre este código al propietario: al escanearlo con su celular se abre el formulario de registro.','El formulario tiene 4 pasos: autorización, datos, políticas y equipo. Sin autorización no se puede registrar el equipo.','Para que funcione en un celular, la dirección del campo debe ser la IP de este equipo en la red (no «localhost»).','«Simular escaneo del QR» abre el mismo formulario aquí, para probar o registrar en el mesón.']},
 owners:{recepcion:['Consulte propietarios y registre nuevos con «+ Registrar propietario» (el formulario es el mismo del QR).','«Validar QR» confirma que usted verificó los datos con la cédula del propietario.','Usted no puede editar ni eliminar datos personales: eso lo hace el administrador.'],admin:['Aquí gestiona los datos personales de los propietarios: editar, validar o eliminar (solo si no tienen equipos).','La columna «Políticas aceptadas» muestra cuándo aceptó el propietario.','Cada cambio queda en Auditoría.']},
 devices:{all:['Lista de equipos registrados: busque por serie, ID interno, marca o modelo.','«+ Registrar dispositivo» agrega un equipo a un propietario existente.','🏷️ Etiqueta imprime el ID interno (con código QR) para pegarlo en el equipo; no incluye datos personales.','Recepción puede corregir datos del equipo; solo el administrador puede eliminarlo.']},
 recep:{all:['1. Escriba el RUT que muestra la cédula del propietario: el sistema lo busca y lo valida.','2. Elija el equipo o registre uno nuevo.','3. Marque los servicios solicitados y complete la prueba de funcionamiento inicial.','4. «Crear ficha de atención»: verá el N° de ficha, con opciones para imprimir la etiqueta y enviar el comprobante por WhatsApp.','Si el RUT no está registrado, use «Registrar propietario»: el formulario se abre con el RUT ya escrito.']},
 tickets:{recepcion:['Consulte el avance de cada ficha: la columna «Avance» muestra cuánto del checklist está resuelto.','Abra una ficha para asignar o cambiar el técnico.','Usted no edita el trabajo técnico: lo registra el técnico.'],tecnico:['Aquí están sus fichas y las que aún no tienen técnico; al abrir una sin técnico queda asignada a usted.','Dentro de la ficha complete el checklist, suba fotos, anote observaciones y haga la prueba final.','Lo que escribe se guarda solo; la barra superior muestra cuánto del checklist lleva.','Para finalizar: tareas obligatorias resueltas, prueba final completa y prueba junto al propietario confirmada.','Si detecta contenido que requiere revisión, use «Registrar resguardo legal»; no copie ni describa el contenido.'],admin:['Supervise las fichas y asigne técnicos desde cada ficha.','Solo usted puede levantar un resguardo legal, con autorización institucional previa.','También puede intervenir en el trabajo técnico como respaldo.']},
 deliveries:{all:['Lista los equipos finalizados que esperan retiro.','1) Coordinación: confirme teléfono y fecha. 2) Registre cada intento de contacto; puede avisar con 💬 WhatsApp (mensaje ya escrito y editable). 3) Al retirar, indique si es el propietario o un tercero y confirme la prueba conjunta.','Tras 3 intentos sin respuesta, el administrador puede marcar «No retirado» y, vencido el plazo, anonimizar los datos personales.']},
 history:{all:['Busque un equipo por serie, ID interno, tipo, marca o modelo.','Muestra todas las atenciones del equipo y sus fotografías.'],tecnico:['Busque un equipo por serie, ID interno, tipo, marca o modelo.','Muestra las atenciones anteriores y sus fotografías. No muestra datos de los propietarios.']},
 templates:{all:['Biblioteca de checklists reutilizables. Al agregarlos a una atención se copian a la ficha.','Los cambios posteriores a una plantilla no afectan atenciones anteriores.']},
 surveys:{all:['Respuestas de las encuestas de satisfacción de los propietarios y sus promedios.']},
 users:{all:['Cree cuentas y asigne el cargo: Administrador, Recepcionista o Técnico.','Desactive una cuenta en vez de eliminarla. Las contraseñas nuevas requieren mínimo 8 caracteres.']},
 audit:{all:['Registro de eventos sensibles: inicios de sesión, cambios de estado, consultas públicas, accesos denegados y anonimizaciones.','Se conservan los últimos 500 eventos. No se guardan contraseñas ni contenido de las fichas.']}};
function ayuda(){if(!ME)return;const h=HELP[cur]||{all:[]},L=h[ME.role]||h.all||[];
 modal('¿Qué hago aquí? · '+lbl(ME.role,cur)[1],`<p class="mut">Cargo: ${ROLE[ME.role]}</p><ul class="help">${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p class="mut">Atajo: <b>Ctrl+K</b> abre el buscador desde cualquier pantalla.</p><div class="row"><button class="btn p" onclick="closeM()">Entendido</button></div>`);}

/* ===== Guardado automático del avance de la ficha ===== */
let AUTO={t:null,id:null,dirty:false};
function autoInit(id,ed){clearTimeout(AUTO.t);AUTO={t:null,id:ed?id:null,dirty:false};if(!ed)return;
 ['#tob','#fob','#jt',...TESTS.map((_,n)=>'#ft'+n)].forEach(s=>{const el=$(s);if(el){el.addEventListener('input',autoSched);el.addEventListener('change',autoSched);}});}
function autoSched(){AUTO.dirty=true;clearTimeout(AUTO.t);const s=$('#autost');if(s)s.textContent='Escribiendo…';AUTO.t=setTimeout(autoFlush,800);}
function autoFlush(){clearTimeout(AUTO.t);if(!AUTO.dirty||!AUTO.id||!$('#tob'))return;const t=tk(AUTO.id);if(!t||!tkAllowed(t))return;
 t.techObs=cut($('#tob').value,500);t.finalObs=cut($('#fob').value,500);t.joint=$('#jt').checked;
 TESTS.forEach((x,n)=>{const v=$('#ft'+n);if(v)t.final[x]=v.value;});
 touchSession();save();AUTO.dirty=false;const s=$('#autost');if(s)s.textContent='✔ Guardado automáticamente a las '+new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'});}
window.addEventListener('pagehide',()=>{if(AUTO.dirty)autoFlush();});
