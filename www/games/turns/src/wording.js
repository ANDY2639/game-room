const MISSING = 'Falta alguien más';

export const describePrompt = ({ fingers }) => (fingers.length === 0 ? 'Pongan un dedo cada uno' : MISSING);

export function describeStatus({ phase, mode, fingers, order }) {
  switch (phase) {
    case 'counting': return `${fingers.length} dedos, no los levanten`;
    case 'choosing': return mode === 'order' ? `Escogiendo el turno ${Math.min(order.length + 1, fingers.length)}…` : 'Escogiendo…';
    case 'chosen': return '¡Ya hay quien empiece!';
    case 'ordered': return '¡Ese es el orden!';
    default: return fingers.length === 0 ? 'De 2 a 10 personas' : MISSING;
  }
}
