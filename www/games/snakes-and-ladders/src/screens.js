const SCREENS = ['pending', 'home', 'options', 'winsScreen', 'game'];
// Where each button leads, and which button has the focus on arrival.
const ROUTES = {
  openOptions: { screen: 'options', focused: 'closeOptions' },
  leaveOptions: { screen: 'home', focused: 'openOptions' },
  closeOptions: { screen: 'home', focused: 'openOptions' },
  openWins: { screen: 'winsScreen', focused: 'leaveWins' },
  leaveWins: { screen: 'options', focused: 'openWins' },
};

// Only one screen of the game is seen at a time. onShow receives the id of the one just shown.
export function createScreens(document, { onShow }) {
  const byId = (id) => document.getElementById(id);

  function show(shownId) {
    for (const id of SCREENS) byId(id).hidden = id !== shownId;
    onShow(shownId);
    document.defaultView.scrollTo(0, 0);
  }

  for (const [buttonId, { screen, focused }] of Object.entries(ROUTES)) {
    byId(buttonId).addEventListener('click', () => {
      show(screen);
      byId(focused).focus();
    });
  }
  return { show };
}
