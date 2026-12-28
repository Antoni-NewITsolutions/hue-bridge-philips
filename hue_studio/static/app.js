'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state, page = 'overview', query = '', filter = 'all', busy = false, toastTimer, selectedRelation = null;
const names = {overview:'Vista general',bridge:'Bridge',lights:'Dispositivos',groups:'Zonas',scenes:'Escenas',relations:'Relaciones',advanced:'Explorador',backups:'Copias de seguridad'};
const icons = {overview:'▦',bridge:'▣',lights:'♧',groups:'▱',scenes:'✧',relations:'⌘',backups:'▤',advanced:'☷'};
const entries = kind => Object.entries(state.resources[kind] || {});
const canWrite = () => state.connected ? '' : 'disabled';
const button = (text,action,extra='',cls='') => `<button class="button ${cls}" data-action="${action}" ${extra}>${text}</button>`;
function toast(message, error=false) { const el=$('#toast'); el.textContent=translate(message);el.className=error?'error':'';el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='none',error?10000:4500); }
async function api(path, body) {
  const response=await fetch('/api/'+path,body === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json','X-Hue-Token':state.token},body:JSON.stringify(body)});
  const data=await response.json();if(!response.ok)throw Error(data.error || 'No se pudo completar la operación.');return data;
}
async function task(label, fn) {if(busy)return;busy=true;$('#busy-label').textContent=translate(label);$('#busy').hidden=false;try{await fn();}catch(e){toast(e.message,true);}finally{busy=false;$('#busy').hidden=true;}}
async function reload(){state=await api('state');render();}
function modal(title,html,rawTitle=false){$('#dialog-content').innerHTML=`<div class="modal-head"><h2 ${rawTitle?'data-no-i18n':''}>${esc(title)}</h2><button class="close" data-action="close" aria-label="Cerrar">×</button></div>${html}`;if(!$('#dialog').open)$('#dialog').showModal();localize($('#dialog'));}
const close = () => $('#dialog').close();
const empty = message => `<div class="empty">${esc(message)}</div>`;
const roomName = lid => entries('groups').filter(([,g])=>g.type==='Room'&&g.lights?.includes(lid)).map(([,g])=>g.name).join(', ') || 'Sin habitación';
function heading(title,sub,actions=''){return `<div class="page-heading"><div><div class="eyebrow">TU HOGAR, CONECTADO</div><h1>${title}</h1><p class="subheading">${sub}</p></div><div class="actions">${actions}</div></div>`;}
function searchbar(filters=''){return `<div class="toolbar"><label class="search"><span>⌕</span><input id="search" type="search" placeholder="Buscar por nombre, tipo o modelo…" value="${esc(query)}" aria-label="Buscar recursos"></label><div class="filters">${filters}</div></div>`;}
function filterButtons(items){return items.map(([id,label])=>`<button class="filter ${filter===id?'active':''}" data-action="filter" data-value="${id}">${label}</button>`).join('');}
function matches(r){return [r.name,r.type,r.modelid,r.manufacturername].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase());}
function toggle(kind,id,on){return `<button class="switch ${on?'on':''}" data-action="toggle" data-kind="${kind}" data-id="${esc(id)}" data-on="${!on}" role="switch" aria-checked="${Boolean(on)}" aria-label="${on?'Apagar':'Encender'} ${esc(state.resources[kind]?.[id]?.name || 'grupo')}" ${canWrite()}></button>`;}
function groupCard(id,g){const count=g.lights?.length||0,on=g.state?.any_on;return `<article class="card"><div class="card-top"><span class="tile-icon">${g.type==='Room'?'⌂':'▱'}</span>${toggle('groups',id,on)}</div><h3>${esc(g.name)}</h3><span class="muted">${count} luces · ${g.type==='Room'?'Habitación':g.type==='Zone'?'Zona':esc(g.type)}</span><div class="card-bottom"><span><span class="dot" style="background:${on?'#81a98a':'#c6ceca'}"></span>${on?'Hay luces encendidas':'Luces apagadas'}</span>${button('Abrir ↗','detail',`data-kind="groups" data-id="${esc(id)}"`,'link')}</div></article>`;}
function lightCard(id,l){const s=l.state||{};return `<article class="card"><div class="card-top"><span class="badge ${s.reachable===false?'amber':''}">${s.reachable===false?'Sin conexión':state.connected?'Disponible':'En la copia'}</span>${toggle('lights',id,s.on)}</div><div class="light-orb ${s.on?'':'off'}">♧</div><h3>${esc(l.name)}</h3><span class="muted" data-no-i18n>${esc(roomName(id))}</span>${'bri' in s?`<input type="range" min="1" max="254" value="${s.bri}" data-control="bri" data-kind="lights" data-id="${esc(id)}" aria-label="Brillo de ${esc(l.name)}" ${canWrite()}>`:''}<div class="card-bottom"><span>${'bri' in s?Math.round(s.bri/254*100)+'% brillo':esc(l.type)}</span>${button('Ajustes ↗','detail',`data-kind="lights" data-id="${esc(id)}"`,'link')}</div></article>`;}
function overview(){const lights=entries('lights'),groups=entries('groups'),rooms=groups.filter(([,g])=>g.type==='Room'),on=lights.filter(([,l])=>l.state?.on).length;
 return heading('Un hogar. Todo bajo control.',`Tu iluminación, tus espacios y la tranquilidad de tener una copia.`,button('↻ Actualizar','refresh',canWrite())+button('＋ Crear copia','backup',canWrite(),'primary'))+
 `<section class="hero"><div class="hero-copy"><div class="eyebrow">${state.connected?'BRIDGE CONECTADO':'TU ESPACIO HUE'}</div><h2>${esc(state.resources.config?.name || 'Bienvenido a casa')}, a tu manera.</h2><p>${state.connected?'Ajusta el ambiente, organiza tus dispositivos y cuida la configuración de tu hogar.':'Explora tu configuración guardada. Conecta tu bridge cuando quieras tomar el control.'}</p>${button(state.connected?'Explorar dispositivos →':'Conectar mi bridge →',state.connected?'nav':'connect',state.connected?'data-page="lights"':'','primary')}</div><div class="hero-art" aria-hidden="true"><div class="orb"></div><div class="shelf"></div><div class="lamp-stem"></div><div class="lamp-base"></div><div class="lamp-shade"></div><div class="little-lamp"></div></div></section>`+
 `<section class="stats">${[[lights.length,'Luces en tu hogar','♧'],[rooms.length,'Habitaciones','⌂'],[entries('scenes').length,'Escenas guardadas','◐'],[entries('sensors').length,'Sensores y accesorios','⌘']].map(([n,label,i])=>`<div class="stat"><span class="stat-icon">${i}</span><div><strong>${n}</strong><small>${label}</small></div></div>`).join('')}</section>`+
 `<div class="section-head"><div><h2>Tus espacios</h2><p class="subheading">Un ambiente para cada rincón.</p></div>${button('Ver todos los espacios →','nav','data-page="groups"','link')}</div><section class="grid">${(rooms.length?rooms:groups).slice(0,6).map(([id,g])=>groupCard(id,g)).join('')||empty('Crea tu primera habitación al conectar un bridge.')}</section>`+
 `<div class="overview-bottom"><section class="panel"><div class="panel-title"><h2>Así está tu hogar</h2><span class="badge">${state.connected?'En directo':'Datos guardados'}</span></div>${[[`${on} luces encendidas`,`${lights.length-on} apagadas`,'◉'],[`${lights.filter(([,l])=>l.state?.reachable===false).length} luces sin conexión`,'Según la última lectura del bridge','⌁'],[`${groups.filter(([,g])=>g.type==='Zone').length} zonas configuradas`,'Espacios que trabajan juntos','▱']].map(([a,b,i])=>`<div class="line-item"><span class="tile-icon">${i}</span><div><h3>${a}</h3><span class="muted">${b}</span></div></div>`).join('')}</section><section class="panel backup-panel"><span class="backup-illustration">▤</span><div class="eyebrow">UN POCO DE TRANQUILIDAD</div><h2 style="margin-top:13px">Tu hogar, a buen recaudo.</h2><p>Guarda la configuración de tu bridge y revisa los cambios antes de restaurarla.</p>${button('Ir a copias de seguridad →','nav','data-page="backups"')}<div class="notice">${state.connected?'Las copias se guardan en este ordenador. Puedes descargarlas y llevarlas contigo.':'Modo exploración: puedes consultar tus datos sin enviar cambios a los dispositivos.'}</div></section></div>`;
}
function bridgeImage(model){
 return ({BSB001:'/bridge-bsb001.jpg',BSB002:'/bridge-bsb002.png',BSB003:'/bridge-bsb003.png'})[model] || null;
}
function bridgePage(){
 const b=state.bridge||{},counts=b.counts||{},v2=b.api_v2||{},profiles=state.profiles||[];
 const val=(v,missing='No informado')=>v===undefined||v===null||v===''?missing:String(v);
 const v2Text=v2.available?'API v2 detectada':v2.status==='https_required'?'API v2 requiere HTTPS':'API v2 no confirmada';
 return heading('Tu Bridge','Identidad, conexión y capacidades que informa el puente.',button('↻ Actualizar','refresh',canWrite())+button(state.connected?'Cambiar Bridge':'Conectar Bridge','connect','','primary'))+
 `<section class="bridge-panel"><div class="bridge-visual">${bridgeImage(b.model)?`<img src="${bridgeImage(b.model)}" alt="${esc(val(b.model_name,'Hue Bridge'))}">`:'<span class="bridge-placeholder" aria-label="Modelo no informado">?</span>'}<span class="bridge-model">${esc(val(b.model_name,'Bridge Philips Hue'))}</span></div><div class="bridge-summary"><div class="eyebrow">${state.connected?'PUENTE ACTIVO':'SIN CONEXIÓN'}</div><h2>${esc(val(b.name,'Hue Bridge'))}</h2><p>${state.connected?'Conectado a esta red local.':'Vista basada en los datos disponibles; conecta un Bridge para consultar su estado actual.'}</p><div class="bridge-status ${state.connected?'is-connected':''}"><span class="dot"></span>${state.connected?'Conectado':'Desconectado'}${state.connected&&state.host?` · ${esc(state.host)}`:''}</div><div class="bridge-actions">${button(state.connected?'Administrar conexión':'Conectar ahora','connect','','small')}${state.connected?button('Desconectar','disconnect','','small'):''}</div></div></section>`+
 `<section class="bridge-section"><div class="page-heading"><div><h2>Características</h2><p class="subheading">Datos leídos del Bridge. Las credenciales de aplicación no se muestran.</p></div></div><div class="bridge-facts">${[['Modelo',val(b.model_name)],['Identificador Bridge',val(b.bridge_id)],['Dirección local',val(state.host,state.connected?'No informado':'No conectado')],['Firmware',val(b.firmware)],['API v1',val(b.api_v1)],['Canal Zigbee',val(b.zigbee_channel)],['Transporte',val(b.transport,state.connected?'No informado':'No conectado')],['API v2',v2Text]].map(([label,value])=>`<div class="bridge-fact"><small>${esc(label)}</small><strong>${esc(value)}</strong></div>`).join('')}</div><div class="notice">La detección de API v2 consulta únicamente su endpoint de información. Hue Studio sigue usando la API v1 para las operaciones actuales.</div></section>`+
 `<section class="bridge-section"><div class="page-heading"><div><h2>Recursos del hogar</h2><p class="subheading">Conteo de recursos de la última lectura disponible.</p></div></div><div class="bridge-counts">${[['Luces',counts.lights],['Sensores y accesorios',counts.sensors],['Zonas',counts.groups],['Escenas',counts.scenes]].map(([label,n])=>`<div><strong>${Number(n)||0}</strong><span>${label}</span></div>`).join('')}</div></section>`+
 `<section class="bridge-section"><div class="page-heading"><div><h2>Bridges guardados</h2><p class="subheading">Puedes cambiar de puente; las claves permanecen en este ordenador.</p></div></div>${profiles.length?`<div class="saved-bridges">${profiles.map(p=>`<article class="saved-bridge ${state.connected&&p.host===state.host?'current':''}"><div><strong>${esc(p.name||p.host)}</strong><small>${esc(p.host)} · ${p.legacy?'HTTP':'HTTPS'}${state.connected&&p.host===state.host?' · Conectado':''}</small></div>${state.connected&&p.host===state.host?'<span class="badge">Activo</span>':button('Conectar','connect-profile',`data-host="${esc(p.host)}"`,'small')}</article>`).join('')}</div>`:'<div class="empty">Todavía no hay Bridges guardados. Conecta uno para añadirlo aquí.</div>'}</section>`;
}
let managementSelection, draggedLight;
function communication(kind,r){
 const reachable=kind==='sensors'?r.config?.reachable:r.state?.reachable;
 return !state.connected?'Datos guardados':reachable===true?'Responde':reachable===false?'Sin comunicación':'Estado desconocido';
}
function management(){
 const spaces=orderedRelationGroups();
 const members=(kind,id)=>spaces.filter(([,g])=>g[kind]?.includes(id));
 const zoneName=([kind,id])=>members(kind,id).filter(([,g])=>g.type==='Zone').map(([,g])=>g.name).join(', ')||'Sin zona';
 const all=['lights','sensors'].flatMap(kind=>entries(kind).map(([id,r])=>[kind,id,r]));
 const rows=all.filter(([kind,id,r])=>(matches(r)||members(kind,id).some(([,g])=>matches(g)))&&(filter!=='offline'||communication(kind,r)==='Sin comunicación')&&(filter!=='on'||kind==='lights'&&r.state?.on)&&(filter!=='sensors'||kind==='sensors')).sort((a,b)=>alphabetic(zoneName(a),zoneName(b))||alphabetic(a[2].name,b[2].name));
 const visibleSpaces=spaces.filter(([id,g])=>(page!=='groups'||filter==='all'||filter===g.type)&&(matches(g)||rows.some(([k,i])=>g[k]?.includes(i))));
 const selected=managementSelection||{}, item=state.resources[selected.kind]?.[selected.id];
 const groupSelected=selected.kind==='groups',deviceSelected=['lights','sensors'].includes(selected.kind);
 const columns=[{x:25,w:195,step:0},{x:330,w:210,step:58},{x:680,w:220,step:43}];
 const y=(col,i)=>90+columns[col].step*i;
 const height=90+Math.max(350,visibleSpaces.length*58,rows.length*43);
 const focused=groupSelected||deviceSelected;
 function node(col,i,kind,id,name,related,hint){
  const {x,w}=columns[col],top=y(col,i)-17;
  const picked=selected.kind===kind&&selected.id===id;
  const drag=kind==='lights'&&state.connected?'draggable="true"':'';
  return `<g class="node ${picked?'selected':focused&&!related?'faded':''}"><rect x="${x}" y="${top}" width="${w}" height="36" rx="9"/><text data-no-i18n x="${x+12}" y="${top+22}">${esc(name.length>28?name.slice(0,26)+'…':name)}</text><foreignObject x="${x}" y="${top}" width="${w}" height="36"><button class="manage-hit" data-manage="${kind}" data-id="${esc(id)}" aria-label="${esc(name+' · '+hint)}" title="${esc(name+' · '+hint)}" aria-pressed="${picked}" ${drag}></button></foreignObject></g>`;
 }
 const edges=[];
 function connect(c,j,t,i,related){
  const x=columns[c].x+columns[c].w,X=columns[t].x,m=(x+X)/2;
  edges.push(`<path class="edge ${!selected.kind?'':related?'active':'faded'}" d="M${x} ${y(c,j)} C${m} ${y(c,j)} ${m} ${y(t,i)} ${X} ${y(t,i)}"/>`);
 }
 const nodes=[node(0,0,'bridge','',state.resources.config?.name||'Bridge',true,'Bridge')];
 visibleSpaces.forEach(([gid,g],j)=>{
  const related=groupSelected?selected.id===gid:!deviceSelected||g[selected.kind]?.includes(selected.id);
  connect(0,0,1,j,related);
  nodes.push(node(1,j,'groups',gid,g.name,related,g.type));
 });
 rows.forEach(([kind,id,r],i)=>{
  const related=groupSelected?item?.[kind]?.includes(id):!deviceSelected||(selected.kind===kind&&selected.id===id);
  nodes.push(node(2,i,kind,id,r.name||id,related,communication(kind,r)));
  let linked=false;
  visibleSpaces.forEach(([gid,g],j)=>{
   if(g[kind]?.includes(id)){connect(1,j,2,i,related&&(!groupSelected||gid===selected.id));linked=true}
  });
  if(!linked&&!members(kind,id).length)connect(0,0,2,i,related);
 });
 const titles=['BRIDGE','ZONAS','DISPOSITIVOS'].map((title,i)=>`<text class="column-title" x="${columns[i].x}" y="32">${title}</text>`);
 const relatedScenes=entries('scenes').filter(([,s])=>{const uses=id=>s.lights?.includes(id)||id in (s.lightstates||{})||state.resources.groups?.[s.group]?.lights?.includes(id);return groupSelected?s.group===selected.id||item?.lights?.some(uses):selected.kind==='lights'&&uses(selected.id)});
 const list=(title,items)=>`<h3>${title} · ${items.length}</h3>${items.map(([k,id,r])=>button(esc(r.name||id),'detail',`data-kind="${k}" data-id="${esc(id)}"`,'small')).join(' ')||'—'}`;
 const actions=page==='groups'?button('＋ Nuevo espacio','new-group',canWrite()):button('Buscar dispositivos nuevos','device-scan',canWrite());
 let panel='<p>Selecciona un dispositivo o un espacio.</p>';
 if(selected.kind==='bridge')panel=`<h2>${esc(state.resources.config?.name||'Bridge')}</h2><p>${spaces.length} espacios · ${all.length} dispositivos</p>`;
 if(item){
 panel=`<h2 data-no-i18n>${esc(item.name)}</h2><p>${esc(item.type)} · ID ${esc(selected.id)}</p>`;
 if(deviceSelected)panel+=`<p>${communication(selected.kind,item)} · ${esc(item.modelid)} · ${esc(item.manufacturername)}</p>`+(selected.kind==='lights'?toggle('lights',selected.id,item.state?.on)+(item.state?.bri!==undefined?`<p>Brillo · ${Math.round(item.state.bri/254*100)} % <input type="range" min="1" max="254" value="${item.state.bri}" data-control="bri" data-kind="lights" data-id="${esc(selected.id)}" aria-label="Brillo" ${canWrite()}></p>`:''):'')+(item.config?.battery!==undefined?`<p>Batería · ${esc(item.config.battery)} %</p>`:'')+list('Habitaciones, zonas y grupos',members(selected.kind,selected.id).map(([id,g])=>['groups',id,g]));
 if(groupSelected)panel+=list('Dispositivos',all.filter(([k,id])=>item[k]?.includes(id)));
 panel+=list('Escenas relacionadas',relatedScenes.map(([id,r])=>['scenes',id,r]))+'<hr>'+button('Ver propiedades ↗','detail',`data-kind="${selected.kind}" data-id="${esc(selected.id)}"`);
 if(selected.kind==='lights')panel+=` <button class="button" data-assign="${esc(selected.id)}" ${canWrite()}>Asignar o mover…</button>`;
 if(groupSelected)panel+=button('Editar espacio','edit-group',`data-id="${esc(selected.id)}" ${canWrite()}`);
 }
 const filters=page==='groups'?[['all','Todos'],['Room','Habitaciones'],['Zone','Zonas'],['LightGroup','Grupos']]:[['all','Todos'],['offline','Sin conexión'],['on','Encendidas'],['sensors','Accesorios']];
 return heading(names[page],'Selecciona un elemento para consultar sus asignaciones.',actions+button('Actualizar','refresh',canWrite()))+searchbar(filterButtons(filters))+`<div class="relation-layout"><section class="graph manage-scroll"><svg width="100%" viewBox="0 0 920 ${height}" aria-label="Dispositivos y espacios del Bridge">${titles.join('')}${edges.join('')}${nodes.join('')}</svg></section><aside class="manage-panel">${panel}</aside></div>`;
}
function assignment(id,target){
 const groups=orderedRelationGroups().filter(([,g])=>['Room','Zone'].includes(g.type));
 const destinations=groups.filter(([,g])=>!g.lights?.includes(id));
 if(target&&!destinations.some(([gid])=>gid===target)||!destinations.length){toast('Selecciona otro espacio compatible.');return}
 const options=items=>items.map(([gid,g])=>`<option value="${esc(gid)}" ${target===gid?'selected':''}>${esc(g.name)} · ${esc(g.type)}</option>`).join('');
 const origins=groups.filter(([,g])=>g.type==='Zone'&&g.lights?.includes(id));
 modal('Asignar o mover',`<h3>${esc(state.resources.lights[id].name)}</h3><label>Destino<select id="assignment-target">${options(destinations)}</select></label><p>Al elegir una habitación se actualiza la habitación anterior. Para mover entre zonas, selecciona también la zona de origen.</p><label>Zona de origen<select id="assignment-origin"><option value="">Conservar zonas actuales</option>${options(origins)}</select></label><div class="modal-actions">${button('Cancelar','close')}<button class="button primary" data-apply-assignment="${esc(id)}">Confirmar asignación</button></div>`);
 const update=()=>{$('#assignment-origin').disabled=state.resources.groups[$('#assignment-target').value].type!=='Zone'};$('#assignment-target').onchange=update;update();
}
document.addEventListener('dragstart',e=>{draggedLight=e.target.closest('[draggable="true"][data-manage="lights"]')?.dataset.id;if(draggedLight)e.dataTransfer.setData('text/plain',draggedLight)});
document.addEventListener('dragend',()=>{draggedLight=null});
document.addEventListener('dragover',e=>{if(draggedLight&&e.target.closest('[data-manage="groups"]'))e.preventDefault()});
document.addEventListener('drop',e=>{const g=e.target.closest('[data-manage="groups"]');if(draggedLight&&g){e.preventDefault();assignment(draggedLight,g.dataset.id);draggedLight=null}});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.manage){const scroll=$('.manage-scroll');const top=scroll.scrollTop,left=scroll.scrollLeft;managementSelection={kind:b.dataset.manage,id:b.dataset.id};render();$('.manage-scroll').scrollTo(left,top)}
 if(b.dataset.assign)assignment(b.dataset.assign);
 if(b.dataset.applyAssignment)task('Actualizando asignación…',async()=>{
 const payload={light:b.dataset.applyAssignment,target:$('#assignment-target').value,origin:$('#assignment-origin').disabled?'':$('#assignment-origin').value,bridge:state.resources.config?.bridgeid};
 try{await api('assignment',payload);toast('Asignación verificada.')}finally{close();await reload()}
 });
});
let sceneFocus=null;
function sceneMembers(scene){
 return scene.lights??(scene.lightstates?Object.keys(scene.lightstates):state.resources.groups?.[scene.group]?.lights??[]);
}
function scenes(){
 const all=entries('scenes').sort(([,a],[,b])=>alphabetic(a.name,b.name));
 const lights=entries('lights').sort(([,a],[,b])=>alphabetic(a.name,b.name));
 const shown=all.filter(([,s])=>matches(s)||lights.some(([id,l])=>sceneMembers(s).includes(id)&&matches(l)));
 const firstScene=shown[0]?.[0];
 const focus=sceneFocus?.kind==='lights'||shown.some(([id])=>id===sceneFocus?.id)?sceneFocus:
  firstScene?{kind:'scenes',id:firstScene}:null;
 const scene=focus?.kind==='scenes'?state.resources.scenes[focus.id]:null;
 const used=new Set(scene?sceneMembers(scene):shown.flatMap(([,s])=>sceneMembers(s)));
 const devices=lights.filter(([id])=>used.has(id));
 const linked=(kind,id)=>!focus||(focus.kind===kind?focus.id===id:kind==='lights'?scene&&sceneMembers(scene).includes(id):sceneMembers(state.resources.scenes[id]).includes(focus.id));
 const node=(kind,id,r,x,y)=>{
 const picked=focus?.kind===kind&&focus.id===id;
 return `<g class="node ${picked?'selected':linked(kind,id)?'':'faded'}" role="button" tabindex="0" aria-pressed="${picked}" aria-label="${esc(r.name)}" data-action="scene-focus" data-kind="${kind}" data-id="${esc(id)}"><rect x="${x}" y="${y-17}" width="300" height="36" rx="9"/><text data-no-i18n x="${x+12}" y="${y+5}">${esc(r.name||id)}</text></g>`;
 };
 const offset=scene?shown.findIndex(([id])=>id===focus.id)*48:0;
 const positions=new Map(devices.map(([id],i)=>[id,85+offset+i*44]));
 let lines='',nodes='';
 shown.forEach(([id,s],i)=>{
 const y=85+i*48;nodes+=node('scenes',id,s,30,y);
 if(scene&&id!==focus.id)return;
 for(const lid of sceneMembers(s)){
 const end=positions.get(lid);if(end===undefined)continue;
 const active=linked('scenes',id)&&linked('lights',lid);
 lines+=`<path class="edge ${focus?(active?'active':'faded'):''}" d="M330 ${y} C445 ${y} 445 ${end} 560 ${end}"/>`;
 }});
 devices.forEach(([id,l])=>{nodes+=node('lights',id,l,560,positions.get(id))});
 const jump=(kind,id,r)=>button(esc(r.name||id),'scene-focus',`data-kind="${kind}" data-id="${esc(id)}"`,'small');
 let panel='<p>Selecciona una escena o una luz para ver sus relaciones.</p>';
 if(scene){
 panel=`<h2 data-no-i18n>${esc(scene.name)}</h2><p>${esc(state.resources.groups?.[scene.group]?.name||'Escena de luces')}</p>`+
 button('Activar','recall',`data-id="${esc(focus.id)}" ${canWrite()}`)+button('Editar dispositivos','scene-edit',`data-id="${esc(focus.id)}" ${canWrite()}`)+button('Detalles ↗','detail',`data-kind="scenes" data-id="${esc(focus.id)}"`)+
 `<h3>Luces de la escena · ${devices.length}</h3>`+(devices.map(([id,l])=>`<button class="relation-item" data-action="scene-focus" data-kind="lights" data-id="${esc(id)}"><span data-no-i18n>${esc(l.name)}</span><small data-no-i18n>${esc(roomName(id))}</small></button>`).join('')||empty('Sin luces asociadas.'));
 }else if(focus?.kind==='lights'&&state.resources.lights[focus.id]){
 panel=`<h2 data-no-i18n>${esc(state.resources.lights[focus.id].name)}</h2><h3>Escenas relacionadas</h3>`+all.filter(([,s])=>sceneMembers(s).includes(focus.id)).map(([id,s])=>jump('scenes',id,s)).join(' ');
 }
 return heading('Escenas','Selecciona una escena para ver sus luces.',button('＋ Guardar ambiente actual','new-scene',canWrite(),'primary'))+searchbar()+`<div class="relation-layout"><section class="graph">${shown.length?`<svg width="100%" viewBox="0 0 920 ${100+Math.max(shown.length*48,offset+devices.length*44,280)}"><text class="column-title" x="30" y="32">ESCENAS</text><text class="column-title" x="560" y="32">LUCES</text>${lines}${nodes}</svg>`:empty('No hay escenas con este filtro.')}</section><aside class="manage-panel">${panel}</aside></div>`;
}
async function sceneEditor(id){
 const bridge=state.resources.config.bridgeid;
 const scene=await api('scene-read',{id,bridge});
 const members=sceneMembers(scene), copy=scene.type==='GroupScene'||scene.locked;
 const lights=entries('lights').sort(([,a],[,b])=>alphabetic(a.name,b.name));
 modal('Editar dispositivos',`<h3 data-no-i18n>${esc(scene.name)}</h3>${copy?'<p>Esta escena pertenece a un grupo o está bloqueada. Los cambios se guardarán en una escena de luces independiente.</p><label>Nombre de la copia<input class="text-input" id="scene-copy-name" maxlength="32" value="'+esc((scene.name.slice(0,24)+' · copia'))+'"></label>':''}<p>Marca las luces que participarán. Desmarcar una luz la retira de esta escena.</p><div class="check-list">${lights.map(([lid,l])=>{
 const saved=scene.lightstates?.[lid]||l.state||{};
 return `<div class="scene-member"><label><input type="checkbox" name="scene-member" value="${esc(lid)}" ${members.includes(lid)?'checked':''}><span data-no-i18n>${esc(l.name)}</span></label><div><label>Estado <select data-setting="on" data-light="${esc(lid)}" data-initial="${Boolean(saved.on)}"><option value="true" ${saved.on?'selected':''}>Encendida</option><option value="false" ${saved.on?'':'selected'}>Apagada</option></select></label>${'bri' in (l.state||{})?`<label>Brillo (1–254) <input type="number" min="1" max="254" data-setting="bri" data-light="${esc(lid)}" data-initial="${esc(saved.bri??l.state.bri)}" value="${esc(saved.bri??l.state.bri)}"></label>`:''}</div></div>`;
 }).join('')}</div><div class="modal-actions">${button('Cancelar','close')}<button class="button primary" id="save-members">${copy?'Crear copia con estas luces':'Guardar dispositivos'}</button></div>`);
 $('#save-members').onclick=()=>task('Guardando escena…',async()=>{
 const selected=[...document.querySelectorAll('input[name="scene-member"]:checked')].map(e=>e.value);
 const states={};
 for(const input of document.querySelectorAll('#dialog [data-setting]')){
 if(!selected.includes(input.dataset.light)||input.value===input.dataset.initial)continue;
 (states[input.dataset.light]??={})[input.dataset.setting]=input.dataset.setting==='on'?input.value==='true':Number(input.value);
 }
 let result;
 try{result=await api('scene-members',{id,bridge,previous:members,lights:selected,states,copy,name:$('#scene-copy-name')?.value})}
 catch(error){await api('refresh',{}).then(reload).catch(()=>{});throw error}
 sceneFocus={kind:'scenes',id:result.id};close();await reload();toast('Escena guardada.');
 });
}
const alphabetic=(a,b)=>String(a||'').localeCompare(String(b||''),language,{numeric:true,sensitivity:'base'});
function orderedRelationGroups(){const priority={Room:0,Zone:1,LightGroup:2};return entries('groups').sort(([,a],[,b])=>(priority[a.type]??3)-(priority[b.type]??3)||alphabetic(a.name,b.name));}
function orderedRelationLights(){
 const roomByLight=new Map();
 for(const [,room] of orderedRelationGroups())if(room.type==='Room')for(const id of room.lights||[])if(!roomByLight.has(id))roomByLight.set(id,room.name||'');
 return entries('lights').sort(([idA,a],[idB,b])=>{
  const roomA=roomByLight.get(idA),roomB=roomByLight.get(idB);
  if(roomA===undefined||roomB===undefined){if(roomA===undefined&&roomB!==undefined)return 1;if(roomB===undefined&&roomA!==undefined)return -1;}
  return alphabetic(roomA,roomB)||alphabetic(a.name,b.name);
 });
}
function relationList(title, items){const sorted=[...items].sort((a,b)=>alphabetic(a[2].name||a[2].type,b[2].name||b[2].type));return `<section class="relation-section"><h3>${esc(title)} <span>${items.length}</span></h3>${sorted.length?sorted.map(([kind,id,item])=>`<button class="relation-item" data-action="${kind==='groups'||kind==='lights'?'select-relation':'detail'}" data-kind="${kind}" data-id="${esc(id)}"><span>${esc(item.name||item.type||id)}</span><small>${kind==='groups'?esc(item.type):kind==='lights'?'Luz':kind==='scenes'?'Escena':'Sensor'} ↗</small></button>`).join(''):'<p class="muted">Sin relaciones de este tipo.</p>'}</section>`;}
function relationDetails(){
 if(!selectedRelation)return `<div class="relation-hint"><span>⌘</span><h3>Selecciona un elemento</h3><p>Pulsa el bridge, una habitación, una zona o una luz. Verás sus conexiones actuales y podrás abrir cada recurso.</p></div>`;
 const {kind,id}=selectedRelation, resource=kind==='bridge'?state.resources.config:state.resources[kind]?.[id];
 if(!resource)return '';
 const groups=entries('groups'), lights=entries('lights'), scenes=entries('scenes'), sensors=entries('sensors');
 const named=(items,type)=>items.map(([rid,item])=>[type,rid,item]);
 let sections=[];
 if(kind==='bridge')sections=[['Espacios',named(groups,'groups')],['Luces',named(lights,'lights')],['Escenas',named(scenes,'scenes')],['Sensores',named(sensors,'sensors')]];
 if(kind==='groups'){
  const ids=new Set(resource.lights||[]);
  sections=[['Luces del espacio',named(lights.filter(([lid])=>ids.has(lid)),'lights')],
   ['Sensores asociados',named(sensors.filter(([sid])=>resource.sensors?.includes(sid)),'sensors')],
   ['Escenas relacionadas',named(scenes.filter(([,scene])=>scene.group===id||(!scene.group&&scene.lights?.some(lid=>ids.has(lid)))),'scenes')]];
 }
 if(kind==='lights'){
  sections=[['Habitaciones, zonas y grupos',named(groups.filter(([,group])=>group.lights?.includes(id)),'groups')],
   ['Escenas que usan esta luz',named(scenes.filter(([,scene])=>scene.lights?.includes(id)||id in (scene.lightstates||{})||(scene.group&&state.resources.groups[scene.group]?.lights?.includes(id))),'scenes')]];
 }
 return `<div class="relation-details-head"><div class="eyebrow">RELACIONES ACTUALES</div><h2>${esc(resource.name||'Bridge')}</h2><p>${kind==='bridge'?'Bridge Hue':kind==='groups'?esc(resource.type):'Luz'} · ${kind==='bridge'?'Todos los recursos':sections.reduce((n,[,items])=>n+items.length,0)+' relaciones'}</p>${kind!=='bridge'?button('Ver propiedades ↗','detail',`data-kind="${kind}" data-id="${esc(id)}"`,'small'):''}</div>${sections.map(([title,items])=>relationList(title,items)).join('')}`;
}
function relations(){
 let groups=orderedRelationGroups().filter(([,g])=>matches(g)),lights=orderedRelationLights().filter(([id,l])=>!query||matches(l)||groups.some(([,g])=>g.lights?.includes(id)));
 if(query)groups=orderedRelationGroups().filter(([,g])=>matches(g)||g.lights?.some(id=>lights.some(([lid])=>lid===id)));
 const height=Math.max(groups.length*58,lights.length*43,350)+90;
 const positions=new Map(lights.map(([id],i)=>[id,90+i*43]));
 const selected=selectedRelation, selectedGroup=selected?.kind==='groups'?selected.id:null,selectedLight=selected?.kind==='lights'?selected.id:null;
 let svg=`<svg viewBox="0 0 920 ${height}" width="100%" role="img" aria-label="Relaciones entre bridge, espacios y luces"><text class="column-title" x="30" y="32">BRIDGE</text><text class="column-title" x="330" y="32">ZONAS</text><text class="column-title" x="680" y="32">LUCES</text>`;
 const edge=(x1,y1,x2,y2,active)=>`<path class="edge ${selected?(active?'active':'faded'):''}" d="M${x1},${y1} C${(x1+x2)/2},${y1} ${(x1+x2)/2},${y2} ${x2},${y2}"/>`;
 groups.forEach(([gid,g],i)=>{const related=selectedLight&&g.lights?.includes(selectedLight);svg+=edge(220,90,330,90+i*58,!selected||selected.kind==='bridge'||gid===selectedGroup||related);g.lights?.forEach(id=>{if(positions.has(id))svg+=edge(540,90+i*58,680,positions.get(id),!selected||selected.kind==='bridge'||gid===selectedGroup||id===selectedLight);});});
 lights.forEach(([lid],i)=>{if(!groups.some(([,g])=>g.lights?.includes(lid)))svg+=edge(220,90,680,90+i*43,!selected||selected.kind==='bridge'||lid===selectedLight);});
 const node=(x,y,w,label,kind,id,related)=>`<g class="node ${selected?.kind===kind&&selected.id===id?'selected':selected&&!related?'faded':''}" tabindex="0" role="button" data-action="select-relation" data-kind="${kind}" data-id="${esc(id)}" aria-label="Mostrar relaciones de ${esc(label)}" aria-pressed="${Boolean(selected?.kind===kind&&selected.id===id)}"><rect x="${x}" y="${y-17}" width="${w}" height="36" rx="9"/><text x="${x+12}" y="${y+5}">${esc(label.length>28?label.slice(0,26)+'…':label)}</text><title>${esc(label)}</title></g>`;
 svg+=node(25,90,195,state.resources.config.name||'Bridge','bridge','',true);
 groups.forEach(([id,g],i)=>svg+=node(330,90+i*58,210,g.name,'groups',id,!selected||selected.kind==='bridge'||id===selectedGroup||Boolean(selectedLight&&g.lights?.includes(selectedLight))));
 lights.forEach(([id,l],i)=>svg+=node(680,90+i*43,220,l.name,'lights',id,!selected||selected.kind==='bridge'||id===selectedLight||Boolean(selectedGroup&&state.resources.groups[selectedGroup]?.lights?.includes(id))));svg+='</svg>';
 return heading('Todo está conectado','Pulsa un elemento para destacar sus conexiones y ver todas sus relaciones actuales.')+searchbar()+`<div class="relation-layout"><div class="graph">${svg}</div><aside class="relation-panel" aria-live="polite">${relationDetails()}</aside></div>`;
}
function advanced(){const kinds=['lights','sensors','groups','scenes','schedules','rules','resourcelinks'];const kind=kinds.includes(filter)?filter:'sensors';return heading('Explorador de recursos','Consulta todas las propiedades y edita los campos compatibles del bridge.')+searchbar(filterButtons(kinds.map(k=>[k,({lights:'Luces',sensors:'Sensores',groups:'Grupos',scenes:'Escenas',schedules:'Horarios',rules:'Reglas',resourcelinks:'Enlaces'})[k]])))+`<div class="table-wrap"><table><thead><tr><th>RECURSO</th><th>TIPO</th><th>ID</th><th></th></tr></thead><tbody>${entries(kind).filter(([,r])=>matches(r)).map(([id,r])=>`<tr><td class="name">${esc(r.name||r.description||'Recurso')}</td><td>${esc(r.type||kind)}</td><td>${esc(id)}</td><td>${button('Inspeccionar ↗','detail',`data-kind="${kind}" data-id="${esc(id)}"`,'small')}</td></tr>`).join('')}</tbody></table>${entries(kind).length?'':empty('No hay recursos de este tipo.')}</div>`;}
function backups(){return heading('Tu configuración, a salvo','Copias locales, portables y con restauración revisable.',button('↑ Importar JSON','import')+button('＋ Crear copia completa','backup',canWrite(),'primary'))+`<div class="notice">Una copia nueva incluye los estados de cada escena. Al restaurar se recuperan luces emparejadas, grupos compatibles y escenas; las automatizaciones, integraciones y emparejamientos requieren revisión manual. Las escenas se crean como copias nuevas.</div><div id="backup-list" class="table-wrap"><div class="empty">Cargando copias…</div></div><input type="file" id="backup-file" accept=".json,application/json" hidden>`;}
async function loadBackups(){try{const rows=await api('backups');state.backup_count=rows.length;const badge=$('#navigation [data-page="backups"] .nav-count');if(badge)badge.textContent=rows.length;if(page!=='backups')return;$('#backup-list').innerHTML=rows.length?`<table><thead><tr><th>COPIA</th><th>FECHA</th><th>TAMAÑO</th><th>ACCIONES</th></tr></thead><tbody>${rows.map(b=>`<tr><td class="name">${esc(b.name||'Bridge')}<br><small class="muted">${esc(b.label)}</small></td><td>${esc(new Date(b.created_at).toLocaleString(language==='en'?'en-US':language==='fr'?'fr-FR':'es-ES'))}</td><td>${Math.round(b.size/1024)} KB</td><td><a class="button small" href="/api/download/${encodeURIComponent(b.file)}" download="${esc(b.file)}">↓ Descargar</a> ${button('Revisar restauración','preview',`data-file="${esc(b.file)}" ${canWrite()}`,'small')}</td></tr>`).join('')}</tbody></table>`:empty('Todavía no hay copias. Crea una desde el bridge o importa tu hue-export.json.');localize($('#backup-list'));}catch(e){toast(e.message,true);}}
function navigationCounts(){
 const lights=entries('lights'), groups=entries('groups');
 const assigned=new Set(), known=new Set(lights.map(([id])=>id));
 let relations=groups.length;
 for(const [,group] of groups){
  for(const id of group.lights||[]){
   if(known.has(id)){relations++;assigned.add(id)}
  }
 }
 return {
  bridge:state.profiles.length, lights:lights.length+entries('sensors').length,
  groups:groups.length, scenes:entries('scenes').length,
  relations:relations+lights.length-assigned.size,
  advanced:['lights','sensors','groups','scenes','schedules','rules','resourcelinks'].reduce((n,k)=>n+entries(k).length,0),
  backups:state.backup_count
 };
}
function render(){ const counts=navigationCounts();$('#navigation').innerHTML=Object.entries(names).map(([id,n])=>`<button class="nav-item ${page===id?'active':''}" data-action="nav" data-page="${id}"><span class="icon">${icons[id]}</span>${n}${counts[id]!==undefined?`<span class="nav-count">${counts[id]}</span>`:''}</button>`).join('');$('#crumb').textContent=names[page];$('#connection').className='connection '+(state.connected?'live':'');$('#connection').textContent=state.connected?'● '+state.host:'○ Modo exploración';$('#connection').dataset.action='nav';$('#connection').dataset.page='bridge';$('#foot-status').textContent=state.connected?'Conectado · Actualización manual':'Datos de la exportación · Solo lectura';$('#main').innerHTML=({overview,bridge:bridgePage,lights:management,groups:management,scenes,relations,backups,advanced})[page]();localize();if(page==='backups')loadBackups();}
function connectDialog(){modal('Conecta tu Hue Bridge',`<p class="subheading">En la misma red que tu ordenador. Puedes cambiar entre bridges guardados.</p><label class="form-label" for="profile">Bridges guardados</label><select id="profile"><option value="">Nuevo bridge…</option>${state.profiles.map(p=>`<option value="${esc(p.host)}">${esc(p.name==='Bridge del proyecto'?translate(p.name):p.name)} · ${esc(p.host)}</option>`).join('')}</select><label class="form-label" for="host">Dirección IP local</label><input class="text-input" id="host" placeholder="192.168.1.10" autocomplete="off" value="${esc(state.host||state.profiles[0]?.host||'')}"><div class="actions" style="margin-top:10px">${button('⌕ Descubrir bridges','discover','','small')}</div><div id="discovered"></div><label class="form-label" for="key">Clave de aplicación (opcional si ya está guardada)</label><input class="text-input" id="key" type="password" autocomplete="new-password" placeholder="O vincula con el botón físico"><label class="form-label"><input id="legacy" type="checkbox" ${state.profiles.find(p=>p.host===(state.host||state.profiles[0]?.host))?.legacy?'checked':''}> Bridge antiguo: conectar por HTTP</label><p class="muted">La conexión HTTPS local acepta el certificado del bridge. Las claves se guardan solo en este ordenador.</p><div class="notice">Primera conexión: pulsa el botón redondo del bridge y después «Vincular». No necesitas tu cuenta de Philips.</div><div class="modal-actions">${state.connected?button('Desconectar','disconnect'):''}${button('Conectar','do-connect')}${button('Vincular','pair','','primary')}</div>`);}
function detail(kind,id){const r=state.resources[kind]?.[id];if(!r)return;let controls='';if(kind==='lights'){const s=r.state||{};controls=`<div class="actions">${button(s.on?'Apagar':'Encender','toggle',`data-kind="lights" data-id="${esc(id)}" data-on="${!s.on}" ${canWrite()}`)}${button('Identificar ↯','identify',`data-id="${esc(id)}" ${canWrite()}`)}</div>`;if('ct'in s)controls+=`<label class="form-label">Temperatura · fría / cálida</label><input type="range" min="${r.capabilities?.control?.ct?.min||153}" max="${r.capabilities?.control?.ct?.max||500}" value="${s.ct}" data-control="ct" data-kind="lights" data-id="${esc(id)}" aria-label="Temperatura de color" ${canWrite()}>`;if('xy'in s)controls+=`<label class="form-label">Color <input type="color" value="#ffe3a6" data-control="color" data-id="${esc(id)}" aria-label="Color de la luz" ${canWrite()}></label>`;}
const related=kind==='lights'?entries('groups').filter(([,g])=>g.lights?.includes(id)).map(([gid,g])=>button(`<span data-no-i18n>${esc(g.name)}</span>`,'detail',`data-kind="groups" data-id="${esc(gid)}"`,'small')).join(''):kind==='groups'?(r.lights||[]).map(lid=>button(`<span data-no-i18n>${esc(state.resources.lights[lid]?.name||lid)}</span>`,'detail',`data-kind="lights" data-id="${esc(lid)}"`,'small')).join(''):'';
modal(r.name||'Propiedades',`<span class="badge">${esc(r.type||kind)} · ${esc(id)}</span><div class="details-grid">${[['Modelo',r.modelid],['Fabricante',r.manufacturername],['Identificador físico',r.uniqueid],['Versión',r.swversion]].filter(([,v])=>v).map(([k,v])=>`<div><small>${k}</small>${esc(v)}</div>`).join('')}</div>${controls}<label class="form-label" for="resource-name">Nombre</label><div class="actions"><input id="resource-name" class="text-input" value="${esc(r.name||'')}" maxlength="32" style="flex:1">${button('Guardar','rename',`data-kind="${kind}" data-id="${esc(id)}" ${canWrite()}`)}</div>${related?`<label class="form-label">Relaciones</label><div class="actions">${related}</div>`:''}<details><summary>Todas las propiedades · JSON</summary><pre>${esc(JSON.stringify(r,null,2))}</pre></details><div class="modal-actions">${kind==='groups'&&['Room','Zone','LightGroup'].includes(r.type)?button('Editar espacio','edit-group',`data-id="${esc(id)}" ${canWrite()}`):''}${button('Editor avanzado','editor',`data-kind="${kind}" data-id="${esc(id)}" ${canWrite()}`)}${['lights','sensors'].includes(kind)?button('Sustituir dispositivo…','replacement-start',`data-kind="${kind}" data-id="${esc(id)}" ${canWrite()}`,'small'):''}${['lights','sensors','groups','scenes','schedules','rules','resourcelinks'].includes(kind)?button('Eliminar','delete-confirm',`data-kind="${kind}" data-id="${esc(id)}" ${canWrite()}`,'danger'):''}</div>`,Boolean(r.name));}
function replacementDialog(kind,oldId){
 const old=state.resources[kind]?.[oldId];if(!old)return;
 const candidates=entries(kind).filter(([id])=>id!==oldId);
 modal('Sustituir dispositivo',`<p class="subheading">El nuevo dispositivo debe estar emparejado con este bridge. Se comprobarán escenas, espacios y automatizaciones antes de permitir el cambio.</p><div class="notice">Se sustituirá <strong data-no-i18n>${esc(old.name||oldId)}</strong>. El dispositivo anterior se conserva si alguna comprobación falla.</div><label class="form-label" for="replacement-target">Dispositivo nuevo</label><select id="replacement-target">${candidates.map(([id,item])=>`<option value="${esc(id)}">${esc(item.name||id)} · ${esc(item.modelid||item.type||id)}</option>`).join('')}</select>${candidates.length?'':'<p class="muted">No hay otro dispositivo del mismo tipo en este bridge.</p>'}<div class="modal-actions">${button('Cancelar','close')}${button('Comprobar referencias','replacement-preview',`data-kind="${kind}" data-id="${esc(oldId)}" ${candidates.length?'':'disabled'}`,'primary')}</div>`);
}
function replacementPreview(plan){
 const blockers=plan.blockers||[];
 const omissions=plan.omissions||[];
 const changes=plan.changes.length?`<ul>${plan.changes.map(item=>`<li>${esc(item)}</li>`).join('')}</ul>`:'<div class="notice">No se encontraron referencias adicionales que actualizar.</div>';
 const omissionNotice=omissions.length?`<div class="notice"><strong>Se omitirán estos ajustes no compatibles:</strong><ul>${omissions.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></div>`:'';
 const readiness=blockers.length?`<div class="notice"><strong>No se puede continuar todavía.</strong><ul>${blockers.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></div>`:`<div class="notice">${omissions.length?'La sustitución puede continuar con los ajustes compatibles.':'La comprobación no encontró incompatibilidades en los recursos que expone la API v1 de este bridge.'} Se guardará una copia antes de aplicar.</div>`;
 const apply=plan.eligible?button(omissions.length?'Continuar con ajustes compatibles':'Continuar con sustitución','replacement-apply',`data-plan-id="${esc(plan.plan_id)}"`,'primary'):'';
 modal('Vista previa de sustitución',`<p>Origen: <strong data-no-i18n>${esc(plan.old_name)}</strong><br>Destino: <strong data-no-i18n>${esc(plan.new_name)}</strong></p><p class="subheading"><strong>${plan.changes.length}</strong> ${translate('cambios propuestos; la luz o sensor anterior se retirará al final, después de verificar las referencias.')}</p>${changes}${omissionNotice}${readiness}<div class="modal-actions">${button('Cancelar','close')}${apply}</div>`);
}
function replacementResult(result){
 modal(result.success?'Sustitución completada':'Sustitución detenida',`<p>${result.success?'Se actualizaron las referencias y el bridge confirmó la retirada del dispositivo anterior.':'El proceso se detuvo. El dispositivo anterior se conserva cuando el bridge no confirmó su retirada.'}</p>${result.error?`<div class="notice">${esc(result.error)}</div>`:''}<p class="muted">${translate(`${result.completed.length} cambios aplicados. Copia previa:`)} ${esc(result.recovery_backup)}</p><details><summary>Operaciones completadas</summary><ul>${result.completed.map(item=>`<li>${esc(item)}</li>`).join('')||'<li>Sin operaciones confirmadas</li>'}</ul></details><div class="modal-actions"><a class="button small" href="/api/download/${encodeURIComponent(result.recovery_backup)}" download>Descargar copia previa</a>${button('Cerrar','close','','primary')}</div>`);
}
function deviceScanResult(result){
 if(result.error){modal('Búsqueda interrumpida',`<p>${esc(result.error)}</p><div class="modal-actions">${button('Cerrar','close','','primary')}</div>`);return;}
 const found=result.new_devices||[];
 const list=found.length?`<ul>${found.map(item=>`<li><strong data-no-i18n>${esc(item.name)}</strong> · <span data-no-i18n>${esc(translate(item.kind==='lights'?'Luz':'Sensor'))}</span>${item.model?` · ${esc(item.model)}`:''}</li>`).join('')}</ul>`:'<p>No se han encontrado dispositivos nuevos. Comprueba que estén encendidos, cerca del Bridge y listos para emparejarse.</p>';
 const warnings=result.warnings?.length?`<div class="notice">${result.warnings.map(esc).join('<br>')}</div>`:'';
 const countMessage=found.length?`${found.length} ${translate(found.length===1?'dispositivo nuevo añadido por el Bridge.':'dispositivos nuevos añadidos por el Bridge.')}`:'La búsqueda ha terminado.';
 modal('Búsqueda finalizada',`<p data-no-i18n>${esc(countMessage)} ${found.length?esc(translate('Ya aparecen en la lista.')):''}</p>${list}${warnings}<div class="notice">Los dispositivos se han añadido al Bridge. La asignación a habitaciones y su inclusión en escenas existentes se configura aparte.</div><div class="modal-actions">${button('Cerrar','close','','primary')}</div>`);
}
async function scanDevices(){
 await api('device-scan',{});
 modal('Buscando dispositivos nuevos','<p>El Bridge está buscando luces y sensores compatibles. La búsqueda suele tardar unos 40 segundos.</p><p id="device-scan-progress" class="muted">Iniciando búsqueda…</p><div class="notice">El Bridge añadirá los dispositivos que encuentre. No se modifican escenas ni automatizaciones.</div><div class="modal-actions">'+button('Cerrar','close')+'</div>');
 for(let attempt=0;attempt<60;attempt++){
  await new Promise(resolve=>setTimeout(resolve,2000));
  const result=await api('device-scan');
  if(!result.active){await reload();if(result.complete)deviceScanResult(result);else if(result.error)deviceScanResult(result);return;}
  const progress=$('#device-scan-progress');if(progress)progress.textContent=`${translate('Búsqueda en curso…')} ${result.elapsed||attempt*2} s`;
 }
 if($('#dialog').open)modal('Búsqueda todavía en curso','<p>El Bridge no ha terminado la búsqueda. Puedes cerrar esta ventana y volver a pulsar «Buscar dispositivos nuevos» para consultar el mismo proceso.</p><div class="modal-actions">'+button('Cerrar','close','','primary')+'</div>');
}
function groupDialog(id){const r=state.resources.groups?.[id]||{};modal(id?'Editar espacio':'Nuevo espacio',`<label class="form-label" for="group-name">Nombre</label><input class="text-input" id="group-name" value="${esc(r.name||'')}" maxlength="32"><label class="form-label" for="group-type">Tipo</label><select id="group-type" ${id?'disabled':''}>${[['Room','Habitación'],['Zone','Zona'],['LightGroup','Grupo']].map(([v,l])=>`<option value="${v}" ${r.type===v?'selected':''}>${l}</option>`).join('')}</select><label class="form-label">Luces del espacio</label><div class="check-list">${entries('lights').map(([lid,l])=>`<label><input type="checkbox" name="light" value="${esc(lid)}" ${r.lights?.includes(lid)?'checked':''}><span data-no-i18n>${esc(l.name)}</span></label>`).join('')}</div><div class="notice">Una luz solo puede pertenecer a una habitación. Moverla puede cambiar su habitación anterior. Las zonas permiten combinar espacios.</div><div class="modal-actions">${button('Cancelar','close')}${button('Guardar espacio','save-group',`data-id="${esc(id||'')}"`,'primary')}</div>`);}
async function mutate(kind,id,data,section='',method='PUT'){const result=await api('resource',{kind,id,data,section,method});await reload();if(result.warning)toast(result.warning,true);else toast('Cambios guardados en el bridge.');}
function rgbToXy(hex){let [r,g,b]=hex.match(/\w\w/g).map(v=>parseInt(v,16)/255).map(v=>v>.04045?((v+.055)/1.055)**2.4:v/12.92);let X=r*.664511+g*.154324+b*.162028,Y=r*.283881+g*.668433+b*.047685,Z=r*.000088+g*.07231+b*.986039;return X+Y+Z?[X/(X+Y+Z),Y/(X+Y+Z)]:[.3127,.329];}
document.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(!el||el.disabled)return;const a=el.dataset.action,d=el.dataset;
 if(a==='close'){close();return;}if(a==='nav'){page=d.page;query='';filter='all';selectedRelation=null;managementSelection=null;sceneFocus=null;render();return;}if(a==='filter'){filter=d.value;render();return;}if(a==='connect'){connectDialog();return;}if(a==='detail'){detail(d.kind,d.id);return;}if(a==='select-relation'){const graph=$('.graph'),scrollTop=graph?.scrollTop||0,scrollLeft=graph?.scrollLeft||0;selectedRelation=selectedRelation?.kind===d.kind&&selectedRelation.id===d.id?null:{kind:d.kind,id:d.id};render();if($('.graph')){$('.graph').scrollTop=scrollTop;$('.graph').scrollLeft=scrollLeft;}return;}if(a==='new-group'||a==='edit-group'){groupDialog(d.id);return;}if(a==='import'){$('#backup-file').click();return;}
 if(a==='scene-focus'){const graph=$('.graph'),top=graph.scrollTop,left=graph.scrollLeft;sceneFocus=sceneFocus?.kind===d.kind&&sceneFocus.id===d.id?null:{kind:d.kind,id:d.id};render();$('.graph').scrollTo(left,top);return;}
 if(a==='scene-edit'){task('Consultando escena…',()=>sceneEditor(d.id));return;}
 if(a==='editor'){const r=state.resources[d.kind][d.id];modal('Editor avanzado',`<p class="subheading">Envia solo propiedades editables. El bridge valida los campos; puede aceptar algunos y rechazar otros.</p><label class="form-label" for="edit-section">Sección</label><select id="edit-section">${(d.kind==='lights'?['','state','config']:d.kind==='groups'?['','action']:d.kind==='sensors'?['','config']:['']).map(s=>`<option value="${s}">${s||'Propiedades del recurso'}</option>`).join('')}</select><label class="form-label" for="edit-json">JSON a enviar</label><textarea id="edit-json" rows="10">${esc(JSON.stringify({name:r.name},null,2))}</textarea><div class="modal-actions">${button('Enviar cambios','save-json',`data-kind="${d.kind}" data-id="${esc(d.id)}"`,'primary')}</div>`);return;}
 if(a==='delete-confirm'){
  const target=`data-kind="${esc(d.kind)}" data-id="${esc(d.id)}"`;
  modal('Eliminar recurso',`<p><strong data-no-i18n>${esc(state.resources[d.kind][d.id].name||d.id)}</strong></p><p>Elige cómo eliminar este recurso del Bridge.</p><div class="modal-actions">${button('Cancelar','close')}${button('Eliminar','delete',target+' data-backup="false"','danger')}${button('Eliminar (realizar backup)','delete',target+' data-backup="true"','danger')}</div>`);return;
 }
 if(a==='replacement-start'){replacementDialog(d.kind,d.id);return;}
 if(a==='device-scan'){task('Buscando dispositivos nuevos…',scanDevices);return;}
 if(a==='replacement-preview'){task('Comprobando referencias…',async()=>{const plan=await api('replacement-preview',{kind:d.kind,old_id:d.id,new_id:$('#replacement-target').value});replacementPreview(plan);});return;}
 if(a==='replacement-apply'){task('Sustituyendo dispositivo…',async()=>{const result=await api('replacement-apply',{plan_id:d.planId});try{await reload();}catch{}replacementResult(result);});return;}
 if(a==='new-scene'){modal('Guardar el ambiente actual',`<p class="subheading">Se capturará el estado actual de las luces de un espacio.</p><label class="form-label" for="scene-name">Nombre</label><input class="text-input" id="scene-name" maxlength="32" placeholder="Una tarde tranquila"><label class="form-label" for="scene-group">Espacio</label><select id="scene-group">${entries('groups').filter(([,g])=>g.lights?.length).map(([id,g])=>`<option value="${esc(id)}">${esc(g.name)}</option>`).join('')}</select><div class="modal-actions">${button('Guardar escena','save-scene','','primary')}</div>`);return;}
 task((['backup','restore'].includes(a)||a==='delete'&&d.backup==='true')?'Creando copia completa y procesando… Puede tardar un minuto.':'Conectando con tu bridge…',async()=>{
  if(a==='do-connect'||a==='pair'){state={...await api('connect',{host:$('#host').value,key:$('#key').value,legacy:$('#legacy').checked,pair:a==='pair'}),token:state.token};close();render();toast('Bridge conectado.');}
  else if(a==='connect-profile'){const profile=state.profiles.find(p=>p.host===d.host);if(!profile)throw Error('Bridge guardado no encontrado.');state={...await api('connect',{host:profile.host,legacy:profile.legacy}),token:state.token};page='bridge';close();render();toast('Bridge conectado.');}
  else if(a==='disconnect'){await api('disconnect',{});close();await reload();}
  else if(a==='discover'){const bridges=await api('discover');$('#discovered').innerHTML=bridges.length?bridges.map(b=>button(esc(b.internalipaddress),'choose-host',`data-host="${esc(b.internalipaddress)}"`,'small')).join(''): '<p class="muted">No se encontraron bridges. Introduce la IP manualmente.</p>';localize($('#discovered'));}
  else if(a==='choose-host'){$('#host').value=d.host;}
  else if(a==='refresh'){await api('refresh',{});await reload();toast('Estado actualizado.');}
  else if(a==='backup'){await api('backup',{});page='backups';await reload();toast('Copia completa guardada.');}
  else if(a==='toggle'){await mutate(d.kind,d.id,{on:d.on==='true'},d.kind==='groups'?'action':'state');if($('#dialog').open)detail(d.kind,d.id);}
  else if(a==='identify'){await mutate('lights',d.id,{alert:'select'},'state');}
  else if(a==='rename'){const name=$('#resource-name').value.trim();if(!name)throw Error('El nombre no puede estar vacío.');await mutate(d.kind,d.id,{name});detail(d.kind,d.id);}
  else if(a==='recall'){await mutate('groups',state.resources.scenes[d.id].group||'0',{scene:d.id},'action');}
  else if(a==='save-group'){const name=$('#group-name').value.trim();if(!name)throw Error('Escribe un nombre para el espacio.');const data={name,lights:[...document.querySelectorAll('input[name=light]:checked')].map(e=>e.value)};if(!d.id)data.type=$('#group-type').value;await mutate('groups',d.id,data,'',d.id?'PUT':'POST');close();}
  else if(a==='save-scene'){const name=$('#scene-name').value.trim(),group=$('#scene-group').value;if(!name||!group)throw Error('Selecciona un espacio y escribe un nombre.');await mutate('scenes','',{name,group,type:'GroupScene',recycle:false},'','POST');close();}
  else if(a==='save-json'){const data=JSON.parse($('#edit-json').value);await mutate(d.kind,d.id,data,$('#edit-section').value);close();}
  else if(a==='delete'){const result=await api('resource',{kind:d.kind,id:d.id,method:'DELETE',backup:d.backup==='true'});close();sceneFocus=null;managementSelection=null;selectedRelation=null;await reload();toast(result.warning||'Recurso eliminado.',Boolean(result.warning));}
  else if(a==='preview'){const plan=await api('preview',{file:d.file});modal('Revisar restauración',`<p><strong>${plan.operations.length}</strong> operaciones propuestas · <strong>${plan.skipped.length}</strong> recursos omitidos.</p><span class="badge">${plan.same_bridge?'Mismo bridge':'Bridge diferente · coincidencia por identificador físico'}</span><div class="notice">${plan.notes.map(esc).join('<br>')}</div><details open><summary>Cambios que se enviarán al bridge</summary><pre>${esc(JSON.stringify(plan.operations,null,2))}</pre></details><details ${plan.skipped.length?'open':''}><summary>Recursos omitidos (${plan.skipped.length})</summary>${plan.skipped.map(s=>`<p class="muted"><strong>${esc(s.name)}</strong> · ${esc(s.reason)}</p>`).join('')}</details><div class="modal-actions">${button('Cancelar','close')}${button('Crear copia previa y restaurar','restore',`data-plan="${esc(plan.plan_id)}" ${plan.operations.length?'':'disabled'}`,'primary')}</div>`);}
  else if(a==='restore'){const r=await api('restore',{plan_id:d.plan});await reload();modal(r.error?'Restauración interrumpida':'Restauración finalizada',`<p>${r.completed} de ${r.total} operaciones completadas.</p>${r.error?`<div class="notice">${esc(r.error)}. Puede haber cambios parciales. Revisa el estado antes de volver a restaurar.</div>`:''}${r.refresh_error?`<p>${esc(r.refresh_error)}</p>`:''}<p class="muted">${r.skipped.length} recursos omitidos según la vista previa. La copia previa queda disponible en Copias de seguridad. El informe se guarda en last-restore.json.</p><a class="button" href="/api/download/${encodeURIComponent(r.recovery_backup)}" download>↓ Descargar copia previa</a><div class="modal-actions">${button('Cerrar','close','','primary')}</div>`);}
 });
});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;const pos=e.target.selectionStart;render();$('#search').focus();if(e.target.type!=='search')$('#search').setSelectionRange(pos,pos);}});
document.addEventListener('change',e=>{const el=e.target;if(el.id==='language'){setLanguage(el.value);if(page==='backups')loadBackups();return;}if(el.id==='profile'){const p=state.profiles.find(p=>p.host===el.value);$('#host').value=el.value;$('#legacy').checked=Boolean(p?.legacy);return;}
 if(el.id==='backup-file'&&el.files[0]){const file=el.files[0];task('Importando copia…',async()=>{if(file.size>19_000_000)throw Error('El archivo es demasiado grande.');await api('import',{backup:JSON.parse(await file.text())});await loadBackups();toast('Copia importada. Revisa la restauración antes de aplicarla.');});}
 if(el.dataset.control){const d=el.dataset;task('Ajustando iluminación…',async()=>{await mutate('lights',d.id,d.control==='color'?{xy:rgbToXy(el.value),on:true}:{[d.control]:Number(el.value)},'state');});}
});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('g[data-action]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
localize();
reload().catch(e=>{$('#main').innerHTML=empty('No se pudo iniciar Hue Studio. Recarga la página.');localize($('#main'));toast(e.message,true);});
