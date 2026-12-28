import type { GameState } from "./types";

function clonePlainValue<T>(value: T): T {
  if (value === null || typeof value !== "object") {
    return value;
  }

  if (Array.isArray(value)) {
    const copy = new Array<unknown>(value.length);
    for (let index = 0; index < value.length; index += 1) {
      copy[index] = clonePlainValue(value[index]);
    }
    return copy as unknown as T;
  }

  const source = value as Record<string, unknown>;
  const copy: Record<string, unknown> = {};
  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      copy[key] = clonePlainValue(source[key]);
    }
  }
  return copy as T;
}

/**
 * Game state only contains serializable data. A single clone boundary keeps
 * action, event and month settlement paths in sync as the save schema grows.
 */
export function cloneGameState(state: GameState): GameState {
  return clonePlainValue(state);
}
