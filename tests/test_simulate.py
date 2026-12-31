import math
from test_app import page, run  # noqa: F401
# series loop: source then the given parts, returning to the source
def loop(kinds):
    return ("const s=node('vsrc','V1',100,300);s.props.rating='10 V';const l=[s];"
      f"{kinds}.forEach(([k,v],i)=>{{const n=node(k,k+i,300+i*150,300);n.props.rating=v;l.push(n)}});cur().nodes.push(...l);"
      "l.forEach((n,i)=>{const m=l[(i+1)%l.length];cur().wires.push(makeWire({node:n.id,anchor:i?'OUT':'IN'},{node:m.id,anchor:i===l.length-1?'OUT':'IN'}))});")

def test_series_rlc_at_resonance(page):
    f=1/(2*math.pi*math.sqrt(0.1*100e-6))
    r=run(page,loop("[['res','10'],['ind','100 mH'],['cap','100 uF']]")+f"return simAC(simCircuit(),{f}).map(r=>[cx.abs(r.I),cx.abs(r.V)])")
    assert all(abs(i-1)<1e-4 for i,_ in r)
    assert abs(r[2][1]-math.sqrt(0.1/100e-6))<0.01

def test_rc_charging(page):
    v=run(page,loop("[['res','1k'],['cap','100 uF']]")+"return simTransient(simCircuit(),{dc:true,f:0,time:0.1}).pop().cap1.v")
    assert abs(v-10*(1-math.exp(-1)))<0.01

def test_rl_current_rise(page):
    i=run(page,loop("[['res','10'],['ind','100 mH']]")+"return simTransient(simCircuit(),{dc:true,f:0,time:0.01}).pop().ind1.i")
    assert abs(i-(1-math.exp(-1)))<0.005

def test_open_switch_stops_current(page):
    i=run(page,loop("[['res','10'],['breaker','']]").replace("n.props.rating=v","if(v)n.props.rating=v")+"const c=simCircuit({[l[2].id]:false});return cx.abs(simAC(c,50)[1].I)")
    assert i<1e-6

def test_dialog_explains_missing_source(page):
    run(page,"showSimulation()")
    assert 'Add a voltage source' in page.inner_text('#simDialog')

def test_dialog_shows_results(page):
    run(page,loop("[['res','10']]")+"showSimulation()")
    assert '1 A' in page.inner_text('#simDialog')
