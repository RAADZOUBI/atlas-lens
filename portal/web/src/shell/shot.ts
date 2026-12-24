// A drawn piece as a real file: a PNG in full size, a PDF of its pages, or one folder (.zip) of all of them.
// It is made in the browser from what stands on the screen, so it costs nothing and nothing is sent anywhere.

type El = HTMLElement;
const seen = new Map<string, Promise<string>>();
const data = (url: string): Promise<string> => {
  if (!seen.has(url))
    seen.set(
      url,
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(url);
          return r.blob();
        })
        .then(
          (b) =>
            new Promise<string>((ok, no) => {
              const f = new FileReader();
              f.onload = () => ok(String(f.result));
              f.onerror = no;
              f.readAsDataURL(b);
            }),
        ),
    );
  return seen.get(url) as Promise<string>;
};
async function inlineUrls(css: string): Promise<string> {
  const urls = [...new Set([...css.matchAll(/url\(["']?(\/[^"')]+)["']?\)/g)].map((m) => m[1]))];
  const got = new Map<string, string>();
  await Promise.all(urls.map((u) => data(u).then((d) => got.set(u, d), () => {})));
  return css.replace(/url\(["']?(\/[^"')]+)["']?\)/g, (m, u) => (got.has(u) ? `url("${got.get(u)}")` : m));
}
let fonts: Promise<string> | null = null;
const fontCss = () =>
  (fonts ??= fetch('/fonts/fonts.css')
    .then((r) => r.text())
    .then((t) => {
      // Only the modern file of each face, and only the faces the pieces use.
      const faces = (t.match(/@font-face\s*\{[^}]*\}/g) ?? []).filter((f) => /Unbounded|Inter|IBM Plex Sans|JetBrains/.test(f));
      return inlineUrls(faces.map((f) => f.replace(/,\s*url\([^)]*\.woff["']?\)\s*format\([^)]*\)/g, '')).join('\n'));
    }));

export async function shoot(root: ShadowRoot, el: El, width: number, type: 'image/png' | 'image/jpeg' = 'image/png'): Promise<{ blob: Blob; w: number; h: number }> {
  // The piece is drawn small with zoom; its own size is what counts.
  const cs = getComputedStyle(el);
  const w = parseFloat(el.style.width) || parseFloat(cs.width) || el.offsetWidth;
  const h = parseFloat(el.style.height) || parseFloat(cs.height) || el.offsetHeight;
  const css = [...root.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n').replace(/:host\b/g, '.host');
  const copy = el.cloneNode(true) as El;
  copy.style.position = 'relative';
  copy.style.left = copy.style.top = '0';
  copy.style.margin = '0';
  copy.style.transform = 'none';
  copy.style.scale = '';
  copy.style.opacity = '1';
  copy.style.width = w + 'px';
  await Promise.all(
    [...copy.querySelectorAll('img'), ...(copy instanceof HTMLImageElement ? [copy] : [])].map(async (i) => {
      const u = i.getAttribute('src');
      if (u?.startsWith('/')) i.setAttribute('src', await data(u).catch(() => ''));
      i.removeAttribute('loading');
    }),
  );
  for (const x of [copy, ...copy.querySelectorAll<El>('[style*="url("]')]) if (/url\(/.test(x.getAttribute('style') ?? '')) x.setAttribute('style', await inlineUrls(x.getAttribute('style') as string));
  // The same names around it, so the same rules apply.
  let wrap: El = copy;
  for (let p = el.parentElement; p; p = p.parentElement) {
    const d = document.createElement('div');
    d.className = p.className;
    d.setAttribute('data-theme', 'real');
    d.style.cssText = 'all:unset;display:block;' + [...p.style].filter((k) => k.startsWith('--')).map((k) => `${k}:${p.style.getPropertyValue(k)}`).join(';');
    d.append(wrap);
    wrap = d;
  }
  const host = document.createElement('div');
  host.className = 'host';
  host.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  const st = document.createElement('style');
  st.textContent = (await fontCss()) + '\n' + (await inlineUrls(css)) + '\n.host{width:' + w + 'px;height:' + h + 'px;overflow:hidden;position:relative}';
  host.append(st, wrap);
  const xml = new XMLSerializer().serializeToString(host);
  const k = width / w;
  const W = Math.round(width);
  const H = Math.round(h * k);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}"><foreignObject width="${w}" height="${h}">${xml}</foreignObject></svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  await new Promise((r) => setTimeout(r, 60));
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, W, H);
  g.drawImage(img, 0, 0, W, H);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.92));
  if (!blob) throw new Error('no picture');
  return { blob, w: W, h: H };
}

export function give(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
const bytes = async (b: Blob | string) => new Uint8Array(await (typeof b === 'string' ? new Blob([b]) : b).arrayBuffer());

// A folder: stored, not squeezed (pictures are squeezed already).
const crcT = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc = (b: Uint8Array) => {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
export async function zip(files: { name: string; body: Blob | string }[]): Promise<Blob> {
  const out: Uint8Array[] = [];
  const dir: Uint8Array[] = [];
  let at = 0;
  const head = (sig: number, extra: number[]) => {
    const n = extra.length;
    const v = new DataView(new ArrayBuffer(4 + n * 2));
    v.setUint32(0, sig, true);
    extra.forEach((x, i) => v.setUint16(4 + i * 2, x, true));
    return new Uint8Array(v.buffer);
  };
  const lo = (n: number) => [n & 0xffff, (n >>> 16) & 0xffff];
  for (const f of files) {
    const name = new TextEncoder().encode(f.name);
    const b = await bytes(f.body);
    const c = crc(b);
    const same = [0x0800, 0, 0, 0x5d93, ...lo(c), ...lo(b.length), ...lo(b.length), name.length, 0];
    const h = head(0x04034b50, [20, ...same]);
    out.push(h, name, b);
    dir.push(head(0x02014b50, [20, 20, ...same, 0, 0, 0, ...lo(0), ...lo(at)]), name);
    at += h.length + name.length + b.length;
  }
  const size = dir.reduce((a, b) => a + b.length, 0);
  return new Blob([...out, ...dir, head(0x06054b50, [0, 0, files.length, files.length, ...lo(size), ...lo(at), 0])] as BlobPart[], { type: 'application/zip' });
}

// A PDF whose pages are these pictures.
export async function pdf(pages: { blob: Blob; w: number; h: number }[]): Promise<Blob> {
  const parts: Uint8Array[] = [];
  const pos: number[] = [];
  let at = 0;
  const put = (x: string | Uint8Array) => {
    const b = typeof x === 'string' ? new TextEncoder().encode(x) : x;
    parts.push(b);
    at += b.length;
  };
  const obj = (n: number, body: string, stream?: Uint8Array) => {
    pos[n] = at;
    put(`${n} 0 obj\n${body}\n`);
    if (stream) {
      put('stream\n');
      put(stream);
      put('\nendstream\n');
    }
    put('endobj\n');
  };
  put('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const n = 3 + i * 3;
    const W = 595;
    const H = Math.round((p.h / p.w) * W);
    const draw = `q ${W} 0 0 ${H} 0 0 cm /P Do Q`;
    const jpg = await bytes(p.blob);
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /P ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
    obj(n + 2, `<< /Length ${draw.length} >>`, new TextEncoder().encode(draw));
  }
  const x = at;
  const count = 3 + pages.length * 3;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, i) => String(pos[i + 1]).padStart(10, '0') + ' 00000 n ').join('\n')}\ntrailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}
