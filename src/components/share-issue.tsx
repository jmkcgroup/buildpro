"use client";

import { useState } from "react";
import { Download, Share2 } from "lucide-react";
import { loadPhoto, type PhotoProof } from "@/components/camera-proof";

// Share / download one issue (details + photos) as PDF, Word or image. Everything is built in the browser.
export type ShareData = {
  id: string; title: string;
  fields: [string, string | undefined][];
  history?: string[];
  photos: { label: string; proof?: PhotoProof }[];
};
type Pic = { label: string; caption: string[]; url: string; img: HTMLImageElement };
type Report = { heading: string; lines: string[]; history: string[]; pics: Pic[] };

async function buildReport(d: ShareData): Promise<Report> {
  const pics: Pic[] = [];
  for (const { label, proof } of d.photos) {
    if (!proof) continue;
    const url = await loadPhoto(proof.src);
    if (!url) throw new Error("photo missing"); // never share a report with a photo silently left out
    const img = new Image();
    img.src = url;
    await img.decode();
    pics.push({
      label, url, img,
      caption: [
        proof.at ? new Date(proof.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "medium" }) : "",
        ...(proof.lat === undefined || proof.lng === undefined ? [] : [
          `Location: ${proof.lat.toFixed(6)}, ${proof.lng.toFixed(6)}${proof.accuracy === undefined ? "" : ` (±${Math.round(proof.accuracy)} m)`}`,
          `https://www.google.com/maps?q=${proof.lat},${proof.lng}`,
        ]),
      ].filter(Boolean),
    });
  }
  return {
    heading: `${d.id} - ${d.title}`,
    lines: d.fields.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    history: d.history ?? [],
    pics,
  };
}

// ---------- Canvas (used for image and PDF) ----------
const W = 1000, PAD = 40, PAGE_H = 1414;
type Block = { h: number; draw: (g: CanvasRenderingContext2D, y: number) => void };

function layout(r: Report): Block[] {
  const measure = document.createElement("canvas").getContext("2d")!;
  const blocks: Block[] = [];
  const text = (value: string, size = 22, bold = false) => {
    const font = `${bold ? "bold " : ""}${size}px sans-serif`;
    measure.font = font;
    const rows: string[] = [];
    for (const para of value.split("\n")) {
      let row = "";
      for (const word of para.split(" ")) {
        const next = row ? `${row} ${word}` : word;
        if (measure.measureText(next).width <= W - 2 * PAD) { row = next; continue; }
        if (row) rows.push(row);
        row = word;
        while (measure.measureText(row).width > W - 2 * PAD) { // a single very long word
          let n = row.length - 1;
          while (n > 1 && measure.measureText(row.slice(0, n)).width > W - 2 * PAD) n--;
          rows.push(row.slice(0, n));
          row = row.slice(n);
        }
      }
      rows.push(row);
    }
    for (const row of rows) blocks.push({ h: size * 1.5, draw: (g, y) => { g.font = font; g.fillStyle = "#111"; g.fillText(row, PAD, y + size); } });
  };
  const gap = (h: number) => blocks.push({ h, draw: () => {} });

  text(r.heading, 32, true);
  gap(12);
  r.lines.forEach((l) => text(l));
  for (const p of r.pics) {
    gap(24);
    text(p.label, 24, true);
    const scale = Math.min((W - 2 * PAD) / p.img.width, 900 / p.img.height);
    const w = p.img.width * scale, h = p.img.height * scale;
    blocks.push({ h: h + 8, draw: (g, y) => g.drawImage(p.img, PAD, y, w, h) });
    p.caption.forEach((c) => text(c, 18));
  }
  if (r.history.length) {
    gap(24);
    text("History", 24, true);
    r.history.forEach((h) => text(`• ${h}`, 20));
  }
  return blocks;
}

function paint(blocks: Block[], height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, W, height);
  let y = PAD;
  for (const b of blocks) { b.draw(g, y); y += b.h; }
  return canvas;
}

