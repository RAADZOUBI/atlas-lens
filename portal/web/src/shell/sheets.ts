// The style sheets a buyer's page is drawn with, read once.
const sheets = new Map<string, Promise<string>>();
const getSheet = (url: string): Promise<string> => {
  if (!sheets.has(url))
    sheets.set(
      url,
      fetch(url).then((r) => {
        if (!r.ok) throw new Error('A style sheet did not load.');
        return r.text();
      }).catch((e) => { sheets.delete(url); throw e; }),
    );
  return sheets.get(url) as Promise<string>;
};
export const cssFor = async (list: string[], own = '', skin: string[] = []): Promise<string> => {
  const parts = await Promise.all([...list.map((s) => getSheet('/sheets/' + s)), ...skin.map((s) => getSheet('/skins/' + s))]);
  return [...parts.slice(0, list.length), own, ...parts.slice(list.length)].join('\n');
};
