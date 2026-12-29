export function interpret(input) {
  const q = input.toLowerCase();
  const limit = q.match(/(\d+(?:[.,]\d+)?)\s*mb/);
  const size = limit ? Number(limit[1].replace(',', '.')) : undefined;
  const link = input.match(/https?:\/\/[^\s]+/i)?.[0];
  let task;
  if (/kirim|transfer|airdrop|share|pair device/.test(q)) task = 'transfer';
  else if (link) task = 'extractor';
  else if (/remaster|studio|vokal|vocal|reverb|stem separation/.test(q)) task = 'studio';
  else if (/stiker|sticker|doksli/.test(q)) task = 'doksli';
  else if (/draft|hero|counter|mlbb|musuh/.test(q)) task = 'ml';
  else if (/rename|ganti nama|rapi.*nama/.test(q)) task = 'rename';
  else if (/zip|arsip/.test(q)) task = 'zip';
  else if (/foto|photo|gambar|jpe?g|png|image/.test(q)) task = 'photos';
  else if (/word.*pdf|docx?.*pdf/.test(q)) task = 'pdf';
  else if (/pdf.*(word|doc)|editable/.test(q)) task = 'word';
  else if (/gabung|merge|satukan|combine/.test(q)) task = 'merge';
  else if (/kompres|compress|perkecil|kecilin|kecilkan/.test(q) || limit) task = 'compress';
  else if (/download|unduh|extract/.test(q)) task = 'extractor';
  return { task, size, link, edit: /edit|ubah teks/.test(q) };
}
