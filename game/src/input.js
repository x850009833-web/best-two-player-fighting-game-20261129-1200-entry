// Keyboard input: two players share one keyboard. Player 1 plays on the
// left hand (A/D/W/S + F/G/H), Player 2 on the arrows + K/L/;. The module
// only tracks which keys are held; the match turns edges into attacks.

import { INPUT } from './config.js';

const KEY_TO_BITS = [
  ['KeyA', 0, INPUT.LEFT],
  ['KeyD', 0, INPUT.RIGHT],
  ['KeyW', 0, INPUT.JUMP],
  ['KeyS', 0, INPUT.BLOCK],
  ['KeyF', 0, INPUT.JAB],
  ['KeyG', 0, INPUT.KICK],
  ['KeyH', 0, INPUT.SPECIAL],
  ['ArrowLeft', 1, INPUT.LEFT],
  ['ArrowRight', 1, INPUT.RIGHT],
  ['ArrowUp', 1, INPUT.JUMP],
  ['ArrowDown', 1, INPUT.BLOCK],
  ['KeyK', 1, INPUT.JAB],
  ['KeyL', 1, INPUT.KICK],
  ['Semicolon', 1, INPUT.SPECIAL],
];

export function createInput() {
  const held = new Set();
  const bits = [0, 0];
  // Edges latched between steps: a tap shorter than one frame (a quick
  // key press, or a test's keyboard.press) must still reach the match,
  // which triggers attacks on the button's rising edge.
  const edges = [0, 0];
  const mapping = new Map(KEY_TO_BITS.map(([code, player, bit]) => [code, [player, bit]]));

  function recompute() {
    bits[0] = 0;
    bits[1] = 0;
    for (const code of held) {
      const entry = mapping.get(code);
      if (entry) bits[entry[0]] |= entry[1];
    }
  }

  return {
    bits,
    keyDown(code) {
      if (!mapping.has(code)) return false;
      const [player, bit] = mapping.get(code);
      held.add(code);
      edges[player] |= bit;
      recompute();
      return true;
    },
    keyUp(code) {
      held.delete(code);
      recompute();
    },
    /** The latched rising edges since the last call; clears them. */
    takeEdges() {
      const taken = [edges[0], edges[1]];
      edges[0] = 0;
      edges[1] = 0;
      return taken;
    },
    clear() {
      held.clear();
      edges[0] = 0;
      edges[1] = 0;
      recompute();
    },
  };
}
