// The one who hosts a show: says one line after another and is never cut off. What has begun is said to the end; what has not begun yet makes way for newer words.
export function createVoice(audio, who = 'quiz') {
  let now = [], next = [], low = false; const quiet = (on) => { if (on !== low) { low = on; audio.quiet?.(on); } };
  return {
    get busy() { return now.length > 0 || next.length > 0 || !!audio.talking(who); },
    /** These words belong together. They come after the ones being said, in place of any that were still waiting. */
    say(ids) { ids.forEach((k) => audio.fetchLine(k)); next = [...ids]; },
    /** These come after everything else. */
    add(ids) { ids.forEach((k) => audio.fetchLine(k)); next = [...next, ...ids].slice(-3); },
    tick(over) { if (!audio.talking(who)) { if (!now.length) { now = next; next = []; } if (now.length) audio.say(now.shift(), { who }); } quiet(!over && this.busy); },
    /** The show closes. The line in the air is still finished. */
    end() { now = []; next = []; quiet(false); },
  };
}
/** The longest a moment waits for the host, in seconds. */
export const PATIENCE = 25;
/** Keeps a moment from running out while the host is still speaking. Only the computer that runs the show has a host to wait for. */
export function hold(s, dt) { if (s.heldNo !== s.no) { s.heldNo = s.no; s.held = 0; } const at = (s.game.waits?.(s) ?? 0.02) + dt; if (s.hosting && s.left <= at && s.left > at - 0.2 && s.held < PATIENCE) { s.left = at; s.held += dt; } }
