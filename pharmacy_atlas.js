'use strict';
// Additive presentation layer; inherited data, geometry, projection and calculations remain unchanged.
const paDay={name:'Atlas Day',bg:'#f5f8f6',nav:'#ffffff',panel:'#ffffff',panel2:'#f3f7f6',line:'#dce5e4',ink:'#263940',muted:'#60747b',accent:'#087f85',cyan:'#087f85',violet:'#77689b',gold:'#95631d',blue:'#3d77a5',active:'#e6f4f1',map:'#e9e9df',road:'#b9bdb3',minor:'#d8d9cf',water:'#acd6e0',park:'#c8ddc0',light:true};
const paNight={name:'Atlas Evening',bg:'#14272e',nav:'#1c323a',panel:'#203941',panel2:'#29454d',line:'#3c5960',ink:'#e9f2f1',muted:'#b2c7c9',accent:'#82d4c8',cyan:'#82d4c8',violet:'#c0b7e5',gold:'#f0c484',blue:'#91c4df',active:'#31545b',map:'#182e37',road:'#526970',minor:'#344b52',water:'#24536a',park:'#24473f',light:false};
Object.assign(qpThemes,{atlasday:paDay,atlasevening:paNight});
$('qp-theme').prepend(new Option(paNight.name,'atlasevening'));
$('qp-theme').prepend(new Option(paDay.name,'atlasday'));
const paIsAtlas=()=>qp.theme==='atlasday'||qp.theme==='atlasevening';
const paOriginalSetTheme=qpSetTheme;
qpSetTheme=function(key){
 if(!qpThemes[key])return;
 qpColors.pharmacy=key==='atlasday'?'#087f85':key==='atlasevening'?'#65c6b8':'#43d7f0';
 paOriginalSetTheme(key);
 if($('pa-night'))paUpdateHeader();
};
const paOldPalette=qpEffectivePalette;
qpEffectivePalette=function(){return paIsAtlas()?(qstate.night?paNight:paDay):paOldPalette()};
const paOldBasemap=qpBasemap;
qpBasemap=function(c,P,w,h,s,cv,inv){
 if(!paIsAtlas()||qHD.state!=='ready'){paOldBasemap(c,P,w,h,s,cv,inv);return}
 const t=qpEffectivePalette(),night=qstate.night;
 cv.dataset.basemap='osm-vector';
 c.fillStyle=t.map;c.fillRect(0,0,w,h);
 const corners=[[0,0],[w,0],[0,h],[w,h]].map(p=>inv(...p));
 const xmin=Math.min(...corners.map(p=>p[0]))-300,xmax=Math.max(...corners.map(p=>p[0]))+300;
 const ymin=Math.min(...corners.map(p=>p[1]))-300,ymax=Math.max(...corners.map(p=>p[1]))+300;
 const bounds=f=>f.maxX>=xmin&&f.minX<=xmax&&f.maxY>=ymin&&f.minY<=ymax;
 const rules=night?{
 8:[t.park,0],7:[t.water,0],6:['#34718a',1.2],5:['#70818a',.65],
 4:['#3b535a',.55],3:['#506970',.8],2:['#637b7e',1.15],1:['#798b8b',1.5],0:['#a18e76',2.1]
 }:{
 8:[t.park,0],7:[t.water,0],6:['#8cbfcc',1.2],5:['#9da6ac',.7],
 4:['#fffefa',.75],3:['#fffefa',1.05],2:['#fffefa',1.7],1:['#fff9e9',2.5],0:['#f7e4ba',3.3]
 };
 const show={0:0,1:0,2:.006,3:.015,4:.045,5:.008,6:0,7:0,8:0};
 let labels=[];
 c.save();c.lineJoin='round';c.lineCap='round';
 for(const k of [8,7,6,5,4,3,2,1,0]){
  if(s<show[k])continue;
  const [ink,width]=rules[k];c.beginPath();
  for(const f of qHD.groups[k]){
   if(!bounds(f))continue;
   const p=f.pts;c.moveTo(...P(p[0],p[1]));
   for(let i=2;i<p.length;i+=2)c.lineTo(...P(p[i],p[i+1]));
   if(k>=7)c.closePath();
   if(qstate.labels&&f.name&&k<=4&&s>.04){
    const len=Math.hypot(f.maxX-f.minX,f.maxY-f.minY)*s;
    if(len>=45)labels.push({f,kind:k,len});
   }
  }
  if(k>=7){c.fillStyle=ink;c.fill('nonzero')}
  else {
   const weight=width*(s>.065?1.7:s>.025?1.22:1);
   if(!night&&(k<=3||s>.045&&k===4)){c.strokeStyle=k<=1?'#c9c4af':'#c5c8be';c.lineWidth=weight+(k===4?.65:1.15);c.stroke()}
   c.strokeStyle=ink;c.lineWidth=weight;c.stroke();
  }
 }
 c.restore();cv.qHDLabels=labels;
};
const paOriginalMarkers=qpMarkerDraw;
qpMarkerDraw=function(c,P,w,h,s,cv,layer,alpha){
 if(!paIsAtlas()||['schedule','scenario','baseline'].includes(layer)){paOriginalMarkers(c,P,w,h,s,cv,layer,alpha);return}
 const points=qScope(),cluster=qp.clusters&&qp.mode==='flat'&&qstate.tab!=='plan'&&!qstate.routePick&&qstate.zoom<6.5;
 const groups=qpClusters(points,P,w,h,cluster),hits=[],boxes=[],t=qpEffectivePalette();
 c.save();
 for(const g of groups){
  const n=g.pts.length,p=g.pts[0],selected=g.pts.some(p=>p.i===qstate.selection);
  const r=n>1?Math.min(18,10+Math.log2(n)*2):selected?9:Math.max(3.2,Math.min(7,qstate.zoom*2.15));
  c.globalAlpha=selected?1:alpha;c.fillStyle=qpColors.pharmacy;c.strokeStyle=qstate.night?'#1a333d':'#fff';c.lineWidth=n>1?2:1.6;
  c.beginPath();c.arc(g.x,g.y,r,0,2*Math.PI);c.fill();c.stroke();
  c.fillStyle=qstate.night?'#133c3d':'#fff';c.textAlign='center';c.textBaseline='middle';
  if(n>1){c.font='700 11px system-ui';c.fillText(String(n),g.x,g.y+.5)}
  else if(qstate.zoom>=2.2||selected){c.fillRect(g.x-r*.55,g.y-1.1,r*1.1,2.2);c.fillRect(g.x-1.1,g.y-r*.55,2.2,r*1.1)}
  if(selected){c.strokeStyle=t.accent;c.lineWidth=2;c.beginPath();c.arc(g.x,g.y,r+4,0,2*Math.PI);c.stroke()}
  hits.push({...g,r});
  if(n===1&&qstate.labels&&qstate.zoom>=8&&p.name){
   const label=p.name.length>31?p.name.slice(0,29)+'…':p.name;c.font='600 11px system-ui';
   const x=g.x+r+4,y=g.y-8,b=[x,y-12,x+c.measureText(label).width,y+4];
   if(b[2]<w-6&&b[1]>46&&y<h-70&&!boxes.some(a=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3])){
    boxes.push(b);c.textAlign='left';c.textBaseline='alphabetic';c.lineWidth=3.5;c.strokeStyle=t.map;c.strokeText(label,x,y);c.fillStyle=t.ink;c.fillText(label,x,y);
   }
  }
 }
 c.restore();qp.hits.set(cv,hits);cv.dataset.clusters=String(groups.filter(g=>g.pts.length>1).length);cv.dataset.visiblePharmacies=String(groups.reduce((a,g)=>a+g.pts.length,0));
};
// The original camera, interaction, finder, routing, comparison, scenario and export functions are retained.
document.body.classList.add('pa-shell');
document.body.insertAdjacentHTML('afterbegin',`
<header id="pa-header" aria-label="Pharmacy Atlas navigation">
 <button class="pa-brand" id="pa-home" aria-label="Pharmacy Atlas home"><span class="pa-brand-mark" aria-hidden="true">✚</span><span><strong>Pharmacy Atlas</strong><small>BERLIN</small></span></button>
 <nav class="pa-nav" aria-label="Atlas views"><button id="pa-explore" aria-pressed="true">Explore map</button><button id="pa-insight-tab" aria-pressed="false">District insights</button><button id="pa-advanced" aria-pressed="false">Advanced tools</button></nav>
 <div class="pa-header-right"><div class="pa-snapshot"><strong>Offline dataset</strong><span id="pa-snapshot-date"></span></div>
 <button id="pa-night" aria-pressed="false">☾ Evening</button><button id="pa-present">Present</button>
 <select id="pa-more" aria-label="More original views"><option value="">More views</option><option value="command">Command centre</option><option value="analytics">Visual analytics</option><option value="planning">Planning lab</option><option value="quality">Data quality</option><option value="reports">Reports</option></select></div>
</header>`);
const paWork=document.querySelector('#quantum .q-work');
paWork.insertAdjacentHTML('afterbegin',`
<aside id="pa-sidebar" aria-label="Pharmacy search and district overview">
 <div class="pa-intro"><p class="pa-kicker">Berlin, Germany</p><h1>Explore pharmacy access</h1><p>Find mapped pharmacies and compare access across Berlin’s districts.</p></div>
 <div class="pa-search-wrap"><div class="pa-search-box"><span class="pa-search-icon" aria-hidden="true">⌕</span><input id="pa-search" type="search" placeholder="Pharmacy, district or street" aria-label="Search pharmacies, streets or districts" autocomplete="off" aria-controls="pa-results" aria-expanded="false"><button id="pa-clear" aria-label="Clear search">×</button></div><div id="pa-results" hidden role="region" aria-label="Map search results"></div></div>
 <div id="pa-selection" hidden></div>
 <div id="pa-overview"><div class="pa-count"><div><strong id="pa-count">—</strong><small>Mapped pharmacy objects</small></div><span id="pa-region"></span></div>
 <h2 class="pa-section-title">Explore districts</h2><div class="pa-quick-list" id="pa-districts"></div></div>
 <p class="pa-meta">Recorded information, not live opening status. Street map © OpenStreetMap contributors. Pharmacy snapshot: 23 Nov 2026.</p>
</aside>`);
paWork.insertAdjacentHTML('afterend','<div id="pa-mobile-summary"><div><strong id="pa-mobile-count">—</strong>Mapped pharmacy objects</div><button class="pa-button" id="pa-mobile-insights">District insights</button></div>');
$('quantum').insertAdjacentHTML('afterend',`
<section id="pa-insights" hidden aria-label="Berlin district insights">
 <div class="pa-insights-head"><div><p class="pa-kicker">Berlin district intelligence</p><h1>Berlin pharmacy access</h1><p>Compare mapped supply and coverage across twelve districts.</p></div><button class="pa-button" id="pa-insights-back">← Back to map</button></div>
 <div class="pa-insights-grid">
 <div class="pa-metrics" id="pa-insight-metrics"></div>
 <article class="pa-card"><h2>District comparison</h2><p>Select a district to open its map.</p>
 <select id="pa-rank-metric" aria-label="District ranking metric"><option value="rate">Pharmacies per 10,000 residents</option><option value="density">Pharmacies per km²</option><option value="count">Mapped pharmacy objects</option></select><div id="pa-ranking" class="pa-ranking"></div></article>
 <article class="pa-card"><h2>Snapshot completeness</h2><p>Tag presence, not independent verification of service or accessibility.</p><div id="pa-quality"></div><p>Source: protected Geofabrik OSM extract · 23 Nov 2026. Population basis: original project denominator.</p></article>
 <article class="pa-card pa-table-card"><h2>District indicators</h2><p>Original calculated indicators; select a district for the corresponding geographic view.</p><div class="pa-table-wrap" id="pa-table"></div></article>
 </div>
</section>`);
const paDate=(String(D.snapshot||'').match(/\d{4}-\d{2}-\d{2}/)||['2026-11-23'])[0];
$('pa-snapshot-date').textContent='Snapshot · '+paDate;
const paIcon=(s)=>'<span class="pa-mini-icon" aria-hidden="true">'+s+'</span>';
function paUpdateHeader(){
 const advanced=document.body.classList.contains('pa-advanced'),insights=document.body.classList.contains('pa-insights'),inMap=S.page==='quantum';
 $('pa-explore').setAttribute('aria-pressed',String(inMap&&!advanced&&!insights));
 $('pa-insight-tab').setAttribute('aria-pressed',String(insights));
 $('pa-advanced').setAttribute('aria-pressed',String(inMap&&advanced&&!insights));
 $('pa-night').textContent=qstate.night?'☀ Day map':'☾ Evening';
 $('pa-night').setAttribute('aria-pressed',String(qstate.night));
}
function paClearSearch(){$('pa-search').value='';$('pa-results').hidden=true;$('pa-search').setAttribute('aria-expanded','false')}
function paExposeMap(advanced=false){
 document.body.classList.remove('pa-insights');$('pa-insights').hidden=true;
 document.body.classList.toggle('pa-advanced',advanced);
 if(S.page!=='quantum')go('quantum');
 if(!advanced&&qstate.tab!=='explore'){qSetTab('explore');if(['scenario','baseline'].includes(qstate.layer))qSetLayer('points')}
 if(!advanced&&qp.mode!=='flat')qpSetMode('flat');
 paUpdateHeader();requestAnimationFrame(qDraw);
}
function paDistrict(name){
 paExposeMap(false);paClearSearch();qstate.selection=null;qpPopup(null);qSetLayer('points');qSetDistrict(name,true);
}
function paPick(row){
 paExposeMap(false);paClearSearch();qstate.routeSeq++;qstate.route=null;qstate.routeInfo='';qstate.routeOrigin=null;qstate.routePick=false;
 qstate.district=row.district||'';$('q-district').value=qstate.district;
 qstate.cx=row.x;qstate.cy=row.y;qstate.zoom=row.district?3:12;qstate.selection=row.i??null;qSetLayer('points');
}
function paRefreshSidebar(){
 const scope=qScope(),r=qDistrict(),p=qstate.selection==null?null:qPoints[qstate.selection];
 $('pa-count').textContent=qFmt(scope.length);$('pa-mobile-count').textContent=qFmt(scope.length);$('pa-region').textContent=r?r.name:'12 districts';
 const active=p&&(!qstate.district||p.district===qstate.district);
 $('pa-overview').hidden=!!active;$('pa-selection').hidden=!active;
 if(active){
  $('pa-selection').innerHTML='<button id="pa-back">← Back to overview</button><p class="pa-kicker">Mapped pharmacy</p><h2 class="pa-detail-name">'+esc(p.name||'Unnamed pharmacy')+'</h2><p class="pa-detail-sub">'+esc(p.district||'District unknown')+' · '+esc(p.postal||'Postcode unknown')+'</p>'+
    '<div class="pa-fact"><small>Recorded opening hours</small><span>'+esc(p.hours||'Not recorded')+'</span></div>'+
    '<div class="pa-fact"><small>Wheelchair accessibility tag</small><span>'+esc(p.wheelchair||'Unknown')+'</span></div>'+
    '<p class="pa-meta">Snapshot record; confirm current opening and accessibility with the pharmacy.</p><button class="pa-primary" id="pa-route-detail">Inspect &amp; plan route</button>';
  $('pa-back').onclick=()=>{qstate.selection=null;qpPopup(null);qRefresh()};
  $('pa-route-detail').onclick=()=>{paExposeMap(true);qSetTab('finder');requestAnimationFrame(()=>document.querySelector('.q-insight').scrollIntoView({block:'nearest'}))};
 }else{
  const ds=[...D.districts].sort((a,b)=>b.count-a.count).slice(0,5);
  $('pa-districts').innerHTML=ds.map((d,i)=>'<button class="pa-district" data-pa-district="'+i+'">'+paIcon('⌖')+'<span>'+esc(d.name)+'</span><b>'+qFmt(d.count)+'</b></button>').join('');
  $('pa-districts').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>paDistrict(ds[i].name));
 }
}
let paSearchTimer;
function paSearchNow(){
 const q=$('pa-search').value.trim(),target=$('pa-results');if(!q){paClearSearch();return}
 const rows=qpSearch(q);target.hidden=false;$('pa-search').setAttribute('aria-expanded','true');
 target.innerHTML=rows.length?rows.map((r,i)=>'<button class="pa-result" data-pa-result="'+i+'">'+paIcon(r.i!=null?'✚':'⌖')+'<span>'+esc(r.label)+'</span></button>').join(''):'<p style="padding:8px;color:var(--pa-muted)">No match in the saved Berlin dataset.</p>';
 target.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>paPick(rows[i]));
}
$('pa-search').addEventListener('input',()=>{clearTimeout(paSearchTimer);paSearchTimer=setTimeout(paSearchNow,90)});
$('pa-search').addEventListener('keydown',e=>{if(e.key==='Escape'){paClearSearch();return}if(e.key==='ArrowDown'){e.preventDefault();$('pa-results').querySelector('button')?.focus()}if(e.key==='Enter'){e.preventDefault();clearTimeout(paSearchTimer);paSearchNow();$('pa-results').querySelector('button')?.click()}});
$('pa-clear').onclick=()=>{clearTimeout(paSearchTimer);paClearSearch();$('pa-search').focus()};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.pa-search-wrap')){$('pa-results').hidden=true;$('pa-search').setAttribute('aria-expanded','false')}});
function paRanking(){
 const key=$('pa-rank-metric').value,rows=[...D.districts].sort((a,b)=>(b[key]||0)-(a[key]||0)),max=Math.max(1,...rows.map(d=>d[key]||0));
 $('pa-ranking').innerHTML=rows.map((d,i)=>'<button class="pa-rank" data-pa-rank="'+i+'"><span>'+esc(d.name)+'</span><span class="pa-track"><i style="width:'+Math.max(0,100*(d[key]||0)/max)+'%"></i></span><b>'+qFmt(d[key],key==='count'?0:2)+'</b></button>').join('');
 $('pa-ranking').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>paDistrict(rows[i].name));
}
function paRenderInsights(){
 const hours=qPoints.filter(p=>p.hours).length,accessible=qPoints.filter(p=>p.wheelchair).length,named=qPoints.filter(p=>p.name&&p.postal).length,total=qPoints.length;
 const metrics=[['Mapped objects',qFmt(total)],['Districts',qFmt(D.districts.length)],['Per 10,000 residents',qFmt(assigned/pop*10000,2)],['Per square kilometre',qFmt(assigned/D.districts.reduce((sum,d)=>sum+d.area,0),2)]];
 $('pa-insight-metrics').innerHTML=metrics.map(([k,v])=>'<div class="pa-metric"><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('');
 $('pa-quality').innerHTML=[['Opening hours recorded',hours],['Wheelchair tag recorded',accessible],['Name and postcode recorded',named]].map(([k,n])=>'<div class="pa-quality-row"><label><span>'+esc(k)+'</span><b>'+qFmt(n)+' / '+qFmt(total)+'</b></label><div class="pa-track" aria-label="'+esc(k+': '+qPct(n,total))+'"><i style="width:'+100*n/total+'%"></i></div></div>').join('');
 const rows=[...D.districts].sort((a,b)=>a.name.localeCompare(b.name));
 $('pa-table').innerHTML='<table class="pa-table"><thead><tr><th>District</th><th>Mapped objects</th><th>Residents</th><th>Per 10,000</th><th>Per km²</th></tr></thead><tbody>'+rows.map((d,i)=>'<tr><td><button data-pa-table="'+i+'">'+esc(d.name)+'</button></td><td>'+qFmt(d.count)+'</td><td>'+qFmt(d.population)+'</td><td>'+qFmt(d.rate,2)+'</td><td>'+qFmt(d.density,2)+'</td></tr>').join('')+'</tbody></table>';
 $('pa-table').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>paDistrict(rows[i].name));paRanking();
}
function paInsights(){
 if(S.page!=='quantum')go('quantum');
 document.body.classList.add('pa-insights');document.body.classList.remove('pa-advanced');$('pa-insights').hidden=false;paRenderInsights();paUpdateHeader();window.scrollTo(0,0);
}
$('pa-rank-metric').onchange=paRanking;
$('pa-home').onclick=()=>{paExposeMap(false);qstate.selection=null;qpPopup(null);paClearSearch();qSetLayer('points');qHome()};
$('pa-explore').onclick=()=>paExposeMap(false);$('pa-insight-tab').onclick=paInsights;$('pa-mobile-insights').onclick=paInsights;$('pa-insights-back').onclick=()=>paExposeMap(false);
$('pa-advanced').onclick=()=>paExposeMap(!document.body.classList.contains('pa-advanced'));
$('pa-night').onclick=()=>qpSetTheme(qstate.night?'atlasday':'atlasevening');
const paOriginalDayNight=$('q-daynight').onclick;$('q-daynight').onclick=()=>paIsAtlas()?qpSetTheme(qstate.night?'atlasday':'atlasevening'):paOriginalDayNight();
$('pa-present').onclick=()=>{paExposeMap(true);$('qp-tour').click()};
$('pa-more').onchange=e=>{if(!e.target.value)return;const page=e.target.value;e.target.value='';document.body.classList.remove('pa-insights');$('pa-insights').hidden=true;go(page);paUpdateHeader()};
const paOldGo=go;go=function(v){if(v!=='quantum'){document.body.classList.remove('pa-insights');$('pa-insights').hidden=true}paOldGo(v);paUpdateHeader()};
const paOriginalPanel=qPanel;qPanel=function(){paOriginalPanel();paRefreshSidebar()};
const paOriginalDraw=qDraw;qDraw=function(){paOriginalDraw();if(S.page==='quantum')paUpdateHeader()};
qpSetTheme('atlasday');qRefresh();paUpdateHeader();

