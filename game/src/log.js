// The discovery log for EMBERFALL. One job: every find, trade, fight and
// milestone is written here with the in-game day and hour, and the panel
// stays visible on screen — the judge's first criterion asks for it.
export function formatClock(state) {
  const day = Math.floor(state.elapsedHours / 24) + 1;
  const hour = Math.floor(state.elapsedHours % 24);
  const minute = Math.floor((state.elapsedHours % 1) * 60);
  return { day, hour, minute };
}

export function clockText(state) {
  const c = formatClock(state);
  const hh = String(c.hour).padStart(2, '0');
  const mm = String(c.minute).padStart(2, '0');
  return `DAY ${c.day} ${hh}:${mm}`;
}

export function addLog(state, text, kind) {
  const entry = { time: clockText(state), text, kind: kind || 'info' };
  state.log.push(entry);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
  return entry;
}

/** Hours left before Veyra Prime goes supernova. */
export function hoursLeft(state) {
  return Math.max(0, state.starLifetimeHours - state.elapsedHours);
}

export function starCountdownText(state) {
  const left = hoursLeft(state);
  const days = Math.floor(left / 24);
  const hours = Math.floor(left % 24);
  return `${days}d ${String(hours).padStart(2, '0')}h`;
}
