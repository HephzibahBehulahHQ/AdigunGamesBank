// Local GamesBank actions. These use the published game catalogue and native
// game controls; model replies are never interpreted as executable commands.
const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
export function publicGames(document) {
  if (!Array.isArray(document?.games)) return [];
  return document.games.filter(game => /^game\d+$/.test(game.id || '') && game.path === game.id + '/' && typeof game.title === 'string').map(game => ({
    id: game.id, title: game.title, path: game.path,
    description: String(game.description || ''), genre: String(game.genre || ''),
    division: String(game.division || ''), controls: Array.isArray(game.controls) ? game.controls.filter(value => typeof value === 'string') : [],
  }));
}
export function planGameAction(text, games, currentGameId) {
  const query = String(text || '').trim();
  const listing = /^(?:list|find|search|show)\s+(?:the\s+)?games?(?:\s+(?:about|for|in|matching))?(?:\s+(.+))?$/i.exec(query);
  if (listing) {
    const term = String(listing[1] || '').toLowerCase();
    return { type: 'list', games: games.filter(game => [game.title, game.description, game.genre, game.division].join(' ').toLowerCase().includes(term)) };
  }
  if (/^(?:show|explain|open)(?:\s+(?:the|game))?\s+(?:controls|rules|help|guide)$/i.test(query) || /^(?:controls|rules|help)$/i.test(query)) return { type: 'help', game: games.find(game => game.id === currentGameId) };
  const open = /^(?:open|launch|play)\s+(.+?)\.?$/i.exec(query);
  if (open) {
    const title = normalize(open[1]);
    const exact = games.filter(game => normalize(game.id) === title || normalize(game.title) === title);
    const matches = exact.length ? exact : games.filter(game => title.length > 2 && normalize(game.title).includes(title));
    return matches.length === 1 ? { type: 'open', game: matches[0] } : { type: 'list', games: matches };
  }
  if (/^(?:start(?: the)? (?:game|match)|kick off)$/i.test(query)) return { type: 'control', operation: 'start', gameId: currentGameId };
  if (/^(?:restart|reset|replay)(?:\s+(?:this|the))?(?:\s+(?:game|match|board|level))?$/i.test(query)) return { type: 'control', operation: 'restart', gameId: currentGameId };
  return null;
}
const CONTROL_IDS = {
  game1: { restart: 'restart' },
  game3: { restart: 'retry' },
  game11: { start: 'start', restart: 'restart' },
};
export function activateGameControl(plan, document) {
  const id = CONTROL_IDS[plan.gameId]?.[plan.operation];
  if (!id) return { ok: false, text: 'This game has no audited ' + plan.operation + ' action in the copilot. Use its own labelled controls.' };
  const button = document.getElementById(id);
  if (button?.closest('[inert]')) return { ok: false, text: 'This Studio is locked. Use your GamesBank account to continue; your game is preserved.' };
  if (!button || button.tagName !== 'BUTTON' || button.disabled || button.hidden || button.closest('[hidden]') || (button.getClientRects && !button.getClientRects().length)) return { ok: false, text: 'That control is not ready. Follow the game’s setup and try again when it is enabled.' };
  const label = button.getAttribute('aria-label') || button.textContent.trim();
  button.click();
  return { ok: true, text: 'Pressed “' + label + '” in this game. ' + (document.getElementById('message')?.textContent || '') };
}
export function readGameHelp(game, document) {
  if (!game) return 'Choose a game first, then ask “show controls”. You can also ask “find games engineering”.';
  const guide = ['keyboard-help', 'view-help', 'instructions'].map(id => document.getElementById(id)?.textContent?.trim()).filter(Boolean);
  return [game.title, game.description, 'Controls: ' + game.controls.join(', '), ...guide, 'Use the game’s Help button for its complete guide. Progress and scores stay in your game; the copilot does not play or complete a level for you.'].join('\n\n');
}
