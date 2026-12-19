const KEY='cpc_db_v1',V={};
const ESTADOS=['Registrado','Pendiente de revisión','En diagnóstico','En proceso','Finalizado','Pendiente de entrega','Entregado','No retirado','Resguardo legal'];
const uid=p=>p+(globalThis.crypto?.randomUUID?crypto.randomUUID().slice(0,8):Math.random().toString(36).slice(2,10));
const today=()=>new Date().toISOString().slice(0,10);
const cut=(s,n=120)=>String(s??'').trim().slice(0,n);
const rutNum=r=>String(r??'').replace(/[^0-9kK]/g,'').toUpperCase();
function rutDv(b){let s=0,m=2;for(const c of b.split('').reverse()){s+=(c.charCodeAt(0)-48)*m;m=m===7?2:m+1;}const r=11-s%11;return r===11?'0':r===10?'K':String(r);}
const validRut=r=>{const d=rutNum(r);return /^\d{7,8}[0-9K]$/.test(d)&&rutDv(d.slice(0,-1))===d.slice(-1);};
const normRut=r=>{const d=rutNum(r);if(!/^\d{7,8}[0-9K]$/.test(d))return '';return d.slice(0,-1).replace(/^0+/,'').replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'-'+d.slice(-1);};
const maskRut=r=>{const n=normRut(r);return n?n.replace(/^(\d{1,2})\.\d{3}\.(\d{3})-/, '$1.***.$2-'):'—';};
function hashSync(pass,salt){let h=2166136261;const x=salt+'|'+pass;for(let i=0;i<x.length;i++){h^=x.charCodeAt(i);h=Math.imul(h,16777619);}return 'fnv1a$'+salt+'$'+(h>>>0).toString(16).padStart(8,'0');}
async function hashPassLegacy(pass,salt){try{if(!globalThis.crypto?.subtle)return hashSync(pass,salt);const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+'|'+pass));return 'sha256$'+salt+'$'+[...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('');}catch(e){return hashSync(pass,salt);}}
/* H3 · ISO/IEC 27001:2022 A.5.17 y A.8.24: PBKDF2-SHA-256 con 100.000 iteraciones y sal aleatoria de 16 bytes */
const PBKDF2_IT=100000;
const rndHex=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,'0')).join('');};
async function hashPass(pass){const salt=rndHex(16),k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);
 const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:PBKDF2_IT},k,256);
 return `pbkdf2$${PBKDF2_IT}$${salt}$`+[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
async function verifyPass(pass,stored){const p=String(stored||'').split('$');
 if(p[0]==='pbkdf2'&&p.length===4){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(p[2]),iterations:+p[1]},k,256);
  return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')===p[3];}
 return p.length===3&&(await hashPassLegacy(pass,p[1]))===stored;}
const needsRehash=s=>!String(s||'').startsWith('pbkdf2$');
let DB;
function save(){try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){if(typeof toast==='function')toast('No se pudo guardar: almacenamiento lleno o bloqueado','e');}}
/* H4 · A.8.13 y A.8.28: los datos dañados se respaldan antes de restaurar, para no perderlos */
let DANADO=null;
function loadDB(){const raw=localStorage.getItem(KEY);try{const d=JSON.parse(raw||'null');if(d&&!Array.isArray(d.users))throw new Error('estructura inválida');return d||seed();}
 catch(e){DANADO=KEY+'_respaldo_'+Date.now();try{localStorage.setItem(DANADO,raw);}catch(_){DANADO=null;}return seed();}}
