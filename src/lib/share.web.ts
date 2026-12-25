/** Browser stand-in for screen tests: records what would have been shared. */
type Shared = { kind: string; name?: string; body: string };
const record = (s: Shared) => {
  const g = globalThis as unknown as { __shared?: Shared[] };
  (g.__shared ??= []).push(s);
};
export const sharePdf = async (html: string, name: string) => record({ kind: 'pdf', name, body: html });
export const sendText = async (message: string, phone: string) => record({ kind: 'text', name: phone, body: message });
export const shareFile = async (name: string, contents: string, _mime: string, _uti: string) =>
  record({ kind: 'file', name, body: contents });
export const pickTextFile = async (): Promise<string | null> =>
  (globalThis as unknown as { __pick?: string }).__pick ?? null;
export const openMaps = async (address: string): Promise<unknown> => record({ kind: 'maps', body: address });
export const callPhone = async (phone: string): Promise<unknown> => record({ kind: 'call', body: phone });
export const samplePdf = async (_html: string): Promise<void> => undefined;
