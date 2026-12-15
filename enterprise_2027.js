'use strict';
// Enterprise extension: original Atlas map, analytics, source data and tests remain intact.
const X=JSON.parse(document.getElementById('enterprise-data').textContent);
const E={pane:'district',mode:'none',speed:4.5,transit:'all',opacity:.85,sel:null,origin:null,pickOrigin:false,route:null,routeText:'',routeBusy:false,proposals:[],candidate:null,query:'',wheel:false,assistant:'',addresses:new Map(),fly:0,orbit:0,tour:null};
const $e=id=>document.getElementById(id);
const eFmt=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
const eDist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const ePoints=D.points.map((p,i)=>({...p,i,ll:G.points.features[i]?.geometry.coordinates||null}));
const eDistricts=D.districts;
const eAge=X.age.districts;
const eReduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const eNearest=(p,mode='all')=>{let a=mode==='all'?X.nearest_stops[p.i]:X.mode_stops[mode]?.[p.i];return a?{stop:X.stops[a[0]],distance:a[1]}:null};
const eSearchNormalize=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');
function eRow(label,value,sub=''){return '<div class="en-stat"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div>'}
function eBtn(id,label,cls=''){return '<button id="'+id+'" class="'+cls+'">'+label+'</button>'}
function eLink(url,label){return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>'}
function eToast(msg){let el=$e('en-toast');el.textContent=msg;el.hidden=false;clearTimeout(eToast.timer);eToast.timer=setTimeout(()=>el.hidden=true,3200)}
function eWithinBerlin(x,y){return eDistricts.some(r=>r.polygons.some(poly=>inside(x,y,poly)))}
function eCoverage(speed=E.speed,proposalList=E.proposals,subset=true){let total=0,b=[0,0,0],a=[0,0,0],unknown=0,rows=X.samples.filter(s=>!subset||!S.district||s[5]===S.district);
 for(const s of rows){if(s[3]==null){unknown++;continue}total+=s[3];let after=s[4];for(const p of proposalList)after=Math.min(after,eDist(s,p));[5,10,15].forEach((t,i)=>{let r=speed*1000*t/60;if(s[4]<=r)b[i]+=s[3];if(after<=r)a[i]+=s[3]})}return{total,b,a,unknown,rows:rows.length}}
function eTransitStats(){const ps=ePoints.filter(p=>!S.district||p.district===S.district),mode=E.transit;const arr=ps.map(p=>eNearest(p,mode)?.distance).filter(Number.isFinite);const sorted=arr.slice().sort((a,b)=>a-b);return{n:ps.length,near:arr.filter(d=>d<=300).length,median:sorted.length?sorted[Math.floor((sorted.length-1)/2)]:NaN,all:arr.length}}
function eAgeRows(){return eDistricts.map(d=>({d,age:eAge[d.name]?.[1],total:eAge[d.name]?.[0],ratio:eAge[d.name]?.[1]/Math.max(1,d.count)}))}
function ePanel(name,focus=false){
 E.pane=name;
 qa('[data-en]').forEach(b=>b.classList.toggle('selected',b.dataset.en===name));
 $e('en-panel-title').textContent=({district:'DISTRICT INTELLIGENCE',finder:'PHARMACY FINDER',access:'ACCESSIBILITY LAB',plan:'SITE SIMULATOR',assistant:'ATLAS ASSISTANT'})[name];
 $e('profile').hidden=name!=='district';$e('en-pane').hidden=name==='district';
 if(name==='district'){E.mode='none';E.pickOrigin=false;E.route=null;E.routeText='';}
 else if(name==='finder'){E.mode='none';if(S.base==='city')originalBase('street');if(S.layer!=='points')originalLayer('points');}
 else if(name==='access'){if(S.base==='city')originalBase('street');if(S.layer!=='points')originalLayer('points');if(!['walk','transit','age','inequality','suitability'].includes(E.mode))E.mode='walk';}
 else if(name==='plan'){if(S.base==='city')originalBase('street');if(S.layer!=='points')originalLayer('points');E.mode='scenario';E.pickOrigin=false;}
 else{E.mode='none';E.pickOrigin=false}
 if(name!=='district')renderPane();
 drawFallback();
 if(focus&&name==='finder')$e('en-find')?.focus();
}
function renderPane(){
 const pane=$e('en-pane');if(E.pane==='district')return;
 if(E.pane==='finder'){
  const q=eSearchNormalize(E.query),rows=ePoints.filter(p=>(!S.district||p.district===S.district)&&(!E.wheel||p.wheelchair==='yes')&&(!q||eSearchNormalize([p.name,p.postal,p.district].join(' ')).includes(q)));
  const p=E.sel!=null?ePoints[E.sel]:null;
  pane.innerHTML='<div class="en-intro">Select a marker or search the mapped pharmacy snapshot.</div><input id="en-find" aria-label="Search pharmacy" placeholder="Name, postcode, district" value="'+esc(E.query)+'"><label class="en-check"><input id="en-wheel" type="checkbox" '+(E.wheel?'checked':'')+'> Wheelchair=yes tag only</label><div class="en-small">'+rows.length+' matching mapped objects</div><div class="en-list">'+rows.slice(0,10).map(p=>'<button class="en-result '+(p.i===E.sel?'selected':'')+'" data-pharmacy="'+p.i+'"><b>'+esc(p.name||'Unnamed pharmacy')+'</b><small>'+esc(p.postal||'Postal area unknown')+' · '+esc(p.district||'District unknown')+'</small></button>').join('')+'</div>'+(p?pharmacyCard(p):'<p class="en-muted">Select a pharmacy to view its recorded information, transit proximity and directions.</p>');
  const inp=$e('en-find');inp.oninput=()=>{let start=inp.selectionStart;E.query=inp.value;renderPane();$e('en-find').focus();$e('en-find').setSelectionRange(start,start)};$e('en-wheel').onchange=e=>{E.wheel=e.target.checked;renderPane()};
  qa('[data-pharmacy]').forEach(b=>b.onclick=()=>choosePharmacy(+b.dataset.pharmacy,true));
  if(p){
   $e('en-origin').onclick=()=>{E.pickOrigin=true;E.route=null;E.routeText='';eToast('Click a map location as your route origin');renderPane();drawFallback()};
   $e('en-route-foot').onclick=()=>routeTo('foot');$e('en-route-car').onclick=()=>routeTo('car');
   $e('en-center-pharmacy').onclick=()=>focusPoint(p);if($e('en-address'))$e('en-address').onclick=()=>fetchAddress(p);
   $e('en-clear-route').onclick=()=>{routeToken++;E.routeBusy=false;E.origin=null;E.route=null;E.routeText='';E.pickOrigin=false;renderPane();drawFallback()};
  }
 }else if(E.pane==='access'){
  pane.innerHTML='<div class="en-intro">Explore geographic access, vulnerable populations and transport connectivity.</div><label class="en-label">Dimension<select id="en-dimension" aria-label="Accessibility dimension"><option value="walk">Walking-time estimates</option><option value="transit">Transit connectivity</option><option value="age">65+ population pressure</option><option value="inequality">Access inequality</option><option value="suitability">Location screening</option></select></label><div id="en-access-content"></div>';
  $e('en-dimension').value=E.mode;$e('en-dimension').onchange=e=>{E.mode=e.target.value;renderAccess();drawFallback()};renderAccess();
 }else if(E.pane==='plan'){
  const c=eCoverage(),delta=c.a[1]-c.b[1],p=E.proposals.length;
  pane.innerHTML='<div class="en-intro">Click anywhere inside Berlin to place a hypothetical pharmacy. The original snapshot is never changed.</div><div class="en-meter"><span>Proposed sites</span><strong>'+p+'</strong></div><div class="en-grid">'+eRow('Before · 10 min',eFmt(c.b[1]),'modelled residents')+eRow('After · 10 min',eFmt(c.a[1]),'modelled residents')+eRow('Increase','+'+eFmt(delta),'same proxy method')+eRow('Coverage change','+'+eFmt(c.total?delta/c.total*100:0,1)+' pp')+'</div><label class="en-label">Walking pace<select id="en-plan-speed"><option value="3">3 km/h · slower</option><option value="4.5">4.5 km/h · standard</option><option value="6">6 km/h · fast</option></select></label><div class="en-actions">'+eBtn('en-suggest','Suggest a site','en-primary')+eBtn('en-undo','Undo')+eBtn('en-clear-sites','Clear')+'</div>'+(E.candidate?'<div class="en-info">Suggested screening candidate: PLZ '+esc(E.candidate[2])+' · estimated +'+eFmt(E.candidate[6])+' covered residents.'+eBtn('en-add-suggestion','Add candidate','en-primary')+'</div>':'')+'<p class="en-muted">500 m area samples weighted by the original postal population estimates; straight-line pace model, not an actual road-network isochrone. Assumes uniform population; no land-use or licensing assessment.</p>'+eBtn('en-plan-export','Export scenario CSV');
  $e('en-plan-speed').value=String(E.speed);$e('en-plan-speed').onchange=e=>{E.speed=+e.target.value;E.candidate=null;renderPane();drawFallback()};
  $e('en-suggest').onclick=()=>{E.candidate=bestCandidate();renderPane();drawFallback();if(!E.candidate)eToast('No additional coverage found within this screening model')};
  $e('en-undo').onclick=()=>{E.proposals.pop();E.candidate=null;renderPane();drawFallback()};$e('en-clear-sites').onclick=()=>{E.proposals=[];E.candidate=null;renderPane();drawFallback()};
  if(E.candidate)$e('en-add-suggestion').onclick=()=>addSite(E.candidate[0],E.candidate[1]);
  $e('en-plan-export').onclick=()=>exportScenario();
 }else if(E.pane==='assistant'){
  pane.innerHTML='<div class="en-assistant-title"><span class="en-orb">✦</span><div><h2>Atlas Intelligence</h2><small>Local, deterministic data assistant</small></div></div><p class="en-muted">Ask in English or German. Answers use the project snapshot and listed sources, not a generative model.</p><form id="en-ask-form"><input id="en-question" aria-label="Ask Atlas" placeholder="Which district has the lowest rate?" autocomplete="off"><button type="submit" class="en-primary">Ask ↗</button></form><div class="en-suggestions">'+['Highest district count','Lowest rate','Wheelchair data','Walking coverage','Older residents','Transit proximity','Notdienst'].map(q=>'<button data-ask="'+esc(q)+'">'+esc(q)+'</button>').join('')+'</div><div id="en-answer" role="status">'+(E.assistant||'<p class="en-muted">Choose an example or type your question.</p>')+'</div>';
  $e('en-ask-form').onsubmit=e=>{e.preventDefault();askAtlas($e('en-question').value)};qa('[data-ask]').forEach(b=>b.onclick=()=>askAtlas(b.dataset.ask));
  wireAnswer();
 }
}
function pharmacyCard(p){
 let t=eNearest(p),ll=p.ll,dist=E.origin?eDist(E.origin,[p.x,p.y]):null;
 const id=X.object_ids?.[p.i],addr=E.addresses.get(p.i);
 const directionUrl=E.origin&&ll?'https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route='+encodeURIComponent(llInverse(E.origin)[1]+','+llInverse(E.origin)[0]+';'+ll[1]+','+ll[0]):null;
 return '<div class="en-pharmacy"><span class="eyebrow">MAPPED PHARMACY OBJECT</span><h2>'+esc(p.name||'Unnamed pharmacy')+'</h2><p>'+esc(p.postal||'Unknown postcode')+' · '+esc(p.district||'Unknown district')+'</p><dl><dt>Recorded hours</dt><dd>'+esc(p.hours||'Not recorded')+'</dd><dt>Wheelchair tag</dt><dd>'+esc(p.wheelchair||'Not recorded')+'</dd><dt>Address</dt><dd>'+esc(addr||'Street/house number not in snapshot; postcode shown above.')+(id?' '+eBtn('en-address','Check current OSM address')+' '+eLink('https://www.openstreetmap.org/'+id.join('/'),'OSM object'):'')+'</dd><dt>Nearest transit boarding point</dt><dd>'+(t?esc(t.stop[2])+' · '+eFmt(t.distance)+' m straight-line · '+esc(t.stop[3]):'Not available')+'</dd>'+(dist!=null?'<dt>Selected origin distance</dt><dd>'+eFmt(dist)+' m straight-line</dd>':'')+'</dl><div class="en-actions">'+eBtn('en-center-pharmacy','Focus map')+eBtn('en-origin',E.pickOrigin?'Select origin on map…':'Set route origin')+'</div><div class="en-actions">'+eBtn('en-route-foot','Walk route','en-primary')+eBtn('en-route-car','Drive route')+eBtn('en-clear-route','Clear')+'</div><div class="en-route-result" role="status">'+esc(E.routeText||'Choose an origin, then request a route. Coordinates are sent to FOSSGIS only when you request one.')+'</div>'+(directionUrl?eLink(directionUrl,'Open walking directions on OSM'):'')+'<p class="en-muted">Snapshot 23 Nov 2026; recorded hours and wheelchair tags are not verified current status.</p>'+eLink('https://www.aponet.de/notdienstsuche','Official emergency pharmacy search')+(ll?' · '+eLink('https://www.openstreetmap.org/?mlat='+ll[1]+'&mlon='+ll[0]+'#map=18/'+ll[1]+'/'+ll[0],'View exact mapped point'):'')+'</div>'
}
async function fetchAddress(p){
 const id=X.object_ids?.[p.i];if(!id)return;
 E.addresses.set(p.i,'Looking up current OSM object…');renderPane();
 try{const res=await fetch('https://api.openstreetmap.org/api/0.6/'+id.join('/')+'.json',{signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error('Request failed');const data=await res.json(),tags=data.elements?.[0]?.tags||{};const street=tags['addr:street']||tags['addr:place']||'',house=tags['addr:housenumber']||'',postcode=tags['addr:postcode']||'',city=tags['addr:city']||'';
 E.addresses.set(p.i,street?'OSM current tag: '+[street+' '+house,postcode,city].filter(Boolean).join(', '):'Current OSM object has no recorded street address.');
 }catch(e){E.addresses.set(p.i,'Current OSM object lookup unavailable. Use the OSM object link.')}
 if(E.pane==='finder'&&E.sel===p.i)renderPane()
}
function choosePharmacy(i,focus){routeToken++;E.routeBusy=false;E.sel=i;E.route=null;E.routeText='';if(E.pane!=='finder')ePanel('finder');else renderPane();if(focus)focusPoint(ePoints[i]);drawFallback()}
function focusPoint(p){if(!p)return;if(S.base==='city')updateBase('street');selectDistrict(p.district||'');S.zoom=2.2;S.panX=0;S.panY=0;drawFallback();const pr=fallbackCanvas._project(p.x,p.y),r=fallbackCanvas.getBoundingClientRect();const target=[(r.width-(r.width<700?0:270))*.5,r.height*.47];S.panX=target[0]-pr[0];S.panY=target[1]-pr[1];drawFallback()}
function renderAccess(){
 const el=$e('en-access-content');if(!el)return;let html='';
 if(E.mode==='walk'){
  const c=eCoverage(E.speed,[]);
  html='<label class="en-label">Walking pace<select id="en-speed"><option value="3">3 km/h · slower</option><option value="4.5">4.5 km/h · standard</option><option value="6">6 km/h · fast</option></select></label><div class="en-bars">'+[5,10,15].map((t,i)=>'<div><span>'+t+' minutes</span><b>'+eFmt(c.total?c.b[i]/c.total*100:0,1)+'%</b><i><em style="width:'+(c.total?c.b[i]/c.total*100:0)+'%"></em></i><small>'+eFmt(c.b[i])+' modelled residents</small></div>').join('')+'</div><p class="en-muted">Estimate from straight-line distance at selected pace, on a 500 m sample grid. Modelled residents assume uniform population within postal areas; not a measured walking network or exact resident addresses.</p><button id="en-to-route">Get a real walking route ↗</button>';
 }else if(E.mode==='transit'){
  const t=eTransitStats();
  html='<label class="en-label">Transit mode<select id="en-transit-mode"><option value="all">All boarding points</option><option value="bus">Bus</option><option value="tram">Tram</option><option value="rail">Rail / metro</option></select></label><div class="en-grid">'+eRow('≤300 m from stop',eFmt(t.near)+' / '+t.n)+eRow('Median distance',eFmt(t.median)+' m')+'</div><p class="en-muted">VBB GTFS static, downloaded 15 Dec 2026. '+X.stops.length.toLocaleString()+' Berlin boarding points with scheduled service in the feed; distances are straight-line, not walking routes or service frequency.</p>';
 }else if(E.mode==='age'){
  const rows=eAgeRows().filter(r=>!S.district||r.d.name===S.district),older=rows.reduce((s,r)=>s+r.age,0),official=rows.reduce((s,r)=>s+r.total,0),counts=rows.reduce((s,r)=>s+r.d.count,0);
  html='<div class="en-grid">'+eRow('Residents 65+',eFmt(older),'official 31.12.2025')+eRow('Share aged 65+',eFmt(100*older/official,1)+'%')+eRow('65+ per mapped pharmacy',eFmt(older/Math.max(counts,1)))+eRow('Mapped pharmacies',eFmt(counts),'23.11.2026 snapshot')+'</div><div class="en-list">'+rows.sort((a,b)=>b.ratio-a.ratio).map(r=>'<button class="en-result" data-age-district="'+esc(r.d.name)+'"><b>'+esc(r.d.name)+'</b><small>'+eFmt(r.ratio)+' residents 65+ per mapped object</small></button>').join('')+'</div><p class="en-muted">Official register counts, not the original course population denominator. Different dates; district-level pressure indicator, not age-specific walking coverage.</p>';
 }else if(E.mode==='inequality'){
  const sorted=eDistricts.filter(d=>d.rate!=null).sort((a,b)=>a.rate-b.rate),lo=sorted[0],hi=sorted.at(-1),ratio=hi.rate/lo.rate;
  html='<div class="en-grid">'+eRow('Lowest rate',eFmt(lo.rate,2),lo.name)+eRow('Highest rate',eFmt(hi.rate,2),hi.name)+eRow('High / low ratio',eFmt(ratio,2)+'×')+eRow('Weighted Gini',eFmt(D.gini,3),'original district-rate metric')+'</div><div class="en-list">'+sorted.map(r=>'<button class="en-result" data-age-district="'+esc(r.name)+'"><b>'+esc(r.name)+'</b><small>'+eFmt(r.rate,2)+' / 10,000 estimated residents</small></button>').join('')+'</div><p class="en-muted">Rate difference is a descriptive indicator, not proof of unequal treatment or actual access time.</p>';
 }else{
  html='<p>Screen areas where postal population samples are far from existing mapped pharmacies. Compare hypothetical sites by the additional residents covered within a 10-minute straight-line pace threshold.</p>'+eBtn('en-plan-open','Open interactive site simulator','en-primary')+'<p class="en-muted">A screening model, not a recommendation to open a business. No land availability, demand, competition analysis or regulatory approval.</p>';
 }
 el.innerHTML=html;
 if($e('en-speed')){$e('en-speed').value=String(E.speed);$e('en-speed').onchange=e=>{E.speed=+e.target.value;renderAccess();drawFallback()};$e('en-to-route').onclick=()=>ePanel('finder',true)}
 if($e('en-transit-mode')){$e('en-transit-mode').value=E.transit;$e('en-transit-mode').onchange=e=>{E.transit=e.target.value;renderAccess();drawFallback()}}
 qa('[data-age-district]').forEach(b=>b.onclick=()=>{flyDistrict(b.dataset.ageDistrict);renderAccess()});
 if($e('en-plan-open'))$e('en-plan-open').onclick=()=>ePanel('plan');
}
function addSite(x,y){if(E.proposals.length>=20){eToast('Maximum 20 hypothetical sites');return}if(!eWithinBerlin(x,y)){eToast('Choose a location within Berlin');return}E.proposals.push([x,y]);E.candidate=null;renderPane();drawFallback()}
function bestCandidate(){const rows=X.samples.filter(s=>s[3]!=null&&s[3]>0&&(!S.district||s[5]===S.district)),r=E.speed*1000*10/60;
 const remaining=rows.filter(s=>s[4]>r&&E.proposals.every(p=>eDist(p,s)>r));
 let best=null,score=0;
 const candidates=remaining.slice().sort((a,b)=>b[3]-a[3]).slice(0,180);
 for(const c of candidates){if(!eWithinBerlin(c[0],c[1]))continue;let v=0;for(const s of remaining)if(eDist(c,s)<=r)v+=s[3];if(v>score){score=v;best=[...c,score]}}
 return best;
}
function exportScenario(){const c=eCoverage(),lines=['site,longitude,latitude,scope,pace_kmh,baseline_10min_estimate,scenario_10min_estimate,method'];for(let i=0;i<E.proposals.length;i++){let ll=llInverse(E.proposals[i]);lines.push([i+1,ll[0].toFixed(6),ll[1].toFixed(6),'"'+(S.district||'Berlin')+'"',E.speed,Math.round(c.b[1]),Math.round(c.a[1]),'straight-line uniform postal population proxy'].join(','))}if(!E.proposals.length)lines.push(['','','','"'+(S.district||'Berlin')+'"',E.speed,Math.round(c.b[1]),Math.round(c.a[1]),'straight-line uniform postal population proxy'].join(','));download('Berlin_Enterprise_scenario.csv',new Blob([lines.join('\n')],{type:'text/csv'}))}
// UTM33N projection (GRS80 ellipsoid; metres) for clicked locations and route geometries.
const UTMa=6378137,UTMe2=0.00669438002290,UTMk=.9996,UTMep=UTMe2/(1-UTMe2);
function llForward(ll){const phi=ll[1]*Math.PI/180,lon=ll[0]*Math.PI/180,L0=15*Math.PI/180,s=Math.sin(phi),c=Math.cos(phi),t=Math.tan(phi),N=UTMa/Math.sqrt(1-UTMe2*s*s),T=t*t,C=UTMep*c*c,A=c*(lon-L0),e=UTMe2;
 const M=UTMa*((1-e/4-3*e*e/64-5*e**3/256)*phi-(3*e/8+3*e*e/32+45*e**3/1024)*Math.sin(2*phi)+(15*e*e/256+45*e**3/1024)*Math.sin(4*phi)-35*e**3/3072*Math.sin(6*phi));
 return [500000+UTMk*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*UTMep)*A**5/120)-390000,UTMk*(M+N*t*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*UTMep)*A**6/720))-5820000]}
