import { createBoardStage } from './board-stage.js';
import { coverSvg } from './board-art.js';
import { confirmTap } from './confirm-tap.js';
import { recordWin } from './history.js';
import { jungleSvg } from './jungle-art.js';
import { createMatch } from './match.js';
import { createPendingScreen } from './pending-screen.js';
import { createPlayPanel } from './play-panel.js';
import { playersForRematch } from './roster.js';
import { createSettingsScreen } from './settings-screen.js';
import { createSetupScreen } from './setup-screen.js';
import { createSounds } from './sounds.js';
import { createStorage } from './storage.js';
import { followTheme } from './theme.js';
import { createTurnAnimation } from './turn-animation.js';
import { createVibrator } from './vibration.js';
import { createWinsPanel } from './wins-panel.js';

// Puts the screens together: the setup, the match with its board, and the question about a match left halfway.
export function startApp(window, { random, createContext }) {
  const { document, navigator } = window;
  const [home, gameScreen, setupForm, playSection, quitButton] = ['home', 'game', 'setup', 'play', 'quit'].map((id) => document.getElementById(id));
  const storage = createStorage(window);
  const { game: savedGame, settings, ...savedTable } = storage.loadTable();
  let wins = storage.loadWins();

  const sounds = createSounds({ createContext, isOn: () => settings.sound });
  const vibrator = createVibrator(navigator, { isOn: () => settings.vibration });
  const applyTheme = followTheme(window, { readChoice: () => settings.look });

  const saveTable = () => storage.saveTable({ ...setup.table, game: match.game, settings });

  // The wins are on the setup screen and, once a match ends, under its result.
  function placeWins() {
    const isMatchOver = match.game !== null && match.game.winner !== null;
    winsPanel.placeIn(isMatchOver ? playSection : setupForm.parentNode);
  }

  function changeWins(nextWins) {
    wins = nextWins;
    storage.saveWins(wins);
    winsPanel.update(wins);
  }

  function showScreen() {
    const isPlaying = match.game !== null;
    home.hidden = isPlaying;
    gameScreen.hidden = !isPlaying;
    placeWins();
    if (!isPlaying) setup.render();
    window.scrollTo(0, 0);
  }

  // The setup keeps the names and colours of the match, which is forgotten.
  function returnToSetup(players) {
    setup.keepWhoStayed(players);
    showScreen();
    saveTable();
  }

  function leaveMatch() {
    const { players } = match.game;
    match.leave();
    vibrator.vibrate(0);
    returnToSetup(players);
  }

  function askAboutPendingMatch() {
    home.hidden = true;
    const pendingScreen = createPendingScreen(document, {
      onResume: () => match.resume(savedGame),
      onStartNew: () => returnToSetup(savedGame.players),
    });
    pendingScreen.show(savedGame);
  }

  function handleSettingChange(name) {
    if (name === 'look') applyTheme();
    if (name === 'vibration') vibrator.vibrate(60);
    saveTable();
  }

  document.getElementById('jungle').innerHTML = jungleSvg();
  document.getElementById('cover').innerHTML = coverSvg();
  applyTheme();
  createSettingsScreen(document, { settings, canVibrate: vibrator.canVibrate, onChange: handleSettingChange });
  const winsPanel = createWinsPanel(document, { onClear: () => changeWins([]) });
  winsPanel.update(wins);
  const setup = createSetupScreen(document, { table: savedTable, onChange: saveTable, onStart: (players) => match.begin(players) });
  const stage = createBoardStage(document, { settings });
  const panel = createPlayPanel(document, {
    settings,
    onRoll: () => match.takeTurn(),
    onRematch: () => match.begin(playersForRematch(match.game.players)),
    onToggleLeaving: (index) => match.toggleLeaving(index),
  });
  const match = createMatch({
    stage, panel, sounds, vibrator, settings, random,
    animation: createTurnAnimation({ stage, panel, sounds, vibrator, settings }),
    onOpen: showScreen,
    onChange: saveTable,
    onFinish(game) {
      changeWins(recordWin(wins, game, Date.now()));
      placeWins();
    },
  });
  confirmTap(quitButton, {
    question: 'Toca otra vez para salir',
    isNeeded: () => match.game.winner === null,
    onConfirm: leaveMatch,
  });

  if (!savedGame) showScreen();
  else if (savedGame.winner === null) askAboutPendingMatch();
  else match.resume(savedGame);
}
