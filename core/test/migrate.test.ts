import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from '../src/model.js';
import { parseQuantity } from '../src/units.js';

const node = (id: string, type: string, tag: string, props = {}) => ({ id, type, tag, props });
const sheet = (nodes: object[], wires: object[] = []) => ({ name: 'S', nodes, wires });

test('values are stored in base units', () => {
  assert.deepEqual(parseQuantity('6.6 kV'), { value: 6600, unit: 'V' });
  assert.deepEqual(parseQuantity('100 uF'), { value: 0.0001, unit: 'F' });
  assert.equal(parseQuantity('10 mH')?.value, 0.01);
  assert.equal(parseQuantity('about 5'), undefined);
});
test('coil and contacts are one device', () => {
  const { project } = migrate({ sheets: [sheet([node('a', 'coil', 'KM1')]), sheet([node('b', 'no', 'KM1'), node('c', 'lamp', 'KM1')])] });
  const [coil, contact, lamp] = project.sheets.flatMap(s => s.nodes);
  assert.equal(coil.deviceId, contact.deviceId);
  assert.notEqual(coil.deviceId, lamp.deviceId);
  assert.deepEqual(coil.terminals?.map(t => t.marking), ['A1', 'A2']);
});
test('old text is kept, input is untouched, and repeat runs change nothing', () => {
  const old = { name: 'P', sheets: [sheet([node('a', 'breaker', 'QF1', { rating: 'as per SLD' })])] };
  const first = migrate(old);
  assert.equal(first.issues.length, 1);
  assert.equal(first.project.sheets[0].nodes[0].props.rating, 'as per SLD');
  assert.equal('schema' in old, false);
  assert.deepEqual(migrate(first.project).project, first.project);
});
test('duplicate IDs across sheets are separated with their wires', () => {
  const wire = { from: { node: 'a', anchor: 'OUT' }, to: { node: 'a', anchor: 'IN' } };
  const { project } = migrate({ sheets: [sheet([node('a', 'fuse', 'F1')]), sheet([node('a', 'fuse', 'F2')], [wire])] });
  assert.equal(project.sheets[1].wires[0].from.node, project.sheets[1].nodes[0].id);
  assert.notEqual(project.sheets[0].nodes[0].id, project.sheets[1].nodes[0].id);
});
test('a file that is not a project is refused', () => assert.throws(() => migrate({}), /no sheets/));
test('a copied symbol gets its own device ID', () => {
  const copied = { ...node('b', 'breaker', 'QF2'), deviceId: 'dev-a' };
  const { project } = migrate({ sheets: [sheet([{ ...node('a', 'breaker', 'QF1'), deviceId: 'dev-a' }, copied])] });
  assert.deepEqual(project.sheets[0].nodes.map(n => n.deviceId), ['dev-a', 'dev-b']);
});
