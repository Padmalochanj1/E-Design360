function showCableSchedule(){let rows=[];project.sheets.forEach(sh=>sh.wires.forEach(w=>{let endpoint=e=>{if(e.junction)return sh.junctions.find(j=>j.id===e.junction)?.tag||'Junction';let n=sh.nodes.find(n=>n.id===e.node);return n?(n.type==='terminal'?(n.props.strip||n.tag)+':'+n.tag+'-'+e.anchor:n.tag+'.'+e.anchor):'Missing endpoint'};rows.push({sheet:sh.name,no:w.cableNo||'',core:w.core||'',from:endpoint(w.from),to:endpoint(w.to),size:w.cableSize||'',service:w.service||'',wire:w.number||''})}));$('bom').innerHTML='<b>Cable / core schedule · '+rows.length+' connection(s)</b><div style="overflow:auto"><table style="width:100%;font-size:10px;border-collapse:collapse"><tr><th>Sheet</th><th>Cable</th><th>Core</th><th>From → To</th><th>Size</th></tr>'+rows.map(r=>'<tr><td>'+esc(r.sheet)+'</td><td>'+esc(r.no)+'</td><td>'+esc(r.core)+'</td><td>'+esc(r.from+' → '+r.to)+'</td><td>'+esc(r.size)+'</td></tr>').join('')+'</table></div><button onclick="exportCableCSV()">Export cable CSV</button>';msg('Cable schedule generated across all sheets.');}
function exportCableCSV(){let rows=[];project.sheets.forEach(sh=>sh.wires.forEach(w=>{let ep=e=>e.junction?(sh.junctions.find(j=>j.id===e.junction)?.tag||'Junction'):(()=>{let n=sh.nodes.find(n=>n.id===e.node);return n?(n.type==='terminal'?(n.props.strip||n.tag)+':'+n.tag+'-'+(e.anchor||''):n.tag+'.'+(e.anchor||'')):'Missing endpoint'})();rows.push([sh.name,w.cableNo||'',w.core||'',w.cores||'',w.conductor||'Cu',w.cableSize||'',w.installation||'',ep(w.from),ep(w.to),w.service||'',w.number||'',w.netName||''])}));let head=['Sheet','Cable No','Core ID','Total Cores','Conductor','Size','Installation','From','To','Service','Wire No','Net'];download('﻿'+[head,...rows].map(r=>r.map(csvEscape).join(',')).join('\r\n'),project.number+'_Cable_Schedule.csv','text/csv;charset=utf-8');}
function ioRows(){let out=[];project.sheets.forEach(sh=>sh.nodes.filter(n=>n.type==='plcio').forEach(n=>out.push({sheet:sh.name,tag:n.tag,...n.props})));return out;}
function showIOList(){let rows=ioRows();$('bom').innerHTML='<b>PLC I/O list · '+rows.length+' point(s)</b><div style="overflow:auto"><table style="width:100%;font-size:10px;border-collapse:collapse"><tr><th>Tag</th><th>Type</th><th>Address</th><th>Signal</th><th>Terminal</th></tr>'+rows.map(r=>'<tr><td>'+esc(r.tag)+'</td><td>'+esc(r.signalType)+'</td><td>'+esc(r.address)+'</td><td>'+esc(r.signal)+'</td><td>'+esc(r.terminal)+'</td></tr>').join('')+'</table></div><button onclick="exportIOCSV()">Export I/O CSV</button>';msg('PLC I/O list generated across all sheets.');}
function exportIOCSV(){let rows=ioRows(),head=['Sheet','Tag','PLC','Rack','Slot','Channel','Address','Signal Type','Signal','Terminal'];download('﻿'+[head,...rows.map(r=>[r.sheet,r.tag,r.plc,r.rack,r.slot,r.channel,r.address,r.signalType,r.signal,r.terminal])].map(r=>r.map(csvEscape).join(',')).join('\r\n'),project.number+'_IO_List.csv','text/csv;charset=utf-8');}


