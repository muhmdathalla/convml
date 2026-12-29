onmessage = async ({ data: { bytes, format } }) => {
  try {
    importScripts('/vendor/ffmpeg-core.js');
    const wasmURL = location.origin + '/vendor/ffmpeg-core.wasm';
    const ff = await createFFmpegCore({ mainScriptUrlOrBlob: 'core#' + btoa(JSON.stringify({ wasmURL })) });
    ff.FS.writeFile('source.wav', new Uint8Array(bytes));
    const path = 'audio.' + format;
    const codec =
      format === 'mp3' ? ['-c:a', 'libmp3lame', '-b:a', '320k'] : ['-c:a', 'flac', '-sample_fmt', 's32'];
    if (ff.exec('-i', 'source.wav', ...codec, path) !== 0) throw Error('Encoding failed. Try WAV.');
    const result = ff.FS.readFile(path);
    postMessage({ bytes: result.buffer }, [result.buffer]);
  } catch (e) {
    postMessage({ error: e.message });
  }
};
