export async function renderWord(file, document, report) {
  const root = document.querySelector('main');

  const zip = await JSZip.loadAsync(file);
  const xml = await zip.file('word/document.xml').async('string');
  // Layout-mode exports consist exclusively of full-sheet PNGs with OOXML page extents.
  const drawings = [...xml.matchAll(/<wp:extent cx="(\d+)" cy="(\d+)"\/>/g)];
  const pages = [];
  if (
    drawings.length &&
    !/<w:t[\s>]/.test(xml) &&
    drawings.every((_, i) => zip.file('word/media/p' + (i + 1) + '.png')) &&
    xml.includes('<wp:docPr id="1" name="Page 1"/>')
  ) {
    for (const [i, [, w, h]] of drawings.entries()) {
      const bytes = await zip.file('word/media/p' + (i + 1) + '.png').async('arraybuffer');
      pages.push({ width: Number(w) / 12700, height: Number(h) / 12700, bytes });
    }
  } else {
    await docx.renderAsync(file, root, null, {
      useBase64URL: true,
      ignoreLastRenderedPageBreak: false,
      renderAltChunks: false,
    });
    await document.fonts.ready;
    await Promise.all([...root.querySelectorAll('img')].map((img) => img.decode()));
    const sheets = [...root.querySelectorAll('section.docx')];
    for (const sheet of sheets) {
      const desired = parseFloat(getComputedStyle(sheet).minHeight) || 1122.52;
      if (!sheet.style.width) sheet.style.width = '210mm';
      if (!sheet.style.minHeight) sheet.style.minHeight = '297mm';
      const width = sheet.getBoundingClientRect().width;
      if (width < 1 || desired < 1) throw Error('Invalid page size.');
      // Move whole paragraphs and tables, never cut a line in half.
      if (sheet.offsetHeight > desired + 3) {
        const article = sheet.querySelector('article');
        if (!article || article.children.length < 2)
          throw Error('Oversized element. Use Word’s Export to PDF.');
        const next = sheet.cloneNode(true);
        const continuation = next.querySelector('article');
        if (next.querySelectorAll('article').length !== 1)
          throw Error('Complex section overflow. Use Word’s Export to PDF.');
        continuation.replaceChildren();
        while (sheet.offsetHeight > desired + 3 && article.children.length > 1)
          continuation.prepend(article.lastElementChild);
        if (sheet.offsetHeight > desired + 3)
          throw Error('Table or paragraph exceeds the page. Export from Word for accurate pagination.');
        sheet.after(next);
        sheets.splice(sheets.indexOf(sheet) + 1, 0, next);
      }
      report('Rendering page ' + (pages.length + 1) + ' / ' + sheets.length);
      const serializer = new XMLSerializer();
      const css = [...root.querySelectorAll('style')].map((s) => serializer.serializeToString(s)).join('');
      const clone = sheet.cloneNode(true);
      clone.style.cssText += ';margin:0;box-shadow:none';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${desired}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${css}<div class="docx-wrapper" style="padding:0;background:white;display:block">${serializer.serializeToString(clone)}</div></div></foreignObject></svg>`;
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      const canvas = document.createElement('canvas');
      const scale = Math.min(2.5, Math.sqrt(8e6 / (desired * width)));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(desired * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
      canvas.width = canvas.height = 0;
      pages.push({ width: width * 0.75, height: desired * 0.75, bytes: await blob.arrayBuffer() });
    }
  }
  if (!pages.length) throw Error('Could not find any pages.');
  return pages;
}