// ── v0.5 professional engineering utilities ────────────────────────────────
function reportPanel(title,body){$('bom').innerHTML='<b>'+esc(title)+'</b>'+body;msg(title+' generated.');}
function terminalRows(){
 let rows=[];
 project.sheets.forEach(sh=>sh.nodes.filter(n=>n.type==='terminal'||/^strip/.test(n.type)).forEach(n=>{
  let strip=n.props.strip||n.tag, side=/^strip/.test(n.type),count=side?defs[n.type].a.length/2:Math.max(1,parseInt(n.props.terminalCount||'4',10)||4);
  for(let i=1;i<=count;i++){
   let pin=(i===1?'IN':i===2?'OUT':'T'+i), endpoint={node:n.id,anchor:i===1?'IN':'OUT'};
   let has=(w,a)=>[w.from,w.to].some(e=>e.node===n.id&&e.anchor===a),connected=side?sh.wires.filter(w=>has(w,''+i)||has(w,i+'b')):i>2?[]:sh.wires.filter(w=>has(w,endpoint.anchor));
   rows.push({sheet:sh.name,strip,tag:n.tag,terminal:i,designation:strip+':'+i,anchor:side?'field/panel':endpoint.anchor,wires:connected.map(w=>side?(has(w,''+i)?'field ':'panel ')+w.number:w.number||'').concat(side?jumps(n).filter(([a,b])=>i>=a&&i<=b).map(r=>'jumper '+r.join('-')):[]).filter(Boolean).join(', '),cables:connected.map(w=>w.cableNo||'').filter(Boolean).join(', ')});
  }
 }));
 return rows;
}
function showTerminalStrip(){
 let rows=terminalRows();
 reportPanel('Terminal strip schedule · '+rows.length+' terminals',
 '<div class="muted">Generated from terminal-block symbols and their connected wire endpoints. Each two-pin terminal symbol exposes IN/OUT; additional terminal positions are schedule placeholders until separately wired.</div><div style="overflow:auto"><table style="width:100%;font-size:10px;border-collapse:collapse"><tr><th>Sheet</th><th>Strip</th><th>Terminal</th><th>Wire</th><th>Cable</th></tr>'+
 rows.map(r=>'<tr><td>'+esc(r.sheet)+'</td><td>'+esc(r.strip)+'</td><td>'+esc(r.designation)+'</td><td>'+esc(r.wires||'—')+'</td><td>'+esc(r.cables||'—')+'</td></tr>').join('')+
 '</table></div><button onclick="exportTerminalCSV()">Export terminal CSV</button>');
}
function exportTerminalCSV(){
 let rows=terminalRows(),head=['Sheet','Strip','Block Tag','Terminal No','Designation','Wire No','Cable No'];
 download('\ufeff'+[head,...rows.map(r=>[r.sheet,r.strip,r.tag,r.terminal,r.designation,r.wires,r.cables])].map(r=>r.map(csvEscape).join(',')).join('\r\n'),project.number+'_Terminal_Schedule.csv','text/csv;charset=utf-8');
}
function cableGroups(){
 let m=new Map();
 project.sheets.forEach(sh=>sh.wires.forEach(w=>{
  if(!w.cableNo)return;
  if(!m.has(w.cableNo))m.set(w.cableNo,{cable:w.cableNo,cores:new Set(),size:w.cableSize||'',conductor:w.conductor||'Cu',installation:w.installation||'',service:w.service||'',sheets:new Set(),segments:0});
  let r=m.get(w.cableNo); if(w.core)r.cores.add(w.core); r.segments++;r.sheets.add(sh.name);
 }));
 return [...m.values()].map(x=>({...x,coreList:[...x.cores].sort(),coreCount:x.cores.size,sheets:[...x.sheets].join('; ')}));
}
function showCableEngineering(){
 let rows=cableGroups();
 reportPanel('Cable engineering register · '+rows.length+' cable(s)',
 '<div class="muted">Groups wire records by cable number. Core count is the number of distinct core IDs assigned; it is not inferred from the cable description.</div><div style="overflow:auto"><table style="width:100%;font-size:10px;border-collapse:collapse"><tr><th>Cable</th><th>Core IDs</th><th>Size</th><th>Material</th><th>Segments</th></tr>'+
 rows.map(r=>'<tr><td>'+esc(r.cable)+'</td><td>'+esc(r.coreList.join(', ')||'—')+'</td><td>'+esc(r.size)+'</td><td>'+esc(r.conductor)+'</td><td>'+r.segments+'</td></tr>').join('')+
 '</table></div><button onclick="exportCableEngineeringCSV()">Export cable register CSV</button>');
}
function exportCableEngineeringCSV(){
 let rows=cableGroups(),head=['Cable No','Core Count Assigned','Core IDs','Size','Conductor','Installation','Service','Segments','Sheets'];
 download('\ufeff'+[head,...rows.map(r=>[r.cable,r.coreCount,r.coreList.join('; '),r.size,r.conductor,r.installation,r.service,r.segments,r.sheets])].map(r=>r.map(csvEscape).join(',')).join('\r\n'),project.number+'_Cable_Register.csv','text/csv;charset=utf-8');
}
function updateCrossRefs(){
 saveUndo();let idx=1;
 project.sheets.forEach(sh=>sh.nodes.filter(n=>n.type==='xref').forEach(n=>{
  if(!n.props.reference){const used=new Set(allNodes().map(m=>m.props.reference)),f=i=>'XR-'+String(i).padStart(3,'0');while(used.has(f(idx)))idx++;n.props.reference=f(idx)}
  n.props.sourceSheet=sh.name;
  n.props.sourceDrawing=project.number;
  idx++;
 }));
 crossSheetReport();rightRender();msg('Cross-sheet reference register refreshed. Existing reference IDs were preserved.');
}
function crossRefRows(){
 let rows=[];project.sheets.forEach(sh=>sh.nodes.filter(n=>n.type==='xref').forEach(n=>rows.push({source:sh.name,tag:n.tag,ref:n.props.reference||'',target:n.props.targetSheet||'',signal:n.props.signal||'',direction:n.props.direction||'',drawing:project.number})));return rows;
}
function exportCrossRefCSV(){
 let rows=crossRefRows(),head=['Drawing No','Source Sheet','Tag','Reference','Target Sheet','Signal','Direction'];
 download('\ufeff'+[head,...rows.map(r=>[r.drawing,r.source,r.tag,r.ref,r.target,r.signal,r.direction])].map(r=>r.map(csvEscape).join(',')).join('\r\n'),project.number+'_Cross_References.csv','text/csv;charset=utf-8');
}
