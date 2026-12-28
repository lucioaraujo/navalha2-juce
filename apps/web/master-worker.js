const decode = new TextDecoder('utf-8', { fatal: true });
let instancePromise;

async function loadMasterModule() {
  if (!instancePromise) {
    instancePromise = (async () => {
      const response = await fetch('./navalha-master.wasm');
      if (!response.ok) throw new Error('O motor TRACK MASTER não pôde ser carregado.');
      let memory;
      const wasi = {
        fd_close: () => 0,
        environ_sizes_get: (countPointer, sizePointer) => {
          const view = new DataView(memory.buffer);
          view.setUint32(countPointer, 0, true);
          view.setUint32(sizePointer, 0, true);
          return 0;
        },
        environ_get: () => 0
      };
      const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {
        env: { emscripten_notify_memory_growth() {} },
        wasi_snapshot_preview1: wasi
      });
      memory = instance.exports.memory;
      instance.exports._initialize();
      return instance.exports;
    })();
  }
  return instancePromise;
}

function masterError(api) {
  return decode.decode(new Uint8Array(api.memory.buffer, api.nm_error(), api.nm_error_size()));
}

function rewriteTakeMetadata(api, data) {
  const source = data.rewrite.audio instanceof Uint8Array
    ? data.rewrite.audio : new Uint8Array(data.rewrite.audio);
  const encoder = new TextEncoder();
  const fields = ['title', 'artist', 'project', 'year', 'comment']
    .map(name => encoder.encode(String(data.rewrite.metadata?.[name] ?? '').replaceAll('\0', ' ')));
  if (!api.nm_rewrite_begin(source.length, ...fields.map(field => field.length)))
    throw new Error(masterError(api));
  new Uint8Array(api.memory.buffer, api.nm_rewrite_input(), source.length).set(source);
  fields.forEach((field, index) => {
    if (field.length)
      new Uint8Array(api.memory.buffer, api.nm_rewrite_metadata_input(index), field.length).set(field);
  });
  if (!api.nm_rewrite_metadata()) throw new Error(masterError(api));
  const output = new Uint8Array(
    api.memory.buffer, api.nm_rewrite_output(), api.nm_rewrite_output_size()).slice();
  self.postMessage({ id: data.id, rewritten: output.buffer,
    audioBytes: api.nm_rewrite_audio_bytes(),
    infoListsRemoved: api.nm_rewrite_lists_removed(),
    infoListWritten: Boolean(api.nm_rewrite_list_written()) }, [output.buffer]);
}

self.onmessage = async ({ data }) => {
  try {
    const api = await loadMasterModule();
    if (data.rewrite) {
      rewriteTakeMetadata(api, data);
      return;
    }
    const left = data.left instanceof Float32Array
      ? data.left : new Float32Array(data.left);
    const right = data.right instanceof Float32Array
      ? data.right : new Float32Array(data.right);
    if (left.length !== right.length || !left.length
        || left.length > api.nm_max_frames())
      throw new Error('TRACK MASTER exige áudio estéreo dentro do limite web.');
    if (!api.nm_begin(data.sampleRate, left.length)) throw new Error('Fonte TRACK MASTER inválida.');
    new Float32Array(api.memory.buffer, api.nm_input_left(), left.length).set(left);
    new Float32Array(api.memory.buffer, api.nm_input_right(), right.length).set(right);
    const success = data.mode === 'analyze'
      ? api.nm_analyze() : api.nm_render(...data.parameters);
    if (!success) {
      throw new Error(masterError(api));
    }
    const metrics = Array.from({ length: 18 }, (_, index) => api.nm_metric(index));
    if (data.mode === 'analyze') {
      self.postMessage({ id: data.id, metrics });
      return;
    }
    const frames = api.nm_frames();
    const masteredLeft = new Float32Array(
      api.memory.buffer, api.nm_output_left(), frames).slice();
    const masteredRight = new Float32Array(
      api.memory.buffer, api.nm_output_right(), frames).slice();
    self.postMessage({ id: data.id, left: masteredLeft, right: masteredRight, metrics },
      [masteredLeft.buffer, masteredRight.buffer]);
  } catch (error) {
    self.postMessage({ id: data.id, error: error.message });
  }
};