function audit(accion,detalle=''){DB.audit=DB.audit||[];DB.audit.push({fecha:new Date().toISOString(),usuario:ME?.name||'Sistema',accion,detalle:cut(detalle,160)});if(DB.audit.length>500)DB.audit=DB.audit.slice(-500);save();}
function seed(){
 const users=[['u1','admin','Ana Administradora','admin'],['u2','recepcion','Rodrigo Recepción','recepcion'],['u3','tecnico','Tomás Técnico','tecnico'],['u4','tecnico2','Tania Técnica','tecnico']].map(u=>({id:u[0],user:u[1],pass:'1234',name:u[2],role:u[3],active:true}));
 const owners=['Camila Rojas','Diego Soto','Valentina Muñoz','Matías Pérez'].map((n,i)=>({id:'o'+i,name:n,rut:['12.345.678-5','11.111.111-1','22.222.222-2','87.654.321-4'][i],phone:'+56 9 5555 000'+i,region:'Biobío',comuna:['Concepción','Talcahuano','Hualpén','San Pedro de la Paz'][i],auth:true,anon:false,valid:true}));
 const dv=[[0,'Notebook','HP','Pavilion 15','SN1001'],[0,'Computador de escritorio','Lenovo','ThinkCentre','SN1002'],[1,'Notebook','Dell','Inspiron 14','SN1003'],[2,'Computador de escritorio','Acer','Aspire C24','SN1004'],[2,'Notebook','Asus','VivoBook','SN1005'],[3,'Notebook','Lenovo','IdeaPad 3','SN1006'],[3,'Otros','Genérico','Mini PC',''],[1,'Computador de escritorio','HP','ProDesk','SN1008']];
 const devices=dv.map((d,i)=>({id:'d'+i,ownerId:'o'+d[0],tipo:d[1],marca:d[2],modelo:d[3],serie:d[4],interno:'EQ-'+String(i+1).padStart(4,'0'),acc:'Cargador',obs:''}));
 const sv=[['Mantención física'],['Mantención lógica'],['Formateo'],['Mantención física','Mantención lógica'],['Formateo'],['Mantención lógica'],['Mantención física'],['Formateo']];
 const st=[1,1,2,3,4,5,6,3];
 const tickets=sv.map((s,i)=>{const ck={},fin={},ini={},done=st[i]>=4,dt=`2026-11-${String(i+3).padStart(2,'0')}`;
  if(done)s.forEach(x=>CHK[x].forEach((_,j)=>ck[x+'|'+j]=true));
  TESTS.forEach(x=>{ini[x]='Funciona';if(done)fin[x]='Funciona'});
  return {id:'t'+i,num:'F-'+String(i+1).padStart(4,'0'),ownerId:devices[i].ownerId,deviceId:'d'+i,services:s,acc:'Cargador',obs:'Ingreso de prueba',state:ESTADOS[st[i]],date:dt,tech:st[i]>1?(i%2?'u3':'u4'):'',initial:ini,iobs:'',checklist:ck,techObs:'',final:fin,finalObs:'',joint:done,extra:[],res:{},fotos:[],legal:null,delivery:st[i]>=5?{phone:'+56 9 5555 0000',date:dt,attempts:[]}:null,history:[{state:'Registrado',date:dt,by:'Sistema'},{state:ESTADOS[st[i]],date:dt,by:'Sistema'}]}});
 return {sessions:{},lock:{},users,owners,devices,tickets,surveys:[{id:'s0',ticketId:'t6',a:5,b:5,c:4,comment:'Muy buena atención',date:'2026-11-12'}],seqD:8,seqT:8,plantillas:demoPl(),audit:[],politica:{contactoDias:30,retencionDias:365}};
}
const demoPl=()=>[['Diagnóstico de sobrecalentamiento','Revisión de temperaturas y refrigeración del equipo','Temperatura',['Revisar temperaturas del procesador','Verificar funcionamiento del ventilador','Inspeccionar pasta térmica','Comprobar flujo de aire','Realizar prueba de temperatura']],['Revisión de almacenamiento','Comprobación del estado y la conexión del disco','Almacenamiento',['Identificar tipo de almacenamiento','Comprobar reconocimiento del disco','Revisar estado del almacenamiento','Verificar conexiones','Registrar observaciones']],['Diagnóstico de conectividad','Revisión de redes cableadas e inalámbricas','Conectividad',['Comprobar conexión Wi-Fi','Revisar adaptador de red','Verificar conexión Ethernet','Comprobar controladores','Realizar prueba de conexión']]].map((p,i)=>({id:'p'+i,nombre:p[0],desc:p[1],cat:p[2],fecha:'2026-11-01',estado:'Activa',tareas:p[3].map((n,j)=>({id:`k${i}_${j}`,nombre:n,desc:'',obl:!(i===1&&j===4)}))}));
async function migrate(){DB.plantillas=DB.plantillas||demoPl();DB.audit=DB.audit||[];DB.politica={contactoDias:30,retencionDias:365,...(DB.politica||{})};DB.tickets.forEach(t=>{t.extra=t.extra||[];t.res=t.res||{};t.fotos=t.fotos||[];t.legal=t.legal||null;if(t.delivery)t.delivery.attempts=t.delivery.attempts||[];});DB.sessions=DB.sessions||{};DB.lock=DB.lock||{};
 /* Datos demo antiguos: 'San Pedro' del propietario de prueba corresponde a San Pedro de la Paz (Biobío) */
 const d3=DB.owners.find(o=>o.id==='o3'&&!o.region&&o.comuna==='San Pedro');if(d3){d3.region='Biobío';d3.comuna='San Pedro de la Paz';}
 /* Región: completa la región de propietarios antiguos solo si la comuna es única en el país */
 DB.owners.forEach(o=>{if(o.region||!o.comuna)return;const c=cut(o.comuna,60).toLowerCase(),h=Object.keys(REG).filter(r=>REG[r].some(x=>x.toLowerCase()===c));if(h.length===1){o.region=h[0];o.comuna=REG[h[0]].find(x=>x.toLowerCase()===c);}else o.region=o.region||'';});
 /* Ya no existe el registro anónimo: se descartan los anónimos sin equipos ni fichas */
 DB.owners=DB.owners.filter(o=>!(o.anon&&!DB.devices.some(d=>d.ownerId===o.id)&&!DB.tickets.some(t=>t.ownerId===o.id)));
 /* Tipo 'All in One' retirado: los equipos ya registrados pasan a 'Computador de escritorio' */
 DB.devices.forEach(d=>{if(d.tipo==='All in One')d.tipo='Computador de escritorio';});
 /* H7: corrige el RUT de prueba con dígito verificador erróneo */
 const m=DB.owners.find(o=>o.id==='o3'&&o.rut==='87.654.321-5');if(m)m.rut='87.654.321-4';
 for(const u of DB.users){if(!/^(pbkdf2|sha256|fnv1a)\$/.test(String(u.pass||'')))u.pass=await hashPass(String(u.pass||''));}}
function anonimizarTicket(t){const o=own(t.ownerId);if(o){const usado=DB.tickets.some(x=>x.id!==t.id&&x.ownerId===o.id)||DB.devices.filter(d=>d.ownerId===o.id).length>1;if(usado){const a={id:uid('o'),name:'Datos anonimizados',rut:'',phone:'',region:'',comuna:'',auth:false,anon:true,valid:false};DB.owners.push(a);t.ownerId=a.id;}else Object.assign(o,{name:'Datos anonimizados',rut:'',phone:'',region:'',comuna:'',auth:false,anon:true,valid:false});}if(t.delivery){t.delivery.phone='';t.delivery.retira={};}t.obs='';t.iobs='';t.techObs='';t.finalObs='';t.legal=null;}
