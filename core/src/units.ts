export type Unit = 'V' | 'A' | 'W' | 'VA' | 'var' | 'Ω' | 'F' | 'H' | 'Hz';
/** value is always in the base unit: 6.6 kV is stored as 6600 V */
export interface Quantity { value: number; unit: Unit }
const PREFIX: Record<string, number> = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, '': 1, k: 1e3, M: 1e6 };
const FORM = /^\s*(\d+(?:\.\d+)?)\s*([pnuµmkM]?)(VA|var|V|A|W|Ω|ohm|F|H|Hz)\s*$/;
export function parseQuantity(text: string): Quantity | undefined {
  const m = FORM.exec(text);
  if (!m) return undefined;
  const unit = (m[3] === 'ohm' ? 'Ω' : m[3]) as Unit;
  return { value: Number((Number(m[1]) * PREFIX[m[2]]).toPrecision(12)), unit };
}
