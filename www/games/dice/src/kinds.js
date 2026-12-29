// Colours of the approved design: the body of the die and the ink of its numbers.
export const KINDS = [
  { id: 'd4', name: 'D4', sides: 4, color: '#ffb21e', ink: '#21160c' },
  { id: 'd6', name: 'D6', sides: 6, color: '#fff3dc', ink: '#21160c' },
  { id: 'd8', name: 'D8', sides: 8, color: '#2cb9af', ink: '#04201a' },
  { id: 'd10', name: 'D10', sides: 10, color: '#ff809e', ink: '#3a0714' },
  { id: 'd12', name: 'D12', sides: 12, color: '#9c59e0', ink: '#ffffff' },
  { id: 'd20', name: 'D20', sides: 20, color: '#3e7ef2', ink: '#ffffff' },
  { id: 'd100', name: 'D100', sides: 10, valueStep: 10, color: '#373843', ink: '#ffffff' },
];

const kindsById = new Map(KINDS.map((kind) => [kind.id, kind]));

export const getKind = (id) => kindsById.get(id);

export function listValues(id) {
  const { sides, valueStep = 1 } = getKind(id);
  return Array.from({ length: sides }, (_, index) => (index + 1) * valueStep);
}

export const isFaceValue = (id, value) => kindsById.has(id) && listValues(id).includes(value);

export const faceLabel = (value) => (value === 100 ? '00' : String(value));

export function pickValue(id, random) {
  const values = listValues(id);
  return values[Math.floor(random() * values.length)];
}
