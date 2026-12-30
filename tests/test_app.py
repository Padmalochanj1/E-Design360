from pathlib import Path
import pytest
from playwright.sync_api import sync_playwright
URL=(Path(__file__).resolve().parents[1]/'index.html').as_uri()
RESET="project.sheets=[{name:'Sheet 1',nodes:[],wires:[],junctions:[]}];project.active=0;sel=[];custom=[];render();"

@pytest.fixture
def page():
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(viewport={'width':1400,'height':900}); errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e))); pg.goto(URL); pg.evaluate(RESET)
        yield pg
        assert not errors; b.close()

def run(page,body): return page.evaluate('(()=>{'+body+'})()')
SAVE="sel=cur().nodes.map(n=>n.id);saveTemplate();confirmTemplate();"+RESET.replace('custom=[];','')+"placeTemplate(custom[0]);"

def test_template_wires_with_repeated_tags(page):
    assert run(page,"const a=node('no','K1',200,200),b=node('no','K1',500,200),c=node('lamp','H1',200,400);cur().nodes.push(a,b,c);cur().wires.push(makeWire({node:a.id,anchor:'OUT'},{node:c.id,anchor:'IN'}));"+SAVE+"return cur().wires[0].from.node===cur().nodes[0].id")

def test_template_keeps_properties_and_rotation(page):
    assert run(page,"const a=node('breaker','QF1',200,200);a.props.rating='999 A';a.rot=90;cur().nodes.push(a);"+SAVE+"return [cur().nodes[0].props.rating,cur().nodes[0].rot]")==['999 A',90]

@pytest.mark.parametrize('kind',['strip10','card_DI_8'])
def test_template_registers_missing_definition(page,kind):
    assert run(page,f"placeTemplate({{nodes:[['{kind}','X1',200,200]],w:[]}});return cur().nodes.length")==1

def test_bom_counts_contactor_and_coil_once(page):
    assert run(page,"cur().nodes.push(node('coil','KM1',200,200),node('km3','KM1',500,200));return bomRows().length")==1

def test_csv_neutralises_formulas(page):
    assert run(page,"return [csvEscape('=1+1'),csvEscape('-5')]")==['"\'=1+1"','"-5"']

def test_properties_visible_on_narrow_screen(page):
    page.set_viewport_size({'width':900,'height':800})
    assert page.is_visible('.right')

@pytest.mark.parametrize('tid',['sld66','tr','pcc'])
def test_complete_templates_pass_erc(page,tid):
    text=run(page,f"placeTemplate(templates.find(t=>t.id==='{tid}'));validate();return $('checks').innerText")
    assert '0 finding(s)' in text, text

def test_dxf_has_frame_title_revisions_and_jumps(page):
    d=run(page,"placeTemplate(templates[0]);return dxfText()")
    for s in ['TITLE','Electrical Project','Rev 00','Initial issue','WIRES','SYMBOLS']: assert s in d
    assert 'NaN' not in d and d.endswith('EOF')

@pytest.mark.parametrize('tid',['dol','vfd'])
def test_starters_report_only_the_missing_supply(page,tid):
    text=run(page,f"placeTemplate(templates.find(t=>t.id==='{tid}'));validate();return $('checks').innerText")
    assert '1 finding(s)' in text and 'QF1.IN' in text, text
