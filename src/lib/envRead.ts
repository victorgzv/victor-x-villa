/** Safe env read for Astro + plain Node test runners (import.meta.env may be missing). */
export function readEnv(name: string): string | undefined {
  const fromProcess =
    typeof process !== 'undefined' ? process.env[name] : undefined;
  let fromMeta: string | undefined;
  try {
    const meta = import.meta as ImportMeta & {
      env?: Record<string, string | undefined>;
    };
    fromMeta = meta.env?.[name];
  } catch {
    fromMeta = undefined;
  }
  const value = fromProcess ?? fromMeta;
  return value && String(value).trim() !== '' ? String(value).trim() : undefined;
}
