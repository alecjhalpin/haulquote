export const notify = (title: string, message?: string): void => globalThis.alert?.(`${title}\n${message ?? ''}`);
export const confirm = async (title: string, message: string, _action: string, _destructive = false): Promise<boolean> =>
  globalThis.confirm?.(`${title}\n${message}`) ?? false;
export const choose = async <T extends string>(
  title: string,
  options: { value: T; label: string }[],
): Promise<T | null> => {
  const answer = globalThis.prompt?.(`${title}: ${options.map((o) => o.label).join(' / ')}`, options[0]?.label);
  return options.find((o) => o.label === answer)?.value ?? null;
};
export const errorText = (e: unknown): string => (e instanceof Error ? e.message : 'Something went wrong.');
