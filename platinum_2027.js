/* Platinum extension: shared analytical state, new presentation only. */
(() => {
'use strict';
const q=(s)=>document.querySelector(s), qa=s=>Array.from(document.querySelectorAll(s));
const el=(tag,attrs={},text='')=>{const node=document.createElement(tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);node.textContent=text;return node};
const add=(parent,tag,attrs,text)=>{const n=el(tag,attrs,text);parent.append(n);return n};
const t={lang:'en',theme:'dark',yaw:-15,pitch:52,height:92,selected:null,previousFocus:null,returnFocus:null};
const de={overview:['Übersicht','Verteilung der kartierten Apotheken in Berlin.'],compare:['Räumlicher Vergleich','Vergleich der bevölkerungs- und flächenbezogenen Indikatoren.'],planning:['Planungssimulation','Hypothetische zusätzliche Apotheken in einem Bezirk.'],quality:['Datenqualität','Grenzen der kartierten Informationen.'],reports:['Berichte & Export','Ergebnisse mit Quellenangabe exportieren.']};
const names={rate:'Versorgung',count:'Anzahl',density:'Dichte',hex:'3D-Hexagone',points:'Standorte',gap:'Entfernung'};
const tr=(a,b)=>t.lang==='de'?b:a;
document.title='Berlin Pharmacy Intelligence — Platinum 2027';
q('.brand b').innerHTML='Berlin Pharmacy<br>Intelligence';
q('.brand small').textContent='Platinum · 2027';
q('.mark').innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.1" d="M20 3 35 11.5v17L20 37 5 28.5v-17Z"/><path fill="currentColor" d="M17 10h6v7h7v6h-7v7h-6v-7h-7v-6h7z"/></svg>';
q('.side-note').innerHTML='<strong>Team 3 · BHT Berlin</strong><br>Offline snapshot analysis<br><br>Independent Platinum edition.';
qa('#nav button').forEach((b,i)=>{const txt=b.lastChild;const span=el('span',{},views[i][1]);b.replaceChild(span,txt);b.title=views[i][1];b.setAttribute('aria-label',views[i][1])});
const collapse=el('button',{class:'sidebar-collapse',id:'platinum-collapse','aria-expanded':'true'},'‹ Collapse sidebar');q('.sidebar').insertBefore(collapse,q('#nav'));
collapse.onclick=()=>{const collapsed=document.body.classList.toggle('sidebar-collapsed');collapse.textContent=collapsed?'›':tr('‹ Collapse sidebar','‹ Menü einklappen');collapse.setAttribute('aria-expanded',String(!collapsed));collapse.setAttribute('aria-label',collapsed?tr('Expand sidebar','Menü ausklappen'):tr('Collapse sidebar','Menü einklappen'))};
const actions=q('.top-actions');$('theme').remove();
const themes=add(actions,'select',{id:'platinum-theme','aria-label':'Colour theme'});
for(const [val,label] of [['dark','Midnight'],['light','Arctic'],['emerald','Emerald'],['graphite','Graphite']])add(themes,'option',{value:val},label);
const language=add(actions,'select',{id:'platinum-language','aria-label':'Navigation language'});
add(language,'option',{value:'en'},'EN');add(language,'option',{value:'de'},'DE');
const search=add(actions,'button',{id:'platinum-command','aria-label':'Search commands and districts'},'⌕ Search');
const present=add(actions,'button',{id:'platinum-present','aria-pressed':'false'},'▣ Present');
const presentNav=el('div',{id:'platinum-present-nav'});q('main').insertBefore(presentNav,$('kpis'));
const prev=add(presentNav,'button',{id:'platinum-prev'},'← Previous'),step=add(presentNav,'span',{id:'platinum-step','aria-live':'polite'}),next=add(presentNav,'button',{id:'platinum-next'},'Next →'),exit=add(presentNav,'button',{id:'platinum-exit'},'Exit presentation');
function translate(){
 document.documentElement.lang=t.lang;
 qa('#nav button').forEach((b,i)=>{const v=views[i], name=t.lang==='de'?de[v[0]][0]:v[1];b.querySelector('span').textContent=name;b.title=name;b.setAttribute('aria-label',name)});
 const v=views.find(v=>v[0]===state.page);$('page-title').textContent=tr(v[1],de[v[0]][0]);$('page-sub').textContent=tr(v[3],de[v[0]][1]);
 qa('[data-mode]').forEach((b,i)=>b.textContent=tr(modes[i][1],names[modes[i][0]]));
 search.textContent=tr('⌕ Search','⌕ Suche');present.textContent=tr('▣ Present','▣ Präsentieren');prev.textContent=tr('← Previous','← Zurück');next.textContent=tr('Next →','Weiter →');exit.textContent=tr('Exit presentation','Präsentation beenden');
 $('print').textContent=tr('Print / PDF','Drucken / PDF');themes.setAttribute('aria-label',tr('Colour theme','Farbschema'));search.setAttribute('aria-label',tr('Search commands and districts','Befehle und Bezirke suchen'));
 step.textContent=(views.findIndex(v=>v[0]===state.page)+1)+' / '+views.length;
 search.setAttribute('title',tr('Ctrl / Cmd + K','Strg / Cmd + K'));
 // Analytical terms and source caveats remain in their original English.
}
language.onchange=()=>{t.lang=language.value;translate()};
themes.onchange=()=>{t.theme=themes.value;document.documentElement.dataset.theme=t.theme;drawMap();if(state.page==='compare')drawCompare();if(state.page==='planning')simulate();renderDistrict()};
const originalGo=go;
go=function(page){originalGo(page);translate();if(page==='overview')renderDistrict();if(page==='compare')renderCharts();if(document.body.classList.contains('presenting'))q('main').scrollIntoView({block:'start'});};
function togglePresent(on){document.body.classList.toggle('presenting',on);present.setAttribute('aria-pressed',String(on));presentNav.style.display=on?'flex':'';translate();if(on)q('main').scrollIntoView({block:'start'});else present.focus()}
present.onclick=()=>togglePresent(!document.body.classList.contains('presenting'));exit.onclick=()=>togglePresent(false);
function shift(dir){const i=views.findIndex(v=>v[0]===state.page);go(views[(i+dir+views.length)%views.length][0])}prev.onclick=()=>shift(-1);next.onclick=()=>shift(1);
const tools=el('div',{id:'platinum-tools'});$('map').before(tools);
const camera=add(tools,'div',{class:'camera-control',id:'platinum-camera'});
function cameraRange(id,label,min,max,value,fn){const l=add(camera,'label',{for:id},label);const input=add(camera,'input',{id,type:'range',min:String(min),max:String(max),value:String(value),'aria-label':label});const out=add(camera,'output',{for:id},value+'°');input.oninput=()=>{out.value=input.value+'°';fn(+input.value);drawMap()};return input}
const yaw=cameraRange('platinum-yaw','Rotation',-180,180,t.yaw,n=>t.yaw=n);
const pitch=cameraRange('platinum-pitch','Tilt',25,80,t.pitch,n=>t.pitch=n);
const camReset=add(camera,'button',{id:'platinum-camera-reset'},'Reset camera');
camReset.onclick=()=>{yaw.value=-15;pitch.value=52;yaw.oninput();pitch.oninput()};
const screenshot=add(tools,'button',{id:'platinum-map-export'},'↓ Map SVG');
const status=add(tools,'span',{class:'platinum-status','aria-live':'polite'},'');
const oldProject=project;
project=function(rows,tilt=false,zoom=1){
 if(!tilt||state.page!=='overview'||state.mode!=='hex')return oldProject(rows,tilt,zoom);
 const [x0,y0,x1,y1]=bounds(rows),cx=(x0+x1)/2,cy=(y0+y1)/2,angle=t.yaw*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle);
 const width=x1-x0,height=y1-y0,s=Math.min(600/(Math.abs(co)*width+Math.abs(si)*height),370/(Math.abs(si)*width+Math.abs(co)*height))*zoom*.90;
 const squash=Math.cos(t.pitch*Math.PI/180);
 return {s,xy:(x,y,z=0)=>{const a=(x-cx)*s,b=-(y-cy)*s;return [340+a*co-b*si,260+(a*si+b*co)*squash-z]}};
};
const origDraw=drawMap;drawMap=function(){origDraw();camera.hidden=state.mode!=='hex'||state.tilt!=='3d';camera.style.display=camera.hidden?'none':'flex';if(state.mode==='hex'&&state.tilt==='3d')$('map-note').textContent+=' Adjustable projected camera; no building geometry.';};
screenshot.onclick=()=>{
 const source=$('map').querySelector('svg'),clone=source.cloneNode(true),root=document.documentElement;
 const computed=getComputedStyle(root);['--ink','--muted','--accent','--map','--shape','--shape-stroke','--panel','--accent2'].forEach(k=>clone.style.setProperty(k,computed.getPropertyValue(k)));
 clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width','1360');clone.setAttribute('height','880');
 const style=document.createElementNS('http://www.w3.org/2000/svg','style');style.textContent='.geo{stroke:var(--shape-stroke);stroke-width:.7;fill-rule:evenodd}.maptext{font:650 10px sans-serif;fill:var(--ink);paint-order:stroke;stroke:var(--map);stroke-width:2px}';clone.prepend(style);
 const bg=document.createElementNS('http://www.w3.org/2000/svg','rect');bg.setAttribute('width','680');bg.setAttribute('height','440');bg.setAttribute('fill',computed.getPropertyValue('--map'));clone.insertBefore(bg,clone.children[1]);
 const label=document.createElementNS('http://www.w3.org/2000/svg','text');label.setAttribute('x','12');label.setAttribute('y','425');label.setAttribute('fill',computed.getPropertyValue('--ink'));label.setAttribute('font-size','9');label.textContent='Berlin Pharmacy Intelligence · '+snapshotDate+' · © OpenStreetMap contributors · '+state.mode;clone.append(label);
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));const a=el('a',{href:url,download:'Berlin_Platinum_'+state.mode+'.svg'});a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status.textContent='Map exported as vector SVG';
};
const district=el('div',{id:'platinum-district','aria-live':'polite'});$('map-note').after(district);
const radarKeys=[['rate','Rate / 10k'],['density','Density / km²'],['count','Mapped count'],['population','Est. residents']];
function radar(r){const vals=radarKeys.map(([k])=>r[k]==null?null:Math.max(0,Math.min(1,r[k]/max(D.districts,k))));if(vals.some(v=>v===null))return '<p>Profile unavailable: missing indicator.</p>';const pos=(i,v)=>[88+Math.sin(i*Math.PI/2)*58*v,83-Math.cos(i*Math.PI/2)*58*v];const pts=v=>radarKeys.map((_,i)=>pos(i,v).join(',')).join(' ');const labels=[[88,12,'middle'],[169,86,'end'],[88,158,'middle'],[7,86,'start']];return '<svg viewBox="0 0 176 170" role="img" aria-label="District profile: relative to Berlin district maxima">'+[.33,.66,1].map(v=>'<polygon points="'+pts(v)+'" fill="none" stroke="var(--line)"/>').join('')+radarKeys.map((a,i)=>{const p=pos(i,1);const [x,y,anchor]=labels[i];return '<line x1="88" y1="83" x2="'+p[0]+'" y2="'+p[1]+'" stroke="var(--line)"/><text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+a[1]+'</text>'}).join('')+'<polygon points="'+vals.map((v,i)=>pos(i,v).join(',')).join(' ')+'" fill="var(--accent)" fill-opacity=".26" stroke="var(--accent)" stroke-width="2"/></svg>'}
function renderDistrict(){const r=D.districts.find(r=>r.name===state.focus);
 if(!r){district.innerHTML='<div><h3>Explore a district</h3><p>Choose a district or select it on the map for a focused profile.</p></div><div><button id="platinum-open-search">Find district ↗</button></div>';$('platinum-open-search').onclick=()=>openSearch();return}
 const m=D.district_metadata[r.name];district.innerHTML='<div><h3>'+esc(r.name)+'</h3><p>District intelligence · '+esc(snapshotDate)+'</p><div class="district-metrics">'+[['Mapped objects',fmt(r.count)],['Per 10,000',fmt(r.rate,2)],['Per km²',fmt(r.density,2)],['Tag completeness',fmt(m.completeness*100,1)+'%']].map(([l,v])=>'<div><strong>'+v+'</strong><small>'+l+'</small></div>').join('')+'</div><div class="controls" id="district-actions"><button id="platinum-model">Model additions ↗</button><button id="platinum-clear">All Berlin</button></div><p class="hint">Radar axes scaled to each district maximum, not a quality score.</p></div>'+radar(r);
 $('platinum-model').onclick=()=>{$('district-scenario').value=r.name;go('planning')};$('platinum-clear').onclick=()=>focusDistrict('All Berlin');
}
function focusDistrict(name){go('overview');$('focus').value=name;$('focus').dispatchEvent(new Event('change'))}
const originalOverview=renderOverview;
renderOverview=function(){originalOverview();renderDistrict();animateKPIs()};
function animateKPIs(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 qa('#kpis .value').forEach(node=>{const final=node.textContent,match=final.match(/^([\d,.]+)(%)?$/);if(!match)return;const value=Number(match[1].replace(/,/g,''));if(!Number.isFinite(value))return;const dec=(match[1].split('.')[1]||'').length,start=performance.now();const tick=now=>{if(!node.isConnected)return;const p=Math.min(1,(now-start)/380);node.textContent=p===1?final:fmt(value*(1-Math.pow(1-p,3)),dec)+(match[2]||'');if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)})}
const charts=el('div',{class:'chart-grid',id:'platinum-charts'});$('compare').append(charts);
function renderCharts(){const data=D.districts.filter(r=>r.rate!=null&&r.density!=null),xmax=max(data,'density')*1.1,ymax=max(data,'rate')*1.13;
 const sx=x=>50+x/xmax*290,sy=y=>174-y/ymax*145;
 charts.innerHTML='<div class="card content"><h2>District indicator scatterplot</h2><p>Density vs population-adjusted availability</p><svg viewBox="0 0 380 220" role="img" aria-label="Scatterplot of district pharmacy density and per-resident rate"><line x1="50" y1="174" x2="340" y2="174" stroke="var(--muted)"/><line x1="50" y1="29" x2="50" y2="174" stroke="var(--muted)"/>'+[0,.25,.5,.75,1].map(f=>'<line x1="50" x2="340" y1="'+sy(ymax*f)+'" y2="'+sy(ymax*f)+'" stroke="var(--line)"/><text x="44" y="'+(sy(ymax*f)+3)+'" text-anchor="end">'+fmt(ymax*f,1)+'</text><text x="'+sx(xmax*f)+'" y="188" text-anchor="middle">'+fmt(xmax*f,1)+'</text>').join('')+data.map(r=>'<circle tabindex="0" role="button" class="point" data-chart-district="'+esc(r.name)+'" aria-label="'+esc(r.name)+'" cx="'+sx(r.density)+'" cy="'+sy(r.rate)+'" r="'+(4+Math.sqrt(r.count)/3)+'" fill="var(--accent)"><title>'+esc(r.name+' · '+fmt(r.rate,2)+' / 10k · '+fmt(r.density,2)+' / km²')+'</title></circle>').join('')+'<text x="195" y="209" text-anchor="middle">Pharmacies / km²</text><text x="13" y="102" transform="rotate(-90 13 102)" text-anchor="middle">Pharmacies / 10k</text></svg><span class="chart-detail" id="chart-detail">Select or focus a point to explore district indicators. Dot size represents mapped count.</span></div><div class="card content"><h2>Opening-hours metadata</h2><p>Recorded versus unknown, not current operating status</p>'+donut()+'</div>';
 qa('[data-chart-district]').forEach(n=>{const r=data.find(r=>r.name===n.dataset.chartDistrict);const detail=()=>{$('chart-detail').textContent=r.name+' · '+fmt(r.rate,2)+' per 10,000 · '+fmt(r.density,2)+' per km² · '+r.count+' mapped objects'};n.addEventListener('focus',detail);n.addEventListener('mouseenter',detail);n.onclick=()=>focusDistrict(r.name);n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focusDistrict(r.name)}}})
}
function donut(){const recorded=D.metadata.hours,total=D.metadata.count,ratio=total?recorded/total:0;return '<svg viewBox="0 0 240 190" role="img" aria-label="'+recorded+' opening hours recorded, '+(total-recorded)+' missing"><circle cx="120" cy="80" r="52" stroke="var(--line)" stroke-width="17" fill="none"/><circle cx="120" cy="80" r="52" stroke="var(--accent)" stroke-width="17" fill="none" pathLength="100" stroke-dasharray="'+(ratio*100)+' 100" transform="rotate(-90 120 80)"/><text x="120" y="85" text-anchor="middle" style="font-size:23px;fill:var(--ink);font-weight:700">'+pct(recorded,total)+'</text><circle cx="45" cy="157" r="5" fill="var(--accent)"/><text x="56" y="161">Recorded '+recorded+'</text><circle cx="153" cy="157" r="5" fill="var(--line)"/><text x="163" y="161">Missing '+(total-recorded)+'</text></svg>'}
const overlay=el('div',{id:'platinum-search',hidden:'','role':'dialog','aria-modal':'true','aria-label':'Command search'});document.body.append(overlay);
overlay.innerHTML='<div id="command-panel"><header><h2>Search the dashboard</h2><button id="command-close" aria-label="Close search">×</button></header><input id="command-input" type="search" placeholder="Find a district, map or view…" aria-label="Search"><div id="command-results"></div><p class="hint">Esc to close · Enter to open first result</p></div>';
const inp=$('command-input'),results=$('command-results');let commandMatches=[];
function commands(){return [...views.map(v=>({label:tr(v[1],de[v[0]][0]),type:'Page',run:()=>go(v[0])})),...modes.map(m=>({label:tr(m[1],names[m[0]]),type:'Map',run:()=>{go('overview');q('[data-mode="'+m[0]+'"]').click()}})),...D.districts.map(r=>({label:r.name,type:'District',run:()=>focusDistrict(r.name)}))]}
function fillCommands(){const term=inp.value.trim().toLocaleLowerCase();commandMatches=commands().filter(c=>c.label.toLocaleLowerCase().includes(term)).slice(0,16);results.replaceChildren();if(!commandMatches.length)add(results,'p',{},'No matching districts or views.');commandMatches.forEach(c=>{const b=add(results,'button',{},c.label);add(b,'small',{},c.type);b.onclick=()=>{closeSearch();c.run()}})}
function openSearch(){t.returnFocus=document.activeElement;overlay.hidden=false;inp.value='';fillCommands();inp.focus()}
function closeSearch(){overlay.hidden=true;t.returnFocus?.focus()}
search.onclick=openSearch;$('command-close').onclick=closeSearch;overlay.onclick=e=>{if(e.target===overlay)closeSearch()};inp.oninput=fillCommands;inp.onkeydown=e=>{if(e.key==='Enter'&&commandMatches.length){e.preventDefault();closeSearch();commandMatches[0].run()}};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();return}if(e.key==='Escape'){if(!overlay.hidden){closeSearch();return}if(document.body.classList.contains('presenting'))togglePresent(false)}if(!overlay.hidden&&e.key==='Tab'){const nodes=[...overlay.querySelectorAll('button,input')],i=nodes.indexOf(document.activeElement);if(e.shiftKey&&i===0){e.preventDefault();nodes.at(-1).focus()}else if(!e.shiftKey&&i===nodes.length-1){e.preventDefault();nodes[0].focus()}}if(document.body.classList.contains('presenting')&&overlay.hidden&&!['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement.tagName)){if(e.key==='ArrowRight')shift(1);if(e.key==='ArrowLeft')shift(-1)}});
translate();renderOverview();renderCharts();
})();
