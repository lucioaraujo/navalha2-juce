// Command numbers are the order of the table in NavalhaWeb.cpp.
const commandIds = {
  play: 0, stop: 1, reset: 2, tempo: 3, pattern: 4, cell: 5, divide: 6,
  mix: 7, balance: 8, master: 9, audition: 10, stutter: 11, burst: 12,
  timing: 13, pitch: 14, slice: 15, voice: 16, voiceCell: 17,
  memory: 18, transform: 19, commitTransform: 20, restoreTransform: 21,
  blade: 22, undoBlade: 23, micro: 24,
  startTrace: 25, stopTrace: 26, clearTrace: 27, tracePoint: 28,
  formEnable: 29, formSelect: 30, formHold: 31, formNext: 32, formReset: 33,
  formBasic: 34, formProfiles: 35, formCharacter: 36, formCheckpoint: 37,
  formLock: 38, formAdd: 39, formDuplicate: 40, formDelete: 41,
  formMove: 42, formUndo: 43, formRedo: 44, formCaptureBank: 45,
  assistedSettings: 46, assistedSeed: 47, assistedNext: 48,
  assistedKeep: 49, assistedRestore: 50, motifLocks: 51, selectSource: 52
};
const recordingChunkFrames = 4096;

class NavalhaProcessor extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super();
    this.previousStep = -1;
    this.recording = false;
    this.telemetryFrames = 0;
    try {
      const instance = new WebAssembly.Instance(processorOptions.module);
      this.api = instance.exports;
      this.api._initialize();
      if (!this.api.nv_init(sampleRate)) throw new Error('Sample rate unsupported');
      const capacity = this.api.nv_block_capacity();
      const memory = this.api.memory.buffer;
      this.left = new Float32Array(memory, this.api.nv_left(), capacity);
      this.right = new Float32Array(memory, this.api.nv_right(), capacity);
      this.port.onmessage = ({ data }) => this.receive(data);
      this.port.postMessage({ id: 0, maxFrames: this.api.nv_max_frames() });
    } catch (error) {
      this.api = null;
      this.port.postMessage({ id: 0, error: error.message });
    }
  }

  bladeSnapshot(source) {
    const count = this.api.nv_blade_snapshot(source);
    return new Float64Array(this.api.memory.buffer, this.api.nv_blade_buffer(), count).slice();
  }

  receive({ id, sources, commands, recording, output, inspectPattern, inspectRuntimeState, inspectFormMaterial }) {
    if (inspectFormMaterial) {
      try {
        const api = this.api;
        const memory = api.memory.buffer;
        const material = [0, 1].map(source => ({
          active: api.nv_form_active_bank(source),
          blade: this.bladeSnapshot(source),
          banks: Array.from({ length: 7 }, (_, profile) => {
            const count = api.nv_form_slice_count(source, profile);
            if (!count) return null;
            const coords = new Float64Array(memory, api.nv_form_slices(source, profile), count * 2);
            return Array.from({ length: count }, (_, index) =>
              [coords[index * 2], coords[index * 2 + 1]]);
          })
        }));
        this.port.postMessage({ id, scene: api.nv_form_scene(), material });
      } catch (error) {
        this.port.postMessage({ id, error: error.message });
      }
      return;
    }
    if (inspectRuntimeState) {
      try {
        const pointer = this.api.nv_runtime_state();
        const size = this.api.nv_runtime_state_size();
        const bytes = new Uint8Array(this.api.memory.buffer, pointer, size);
        let encoded = '';
        for (const byte of bytes)
          encoded += `%${byte.toString(16).padStart(2, '0')}`;
        const runtimeState = JSON.parse(decodeURIComponent(encoded));
        this.port.postMessage({ id, runtimeState, blade: [0, 1].map(source => this.bladeSnapshot(source)) });
      } catch (error) {
        this.port.postMessage({ id, error: error.message });
      }
      return;
    }
    if (Number.isInteger(inspectPattern)) {
      this.inspectPattern({ id, pattern: inspectPattern });
      return;
    }
    try {
      for (const { index, left, right } of sources) {
        if (left === null) {
          this.api.nv_source(index, 0);
          continue;
        }
        const pointer = this.api.nv_stage(left.length);
        if (!pointer) throw new Error('Source exceeds the frame limit');
        const memory = this.api.memory.buffer;
        new Float32Array(memory, pointer, left.length).set(left);
        new Float32Array(memory, this.api.nv_stage_right(), right.length).set(right);
        this.api.nv_source(index, left.length);
      }
      let queuedCommands = 0;
      let bladeApplied;
      for (const [command, indexA = 0, indexB = 0, a = 0, b = 0, c = 0] of commands) {
        if (command === 'blade' || command === 'undoBlade') {
          this.api.nv_flush_commands();
          bladeApplied = Boolean(this.api.nv_blade_edit(indexA, Number(command === 'undoBlade'), a));
          continue;
        }
        if (command === 'bladeRestore') {
          this.api.nv_flush_commands();
          const state = indexB;
          if (state.length < 4 || state.length > 258) throw new Error('BLADE state exceeds limits');
          new Float64Array(this.api.memory.buffer, this.api.nv_blade_buffer(), state.length).set(state);
          if (!this.api.nv_blade_restore(indexA, state.length))
            throw new Error('BLADE state restore rejected');
          continue;
        }
        if (command === 'formRestore') {
          this.api.nv_flush_commands();
          const bytes = indexA;
          const pointer = this.api.nv_form_json_buffer(bytes.length);
          if (!pointer) throw new Error('Form director exceeds the state limit');
          new Uint8Array(this.api.memory.buffer, pointer, bytes.length).set(bytes);
          if (!this.api.nv_form_restore(bytes.length, indexB))
            throw new Error('Form director restore rejected');
          continue;
        }
        if (command === 'formBanksReset') {
          if (!this.api.nv_form_banks_reset(indexA, indexB)) throw new Error('Form bank reset rejected');
          continue;
        }
        if (command === 'formBankInit') {
          if (!this.api.nv_form_bank_init(indexA, indexB, a, b, c))
            throw new Error('Form bank initialization rejected');
          continue;
        }
        if (command === 'formBankSlice') {
          const profile = Math.floor(indexB / 128);
          const slice = indexB % 128;
          if (!this.api.nv_form_bank_slice(indexA, profile, slice, a, b))
            throw new Error('Form bank slice rejected');
          continue;
        }
        if (!Object.hasOwn(commandIds, command)
            || !this.api.nv_command(commandIds[command], indexA, indexB, a, b, c))
          throw new Error(`Command rejected: ${command}`);
        if (++queuedCommands % 256 === 0) this.api.nv_flush_commands();
      }
      this.api.nv_flush_commands();
      if (output && !this.api.nv_set_output(output.trimDb, Number(output.muted)))
        throw new Error('Output trim must be between −24 and 0 dB.');
      if (recording === true) {
        this.recording = true;
        this.remainingFrames = Math.min(Math.floor(sampleRate * 120), 6_000_000);
        this.recordBuffer = new Float32Array(recordingChunkFrames * 2);
        this.recordIndex = 0;
      } else if (recording === false && this.recording) {
        this.finishRecording();
      }
      this.port.postMessage({ id, bladeApplied });
    } catch (error) {
      this.port.postMessage({ id, error: error.message });
    }
  }

  inspectPattern({ id, pattern }) {
    if (this.inspection) {
      this.port.postMessage({ id, error: 'Pattern inspection already pending' });
      return;
    }
    this.inspection = { id, pattern };
  }

  sendRecordingChunk() {
    if (this.recordIndex === 0) return;
    this.port.postMessage({ chunk: this.recordBuffer, count: this.recordIndex },
      [this.recordBuffer.buffer]);
    this.recordIndex = 0;
  }

  finishRecording(limited = false) {
    this.sendRecordingChunk();
    this.recordBuffer = null;
    this.recording = false;
    this.port.postMessage({ recorded: true, limited });
  }

  process(_inputs, outputs) {
    if (!this.api) return false;
    const [left, right] = outputs[0];
    if (!left || !right) return true;
    for (let offset = 0; offset < left.length; offset += this.left.length) {
      const frames = Math.min(this.left.length, left.length - offset);
      this.api.nv_process(frames);
      for (let i = 0; i < frames; ++i) {
        left[offset + i] = this.left[i];
        right[offset + i] = this.right[i];
      }
    }
    if (this.inspection) {
      const { id, pattern } = this.inspection;
      this.inspection = null;
      const row = Array.from({ length: 8 }, (_, step) =>
        this.api.nv_pattern_cell(pattern, step));
      const memory = Array.from({ length: 8 }, (_, step) =>
        this.api.nv_pattern_memory(pattern, step) !== 0);
      this.port.postMessage({ id, row, memory });
    }
    this.telemetryFrames += left.length;
    if (this.telemetryFrames >= sampleRate / 20) {
      this.telemetryFrames %= Math.ceil(sampleRate / 20);
      this.api.nv_update_telemetry();
      this.port.postMessage({
        telemetry: Array.from({ length: 25 }, (_, index) => this.api.nv_telemetry(index)),
        assistedRng: [this.api.nv_assisted_seed() >>> 0, this.api.nv_assisted_state() >>> 0,
          this.api.nv_assisted_cursor()],
        form: [this.api.nv_form_scene(), this.api.nv_form_bar(),
          this.api.nv_form_enabled(), this.api.nv_form_hold(),
          this.api.nv_form_completed()]
      });
    }
    if (this.recording) {
      for (let i = 0; i < left.length; ++i) {
        this.recordBuffer[this.recordIndex++] = left[i];
        this.recordBuffer[this.recordIndex++] = right[i];
        if (--this.remainingFrames === 0) {
          this.finishRecording(true);
          break;
        }
        if (this.recordIndex === this.recordBuffer.length) {
          this.sendRecordingChunk();
          this.recordBuffer = new Float32Array(recordingChunkFrames * 2);
        }
      }
    }
    const step = this.api.nv_step();
    if (step !== this.previousStep) {
      this.previousStep = step;
      this.port.postMessage({ step });
    }
    return true;
  }
}

registerProcessor('navalha', NavalhaProcessor);
