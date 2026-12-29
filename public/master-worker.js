import { master, analyze, wav } from './master.js';
const notify = (progress) => postMessage({ progress });
onmessage = async ({ data: { action, channels, settings } }) => {
  try {
    if (action === 'split') {
      const ort = await import('./vendor/ort.wasm.min.mjs');
      const { DemucsProcessor, CONSTANTS } = await import('./vendor/demucs/index.js');
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = location.origin + '/vendor/';
      const processor = new DemucsProcessor({
        ort,
        sessionOptions: { executionProviders: ['wasm'] },
        onDownloadProgress: (n, size) => notify('Downloading Demucs · ' + Math.round((n / size) * 100) + '%'),
        onProgress: ({ currentSegment }) =>
          notify(
            'Separating · ' +
              Math.min(
                100,
                Math.round((currentSegment / Math.ceil(channels[0].length / (343980 * 0.75))) * 100),
              ) +
              '%',
          ),
      });
      notify('Loading Demucs · this may take several minutes');
      await processor.loadModel(CONSTANTS.DEFAULT_MODEL_URL);
      notify('Separating vocals and instruments…');
      const stems = await processor.separate(...channels);
      postMessage(
        { stems },
        Object.values(stems).flatMap((s) => [s.left.buffer, s.right.buffer]),
      );
    } else if (action === 'wav') {
      const bytes = wav(channels);
      postMessage({ bytes }, [bytes]);
    } else {
      if (action === 'render') {
        if (settings.parts) {
          const { arrange } = await import('./arrange.js');
          const backing = arrange(settings.parts, settings.style, notify);
          for (let c = 0; c < 2; c++)
            for (let i = 0; i < channels[c].length; i++)
              channels[c][i] += (backing[c][i] * settings.harmony) / 75;
          settings.harmony = 0;
        }
        master(channels, settings, notify);
      }
      postMessage(
        { channels, stats: analyze(channels) },
        channels.map((x) => x.buffer),
      );
    }
  } catch (e) {
    postMessage({ error: e.message });
  }
};
