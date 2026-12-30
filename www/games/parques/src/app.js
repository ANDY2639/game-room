import { createMatch, createRematch } from './match.js';
import { createOptionsScreen } from './options-screen.js';
import { createPendingScreen } from './pending-screen.js';
import { adoptColors, createMatchSettings, removeSeats } from './settings.js';
import { createSetupScreen } from './setup-screen.js';
import { createStorage } from './storage.js';
import { followTheme } from './theme.js';
import { createVibrator } from './vibration.js';
import { createWinScreen } from './win-screen.js';

const VIBRATION_SAMPLE_MS = 60;

// The method of the sounds that plays each name: 'hop' is playHop.
const findSoundMethod = (name) => `play${name[0].toUpperCase()}${name.slice(1)}`;

// Moves between the screens, and keeps the settings and the match between visits.
export function startApp(window, { random, sounds, createMatchScreen }) {
  const { document, navigator } = window;
  const screens = [...document.querySelectorAll('[data-screen]')];
  const matchContainer = document.querySelector('[data-screen=match]');
  const storage = createStorage(window);
  let match = storage.loadMatch();
  let settings = adoptColors(storage.loadSettings(), match?.players ?? []);
  let matchScreen = null;

  const { canVibrate, vibrate } = createVibrator(navigator, { isOn: () => settings.hasVibration });
  const applyTheme = followTheme(window, { readLook: () => settings.look });
  const sound = {
    get isMuted() { return !settings.hasSound; },
    play: (name, index) => sounds[findSoundMethod(name)](index),
    toggleMute: () => changeSettings({ hasSound: !settings.hasSound }),
  };

  function showScreen(name, focusedButton) {
    for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
    window.scrollTo(0, 0);
    if (focusedButton) document.querySelector(`[data-${focusedButton}]`).focus();
  }

  function applySettings() {
    setupScreen.render(settings);
    optionsScreen.render(settings);
    applyTheme();
    sounds.setMuted(!settings.hasSound);
  }

  function changeSettings(changes) {
    settings = { ...settings, ...changes };
    storage.saveSettings(settings);
    applySettings();
    if (changes.hasVibration) vibrate(VIBRATION_SAMPLE_MS);
  }

  function keepMatch(changedMatch) {
    match = changedMatch;
    storage.saveMatch(match);
  }

  function closeMatch() {
    matchScreen.destroy();
    showSavedMatch();
  }

  function openMatch() {
    sounds.setMuted(!settings.hasSound);
    showScreen('match');
    matchScreen = createMatchScreen({
      container: matchContainer, match, settings, sound, vibrate, random,
      onChange: keepMatch,
      onWin(finishedMatch) {
        keepMatch(finishedMatch);
        closeMatch();
      },
      onLeave() {
        // A sound already playing cannot be stopped, only silenced.
        sounds.setMuted(true);
        closeMatch();
      },
    });
  }

  function beginMatch(newMatch) {
    keepMatch(newMatch);
    openMatch();
  }

  function returnToSetup() {
    keepMatch(null);
    showScreen('setup');
  }

  // A finished match shows its winner; one left halfway waits for the players to choose.
  function showSavedMatch() {
    if (match.winner === null) {
      pendingScreen.show(match);
      showScreen('pending', 'resume');
    } else {
      winScreen.show(match);
      showScreen('win');
    }
  }

  const removePlayers = (leaving) => changeSettings(removeSeats(settings, leaving.map((index) => match.players[index].color)));

  const setupScreen = createSetupScreen(document, { onChange: changeSettings, onStart: () => beginMatch(createMatch(createMatchSettings(settings), random)) });
  const optionsScreen = createOptionsScreen(document, { canVibrate, onChange: changeSettings });
  const pendingScreen = createPendingScreen(document, { onResume: openMatch, onStartNew: returnToSetup });
  const winScreen = createWinScreen(document, {
    onRematch(leaving) {
      removePlayers(leaving);
      beginMatch(createRematch(match, leaving, random));
    },
    onNewMatch(leaving) {
      removePlayers(leaving);
      returnToSetup();
    },
  });
  document.querySelector('[data-open-options]').addEventListener('click', () => showScreen('options', 'close-options'));
  for (const button of document.querySelectorAll('[data-close-options]')) button.addEventListener('click', () => showScreen('setup', 'open-options'));

  applySettings();
  if (match) showSavedMatch();
  else showScreen('setup');
}
