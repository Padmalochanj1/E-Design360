import { parseQuantity, type Quantity } from './units.js';

export interface Terminal { pin: string; marking: string }
export interface Node {
  id: string; type: string; tag: string; props: Record<string, unknown>;
  deviceId?: string; params?: Record<string, Quantity>; terminals?: Terminal[];
  [key: string]: unknown;
}
export interface Wire { from: { node: string; anchor: string }; to: { node: string; anchor: string }; [key: string]: unknown }
export interface Sheet { name: string; nodes: Node[]; wires: Wire[]; [key: string]: unknown }
export interface Project {
  sheets: Sheet[]; schema?: number; standard?: 'IEC';
  system?: { voltageLL: number; voltageLN: number; frequency: number };
  [key: string]: unknown;
}
export interface Result { project: Project; issues: string[] }

// Conventional terminal markings, keyed by the symbol's pin names
const MARKS: Record<string, Record<string, string>> = {
  breaker: { IN: '1', OUT: '2' }, isolator: { IN: '1', OUT: '2' }, fuse: { IN: '1', OUT: '2' },
  coil: { IN: 'A1', OUT: 'A2' }, no: { IN: '13', OUT: '14' }, nc: { IN: '21', OUT: '22' },
  lamp: { IN: 'X1', OUT: 'X2' },
};
// symbols that are parts of one physical device when they share a tag
const FAMILY = new Set(['coil', 'no', 'nc', 'contactor', 'km3']);
const RATED = ['rating', 'voltage', 'primary', 'secondary', 'power', 'current'];

/** Adds typed data alongside the old fields, so nothing is lost and the current app still opens the file. */
export function migrate(input: unknown): Result {
  const project = structuredClone(input) as Project;
  if (!project || !Array.isArray(project.sheets)) throw new Error('Not an E-Design 360 project: no sheets found.');
  if (project.schema && project.schema > 2) throw new Error('This project was saved by a newer version.');
  const issues: string[] = [], used = new Set<string>(), devices = new Map<string, string>(), claimed = new Set<string>();
  project.schema = 2;
  project.standard = 'IEC';
  project.system ??= { voltageLL: 415, voltageLN: 230, frequency: 50 };
  project.sheets.forEach((sheet, s) => {
    for (const node of sheet.nodes) {
      const old = node.id;
      if (used.has(node.id)) {
        node.id = `${old}-s${s + 1}`;
        while (used.has(node.id)) node.id += 'x';
        // wires cannot tell two equal IDs on one sheet apart, so only remap across sheets
        if (sheet.nodes.some(n => n !== node && n.id === old)) issues.push(`${sheet.name}: ${node.tag} had a duplicate ID. Check its wires.`);
        else for (const w of sheet.wires) for (const end of [w.from, w.to]) if (end.node === old) end.node = node.id;
      }
      used.add(node.id);
      const key = FAMILY.has(node.type) && node.tag ? node.tag.trim().toUpperCase() : node.id;
      if (!devices.has(key)) {
        // a copied or renamed symbol may still carry another device's ID
        let id = node.deviceId && !claimed.has(node.deviceId) ? node.deviceId : `dev-${node.id}`;
        while (claimed.has(id)) id += 'x';
        claimed.add(id);
        devices.set(key, id);
      }
      node.deviceId = devices.get(key);

      node.params = {};
      for (const name of RATED) {
        const text = node.props?.[name];
        if (typeof text !== 'string' || !text.trim()) continue;
        const q = parseQuantity(text);
        if (q) node.params[name] = q;
        else issues.push(`${sheet.name}: ${node.tag} ${name} "${text}" was kept as text.`);
      }
    }
    for (const node of sheet.nodes) {
      const pins = new Set(Object.keys(MARKS[node.type] ?? {}));
      for (const w of sheet.wires) for (const end of [w.from, w.to]) if (end.node === node.id) pins.add(end.anchor);
      node.terminals = [...pins].map(pin => ({ pin, marking: MARKS[node.type]?.[pin] ?? pin }));
    }
  });
  return { project, issues };
}