function llInverse(p){const x=p[0]+390000-500000,y=p[1]+5820000,e=UTMe2,M=y/UTMk,mu=M/(UTMa*(1-e/4-3*e*e/64-5*e**3/256)),e1=(1-Math.sqrt(1-e))/(1+Math.sqrt(1-e)),phi=mu+(3*e1/2-27*e1**3/32)*Math.sin(2*mu)+(21*e1*e1/16-55*e1**4/32)*Math.sin(4*mu)+151*e1**3/96*Math.sin(6*mu)+1097*e1**4/512*Math.sin(8*mu),c=Math.cos(phi),s=Math.sin(phi),t=Math.tan(phi),N=UTMa/Math.sqrt(1-e*s*s),R=UTMa*(1-e)/(1-e*s*s)**1.5,T=t*t,C=UTMep*c*c,D=x/(N*UTMk);
 const lat=phi-(N*t/R)*(D*D/2-(5+3*T+10*C-4*C*C-9*UTMep)*D**4/24+(61+90*T+298*C+45*T*T-252*UTMep-3*C*C)*D**6/720),lon=15*Math.PI/180+(D-(1+2*T+C)*D**3/6+(5-2*C+28*T-3*C*C+8*UTMep+24*T*T)*D**5/120)/c;return[lon*180/Math.PI,lat*180/Math.PI]}
