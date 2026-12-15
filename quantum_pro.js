'use strict';
// Additive Professional workspace. The imported Q, D and X snapshots remain read-only.
const qpThemes={
 aurora:{name:'Quantum Aurora',bg:'#090f20',nav:'#10182d',panel:'#101a30',panel2:'#182543',line:'#34496b',ink:'#edf3fc',muted:'#b0bdd5',accent:'#8cb4ff',cyan:'#55d9f5',violet:'#c0a3ff',gold:'#f5c76b',blue:'#77aaff',active:'#263c69',map:'#101a2d',road:'#607594',minor:'#293a53',water:'#183e68',park:'#203744',light:false},
 royal:{name:'Royal Platinum',bg:'#14131b',nav:'#1c1b27',panel:'#222130',panel2:'#2d2b3c',line:'#514c64',ink:'#f3f1f8',muted:'#c6c1d1',accent:'#f5c76b',cyan:'#83dcf1',violet:'#c9b5f9',gold:'#f5c76b',blue:'#9ebfff',active:'#41382a',map:'#201e2b',road:'#918ba2',minor:'#393749',water:'#283856',park:'#353d43',light:false},
 cyber:{name:'Cyberpunk',bg:'#160e26',nav:'#241634',panel:'#271938',panel2:'#36224e',line:'#674783',ink:'#fff0fe',muted:'#ddc1e3',accent:'#f78fd7',cyan:'#61def5',violet:'#d6a5ff',gold:'#ffd48a',blue:'#9fbdff',active:'#512953',map:'#20132f',road:'#845b9b',minor:'#422b54',water:'#252d60',park:'#33364f',light:false},
 ocean:{name:'Ocean Intelligence',bg:'#081c2e',nav:'#0b2940',panel:'#103047',panel2:'#173e57',line:'#3c607b',ink:'#e9f8ff',muted:'#b3d2e3',accent:'#7cdafa',cyan:'#67e8f9',violet:'#b9b6ff',gold:'#f5d389',blue:'#85b5ff',active:'#164b68',map:'#0c2639',road:'#537d92',minor:'#244a60',water:'#113d66',park:'#25494b',light:false},
 arctic:{name:'Arctic Professional',bg:'#e8edf6',nav:'#f9fbff',panel:'#ffffff',panel2:'#edf2fa',line:'#b4c3d9',ink:'#172b4b',muted:'#4a607d',accent:'#2459b5',cyan:'#086e89',violet:'#6c41ba',gold:'#865700',blue:'#235bb8',active:'#d0e0fc',map:'#e9edf4',road:'#879bb2',minor:'#c0cbd9',water:'#b2d8ed',park:'#d0e1dc',light:true},
 graphite:{name:'Graphite Executive',bg:'#15171c',nav:'#20232b',panel:'#252831',panel2:'#303540',line:'#505969',ink:'#f5f7fb',muted:'#c0c9d6',accent:'#a6c7f7',cyan:'#80d7ee',violet:'#c6b7ef',gold:'#ffd084',blue:'#9bc2ff',active:'#34445c',map:'#212731',road:'#778698',minor:'#39424e',water:'#31445c',park:'#37484b',light:false}
};
const qpColors={pharmacy:'#43d7f0',walk:['#21ba85','#f3c65e','#f39552','#ed647c','#8c9aaf'],transit:['#5693ff','#f4be65','#bc9bff'],health:['#ef82ae','#ff6f80'],proposal:'#ff983f',water:'#53a4ed',rail:'#c9a7f5'};
const qpRamps={coverage:['#28375f','#3965a2','#5a95e0','#8fc4ff','#c6e4ff'],density:['#352955','#62458e','#9468cc','#be95eb','#e1c4ff'],population:['#392b56','#65448d','#946bc2','#ba9ae4','#e0c6ff'],age:['#514126','#936c39','#ce9d4e','#f3c669','#ffe6ab'],growth:['#674563','#a66c91','#ccb5bf','#81b6e2','#5598d5']};
const qp={theme:'aurora',overlays:{},opacity:{},pitch:0,yaw:0,mode:'flat',buildings:[],buildStatus:'',buildBox:null,buildSeq:0,clusters:true,mini:true,tool:'',measure:[],area:[],selection:null,hits:new Map(),legend:new Map(),tour:-1,bookmark:null,themeBefore:null};
const qpMetricLayers=['coverage','density','population','age','growth'];
const qpOverlayOptions={points:'Pharmacies',walk:'Walking access',cycle:'Cycling access',transit:'Public transport',health:'Healthcare',barriers:'Water and rail'};
const qpLayerName=k=>qLabels[k]||qpOverlayOptions[k]||k;
qLabels.population='Residents per km²';
$('q-layer').add(new Option('Residents per km²','population'));
const qpBaseValue=qValue;
qValue=function(r,layer){return layer==='population'&&r.area>0?r.population/r.area:qpBaseValue(r,layer)};
const qpTheme=()=>qpThemes[qp.theme];
function qpSetTheme(key){
 if(!qpThemes[key])return;
 qp.theme=key;const t=qpTheme(),root=document.documentElement;
 root.classList.add('qp-professional');
 for(const k of ['bg','nav','panel','panel2','line','ink','muted','accent','cyan','violet','gold','blue','active'])root.style.setProperty('--qp-'+k,t[k]);
 root.style.setProperty('--qp-glass',t.panel+'ee');root.style.setProperty('--qp-scheme',t.light?'light':'dark');
 qstate.night=!t.light;$('q-daynight').setAttribute('aria-pressed',String(t.light));$('qp-theme').value=key;qDraw();
}
function qpEffectivePalette(){const t=qpTheme();return qstate.night===!t.light?t:qstate.night?qpThemes.aurora:qpThemes.arctic}
function qpPath(c,pts,close=true){c.beginPath();for(let i=0;i<pts.length;i++)i?c.lineTo(...pts[i]):c.moveTo(...pts[i]);if(close)c.closePath()}
function qpBucket(d,mode){if(d==null||Number.isNaN(d))return 4;if(d===Infinity)return 3;const m=d/(mode==='cycle'?250:75);return m<=5?0:m<=10?1:m<=15?2:3}
function qpRamp(layer,val,lo,hi){if(val==null||!Number.isFinite(val))return '#8994a4';return qpRamps[layer][Math.min(4,Math.max(0,Math.floor((val-lo)/(hi-lo||1)*5)))]}
function qpGrid(points,step=1000){const groups=new Map();for(const p of points){let x=Math.floor(p.x/step),y=Math.floor(p.y/step),k=x+','+y;const a=groups.get(k)||{x:(x+.5)*step,y:(y+.5)*step,count:0,points:[]};a.count++;a.points.push(p);groups.set(k,a)}return [...groups.values()]}
function qpClusters(points,P,w,h,active){const groups=new Map();for(const p of points){const [x,y]=P(p.x,p.y);if(x<0||y<0||x>w||y>h)continue;const key=active?Math.floor(x/36)+','+Math.floor(y/36):String(p.i);let g=groups.get(key);if(!g){g={pts:[],x:0,y:0};groups.set(key,g)}g.pts.push(p);g.x+=x;g.y+=y}return [...groups.values()].map(g=>({...g,x:g.x/g.pts.length,y:g.y/g.pts.length}))}
function qpBasemap(c,P,w,h,s,cv,inv){
 const t=qpEffectivePalette();c.fillStyle=t.map;c.fillRect(0,0,w,h);
 if(qHD.state!=='ready'){cv.dataset.basemap='bkg-overview';if(streetOverview.naturalWidth&&qp.mode==='flat'){const a=P(streetOverviewBox[0],streetOverviewBox[3]),b=P(streetOverviewBox[2],streetOverviewBox[1]);c.globalAlpha=.88;c.filter=qstate.night?'none':'invert(1) hue-rotate(180deg) saturate(.55)';c.drawImage(streetOverview,a[0],a[1],b[0]-a[0],b[1]-a[1]);c.filter='none';c.globalAlpha=1}return}
 cv.dataset.basemap='osm-vector';
 const corners=[[0,0],[w,0],[0,h],[w,h]].map(p=>inv(...p)),xmin=Math.min(...corners.map(p=>p[0]))-300,xmax=Math.max(...corners.map(p=>p[0]))+300,ymin=Math.min(...corners.map(p=>p[1]))-300,ymax=Math.max(...corners.map(p=>p[1]))+300;
 const rules={8:[t.park,0],7:[t.water,0],6:[qpColors.water,1],5:[t.road,.8],4:[t.minor,.65],3:[t.minor,.95],2:[t.road,1.05],1:[t.road,1.45],0:[t.road,1.95]};
 const show={0:0,1:0,2:.006,3:.015,4:.045,5:.008,6:0,7:0,8:0};let labels=[];
 c.save();c.lineJoin='round';c.lineCap='round';
 for(const kind of [8,7,6,5,4,3,2,1,0]){
  if(s<show[kind])continue;const [color,line]=rules[kind];c.beginPath();
  for(const f of qHD.groups[kind]){
   if(f.maxX<xmin||f.minX>xmax||f.maxY<ymin||f.minY>ymax)continue;
   const p=f.pts;c.moveTo(...P(p[0],p[1]));for(let i=2;i<p.length;i+=2)c.lineTo(...P(p[i],p[i+1]));if(kind>=7)c.closePath();
   if(qstate.labels&&f.name&&kind<=3&&s>.04){const len=Math.hypot(f.maxX-f.minX,f.maxY-f.minY)*s;if(len>=45)labels.push({f,kind,len})}
  }
  if(kind>=7){c.fillStyle=color;c.fill('nonzero')}else{c.strokeStyle=color;c.lineWidth=line*(s>.065?1.35:1);c.globalAlpha=kind===6?.63:1;c.stroke();c.globalAlpha=1}
 }
 c.restore();cv.qHDLabels=labels;
}
function qpMetric(c,P,layer,opacity){const vals=D.districts.map(r=>qValue(r,layer)).filter(Number.isFinite),lo=layer==='growth'?Math.min(0,...vals):0,hi=Math.max(layer==='growth'?.01:1,...vals);for(const r of D.districts){c.beginPath();for(const poly of r.polygons)for(const ring of poly){ring.forEach((p,i)=>i?c.lineTo(...P(...p)):c.moveTo(...P(...p)));c.closePath()}c.fillStyle=qpRamp(layer,qValue(r,layer),lo,hi);c.globalAlpha=opacity;c.fill('evenodd');c.globalAlpha=1}return {lo,hi}}
function qpOverlay(c,P,w,h,s,layer,opacity){
 c.save();c.globalAlpha=opacity;
 if(['walk','cycle','scenario','baseline'].includes(layer)){const ds=layer==='scenario'?qScenario():null,mode=layer==='cycle'?'cycle':'walk';
  X.samples.forEach((p,i)=>{if(qstate.district&&p[5]!==qstate.district)return;const d=ds?ds[i]:layer==='baseline'?p[4]:qDist(i,layer);const [x,y]=P(p[0],p[1]);if(x<0||y<0||x>w||y>h)return;c.fillStyle=qpColors.walk[qpBucket(d,mode)];const size=Math.max(2,Math.min(12,s*440));c.fillRect(x-size/2,y-size/2,size,size)})}
 if(layer==='transit'){for(const t of X.stops){const [x,y]=P(t[0],t[1]);if(x<0||y<0||x>w||y>h)continue;c.fillStyle=t[3].includes('rail')?qpColors.transit[2]:t[3].includes('tram')?qpColors.transit[1]:qpColors.transit[0];c.fillRect(x-1.6,y-1.6,3.2,3.2)}}
 if(layer==='health'){for(const t of Q.healthcare){const [x,y]=P(t[0],t[1]);if(x<0||y<0||x>w||y>h)continue;c.fillStyle=t[3]==='hospital'?qpColors.health[1]:qpColors.health[0];c.fillRect(x-4,y-4,8,8);c.fillStyle='#fff';c.fillRect(x-1,y-3,2,6);c.fillRect(x-3,y-1,6,2)}}
 if(layer==='barriers'&&Q.network){for(const [kind,line] of Q.network.barriers){c.strokeStyle=kind==='water'?qpColors.water:qpColors.rail;c.lineWidth=kind==='water'?2.4:1.2;qpPath(c,line.map(p=>P(...p)),false);c.stroke()}}
 c.restore();
}
function qpExtrusion(c,ring,h,P,color){const bottom=ring.map(p=>P(...p)),top=ring.map(p=>P(p[0],p[1],h));for(let i=0;i<bottom.length-1;i++){qpPath(c,[bottom[i],bottom[i+1],top[i+1],top[i]]);c.fillStyle=i%2?color:'#354d75';c.fill()}qpPath(c,top);c.fillStyle=color;c.fill();c.strokeStyle='#c2d5ee88';c.lineWidth=.55;c.stroke()}
function qpThree(c,P,s,w,h,cv){
 if(qp.mode==='density'){
  const grids=qpGrid(qScope()).sort((a,b)=>P(a.x,a.y)[1]-P(b.x,b.y)[1]);
  for(const g of grids){const [x,y]=P(g.x,g.y);if(x< -100||x>w+100||y< -100||y>h+100)continue;const r=340,top=450*g.count,ring=[[g.x-r,g.y-r],[g.x+r,g.y-r],[g.x+r,g.y+r],[g.x-r,g.y+r],[g.x-r,g.y-r]];qpExtrusion(c,ring,top,P,qpRamp('density',g.count,0,Math.max(...grids.map(a=>a.count))));if(s>.02){const [tx,ty]=P(g.x,g.y,top);c.fillStyle='#fff';c.font='bold 10px system-ui';c.textAlign='center';c.fillText(String(g.count),tx,ty-3)}}
 }else if(qp.mode==='buildings'){const items=qp.buildings.map(b=>({...b,y:P(...b.poly[0][0])[1]})).sort((a,b)=>a.y-b.y);for(const b of items){const p=P(...b.poly[0][0]);if(p[0]<-200||p[0]>w+200||p[1]<-250||p[1]>h+250)continue;qpExtrusion(c,b.poly[0],b.h,P,'#8e9db9')}}
}
function qpMarkerDraw(c,P,w,h,s,cv,layer,alpha){
 const points=qScope(),cluster=qp.clusters&&qp.mode==='flat'&&layer!=='schedule'&&layer!=='scenario'&&layer!=='baseline'&&qstate.tab!=='plan'&&!qstate.routePick&&qstate.zoom<6.5;
 const groups=qpClusters(points,P,w,h,cluster),hits=[],labelBoxes=[];
 c.save();
 for(const g of groups){const p=g.pts[0],selected=g.pts.some(p=>p.i===qstate.selection),n=g.pts.length,closed=layer==='scenario'&&qstate.closed.has(p.i),st=qStatus(p.i),tone=closed?qpColors.walk[3]:layer==='schedule'?({scheduled:qpColors.walk[0],out_of_hours:qpColors.walk[2],unknown:qpColors.walk[4]})[st]:qpColors.pharmacy;
  const r=n>1?Math.min(18,9+Math.log2(n)*2):selected?6.5:Math.max(2.8,Math.min(6,2.1*qstate.zoom));
  c.globalAlpha=selected?1:alpha;c.fillStyle=tone;c.shadowBlur=selected?10:0;c.shadowColor=tone;c.beginPath();c.arc(g.x,g.y,r,0,2*Math.PI);c.fill();c.shadowBlur=0;c.strokeStyle=qstate.night?'#0c1424':'#fff';c.lineWidth=1.5;c.stroke();
  if(n>1){c.font='bold 11px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#0b2337';c.fillText(String(n),g.x,g.y+.5)}
  else if(qstate.zoom>2.2||selected||closed){c.strokeStyle='#092238';c.lineWidth=1.5;qpPath(c,[[g.x-r*.57,g.y],[g.x+r*.57,g.y]],false);c.stroke();if(!closed){qpPath(c,[[g.x,g.y-r*.57],[g.x,g.y+r*.57]],false);c.stroke()}}
  if(selected){c.strokeStyle=qpEffectivePalette().ink;c.lineWidth=1.5;c.beginPath();c.arc(g.x,g.y,r+4,0,2*Math.PI);c.stroke()}
  hits.push({...g,r});
  if(n===1&&qstate.labels&&qstate.zoom>=8&&p.name){c.font='600 10px system-ui';const text=p.name.length>31?p.name.slice(0,29)+'…':p.name,l=c.measureText(text).width,x=g.x+8,y=g.y-8,b=[x,y-11,x+l,y+3];if(b[2]<w-6&&b[1]>40&&y<h-72&&!labelBoxes.some(a=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3])){labelBoxes.push(b);c.textAlign='left';c.textBaseline='alphabetic';c.lineWidth=3.5;c.strokeStyle=qpEffectivePalette().map;c.strokeText(text,x,y);c.fillStyle=qpEffectivePalette().ink;c.fillText(text,x,y)}}
 }
 c.restore();qp.hits.set(cv,hits);
 cv.dataset.clusters=String(groups.filter(g=>g.pts.length>1).length);cv.dataset.visiblePharmacies=String(groups.reduce((a,g)=>a+g.pts.length,0));
}
function qpLegendEntries(layer,cv){
 const access=qpColors.walk.map((x,i)=>[x,['≤5 min','5–10 min','10–15 min','>15 min','Unknown'][i]]);
 if(['walk','cycle'].includes(layer))return access;
 if(['scenario','baseline'].includes(layer))return [...access.map(([c,n])=>[c,n==='Unknown'?n:n+' proxy']),...(layer==='scenario'?[[qpColors.proposal,'Hypothetical site']]:[])];
 if(qpMetricLayers.includes(layer)){const vals=D.districts.map(r=>qValue(r,layer)).filter(Number.isFinite),lo=layer==='growth'?Math.min(0,...vals):0,hi=Math.max(layer==='growth'?.01:1,...vals);return [[qpRamps[layer][0],qFmt(lo,layer==='population'?0:1)+' low'],[qpRamps[layer][2],'mid'],[qpRamps[layer][4],qFmt(hi,layer==='population'?0:1)+' high'],['#8994a4','Unknown']]}
 if(layer==='transit')return qpColors.transit.map((c,i)=>[c,['Bus','Tram','Rail'][i]]);
 if(layer==='health')return qpColors.health.map((c,i)=>[c,['Clinic','Hospital'][i]]);
 if(layer==='barriers')return [[qpColors.water,'Water'],[qpColors.rail,'Rail']];
 if(layer==='schedule')return [[qpColors.walk[0],'Recorded schedule open'],[qpColors.walk[2],'Outside schedule'],[qpColors.walk[4],'Unknown']];
 return [[qpColors.pharmacy,'Mapped pharmacy']];
}
function qpActiveOverlays(layer,cv){const a={};if(!qpMetricLayers.includes(layer)&&layer!=='points'&&layer!=='schedule')a[layer]=.72;
 if(cv===qCan[0]&&qstate.tab!=='plan')for(const [k,on] of Object.entries(qp.overlays))if(on&&k!=='points'){if(k==='walk')delete a.cycle;if(k==='cycle')delete a.walk;a[k]=qp.opacity[k]??.65;}
 return a;
}
function qpAnnotations(c,P,cv){
 if(cv!==qCan[0])return;
 const t=qpEffectivePalette();c.save();c.strokeStyle=t.gold;c.fillStyle=t.gold;c.lineWidth=2;
 if(qp.measure.length){const a=qp.measure.map(p=>P(...p));if(a.length===2){qpPath(c,a,false);c.stroke();const m=Math.hypot(qp.measure[1][0]-qp.measure[0][0],qp.measure[1][1]-qp.measure[0][1]);c.fillStyle=t.ink;c.font='bold 12px system-ui';c.fillText(qFmt(m/1000,2)+' km straight-line',(a[0][0]+a[1][0])/2+7,(a[0][1]+a[1][1])/2-7)}for(const p of a){c.beginPath();c.arc(...p,4,0,2*Math.PI);c.fill()}}
 if(qp.area.length===2){const [a,b]=qp.area,poly=[[a[0],a[1]],[a[0],b[1]],[b[0],b[1]],[b[0],a[1]]].map(p=>P(...p));qpPath(c,poly);c.globalAlpha=.15;c.fill();c.globalAlpha=1;c.setLineDash([6,3]);c.stroke()}
 c.restore();
}
qCanvas=function(cv,layer){
 const r=cv.getBoundingClientRect();if(!r.width||!r.height)return;
 const w=r.width,h=r.height,d=qHDResolution(w,h),c=cv.getContext('2d');cv.width=Math.round(w*d);cv.height=Math.round(h*d);c.setTransform(cv.width/w,0,0,cv.height/h,0,0);cv.dataset.dpr=String(d);cv.qHDLabels=[];
 const s=qScale(),three=qp.mode!=='flat'&&qstate.tab!=='compare'&&qstate.tab!=='plan',angle=three?qp.yaw*Math.PI/180:0,pitch=three?qp.pitch*Math.PI/180:0,co=Math.cos(angle),si=Math.sin(angle),sq=Math.cos(pitch);
 const P=(x,y,z=0)=>{const a=x-qstate.cx,b=y-qstate.cy;return [w/2+(a*co-b*si)*s,h/2-(a*si+b*co)*s*sq-z*s*Math.sin(pitch)]};
 const inv=(x,y)=>{const a=(x-w/2)/s,b=-(y-h/2)/s/sq;return [qstate.cx+a*co+b*si,qstate.cy-a*si+b*co]};cv.qInverse=inv;cv.qScale=s;cv.qProject=P;cv.dataset.camera=three?qp.mode:'flat';
 qpBasemap(c,P,w,h,s,cv,inv);
 if(qpMetricLayers.includes(layer)&&!(three&&qp.mode==='density'))qpMetric(c,P,layer,.64);
 const t=qpEffectivePalette();
 for(const r of D.districts){c.beginPath();for(const poly of r.polygons)for(const ring of poly){ring.forEach((p,i)=>i?c.lineTo(...P(...p)):c.moveTo(...P(...p)));c.closePath()}c.strokeStyle=r.name===qstate.district?t.gold:t.road+'aa';c.lineWidth=r.name===qstate.district?2.3:.85;c.stroke()}
 const overlays=three&&qp.mode==='density'?{}:qpActiveOverlays(layer,cv);for(const [k,a] of Object.entries(overlays))qpOverlay(c,P,w,h,s,k,a);
 if(three)qpThree(c,P,s,w,h,cv);
 const showPharm=(!qpMetricLayers.includes(layer))||qp.overlays.points;
 if(!three&&qHD.state==='ready')qHDStreetLabels(c,P,w,h,cv);
 if(showPharm&&(!three||qp.mode==='buildings'))qpMarkerDraw(c,P,w,h,s,cv,layer,qp.overlays.points?(qp.opacity.points??1):['walk','cycle','health','transit','barriers'].includes(layer)?.7:1);else{qp.hits.set(cv,[]);cv.dataset.clusters='0';cv.dataset.visiblePharmacies='0'}
 if(qstate.labels){c.textAlign='center';c.font='600 '+(w<400?10:11)+'px system-ui';for(const r of D.districts){if(qstate.district&&qstate.district!==r.name&&qstate.zoom>1.3)continue;const [x,y]=P(r.x,r.y);const n=r.name.replace('Charlottenburg-Wilmersdorf','Charlottenburg-W.').replace('Friedrichshain-Kreuzberg','Friedrichshain-K.').replace('Tempelhof-Schöneberg','Tempelhof-S.').replace('Steglitz-Zehlendorf','Steglitz-Z.').replace('Marzahn-Hellersdorf','Marzahn-H.').replace('Treptow-Köpenick','Treptow-K.');c.strokeStyle=t.map;c.lineWidth=3;c.strokeText(n,x,y);c.fillStyle=t.ink;c.fillText(n,x,y)}}
 if(layer==='scenario'){for(const p of qstate.adds){const [x,y]=P(...p);c.fillStyle=qpColors.proposal;c.strokeStyle='#fff';qpPath(c,[[x,y-7],[x+7,y],[x,y+7],[x-7,y]]);c.fill();c.stroke()}}
 if(qstate.routeOrigin){const [x,y]=P(...qstate.routeOrigin);c.strokeStyle='#fff';c.fillStyle=t.blue;c.lineWidth=2;c.beginPath();c.arc(x,y,6,0,2*Math.PI);c.fill();c.stroke()}
 if(qstate.route?.length){qpPath(c,qstate.route.map(p=>P(...p)),false);c.lineWidth=6;c.strokeStyle='#122139';c.stroke();c.lineWidth=3;c.strokeStyle=qpColors.transit[0];c.stroke()}
 qpAnnotations(c,P,cv);
 let items=qpLegendEntries(layer,cv);
 if(three&&qp.mode==='density')items=[[qpRamps.density[3],'1 km grid · column height = count (450 visual m/object)']];
 else {for(const k of Object.keys(overlays))if(k!==layer)items.push(...qpLegendEntries(k,cv));if(showPharm&&!['points','schedule'].includes(layer))items.push([qpColors.pharmacy,'Mapped pharmacy']);}
 qp.legend.set(cv,[...new Map(items.map(a=>[a[1],a])).values()]);
 if(cv===qCan[0]){$('q-scale').textContent=qFmt(100/s/1000,1)+' km / 100 px';const approx=90/s,power=10**Math.floor(Math.log10(approx)),meters=[1,2,5,10].map(v=>v*power).filter(v=>v<=approx).pop()||power;$('qp-scale-line').style.width=Math.round(meters*s)+'px';$('qp-scale-text').textContent=(meters>=1000?qFmt(meters/1000,meters%1000?1:0)+' km':qFmt(meters)+' m')+(three?' (horizontal)':'');}
};
qLegend=function(layer){const left=qp.legend.get(qCan[0])||qpLegendEntries(layer,qCan[0]),right=$('q-second').hidden?[]:qp.legend.get(qCan[1])||[];const make=(items,side)=>items.map(([v,n])=>'<span><i style="background:'+v+'"></i>'+esc(side+n)+'</span>').join('');$('q-legend').innerHTML=make(left,right.length?'L · ':'')+make(right,'R · ');if((qstate.layer==='walk'||qstate.layer==='cycle'||qp.overlays.walk||qp.overlays.cycle)&&!Q.network)$('q-legend').insertAdjacentHTML('beforeend','<span>Distances are straight-line proxies</span>')};
const qpToolbar=document.querySelector('#quantum .q-toolbar');
const qpTabs=document.querySelector('#quantum .q-tabs');
const qpMapBody=$('q-mapbody');
qpTabs.insertAdjacentHTML('beforeend','<label class="qp-theme-label"><span style="font-size:10px;color:var(--qp-muted);margin-right:5px">Theme</span><select id="qp-theme" aria-label="Professional colour theme">'+Object.entries(qpThemes).map(([k,t])=>qOpt(k,t.name,qp.theme)).join('')+'</select></label>');
qpToolbar.insertAdjacentHTML('beforeend','<button id="qp-tool-button" aria-expanded="false">Map tools ▾</button><button id="qp-max" aria-pressed="false" title="Expand the map workspace">Expand map</button><button id="qp-download" title="Download a high-resolution map with legend and attribution">Export map ↓</button><button id="qp-tour">Guided tour</button>');
$('q-3d').textContent='3D buildings';$('q-hex').textContent='3D density';$('q-3d').removeAttribute('title');
qpMapBody.insertAdjacentHTML('beforeend','<div id="qp-tools" hidden></div><div id="qp-popup" hidden></div><div id="qp-mini" title="Click to recenter the main map"><canvas id="qp-mini-canvas" width="264" height="180" aria-label="Berlin overview minimap"></canvas></div><div id="qp-map-note" role="status"></div><div id="qp-scale-bar"><div id="qp-scale-line"></div><span id="qp-scale-text"></span></div>');
document.querySelector('#quantum .q-work').insertAdjacentHTML('beforebegin','<div id="qp-lead" hidden><button id="qp-tour-prev" aria-label="Previous presentation step">←</button><strong id="qp-tour-title"></strong><span id="qp-tour-summary"></span><button id="qp-tour-next" aria-label="Next presentation step">→</button><button id="qp-tour-exit">Exit tour</button></div>');
titles.quantum='Berlin Quantum Professional';$('page-title').textContent=titles.quantum;
const qpOldGo=go;go=function(page){if(page!=='quantum'){qpExitTour();$('qp-tools').hidden=true;$('qp-popup').hidden=true}qpOldGo(page)};
const qpOriginalDraw=qDraw;
qDraw=function(){if(S.page!=='quantum')return;qpOriginalDraw();qpMiniDraw();if(qp.mode==='flat'&&qp.overlays.walk&&qstate.layer==='cycle')$('q-left-label').textContent='Walking overlay · cycling base hidden';if(qp.mode==='flat'&&qp.overlays.cycle&&qstate.layer==='walk')$('q-left-label').textContent='Cycling overlay · walking base hidden';if(qp.mode==='density')$('q-left-label').textContent='3D pharmacy density · mapped count';if(qp.mode==='buildings')$('q-left-label').textContent='3D city · measured heights where available';const note=qp.mode==='flat'?'':qp.mode==='density'?'3D density • 1 km cells • height = mapped count; overlays paused':qp.buildStatus||'Measured buildings · local view';
 $('qp-map-note').textContent=qp.tool==='measure'?(qp.measure.length===2?'Projected straight-line distance · not a walking route':'Measure: click two points'):qp.tool==='area'?(qp.area.length===2?qFmt(qpAreaPoints().length)+' mapped pharmacies in selection':'Select area: click opposite corners'):note;
 $('q-3d').setAttribute('aria-pressed',String(qp.mode==='buildings'));$('q-hex').setAttribute('aria-pressed',String(qp.mode==='density'));
};
function qpMiniDraw(){
 if(!qp.mini||$('q-second').hidden===false){$('qp-mini').hidden=true;return}$('qp-mini').hidden=false;
 const cv=$('qp-mini-canvas'),c=cv.getContext('2d'),t=qpEffectivePalette(),w=cv.width,h=cv.height,s=Math.min((w-18)/(B[2]-B[0]),(h-18)/(B[3]-B[1])),cx=(B[0]+B[2])/2,cy=(B[1]+B[3])/2,P=(x,y)=>[w/2+(x-cx)*s,h/2-(y-cy)*s];
 c.fillStyle=t.map;c.fillRect(0,0,w,h);for(const r of D.districts){c.beginPath();for(const poly of r.polygons)for(const ring of poly){ring.forEach((p,i)=>i?c.lineTo(...P(...p)):c.moveTo(...P(...p)));c.closePath()}c.fillStyle=r.name===qstate.district?t.gold+'65':t.road+'44';c.fill('evenodd');c.strokeStyle=t.road;c.lineWidth=1;c.stroke()}
 const main=qCan[0],r=main.getBoundingClientRect();if(main.qInverse){const v=[[0,0],[r.width,0],[r.width,r.height],[0,r.height]].map(p=>P(...main.qInverse(...p)));qpPath(c,v);c.strokeStyle=t.gold;c.lineWidth=3;c.stroke()}cv.qMiniInverse=(x,y)=>[(x-w/2)/s+cx,(h/2-y)/s+cy];
}
$('qp-mini-canvas').addEventListener('click',e=>{const cv=e.target,r=cv.getBoundingClientRect();if(!cv.qMiniInverse)return;[qstate.cx,qstate.cy]=cv.qMiniInverse(e.offsetX/r.width*cv.width,e.offsetY/r.height*cv.height);qDraw()});
const qpOldPanel=qPanel;
qPanel=function(){qpOldPanel();const target=$('q-content'),scope=qScope(),v=qCoverage(qstate.layer==='cycle'?'cycle':'walk'),known=scope.filter(p=>Q.schedules[p.i]!=null).length,matched=Q.network?.matched_samples??0,named=scope.filter(p=>p.name&&p.postal).length;
 if(['walk','cycle'].includes(qstate.layer)&&qstate.tab==='explore'){
  const mode=qstate.layer, rows=[5,10,15].map(m=>{const a=qCoverage(mode,false,m);return qRow('Within '+m+' minutes',qPct(a.covered,a.known))}).join('');
  target.insertAdjacentHTML('beforeend','<h3>Network accessibility bands</h3>'+rows+'<p>Weighted 500 m postal-area sample estimates; fixed '+(mode==='cycle'?15:4.5)+' km/h; unknown samples remain separate. '+(Q.network?'OSM network distances.':'Straight-line proxy only.')+' These are sample cells, not exact catchment polygons.</p>');
 }
 if(qstate.layer==='population'&&qstate.tab==='explore')target.insertAdjacentHTML('beforeend','<h3>Population density</h3>'+qRow('Residents / km²',qDistrict()?qFmt(qValue(qDistrict(),'population')):qFmt(D.districts.reduce((a,b)=>a+b.population,0)/D.districts.reduce((a,b)=>a+b.area,0)))+'<p>Original population denominator divided by geographic district area, not the projected 2027 population.</p>');
 target.insertAdjacentHTML('beforeend','<details id="qp-data-panel"><summary>Data quality & methodology</summary><dl><dt>Vector basemap</dt><dd>OSM / Geofabrik · '+esc(qHD.timestamp||'Bundled BKG fallback')+' · '+qFmt(qHD.count)+' features</dd><dt>Original mapped objects</dt><dd>'+qFmt(scope.length)+' (not verified businesses)</dd><dt>Name and postcode recorded</dt><dd>'+qFmt(named)+' / '+qFmt(scope.length)+' · '+qPct(named,scope.length)+'</dd><dt>Supported regular-week schedules</dt><dd>'+qFmt(known)+' / '+qFmt(scope.length)+' · not current opening status</dd><dt>Network snapshot</dt><dd>'+esc(Q.network?.timestamp||'Not bundled; proxy only')+' · '+qFmt(matched)+' matched citywide samples</dd><dt>Estimated weighted sample population with known distance</dt><dd>'+qFmt(v.known)+' known · '+qFmt(v.unknown)+' unknown</dd><dt>Forecast</dt><dd>Berlin Senate medium variant; 2024–2040 interpolation, separate from historical rate denominator.</dd><dt>Transport</dt><dd>Static VBB GTFS boarding points; no real-time arrivals.</dd><dt>3D</dt><dd>Grid count columns are analytical symbols, not buildings. Building heights only from the official Berlin dataset when available.</dd></dl><p><a href="'+esc(Q.forecast.url)+'" target="_blank" rel="noopener">Senate forecast</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OSM attribution</a></p></details>');
};
function qpAreaPoints(){if(qp.area.length!==2)return[];const [a,b]=qp.area;return qScope().filter(p=>p.x>=Math.min(a[0],b[0])&&p.x<=Math.max(a[0],b[0])&&p.y>=Math.min(a[1],b[1])&&p.y<=Math.max(a[1],b[1]))}
function qpPopup(p){
 if(!p){$('qp-popup').hidden=true;return}const el=$('qp-popup');el.innerHTML='<button id="qp-popup-close" aria-label="Close pharmacy card">×</button><strong>'+esc(p.name||'Unnamed pharmacy')+'</strong><p>'+esc(p.district||'District unknown')+' · '+esc(p.postal||'Postcode unknown')+'</p><p>'+esc(qScheduleText[qStatus(p.i)])+' · recorded schedule, not live</p><button id="qp-popup-finder">Inspect & route</button>';el.hidden=false;$('qp-popup-close').onclick=()=>el.hidden=true;$('qp-popup-finder').onclick=()=>{el.hidden=true;qSetTab('finder')};
}
const qpOldSelect=qSelectMap;
qSelectMap=function(cv,e){
 if(qstate.routePick||qstate.tab==='plan'){qpOldSelect(cv,e);return}
 const a=cv.qInverse(e.offsetX,e.offsetY);
 if(qp.tool==='measure'){if(qp.measure.length===2)qp.measure=[];qp.measure.push(a);qDraw();return}
 if(qp.tool==='area'){if(qp.area.length===2)qp.area=[];qp.area.push(a);qDraw();return}
 const g=(qp.hits.get(cv)||[]).find(g=>Math.hypot(g.x-e.offsetX,g.y-e.offsetY)<=g.r+5);
 if(g?.pts.length>1){qstate.cx=g.pts.reduce((a,p)=>a+p.x,0)/g.pts.length;qstate.cy=g.pts.reduce((a,p)=>a+p.y,0)/g.pts.length;qstate.zoom=Math.min(28,Math.max(3,qstate.zoom*2.15));qDraw();return}
 if(g?.pts.length===1){const p=g.pts[0];qstate.selection=p.i;qstate.routeSeq++;qstate.route=null;qstate.routeInfo='';qRefresh();qpPopup(p);return}
 $('qp-popup').hidden=true;qpOldSelect(cv,e);
};
function qpSearch(term){
 const q=term.trim().toLocaleLowerCase('de');if(!q)return [];
 const results=[];
 for(const d of D.districts)if(d.name.toLocaleLowerCase('de').includes(q))results.push({label:d.name+' · district',x:d.x,y:d.y,district:d.name});
 for(const p of qPoints)if([p.name,p.postal].join(' ').toLocaleLowerCase('de').includes(q))results.push({label:(p.name||'Unnamed pharmacy')+' · '+(p.postal||''),x:p.x,y:p.y,i:p.i});
 if(qHD.state==='ready'&&q.length>=3){const seen=new Set();for(const kind of [0,1,2,3,4]){for(const f of qHD.groups[kind])if(f.name&&f.name.toLocaleLowerCase('de').includes(q)&&!seen.has(f.name)){seen.add(f.name);const i=Math.max(0,Math.floor(f.pts.length/4)*2);results.push({label:f.name+' · mapped street',x:f.pts[i],y:f.pts[i+1]});if(seen.size>=10)break}if(seen.size>=10)break}}
 return results.slice(0,14);
}
function qpOpenTools(section='layers'){
 const el=$('qp-tools');el.hidden=false;$('qp-tool-button').setAttribute('aria-expanded','true');
 el.innerHTML='<button id="qp-close-tools" aria-label="Close map tools">×</button><h3>Map tools</h3><div class="qp-tools-line"><button data-qptool="layers" '+(section==='layers'?'aria-pressed="true"':'')+'>Layers</button><button data-qptool="search" '+(section==='search'?'aria-pressed="true"':'')+'>Search</button><button data-qptool="camera" '+(section==='camera'?'aria-pressed="true"':'')+'>Camera</button><button data-qptool="analysis" '+(section==='analysis'?'aria-pressed="true"':'')+'>Measure</button></div><div id="qp-tool-content"></div>';
 const t=$('qp-tool-content');
 if(section==='layers'){
  t.innerHTML='<p>Overlay independent dimensions on the primary map. Choose the district colour layer above.</p>'+Object.entries(qpOverlayOptions).map(([k,n])=>'<div class="qp-layer-row"><label><input type="checkbox" data-qp-layer="'+k+'" '+(qp.overlays[k]?'checked':'')+'> '+esc(n)+'</label><input aria-label="'+esc(n)+' opacity" type="range" min="10" max="100" step="5" data-qp-opacity="'+k+'" value="'+Math.round((qp.opacity[k]??(k==='points'?1:.65))*100)+'"></div>').join('')+'<div class="qp-tools-line"><button id="qp-clear-layers">Clear overlays</button><button id="qp-cluster" aria-pressed="'+qp.clusters+'">Clusters</button><button id="qp-mini-button" aria-pressed="'+qp.mini+'">Minimap</button></div>';
  for(const a of t.querySelectorAll('[data-qp-layer]'))a.onchange=()=>{qp.overlays[a.dataset.qpLayer]=a.checked;qDraw()};
  for(const a of t.querySelectorAll('[data-qp-opacity]'))a.oninput=()=>{qp.opacity[a.dataset.qpOpacity]=+a.value/100;qDraw()};
  $('qp-clear-layers').onclick=()=>{qp.overlays={};qDraw();qpOpenTools('layers')};
  $('qp-cluster').onclick=()=>{qp.clusters=!qp.clusters;qDraw();qpOpenTools('layers')};$('qp-mini-button').onclick=()=>{qp.mini=!qp.mini;qDraw();qpOpenTools('layers')};
 }
 if(section==='search'){
  t.innerHTML='<label for="qp-search" style="font-size:11px">Street, district, postcode or pharmacy</label><input id="qp-search" placeholder="e.g. Alexanderplatz"><div id="qp-search-results"></div><p>Search uses the bundled mapped names, not an external address geocoder.</p>';
  $('qp-search').oninput=e=>{const rows=qpSearch(e.target.value),target=$('qp-search-results');target.innerHTML=rows.length?rows.map((r,i)=>'<button data-qp-result="'+i+'">'+esc(r.label)+'</button>').join(''):'<p>No bundled match.</p>';target.querySelectorAll('[data-qp-result]').forEach(b=>b.onclick=()=>{const r=rows[+b.dataset.qpResult];qstate.district=r.district||'';$('q-district').value=qstate.district;qstate.cx=r.x;qstate.cy=r.y;qstate.zoom=r.district?3:12;qstate.selection=r.i??null;qRefresh();qpCloseTools();if(r.i!=null)qpPopup(qPoints[r.i])})};
  $('qp-search').focus();
 }
 if(section==='camera'){
  t.innerHTML='<div class="qp-tools-line"><button id="qp-flat">2D map</button><button id="qp-density">3D density</button><button id="qp-building">3D buildings</button></div><label>Elevation <input id="qp-pitch" aria-label="Camera elevation" type="range" min="0" max="65" step="5" value="'+qp.pitch+'"></label><label>Rotation <input id="qp-yaw" aria-label="Camera rotation" type="range" min="-180" max="180" step="5" value="'+qp.yaw+'"></label><p>Columns encode actual mapped counts. Measured Berlin building heights are optional and loaded near the map centre.</p><div class="qp-tools-line"><button id="qp-reload-building">Load buildings here</button></div>';
  $('qp-flat').onclick=()=>qpSetMode('flat');$('qp-density').onclick=()=>qpSetMode('density');$('qp-building').onclick=()=>qpSetMode('buildings');$('qp-reload-building').onclick=()=>qpLoadBuildings();
  $('qp-pitch').oninput=e=>{if(qp.mode==='flat')qp.mode='density';qp.pitch=+e.target.value;qDraw()};$('qp-yaw').oninput=e=>{if(qp.mode==='flat')qp.mode='density';qp.yaw=+e.target.value;qDraw()};
 }
 if(section==='analysis'){
  t.innerHTML='<p>Click two points to measure projected straight-line distance, or opposite corners to select mapped pharmacies in a rectangle.</p><div class="qp-tools-line"><button id="qp-measure" aria-pressed="'+(qp.tool==='measure')+'">Distance</button><button id="qp-area" aria-pressed="'+(qp.tool==='area')+'">Select area</button><button id="qp-clear-measure">Clear</button></div><div class="qp-tools-line"><button id="qp-save">Save view</button><button id="qp-restore">Restore view</button><button id="qp-export-selection">Export selection CSV</button></div><p>Saved view lasts for this dashboard session.</p>';
  $('qp-measure').onclick=()=>{qp.tool='measure';qp.measure=[];qpCloseTools();qDraw()};$('qp-area').onclick=()=>{qp.tool='area';qp.area=[];qpCloseTools();qDraw()};$('qp-clear-measure').onclick=()=>{qp.tool='';qp.measure=[];qp.area=[];qDraw();qpOpenTools('analysis')};
  $('qp-save').onclick=()=>{qp.bookmark={cx:qstate.cx,cy:qstate.cy,zoom:qstate.zoom,district:qstate.district,layer:qstate.layer,tab:qstate.tab,other:qstate.other,mode:qp.mode,pitch:qp.pitch,yaw:qp.yaw,theme:qp.theme,overlays:{...qp.overlays},opacity:{...qp.opacity}};$('qp-save').textContent='View saved'};
  $('qp-restore').onclick=()=>{if(!qp.bookmark){$('qp-restore').textContent='No saved view';return}const b=qp.bookmark;qpSetTheme(b.theme);qSetTab(b.tab);Object.assign(qstate,{cx:b.cx,cy:b.cy,zoom:b.zoom,district:b.district,layer:b.layer,other:b.other});Object.assign(qp,{mode:b.mode,pitch:b.pitch,yaw:b.yaw,overlays:{...b.overlays},opacity:{...b.opacity}});$('q-district').value=b.district;$('q-layer').value=b.layer;qRefresh();qpCloseTools()};
  $('qp-export-selection').onclick=()=>{if(qp.area.length!==2){$('qp-export-selection').textContent='Select an area first';return}qpCSV(qpAreaPoints())};
 }
 $('qp-close-tools').onclick=qpCloseTools;el.querySelectorAll('[data-qptool]').forEach(b=>b.onclick=()=>qpOpenTools(b.dataset.qptool));
}
function qpCloseTools(){$('qp-tools').hidden=true;$('qp-tool-button').setAttribute('aria-expanded','false')}
$('qp-tool-button').onclick=()=>$('qp-tools').hidden?qpOpenTools():qpCloseTools();
$('qp-theme').onchange=e=>qpSetTheme(e.target.value);
$('qp-max').onclick=()=>{const on=$('quantum').classList.toggle('qp-map-only');$('qp-max').setAttribute('aria-pressed',String(on));$('qp-max').textContent=on?'Restore panels':'Expand map';requestAnimationFrame(qDraw)};
function qpDownload(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function qpCSV(points){const rows=[['name','district','postcode','projected_easting_m','projected_northing_m','source'],...points.map(p=>[p.name,p.district,p.postal,p.x+390000,p.y+5820000,'OSM protected snapshot'])];const cell=v=>'"'+String(v??'').replace(/^[=+@-](?=\D)/,"'"+'$&').replaceAll('"','""')+'"';qpDownload(new Blob([rows.map(r=>r.map(cell).join(',')).join('\n')],{type:'text/csv'}),'Quantum_Professional_selection.csv')}
function qpExportMap(){
 const maps=$('q-second').hidden?[qCan[0]]:qCan,sw=maps.reduce((a,c)=>a+c.getBoundingClientRect().width,0),scale=Math.max(2,1100/sw),w=Math.round(sw*scale),mapH=Math.round(Math.max(...maps.map(c=>c.getBoundingClientRect().height))*scale),out=document.createElement('canvas'),t=qpEffectivePalette();
 out.width=w;out.height=mapH+400;const c=out.getContext('2d');c.fillStyle=t.map;c.fillRect(0,0,out.width,out.height);c.fillStyle=t.ink;c.font='bold 30px system-ui';c.fillText('Berlin Quantum Professional · '+(qstate.district||'All Berlin'),24,38);c.font='18px system-ui';c.fillText((qp.mode==='density'?'3D pharmacy density':qp.mode==='buildings'?'3D measured buildings':qpLayerName(qstate.layer))+(maps.length===2?' / '+qpLayerName(qstate.other):'')+' · '+qpTheme().name,24,66);
 let dx=0;maps.forEach(cv=>{const dw=cv.getBoundingClientRect().width*scale;c.drawImage(cv,dx,86,dw,mapH);dx+=dw});
 c.font='15px system-ui';let x=24,y=mapH+112;const entries=maps.flatMap((cv,i)=>(qp.legend.get(cv)||[]).map(([color,label])=>[color,(maps.length===2?(i?'R · ':'L · '):'')+label]));
 for(const [color,label] of entries){const len=c.measureText(label).width+44;if(x+len>w-10){x=24;y+=20}c.fillStyle=color;c.fillRect(x,y-12,13,13);c.fillStyle=t.ink;c.fillText(label,x+20,y);x+=len}
 c.fillStyle=t.muted;c.font='14px system-ui';
 const scaleLabel=$('qp-scale-text').textContent;const bar=parseFloat($('qp-scale-line').style.width)*scale;c.strokeStyle=t.ink;c.lineWidth=2;c.beginPath();c.moveTo(24,y+31);c.lineTo(24+bar,y+31);c.stroke();c.fillText(scaleLabel,30+bar,y+36);
 c.fillText((qp.mode==='flat'?'North up':'Oblique; horizontal scale')+' • OSM contributors / BKG basemap.de • Team 3 / BHT Berlin',24,out.height-43);c.fillText('OSM vector '+(qHD.timestamp||'fallback')+' · network '+(Q.network?.timestamp||'not bundled'),24,out.height-20);
 out.toBlob(b=>{if(b)qpDownload(b,'Berlin_Quantum_Professional_map.png')},'image/png');
}
$('qp-download').onclick=qpExportMap;
async function qpLoadBuildings(){
 if(qp.mode!=='buildings'){qp.mode='buildings';qp.pitch=55;qp.yaw=-25;}
 if(qstate.zoom<12)qstate.zoom=19;const x=qstate.cx,y=qstate.cy,box=[x-850,y-850,x+850,y+850],seq=++qp.buildSeq;qp.buildBox=box;qp.buildings=[];qp.buildStatus='Requesting official Berlin 2022 measured building heights…';qDraw();
 try{const bbox=[box[0]+390000,box[1]+5820000,box[2]+390000,box[3]+5820000].map(Math.round).join(',')+',urn:ogc:def:crs:EPSG::25833';const params=new URLSearchParams({service:'WFS',version:'2.0.0',request:'GetFeature',typeNames:'ua_gebaeudehoehen:gebaeudehoehen',srsName:'urn:ogc:def:crs:EPSG::25833',outputFormat:'application/json',bbox,count:'3500'});
 const res=await fetch(WFS+'?'+params,{signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('service unavailable');const j=await res.json();const buildings=(j.features||[]).flatMap(f=>{const h=Number(f.properties?.hoehe),g=f.geometry;if(!g||!Number.isFinite(h)||h<=0||h>600)return[];const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];return polys.map(poly=>({h,poly:poly.map(ring=>ring.map(([x,y])=>[x-390000,y-5820000]))})).filter(b=>b.poly[0]?.length>3&&b.poly[0].every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<100000&&Math.abs(y)<100000))});if(seq!==qp.buildSeq)return;if(!buildings.length)throw Error('no valid heights');qp.buildings=buildings;qp.buildStatus='Berlin 2022 · '+qFmt(buildings.length)+' measured-height building parts · local extent';
 }catch(e){if(seq!==qp.buildSeq)return;qp.buildStatus='Measured buildings unavailable · vector map only (no invented heights)'}qDraw();
}
function qpSetMode(mode){
 qp.buildSeq++;const previousMode=qp.mode;qp.mode=mode;if(previousMode==='density'&&mode!=='density'&&qp.previousLayer){qstate.layer=qp.previousLayer;$('q-layer').value=qstate.layer;qp.previousLayer=null;}if(mode==='density'&&previousMode!=='density'){qp.previousLayer=qstate.layer;qstate.layer='points';$('q-layer').value='points';}if(qstate.tab==='compare'||qstate.tab==='plan')qSetTab('explore');if(mode==='flat'){qp.pitch=0;qp.yaw=0}else{qp.pitch=50;qp.yaw=-25}
 if(mode==='buildings'){if(!qstate.district&&qstate.zoom<6){const r=D.districts.find(d=>d.name==='Mitte');qstate.cx=r.x;qstate.cy=r.y}qpLoadBuildings()}else qRefresh();qpCloseTools();
}
$('q-3d').onclick=()=>qpSetMode(qp.mode==='buildings'?'flat':'buildings');$('q-hex').onclick=()=>qpSetMode(qp.mode==='density'?'flat':'density');
const qpSteps=[['City overview','Explore the mapped pharmacy supply across Berlin.'],['District profile','Compare population-adjusted supply in Mitte.'],['Street-level exploration','Zoom into the HD street network and pharmacy labels.'],['Walking access','Inspect estimated 5, 10 and 15 minute network sample bands, including unknowns.'],['What-if planning','Explore fictional supply changes; these are straight-line screening estimates, not recommendations.']];
function qpShowStep(i){
 qp.tour=(i+qpSteps.length)%qpSteps.length;const [title,desc]=qpSteps[qp.tour];$('qp-tour-title').textContent=(qp.tour+1)+' / '+qpSteps.length+' · '+title;$('qp-tour-summary').textContent=desc;qp.mode='flat';qp.pitch=0;qp.yaw=0;qp.overlays={};qp.tool='';qp.measure=[];qp.area=[];qSetTab('explore');
 if(qp.tour===0){qSetLayer('points');qHome()}else if(qp.tour===1){qSetLayer('coverage');qSetDistrict('Mitte',true)}else if(qp.tour===2){qSetDistrict('Mitte',true);qSetLayer('points');const p=qScope().find(p=>p.name);if(p){qstate.cx=p.x;qstate.cy=p.y;qstate.zoom=13;qRefresh()}}else if(qp.tour===3){qHome();qSetLayer('walk')}else{qHome();qSetTab('plan')}
}
function qpExitTour(){if(qp.tour<0)return;qp.tour=-1;$('qp-lead').hidden=true;qPresent(true);if(qp.themeBefore)qpSetTheme(qp.themeBefore);qp.themeBefore=null}
$('qp-tour').onclick=()=>{qp.themeBefore=qp.theme;qpSetTheme('royal');if(!document.body.classList.contains('q-presentation'))qPresent();$('qp-lead').hidden=false;qpCloseTools();qpShowStep(0)};
$('qp-tour-prev').onclick=()=>qpShowStep(qp.tour-1);$('qp-tour-next').onclick=()=>qpShowStep(qp.tour+1);$('qp-tour-exit').onclick=qpExitTour;
const qpOldPresent=qPresent;qPresent=function(exit=false){qpOldPresent(exit);if(!document.body.classList.contains('q-presentation')&&qp.tour>=0){qp.tour=-1;$('qp-lead').hidden=true;if(qp.themeBefore)qpSetTheme(qp.themeBefore);qp.themeBefore=null}};
document.addEventListener('keydown',e=>{if(qp.tour>=0&&['ArrowLeft','ArrowRight'].includes(e.key)&&!['CANVAS','INPUT','SELECT'].includes(document.activeElement?.tagName)){e.preventDefault();e.stopImmediatePropagation();qpShowStep(qp.tour+(e.key==='ArrowRight'?1:-1))}},true);
// Keep comparison and scenarios genuinely flat; the original shared metric camera is retained.
const qpOldTab=qSetTab;qSetTab=function(v){if(v==='compare'||v==='plan'){qp.mode='flat';qp.pitch=0;qp.yaw=0}qpOldTab(v)};
qpSetTheme('aurora');qRefresh();
// Map panning / cursor-anchored zoom in the tilted camera must respect its projection.
const qpOldZoom=qZoomAt;
qZoomAt=function(cv,zoom,x,y){
 if(qp.mode==='flat'){qpOldZoom(cv,zoom,x,y);return}
 const r=cv.getBoundingClientRect(),at=cv.qInverse(x,y),angle=qp.yaw*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle),sq=Math.cos(qp.pitch*Math.PI/180);
 qstate.zoom=Math.max(.65,Math.min(28,zoom));const s=qScale(),a=(x-r.width/2)/s,b=-(y-r.height/2)/s/sq;
 qstate.cx=at[0]-a*co-b*si;qstate.cy=at[1]+a*si-b*co;qQueueDraw();
};
for(const cv of qCan){
 let drag=null;
 cv.addEventListener('pointerdown',e=>{if(qp.mode==='flat')return;e.stopImmediatePropagation();cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.offsetX,y:e.offsetY,cd:[qstate.cx,qstate.cy],world:cv.qInverse(e.offsetX,e.offsetY),moved:false}},true);
 cv.addEventListener('pointermove',e=>{if(qp.mode==='flat'||!drag||e.pointerId!==drag.id)return;e.stopImmediatePropagation();if(Math.abs(e.offsetX-drag.x)+Math.abs(e.offsetY-drag.y)<4&&!drag.moved)return;drag.moved=true;const a=(e.offsetX-drag.x)/cv.qScale,b=-(e.offsetY-drag.y)/cv.qScale/Math.cos(qp.pitch*Math.PI/180),co=Math.cos(qp.yaw*Math.PI/180),si=Math.sin(qp.yaw*Math.PI/180);qstate.cx=drag.cd[0]-a*co-b*si;qstate.cy=drag.cd[1]+a*si-b*co;qQueueDraw()},true);
 cv.addEventListener('pointerup',e=>{if(qp.mode==='flat'||!drag||e.pointerId!==drag.id)return;e.stopImmediatePropagation();if(!drag.moved)qSelectMap(cv,e);drag=null},true);
 cv.addEventListener('pointercancel',e=>{if(qp.mode!=='flat'){e.stopImmediatePropagation();drag=null}},true);
}
