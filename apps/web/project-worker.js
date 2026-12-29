const decoder = new TextDecoder('utf-8', { fatal: true });
const encoder = new TextEncoder();

self.onmessage = async ({ data }) => {
  try {
    const response = await fetch('./navalha-project.wasm');
    if (!response.ok) throw new Error('O leitor de projetos não pôde ser carregado.');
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
    // The short-lived view in put/get is always recreated after a WASM call.
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {
      env: { emscripten_notify_memory_growth() {} },
      wasi_snapshot_preview1: wasi
    });
    const api = instance.exports;
    memory = api.memory;
    api._initialize();
    const put = (slot, bytes) => {
      if (!bytes?.length) return;
      const pointer = api.np_allocate(slot, bytes.length);
      if (!pointer) throw new Error('O projeto excede o limite desta edição web.');
      new Uint8Array(api.memory.buffer, pointer, bytes.length).set(bytes);
    };
    const get = slot => {
      const length = api.np_size(slot);
      return new Uint8Array(api.memory.buffer, api.np_data(slot), length).slice();
    };
    const failure = () => {
      const message = new Uint8Array(api.memory.buffer, api.np_error(), api.np_error_size());
      throw new Error(decoder.decode(message));
    };
    if (data.legacy) {
      put(5, encoder.encode(JSON.stringify(data.legacy)));
      if (!api.np_legacy()) failure();
      const length = api.np_legacy_size();
      const output = new Uint8Array(api.memory.buffer, api.np_legacy_data(), length);
      self.postMessage({ legacy: JSON.parse(decoder.decode(output)) });
    } else if (data.open || data.project) {
      if (data.project) {
        put(0, new Uint8Array(data.project));
        if (!api.np_normalize()) failure();
      } else {
        put(3, new Uint8Array(data.open));
        if (!api.np_open()) failure();
      }
      const original = JSON.parse(decoder.decode(get(0)));
      const normalized = JSON.parse(decoder.decode(get(4)));
      const audio = [get(1), get(2)];
      self.postMessage({ original, normalized, audio }, audio.map(bytes => bytes.buffer));
    } else {
      put(0, encoder.encode(JSON.stringify(data.metadata)));
      data.audio.forEach((bytes, index) => put(index + 1, bytes));
      if (!api.np_save()) failure();
      const archive = get(3);
      self.postMessage({ archive }, [archive.buffer]);
    }
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