let lastRoute=0,routeToken=0;
async function routeTo(mode){
 if(E.sel==null||!E.origin){E.routeText='Set a route origin on the map first.';renderPane();return}
 if(E.routeBusy||Date.now()-lastRoute<1000)return;
 const token=++routeToken,p=ePoints[E.sel],start=llInverse(E.origin),end=p.ll;if(!end)return;
 E.routeBusy=true;lastRoute=Date.now();E.routeText='Requesting '+(mode==='foot'?'pedestrian':'driving')+' route from FOSSGIS…';renderPane();
 try{
  const coordinates=[start,end].map(a=>a.map(v=>v.toFixed(6)).join(',')).join(';');
  const res=await fetch('https://routing.openstreetmap.de/routed-'+mode+'/route/v1/driving/'+coordinates+'?overview=full&geometries=geojson&steps=false',{signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error('Service response '+res.status);const j=await res.json(),r=j.routes?.[0];if(j.code!=='Ok'||!r?.geometry?.coordinates?.length||!Number.isFinite(r.duration)||!Number.isFinite(r.distance))throw Error('No route returned');
  if(token!==routeToken)return;
  E.route={coords:r.geometry.coordinates.map(llForward),mode};E.routeText=(mode==='foot'?'Walking':'Driving')+' route: '+eFmt(r.distance/1000,2)+' km · '+eFmt(r.duration/60,1)+' min (OSRM network estimate). Verify actual conditions.';
 }catch(err){if(token!==routeToken)return;E.route=null;E.routeText='Live route service unavailable. The straight-line distance remains visible; use the OpenStreetMap directions link.'}
 finally{if(token===routeToken){E.routeBusy=false;if(E.pane==='finder')renderPane();drawFallback()}}
}
function askAtlas(q){
 q=String(q||'').trim();if(!q)return;const n=eSearchNormalize(q),de=/\b(welche|welcher|wie|wo|apotheken|bezirk|einwohner|anzahl|rollstuhl|alter|notdienst)\b/.test(n)&&!/\b(highest|lowest|data|coverage|residents|transit)\b/.test(n);
 let r=eDistricts.find(d=>n.includes(eSearchNormalize(d.name))||n.includes(eSearchNormalize(d.name.split('-')[0]))),postal=D.postal.find(p=>new RegExp('(^|[^0-9])'+p.name+'([^0-9]|$)').test(n)),answer='',detail='',action='';
 const ranked=eDistricts.filter(d=>d.rate!=null).slice().sort((a,b)=>a.rate-b.rate),highCount=eDistricts.slice().sort((a,b)=>b.count-a.count)[0],lowCount=eDistricts.slice().sort((a,b)=>a.count-b.count)[0];
 if(/notdienst|emergency/.test(n)){answer=de?'Offizielle Notdienstsuche':'Official emergency pharmacy search';detail=de?'Der OSM-Datensatz enthält keine bestätigten aktuellen Notdienste.':'The pharmacy snapshot does not contain verified current emergency duty schedules.';action=eLink('https://www.aponet.de/notdienstsuche','Aponet official search')}
 else if(/wheelchair|rollstuhl/.test(n)){let m=r?D.district_metadata[r.name]:D.metadata;answer=eFmt(m.wheelchair_yes)+' '+(de?'Objekte mit wheelchair=yes':'mapped objects tagged wheelchair=yes');detail=eFmt(m.wheelchair_recorded)+' / '+m.count+' '+(de?'haben ein Rollstuhl-Tag; keine geprüfte Barrierefreiheit.':'have a wheelchair tag; not verified accessibility.')}
 else if(/opening|hours|offnungs|oeffnungs|geoffnet/.test(n)){let m=r?D.district_metadata[r.name]:D.metadata;answer=eFmt(m.hours)+' / '+m.count+' '+(de?'mit Öffnungszeiten-Tag':'with recorded opening hours');detail=de?'Keine Live-Öffnungszeiten.':'Metadata, not verified open-now status.'}
 else if(/older|65|elderly|senior|alter/.test(n)&&!postal){let a=eAgeRows().filter(x=>!r||x.d.name===r.name).sort((a,b)=>b.ratio-a.ratio)[0];answer=a.d.name+' · '+eFmt(a.age)+' aged 65+';detail=eFmt(a.ratio)+' residents 65+ per mapped pharmacy. Official register 31 Dec 2025 vs snapshot Nov 2026.';r=a.d}
 else if(/transit|transport|haltestelle|bus|tram|bahn/.test(n)){let ps=ePoints.filter(p=>!r||p.district===r.name),cnt=ps.filter(p=>eNearest(p)?.distance<=300).length;answer=eFmt(cnt)+' / '+eFmt(ps.length)+' '+(de?'in 300 m Luftlinie einer Haltestelle':'within 300 m straight-line of a VBB boarding point');detail='VBB static GTFS, retrieved 15 Dec 2026; no live service claim.'}
 else if(/walking|walk|coverage|fuss|fuß|gehzeit/.test(n)&&!postal&&!r){const c=eCoverage(E.speed,[],false);answer=eFmt(c.total?c.b[1]/c.total*100:0,1)+'% '+(de?'modellierte 10-Minuten-Abdeckung':'modelled 10-minute coverage');detail='Uniform postal population, 500 m area samples, straight-line pace '+E.speed+' km/h; not a network route.'}
 else if(postal){answer='PLZ '+postal.name+' · '+postal.count+' '+(de?'kartierte Apothekenobjekte':'mapped pharmacy objects');detail=eFmt(postal.rate,2)+' / 10,000; '+eFmt(postal.nearest)+' m from postal representative point to nearest mapped pharmacy.';action='<button id="en-answer-postal" data-plz="'+esc(postal.name)+'">Locate postal area ↗</button>'}
 else if(r){answer=r.name+' · '+r.count+' '+(de?'kartierte Apothekenobjekte':'mapped pharmacy objects');detail=eFmt(r.rate,2)+' / 10,000 · '+eFmt(r.density,2)+' / km² · '+eFmt(r.population)+' estimated course residents.'}
 else if(/highest|most|max|hochste|meisten|niedrigste|wenigsten|lowest|least|min/.test(n)){
  const low=/lowest|least|min|niedrigste|wenigsten/.test(n),raw=/count|number|anzahl|mapped|meisten|wenigsten/.test(n)&&!/rate|10,?000|einwohner/.test(n);
  r=raw?(low?lowCount:highCount):(low?ranked[0]:ranked.at(-1));answer=r.name+' · '+(raw?r.count+' mapped objects':eFmt(r.rate,2)+' / 10,000');detail=raw?'Raw mapped count, not population-adjusted access.':'Population-adjusted rate from original project snapshot.';
 }else if(/how many|total|count|pharmac|apothek|anzahl|wie viele/.test(n)){answer=eFmt(D.source_count)+' '+(de?'kartierte Apothekenobjekte':'mapped pharmacy objects');detail=D.districts.length+' districts · '+D.postal.length+' postal areas. Snapshot '+date+'.'}
 else if(/gap|ungleich|inequal|gini/.test(n)){answer=eFmt(D.gini,3)+' weighted Gini';detail='Descriptive population-weighted inequality in original district rates; not actual access inequality.'}
 else{answer=de?'Diese Frage kann ich nicht sicher beantworten.':'I do not have a supported answer to that question.';detail=de?'Fragen Sie nach Bezirk, Anzahl, PLZ, Öffnungszeiten, Rollstuhl, 65+ oder Haltestellen.':'Try district counts, highest/lowest rates, postcodes, recorded hours, wheelchair tags, older residents, transit or walking coverage.'}
 if(r)action+='<button data-answer-district="'+esc(r.name)+'" class="en-primary">Show district on map ↗</button>';
 E.assistant='<div class="en-question">'+esc(q)+'</div><div class="en-answer-card"><h3>'+esc(answer)+'</h3><p>'+esc(detail)+'</p>'+action+'</div>';
 $e('en-answer').innerHTML=E.assistant;wireAnswer()
}
function wireAnswer(){qa('[data-answer-district]').forEach(b=>b.onclick=()=>flyDistrict(b.dataset.answerDistrict));const p=$e('en-answer-postal');if(p)p.onclick=()=>{const r=D.postal.find(a=>a.name===p.dataset.plz);if(r){let near=eDistricts.find(d=>d.polygons.some(poly=>inside(r.x,r.y,poly)));if(near)flyDistrict(near.name);E.origin=[r.x,r.y];drawFallback()}}}
function ePath(coords,P,close=false){ctx.beginPath();coords.forEach((v,i)=>{const a=P(v[0],v[1]);i?ctx.lineTo(...a):ctx.moveTo(...a)});if(close)ctx.closePath()}
const originalDraw=drawFallback,originalSelect=selectDistrict,originalLayer=layer,originalBase=updateBase;
function ePaint(){
 const P=fallbackCanvas._project;if(!P||S.page!=='command')return; const rect=fallbackCanvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
 ctx.save();const a=E.opacity;
 const selected=S.district;
 if(['walk','scenario','suitability'].includes(E.mode)&&S.base!=='city'){
  for(const s of X.samples){if(selected&&s[5]!==selected)continue;let d=s[4];if(E.mode==='scenario')for(const p of E.proposals)d=Math.min(d,eDist(p,s));
   const mins=d/(E.speed*1000/60),[px,py]=P(s[0],s[1]);if(px<-30||px>w+30||py<-30||py>h+30)continue;
   const isGain=E.mode==='scenario'&&s[4]>E.speed*1000*10/60&&d<=E.speed*1000*10/60;
   const c=isGain?'#91f7d1':mins<=5?'#35dfb5':mins<=10?'#6cceff':mins<=15?'#f0c879':'#ea648f';
   ctx.globalAlpha=(isGain?.7:E.mode==='suitability'?(mins>15?.5:.03):.30)*a;ctx.fillStyle=c;
   const r=220;ePath([[s[0]-r,s[1]-r],[s[0]+r,s[1]-r],[s[0]+r,s[1]+r],[s[0]-r,s[1]+r]],P,true);ctx.fill()
  }
  ctx.globalAlpha=1;$e('legend').innerHTML='<span class="en-legend"><i style="background:#35dfb5"></i> ≤5m <i style="background:#6cceff"></i> ≤10m <i style="background:#f0c879"></i> ≤15m <i style="background:#ea648f"></i> >15m '+(E.mode==='scenario'?'<i style="background:#91f7d1"></i> New reach':'')+'</span>';
  $e('map-mode-title').textContent=E.mode==='scenario'?'Scenario accessibility':E.mode==='suitability'?'Potential site screening':'Estimated walking reach';
  $e('method').textContent='Straight-line pace proxy · 500 m area samples; not network isochrones. Modelled residents assume uniform postal population.';
 }else if(E.mode==='transit'&&S.base!=='city'){
  ctx.globalAlpha=.72*a;for(const s of X.stops){if(E.transit!=='all'&&!s[3].split(',').includes(E.transit))continue;const [px,py]=P(s[0],s[1]);if(px<0||px>w||py<0||py>h)continue;if(S.zoom<1.6&&!selected&&!s[3].includes('rail')&&!s[3].includes('tram'))continue;ctx.fillStyle=s[3].includes('rail')?'#df9bff':s[3].includes('tram')?'#ffa755':'#59baff';ctx.beginPath();ctx.rect(px-1.6,py-1.6,3.2,3.2);ctx.fill()}
  ctx.globalAlpha=1;for(const p of ePoints){if(selected&&p.district!==selected)continue;let t=eNearest(p,E.transit);if(!t||t.distance>300)continue;let pos=P(p.x,p.y);ctx.strokeStyle='#7bfbc5';ctx.lineWidth=1;ctx.beginPath();ctx.arc(...pos,4.2,0,Math.PI*2);ctx.stroke()}
  $e('map-mode-title').textContent='Transit proximity';$e('legend').innerHTML='<span class="en-legend"><i style="background:#59baff"></i> Bus <i style="background:#ffa755"></i> Tram <i style="background:#df9bff"></i> Rail <i style="background:#7bfbc5"></i> Pharmacy ≤300m</span>';$e('method').textContent='VBB boarding positions; bus points shown when district or zoom is selected. Proximity is straight-line, not route length.';
 }else if((E.mode==='age'||E.mode==='inequality')&&S.base!=='city'){
  const rows=eAgeRows(),metric=r=>E.mode==='age'?r.ratio:r.d.rate,hi=Math.max(...rows.map(metric));for(const r of rows){ctx.beginPath();for(const poly of r.d.polygons)for(const ring of poly){ring.forEach((v,i)=>i?ctx.lineTo(...P(...v)):ctx.moveTo(...P(...v)));ctx.closePath()}const intensity=metric(r)/hi;ctx.fillStyle=intensity>.8?'#d077ac':intensity>.65?'#b491e5':'#3aaebb';ctx.globalAlpha=.45*a;ctx.fill('evenodd');ctx.globalAlpha=1;ctx.strokeStyle='#a5d6e5';ctx.stroke()}
  $e('map-mode-title').textContent=E.mode==='age'?'65+ population pressure':'District rate inequality';$e('legend').innerHTML='<span class="en-legend"><i style="background:#3aaebb"></i> Lower <i style="background:#b491e5"></i> Medium <i style="background:#d077ac"></i> Higher</span>';$e('method').textContent=E.mode==='age'?'Registered 65+ residents (Dec 2025) per mapped pharmacy object (Nov 2026). Different dates; no individual travel claim.':'Original estimated residents denominator; relative district rate bins.';
 }else if(E.mode==='none'){legend()}
 if(E.route&&S.base!=='city'){ctx.lineWidth=6;ctx.strokeStyle='#021724';ePath(E.route.coords,P);ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle='#59edff';ctx.shadowColor='#36d5f8';ctx.shadowBlur=8;ctx.stroke();ctx.shadowBlur=0}
 const pin=(x,y,color,label)=>{const [px,py]=P(x,y);ctx.fillStyle='#061320';ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(px,py,8,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle=color;ctx.font='700 10px system-ui';ctx.textAlign='center';ctx.fillText(label,px,py+3.4)};
 if(E.origin)pin(...E.origin,'#6adaff','O');
 if(E.sel!=null){const p=ePoints[E.sel];pin(p.x,p.y,'#67f9d1','+')}
 E.proposals.forEach((p,i)=>pin(...p,'#ffb960',String(i+1)));
 if(E.candidate)pin(E.candidate[0],E.candidate[1],'#f59dff','?');
 ctx.restore();miniMap()
}
drawFallback=function(){originalDraw();ePaint()};
selectDistrict=function(name,fly=true){originalSelect(name,fly);if(E.pane!=='district')renderPane();drawFallback()};
layer=function(v){E.mode='none';if(E.pane==='access'||E.pane==='plan')ePanel('district');originalLayer(v);drawFallback()};
updateBase=function(v){if(v==='city'&&E.mode!=='none')ePanel('district');originalBase(v);drawFallback()};
const oldPointerUp=fallbackCanvas.onpointerup;
fallbackCanvas.onpointerup=e=>{
 if(moved||!fallbackCanvas._inverse){oldPointerUp(e);return}drag=null;let click=fallbackCanvas._inverse(e.offsetX,e.offsetY);
 if(E.pickOrigin){if(!eWithinBerlin(...click)){eToast('Select an origin inside Berlin');return}E.origin=click;E.pickOrigin=false;E.route=null;E.routeText='Origin selected. Choose walking or driving route.';renderPane();drawFallback();return}
 if(E.pane==='plan'){addSite(...click);return}
 if(E.mode==='none'&&(S.layer==='points'||S.base==='city')){
  const pd=ePoints.filter(p=>!S.district||p.district===S.district).map(p=>({p,d:eDist(fallbackCanvas._project(p.x,p.y),[e.offsetX,e.offsetY])})).sort((a,b)=>a.d-b.d)[0];
  if(pd&&pd.d<12){choosePharmacy(pd.p.i,false);return}
 }
 oldPointerUp(e)
};
function miniMap(){const c=$e('en-mini-canvas'),cx=c.getContext('2d'),w=c.width,h=c.height,s=Math.min((w-10)/(B[2]-B[0]),(h-10)/(B[3]-B[1]));cx.clearRect(0,0,w,h);cx.fillStyle='#091a2a';cx.fillRect(0,0,w,h);const P=(x,y)=>[w/2+(x-(B[0]+B[2])/2)*s,h/2-(y-(B[1]+B[3])/2)*s];for(const d of eDistricts){cx.beginPath();for(const poly of d.polygons)for(const ring of poly){ring.forEach((p,i)=>i?cx.lineTo(...P(...p)):cx.moveTo(...P(...p)));cx.closePath()}cx.fillStyle=S.district===d.name?'#367f9c':'#18394b';cx.fill('evenodd');cx.strokeStyle='#709eb8';cx.lineWidth=.5;cx.stroke()}
 if(fallbackCanvas._inverse){let r=fallbackCanvas.getBoundingClientRect(),cs=[[0,0],[r.width,0],[r.width,r.height],[0,r.height]].map(p=>P(...fallbackCanvas._inverse(...p)));cx.beginPath();cs.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.closePath();cx.strokeStyle='#6bfae5';cx.lineWidth=1.5;cx.stroke()}
 $e('en-compass').textContent='↑ N · '+Math.round(S.yaw)+'°'
}
function flyDistrict(n){
 if(!n){selectDistrict('');resetMap();return}const id=++E.fly;selectDistrict(n);if(eReduced){drawFallback();return}
 const start=performance.now(),duration=620,target=S.base==='city'?1.15:1.04;
 S.zoom=.66;S.panX=-45;S.panY=22;
 function frame(now){if(id!==E.fly)return;const t=Math.min(1,(now-start)/duration),q=1-(1-t)**3;S.zoom=.66+(target-.66)*q;S.panX=-45*(1-q);S.panY=22*(1-q);drawFallback();if(t<1)requestAnimationFrame(frame)}requestAnimationFrame(frame)
}
function orbitCity(){
 if(S.base!=='city'){ePanel('district');updateBase('city')}
 const id=++E.orbit,start=S.yaw,begin=performance.now(),duration=4500;
 if(eReduced){S.yaw=(start+90)%360;drawFallback();return}
 function frame(now){if(id!==E.orbit||S.base!=='city')return;let p=Math.min(1,(now-begin)/duration);S.yaw=(start+p*180+540)%360-180;$e('yaw').value=S.yaw;drawFallback();if(p<1)requestAnimationFrame(frame)}requestAnimationFrame(frame)
}
function startTour(){if(!document.body.classList.contains('presenting'))$e('present').click();if(E.tour){stopTour();return}$e('en-auto-tour').textContent='⏸ Pause';E.tour=setInterval(()=>{if(!document.body.classList.contains('presenting')){stopTour();return}showSlide(S.slide+1);if(S.base==='city')orbitCity()},7000);eToast('Automatic tour · 7 seconds per slide')}
function stopTour(){clearInterval(E.tour);E.tour=null;$e('en-auto-tour').textContent='▶ Auto'}
qa('[data-en]').forEach(b=>b.onclick=()=>ePanel(b.dataset.en));
$e('en-collapse').onclick=()=>{document.body.classList.toggle('en-compact');setTimeout(drawFallback,100)};
$e('en-immersive').onclick=()=>{document.body.classList.toggle('en-immersive');$e('en-immersive').textContent=document.body.classList.contains('en-immersive')?'⊡ Exit immersive':'⛶ Immersive';setTimeout(drawFallback,50)};
$e('en-tour').onclick=()=>{ePanel('district');startTour()};$e('en-auto-tour').onclick=startTour;
$e('exit').addEventListener('click',stopTour);$e('present').addEventListener('click',()=>ePanel('district'),true);
$e('en-opacity').oninput=e=>{E.opacity=+e.target.value/100;window.enterpriseOpacity=E.opacity;drawFallback()};
$e('en-labels').onchange=e=>{window.enterpriseLabels=e.target.checked;drawFallback()};
$e('en-fly').onclick=()=>flyDistrict(S.district||'Mitte');$e('en-city-orbit').onclick=orbitCity;
$e('en-pitch').onchange=e=>{S.pitch=e.target.checked?45:0;$e('pitch').value=S.pitch;drawFallback()};
$e('en-home').onclick=()=>{E.fly++;selectDistrict('');resetMap()};$e('en-mini-canvas').onclick=e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*172,y=(e.clientY-r.top)/r.height*120,s=Math.min(162/(B[2]-B[0]),110/(B[3]-B[1])),px=(x-86)/s+(B[0]+B[2])/2,py=-(y-60)/s+(B[1]+B[3])/2,d=eDistricts.find(r=>r.polygons.some(poly=>inside(px,py,poly)));if(d)flyDistrict(d.name)};
$e('district').onchange=()=>flyDistrict($e('district').value);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){E.pickOrigin=false;E.orbit++;if(document.body.classList.contains('en-immersive'))$e('en-immersive').click()}});
const oldGo=go;go=function(page){oldGo(page);if(page==='command')drawFallback()};
window.enterpriseOpacity=.85;window.enterpriseLabels=true;
ePanel('district');
