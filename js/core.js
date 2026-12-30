const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';let seq=1,tool='select',sel=[],wireStart=null,drag=null,undoStack=[],redoStack=[],zoom=1,grid=true,rightTab='props',custom=[];
const defs={
breaker:{label:'Circuit breaker',cat:'Switchgear',props:{rating:'160 A',voltage:'415 V',poles:'3P',make:'',model:''},a:[['IN',0,-25],['OUT',0,25]]},
isolator:{label:'Isolator',cat:'Switchgear',props:{rating:'630 A',voltage:'6.6 kV'},a:[['IN',0,-24],['OUT',0,24]]},
fuse:{label:'Fuse',cat:'Protection',props:{rating:'10 A',voltage:'415 V'},a:[['IN',0,-22],['OUT',0,22]]},
transformer:{label:'Transformer',cat:'Power',props:{rating:'2500 kVA',voltage:'6.6/0.415 kV',vector:'Dyn11',impedance:'6%'},a:[['HV',0,-42],['LV',0,42]]},
motor:{label:'Three-phase motor',cat:'Load',props:{rating:'75 kW',voltage:'415 V',rpm:'1480'},a:[['U/V/W',0,-30]]},
busbar:{label:'Busbar',cat:'Distribution',props:{rating:'2500 A',voltage:'6.6 kV'},a:[['LEFT',-65,0],['RIGHT',65,0],['BUS',0,0]]},
contactor:{label:'Contactor',cat:'Control',props:{rating:'95 A',coil:'230 V AC',utilization:'AC-3'},a:[['LINE',0,-25],['LOAD',0,25]]},
overload:{label:'Thermal overload',cat:'Protection',props:{rating:'80–100 A',setting:'95 A',class:'10A'},a:[['IN',0,-25],['OUT',0,25]]},
vfd:{label:'VFD',cat:'Drive',props:{rating:'75 kW',input:'415 V AC',output:'0–415 V',protocol:'Profinet'},a:[['L1/L2/L3',0,-32],['U/V/W',0,32]]},
earth:{label:'Protective earth',cat:'Protection',props:{rating:'PE'},a:[['PE',0,-18]]},
incomer:{label:'Incoming supply',cat:'Supply',props:{rating:'6.6 kV',source:'Utility'},a:[['SOURCE',0,-28],['OUT',0,28]]},
feeder:{label:'Outgoing feeder',cat:'Distribution',props:{rating:'250 A',destination:'MCC'},a:[['IN',0,-28],['OUT',0,28]]},
text:{label:'Text annotation',cat:'Annotation',props:{text:'Enter note'},a:[]},terminal:{label:'Terminal block',cat:'Control',props:{rating:'10 A',voltage:'600 V',terminalCount:'4',strip:'X1',make:'',model:''},a:[['IN',0,-25],['OUT',0,25]]},xref:{label:'Cross-sheet reference',cat:'Documentation',props:{reference:'',targetSheet:'Sheet 2',signal:'',direction:'To'},a:[['LINK',0,0]]},plcio:{label:'PLC I/O point',cat:'Automation',props:{plc:'PLC-1',rack:'0',slot:'0',channel:'0',address:'I0.0',signalType:'DI',signal:'Field status',terminal:'X1:1'},a:[['FIELD',0,-25],['PLC',0,25]]}};
const two=[['IN',0,-25],['OUT',0,25]],def=(label,cat,props={})=>({label,cat,props,a:two});
Object.assign(defs,{no:def('NO contact','Control'),nc:def('NC contact','Control'),coil:def('Relay / contactor coil','Control',{voltage:'230 V AC'}),pb:def('Push button (NO)','Control'),estop:def('Emergency stop (NC)','Control'),lamp:def('Indicating lamp','Control',{colour:'Green'}),ct:def('Current transformer','Metering',{rating:'200/5 A'}),relay:def('Protection relay','Protection',{functions:'50/51, 50N/51N'}),meter:def('Multifunction meter','Metering')});
const L=(ln,a)=>a.forEach(p=>ln(...p)),NO=[[0,-25,0,-10],[0,10,0,25],[0,10,-11,-9]],NC=[[0,-25,0,-10],[0,-10,9,-10],[0,10,0,25],[0,10,11,-13]],LD=[[0,-25,0,-14],[0,14,0,25]],ci=g=>E(g,'circle',{cx:0,cy:0,r:14,class:'shape'}),bx=(g,h)=>E(g,'rect',{x:-16,y:-h/2,width:32,height:h,class:'shape'});
const EXTRA={no:(g,l)=>L(l,NO),nc:(g,l)=>L(l,NC),pb:(g,l)=>L(l,[...NO,[-18,0,-6,0],[-18,-6,-18,6]]),estop:(g,l)=>L(l,[...NC,[-18,0,4,0],[-18,-9,-18,9]]),coil:(g,l)=>{L(l,LD);bx(g,28)},lamp:(g,l)=>{ci(g);L(l,[...LD,[-10,-10,10,10],[10,-10,-10,10]])},ct:(g,l)=>{ci(g);l(0,-25,0,25)},relay:(g,l,t)=>{L(l,LD);bx(g,28);t('R',0,5)},meter:(g,l,t)=>{L(l,LD);ci(g);t('MFM',0,4)}};
const PRE={breaker:'QF',isolator:'QS',fuse:'FU',transformer:'TR',motor:'M',busbar:'BUS',contactor:'KM',overload:'FR',vfd:'VFD',earth:'PE',incomer:'IN',feeder:'FDR',text:'TXT',terminal:'X',xref:'REF',plcio:'IO',no:'K',nc:'K',coil:'K',pb:'S',estop:'ES',lamp:'H',ct:'CT',relay:'F',meter:'P'};
const allTags=()=>new Set(project.sheets.flatMap(s=>s.nodes.map(n=>n.tag)));
function nextTag(p){let t=allTags(),i=1;while(t.has(p+i))i++;return p+i}
function freeTag(t){let used=allTags();if(!used.has(t))return t;let m=t.match(/^(.*?)(\d*)$/),i=+m[2]||1;while(used.has(m[1]+i))i++;return m[1]+i}
function nextWire(){let m=0;project.sheets.forEach(s=>s.wires.forEach(w=>{let n=parseInt(String(w.number).replace(/^W/,''),10);if(n>m)m=n}));return'W'+String(m+1).padStart(3,'0')}
function setZoom(z){zoom=z?Math.min(3,Math.max(.3,z)):Math.max(.3,Math.min(($('wrap').clientWidth-36)/1200,($('wrap').clientHeight-36)/850));let q=document.querySelector('.sheet');q.style.width=1200*zoom+'px';q.style.height=850*zoom+'px'}
addEventListener('keydown',e=>{let k=e.key.toLowerCase(),c=e.ctrlKey||e.metaKey;if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&!(c&&k==='s'))return;if(c&&k==='z')undo();else if(c&&k==='y')redo();else if(c&&k==='s')save();else if(c&&k==='d')duplicate();else if(k==='delete'||k==='backspace')del();else if(k==='r'&&!c)rotate();else if(k==='escape'){setTool('select');sel=[];render()}else return;e.preventDefault()});
function persist(){try{localStorage.setItem('edesign360',JSON.stringify({project,custom}))}catch{msg('Autosave failed. Use Save JSON.')}}