// Atlas-only geographic camera upgrade. Shared data and the inherited camera remain untouched.
// Touch Events prevent Safari's nested iframe scroll/pinch from stealing a map gesture.
const paMaxZoom=112,paZoomStep=1.5;
const paClampZoom=z=>Math.max(.65,Math.min(paMaxZoom,z));
function paWorldAt(cv,x,y){
 const r=cv.getBoundingClientRect(),s=qScale();
 return [qstate.cx+(x-r.width/2)/s,qstate.cy-(y-r.height/2)/s];
}
function paRealZoom(cv,z,x,y,anchor=paWorldAt(cv,x,y)){
 const r=cv.getBoundingClientRect();
 qstate.zoom=paClampZoom(z);
 const s=qScale();
 qstate.cx=anchor[0]-(x-r.width/2)/s;
 qstate.cy=anchor[1]+(y-r.height/2)/s;
 qQueueDraw();
}
const paInheritedZoomAt=qZoomAt;
qZoomAt=function(cv,z,x,y){if(qp.mode!=='flat'){paInheritedZoomAt(cv,z,x,y);return}paRealZoom(cv,z,x,y)};
for(const cv of qCan){
 cv.style.touchAction='none';
 // Mouse/trackpad: preserve the geographic point under the cursor.
 cv.addEventListener('wheel',e=>{
  if(qp.mode!=='flat')return;
  e.preventDefault();e.stopImmediatePropagation();
  const units=e.deltaMode===1?16:e.deltaMode===2?cv.clientHeight:1;
  const factor=Math.exp(Math.max(-.55,Math.min(.55,-e.deltaY*units*.005)));
  paRealZoom(cv,qstate.zoom*factor,e.offsetX,e.offsetY);
 },{capture:true,passive:false});
 cv.addEventListener('dblclick',e=>{
  if(qp.mode!=='flat'||['measure','area'].includes(qp.tool)||qstate.routePick||qstate.tab==='plan')return;
  e.preventDefault();paRealZoom(cv,qstate.zoom*2,e.offsetX,e.offsetY);
 });
 cv.addEventListener('keydown',e=>{
  if(qp.mode!=='flat'||!['+','=','-'].includes(e.key))return;
  e.preventDefault();e.stopImmediatePropagation();
  qstate.zoom=paClampZoom(qstate.zoom*(e.key==='-'?1/paZoomStep:paZoomStep));qDraw();
 },true);
 // Touch input is handled separately so the inherited pointer-gesture handler
 // cannot run in parallel, including after a finger is lifted from a pinch.
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel']){
  cv.addEventListener(type,e=>{if(qp.mode==='flat'&&e.pointerType==='touch')e.stopImmediatePropagation()},true);
 }
 let gesture=null,lastTap=null;
 const local=t=>{const r=cv.getBoundingClientRect();return [t.clientX-r.left,t.clientY-r.top]};
 const touches=e=>Array.from(e.targetTouches).slice(0,2).map(local);
 function initGesture(points,wasMoved=false){
  if(points.length===2){
   const [a,b]=points,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   gesture={kind:'pinch',distance:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])),zoom:qstate.zoom,anchor:paWorldAt(cv,...mid),moved:true};
  }else if(points.length===1){const p=points[0];gesture={kind:'pan',start:p,anchor:paWorldAt(cv,...p),moved:wasMoved}}
  else gesture=null;
 }
 function suppress(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
 cv.addEventListener('touchstart',e=>{
  if(qp.mode!=='flat')return;suppress(e);
  const pts=touches(e);if(pts.length>1)lastTap=null;initGesture(pts,!!gesture?.moved);
 },{capture:true,passive:false});
 cv.addEventListener('touchmove',e=>{
  if(qp.mode!=='flat')return;suppress(e);
  const pts=touches(e);
  if(!gesture||(pts.length===2)!==(gesture.kind==='pinch'))initGesture(pts,true);
  if(!gesture)return;
  if(pts.length===2){
   const [a,b]=pts,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   const distance=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]));
   paRealZoom(cv,gesture.zoom*distance/gesture.distance,...mid,gesture.anchor);
  }else if(pts.length===1){
   const p=pts[0];
   if(gesture.moved||Math.hypot(p[0]-gesture.start[0],p[1]-gesture.start[1])>5){
    gesture.moved=true;lastTap=null;paRealZoom(cv,qstate.zoom,...p,gesture.anchor);
   }
  }
 },{capture:true,passive:false});
 cv.addEventListener('touchend',e=>{
  if(qp.mode!=='flat')return;suppress(e);
  const remain=touches(e);
  if(remain.length){initGesture(remain,true);return}
  if(gesture&&!gesture.moved&&e.changedTouches.length){
   const [x,y]=local(e.changedTouches[0]),now=performance.now();
   if(lastTap&&now-lastTap.time<320&&Math.hypot(x-lastTap.x,y-lastTap.y)<24&&!qstate.routePick&&qstate.tab!=='plan'&&!['measure','area'].includes(qp.tool)){
    lastTap=null;paRealZoom(cv,qstate.zoom*2,x,y);
   }else{lastTap={x,y,time:now};qSelectMap(cv,{offsetX:x,offsetY:y})}
  }
  gesture=null;
 },{capture:true,passive:false});
 cv.addEventListener('touchcancel',e=>{if(qp.mode==='flat'){suppress(e);gesture=null;lastTap=null}},{capture:true,passive:false});
}
const paOriginalPlus=$('q-plus').onclick,paOriginalMinus=$('q-minus').onclick;
$('q-plus').onclick=()=>{if(qp.mode!=='flat'){paOriginalPlus();return}qstate.zoom=paClampZoom(qstate.zoom*paZoomStep);qDraw()};
$('q-minus').onclick=()=>{if(qp.mode!=='flat'){paOriginalMinus();return}qstate.zoom=paClampZoom(qstate.zoom/paZoomStep);qDraw()};
const paZoomDraw=qDraw;
qDraw=function(){paZoomDraw();for(const cv of qCan)cv.dataset.paZoom=String(qstate.zoom)};
qDraw();
