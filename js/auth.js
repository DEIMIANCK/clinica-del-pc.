let ME=null;
const MENU={admin:['dash','qr','owners','devices','recep','tickets','templates','deliveries','history','surveys','audit','users'],recepcion:['dash','qr','owners','devices','recep','tickets','deliveries','history'],tecnico:['dash','tickets','history']};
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
 $('#nav').innerHTML=MENU[ME.role].map(k=>`<a id="n_${k}" onclick="go('${k}')">${LBL[k][0]} ${LBL[k][1]}</a>`).join('')+(ME.role==='admin'?`<a onclick="resetDB()">♻️ Restaurar datos de prueba</a>`:'');go('dash');}
function logout(){if(ME)audit('Cierre de sesión',ME.user);const t=sessionStorage.cpc_tok;if(t&&DB.sessions){delete DB.sessions[t];save();}sessionStorage.clear();location.reload();}
function resetDB(){confirmBox('¿Restaurar los datos de prueba originales? Se perderán todos los cambios.',()=>{localStorage.removeItem(KEY);sessionStorage.clear();fClear().catch(()=>0).then(()=>location.reload());});}
