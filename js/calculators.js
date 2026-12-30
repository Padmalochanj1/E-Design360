function showCalculators(){
 $('modal').classList.add('show');
 $('modal').querySelector('.dialog').innerHTML='<h3>Preliminary electrical calculators</h3>'+
 '<div class="field"><label>Calculation</label><select id="calcType" onchange="calcForm()"><option value="motor">3-phase motor full-load current</option><option value="transformer">Transformer full-load current</option><option value="vd">3-phase voltage drop estimate</option></select></div><div id="calcFields"></div><div id="calcResult" class="card muted">Enter design inputs and calculate.</div><button onclick="$(\'modal\').classList.remove(\'show\')">Close</button>';
 calcForm();
}
function calcForm(){
 let t=$('calcType').value,fields='';
 if(t==='motor')fields=[['power','Motor output (kW)','75'],['voltage','Line voltage (V)','415'],['pf','Power factor','0.85'],['eff','Efficiency (0–1)','0.92']].map(f=>calcInput(...f)).join('');
 if(t==='transformer')fields=[['kva','Transformer rating (kVA)','2500'],['voltage','Line voltage (V)','6600']].map(f=>calcInput(...f)).join('');
 if(t==='vd')fields=[['current','Load current (A)','100'],['length','One-way cable length (m)','100'],['voltage','Line voltage (V)','415'],['pf','Power factor','0.85'],['r','Conductor R (ohm/km)','0.387'],['x','Conductor X (ohm/km)','0.08']].map(f=>calcInput(...f)).join('');
 $('calcFields').innerHTML=fields+'<button class="primary" onclick="runCalc()">Calculate</button>';
}
function calcInput(id,label,val){return '<div class="field"><label>'+label+'</label><input id="c_'+id+'" type="number" step="any" value="'+val+'"></div>'}
function cv(id){return Number($('c_'+id).value)}
function runCalc(){
 let t=$('calcType').value,res='';
 if(t==='motor'){
  let kw=cv('power'),v=cv('voltage'),pf=cv('pf'),eff=cv('eff');
  if(!(kw>0&&v>0&&pf>0&&pf<=1&&eff>0&&eff<=1)){alert('Enter valid positive values; PF and efficiency must be 0–1.');return}
  let i=kw*1000/(Math.sqrt(3)*v*pf*eff);
  res='<b>Estimated motor FLC: '+i.toFixed(1)+' A</b><br>Formula: I = Pout × 1000 / (√3 × V × PF × η).';
 }else if(t==='transformer'){
  let kva=cv('kva'),v=cv('voltage');if(!(kva>0&&v>0)){alert('Enter positive rating and voltage.');return}
  let i=kva*1000/(Math.sqrt(3)*v);
  res='<b>Estimated transformer line current: '+i.toFixed(1)+' A</b><br>Formula: I = kVA × 1000 / (√3 × kV line voltage in volts).';
 }else{
  let i=cv('current'),l=cv('length'),v=cv('voltage'),pf=cv('pf'),r=cv('r'),x=cv('x');
  if(!(i>=0&&l>=0&&v>0&&pf>=0&&pf<=1&&r>=0&&x>=0)){alert('Check inputs.');return}
  let sin=Math.sqrt(1-pf*pf),dv=Math.sqrt(3)*i*l/1000*(r*pf+x*sin),pct=dv/v*100;
  res='<b>Estimated voltage drop: '+dv.toFixed(2)+' V ('+pct.toFixed(2)+'%)</b><br>Approximate 3-phase formula: ΔV = √3 × I × L(km) × (R cosφ + X sinφ).';
 }
 $('calcResult').innerHTML=res+'<p class="muted"><b>Engineering caution:</b> preliminary estimate only. Verify conductor temperature, installation method, grouping, derating, fault withstand, starting conditions, harmonics, permissible drop and applicable IS/IEC requirements before selecting equipment or cable.</p>';
}