const toBytes = (dataUrl: string) => Uint8Array.from(atob(dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
const utf8 = (s: string) => new TextEncoder().encode(s);

function makeImage(r: Report): Blob {
  const blocks = layout(r);
  const height = Math.ceil(blocks.reduce((n, b) => n + b.h, 2 * PAD));
  return new Blob([toBytes(paint(blocks, height).toDataURL("image/jpeg", 0.9))], { type: "image/jpeg" });
}

// ---------- PDF: each A4 page is one JPEG ----------
function makePdf(r: Report): Blob {
  const pages: Block[][] = [[]];
  let used = 2 * PAD;
  for (const b of layout(r)) {
    if (used + b.h > PAGE_H && pages[pages.length - 1].length) { pages.push([]); used = 2 * PAD; }
    pages[pages.length - 1].push(b);
    used += b.h;
  }
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let size = 0;
  const push = (x: string | Uint8Array<ArrayBuffer>) => { const b = typeof x === "string" ? utf8(x) : x; parts.push(b); size += b.length; };
  const object = (n: number, dict: string, stream?: Uint8Array<ArrayBuffer>) => {
    offsets[n] = size;
    push(`${n} 0 obj\n${dict}\n`);
    if (stream) { push("stream\n"); push(stream); push("\nendstream\n"); }
    push("endobj\n");
  };
  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  pages.forEach((blocks, i) => {
    const n = 3 + i * 3;
    const jpg = toBytes(paint(blocks, PAGE_H).toDataURL("image/jpeg", 0.9));
    const content = utf8("q 595 0 0 842 0 0 cm /Im Do Q");
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    object(n + 1, `<< /Length ${content.length} >>`, content);
    object(n + 2, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${PAGE_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  });
  const xref = size;
  const count = 3 + pages.length * 3;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let n = 1; n < count; n++) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

// ---------- Word (.docx = zip of XML files, stored without compression) ----------
function crc32(data: Uint8Array) {
  let c = ~0;
  for (const byte of data) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function zip(files: [string, Uint8Array<ArrayBuffer>][], type: string) {
  const local: Uint8Array<ArrayBuffer>[] = [], central: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0, centralSize = 0;
  // each field: [value, number of bytes], little endian
  const record = (fields: [number, 2 | 4][]) => {
    const out = new Uint8Array(fields.reduce((n, f) => n + f[1], 0));
    const view = new DataView(out.buffer);
    let at = 0;
    for (const [v, len] of fields) { if (len === 2) view.setUint16(at, v, true); else view.setUint32(at, v, true); at += len; }
    return out;
  };
  for (const [name, data] of files) {
    const n = utf8(name);
    const common: [number, 2 | 4][] = [[20, 2], [0, 2], [0, 2], [0, 2], [0x21, 2], [crc32(data), 4], [data.length, 4], [data.length, 4], [n.length, 2], [0, 2]];
    const head = record([[0x04034b50, 4], ...common]);
    const entry = record([[0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]);
    local.push(head, n, data);
    central.push(entry, n);
    offset += head.length + n.length + data.length;
    centralSize += entry.length + n.length;
  }
  const end = record([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [centralSize, 4], [offset, 4], [0, 2]]);
  return new Blob([...local, ...central, end], { type });
}

const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const para = (text: string, size = 22, bold = false) =>
  text.split("\n").map((t) => `<w:p><w:r><w:rPr>${bold ? "<w:b/>" : ""}<w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${xml(t)}</w:t></w:r></w:p>`).join("");

function picture(p: Pic, n: number) {
  const EMU = 9525; // per pixel
  const scale = Math.min(1, 560 / p.img.width, 700 / p.img.height);
  const cx = Math.round(p.img.width * scale * EMU), cy = Math.round(p.img.height * scale * EMU);
  return `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Photo ${n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="photo${n}.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

function makeDocx(r: Report): Blob {
  const NS = "http://schemas.openxmlformats.org";
  const body = [
    para(r.heading, 32, true),
    ...r.lines.map((l) => para(l)),
    ...r.pics.map((p, i) => para("") + para(p.label, 26, true) + picture(p, i + 1) + p.caption.map((c) => para(c, 18)).join("")),
    ...(r.history.length ? [para(""), para("History", 26, true), ...r.history.map((h) => para(`• ${h}`, 20))] : []),
  ].join("");
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return zip([
    ["[Content_Types].xml", utf8(`${head}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`)],
    ["_rels/.rels", utf8(`${head}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`)],
    ["word/document.xml", utf8(`${head}<w:document xmlns:w="${NS}/wordprocessingml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships" xmlns:wp="${NS}/drawingml/2006/wordprocessingDrawing" xmlns:a="${NS}/drawingml/2006/main" xmlns:pic="${NS}/drawingml/2006/picture"><w:body>${body}</w:body></w:document>`)],
    ["word/_rels/document.xml.rels", utf8(`${head}<Relationships xmlns="${NS}/package/2006/relationships">${r.pics.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}/officeDocument/2006/relationships/image" Target="media/photo${i + 1}.jpg"/>`).join("")}</Relationships>`)],
    ...r.pics.map((p, i): [string, Uint8Array<ArrayBuffer>] => [`word/media/photo${i + 1}.jpg`, toBytes(p.url)]),
  ], "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
}

// ---------- UI ----------
const formats = [
  { label: "PDF", ext: "pdf", make: makePdf },
  { label: "Word", ext: "docx", make: makeDocx },
  { label: "Image", ext: "jpg", make: makeImage },
];

function download(file: File) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export function ShareIssue({ data }: { data: ShareData }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function run(format: (typeof formats)[number], share: boolean) {
    setBusy(true);
    setNote("");
    try {
      const blob = format.make(await buildReport(data));
      const file = new File([blob], `${data.id}.${format.ext}`, { type: blob.type });
      if (share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `${data.id} - ${data.title}` });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return; // user closed the share sheet
        }
      }
      download(file);
      if (share) setNote(`Direct sharing of ${format.label} is not supported here, so it was downloaded. Attach it in WhatsApp / email.`);
    } catch {
      setNote("Could not create the file. A photo of this issue may be missing on this device.");
    } finally {
      setBusy(false);
    }
  }

  const btn = "inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs hover:bg-surface-muted disabled:opacity-50";
  return (
    <div className="space-y-2">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary-soft">
        <Share2 size={15} /> Share issue
      </button>
      {open && (
        <ul className="space-y-1.5 rounded-lg border border-border p-2">
          {formats.map((f) => (
            <li key={f.ext} className="flex items-center gap-2 text-sm">
              <span className="flex-1 font-medium">{f.label}</span>
              <button type="button" disabled={busy} onClick={() => run(f, true)} className={btn}><Share2 size={12} /> Share</button>
              <button type="button" disabled={busy} onClick={() => run(f, false)} className={btn}><Download size={12} /> Download</button>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}
