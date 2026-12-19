V.users=()=>`<h2>Usuarios</h2><button class="btn p" onclick="usForm()">+ Crear usuario</button><div class="card tw"><table><tr><th>Nombre<th>Usuario<th>Rol<th>Estado<th></tr>${DB.users.map(u=>`<tr><td>${esc(u.name)}<td>${esc(u.user)}<td>${ROLE[u.role]}<td>${u.active?'Activo':'Inactivo'}<td><button class="btn s" onclick="usForm('${u.id}')">Editar</button> <button class="btn s" onclick="usTog('${u.id}')">${u.active?'Desactivar':'Activar'}</button></tr>`).join('')}</table></div>`;
/* Creación en lote: máximo de cuentas por creación según el rol (el administrador siempre de a una) y prefijos de nombre/usuario */
const US_MAX={recepcion:5,tecnico:10};
const US_BASE={recepcion:['Recepcionista','recepcionista'],tecnico:['Técnico','tecnico']};
/* Contraseña al azar de 12 caracteres (sin 0/O/1/l/I para evitar confusiones); muestreo sin sesgo con crypto.getRandomValues */
const PW_AL='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
function rndPass(n=12){const lim=256-256%PW_AL.length,o=[];while(o.length<n){const a=new Uint8Array(n*2);crypto.getRandomValues(a);for(const b of a)if(b<lim&&o.length<n)o.push(PW_AL[b%PW_AL.length]);}
 const s=o.join('');return /[A-Z]/.test(s)&&/[a-z]/.test(s)&&/\d/.test(s)?s:rndPass(n);}
/* Plan de cuentas: continúa la numeración después del mayor número que ya exista (Recepcionista 1, 2, 3… / tecnico1, tecnico2…) */
function usPlan(role,q){const [nom,usr0]=US_BASE[role],re=new RegExp('^'+usr0+'(\\d+)$','i');
 let n=DB.users.reduce((m,u)=>{const x=re.exec(u.user);return x?Math.max(m,+x[1]):m;},0);
 return Array.from({length:q},()=>{n++;return {name:`${nom} ${n}`,user:`${usr0}${n}`};});}
let US_LAST=null;
function usForm(id){const u=id?usr(id):{};US_LAST=null;modal(id?'Editar usuario':'Crear usuario',`<input id="un" maxlength="80" placeholder="Nombre *" value="${esc(u.name)}"><input id="uu" maxlength="20" placeholder="Usuario *" value="${esc(u.user)}"><div class="row"><input id="up" type="password" maxlength="64" placeholder="${id?'Nueva contraseña (vacío = mantener)':'Contraseña * (mínimo 8 caracteres)'}"><button class="btn" type="button" onclick="usGen()" title="Generar una contraseña al azar y mostrarla">🎲 Generar</button></div><select id="ur" onchange="usMul()">${Object.keys(ROLE).map(r=>`<option value="${r}" ${r===u.role?'selected':''}>${ROLE[r]}</option>`).join('')}</select>${id?'':`<div id="umul" hidden><label>Cantidad de cuentas (×) *</label><input id="uq" type="number" min="1" value="1" oninput="usMul()"><div class="note" id="uqn"></div><div class="note" id="uprev"></div></div>`}<div id="qre" class="err"></div><div class="row"><button class="btn" onclick="closeM()">Cancelar</button><button class="btn p" onclick="usSave('${id||''}')">Guardar</button></div>`);usMul();}
/* Muestra el multiplicador solo para Recepcionista (máx. 5) y Técnico (máx. 10). Con más de 1 cuenta, nombre/usuario/contraseña son automáticos */
function usGen(){const p=$('#up');if(p.disabled)return;p.type='text';p.value=rndPass();}
function usMul(){const box=$('#umul');if(!box)return;const r=$('#ur').value,max=US_MAX[r]||1;box.hidden=max<2;
 const inp=$('#uq'),mul=!box.hidden;let q=1;
 if(mul){q=Math.floor(+inp.value)||1;inp.max=max;if(q>max){q=max;inp.value=max;}if(q<1){q=1;inp.value=1;}$('#uqn').textContent=`Máximo ${max} para ${ROLE[r]}.`;}else inp.value=1;
 const auto=mul&&q>1;['un','uu','up'].forEach(k=>{const e=$('#'+k);e.disabled=auto;if(auto){e.value='';e.type=k==='up'?'password':e.type;}});
 $('#up').nextElementSibling.disabled=auto;
 $('#uprev').innerHTML=auto?`Se crearán ${q} cuentas con contraseña al azar: ${usPlan(r,q).map(p=>`<b>${esc(p.name)}</b> (${esc(p.user)})`).join(', ')}.`:'';}
