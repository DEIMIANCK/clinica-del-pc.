const FE={recepcion:'Recepción',reparacion:'Durante la reparación',final:'Finalización'};
let FT='recepcion',FID=null,DBP=null;const FU={};
const idb=()=>DBP||(DBP=new Promise((ok,no)=>{if(!window.indexedDB)return no(new Error('IndexedDB no disponible'));const r=indexedDB.open('cpc_fotos',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>{DBP=null;no(r.error)};}));
const idbOp=(m,fn)=>idb().then(d=>new Promise((ok,no)=>{const tx=d.transaction('f',m),q=fn(tx.objectStore('f'));tx.oncomplete=()=>ok(q&&q.result);tx.onerror=tx.onabort=()=>no(tx.error);}));
const fPut=r=>idbOp('readwrite',s=>s.put(r)),fGet=id=>idbOp('readonly',s=>s.get(id)),fDelB=id=>idbOp('readwrite',s=>s.delete(id)),fClear=()=>idbOp('readwrite',s=>s.clear());
const fPurge=t=>Promise.all((t.fotos||[]).map(f=>fDelB(f.id)));
const fCan=t=>ME.role==='tecnico'&&t.state!=='Entregado'&&t.state!=='Resguardo legal'&&!t.legal&&(!t.tech||t.tech===ME.id);
const fTabs=()=>ME.role==='recepcion'?['recepcion','final']:Object.keys(FE);
const fFecha=f=>new Date(f.fecha).toLocaleString('es-CL');
async function fPrep(file){if(!file.type.startsWith('image/'))throw new Error('el archivo no es una imagen');if(file.size>10*1024*1024)throw new Error('la imagen supera 10 MB');const b=await createImageBitmap(file),k=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);return new Promise((ok,no)=>c.toBlob(r=>r?ok(r):no(new Error('no se pudo procesar')),'image/jpeg',.8));}
function fotoHTML(t){const T=fTabs(),F=t.fotos||[],ed=fCan(t);if(!T.includes(FT))FT=T[0];
 return `<div class="row">${T.map(k=>`<button class="btn s ${k===FT?'p':''}" onclick="fotoTab('${k}')">${FE[k]} (${F.filter(f=>f.etapa===k).length})</button>`).join('')}</div>${ed?`<input type="file" id="ffi" accept="image/*" multiple hidden onchange="fotoAdd(this.files)"><button class="btn" onclick="$('#ffi').click()">+ Agregar fotografías</button>`:`<p class="mut">${t.state==='Entregado'?'Atención cerrada: solo consulta.':t.legal?'Bajo resguardo legal: solo consulta.':'Solo consulta.'}</p>`}<div class="fg">${F.filter(f=>f.etapa===FT).map(f=>`<div class="fc"><img data-f="${f.id}" alt="" onclick="fotoZoom('${f.id}')"><input value="${esc(f.desc)}" maxlength="200" placeholder="Descripción" ${ed?'':'disabled'} onchange="fotoDesc('${f.id}',this.value)"><small class="mut">${fFecha(f)}</small><div><button class="btn s" onclick="fotoZoom('${f.id}')">Ampliar</button> ${ed?`<button class="btn s" onclick="fotoDel('${f.id}')">Eliminar</button>`:''}</div></div>`).join('')||'<p class="mut">Sin fotografías en esta etapa.</p>'}</div>`;}
function fotoRender(){const w=$('#fotw');if(!w)return;w.innerHTML=fotoHTML(tk(FID));w.querySelectorAll('img[data-f]').forEach(async im=>{const id=im.dataset.f;try{if(!FU[id])FU[id]=URL.createObjectURL((await fGet(id)).blob);im.src=FU[id];}catch(e){im.alt='No disponible';}});}
function fotoInit(id){FID=id;FT=fTabs()[0];fotoRender();}
const fotoTab=k=>{FT=k;fotoRender();};
const fotoBtn=t=>`<button class="btn s" onclick="fotoView('${t.id}')">📷 ${(t.fotos||[]).length}</button>`;
function fotoView(id){const t=tk(id);if(ME.role==='tecnico'&&t.tech&&t.tech!==ME.id)return toast('Esta atención no está asignada a su usuario','e');modal('Fotografías · '+t.num,'<div id="fotw"></div>',1);fotoInit(id);}
async function fotoAdd(files){const t=tk(FID);if(!fCan(t))return;let n=0;
 for(const f of files){try{const blob=await fPrep(f),id=uid('f');await fPut({id,tid:t.id,blob});t.fotos.push({id,etapa:FT,desc:'',fecha:new Date().toISOString(),nombre:f.name});n++;}catch(e){toast(`No se pudo guardar "${f.name}": ${e.name==='QuotaExceededError'?'almacenamiento lleno':e.message||'error de almacenamiento'}`,'e');}}
 try{save();if(n)audit('Fotografías agregadas',`${t.num} · etapa ${FT} · ${n}`);}catch(e){toast('No se pudieron guardar los datos de las fotografías','e');}
 if(n)toast(`${n} fotografía(s) guardada(s)`);fotoRender();}
function fotoDesc(id,v){const f=tk(FID).fotos.find(x=>x.id===id);if(f&&fCan(tk(FID))){f.desc=cut(v,200);save();toast('Descripción guardada');}}
async function fotoDel(id){const t=tk(FID);if(!fCan(t)||!confirm('¿Eliminar esta fotografía?'))return;
 try{await fDelB(id);}catch(e){return toast('No se pudo eliminar la fotografía','e');}
 t.fotos=t.fotos.filter(f=>f.id!==id);if(FU[id]){URL.revokeObjectURL(FU[id]);delete FU[id];}audit('Fotografía eliminada',t.num);save();fotoRender();toast('Fotografía eliminada');}
async function fotoZoom(id){const f=tk(FID).fotos.find(x=>x.id===id);try{if(!FU[id])FU[id]=URL.createObjectURL((await fGet(id)).blob);}catch(e){return toast('No se pudo abrir la fotografía','e');}
 const d=document.createElement('div');d.className='mb';d.style.zIndex=40;d.onclick=()=>d.remove();d.innerHTML=`<div class="mc w" style="text-align:center"><img src="${FU[id]}" style="max-width:100%;max-height:75vh"><p>${esc(f.desc)}<br><span class="mut">${fFecha(f)} · clic para cerrar</span></p></div>`;document.body.append(d);}
