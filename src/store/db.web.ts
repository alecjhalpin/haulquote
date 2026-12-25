const PREFIX = 'haulworth:';

/** Browser stand-in, used for development and automated screen tests only. */
export const db = {
  get: (key: string): string | null => globalThis.localStorage?.getItem(PREFIX + key) ?? null,
  set: (key: string, value: string): void => globalThis.localStorage?.setItem(PREFIX + key, value),
  remove: (key: string): void => globalThis.localStorage?.removeItem(PREFIX + key),
  keys: (): string[] =>
    Object.keys(globalThis.localStorage ?? {})
      .filter((k) => k.startsWith(PREFIX))
      .map((k) => k.slice(PREFIX.length)),
};