async function usSave(id){if(!need('admin'))return;const v=k=>$('#'+k).value.trim(),nid=id||uid('u'),pass=$('#up').value;
 const role=v('ur'),q=id?1:Math.floor(+($('#uq')?.value||1));
 if(!ROLE[role])return err('Seleccione un rol válido.');
 if(!id&&(!Number.isFinite(q)||q<1))return err('La cantidad debe ser un número entero de 1 o más.');
 if(!id&&q>(US_MAX[role]||1))return err(US_MAX[role]?`Para ${ROLE[role]} el máximo es ${US_MAX[role]} cuentas por creación.`:`${ROLE[role]}: solo se puede crear una cuenta a la vez.`);
 if(!id&&q>1){/* creación en lote */
  const plan=usPlan(role,q).map(p=>({...p,pass:rndPass()}));
  const hs=await Promise.all(plan.map(p=>hashPass(p.pass)));
  plan.forEach((p,i)=>DB.users.push({id:uid('u'),active:true,name:p.name,user:p.user,role,pass:hs[i]}));
  audit('Usuarios creados en lote',`${ROLE[role]} ×${q}: ${plan.map(p=>p.user).join(', ')}`);save();closeM();refresh();
  US_LAST=plan.map(p=>({name:p.name,user:p.user,pass:p.pass,role:ROLE[role]}));return usCreds();}
 const o={name:cut(v('un'),80),user:cut(v('uu'),20),role};
 if(!o.name||!o.user)return err('Complete nombre y usuario.');if(!/^[A-Za-z0-9._-]{3,20}$/.test(o.user))return err('El usuario debe tener entre 3 y 20 caracteres (letras, números, punto, guion o guion bajo).');
 if(DB.users.some(u=>u.user===o.user&&u.id!==nid))return err('Ese nombre de usuario ya existe.');
 if(pass&&pass.length<8)return err('La contraseña debe tener al menos 8 caracteres.');if(!id&&!pass)return err('Defina una contraseña inicial.');
 if(pass)o.pass=await hashPass(pass);
 if(id)Object.assign(usr(id),o);else DB.users.push({id:nid,active:true,...o});
 audit(id?'Usuario editado':'Usuario creado',o.user);save();closeM();refresh();toast('Usuario guardado');}
/* Apartado con los datos de acceso de las cuentas recién creadas. Las contraseñas se guardan cifradas: esta es la única vez que se pueden ver */
function usCreds(){const L=US_LAST||[];modal('Cuentas creadas · datos de acceso',`<div class="legal"><b>Guarde estos datos ahora.</b> Las contraseñas se almacenan cifradas y no se podrán volver a ver. Si se pierde una, use «Editar» en el usuario y genere una nueva.</div><div class="tw"><table><tr><th>Nombre<th>Usuario<th>Contraseña<th>Rol</tr>${L.map(c=>`<tr><td>${esc(c.name)}<td><code>${esc(c.user)}</code><td><code>${esc(c.pass)}</code><td>${esc(c.role)}</tr>`).join('')}</table></div><p class="mut">Para iniciar sesión, cada persona usa su usuario y contraseña en la pantalla de ingreso.</p><div class="row"><button class="btn" onclick="usCopy()">📋 Copiar todo</button><button class="btn" onclick="usDown()">⬇️ Descargar (.txt)</button><button class="btn p" onclick="usCredClose()">Listo</button></div>`,1);}
const usTxt=()=>'Clínica del PC · Datos de acceso ('+today()+')\n\n'+(US_LAST||[]).map(c=>`${c.name} (${c.role})\n  Usuario: ${c.user}\n  Contraseña: ${c.pass}`).join('\n\n')+'\n';
function usCopy(){const t=usTxt(),ok=()=>toast('Datos copiados'),fb=()=>{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{document.execCommand('copy')?ok():toast('No se pudo copiar','e');}catch(_){toast('No se pudo copiar','e');}a.remove();};
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(t).then(ok,fb);else fb();}
function usDown(){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([usTxt()],{type:'text/plain;charset=utf-8'}));a.href=u;a.download='cuentas-clinica-del-pc.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function usCredClose(){US_LAST=null;closeM();}
function usTog(id){if(!need('admin'))return;if(id===ME.id)return toast('No puede desactivar su propia cuenta','e');const u=usr(id);u.active=!u.active;audit(u.active?'Cuenta activada':'Cuenta desactivada',u.user);save();refresh();toast(u.active?'Cuenta activada':'Cuenta desactivada');}
