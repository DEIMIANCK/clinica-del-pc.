let ME=null;
/* Cargos: menú agrupado por actividad. El menú, los permisos y el panel salen de esta única definición. */
const NAV={
 admin:[['Operación',['qr','owners','devices','recep','tickets','deliveries','history']],['Configuración y control',['templates','surveys','users','audit']]],
 recepcion:[['Ingreso de equipos',['qr','owners','devices','recep']],['Seguimiento',['tickets','history']],['Entrega',['deliveries']]],
 tecnico:[['Mi trabajo',['tickets']],['Consulta',['history']]]};
const MENU=Object.fromEntries(Object.keys(NAV).map(r=>[r,['dash',...NAV[r].flatMap(g=>g[1])]]));
const ROLE_DESC={
 admin:'Supervisa toda la operación: asigna técnicos, gestiona usuarios, plantillas y datos personales, revisa auditoría y encuestas, y resuelve los resguardos legales y los equipos no retirados.',
 recepcion:'Atiende al propietario: registra propietarios y equipos, crea la ficha con la prueba inicial, asigna técnico, consulta el avance y coordina la entrega. No realiza trabajo técnico ni edita datos personales.',
 tecnico:'Diagnostica y repara los equipos que tiene asignados: checklist, fotografías, pruebas inicial y final, observaciones y resguardo legal. No ve el RUT ni el teléfono del propietario.'};
const LBLR={recepcion:{tickets:['🛠️','Seguimiento de fichas']},tecnico:{tickets:['🛠️','Mis atenciones'],history:['🕘','Historial de equipos']}};
const lbl=(r,k)=>LBLR[r]?.[k]||LBL[k];
/* Cada acción valida el rol aunque se invoque directamente; los intentos denegados quedan en auditoría */
function need(...roles){if(ME&&roles.includes(ME.role))return true;audit('Acción no autorizada',`${ME?.user||'sin sesión'} (${ME?.role||'-'})`);toast('Su rol no tiene permiso para esta acción','e');return false;}
const LBL={dash:['📊','Panel principal'],qr:['📱','Registro mediante QR'],owners:['👤','Propietarios'],devices:['💻','Dispositivos'],recep:['📥','Recepción de equipos'],tickets:['🛠️','Atenciones técnicas'],deliveries:['📦','Entrega de equipos'],history:['🕘','Historial'],surveys:['⭐','Encuestas'],users:['🔑','Usuarios'],templates:['📋','Plantillas de checklist'],audit:['🧾','Auditoría']};
const ROLE={admin:'Administrador',recepcion:'Recepcionista',tecnico:'Técnico'};
/* H2 · A.8.5: bloqueo de 5 minutos tras 5 intentos fallidos */
const MAX_INT=5,BLOQ_MS=5*60*1000;
/* H1 · A.8.5 y A.5.15: sesión con token aleatorio y expiración por 30 minutos de inactividad */
const SES_MS=30*60*1000;
function newSession(u){const t=rndHex(24);DB.sessions[t]={uid:u.id,exp:Date.now()+SES_MS};sessionStorage.cpc_tok=t;sessionStorage.removeItem('cpc_me');save();}
function getSession(){const t=sessionStorage.cpc_tok,s=t&&DB.sessions?.[t];if(!s)return null;if(s.exp<Date.now()){delete DB.sessions[t];save();return null;}return s;}
function touchSession(){const s=getSession();if(s){s.exp=Date.now()+SES_MS;save();}}
async function login(e){e.preventDefault();const un=$('#lu').value.trim(),L=DB.lock[un]||{n:0,hasta:0};
 if(L.hasta>Date.now()){audit('Intento durante bloqueo',un);return $('#lerr').textContent=`Cuenta bloqueada por intentos fallidos. Intente en ${Math.ceil((L.hasta-Date.now())/60000)} min.`;}
 const u=DB.users.find(x=>x.user===un);const ok=u&&await verifyPass($('#lp').value,u.pass);
 if(!u||!ok){L.n=(L.hasta&&L.hasta<=Date.now())?1:L.n+1;L.hasta=0;if(L.n>=MAX_INT){L.hasta=Date.now()+BLOQ_MS;L.n=0;}DB.lock[un]=L;
  audit(L.hasta?'Cuenta bloqueada por intentos fallidos':'Inicio de sesión fallido',un);
  return $('#lerr').textContent=L.hasta?'Demasiados intentos fallidos: cuenta bloqueada por 5 minutos.':`Usuario o contraseña incorrectos (intento ${L.n} de ${MAX_INT}).`;}
 if(!u.active){audit('Acceso bloqueado a cuenta desactivada',u.user);return $('#lerr').textContent='La cuenta está desactivada.';}
 delete DB.lock[un];if(needsRehash(u.pass)){u.pass=await hashPass($('#lp').value);audit('Contraseña actualizada a PBKDF2',u.user);}
 ME=u;newSession(u);audit('Inicio de sesión',u.user);enter();}
function enter(){$('#login').hidden=true;$('#app').hidden=false;$('#who').textContent=`${ME.name} · ${ROLE[ME.role]}`;
 $('#nav').innerHTML=`<a id="n_dash" onclick="go('dash')">${LBL.dash[0]} ${LBL.dash[1]}</a>`+NAV[ME.role].map(g=>`<div class="ns">${g[0]}</div>`+g[1].map(k=>{const l=lbl(ME.role,k);return `<a id="n_${k}" onclick="go('${k}')">${l[0]} ${l[1]}</a>`}).join('')).join('')+(ME.role==='admin'?`<a onclick="resetDB()">♻️ Restaurar datos de prueba</a>`:'');go('dash');}
function logout(){if(ME)audit('Cierre de sesión',ME.user);const t=sessionStorage.cpc_tok;if(t&&DB.sessions){delete DB.sessions[t];save();}sessionStorage.clear();location.reload();}
function resetDB(){confirmBox('¿Restaurar los datos de prueba originales? Se perderán todos los cambios.',()=>{localStorage.removeItem(KEY);sessionStorage.clear();fClear().catch(()=>0).then(()=>location.reload());});}
