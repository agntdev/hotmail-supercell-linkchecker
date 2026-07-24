// The single clock seam for timestamps used by the bot. Tests may replace it
// without depending on the wall clock; production uses the current UTC time.
export type Clock = () => Date;

let activeClock: Clock = () => new Date();

export function now(): Date {
  return activeClock();
}

export function setClockForTests(clock: Clock): () => void {
  const previous = activeClock;
  activeClock = clock;
  return () => {
    activeClock = previous;
  };
}
