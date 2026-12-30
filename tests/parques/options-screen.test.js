import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createOptionsScreen } from '../../www/games/parques/src/options-screen.js';
import { createSettings } from '../../www/games/parques/src/settings.js';
import { openPage } from './page.js';

const EVERY_BUFF = ['Escudo', 'Impulso', 'Tira otra vez', 'Dado dorado', 'Cambio de lugar', 'Supercohete'];
const EVERY_DEBUFF = ['Mina', 'A dormir', 'Ficha congelada', 'Dado malo', 'A la salida', 'A la cárcel'];

describe('options of Parqués', () => {
  let page, settings, screen;

  const open = ({ canVibrate = true, ...changes } = {}) => {
    page = openPage();
    page.document.querySelector('[data-screen=options]').hidden = false;
    settings = { ...createSettings(), ...changes };
    screen = createOptionsScreen(page.document, {
      canVibrate,
      onChange(change) {
        settings = { ...settings, ...change };
        screen.render(settings);
      },
    });
    screen.render(settings);
  };
  const findSwitch = (label) => page.findShown('[role=switch]').find((button) => button.textContent.includes(label));
  const isOn = (label) => findSwitch(label).getAttribute('aria-checked') === 'true';
  const findChip = (name) => page.findShown('[role=group] button').find((button) => button.textContent.includes(name));
  const readChipsOn = () => [...EVERY_BUFF, ...EVERY_DEBUFF].filter((name) => findChip(name).getAttribute('aria-pressed') === 'true');

  beforeEach(() => open());

  it('turns each switch on and off', () => {
    for (const [label, name] of [['Activar soplo', 'hasSoplo'], ['Activar ayudas y trampas', 'hasEffects'], ['Sonido', 'hasSound'], ['Vibración', 'hasVibration']]) {
      const before = settings[name];
      assert.equal(isOn(label), before, label);
      findSwitch(label).click();
      assert.equal(settings[name], !before, label);
      assert.equal(isOn(label), !before, label);
    }
  });

  it('shows every buff and debuff off, and out of reach, until they are turned on', () => {
    open({ hasEffects: false });
    assert.deepEqual(readChipsOn(), []);
    findChip('Mina').click();
    assert.deepEqual(settings.disabledEffects, []);
    findSwitch('Activar ayudas y trampas').click();
    assert.deepEqual(readChipsOn(), [...EVERY_BUFF, ...EVERY_DEBUFF]);
  });

  it('marks the special ones', () => {
    const special = [...EVERY_BUFF, ...EVERY_DEBUFF].filter((name) => findChip(name).textContent.includes('Especial'));
    assert.deepEqual(special, ['Supercohete', 'A la salida', 'A la cárcel']);
  });

  it('turns one off or on with a tap', () => {
    open({ hasEffects: true });
    findChip('A dormir').click();
    assert.deepEqual(settings.disabledEffects, ['sleep']);
    assert.ok(!readChipsOn().includes('A dormir'));
    findChip('A dormir').click();
    assert.deepEqual(settings.disabledEffects, []);
    assert.ok(readChipsOn().includes('A dormir'));
  });

  it('brings back the ones chosen after turning all of them off', () => {
    open({ hasEffects: true, disabledEffects: ['sleep', 'shield'] });
    const chosen = readChipsOn();
    assert.deepEqual(chosen, [...EVERY_BUFF, ...EVERY_DEBUFF].filter((name) => name !== 'Escudo' && name !== 'A dormir'));
    findSwitch('Activar ayudas y trampas').click();
    assert.deepEqual(readChipsOn(), []);
    findSwitch('Activar ayudas y trampas').click();
    assert.deepEqual(readChipsOn(), chosen);
  });

  it('explains what they do, and how to choose them once they are on', () => {
    const readExplanation = () => findSwitch('Activar ayudas y trampas').textContent;
    assert.match(readExplanation(), /El escudo te salva, el impulso te adelanta y la mina te devuelve\./);
    findSwitch('Activar ayudas y trampas').click();
    assert.match(readExplanation(), /Están escondidas en el tablero\. Toca una para apagarla o encenderla\./);
  });

  it('offers the look of the screen', () => {
    const readLook = () => page.readPressed('Colores de la pantalla');
    assert.deepEqual(readLook(), ['Automático']);
    for (const [label, look] of [['Claro', 'light'], ['Oscuro', 'dark'], ['Automático', 'system']]) {
      page.tap(label);
      assert.deepEqual([settings.look, readLook()], [look, [label]]);
    }
  });

  it('says so where the device cannot vibrate, and shows it off', () => {
    const warning = 'Este equipo no permite vibrar desde el navegador.';
    const isWarningShown = () => page.findShown('p, span').some(({ textContent }) => textContent.trim() === warning);
    assert.ok(!isWarningShown());
    open({ canVibrate: false });
    assert.ok(isWarningShown());
    assert.ok(!isOn('Vibración'));
    assert.ok(findSwitch('Vibración').disabled);
  });
});
