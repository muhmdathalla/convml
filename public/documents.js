import { load } from './load.js';
const wordType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const xml = (s) =>
  s
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const relation = (id, type, target) => `<Relationship Id="r${id}" Type="${rel}/${type}" Target="${target}"/>`;
const relations = (content) =>
  `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${content}</Relationships>`;
function section(w, h, margin) {
  return `<w:sectPr><w:type w:val="nextPage"/><w:pgSz w:w="${Math.round(w * 20)}" w:h="${Math.round(h * 20)}" w:orient="${w > h ? 'landscape' : 'portrait'}"/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
}
function picture(i, w, h) {
  const x = Math.round(w * 12700),
    y = Math.round(h * 12700);
  return `<w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="1" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1">
  <wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH>
  <wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV>
  <wp:extent cx="${x}" cy="${y}"/><wp:wrapNone/><wp:docPr id="${i}" name="Page ${i}"/>
  <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <pic:pic><pic:nvPicPr><pic:cNvPr id="${i}" name="Page ${i}"/><pic:cNvPicPr/></pic:nvPicPr>
  <pic:blipFill><a:blip r:embed="r${i}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
  <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${x}" cy="${y}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>
  </pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing>`;
}
async function sourcePdf(file) {
  const pdfjs = await import('/vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
  return pdfjs.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
    cMapUrl: '/vendor/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/vendor/standard_fonts/',
  }).promise;
}
async function render(page, scale) {
  const v = page.getViewport({ scale: 1 });
  const view = page.getViewport({
    scale: Math.min(scale, Math.sqrt(9000000 / (v.width * v.height)), 6000 / Math.max(v.width, v.height)),
  });
  const c = document.createElement('canvas');
  c.width = Math.ceil(view.width);
  c.height = Math.ceil(view.height);
  await page.render({ canvasContext: c.getContext('2d'), viewport: view }).promise;
  return c;
}
function encode(c, type = 'image/png', quality) {
  return new Promise((resolve, reject) =>
    c.toBlob((blob) => (blob ? resolve(blob) : reject(Error('Page too large to render.'))), type, quality),
  );
}
async function toWord(file, edit, report) {
  const pdf = await sourcePdf(file);
  try {
    const zip = new JSZip();
    zip.file(
      '[Content_Types].xml',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    );
    zip.file('_rels/.rels', relations(relation(1, 'officeDocument', 'word/document.xml')));
    let body = '',
      links = '',
      preview,
      found = false;
    for (let i = 1; i <= pdf.numPages; i++) {
      report('Preparing page ' + i + ' / ' + pdf.numPages);
      const page = await pdf.getPage(i);
      const { width, height } = page.getViewport({ scale: 1 });
      if (Math.max(width, height) > 1584) throw Error('Page exceeds Word’s 22-inch size limit.');
      const sect = section(width, height, edit ? 720 : 0);
      let drawing = '';
      if (edit) {
        const { items } = await page.getTextContent();
        let line = '',
          last;
        const flush = () => {
          if (line.trim()) {
            found = true;
            body += '<w:p><w:r><w:t xml:space="preserve">' + xml(line) + '</w:t></w:r></w:p>';
          }
          line = '';
        };
        for (const item of items) {
          if (!item.str) continue;
          if (last && Math.abs(last.transform[5] - item.transform[5]) > 3) flush();
          if (line && last && item.transform[4] > last.transform[4] + last.width + 2) line += ' ';
          line += item.str;
          last = item;
          if (item.hasEOL) flush();
        }
        flush();
        if (!items.some((t) => t.str?.trim()))
          throw Error('Page ' + i + ' has no text. Use Layout asli for scans.');
      } else {
        const c = await render(page, 2.5);
        if (i === 1) preview = c.toDataURL('image/jpeg', 0.65);
        zip.file('word/media/p' + i + '.png', await encode(c));
        c.width = c.height = 0;
        links += relation(i, 'image', 'media/p' + i + '.png');
        drawing = picture(i, width, height);
      }
      body +=
        '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>' +
        (i < pdf.numPages ? sect : '') +
        '</w:pPr><w:r>' +
        drawing +
        '</w:r></w:p>';
      if (i === pdf.numPages) body += sect;
      page.cleanup();
    }
    if (edit && !found) throw Error('No editable text found.');
    zip.file('word/_rels/document.xml.rels', relations(links));
    zip.file(
      'word/document.xml',
      `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${rel}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}</w:body></w:document>`,
    );
    return { blob: await zip.generateAsync({ type: 'blob', mimeType: wordType }), ext: 'docx', preview };
  } finally {
    await pdf.destroy();
  }
}
const newPdf = async () => {
  await load('pdf-lib.min');
  return PDFLib.PDFDocument.create();
};
const pdfBlob = async (pdf) => new Blob([await pdf.save()], { type: 'application/pdf' });
async function fit(blob, limit, report) {
  if (!limit || blob.size <= limit) return blob;
  const source = await sourcePdf(blob);
  try {
    for (const [scale, quality] of [
      [2, 0.85],
      [1.5, 0.7],
      [1.1, 0.55],
      [0.8, 0.42],
      [0.55, 0.35],
    ]) {
      const doc = await newPdf();
      for (let i = 1; i <= source.numPages; i++) {
        report('Optimizing · ' + i + ' / ' + source.numPages + ' · ' + Math.round(quality * 100) + '%');
        const page = await source.getPage(i);
        const { width, height } = page.getViewport({ scale: 1 });
        const c = await render(page, scale);
        const jpg = await doc.embedJpg(await (await encode(c, 'image/jpeg', quality)).arrayBuffer());
        doc.addPage([width, height]).drawImage(jpg, { width, height });
        c.width = c.height = 0;
        page.cleanup();
      }
      const result = await pdfBlob(doc);
      if (result.size <= limit) return result;
    }
    throw Error('Size target too small. Increase the MB limit to preserve legibility.');
  } finally {
    await source.destroy();
  }
}
async function combine(files, photos, report) {
  const out = await newPdf();
  for (const [i, file] of files.entries()) {
    report('Adding ' + (i + 1) + ' / ' + files.length);
    if (photos) {
      const image = await createImageBitmap(file);
      const c = document.createElement('canvas');
      const scale = Math.min(1, 2400 / Math.max(image.width, image.height));
      c.width = image.width * scale;
      c.height = image.height * scale;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(image, 0, 0, c.width, c.height);
      image.close();
      const pic = await out.embedJpg(await (await encode(c, 'image/jpeg', 0.95)).arrayBuffer());
      c.width = c.height = 0;
      const page = out.addPage(PDFLib.PageSizes.A4);
      const { width: w, height: h } = page.getSize();
      const { width, height } = pic.scaleToFit(w - 48, h - 48);
      page.drawImage(pic, { width, height, x: (w - width) / 2, y: (h - height) / 2 });
    } else {
      const doc = await PDFLib.PDFDocument.load(await file.arrayBuffer());
      for (const page of await out.copyPages(doc, doc.getPageIndices())) out.addPage(page);
    }
  }
  return pdfBlob(out);
}
async function fromWord(file, report) {
  // The preview document cannot execute scripts or fetch external images.
  await load('jszip.min');
  await load('docx-preview.min');
  const { renderWord } = await import('./word.js');
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-same-origin';
  frame.style.cssText = 'position:fixed;left:-20000px;top:0;width:1400px;height:1100px;border:0';
  frame.title = 'Word preview renderer';
  try {
    await new Promise((resolve) => {
      frame.onload = resolve;
      frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data: blob:; img-src data: blob:; frame-src 'self' about:; base-uri 'none'"><body><main></main>`;
      document.body.append(frame);
    });
    const pages = await renderWord(file, frame.contentDocument, report);
    const doc = await newPdf();
    for (const { width, height, bytes } of pages) {
      const png = await doc.embedPng(bytes);
      doc.addPage([width, height]).drawImage(png, { width, height });
    }
    const blob = await pdfBlob(doc);
    return {
      blob,
      ext: 'pdf',
      note: pages.length + ' page(s) · Visual PDF. Verify all pages before submitting.',
    };
  } finally {
    frame.remove();
  }
}
export async function prepare(files, { task, edit, base, limit }, report) {
  report('Preparing…');
  if (['word', 'pdf', 'compress'].includes(task) && files.length !== 1)
    throw Error('Choose one file for this task.');
  if (
    ['word', 'merge', 'compress'].includes(task) &&
    files.some((f) => !f.name.toLowerCase().endsWith('.pdf'))
  )
    throw Error('Choose PDF files only.');
  if (task === 'pdf') {
    if (!/\.docx$/i.test(files[0].name))
      throw Error('Choose a .docx file. Save legacy .doc files as DOCX first.');
    const result = await fromWord(files[0], report);
    const pdf = await sourcePdf(result.blob);
    try {
      const c = await render(await pdf.getPage(1), 1);
      result.preview = c.toDataURL();
      c.width = c.height = 0;
    } finally {
      await pdf.destroy();
    }
    return result;
  }
  if (['word', 'zip', 'rename'].includes(task)) {
    await load('jszip.min');
    if (task === 'word') return toWord(files[0], edit, report);
    const archive = new JSZip();
    files.forEach((file, i) => {
      const suffix = file.name.match(/\.[^.]+$/)?.[0] || '';
      const n = String(i + 1).padStart(2, '0');
      let name = task === 'rename' ? base + '-' + n + suffix : file.name;
      name = name.replace(/[\\/]/g, '_');
      while (archive.file(name)) name = n + '-' + name;
      archive.file(name, file);
    });
    return { blob: await archive.generateAsync({ type: 'blob' }), ext: 'zip' };
  }
  const raw = task === 'compress' ? files[0] : await combine(files, task === 'photos', report);
  const blob = await fit(raw, limit, report);
  return {
    blob,
    ext: 'pdf',
    note: blob === raw && task === 'compress' ? 'Already within the limit. Original kept.' : null,
  };
}
