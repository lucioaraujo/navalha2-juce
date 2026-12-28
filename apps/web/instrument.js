import { createTakeEncoder, encodeProjectSource, exampleFile, maxFileBytes, normalizeAiff,
  encodeStereoPcm24, sourceExtension } from './audio-files.js';
import { currentLocale, installLocalePicker, translate } from './localization.js';
import { getTutorialChapter, tutorialChapters, webAbout } from './tutorials.js';
import { learnEntries } from './learn-data.js';
import { buildWaveformPeaks, paintWaveforms, waveformTime } from './waveform.js';

const byId = id => document.getElementById(id);
installLocalePicker();
const outputPeakEnvelope = [0, 0];
let outputSafetyHoldTicks = 0;

const wideNavigation = window.matchMedia('(min-width: 1480px)');
const integratedHeader = window.matchMedia('(min-width: 1800px)');
const instrumentHeader = byId('instrument-header');
const headerHome = document.createComment('instrument header position');
instrumentHeader.before(headerHome);
const heritageActions = document.querySelector('.heritage-actions');
const heritageHome = document.createComment('heritage actions position');
heritageActions.before(heritageHome);
const statusMessage = byId('status');
const statusHome = document.createComment('restore header status');
statusMessage.before(statusHome);
const utilityControls = ['language-label', 'tutorial-open', 'learn-toggle', 'about-open'].map(id => {
  const node = byId(id);
  const placeholder = document.createComment(`restore ${id}`);
  node.before(placeholder);
  return { node, placeholder };
});
const webOnlyControls = ['save', 'restore', 'demo'];
const webOnlyNodes = webOnlyControls.map(id => {
  const node = byId(id);
  const placeholder = document.createComment(`restore ${id}`);
  node.before(placeholder);
  return { node, placeholder };
});
function placeNavigationUtilities() {
  for (const { node, placeholder } of utilityControls) {
    if (wideNavigation.matches) byId('workspace-nav').append(node);
    else placeholder.after(node);
  }
  for (const { node, placeholder } of webOnlyNodes) {
    if (wideNavigation.matches) byId('web-tools-menu').append(node);
    else placeholder.after(node);
  }
}
function placeInstrumentHeader() {
  if (integratedHeader.matches) {
    byId('pattern-title').after(instrumentHeader);
    instrumentHeader.append(heritageActions);
    const activityHeader = document.querySelector('.activity-panel .section-bar');
    activityHeader?.after(statusMessage);
  } else {
    headerHome.after(instrumentHeader);
    heritageHome.after(heritageActions);
    statusHome.after(statusMessage);
  }
}
placeNavigationUtilities();
wideNavigation.addEventListener('change', placeNavigationUtilities);
integratedHeader.addEventListener('change', placeNavigationUtilities);
placeInstrumentHeader();
wideNavigation.addEventListener('change', () => {
  placeNavigationUtilities();
  showActiveSource();
});
integratedHeader.addEventListener('change', placeInstrumentHeader);

let tutorialIndex = 0;
function renderTutorial() {
  const locale = currentLocale();
  const chapter = getTutorialChapter(tutorialIndex, locale);
  if (!chapter) return;
  byId('tutorial-title').textContent = chapter.title;
  byId('tutorial-body').textContent = chapter.body;
  byId('tutorial-previous').disabled = tutorialIndex === 0;
  byId('tutorial-next').disabled = tutorialIndex === tutorialChapters.length - 1;
  const contents = byId('tutorial-contents');
  contents.querySelectorAll('button').forEach(button => button.remove());
  tutorialChapters.forEach((_, index) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = getTutorialChapter(index, locale).title;
    item.setAttribute('aria-current', String(index === tutorialIndex));
    item.addEventListener('click', () => {
      tutorialIndex = index;
      renderTutorial();
    });
    contents.append(item);
  });
}

function renderAbout() {
  const locale = currentLocale();
  const labels = webAbout.labels[locale] ?? webAbout.labels.pt;
  byId('about-subtitle').textContent = webAbout.subtitle[locale] ?? webAbout.subtitle.pt;
  byId('about-information').textContent =
    `${labels[0]}\nNavalha 2 · WebAssembly 0.2.2\n\n`
    + `${labels[1]}\nPure Data v0.28.1\n\n`
    + `${labels[2]}\nNAVALHA — Glerm Soares, 2009\n${webAbout.credit[locale]}\n\n`
    + `${labels[3]}\n${webAbout.license[locale]}`;
  byId('about-status').textContent = webAbout.status[locale] ?? webAbout.status.pt;
}

byId('tutorial-open').addEventListener('click', () => {
  renderTutorial();
  byId('tutorial-dialog').showModal();
});
byId('tutorial-close').addEventListener('click', () => byId('tutorial-dialog').close());
byId('tutorial-previous').addEventListener('click', () => {
  tutorialIndex = Math.max(0, tutorialIndex - 1);
  renderTutorial();
});
byId('tutorial-next').addEventListener('click', () => {
  tutorialIndex = Math.min(tutorialChapters.length - 1, tutorialIndex + 1);
  renderTutorial();
});
byId('about-open').addEventListener('click', () => {
  renderAbout();
  byId('about-dialog').showModal();
});
byId('about-close').addEventListener('click', () => byId('about-dialog').close());
byId('legacy-open').addEventListener('click', () => byId('legacy-dialog').showModal());
byId('legacy-close').addEventListener('click', () => byId('legacy-dialog').close());
window.addEventListener('navalha-locale-change', () => {
  if (byId('tutorial-dialog').open) renderTutorial();
  if (byId('about-dialog').open) renderAbout();
  if (typeof renderTakeCatalog === 'function') renderTakeCatalog(false);
  if (typeof renderAlbumProject === 'function') renderAlbumProject();
  renderAlbumManifestPanel();
  if (typeof showRecordingPreset === 'function') showRecordingPreset();
  if (typeof updateLibrary === 'function') updateLibrary();
  renderLearn(activeLearnKey);
});

const learnIndex = new Map(learnEntries.map(entry => [entry.key, entry]));
const learnLocaleIndex = { en: 0, pt: 1, fr: 2, es: 3 };
const learnSelectors = [
  ['openproject', '#open-project'], ['saveproject', '#save, #save-lightweight'],
  ['saveportable', '#save-project'], ['legacyio', '#legacy-open, #legacy-dialog'],
  ['tutorial', '#tutorial-open, #tutorial-dialog'], ['app', '#about-open, #about-dialog'],
  ['learn', '#learn-toggle, #learn-panel'], ['language', '#language-label'],
  ['activitylog', '.activity-panel, #activity-copy, #activity-clear'],
  ['play', '#play'], ['stop', '#stop'], ['reset', '#reset'], ['rec', '#record, #record-format, #save-take'],
  ['transportclock', '#transport-clock, #transport-state'],
  ['bpm', '#bpm, #bpm-slider, #division'], ['pitch', '#pitch, #pitch-slider, #pitch-wet, #pitch-wet-value, #heritage-toggle, #pitch-zero, #pitch-audition'],
  ['timing', '#timing, #jitter, #jitter-slider, #timing-seed, #apply-timing-seed'],
  ['library', '.library, #library-files, #library-a, #library-b'],
  ['takes', '#take-timeline'],
  ['masterwindow', '#track-master-panel'],
  ['pattern', '#pattern-panel'], ['order', '.pattern-order'],
  ['gesture', '.pattern-tools'], ['trace', '.trace-panel'], ['form', '.form-panel'],
  ['assisted', '.performance-panel'],
  ['motif', '.motif-slots, .motif-locks'], ['voices', '.virtual-voices, .voice'],
  ['mixerbalance', '.mixer-range:has(#balance)'],
  ['mixerlevel', '.mixer-range:has(.level)'], ['mixerpan', '.mixer-range:has(.pan)'],
  ['mixerwidth', '.mixer-range:has(.width)'],
  ['mixermute', '.mixer .mute'], ['mixersolo', '.mixer .solo'],
  ['mixer', '#source-mixer-title, #source-mixer-groups, #mixer-advanced'],
  ['output', '.mixer-range:has(#master, #output-trim), #output-mute'], ['waveform', '#waveform-canvas'],
  ['selectregion', '.select-region'], ['editslice', '.edit-slice'],
  ['blade', '.blade, .undo-blade'], ['divide', '.divide-region'],
  ['slice', '.slice-editor-row, .source-edit-advanced']
];
let activeLearnKey = null;
let learnEnabled = false;
try { learnEnabled = localStorage.getItem('navalha2-learn') === 'on'; } catch { /* Storage is optional. */ }

function renderLearn(key = null) {
  const locale = currentLocale();
  const index = learnLocaleIndex[locale] ?? 1;
  const entry = key ? learnIndex.get(key) : null;
  byId('learn-entry-title').textContent = entry
    ? entry.title[index]
    : ['LEARN', 'LEARN', 'LEARN', 'LEARN'][index];
  byId('learn-entry-body').textContent = entry
    ? entry.body[index]
    : [
      'Move over or focus a control to read its explanation.',
      'Passe ou foque um controle para ver sua explicação.',
      'Survolez ou focalisez un contrôle pour lire son explication.',
      'Pase o enfoque un control para leer su explicación.'
    ][index];
}

function learnKeyFor(target) {
  for (const [key, selector] of learnSelectors) {
    if (target.closest(selector)) return key;
  }
  return null;
}

function updateLearn(key) {
  if (!learnEnabled || !key || key === activeLearnKey) return;
  activeLearnKey = key;
  renderLearn(key);
}

function setLearnEnabled(enabled) {
  learnEnabled = enabled;
  activeLearnKey = null;
  byId('learn-toggle').setAttribute('aria-pressed', String(enabled));
  byId('learn-panel').hidden = !enabled;
  try { localStorage.setItem('navalha2-learn', enabled ? 'on' : 'off'); } catch { /* Storage is optional. */ }
  renderLearn();
}

byId('learn-toggle').addEventListener('click', () => setLearnEnabled(!learnEnabled));
document.addEventListener('pointerover', event => updateLearn(learnKeyFor(event.target)));
document.addEventListener('focusin', event => updateLearn(learnKeyFor(event.target)));
document.addEventListener('focusout', event => {
  if (learnEnabled && !event.relatedTarget) {
    activeLearnKey = null;
    renderLearn();
  }
});
setLearnEnabled(learnEnabled);

const status = byId('status');
const workspaceTargets = {
  edit: '#pattern-panel', compose: '#pattern-tools-panel',
  play: '#pattern-panel', mix: '#pattern-panel', takes: '#take-timeline'
};
let activeWorkspaceShortcut = null;
function scrollToWorkspaceTarget(target) {
  const deck = document.querySelector('.deck');
  const deckStyle = getComputedStyle(deck);
  const deckScrolls = ['auto', 'scroll'].includes(deckStyle.overflowY)
    && deck.scrollHeight > deck.clientHeight;
  if (deckScrolls) {
    const top = target
      ? target.getBoundingClientRect().top - deck.getBoundingClientRect().top + deck.scrollTop
      : 0;
    deck.scrollTo({ top, behavior: 'auto' });
    return;
  }
  const top = target
    ? target.getBoundingClientRect().top + window.scrollY
    : 0;
  window.scrollTo({ top, behavior: 'auto' });
}
document.querySelectorAll('#workspace-nav [data-workspace]').forEach(button => {
  button.addEventListener('click', () => {
    const workspace = button.dataset.workspace;
    if (activeWorkspaceShortcut === workspace) {
      activeWorkspaceShortcut = null;
      document.querySelectorAll('#workspace-nav [data-workspace]')
        .forEach(item => item.setAttribute('aria-pressed', 'false'));
      scrollToWorkspaceTarget(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    activeWorkspaceShortcut = workspace;
    document.querySelectorAll('#workspace-nav [data-workspace]').forEach(item =>
      item.setAttribute('aria-pressed', String(item === button)));
    const target = ['compose', 'takes'].includes(workspace)
      ? document.querySelector(workspaceTargets[workspace]) : null;
    scrollToWorkspaceTarget(target);
  });
});
const files = [null, null];
let pendingSourceSelection = null;
const libraryDragType = 'application/x-navalha-audio-library-index';
const waves = [null, null];
const wavePlayheads = [-1, -1];
const waveDragRanges = [null, null];
const authoredCuts = [null, null];
const bladeState = [null, null];
const waveRegions = [[0, 1], [0, 1]];
const waveSelections = [null, null];
let waveformSplitRatio = 0.5;
let waveformDragTargetIndex = null;
let waveEditMode = 'region';
const embeddedWav = [false, false];
const timingModes = ['GRID', 'FREE', 'JITTER'];
const defaultTimingSeed = 0x4e415632;
const patterns = Array.from({ length: 10 }, (_, row) =>
  Array.from({ length: 8 }, (_, step) => step + (row === 0 && step % 2 ? 128 : 0)));
const patternMemory = Array.from({ length: 10 }, () => Array(8).fill(false));
let patternTransform = null;
let tracePoints = [];
let traceArmed = false;
let traceRecording = false;
let traceLooping = false;
let traceLoopPending = null;
let tracePointer = null;
let traceStartedAt = 0;
let pattern = 0;
let projectBase = null;
let timingSeed = defaultTimingSeed;
let pitchWet = 0;
let engine;
let busy = false;
let patternToolsQueue = Promise.resolve();
let transportElapsedMs = 0;
let transportStartedAt = null;
let nextTransportStep = 0;
let libraryFiles = [];
let libraryTotalFiles = 0;
let libraryFolderName = '';
let libraryPreview = null;
let recording = null;
let take = null;
let recordingRecipe = '';
let webTakes = [];
let selectedWebTake = '';
let albumProject = { title: 'Untitled album', artist: '', notes: '', tracks: [] };
let albumMasterManifest = null;
let legacySampleReference = '';
let legacyPatternReference = '';
const defaultVoice = () => ({
  enabled: false, source: 0, division: 2, patternLength: 8,
  pattern: Array.from({ length: 16 }, (_, index) => index < 8 ? index : 0),
  focusStart: 0, focusEnd: 1, pitch: 0, level: 0.28, pan: 0,
  attack: 0.008, release: 0.08
});
const virtualVoices = Array.from({ length: 2 }, defaultVoice);
const defaultAssisted = () => ({ enabled: false, repeat: true, chooseSource: true,
  changeOrder: true, editRegion: true, editSlices: false, autoMix: false,
  applyTransform: true, useGaps: false, changePitch: true, useFragments: true,
  minBpm: 72, maxBpm: 144, variation: 48 });
let assisted = defaultAssisted();
let assistedSeed = 0x4e415632;
let assistedState = assistedSeed;
let assistedCursor = 0;
const motifLocks = { source: false, cuts: false, pattern: false, transform: false,
  pitch: false, gap: false, mix: false, voices: false };
let motifSlots = Array(8).fill(null);
let selectedMotif = 0;
let motifVariationState = 0x4d4f5446;
let activeSourceIndex = 0;
let runtimeStateSyncPending = false;
let runtimeStateSyncCursor = 0;
const formTransitions = ['cut', 'crossfade', 'dissolve', 'accumulate', 'erode', 'rupture', 'silence'];
const formBankProfiles = ['working', 'long', 'medium', 'short', 'micro', 'manual', 'region'];
const defaultFormScenes = [
  ['intro', 'INTRO', 4, 22, 18, 'cut', 'long', 'long', 24, 18, 82, 24, 78, 12],
  ['development', 'DEVELOPMENT', 8, 48, 42, 'crossfade', 'medium', 'medium', 48, 44, 68, 42, 58, 32],
  ['rupture', 'RUPTURE', 4, 72, 86, 'rupture', 'short', 'short', 66, 86, 24, 88, 18, 62],
  ['climax', 'CLIMAX', 8, 92, 68, 'accumulate', 'micro', 'short', 92, 78, 48, 64, 28, 78],
  ['exit', 'EXIT', 4, 28, 24, 'dissolve', 'long', 'long', 22, 18, 74, 30, 72, 18]
];
const formSceneFromArray = ([key, name, bars, energy, variation, transition, bankA, bankB,
  density, tension, continuity, contrast, stability, stereoMotion]) => ({
  key, name, bars, energy, variation, transition, bankA, bankB,
  density, tension, continuity, contrast, stability, stereoMotion, locked: false
});
const defaultFormState = () => ({ enabled: false, hold: false, currentScene: 0,
  bar: 0, completed: false, scenes: defaultFormScenes.map(values => formSceneFromArray(values)) });
let formState = defaultFormState();
function formText(value) {
  const buffer = new Uint8Array(36);
  const { written } = new TextEncoder().encodeInto(String(value).split('\0', 1)[0], buffer);
  return new TextDecoder().decode(buffer.subarray(0, written));
}
function normalizedFormState(value) {
  const defaults = defaultFormState();
  const sourceScenes = Array.isArray(value?.scenes) ? value.scenes.slice(0, 16) : defaults.scenes;
  const scenes = sourceScenes.length ? sourceScenes.map((scene, index) => {
    const fallback = defaults.scenes[Math.min(index, defaults.scenes.length - 1)];
    const clamp = (field, min, max) => Math.max(min, Math.min(max,
      Number.isFinite(Number(scene?.[field])) ? Number(scene[field]) : fallback[field]));
    return {
      key: formText(scene?.key ?? fallback.key) || fallback.key,
      name: formText(scene?.name ?? fallback.name) || fallback.name,
      bars: Math.round(clamp('bars', 1, 128)),
      energy: Math.round(clamp('energy', 0, 100)),
      variation: Math.round(clamp('variation', 0, 100)),
      transition: formTransitions.includes(String(scene?.transition ?? '').toLowerCase())
        ? String(scene.transition).toLowerCase() : fallback.transition,
      bankA: formBankProfiles.includes(String(scene?.bankA ?? '').toLowerCase())
        ? String(scene.bankA).toLowerCase() : fallback.bankA,
      bankB: formBankProfiles.includes(String(scene?.bankB ?? '').toLowerCase())
        ? String(scene.bankB).toLowerCase() : fallback.bankB,
      density: Math.round(clamp('density', 0, 100)),
      tension: Math.round(clamp('tension', 0, 100)),
      continuity: Math.round(clamp('continuity', 0, 100)),
      contrast: Math.round(clamp('contrast', 0, 100)),
      stability: Math.round(clamp('stability', 0, 100)),
      stereoMotion: Math.round(clamp('stereoMotion', 0, 100)),
      locked: Boolean(scene?.locked)
    };
  }) : defaults.scenes;
  const enabled = Boolean(value?.enabled);
  const currentScene = Math.trunc(Math.max(0,
    Math.min(scenes.length - 1, Number(value?.currentScene) || 0)));
  const bar = Math.trunc(Math.max(0, Math.min(scenes[currentScene].bars, Number(value?.bar) || 0)));
  return { enabled, hold: enabled && Boolean(value?.hold),
    currentScene, bar, completed: Boolean(value?.completed), scenes };
}
function normalizedFormBanks(projectSources = {}) {
  return ['A', 'B'].map(key => {
    const banks = projectSources[key]?.slicing?.sliceBanks ?? {};
    return Object.fromEntries(formBankProfiles.slice(1).flatMap(profile => {
      const cuts = banks[profile] ?? banks[profile.toUpperCase()];
      return Array.isArray(cuts) ? [[profile, cuts.slice(0, 128).map(cut => [
        Math.max(0, Math.min(1, Number(cut?.[0]) || 0)),
        Math.max(0, Math.min(1, Number(cut?.[1]) || 0))
      ])]] : [];
    }));
  });
}
function formBankProfile(value) {
  const profile = String(value ?? '').toLowerCase();
  return formBankProfiles.includes(profile) ? profile : 'working';
}
function portableFormState(state = formState) {
  return {
    ...state,
    scenes: state.scenes.map(scene => ({
      ...scene, transition: scene.transition.toUpperCase(),
      bankA: scene.bankA.toUpperCase(), bankB: scene.bankB.toUpperCase()
    }))
  };
}
let formUndo = [];
let formRedo = [];
let formBanks = [{}, {}];
let activeFormBanks = ['working', 'working'];
let formMaterialDirty = false;
let formMaterialPending = false;
let syncingFormUi = false;
const voiceProperties = {
  enabled: 0, source: 1, division: 2, patternLength: 3,
  focusStart: 4, focusEnd: 5, pitch: 6, level: 7, pan: 8, attack: 9, release: 10
};

const option = (text, value) => new Option(text, value);
function namedOption(text, value) {
  const item = option(text, value);
  item.translate = false;
  return item;
}
const activityMessages = ['AUDIO ENGINE READY'];
const renderActivityLog = () => {
  byId('activity-log-text').textContent = activityMessages
    .map(message => translate(message, currentLocale())).join('\n');
};
const announce = message => {
  status.__navalhaMessage = message;
  status.textContent = translate(message);
  activityMessages.push(message);
  if (activityMessages.length > 4) activityMessages.shift();
  renderActivityLog();
};
renderActivityLog();
function showTransportClock(running = transportStartedAt !== null) {
  const now = performance.now();
  if (running && transportStartedAt === null) transportStartedAt = now;
  if (!running && transportStartedAt !== null) {
    transportElapsedMs += now - transportStartedAt;
    transportStartedAt = null;
  }
  const elapsed = transportElapsedMs + (running ? now - transportStartedAt : 0);
  const seconds = Math.floor(elapsed / 1000);
  const hours = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor(seconds / 60) % 60).padStart(2, '0');
  const clock = `${hours}:${minutes}:${String(seconds % 60).padStart(2, '0')}`;
  if (byId('transport-clock').textContent !== clock) byId('transport-clock').textContent = clock;
}
function showTransportState() {
  const running = nextTransportStep > 0;
  const text = running
    ? `${translate('TRANSPORT: PLAY')} · ${translate('NEXT STEP')} ${nextTransportStep}`
    : translate('TRANSPORT: STOP');
  if (byId('transport-state').textContent !== text) byId('transport-state').textContent = text;
  for (const [id, active] of [['play', running], ['stop', !running]]) {
    const button = byId(id);
    if (button.getAttribute('aria-pressed') !== String(active))
      button.setAttribute('aria-pressed', String(active));
  }
}
function refreshTakeDownload() {
  const button = byId('save-take');
  button.hidden = !take;
  button.disabled = !take || busy;
}
showTransportClock(false);
showTransportState();
window.addEventListener('navalha-locale-change', showTransportState);
const errorText = error => error instanceof Error ? error.message : String(error);
const doAction = action => async event => {
  try { await action(event); } catch (error) { announce(errorText(error)); }
};
byId('activity-copy').addEventListener('click', doAction(async () => {
  if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
  const contents = activityMessages
    .map(message => translate(message, currentLocale())).join('\n');
  await navigator.clipboard.writeText(contents);
  announce('ACTIVITY LOG COPIED');
}));
byId('activity-clear').addEventListener('click', () => {
  activityMessages.length = 0;
  renderActivityLog();
});
function queuePatternTools(action) {
  const next = patternToolsQueue.then(action);
  patternToolsQueue = next.catch(() => {});
  return next;
}

function receiveFormRuntime(values, instance) {
  if (busy || !Array.isArray(values) || values.length < 5) return;
  const [sceneIndex, bar, enabled, hold, completed] = values.map(Number);
  const scene = Math.max(0, Math.min(formState.scenes.length - 1, sceneIndex));
  const changedScene = scene !== formState.currentScene;
  const changedControls = changedScene || Boolean(enabled) !== formState.enabled
    || Boolean(hold) !== formState.hold;
  formState.currentScene = scene;
  formState.bar = Math.max(0, bar);
  formState.enabled = enabled !== 0;
  formState.hold = hold !== 0;
  formState.completed = completed !== 0;
  if (changedScene) formMaterialDirty = true;
  if (formMaterialDirty && !formMaterialPending)
    syncAutomaticFormMaterial(instance);
  if (changedControls) showFormControls();
  else showFormStatus();
}

const tracePad = byId('trace-pad');
const traceContext = tracePad.getContext('2d');
let traceWidth = tracePad.width;
let traceHeight = tracePad.height;
function drawTracePad() {
  const width = traceWidth;
  const height = traceHeight;
  const xy = (bpm, pitch) => [1 + (bpm - 20) / 380 * (width - 2),
    1 + (11 - pitch) / 23 * (height - 2)];
  const line = (x1, y1, x2, y2) => {
    traceContext.beginPath();
    traceContext.moveTo(x1, y1);
    traceContext.lineTo(x2, y2);
    traceContext.stroke();
  };
  traceContext.clearRect(0, 0, width, height);
  traceContext.strokeStyle = '#353c38';
  traceContext.lineWidth = 1;
  traceContext.strokeRect(0.5, 0.5, width - 1, height - 1);
  for (let division = 1; division < 4; ++division) {
    line(0, division * height / 4, width, division * height / 4);
    line(division * width / 4, 0, division * width / 4, height);
  }
  const [, zero] = xy(120, 0);
  traceContext.strokeStyle = 'rgba(255,218,54,.22)';
  line(0, zero, width, zero);
  if (tracePoints.length > 1) {
    traceContext.strokeStyle = 'rgba(255,236,133,.56)';
    traceContext.lineWidth = 2;
    traceContext.lineJoin = 'round';
    traceContext.beginPath();
    tracePoints.forEach(({ bpm, pitch }, index) => {
      const [x, y] = xy(bpm, pitch);
      if (index === 0) traceContext.moveTo(x, y);
      else traceContext.lineTo(x, y);
    });
    traceContext.stroke();
  }
  const bpm = Math.max(20, Math.min(400, byId('bpm').valueAsNumber || 120));
  const pitch = Math.max(-12, Math.min(11, byId('pitch').valueAsNumber || 0));
  const [x, y] = xy(bpm, pitch);
  traceContext.lineWidth = 1;
  traceContext.strokeStyle = 'rgba(255,218,54,.32)';
  line(x, 0, x, height);
  line(0, y, width, y);
  traceContext.fillStyle = '#ffec85';
  traceContext.beginPath();
  traceContext.arc(x, y, 6, 0, Math.PI * 2);
  traceContext.fill();
  traceContext.font = 'bold 10px monospace';
  traceContext.textBaseline = 'top';
  traceContext.textAlign = 'left';
  traceContext.fillText(`BPM ${bpm} | PITCH ${pitch >= 0 ? '+' : ''}${pitch}`, 7, 5);
  traceContext.font = '9px monospace';
  traceContext.fillStyle = '#a0a5a1';
  traceContext.fillText('20 BPM', 7, height - 13);
  traceContext.textAlign = 'right';
  traceContext.fillText('400 BPM', width - 7, height - 13);
  traceContext.fillText('+11 st', width - 7, 5);
  traceContext.textAlign = 'center';
  traceContext.fillText('-12 st', width / 2, height - 13);
}
function syncTraceControls() {
  const recordButton = byId('trace-record');
  const loopButton = byId('trace-loop');
  const recordLabel = translate(traceRecording ? 'STOP TRACE' : traceArmed ? 'TRACE ARMED' : 'RECORD TRACE');
  const loopLabel = translate(traceLooping ? 'STOP LOOP' : 'TRACE LOOP');
  recordButton.setAttribute('aria-pressed', String(traceArmed || traceRecording));
  if (recordButton.textContent !== recordLabel) recordButton.textContent = recordLabel;
  loopButton.setAttribute('aria-pressed', String(traceLooping));
  if (loopButton.textContent !== loopLabel) loopButton.textContent = loopLabel;
  const seconds = tracePoints.length ? tracePoints.at(-1).t / 1000 : 0;
  const info = byId('trace-info');
  const summary = `${tracePoints.length} ${translate('pts')} · ${seconds.toFixed(1)} s`;
  if (info.textContent !== summary) info.textContent = summary;
  drawTracePad();
}

function tracePadValues(event) {
  const box = tracePad.getBoundingClientRect();
  const bpm = Math.round(20 + 380 * Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)));
  const semitones = 11 - 23 * Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
  return [bpm, Math.sign(semitones) * Math.round(Math.abs(semitones))];
}
function tracePointCommand(bpm, pitch, force) {
  if (!traceRecording || tracePoints.length >= 512) return null;
  const point = { t: Math.round(performance.now() - traceStartedAt), bpm, pitch };
  const previous = tracePoints.at(-1);
  if (!force && previous && (point.t - previous.t < 38
      || (bpm === previous.bpm && pitch === previous.pitch))) return null;
  tracePoints.push(point);
  return ['tracePoint', Number(force), 0, point.t, point.bpm, point.pitch];
}
function traceMovement(bpm, pitch, force = false) {
  const changed = byId('bpm').valueAsNumber !== bpm || byId('pitch').valueAsNumber !== pitch;
  const point = tracePointCommand(bpm, pitch, force);
  byId('bpm').value = bpm;
  byId('pitch').value = pitch;
  syncTempoControl();
  showHeritageControls();
  syncTraceControls();
  const commands = changed || force ? [
    ['tempo', number(byId('division')), 0, bpm],
    ['pitch', 0, 0, pitch, pitchWet]
  ] : [];
  if (point) commands.push(point);
  return commands;
}
async function sendTraceCommands(commands, ready = engine?.ready) {
  if (!commands.length || !ready) return;
  const changesLoop = commands.some(([name]) =>
    name === 'startTrace' || name === 'stopTrace' || name === 'clearTrace');
  const token = changesLoop ? Symbol() : null;
  if (token) traceLoopPending = token;
  try {
    await (await ready).send(commands);
  } finally {
    if (token && traceLoopPending === token) traceLoopPending = null;
  }
}
function receiveTraceRuntime(playing, bpm, pitch) {
  if (busy || traceLoopPending || tracePointer !== null || traceRecording) return;
  if (traceLooping !== playing) {
    traceLooping = playing;
    syncTraceControls();
  }
  if (playing && (byId('bpm').valueAsNumber !== bpm || byId('pitch').valueAsNumber !== pitch || pitchWet !== 1)) {
    byId('bpm').value = bpm;
    byId('pitch').value = pitch;
    pitchWet = 1;
    syncTempoControl();
    showHeritageControls();
  }
}
syncTraceControls();
new ResizeObserver(([{ contentRect: { width, height } }]) => {
  if (width <= 0 || height <= 0) return;
  const dpr = devicePixelRatio;
  traceWidth = width;
  traceHeight = height;
  tracePad.width = Math.round(width * dpr);
  tracePad.height = Math.round(height * dpr);
  traceContext.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawTracePad();
}).observe(tracePad);
window.addEventListener('navalha-locale-change', syncTraceControls);

tracePad.addEventListener('pointerdown', doAction(event => {
  if (busy || tracePointer !== null || !event.isPrimary || event.button !== 0) return;
  const ready = openEngine();
  tracePointer = event.pointerId;
  tracePad.setPointerCapture(event.pointerId);
  const commands = traceLooping ? [['stopTrace']] : [];
  traceLooping = false;
  if (traceArmed) {
    tracePoints = [];
    traceRecording = true;
    traceStartedAt = performance.now();
    commands.push(['clearTrace']);
  }
  return sendTraceCommands([...commands, ...traceMovement(...tracePadValues(event), true)], ready);
}));
tracePad.addEventListener('pointermove', doAction(event => {
  if (busy || tracePointer !== event.pointerId) return;
  return sendTraceCommands(traceMovement(...tracePadValues(event)));
}));
function finishTraceGesture(event) {
  if (tracePointer !== event.pointerId) return;
  tracePointer = null;
  const captured = traceRecording;
  const values = event.type === 'pointerup' && !busy ? tracePadValues(event)
    : [byId('bpm').valueAsNumber, byId('pitch').valueAsNumber];
  const commands = traceMovement(...values, true);
  traceRecording = false;
  if (captured) {
    traceArmed = false;
    announce(`Trace salvo · ${tracePoints.length} pontos · ${
      ((tracePoints.at(-1)?.t ?? 0) / 1000).toFixed(1)} s`);
  }
  syncTraceControls();
  return sendTraceCommands(commands);
}
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
  tracePad.addEventListener(name, doAction(finishTraceGesture));
tracePad.addEventListener('keydown', doAction(event => {
  const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  const offset = offsets[event.key];
  if (busy || !offset) return;
  event.preventDefault();
  const ready = openEngine();
  const [step, semitones] = offset;
  const commands = traceLooping ? [['stopTrace']] : [];
  traceLooping = false;
  const bpm = Math.max(20, Math.min(400, byId('bpm').valueAsNumber + step));
  const pitch = Math.max(-12, Math.min(11, byId('pitch').valueAsNumber + semitones));
  return sendTraceCommands([...commands, ...traceMovement(bpm, pitch, true)], ready);
}));
byId('trace-record').addEventListener('click', doAction(async () => {
  if (traceArmed || traceRecording) {
    const point = tracePointCommand(byId('bpm').valueAsNumber, byId('pitch').valueAsNumber, true);
    traceArmed = false;
    traceRecording = false;
    syncTraceControls();
    if (point) await sendTraceCommands([point]);
    announce('Gravação do trace cancelada.');
    return;
  }
  traceArmed = true;
  traceLooping = false;
  syncTraceControls();
  await sendTraceCommands([['stopTrace']]);
  announce('Trace armado · desenhe no pad XY.');
}));
byId('trace-loop').addEventListener('click', doAction(async () => {
  if (traceLoopPending) return;
  if (traceLooping) {
    traceLooping = false;
    syncTraceControls();
    await sendTraceCommands([['stopTrace']]);
    announce('Trace loop parado.');
  } else {
    if (tracePoints.length < 2) throw new Error('Trace loop requer pelo menos 2 pontos.');
    const ready = openEngine();
    traceArmed = false;
    traceRecording = false;
    traceLooping = true;
    syncTraceControls();
    await sendTraceCommands([['startTrace', 1]], ready);
    announce('Reproduzindo trace em loop.');
  }
}));
byId('trace-clear').addEventListener('click', doAction(async () => {
  tracePoints = [];
  traceArmed = false;
  traceRecording = false;
  traceLooping = false;
  syncTraceControls();
  await sendTraceCommands([['clearTrace']]);
  announce('Trace apagado.');
}));

function openEngine() {
  if (engine) {
    engine.context.resume().catch(error => announce(errorText(error)));
    return engine.ready;
  }
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio || !globalThis.AudioWorkletNode) {
    setAudioEngineStatus('ÁUDIO INDISPONÍVEL', 'unavailable');
    throw new Error('Abra o instrumento em um navegador com AudioWorklet, por HTTPS ou localhost.');
  }
  const initialFiles = [...files];
  const initialCommands = fullState();
  const initialOutput = outputSettings();
  const context = new Audio({ latencyHint: 'interactive' });
  context.addEventListener('statechange', () => setAudioEngineStatusForContext(context));
  const resume = context.resume();
  const instance = { context };
  engine = instance;
  setAudioEngineStatusForContext(context);
  instance.ready = (async () => {
    const [response] = await Promise.all([
      fetch('./navalha.wasm'), context.audioWorklet.addModule('./navalha-worklet.js'), resume
    ]);
    if (!response.ok) throw new Error('O motor WebAssembly não pôde ser carregado.');
    const module = await WebAssembly.compile(await response.arrayBuffer());
    const node = new AudioWorkletNode(context, 'navalha', {
      numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2],
      processorOptions: { module }
    });
    const pending = new Map();
    let serial = 0;
    let runtimeReady = false;
    instance.close = async () => {
      if (engine === instance) engine = null;
      for (const { reject, timer } of pending.values()) {
        clearTimeout(timer);
        reject(new Error('Falha no motor de áudio.'));
      }
      pending.clear();
      node.disconnect();
      await context.close().catch(() => {});
    };
    function expect(id) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error('O motor de áudio parou de responder.'));
        }, 5000);
        pending.set(id, { resolve, reject, timer });
      });
    }
    node.port.onmessage = ({ data }) => {
      if (engine !== instance || (!runtimeReady && data.telemetry)) return;
      const previousCursor = assistedCursor;
      if (runtimeReady && data.form) receiveFormRuntime(data.form, instance);
      if (data.assistedRng) {
        [assistedSeed, assistedState, assistedCursor] = data.assistedRng.map(Number);
        byId('assisted-rng').textContent = `CURSOR ${assistedCursor}`;
      }
      if (data.step !== undefined) {
        stepControls.forEach((select, index) => {
          select.parentElement.classList.toggle('active', index === data.step);
        });
      } else if (data.chunk) {
        recording?.append(data);
      } else if (data.recorded) {
        take = recording?.finish() ?? null;
        recording = null;
        byId('record-format').disabled = false;
        const recipe = recordingRecipe;
        recordingRecipe = '';
        if (take) addTakeToCatalog(take, recordedTakeFilename(), recipe)
          .then(() => announce('TAKE ADDED TO CATALOG'))
          .catch(error => { console.error('Take catalog storage failed', error); announce('TAKE CATALOG STORAGE FAILED'); });
        byId('record').setAttribute('aria-pressed', 'false');
        refreshTakeDownload();
        announce(data.limited ? 'Limite de gravação atingido. O WAV está pronto.'
          : take ? 'Gravação concluída. Use Salvar WAV.' : 'Nenhum áudio foi gravado.');
      } else if (data.telemetry) {
        const [running, step, bpm, currentPattern, activeSource, balance, panA, panB,
          playheadA, playheadB, rmsL, rmsR, inputTruePeak, outputTruePeak,
          reduction, nonFinite, ceiling, safe, trim, muted, suspended,
          tracePlaying, pitch, outputPeakLeft, outputPeakRight] = data.telemetry;
        if (runtimeReady) receiveTraceRuntime(Boolean(tracePlaying), bpm, pitch);
        const previousSource = activeSourceIndex;
        if (!pendingSourceSelection && !busy) activeSourceIndex = activeSource;
        showActiveSource();
        updateWavePlayheads([playheadA, playheadB], previousSource !== activeSourceIndex);
        if (data.assistedRng && assisted.enabled && assistedCursor !== previousCursor)
          synchronizeEngineState(instance);
        showTransportClock(Boolean(running));
        nextTransportStep = running ? step + 1 : 0;
        showTransportState();
        const db = value => value > 1e-6 ? (20 * Math.log10(value)).toFixed(1) : '−∞';
        const peaks = [outputPeakLeft, outputPeakRight].map((peak, index) => {
          const current = Number.isFinite(peak) ? Math.min(1, Math.max(0, peak)) : 0;
          outputPeakEnvelope[index] = Math.max(current, outputPeakEnvelope[index] * 0.86);
          const channel = index === 0 ? 'left' : 'right';
          byId(`output-peak-${channel}`).value = outputPeakEnvelope[index];
          byId(`output-peak-${channel}`).previousElementSibling.textContent = `${index ? 'R' : 'L'} ${db(current)} dBFS`;
          return current;
        });
        if (ceiling || nonFinite) outputSafetyHoldTicks = 60;
        else if (outputSafetyHoldTicks > 0) outputSafetyHoldTicks -= 1;
        byId('engine-status-strip').querySelector('.output-meters')
          .classList.toggle('safety-active', outputSafetyHoldTicks > 0);
        const position = value => value >= 0 ? `${(value * 100).toFixed(1)}%` : '—';
        const state = translate(suspended ? 'SUSPENDED' : muted ? 'MUTED'
          : safe ? ceiling ? 'MASTER SAFE · LIMITING' : 'MASTER SAFE' : 'MASTER LEGACY');
        const outputDetails = `${translate('RMS E/D')} ${db(rmsL)} / ${db(rmsR)} dBFS · `
          + `${translate('IN TP')} ${db(inputTruePeak)} · ${translate('OUT TP')} ${db(outputTruePeak)} dBTP · `
          + `${translate('GR')} ${reduction.toFixed(1)} dB · ${translate('TRIM')} ${trim.toFixed(1)} dB `
          + `· ${running ? `${translate('PATTERN')} ${String(currentPattern + 1).padStart(2, '0')} / ${translate('STEP')} ${step + 1}` : translate('STOP')} `
          + `· ${activeSource ? 'B' : 'A'} · PAN ${panA.toFixed(2)}/${panB.toFixed(2)} `
          + `· ${translate('PLAYHEAD')} ${position(playheadA)}/${position(playheadB)} · ${translate('BAD')} ${nonFinite}`;
        const outputLabel = byId('output-meter');
        outputLabel.textContent = `${state} · ${outputDetails}`;
        outputLabel.title = outputLabel.textContent;
      } else if (pending.has(data.id)) {
        const { resolve, reject, timer } = pending.get(data.id);
        pending.delete(data.id);
        clearTimeout(timer);
        if (data.error) reject(new Error(data.error));
        else resolve(data);
      }
    };
    node.onprocessorerror = () => {
      if (engine !== instance) return;
      void instance.close();
      updateWavePlayheads([-1, -1]);
      showTransportClock(false);
      nextTransportStep = 0;
      showTransportState();
      const partialTake = recording?.finish();
      if (partialTake) {
        take = partialTake;
        const recipe = recordingRecipe;
        recordingRecipe = '';
        addTakeToCatalog(take, recordedTakeFilename(), recipe)
          .then(() => announce('TAKE ADDED TO CATALOG'))
          .catch(error => { console.error('Take catalog storage failed', error); announce('TAKE CATALOG STORAGE FAILED'); });
        refreshTakeDownload();
      }
      recording = null;
      byId('record-format').disabled = false;
      byId('record').setAttribute('aria-pressed', 'false');
      announce('Falha no motor de áudio. Pressione PLAY para tentar retomar.');
    };
    const { maxFrames } = await expect(0);
    node.connect(context.destination);
    instance.maxFrames = maxFrames;
    instance.send = (commands = [], sources = [], record, output) => {
      const id = ++serial;
      instance.lastCommandId = id;
      const response = expect(id);
      const transfer = sources.flatMap(({ left, right }) => left ? [left.buffer, right.buffer] : []);
      node.port.postMessage({ id, commands, sources, recording: record, output }, transfer);
      return response;
    };
    instance.setOutput = (trimDb, muted) => instance.send([], [], undefined, { trimDb, muted });
    instance.inspectPattern = pattern => {
      const id = ++serial;
      const response = expect(id);
      node.port.postMessage({ id, inspectPattern: pattern });
      return response;
    };
    instance.inspectRuntimeState = () => {
      const id = ++serial;
      const response = expect(id);
      node.port.postMessage({ id, inspectRuntimeState: true });
      return response;
    };
    instance.inspectFormMaterial = () => {
      const id = ++serial;
      const response = expect(id);
      node.port.postMessage({ id, inspectFormMaterial: true });
      return response;
    };
    const decoded = [];
    for (const [index, file] of initialFiles.entries()) {
      if (file) decoded.push(await decode(instance, file, index));
    }
    await instance.send(initialCommands, decoded, undefined, initialOutput);
    runtimeReady = true;
    return instance;
  })().catch(error => {
    if (engine === instance) {
      if (instance.close) void instance.close();
      else {
        engine = null;
        context.close().catch(() => {});
      }
    }
    throw error;
  });
  return instance.ready;
}

const number = control => {
  const value = Number(control.value);
  if (control.type !== 'number') return value;
  const result = Math.max(Number(control.min), Math.min(Number(control.max), value));
  control.value = result;
  return result;
};

function drawWave(index) {
  if (!sourceControls.length) return;
  const lanes = sourceControls.map((control, source) => {
    const wave = waves[source];
    const playhead = wavePlayheads[source];
    const duration = wave ? waveformTime(wave.duration) : '';
    const readout = !wave ? '' : playhead < 0
      ? `${translate('DUR')} ${duration}`
      : `${waveformTime(playhead * wave.duration)} / ${duration}`;
    control.waveReadout.hidden = false;
    if (control.waveReadout.textContent !== readout)
      control.waveReadout.textContent = readout;
    return {
      wave,
      active: source === activeSourceIndex,
      emptyLabel: translate(`DROP AUDIO FOR SOURCE ${'AB'[source]}`),
      selection: waveDragRanges[source] ?? waveSelections[source] ?? waveRegions[source],
      editingSlice: source === activeSourceIndex && waveEditMode === 'slice',
      cuts: wave ? currentCuts(source) : [],
      playhead,
      readout
    };
  });
  waveformCanvas.dataset.activeSource = String(activeSourceIndex);
  waveformCanvas.dataset.dragTarget = waveformDragTargetIndex === null
    ? '' : String(waveformDragTargetIndex);
  waveformCanvas.dataset.splitRatio = String(waveformSplitRatio);
  paintWaveforms(waveformCanvas, lanes, waveformSplitRatio, waveformDragTargetIndex);
}

function updateWavePlayheads(positions, repaint = false) {
  positions.forEach((value, index) => {
    const position = Number.isFinite(value) && value >= 0 ? Math.min(value, 1) : -1;
    const previous = wavePlayheads[index];
    if (repaint || (position !== previous && (position < 0 || previous < 0
        || Math.abs(position - previous) * waveformCanvas.clientWidth >= 1))) {
      wavePlayheads[index] = position;
      drawWave(index);
    }
  });
}

function divide(index) {
  const { start, end, count } = sourceControls[index];
  return ['divide', index, number(count), number(start) / 100, number(end) / 100];
}

function sliceCommands(index) {
  const cuts = authoredCuts[index];
  const commands = [];
  if (cuts) {
    const first = Math.min(...cuts.map(slice => slice[0]));
    const last = Math.max(...cuts.map(slice => slice[1]));
    commands.push(['divide', index, cuts.length, first, last],
      ...cuts.map(([start, end], i) => ['slice', index, i, start, end]));
  } else commands.push(divide(index));
  if (bladeState[index]) commands.push(['bladeRestore', index, bladeState[index]]);
  return commands;
}

function mix(index) {
  const { level, pan, width, mute, solo } = sourceControls[index];
  return ['mix', index, Number(mute.checked) + 2 * Number(solo.checked),
    number(level), number(pan), number(width)];
}

function outputSettings() {
  return { trimDb: number(byId('output-trim')),
    muted: byId('output-mute').getAttribute('aria-pressed') === 'true' };
}

function settings() {
  const pitch = number(byId('pitch'));
  return [
    ['tempo', number(byId('division')), 0, number(byId('bpm'))],
    ['timing', number(byId('timing')), 0, number(byId('jitter')), timingSeed],
    ['pitch', 0, 0, pitch, pitchWet],
    ['balance', 0, 0, number(byId('balance'))],
    ['master', 0, 0, number(byId('master'))]
  ];
}

function showTimingSeed() {
  byId('timing-seed').value = (Number(timingSeed) >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

function syncTempoControl() { byId('bpm-slider').value = byId('bpm').value; }
function syncPitchControl() { byId('pitch-slider').value = byId('pitch').value; }
function syncJitterControl() { byId('jitter-slider').value = byId('jitter').value; }

function showHeritageControls() {
  pitchWet = Math.max(0, Math.min(1, Number(pitchWet) || 0));
  byId('pitch-wet').value = String(pitchWet);
  byId('pitch-wet-value').value = pitchWet.toFixed(2);
  syncPitchControl();
  const enabled = pitchWet > 0.0001;
  const toggle = byId('heritage-toggle');
  toggle.textContent = translate(enabled ? 'HERITAGE ON' : 'HERITAGE OFF');
  toggle.setAttribute('aria-pressed', String(enabled));
  byId('pitch-zero').setAttribute('aria-pressed', String(number(byId('pitch')) === 0));
  drawTracePad();
}

window.addEventListener('navalha-locale-change', showHeritageControls);
showTimingSeed();
showHeritageControls();

function setSlices(index) {
  const { slice, count } = sourceControls[index];
  const current = Math.min(number(slice), number(count) - 1);
  slice.replaceChildren(...Array.from({ length: number(count) }, (_, i) => option(i, i)));
  slice.value = current;
  syncSliceBounds(index);
}

function currentCuts(index) {
  if (authoredCuts[index]) return authoredCuts[index].map(cut => [...cut]);
  const { start, end, count } = sourceControls[index];
  const first = number(start) / 100;
  const last = number(end) / 100;
  const size = number(count);
  return Array.from({ length: size }, (_, slice) => [
    first + (last - first) * slice / size,
    first + (last - first) * (slice + 1) / size
  ]);
}

function syncSliceBounds(index) {
  const control = sourceControls[index];
  const bounds = currentCuts(index)[number(control.slice)];
  if (!bounds) return;
  setSliceFields(control, ...bounds);
}

function setSliceFields(control, first, last) {
  control.sliceStart.value = first.toFixed(3);
  control.sliceEnd.value = last.toFixed(3);
  control.sliceStartSlider.value = control.sliceStart.value;
  control.sliceEndSlider.value = control.sliceEnd.value;
}

function selectedSliceRange(control) {
  const first = control.sliceStart.valueAsNumber;
  const last = control.sliceEnd.valueAsNumber;
  if (!(first >= 0 && last <= 1 && first < last))
    throw new Error('INVALID SLICE BOUNDS');
  const start = Math.round(first * 1000) / 1000;
  const end = Math.round(last * 1000) / 1000;
  if (start >= end) throw new Error('INVALID SLICE BOUNDS');
  return [start, end];
}

function showSources() {
  showActiveSource();
  sourceControls.forEach(({ filename }, index) => {
    filename.translate = !files[index];
    filename.textContent = files[index]?.name ?? 'Fonte vazia';
    setSlices(index);
    drawWave(index);
  });
}

function showActiveSource() {
  sourceControls.forEach(({ view, sliceSource }, index) => {
    view.classList.toggle('active-source', index === activeSourceIndex);
    if (sliceSource.selectedIndex !== activeSourceIndex)
      sliceSource.selectedIndex = activeSourceIndex;
  });
  for (const [index, control] of sourceControls.entries()) {
    if (wideNavigation.matches) {
      if (control.sliceEditor.parentElement !== byId('slice-editor-panel'))
        byId('slice-editor-panel').append(control.sliceEditor);
      control.sliceEditor.hidden = index !== activeSourceIndex;
      const advancedParent = index === activeSourceIndex ? byId('web-tools-menu') : control.editor;
      if (control.advancedCut.parentElement !== advancedParent)
        advancedParent.append(control.advancedCut);
    } else {
      control.sliceEditor.hidden = false;
      if (control.sliceEditor.parentElement !== control.sliceEditorHome.parentElement)
        control.sliceEditorHome.after(control.sliceEditor);
      if (control.advancedCut.parentElement !== control.advancedCutHome.parentElement)
        control.advancedCutHome.after(control.advancedCut);
    }
  }
  const editorTitle = sourceEditorTitle;
  if (editorTitle && sourceControls[activeSourceIndex]) {
    const toolbar = sourceControls[activeSourceIndex].toolbar;
    if (editorTitle.parentElement !== toolbar) toolbar.prepend(editorTitle);
    editorTitle.querySelector('h2').textContent =
      translate(`EDIÇÃO · FONTE ${'AB'[activeSourceIndex]}`, byId('language').value);
  }
  placeGestureActions();
  syncBladeButtons();
}

function placeGestureActions() {
  const destination = byId('gesture-actions');
  for (const [index, control] of sourceControls.entries()) {
    const parent = wideNavigation.matches && index === activeSourceIndex
      ? destination : control.gestureHome;
    if (control.gestures.parentElement !== parent) parent.append(control.gestures);
  }
}

function selectActiveSource(index) {
  if (activeSourceIndex === index) return;
  const previousSlice = number(sourceControls[activeSourceIndex].slice);
  const destination = sourceControls[index];
  destination.slice.value = Math.min(previousSlice, number(destination.count) - 1);
  syncSliceBounds(index);
  if (waveEditMode === 'slice') {
    waveSelections[index] = currentCuts(index)[number(destination.slice)];
  }
  activeSourceIndex = index;
  showActiveSource();
  drawWave(0);
  drawWave(1);
  if (!engine) return;
  const selection = {};
  pendingSourceSelection = selection;
  engine.ready.then(instance => instance.send([['selectSource', index]]))
    .catch(error => announce(errorText(error)))
    .finally(() => {
      if (pendingSourceSelection === selection) pendingSourceSelection = null;
    });
}

function showPattern(syncTransformControls = true) {
  byId('pattern').value = pattern;
  stepControls.forEach((select, i) => {
    const code = patterns[pattern][i];
    const groups = sourceControls.map(({ count }, source) => {
      const group = document.createElement('optgroup');
      const name = 'AB'[source];
      group.label = translate(`Fonte ${name}`);
      const bankOffset = 128 * source;
      const size = number(count);
      for (let index = 0; index < size; ++index)
        group.append(option(`${name}${index}`, bankOffset + index));
      const missing = code - bankOffset;
      if (missing >= size && missing < 128)
        group.append(option(`${name}${missing} (sem fatia)`, code));
      return group;
    });
    select.replaceChildren(...groups, option('Pausa', 256));
    select.value = code;
  });
  showPatternTools(syncTransformControls);
}

function showPatternTools(syncTransformControls = true) {
  const step = number(byId('memory-step'));
  const protectedStep = patternMemory[pattern][step];
  byId('memory-toggle').textContent = translate(protectedStep ? 'MEMORY ON' : 'MEMORY OFF');
  byId('memory-toggle').setAttribute('aria-pressed', String(protectedStep));
  const active = patternTransform?.patternIndex === pattern;
  byId('transform-commit').disabled = !active;
  byId('transform-restore').disabled = !active;
  if (syncTransformControls) {
    for (const [name, amount] of [['mutation', 'mutationAmount'], ['erosion', 'erosionAmount'],
      ['deconstruct', 'deconstructAmount']]) {
      const value = active ? patternTransform[amount] : 0;
      byId(name).value = value;
      byId(`${name}-value`).value = value;
      byId(`${name}-value`).textContent = value;
    }
  }
}

const formElementNames = {
  bars: 'form-bars', energy: 'form-energy', variation: 'form-variation',
  density: 'form-density', tension: 'form-tension', stability: 'form-stability',
  continuity: 'form-continuity', contrast: 'form-contrast', stereoMotion: 'form-stereo'
};
const formValuePairs = Object.entries(formElementNames).map(([field, id]) => ({
  field,
  slider: byId(field === 'bars' ? 'form-bars-slider' : id),
  numeric: byId(field === 'bars' ? id : `${id}-value`)
}));

function formControlValue(input, previous) {
  const value = input.valueAsNumber;
  return Number.isFinite(value)
    ? Math.max(Number(input.min), Math.min(Number(input.max), Math.round(value)))
    : previous;
}

function displayFormSceneName(scene) {
  const preset = defaultFormScenes.find(([key, name]) =>
    key === scene.key && name === scene.name);
  return preset ? translate(preset[1], byId('language').value) : scene.name;
}
function showFormStatus() {
  const scene = formState.scenes[formState.currentScene];
  if (!scene) return;
  byId('form-status').textContent = `${translate('SCENE')} ${formState.currentScene + 1} · ${translate('BAR')} ${Math.min(scene.bars, formState.bar + 1)} / ${scene.bars}`
    + (formState.completed ? ` · ${translate('COMPLETE')}` : '')
    + (formState.enabled ? ` · ${translate('FORM ON')}` : '')
    + (formState.hold ? ` · ${translate('HOLD')}` : '');
}
function showFormControls() {
  syncingFormUi = true;
  const select = byId('form-scene');
  const selected = Math.min(formState.currentScene, formState.scenes.length - 1);
  formState.currentScene = selected;
  select.replaceChildren(...formState.scenes.map((scene, index) =>
    namedOption(displayFormSceneName(scene), index)));
  select.value = String(selected);
  const scene = formState.scenes[selected];
  byId('form-name').value = displayFormSceneName(scene);
  byId('form-arm').textContent = translate(formState.enabled ? 'FORM ON' : 'ARM FORM');
  byId('form-arm').setAttribute('aria-pressed', String(formState.enabled));
  byId('form-hold').textContent = translate(formState.hold ? 'RELEASE' : 'HOLD');
  byId('form-hold').setAttribute('aria-pressed', String(formState.hold));
  byId('form-lock').textContent = translate(scene.locked ? 'UNLOCK' : 'LOCK');
  byId('form-lock').setAttribute('aria-pressed', String(scene.locked));
  for (const { field, slider, numeric } of formValuePairs) {
    slider.value = numeric.value = scene[field];
  }
  byId('form-transition').value = scene.transition;
  byId('form-bank-a').value = scene.bankA;
  byId('form-bank-b').value = scene.bankB;
  updateFormAvailability();
  syncingFormUi = false;
  showFormStatus();
}
function updateFormAvailability() {
  const { currentScene: selected, scenes, enabled } = formState;
  const locked = busy || scenes[selected].locked;
  for (const { slider, numeric } of formValuePairs)
    slider.disabled = numeric.disabled = locked;
  for (const id of ['form-name', 'form-transition', 'form-bank-a', 'form-bank-b'])
    byId(id).disabled = locked;
  byId('form-hold').disabled = busy || !enabled;
  byId('form-delete').disabled = busy || scenes.length <= 1;
  byId('form-add').disabled = busy || scenes.length >= 16;
  byId('form-duplicate').disabled = busy || scenes.length >= 16;
  byId('form-up').disabled = busy || selected === 0;
  byId('form-down').disabled = busy || selected + 1 >= scenes.length;
  byId('form-undo').disabled = busy || formUndo.length === 0;
  byId('form-redo').disabled = busy || formRedo.length === 0;
}
function pushFormUndo() {
  formUndo.push(structuredClone(formState.scenes));
  if (formUndo.length > 64) formUndo.shift();
  formRedo = [];
  showFormControls();
}
function formBankCommands() {
  const commands = [];
  for (let source = 0; source < 2; ++source) {
    commands.push(['formBanksReset', source, formBankProfiles.indexOf(activeFormBanks[source])]);
    for (const [profile, cuts] of Object.entries(formBanks[source])) {
      const profileIndex = formBankProfiles.indexOf(profile);
      if (profileIndex <= 0 || !Array.isArray(cuts) || !cuts.length) continue;
      const start = Math.min(...cuts.map(cut => cut[0]));
      const end = Math.max(...cuts.map(cut => cut[1]));
      commands.push(['formBankInit', source, profileIndex, cuts.length, start, end]);
      cuts.forEach(([first, last], index) => commands.push([
        'formBankSlice', source, profileIndex * 128 + index, first, last
      ]));
    }
  }
  return commands;
}
function formRestoreCommand(state, applyMaterial = false) {
  const bytes = new TextEncoder().encode(JSON.stringify(portableFormState(state)));
  return ['formRestore', bytes, Number(applyMaterial)];
}
function applyFormMaterialSnapshot({ material, scene }) {
  formBanks = material.map(({ banks }) => Object.fromEntries(
    banks.flatMap((cuts, index) => index > 0 && cuts ? [[formBankProfiles[index], cuts]] : [])));
  activeFormBanks = material.map(({ active }) => formBankProfiles[active]);
  formMaterialDirty = scene !== formState.currentScene;
  let changed = false;
  for (const [source, { banks: [slices], blade }] of material.entries()) {
    bladeState[source] = blade;
    const current = currentCuts(source);
    if (slices.length === current.length && slices.every(([start, end], index) =>
      start === current[index][0] && end === current[index][1])) continue;
    const control = sourceControls[source];
    const first = Math.min(...slices.map(cut => cut[0]));
    const last = Math.max(...slices.map(cut => cut[1]));
    authoredCuts[source] = slices;
    setCountValue(source, slices.length);
    control.count.value = String(slices.length);
    control.start.value = (first * 100).toFixed(1);
    control.end.value = (last * 100).toFixed(1);
    waveRegions[source] = [first, last];
    waveSelections[source] = null;
    setSlices(source);
    drawWave(source);
    changed = true;
  }
  syncBladeButtons();
  if (changed) showPattern();
}
async function applyBladeEdit(command) {
  const instance = await openEngine();
  const { bladeApplied } = await instance.send([command]);
  applyFormMaterialSnapshot(await instance.inspectFormMaterial());
  return bladeApplied;
}
async function syncAutomaticFormMaterial(instance) {
  formMaterialPending = true;
  try {
    const snapshot = await instance.inspectFormMaterial();
    if (busy || instance !== engine || snapshot.id < instance.lastCommandId) return;
    applyFormMaterialSnapshot(snapshot);
  } catch (error) {
    formMaterialDirty = false;
    announce(errorText(error));
  } finally {
    formMaterialPending = false;
  }
}
async function sendFormMaterialCommand(instance, command) {
  await instance.send([command]);
  applyFormMaterialSnapshot(await instance.inspectFormMaterial());
}
function stepFormHistory(from, to) {
  if (!from.length) return;
  return withBusy(async () => {
    const restored = normalizedFormState({ ...formState, scenes: from.at(-1), completed: false });
    const instance = await openEngine();
    await instance.send([formRestoreCommand(restored, true)]);
    to.push(formState.scenes);
    from.pop();
    formState = restored;
    showFormControls();
    applyFormMaterialSnapshot(await instance.inspectFormMaterial());
  });
}

function assistedFlags() {
  return Number(assisted.enabled) | (Number(assisted.chooseSource) << 1)
    | (Number(assisted.changeOrder) << 2) | (Number(assisted.editRegion) << 3)
    | (Number(assisted.editSlices) << 4) | (Number(assisted.autoMix) << 5)
    | (Number(assisted.applyTransform) << 6) | (Number(assisted.useGaps) << 7)
    | (Number(assisted.changePitch) << 8) | (Number(assisted.useFragments) << 9)
    | (Number(assisted.repeat) << 10);
}
function motifLockFlags() {
  return Number(motifLocks.source) | (Number(motifLocks.cuts) << 1)
    | (Number(motifLocks.pattern) << 2) | (Number(motifLocks.transform) << 3)
    | (Number(motifLocks.pitch) << 4) | (Number(motifLocks.gap) << 5)
    | (Number(motifLocks.mix) << 6) | (Number(motifLocks.voices) << 7);
}
function assistedCommands(restoreRng = true) {
  const commands = [['assistedSettings', assistedFlags(), 0,
    assisted.minBpm, assisted.maxBpm, assisted.variation],
  ['motifLocks', motifLockFlags()]];
  if (restoreRng)
    commands.push(['assistedSeed', 0, 0, assistedSeed, assistedState, assistedCursor]);
  return commands;
}
const assistedValuePairs = [
  ['minBpm', 'assisted-min-slider', 'assisted-min'],
  ['maxBpm', 'assisted-max-slider', 'assisted-max'],
  ['variation', 'assisted-variation', 'assisted-variation-value']
].map(([field, slider, numeric]) => ({ field, slider: byId(slider), numeric: byId(numeric) }));

function showAssistedControls() {
  byId('assisted-enable').setAttribute('aria-pressed', String(assisted.enabled));
  byId('assisted-enable').textContent = translate(assisted.enabled ? 'AUTO ON' : 'AUTO');
  byId('assisted-repeat').setAttribute('aria-pressed', String(assisted.repeat));
  for (const [field, value] of Object.entries(assisted)) {
    const control = field === 'enabled' || field === 'repeat'
      ? null : document.querySelector(`[data-assisted="${field}"]`);
    if (control) control.setAttribute('aria-pressed', String(Boolean(value)));
  }
  for (const { field, slider, numeric } of assistedValuePairs)
    slider.value = numeric.value = assisted[field];
  byId('assisted-seed').value = assistedSeed.toString(16).toUpperCase().padStart(8, '0');
  byId('assisted-rng').textContent = `${translate('CURSOR')} ${assistedCursor}`;
  byId('assisted-status').textContent = translate(assisted.enabled ? 'AUTO ON' : 'AUTO OFF');
  for (const [field, value] of Object.entries(motifLocks))
    document.querySelector(`[data-motif-lock="${field}"]`).setAttribute('aria-pressed', String(value));
  showMotifControls();
}
function defaultMotifName(slot) { return `MOTIF ${String(slot + 1).padStart(2, '0')}`; }
function showMotifControls() {
  document.querySelectorAll('[data-motif-slot]').forEach((button, index) => {
    const occupied = Boolean(motifSlots[index]);
    button.textContent = `${index + 1}${occupied ? '*' : ''}`;
    button.setAttribute('aria-pressed', String(index === selectedMotif));
  });
  const snapshot = motifSlots[selectedMotif];
  byId('motif-name').value = snapshot?.name ?? defaultMotifName(selectedMotif);
  byId('motif-info').textContent = snapshot
    ? `${translate('STORED · PATTERN')} ${String(Number(snapshot.currentPattern ?? 0) + 1).padStart(2, '0')}`
    : translate('EMPTY SLOT');
  for (const id of ['motif-recall', 'motif-vary', 'motif-delete']) byId(id).disabled = !snapshot;
}
function nextMotifRandom() {
  motifVariationState = (motifVariationState + 0x6d2b79f5) >>> 0;
  let mixed = motifVariationState;
  mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1) >>> 0;
  mixed ^= (mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)) >>> 0;
  mixed >>>= 0;
  return (mixed ^ (mixed >>> 14)) >>> 0;
}
function motifRandom() { return nextMotifRandom() / 4294967296; }
function normalizedAssisted(value = {}) {
  const defaults = defaultAssisted();
  const result = { ...defaults };
  for (const key of Object.keys(defaults)) {
    if (key === 'minBpm' || key === 'maxBpm' || key === 'variation') continue;
    result[key] = Boolean(value[key] ?? defaults[key]);
  }
  result.minBpm = Math.max(20, Math.min(400, Math.round(Number(value.minBpm ?? defaults.minBpm))));
  result.maxBpm = Math.max(20, Math.min(400, Math.round(Number(value.maxBpm ?? defaults.maxBpm))));
  if (result.minBpm > result.maxBpm) [result.minBpm, result.maxBpm] = [result.maxBpm, result.minBpm];
  result.variation = Math.max(0, Math.min(100, Math.round(Number(value.variation ?? defaults.variation))));
  return result;
}
function currentMixerChannel(index) {
  const control = sourceControls[index];
  return { level: number(control.level), pan: number(control.pan), width: number(control.width),
    mute: control.mute.checked, solo: control.solo.checked };
}
function encodeVoiceState(voice) {
  return { enabled: voice.enabled, source: voice.source === 1 ? 'B' : 'A',
    division: voice.division, pattern: voice.pattern.slice(0, voice.patternLength),
    focusStart: voice.focusStart * 100, focusEnd: voice.focusEnd * 100,
    pitch: voice.pitch, level: voice.level, pan: voice.pan,
    attack: voice.attack * 1000, release: voice.release * 1000 };
}
function motifSourceState(index) {
  const slices = currentCuts(index).map(cut => [...cut]);
  return { region: [slices[0]?.[0] ?? 0, slices.at(-1)?.[1] ?? 1], slices,
    sliceCuts: slices.slice(1).map(cut => cut[0]), randomLimit: Math.max(1, slices.length),
    currentSlice: 0, selection: slices[0] ?? [0, 1], editMode: 'region' };
}
function captureMotifSnapshot() {
  const scene = settings();
  return { name: byId('motif-name').value.trim().slice(0, 28) || defaultMotifName(selectedMotif),
    capturedAt: new Date().toISOString(), activeSource: activeSourceIndex ? 'B' : 'A',
    currentPattern: pattern, pattern: [...patterns[pattern]], cellMemory: [...patternMemory[pattern]],
    sources: { A: motifSourceState(0), B: motifSourceState(1) },
    bpm: scene[0][3], tmode: scene[0][1],
    timing: { mode: timingModes[scene[1][1]], jitter: scene[1][3], seed: scene[1][4] },
    pitch: scene[2][3], pitchMode: scene[2][4],
    mixer: { A: currentMixerChannel(0), B: currentMixerChannel(1),
      balance: scene[3][3], autoEnabled: false },
    voices: virtualVoices.map(encodeVoiceState) };
}
function motifVoiceCommands(voices) {
  return voices.flatMap((voice, index) => {
    const properties = Object.entries({ enabled: Number(voice.enabled), source: voice.source === 'B' ? 1 : 0,
      division: voice.division, patternLength: voice.pattern?.length ?? 8,
      focusStart: Number(voice.focusStart ?? 0) / 100,
      focusEnd: Number(voice.focusEnd ?? 100) / 100, pitch: voice.pitch ?? 0,
      level: voice.level ?? .28, pan: voice.pan ?? 0,
      attack: Number(voice.attack ?? 8) / 1000, release: Number(voice.release ?? 80) / 1000 });
    const commands = properties.map(([name, value]) => ['voice', index, voiceProperties[name], Number(value)]);
    for (let step = 0; step < 16; ++step)
      commands.push(['voiceCell', index, step, Number(voice.pattern?.[step] ?? (step < 8 ? step : 0))]);
    return commands;
  });
}
async function applyMotif(vary = false) {
  const snapshot = motifSlots[selectedMotif];
  if (!snapshot) return;
  const instance = await openEngine();
  const commands = [];
  if (patternTransform) {
    commands.push(['commitTransform', patternTransform.patternIndex]);
    patternTransform = null;
  }
  for (const [index, sourceKey] of ['A', 'B'].entries()) {
    const cuts = snapshot.sources?.[sourceKey]?.slices;
    if (!Array.isArray(cuts) || !cuts.length) continue;
    authoredCuts[index] = cuts.map(cut => [Number(cut[0]), Number(cut[1])]);
    bladeState[index] = null;
    sourceControls[index].start.value = String(cuts[0][0] * 100);
    sourceControls[index].end.value = String(cuts.at(-1)[1] * 100);
    setCountValue(index, cuts.length);
    sourceControls[index].count.value = String(cuts.length);
    setSlices(index);
    drawWave(index);
    commands.push(...sliceCommands(index));
  }
  const targetPattern = Math.max(0, Math.min(9, Number(snapshot.currentPattern) || 0));
  const row = Array.from({ length: 8 }, (_, step) => Math.max(0, Math.min(256,
    Number(snapshot.pattern?.[step]) || 0)));
  patterns[targetPattern] = row;
  const memory = Array.from({ length: 8 }, (_, step) => Boolean(snapshot.cellMemory?.[step]));
  memory.forEach((value, step) => commands.push(['memory', targetPattern, step, Number(value)]));
  patternMemory[targetPattern] = memory;
  row.forEach((value, step) => commands.push(['cell', targetPattern, step, value]));
  pattern = targetPattern;
  commands.push(['pattern', targetPattern], ['selectSource', snapshot.activeSource === 'B' ? 1 : 0]);
  activeSourceIndex = snapshot.activeSource === 'B' ? 1 : 0;
  byId('bpm').value = snapshot.bpm ?? 120;
  syncTempoControl();
  byId('division').value = snapshot.tmode ?? 0;
  byId('timing').value = timingModes.indexOf(snapshot.timing?.mode ?? 'GRID');
  byId('jitter').value = snapshot.timing?.jitter ?? 18;
  syncJitterControl();
  if (Number.isFinite(Number(snapshot.timing?.seed)))
    timingSeed = Number(snapshot.timing.seed) >>> 0;
  showTimingSeed();
  byId('pitch').value = snapshot.pitch ?? 0;
  pitchWet = snapshot.pitchMode ?? 0;
  showHeritageControls();
  if (Number.isFinite(Number(snapshot.timing?.seed))) {
    timingSeed = Number(snapshot.timing.seed) >>> 0;
    showTimingSeed();
  }
  const mixer = snapshot.mixer ?? {};
  for (const [index, sourceKey] of ['A', 'B'].entries()) {
    const channel = mixer[sourceKey] ?? {};
    const control = sourceControls[index];
    control.level.value = channel.level ?? 1;
    control.pan.value = channel.pan ?? 0;
    control.width.value = channel.width ?? 1;
    control.mute.checked = Boolean(channel.mute);
    control.solo.checked = Boolean(channel.solo);
    commands.push(mix(index));
  }
  byId('balance').value = mixer.balance ?? 0;
  syncMixerValues();
  commands.push(...settings(), ...motifVoiceCommands(snapshot.voices ?? []));
  showSources();
  showPattern();
  await instance.send(commands);
  if (vary) {
    const variationCommands = varyMotifState();
    if (variationCommands.length) await instance.send(variationCommands);
  }
  announce(`MOTIF ${selectedMotif + 1} ${vary ? 'VARIED' : 'RECALLED'} · ${snapshot.name}`);
}
function varyMotifState() {
  const commands = [];
  const row = [...patterns[pattern]];
  if (!motifLocks.pattern) {
    const editable = row.map((_, index) => index).filter(index => !patternMemory[pattern][index]);
    const changes = Math.min(editable.length, 1 + Math.floor(motifRandom() * 3));
    for (let change = 0; change < changes; ++change) {
      const choice = change + Math.floor(motifRandom() * (editable.length - change));
      [editable[change], editable[choice]] = [editable[choice], editable[change]];
      const step = editable[change];
      if (motifLocks.gap && row[step] === 256) continue;
      const source = motifLocks.source ? activeSourceIndex : Number(motifRandom() >= .5);
      const count = Math.max(1, number(sourceControls[source].count));
      row[step] = source * 128 + Math.floor(motifRandom() * count);
    }
    patterns[pattern] = row;
    row.forEach((cell, step) => commands.push(['cell', pattern, step, cell]));
  }
  if (!motifLocks.pitch && motifRandom() < .55) {
    const offsets = [-5, -3, -2, 2, 3, 5];
    byId('pitch').value = Math.max(-12, Math.min(11,
      number(byId('pitch')) + offsets[Math.floor(motifRandom() * offsets.length)]));
    pitchWet = 1;
    showHeritageControls();
    commands.push(['pitch', 0, 0, number(byId('pitch')), pitchWet]);
  }
  if (!motifLocks.mix && motifRandom() < .65) {
    byId('balance').value = Math.max(-1, Math.min(1, number(byId('balance')) + (motifRandom() - .5) * .34));
    for (const control of sourceControls) {
      control.pan.value = Math.max(-1, Math.min(1, number(control.pan) + (motifRandom() - .5) * .28));
      control.width.value = Math.max(0, Math.min(2, number(control.width) + (motifRandom() - .5) * .30));
    }
    syncMixerValues();
    commands.push(mix(0), mix(1), ['balance', 0, 0, number(byId('balance'))]);
  }
  showPattern();
  return commands;
}
showAssistedControls();

byId('assisted-enable').addEventListener('click', doAction(async () => {
  assisted.enabled = !assisted.enabled;
  showAssistedControls();
  await edit(assistedCommands(false));
}));
byId('assisted-repeat').addEventListener('click', doAction(async () => {
  assisted.repeat = !assisted.repeat;
  showAssistedControls();
  await edit(assistedCommands(false));
}));
document.querySelectorAll('[data-assisted]').forEach(button => button.addEventListener('click', doAction(async () => {
  const key = button.dataset.assisted;
  assisted[key] = !assisted[key];
  showAssistedControls();
  await edit(assistedCommands(false));
})));
for (const { field, slider, numeric } of assistedValuePairs) {
  slider.addEventListener('input', () => { numeric.value = slider.value; });
  numeric.addEventListener('input', () => {
    if (Number.isFinite(numeric.valueAsNumber)) slider.value = numeric.value;
  });
  const applyValue = doAction(async ({ target }) => {
    const value = formControlValue(target, assisted[field]);
    assisted = normalizedAssisted({ ...assisted, [field]: value });
    showAssistedControls();
    await edit(assistedCommands(false));
  });
  slider.addEventListener('change', applyValue);
  numeric.addEventListener('change', applyValue);
}
byId('assisted-apply-seed').addEventListener('click', doAction(async () => {
  const text = byId('assisted-seed').value.trim().replace(/^0x/i, '');
  if (!/^[\da-f]{1,8}$/i.test(text)) throw new Error('Use uma seed hexadecimal de 1 a 8 dígitos.');
  assistedSeed = Number.parseInt(text, 16) >>> 0;
  assistedState = assistedSeed;
  assistedCursor = 0;
  showAssistedControls();
  await edit([['assistedSeed', 0, 0, assistedSeed]]);
  announce(`ASSISTED SEED ${assistedSeed.toString(16).toUpperCase().padStart(8, '0')}`);
}));
byId('assisted-rewind').addEventListener('click', doAction(async () => {
  assistedState = assistedSeed;
  assistedCursor = 0;
  showAssistedControls();
  await edit([['assistedSeed', 0, 0, assistedSeed]]);
  announce('ASSISTED DECISION SEQUENCE REWOUND');
}));
byId('assisted-next').addEventListener('click', doAction(async () => {
  const instance = await openEngine();
  await instance.send([['assistedNext']]);
  if (assisted.enabled) {
    applyRuntimeProject(await instance.inspectRuntimeState());
  }
  announce('ASSISTED · NEXT DECISION');
}));
byId('assisted-keep').addEventListener('click', doAction(async () => {
  const instance = await openEngine();
  await instance.send([['assistedKeep']]);
  announce('ASSISTED CUTS KEPT');
}));
byId('assisted-restore').addEventListener('click', doAction(async () => {
  const instance = await openEngine();
  await instance.send([['assistedRestore']]);
  applyRuntimeProject(await instance.inspectRuntimeState());
  announce('ASSISTED CUTS RESTORED');
}));
document.querySelectorAll('[data-motif-slot]').forEach(button => button.addEventListener('click', () => {
  selectedMotif = Number(button.dataset.motifSlot);
  showMotifControls();
}));
document.querySelectorAll('[data-motif-lock]').forEach(button => button.addEventListener('click', doAction(async () => {
  const key = button.dataset.motifLock;
  motifLocks[key] = !motifLocks[key];
  showAssistedControls();
  await edit([['motifLocks', motifLockFlags()]]);
})));
byId('motif-capture').addEventListener('click', () => {
  motifSlots[selectedMotif] = captureMotifSnapshot();
  showMotifControls();
  announce(`MOTIF ${selectedMotif + 1} CAPTURED · ${motifSlots[selectedMotif].name}`);
});
byId('motif-recall').addEventListener('click', doAction(() => applyMotif(false)));
byId('motif-vary').addEventListener('click', doAction(() => applyMotif(true)));
byId('motif-delete').addEventListener('click', () => {
  motifSlots[selectedMotif] = null;
  showMotifControls();
  announce(`MOTIF ${selectedMotif + 1} DELETED`);
});
byId('motif-name').addEventListener('change', () => {
  if (motifSlots[selectedMotif]) {
    motifSlots[selectedMotif].name = byId('motif-name').value.trim().slice(0, 28)
      || defaultMotifName(selectedMotif);
    showMotifControls();
  }
});

async function inspectPattern(syncTransformControls = true) {
  if (!engine) return;
  const result = await (await engine.ready).inspectPattern(pattern);
  patterns[pattern] = result.row;
  patternMemory[pattern] = result.memory;
  showPattern(syncTransformControls);
}

function fullState() {
  const cells = patterns.flatMap((row, i) => row.map((code, step) =>
    ['cell', i, step, patternTransform?.patternIndex === i
      ? patternTransform.base[step] : code]));
  const memory = patternMemory.flatMap((row, index) => row.map((enabled, step) =>
    ['memory', index, step, Number(enabled)]));
  const transform = patternTransform ? [['transform', patternTransform.patternIndex, 1,
    patternTransform.mutationAmount, patternTransform.erosionAmount,
    patternTransform.deconstructAmount]] : [];
  const trace = [['clearTrace'], ...tracePoints.map(point =>
    ['tracePoint', 1, 0, point.t, point.bpm, point.pitch])];
  return [...settings(), ['selectSource', activeSourceIndex], ['commitTransform'], ...cells, ...memory, ...transform, ...trace, ['pattern', pattern],
    mix(0), mix(1),
    ...virtualVoices.flatMap((voice, index) => [
      ...Object.entries(voiceProperties).map(([name, property]) =>
        ['voice', index, property, voice[name]]),
      ...voice.pattern.map((value, step) => ['voiceCell', index, step, value])
    ]), ...formBankCommands(), formRestoreCommand(formState),
    ...sliceCommands(0), ...sliceCommands(1), ...assistedCommands()];
}

async function decode(instance, file, index) {
  if (!file) return { index, left: null, right: null };
  if (file.size > maxFileBytes) throw new Error(`${file.name} excede 32 MiB.`);
  const original = await file.arrayBuffer();
  const bytes = normalizeAiff(original);
  const seconds = instance.maxFrames / instance.context.sampleRate;
  const media = bytes === original ? file : new Blob([bytes], { type: 'audio/wav' });
  const duration = await audioDuration(media, file.name);
  if (duration > seconds)
    throw new Error(`${file.name}: escolha um áudio de até ${Math.floor(seconds)} segundos.`);
  let audio;
  try {
    audio = await instance.context.decodeAudioData(bytes);
  } catch {
    throw new Error(`O navegador não conseguiu decodificar ${file.name}.`);
  }
  if (!audio.length || audio.length > instance.maxFrames || audio.numberOfChannels > 2)
    throw new Error(`${file.name}: escolha um áudio mono ou estéreo de até ${Math.floor(instance.maxFrames / audio.sampleRate)} segundos.`);
  const left = audio.getChannelData(0).slice();
  const right = audio.getChannelData(Math.min(1, audio.numberOfChannels - 1)).slice();
  return { index, left, right, duration: audio.duration };
}

async function audioDuration(file, name) {
  const player = document.createElement('audio');
  const url = URL.createObjectURL(file);
  let timer;
  try {
    return await new Promise((resolve, reject) => {
      const failure = () => reject(new Error(`O navegador não conseguiu ler ${name}.`));
      timer = setTimeout(failure, 8000);
      player.preload = 'metadata';
      player.onloadedmetadata = () => {
        if (Number.isFinite(player.duration) && player.duration > 0) resolve(player.duration);
        else failure();
      };
      player.onerror = failure;
      player.src = url;
    });
  } finally {
    clearTimeout(timer);
    player.removeAttribute('src');
    player.load();
    URL.revokeObjectURL(url);
  }
}

let trackMasterSource = null;
let trackMasterBusy = false;
let trackMasterPrepared = null;
let trackMasterPreviewContext = null;
let trackMasterAudition = null;
let trackMasterAuditionGain = null;
const trackMasterParameterIds = [
  'track-trim', 'track-high-pass', 'track-low', 'track-presence', 'track-high',
  'track-threshold', 'track-ratio', 'track-width', 'track-saturation', 'track-ceiling'
];
const trackMasterMetrics = [
  ['peak', 2, value => `${value.toFixed(2)} dBFS`],
  ['rms', 4, value => `${value.toFixed(2)} dBFS`],
  ['lufs', 5, value => `${value.toFixed(2)} LUFS EST.`],
  ['crest', 6, value => `${value.toFixed(2)} dB`],
  ['correlation', 7, value => value.toFixed(3)],
  ['headroom', 8, value => `${value.toFixed(2)} dB`]
];

function showTrackMasterMetrics(values, offset) {
  for (const [name, metric, format] of trackMasterMetrics) {
    const value = Number(values[offset + metric]);
    byId(`track-${offset ? 'master' : 'source'}-${name}`).textContent =
      Number.isFinite(value) ? format(value) : '—';
  }
}

function resetTrackMasterMetrics(includeSource = true) {
  const groups = includeSource ? ['source', 'master'] : ['master'];
  for (const group of groups)
    for (const [name] of trackMasterMetrics)
      byId(`track-${group}-${name}`).textContent = '—';
}

function setTrackMasterStatus(message) {
  byId('track-master-status').textContent = translate(message);
}

function updateTrackMasterAbControls() {
  byId('track-master-prepare-ab').disabled = !trackMasterSource || trackMasterBusy;
  byId('track-master-play-original').disabled = !trackMasterSource || trackMasterBusy;
  byId('track-master-play-master').disabled = !trackMasterPrepared || trackMasterBusy;
  byId('track-master-stop-ab').disabled = !trackMasterAudition;
}

function stopTrackMasterAudition() {
  const audition = trackMasterAudition;
  trackMasterAudition = null;
  if (audition) {
    audition.onended = null;
    try { audition.stop(); } catch { /* It may have ended already. */ }
    audition.disconnect();
  }
  trackMasterAuditionGain?.disconnect();
  trackMasterAuditionGain = null;
  updateTrackMasterAbControls();
}

async function decodeTrackMasterFile(file) {
  if (!file) return;
  if (file.size > maxFileBytes) throw new Error(`${file.name} excede 32 MiB.`);
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) throw new Error('TRACK MASTER requer um navegador com AudioContext.');
  let context;
  try {
    context = new Audio({ sampleRate: 48000, latencyHint: 'playback' });
  } catch {
    context = new Audio({ latencyHint: 'playback' });
  }
  try {
    const original = await file.arrayBuffer();
    const bytes = normalizeAiff(original);
    const audio = await context.decodeAudioData(bytes);
    if (!audio.length || audio.length > 3_000_000 || audio.numberOfChannels > 2
        || audio.sampleRate < 8000 || audio.sampleRate > 192000)
      throw new Error('TRACK MASTER exige áudio mono ou estéreo, até 3.000.000 frames e 8–192 kHz.');
    const channels = audio.numberOfChannels;
    trackMasterSource = {
      name: file.name,
      sampleRate: audio.sampleRate,
      left: audio.getChannelData(0).slice(),
      right: audio.getChannelData(Math.min(1, channels - 1)).slice()
    };
    trackMasterPrepared = null;
    stopTrackMasterAudition();
    byId('track-master-source-info').textContent =
      `${file.name} · ${audio.sampleRate} Hz · ${audio.length} frames`;
    byId('track-master-analyze').disabled = false;
    byId('track-master-render').disabled = false;
    updateTrackMasterAbControls();
    resetTrackMasterMetrics();
    setTrackMasterStatus('TRACK MASTER SOURCE LOADED');
    announce('TRACK MASTER SOURCE LOADED');
  } finally {
    await context.close().catch(() => {});
  }
}

function trackMasterParameters() {
  return trackMasterParameterIds.map(id => Number(byId(id).value));
}

const trackMasterRecipeFields = [
  ['trim', -12, 12], ['hpf', 15, 120], ['low', -6, 6], ['presence', -6, 6],
  ['high', -6, 6], ['threshold', -30, -2], ['ratio', 1, 8], ['width', 0, 2],
  ['saturation', 0, 1], ['ceiling', -6, 0]
];

function normalizedTrackMasterRecipe(json) {
  if (!json || json.format !== 'navalha-master-recipe' || json.version !== 1
      || !json.parameters || typeof json.parameters !== 'object' || Array.isArray(json.parameters))
    throw new Error('Unsupported MASTER recipe format or version');
  const parameters = {};
  for (const [name, minimum, maximum] of trackMasterRecipeFields) {
    const value = json.parameters[name];
    if (typeof value !== 'number' || !Number.isFinite(value)
        || value < minimum || value > maximum)
      throw new Error('Invalid MASTER recipe parameter');
    parameters[name] = value;
  }
  if (json.source !== undefined && typeof json.source !== 'string')
    throw new Error('Invalid MASTER recipe source');
  if (json.createdAt !== undefined && typeof json.createdAt !== 'string')
    throw new Error('Invalid MASTER recipe date');
  return parameters;
}

function trackMasterRecipeJson() {
  const parameters = trackMasterParameters();
  const fields = Object.fromEntries(trackMasterRecipeFields.map(([name], index) =>
    [name, parameters[index]]));
  return `${JSON.stringify({ format: 'navalha-master-recipe', version: 1,
    appVersion: '0.28.1', source: trackMasterSource?.name ?? '',
    createdAt: new Date().toISOString(),
    metering: 'internal-estimate-not-EBU-certified', parameters: fields }, null, 2)}\n`;
}

byId('track-master-save-recipe').addEventListener('click', doAction(() => {
  const stem = (trackMasterSource?.name ?? 'Navalha2-Master-Recipe')
    .replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-');
  download(new Blob([trackMasterRecipeJson()], { type: 'application/json' }), `${stem}.navalha-master.json`);
  announce('MASTER RECIPE SAVED');
}));

byId('track-master-load-recipe').addEventListener('click', () =>
  byId('track-master-recipe-file').click());
byId('track-master-recipe-file').addEventListener('change', doAction(async ({ target }) => {
  const file = target.files?.[0];
  target.value = '';
  if (!file) return;
  if (file.size > 1024 * 1024) throw new Error('MASTER recipe exceeds the 1 MiB web limit.');
  const json = JSON.parse(await file.text());
  const parameters = normalizedTrackMasterRecipe(json);
  const values = trackMasterRecipeFields.map(([name]) => parameters[name]);
  for (const [index, id] of trackMasterParameterIds.entries()) {
    const input = byId(id);
    input.value = values[index];
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  announce('MASTER RECIPE LOADED');
}));

function runTrackMaster(mode, parameters = trackMasterParameters()) {
  if (!trackMasterSource) throw new Error('Load a track before TRACK MASTER.');
  if (trackMasterBusy) throw new Error('TRACK MASTER is already processing.');
  trackMasterBusy = true;
  byId('track-master-panel').setAttribute('aria-busy', 'true');
  byId('track-master-analyze').disabled = true;
  byId('track-master-render').disabled = true;
  byId('track-master-file').disabled = true;
  trackMasterParameterIds.forEach(id => { byId(id).disabled = true; });
  updateTrackMasterAbControls();
  setTrackMasterStatus(mode === 'analyze' ? 'TRACK MASTER ANALYZING' : 'TRACK MASTER RENDERING');
  const worker = new Worker(new URL('./master-worker.js', import.meta.url), { type: 'module' });
  const source = trackMasterSource;
  const left = source.left.slice();
  const right = source.right.slice();
  return new Promise((resolve, reject) => {
    let timer;
    const finish = (error, value) => {
      clearTimeout(timer);
      worker.terminate();
      trackMasterBusy = false;
      byId('track-master-panel').setAttribute('aria-busy', 'false');
      byId('track-master-analyze').disabled = !trackMasterSource;
      byId('track-master-render').disabled = !trackMasterSource;
      byId('track-master-file').disabled = false;
      trackMasterParameterIds.forEach(id => { byId(id).disabled = false; });
      updateTrackMasterAbControls();
      if (error) reject(error);
      else resolve(value);
    };
    timer = setTimeout(() => finish(
      new Error('TRACK MASTER exceeded its 120-second limit.')), 120_000);
    worker.onerror = event => finish(new Error(event.message));
    worker.onmessage = ({ data }) => {
      if (data.error) finish(new Error(data.error));
      else finish(null, data);
    };
    worker.postMessage({
      id: 1, mode, sampleRate: source.sampleRate, left, right,
      parameters
    }, [left.buffer, right.buffer]);
  });
}

byId('track-master-file').addEventListener('change', doAction(async ({ target }) => {
  const file = target.files?.[0];
  target.value = '';
  if (!file) return;
  setTrackMasterStatus('TRACK MASTER LOADING');
  try {
    await decodeTrackMasterFile(file);
  } catch (error) {
    trackMasterSource = null;
    byId('track-master-source-info').textContent = translate('No TRACK MASTER source loaded');
    byId('track-master-analyze').disabled = true;
    byId('track-master-render').disabled = true;
    trackMasterPrepared = null;
    stopTrackMasterAudition();
    updateTrackMasterAbControls();
    resetTrackMasterMetrics();
    throw error;
  }
}));

for (const id of trackMasterParameterIds) {
  const input = byId(id);
  const output = input.parentElement.querySelector('output');
  const decimals = Number(input.step) < 0.1 ? 2 : Number(input.step) < 1 ? 1 : 0;
  input.addEventListener('input', () => {
    output.value = Number(input.value).toFixed(decimals);
    output.textContent = output.value;
    resetTrackMasterMetrics(false);
    if (trackMasterPrepared) {
      trackMasterPrepared = null;
      stopTrackMasterAudition();
      byId('track-master-ab-status').textContent = translate(
        'A/B PREPARATION INVALIDATED · PREPARE AGAIN');
      updateTrackMasterAbControls();
    }
  });
}

byId('track-master-analyze').addEventListener('click', doAction(async () => {
  const result = await runTrackMaster('analyze');
  showTrackMasterMetrics(result.metrics, 0);
  setTrackMasterStatus('TRACK MASTER ANALYSIS COMPLETE');
  announce('TRACK MASTER ANALYSIS COMPLETE');
}));

byId('track-master-render').addEventListener('click', doAction(async () => {
  const result = await runTrackMaster('render');
  showTrackMasterMetrics(result.metrics, 0);
  showTrackMasterMetrics(result.metrics, 9);
  const wav = encodeStereoPcm24(trackMasterSource.sampleRate, result.left, result.right);
  const stem = trackMasterSource.name.replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-');
  download(wav, `Navalha2-Master-${stem}.wav`);
  setTrackMasterStatus('TRACK MASTER RENDERED PCM24');
  announce('TRACK MASTER RENDERED PCM24');
}));

byId('track-master-prepare-ab').addEventListener('click', doAction(async () => {
  if (recording) throw new Error(translate('STOP A/B BEFORE RECORDING'));
  stopTrackMasterAudition();
  const result = await runTrackMaster('render');
  trackMasterPrepared = {
    left: result.left, right: result.right,
    originalLufs: Number(result.metrics[5]), masterLufs: Number(result.metrics[14])
  };
  showTrackMasterMetrics(result.metrics, 0);
  showTrackMasterMetrics(result.metrics, 9);
  byId('track-master-ab-status').textContent = translate(
    'A/B PREPARED · MATCH ONLY ATTENUATES');
  updateTrackMasterAbControls();
  announce('A/B PREPARED · MATCH ONLY ATTENUATES');
}));

async function playTrackMasterAudition(master) {
  if (recording) throw new Error(translate('STOP A/B BEFORE RECORDING'));
  if (!trackMasterSource || (master && !trackMasterPrepared))
    throw new Error(master ? 'PREPARE A/B BEFORE PLAYING MASTER' : 'Load a track before TRACK MASTER.');
  stopTrackMasterAudition();
  if (engine) await (await engine.ready).send([['stop']]);
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) throw new Error(translate('AUDIO PREVIEW NOT AVAILABLE'));
  trackMasterPreviewContext ??= new Audio({ sampleRate: trackMasterSource.sampleRate,
    latencyHint: 'playback' });
  await trackMasterPreviewContext.resume();
  const channels = master ? trackMasterPrepared : trackMasterSource;
  const buffer = trackMasterPreviewContext.createBuffer(2, channels.left.length,
    trackMasterSource.sampleRate);
  buffer.copyToChannel(channels.left, 0);
  buffer.copyToChannel(channels.right, 1);
  const source = trackMasterPreviewContext.createBufferSource();
  const gain = trackMasterPreviewContext.createGain();
  let attenuationDb = 0;
  if (byId('track-master-match').checked && trackMasterPrepared) {
    const selected = master ? trackMasterPrepared.masterLufs : trackMasterPrepared.originalLufs;
    const other = master ? trackMasterPrepared.originalLufs : trackMasterPrepared.masterLufs;
    attenuationDb = Math.min(0, other - selected);
  }
  gain.gain.value = 0.70 * (10 ** (attenuationDb / 20));
  source.buffer = buffer;
  source.connect(gain).connect(trackMasterPreviewContext.destination);
  source.onended = () => {
    if (trackMasterAudition === source) {
      trackMasterAudition = null;
      trackMasterAuditionGain?.disconnect();
      trackMasterAuditionGain = null;
      updateTrackMasterAbControls();
    }
  };
  trackMasterAudition = source;
  trackMasterAuditionGain = gain;
  source.start();
  updateTrackMasterAbControls();
  const label = master ? 'PLAY MASTER' : 'PLAY ORIGINAL';
  const suffix = byId('track-master-match').checked && trackMasterPrepared
    ? ` · ${translate('MATCH')} ${attenuationDb.toFixed(1)} dB`
    : ` · ${translate('UNMATCHED')}`;
  byId('track-master-ab-status').textContent = `${translate(label)}${suffix}`;
  announce(`${translate(label)}${suffix}`);
}

byId('track-master-play-original').addEventListener('click', doAction(() =>
  playTrackMasterAudition(false)));
byId('track-master-play-master').addEventListener('click', doAction(() =>
  playTrackMasterAudition(true)));
byId('track-master-stop-ab').addEventListener('click', doAction(() => {
  stopTrackMasterAudition();
  byId('track-master-ab-status').textContent = translate('STOP A/B');
  announce('STOP A/B');
}));

async function withBusy(action) {
  if (busy) return;
  busy = true;
  const enabled = Array.from(document.querySelectorAll('button:not(:disabled, #stop), select:not(:disabled), input:not(:disabled)'));
  enabled.forEach(control => { control.disabled = true; });
  try { await action(); } finally {
    enabled.forEach(control => { control.disabled = false; });
    busy = false;
    syncBladeButtons();
    updateFormAvailability();
    voiceControls.forEach(voice => voice.updatePatternAvailability());
    refreshTakeDownload();
    updateLibrary();
  }
}

function loadFiles(replacements, configure) {
  if (recording) throw new Error('Encerre a gravação antes de trocar as fontes.');
  return withBusy(async () => {
    stopLibraryPreview(false);
    await replaceSources(replacements, configure);
  });
}

async function replaceSources(replacements, configure = () => {}, onMissing = null) {
  announce('Lendo fontes de áudio…');
  const instance = await openEngine();
  const decoded = [];
  for (const [index, file, portable = false] of replacements) {
    let source;
    try {
      source = await decode(instance, file, index);
    } catch (error) {
      if (!file || !onMissing) throw error;
      onMissing(index);
      decoded.push({ index, left: null, right: null, file: null, portable: false, wave: null });
      continue;
    }
    const wave = file
      ? { duration: source.duration, peaks: buildWaveformPeaks(source.left, source.right) }
      : null;
    decoded.push({ ...source, file, portable, wave });
  }
  await patternToolsQueue;
  applyRuntimeProject(await instance.inspectRuntimeState());
  const previous = snapshot();
  const previousCommands = fullState();
  const previousOutput = outputSettings();
  const previousAlbum = albumProject;
  const previousTrace = [traceArmed, traceRecording, traceLooping];
  let installing = false;
  try {
    for (const { index } of decoded) bladeState[index] = null;
    configure();
    const commands = fullState();
    const output = outputSettings();
    installing = true;
    await instance.send(commands, decoded.map(({ index, left, right }) => ({ index, left, right })),
      undefined, output);
  } catch (error) {
    restoreControls(previous);
    if (!installing) {
      [traceArmed, traceRecording, traceLooping] = previousTrace;
      syncTraceControls();
    }
    showSources();
    showPattern();
    if (installing && engine === instance) {
      try {
        const originals = [];
        for (const { index } of decoded) {
          const { left, right } = await decode(instance, previous.files[index], index);
          originals.push({ index, left, right });
        }
        await instance.send(previousCommands, originals, undefined, previousOutput);
      } catch (recoveryError) {
        await instance.close();
        console.error('Previous source recovery failed', recoveryError);
      }
    }
    if (installing) {
      updateWavePlayheads([-1, -1]);
      showTransportClock(false);
      nextTransportStep = 0;
      showTransportState();
      if (engine !== instance)
        throw new Error(`AUDIO ENGINE RESET · ${errorText(error)}`);
    }
    throw error;
  }
  transportElapsedMs = 0;
  transportStartedAt = null;
  nextTransportStep = 0;
  updateWavePlayheads([-1, -1]);
  showTransportClock(false);
  showTransportState();
  decoded.forEach(({ index, file, portable, wave }) => {
    files[index] = file;
    embeddedWav[index] = portable;
    waves[index] = wave;
    wavePlayheads[index] = -1;
    waveDragRanges[index] = null;
    waveRegions[index] = [number(sourceControls[index].start) / 100, number(sourceControls[index].end) / 100];
    waveSelections[index] = null;
    waveEditMode = 'region';
  });
  syncBladeButtons();
  showSources();
  showPattern();
  if (albumProject !== previousAlbum)
    saveAlbumProject().catch(() => announce('TAKE CATALOG STORAGE FAILED'));
  if (files.some(Boolean)) announce('Fontes carregadas. Pressione PLAY ou ouça uma fatia.');
}

function edit(commands) {
  if (engine) return engine.ready.then(instance => instance.send(commands));
}

function renderVoices() {
  return virtualVoices.map((voice, index) => {
    const view = byId('voice-template').content.cloneNode(true);
    const basic = view.querySelector('.voice');
    const detail = view.querySelector('.voice-detail');
    const voiceName = basic.querySelector('.voice-name');
    voiceName.id = `voice-${index}-name`;
    voiceName.textContent = `VOICE ${index + 1}`;
    basic.setAttribute('aria-labelledby', voiceName.id);
    detail.setAttribute('aria-labelledby', `${voiceName.id} voice-editor-label`);
    const fields = Object.fromEntries([
      'enabled', 'source', 'division', 'length', 'pitch', 'level', 'pan',
      'focus-start', 'focus-end', 'attack', 'release'
    ].map(name => [name, view.querySelector(`.${name === 'source' ? 'voice-source' : name}`)]));
    const ranges = Object.fromEntries(Object.entries(fields)
      .filter(([, field]) => field.type === 'number')
      .map(([name, field]) => {
        const label = field.parentElement;
        const caption = document.createElement('span');
        caption.textContent = label.textContent.trim();
        caption.id = `voice-${index}-${name}-caption`;
        const slider = field.cloneNode();
        slider.type = 'range';
        slider.className = 'voice-slider';
        for (const control of [slider, field]) control.setAttribute('aria-labelledby', caption.id);
        slider.addEventListener('input', () => { field.value = slider.value; });
        slider.addEventListener('change', () => {
          field.value = slider.value;
          field.dispatchEvent(new Event('change', { bubbles: true }));
        });
        field.addEventListener('input', () => {
          if (Number.isFinite(field.valueAsNumber)) slider.value = field.value;
        });
        const pair = document.createElement('div');
        pair.className = 'voice-range';
        label.replaceWith(pair);
        pair.append(caption, slider, field);
        return [name, slider];
      }));
    const pattern = view.querySelector('.voice-pattern');
    pattern.setAttribute('aria-labelledby', `${voiceName.id} voice-pattern-label`);
    const cells = Array.from({ length: 16 }, (_, step) => {
      const label = document.createElement('label');
      const name = document.createElement('span');
      name.className = 'step-name';
      name.textContent = `Passo ${step + 1}`;
      const input = document.createElement('input');
      input.className = 'voice-cell';
      input.type = 'number';
      input.min = '0';
      input.max = '127';
      input.step = '1';
      input.value = voice.pattern[step];
      input.setAttribute('aria-label', `Voz ${index + 1}, passo ${step + 1}, fatia`);
      input.addEventListener('change', doAction(() => {
        if (input.disabled) return;
        const value = Math.round(number(input));
        input.value = value;
        voice.pattern[step] = value;
        return edit([['voiceCell', index, step, value]]);
      }));
      label.append(name, input);
      pattern.append(label);
      return input;
    });
    function updatePatternAvailability() {
      cells.forEach((cell, step) => { cell.disabled = busy || step >= voice.patternLength; });
    }
    function showVoice() {
      fields.enabled.checked = voice.enabled;
      fields.source.value = voice.source;
      fields.division.value = voice.division;
      fields.length.value = voice.patternLength;
      fields.pitch.value = voice.pitch;
      fields.level.value = voice.level;
      fields.pan.value = voice.pan;
      fields['focus-start'].value = (voice.focusStart * 100).toFixed(1);
      fields['focus-end'].value = (voice.focusEnd * 100).toFixed(1);
      fields.attack.value = Math.round(voice.attack * 1000);
      fields.release.value = Math.round(voice.release * 1000);
      for (const [name, slider] of Object.entries(ranges)) slider.value = fields[name].value;
      cells.forEach((cell, step) => { cell.value = voice.pattern[step]; });
      updatePatternAvailability();
    }
    const names = {
      enabled: 'enabled', source: 'source', division: 'division', length: 'patternLength',
      pitch: 'pitch', level: 'level', pan: 'pan', 'focus-start': 'focusStart',
      'focus-end': 'focusEnd', attack: 'attack', release: 'release'
    };
    for (const [field, control] of Object.entries(fields)) {
      control.addEventListener('change', doAction(() => {
        const name = names[field];
        let raw = control.type === 'checkbox' ? Number(control.checked) : number(control);
        if (field in ranges) {
          ranges[field].value = raw;
          raw = ranges[field].valueAsNumber;
        }
        const scale = field === 'focus-start' || field === 'focus-end' ? 0.01
          : field === 'attack' || field === 'release' ? 0.001 : 1;
        voice[name] = control.type === 'checkbox' ? control.checked : raw * scale;
        const changed = [name];
        if (name === 'focusStart' && voice.focusStart >= voice.focusEnd)
        {
          voice.focusEnd = Math.min(1, voice.focusStart + 0.01);
          changed.push('focusEnd');
        }
        if (name === 'focusEnd' && voice.focusEnd <= voice.focusStart)
        {
          voice.focusStart = Math.max(0, voice.focusEnd - 0.01);
          changed.push('focusStart');
        }
        showVoice();
        return edit(changed.map(property =>
          ['voice', index, voiceProperties[property], Number(voice[property])]));
      }));
    }
    byId('voices').append(basic);
    byId('voice-detail-values').append(detail);
    byId('voice-patterns').append(pattern);
    showVoice();
    return { detail, pattern, showVoice, updatePatternAvailability };
  });
}

const voiceControls = renderVoices();
function showVoiceEditor() {
  const selected = number(byId('voice-editor'));
  voiceControls.forEach(({ detail, pattern }, index) => {
    detail.hidden = pattern.hidden = index !== selected;
  });
}
byId('voice-editor').addEventListener('change', showVoiceEditor);
showVoiceEditor();

function setCountValue(index, value) {
  const control = sourceControls[index].count;
  if (!Array.from(control.options).some(item => item.value === String(value)))
    control.append(option(value, value));
  control.value = value;
}

function syncBladeButtons(index) {
  sourceControls.forEach((control, source) => {
    control.undoBlade.disabled = busy || !(bladeState[source]?.[3] > 0);
    control.blade.textContent = translate('BLADE', byId('language').value);
    control.blade.setAttribute('aria-pressed', String(
      source === activeSourceIndex && waveEditMode === 'blade'));
    control.selectRegion.setAttribute('aria-pressed', String(
      source === activeSourceIndex && waveEditMode === 'region'));
    control.editSlice.setAttribute('aria-pressed', String(
      source === activeSourceIndex && waveEditMode === 'slice'));
  });
}

const waveformDisplay = document.createElement('div');
waveformDisplay.id = 'waveform-display';
waveformDisplay.className = 'waveform-display';
const waveformCanvas = document.createElement('canvas');
waveformCanvas.id = 'waveform-canvas';
waveformCanvas.setAttribute('role', 'img');
waveformCanvas.setAttribute('aria-label', translate('Formas de onda das Fontes A e B'));

const sourceControls = Array.from({ length: 2 }, (_, index) => {
  const view = byId('source-template').content.firstElementChild.cloneNode(true);
  const title = `Fonte ${'AB'[index]}`;
  const heading = view.querySelector('h2');
  heading.textContent = translate(title);
  heading.classList.add('visually-hidden');
  view.dataset.sourceIndex = String(index);
  const header = view.querySelector('.section-bar');
  header.dataset.sourceIndex = String(index);
  waveformDisplay.append(header);
  byId('sources').append(view);
  const control = { view, header, canvas: waveformCanvas,
    file: header.querySelector('input[type="file"]') };
  for (const name of ['filename', 'start', 'end', 'count', 'slice', 'level', 'pan', 'width',
    'sliceSource', 'sliceStart', 'sliceEnd', 'sliceStartSlider', 'sliceEndSlider',
    'setSlice', 'selectRegion', 'editSlice', 'blade', 'waveReadout',
    'wholeRegion', 'undoBlade', 'micro', 'mute', 'solo', 'audition', 'reverse',
    'stutter', 'burst']) {
    const selector = `.${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
    control[name] = ['filename', 'waveReadout'].includes(name)
      ? header.querySelector(selector) : view.querySelector(selector);
  }
  control.waveReadout.classList.add('visually-hidden');
  control.toolbar = view.querySelector('.wave-edit-toolbar');
  control.sliceEditor = view.querySelector('.slice-editor-row');
  control.sliceEditorHome = document.createComment('slice editor position');
  control.sliceEditor.before(control.sliceEditorHome);
  control.advancedCut = view.querySelector('.source-edit-advanced');
  control.advancedCutHome = document.createComment('advanced cut controls position');
  control.advancedCut.before(control.advancedCutHome);
  control.divideButtons = Array.from(view.querySelectorAll('.divide-region'));
  control.editor = view.querySelector('.source-editor');
  control.gestures = view.querySelector('.source-gestures');
  control.gestureHome = control.gestures.parentElement;
  control.sliceSource.addEventListener('change', () => {
    const source = number(control.sliceSource);
    selectActiveSource(source);
    sourceControls[source].sliceSource.focus({ preventScroll: true });
  });
  for (const [field, slider] of [[control.sliceStart, control.sliceStartSlider],
    [control.sliceEnd, control.sliceEndSlider]]) {
    slider.addEventListener('input', () => { field.value = slider.valueAsNumber.toFixed(3); });
    field.addEventListener('input', () => {
      if (field.valueAsNumber >= 0 && field.valueAsNumber <= 1) slider.value = field.value;
    });
  }
  control.file.addEventListener('change', doAction(() => {
    const file = control.file.files[0];
    control.file.value = '';
    if (file) { selectActiveSource(index); return loadFiles([[index, file]]); }
  }));
  view.addEventListener('dragover', event => {
    if (!event.dataTransfer.types.includes('Files')
        && !event.dataTransfer.types.includes(libraryDragType)) return;
    event.preventDefault();
    waveformDragTargetIndex = index;
    drawWave(0);
  });
  view.addEventListener('dragleave', event => {
    if (!view.contains(event.relatedTarget) && waveformDragTargetIndex === index) {
      waveformDragTargetIndex = null;
      drawWave(0);
    }
  });
  view.addEventListener('drop', doAction(event => {
    event.preventDefault();
    waveformDragTargetIndex = null;
    drawWave(0);
    const libraryIndex = Number(event.dataTransfer.getData(libraryDragType));
    const file = event.dataTransfer.types.includes(libraryDragType)
      ? libraryFiles[libraryIndex] : event.dataTransfer.files[0];
    if (file) { selectActiveSource(index); return loadFiles([[index, file]]); }
  }));
  for (const part of [control.start, control.end, control.count]) {
    part.addEventListener('change', doAction(() => {
      const start = number(control.start);
      const end = number(control.end);
      authoredCuts[index] = null;
      bladeState[index] = null;
      syncBladeButtons(index);
      if (start >= end) {
        if (part === control.end) control.start.value = Math.max(0, end - 0.1);
        else control.end.value = Math.min(100, start + 0.1);
      }
      waveRegions[index] = [number(control.start) / 100, number(control.end) / 100];
      waveSelections[index] = null;
      setSlices(index);
      showPattern();
      drawWave(index);
      return edit([divide(index)]);
    }));
  }
  control.slice.addEventListener('change', () => {
    syncSliceBounds(index);
    if (waveEditMode === 'slice') {
      const bounds = currentCuts(index)[number(control.slice)];
      if (bounds) waveSelections[index] = [...bounds];
      drawWave(index);
    }
  });
  control.setSlice.addEventListener('click', doAction(async () => {
    const cuts = currentCuts(index);
    const selected = number(control.slice);
    const [first, last] = selectedSliceRange(control);
    await edit([['slice', index, selected, first, last]]);
    cuts[selected] = [first, last];
    authoredCuts[index] = cuts;
    waveSelections[index] = [first, last];
    syncBladeButtons(index);
    syncSliceBounds(index);
    drawWave(index);
    announce(`${title} · fatia ${selected + 1} atualizada.`);
  }));
  control.selectRegion.addEventListener('click', () => {
    waveEditMode = 'region';
    syncBladeButtons();
    waveSelections[index] = [...waveRegions[index]];
    drawWave(index);
    control.canvas.style.cursor = 'crosshair';
  });
  control.editSlice.addEventListener('click', () => {
    waveEditMode = 'slice';
    syncBladeButtons();
    const bounds = currentCuts(index)[number(control.slice)];
    if (bounds) waveSelections[index] = [...bounds];
    drawWave(index);
    control.canvas.style.cursor = 'crosshair';
  });
  control.blade.addEventListener('click', () => {
    waveEditMode = waveEditMode === 'blade' ? 'region' : 'blade';
    syncBladeButtons();
    waveSelections[index] = null;
    drawWave(index);
    control.canvas.style.cursor = 'crosshair';
  });
  control.wholeRegion.addEventListener('click', () => {
    waveRegions[index] = [0, 1];
    waveSelections[index] = [0, 1];
    setSliceFields(control, 0, 1);
    waveEditMode = 'region';
    syncBladeButtons();
    drawWave(index);
    announce(`SOURCE ${'AB'[index]} · WHOLE REGION SELECTED`);
  });
  control.divideButtons.forEach(button => button.addEventListener('click', doAction(() => {
    const region = waveRegions[index];
    const count = Number(button.dataset.count);
    if (!(region[1] > region[0])) throw new Error('A região de divisão é inválida.');
    control.start.value = (region[0] * 100).toFixed(1);
    control.end.value = (region[1] * 100).toFixed(1);
    setCountValue(index, count);
    authoredCuts[index] = null;
    bladeState[index] = null;
    waveEditMode = 'region';
    setSlices(index);
    syncBladeButtons();
    drawWave(index);
    announce(`SOURCE ${'AB'[index]} · REGION DIVIDED ×${count}`);
    return edit([['divide', index, count, region[0], region[1]]]);
  })));
  control.undoBlade.addEventListener('click', doAction(() => withBusy(async () => {
    if (await applyBladeEdit(['undoBlade', index]))
      announce(`${title} · último corte desfeito.`);
  })));
  control.micro.addEventListener('click', doAction(() => queuePatternTools(async () => {
    if (!files[index]) throw new Error(`Carregue um áudio em ${title}.`);
    const cuts = currentCuts(index);
    const selected = number(control.slice);
    const duration = waves[index].duration;
    const capacity = 128 - cuts.length;
    const selectedDuration = (cuts[selected][1] - cuts[selected][0]) * duration;
    const divisions = Math.min(8, capacity, Math.max(2, Math.floor(selectedDuration / 0.002)));
    if (capacity < 2) throw new Error('O banco já chegou ao limite de fatias.');
    const [start, end] = cuts[selected];
    const width = (end - start) / divisions;
    cuts.push(...Array.from({ length: divisions }, (_, part) => [
      start + width * part,
      part + 1 === divisions ? end : start + width * (part + 1)
    ]));
    await edit([['micro', index, selected, divisions, duration]]);
    authoredCuts[index] = cuts;
    setCountValue(index, cuts.length);
    setSlices(index);
    drawWave(index);
    syncBladeButtons(index);
    showPattern();
    announce(`${title} · MICRO ×${divisions} aplicado.`);
  })));
  for (const part of [control.level, control.pan, control.width, control.mute, control.solo])
    part.addEventListener('change', doAction(() => edit([mix(index)])));
  for (const gesture of ['audition', 'reverse', 'stutter', 'burst']) {
    control[gesture].addEventListener('click', doAction(async () => {
      if (gesture === 'stutter') {
        await patternToolsQueue;
        const code = patterns[pattern][number(byId('memory-step'))];
        const instance = await openEngine();
        await instance.send([['stutter', 0, 0, code]]);
        announce('STUTTER ×4');
        return;
      }
      if (!files[index]) throw new Error(`Carregue um áudio em ${title}.`);
      const instance = await openEngine();
      const slice = number(control.slice);
      const command = gesture === 'burst' ? ['burst', index]
        : ['audition', index, slice, Number(gesture === 'reverse')];
      await instance.send([command]);
      if (gesture === 'burst') announce('BURST ×8');
    }));
  }
  control.undoBlade.disabled = true;
  return control;
});
sourceControls.forEach((_, index) => syncBladeButtons(index));
waveformDisplay.append(waveformCanvas);

const sourceAtWavePointer = event => {
  const box = waveformCanvas.getBoundingClientRect();
  const divider = 6 + (box.height - 12) * waveformSplitRatio;
  return event.clientY - box.top < divider ? 0 : 1;
};
const wavePosition = event => {
  const box = waveformCanvas.getBoundingClientRect();
  return Math.max(0, Math.min(100,
    100 * (event.clientX - box.left - 4) / Math.max(1, box.width - 8)));
};
let wavePointerAnchor = null;
waveformCanvas.addEventListener('pointerdown', event => {
  const index = sourceAtWavePointer(event);
  selectActiveSource(index);
  if (busy || !files[index] || !event.isPrimary || event.button !== 0) return;
  wavePointerAnchor = { source: index, position: wavePosition(event) };
  waveformCanvas.setPointerCapture(event.pointerId);
});
waveformCanvas.addEventListener('pointermove', event => {
  if (!wavePointerAnchor || !waveformCanvas.hasPointerCapture(event.pointerId)) return;
  const { source, position } = wavePointerAnchor;
  const at = wavePosition(event);
  if (waveEditMode === 'blade') return;
  waveDragRanges[source] = [Math.min(position, at) / 100, Math.max(position, at) / 100];
  drawWave(source);
});
waveformCanvas.addEventListener('pointerup', doAction(event => {
  if (!wavePointerAnchor || !waveformCanvas.hasPointerCapture(event.pointerId)) return;
  const { source: index, position } = wavePointerAnchor;
  const at = wavePosition(event);
  const first = Math.min(position, at);
  const last = Math.max(position, at);
  wavePointerAnchor = null;
  waveDragRanges[index] = null;
  if (waveEditMode === 'blade') {
    const bladePosition = at / 100;
    return withBusy(async () => {
      const applied = await applyBladeEdit(['blade', index, 0, bladePosition]);
      if (!applied) throw new Error('BLADE CUT REJECTED');
      announce(`Fonte ${'AB'[index]} · BLADE ${bladePosition.toFixed(3)}`);
    });
  }
  if (last - first < 0.1) return drawWave(index);
  waveSelections[index] = [first / 100, last / 100];
  setSliceFields(sourceControls[index], ...waveSelections[index]);
  drawWave(index);
  if (waveEditMode === 'region') {
    waveRegions[index] = [...waveSelections[index]];
    announce(`SOURCE ${'AB'[index]} · REGION SELECTED`);
  } else {
    announce(`SOURCE ${'AB'[index]} · SLICE RANGE SELECTED`);
  }
}));
waveformCanvas.addEventListener('lostpointercapture', () => {
  if (!wavePointerAnchor) return;
  const { source } = wavePointerAnchor;
  wavePointerAnchor = null;
  waveDragRanges[source] = null;
  drawWave(source);
});

const engineStatusStrip = byId('engine-status-template').content.firstElementChild.cloneNode(true);
byId('sources').append(engineStatusStrip);
byId('sources').append(waveformDisplay);

function setAudioEngineStatus(message, state = 'ready', title = '') {
  const control = byId('audio-engine-status');
  if (!control) return;
  control.textContent = translate(message);
  control.dataset.state = state;
  control.disabled = state === 'unavailable';
  control.title = title || translate(state === 'unavailable'
    ? 'AudioWorklet indisponível neste navegador'
    : 'Clique para iniciar ou retomar o áudio');
  control.setAttribute('aria-label', translate(message));
}

window.addEventListener('navalha-locale-change', () => {
  if (engine?.context) setAudioEngineStatusForContext(engine.context);
  else setAudioEngineStatus('MOTOR DE ÁUDIO PRONTO', 'ready');
});

function setAudioEngineStatusForContext(context) {
  if (!context || context.state === 'closed') {
    setAudioEngineStatus('ÁUDIO DESCONECTADO', 'disconnected');
  } else if (context.state === 'running') {
    setAudioEngineStatus('ÁUDIO CONECTADO', 'connected',
      `${translate('ÁUDIO CONECTADO')} · ${context.sampleRate} Hz · ${translate('Clique para iniciar ou retomar o áudio')}`);
  } else {
    setAudioEngineStatus('ÁUDIO SUSPENSO', 'suspended');
  }
}

if (!(globalThis.AudioContext ?? globalThis.webkitAudioContext)
    || !globalThis.AudioWorkletNode)
  setAudioEngineStatus('ÁUDIO INDISPONÍVEL', 'unavailable');

byId('audio-engine-status').addEventListener('click', async () => {
  try { await openEngine(); }
  catch (error) { announce(errorText(error)); }
});

const waveformSplitter = document.createElement('div');
waveformSplitter.id = 'waveform-splitter';
waveformSplitter.className = 'waveform-splitter';
waveformSplitter.setAttribute('role', 'separator');
waveformSplitter.setAttribute('aria-orientation', 'horizontal');
waveformSplitter.setAttribute('aria-valuemin', '0');
waveformSplitter.setAttribute('aria-valuemax', '100');
waveformSplitter.setAttribute('aria-valuenow', '50');
waveformSplitter.setAttribute('aria-label', translate('REDIMENSIONAR AS ONDAS · DUPLO CLIQUE PARA CENTRALIZAR'));
waveformSplitter.tabIndex = 0;
const splitterLabel = document.createElement('span');
splitterLabel.textContent = translate('DRAG TO RESIZE | 2x RESET');
waveformSplitter.append(splitterLabel);
waveformDisplay.append(waveformSplitter);
const waveformSourceForEvent = event => {
  const source = event.target.closest?.('.source, .section-bar[data-source-index]');
  return source ? Number(source.dataset.sourceIndex) : sourceAtWavePointer(event);
};
waveformDisplay.addEventListener('dragover', event => {
  if (!event.dataTransfer.types.includes('Files')
      && !event.dataTransfer.types.includes(libraryDragType)) return;
  event.preventDefault();
  waveformDragTargetIndex = waveformSourceForEvent(event);
  waveformDisplay.classList.add('dragging');
  drawWave(0);
});
waveformDisplay.addEventListener('dragleave', event => {
  if (!waveformDisplay.contains(event.relatedTarget)) {
    waveformDragTargetIndex = null;
    waveformDisplay.classList.remove('dragging');
    drawWave(0);
  }
});
waveformDisplay.addEventListener('drop', doAction(event => {
  event.preventDefault();
  const index = waveformSourceForEvent(event);
  waveformDragTargetIndex = null;
  waveformDisplay.classList.remove('dragging');
  drawWave(0);
  const libraryIndex = Number(event.dataTransfer.getData(libraryDragType));
  const file = event.dataTransfer.types.includes(libraryDragType)
    ? libraryFiles[libraryIndex] : event.dataTransfer.files[0];
  if (file) { selectActiveSource(index); return loadFiles([[index, file]]); }
}));
const sourceEditorTitle = document.createElement('div');
sourceEditorTitle.id = 'source-editor-title';
sourceEditorTitle.className = 'section-bar';
const sourceEditorHeading = document.createElement('h2');
sourceEditorTitle.append(sourceEditorHeading);

const sourceMixerGroups = byId('source-mixer-groups');
const mixerValueUpdates = [];
function addMixerValue(range, id, headingId, decimals = 2) {
  const label = range.parentElement;
  const caption = label.querySelector('span');
  caption.id ||= `${id}-label`;
  const name = headingId ? `${headingId} ${caption.id}` : caption.id;
  range.setAttribute('aria-labelledby', name);
  const pair = document.createElement('div');
  pair.className = 'mixer-range';
  if (label.hidden) {
    pair.classList.add('mixer-advanced-field');
    pair.hidden = true;
    label.classList.remove('mixer-advanced-field');
    label.hidden = false;
  }
  const value = document.createElement('input');
  value.type = 'number';
  value.min = range.min;
  value.max = range.max;
  value.step = range.step;
  value.setAttribute('aria-labelledby', name);
  label.before(pair);
  pair.append(label, value);
  const sync = () => { value.value = range.valueAsNumber.toFixed(decimals); };
  range.addEventListener('input', sync);
  range.addEventListener('change', sync);
  value.addEventListener('change', () => {
    if (Number.isFinite(value.valueAsNumber)) {
      range.value = value.value;
      range.dispatchEvent(new Event('change', { bubbles: true }));
    }
    sync();
  });
  mixerValueUpdates.push(sync);
  sync();
}

function syncMixerValues() {
  mixerValueUpdates.forEach(update => update());
}

sourceControls.forEach(({ view, level, pan, width }, index) => {
  const group = document.createElement('div');
  group.className = 'source-mixer-group';
  group.dataset.sourceIndex = String(index);
  const heading = document.createElement('h3');
  heading.id = `mixer-source-${index}`;
  heading.textContent = `Fonte ${'AB'[index]}`;
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', heading.id);
  group.append(heading, view.querySelector('.mixer'));
  sourceMixerGroups.append(group);
  for (const [name, range] of Object.entries({ level, pan, width }))
    addMixerValue(range, `mixer-${name}-${index}`, heading.id);
});
addMixerValue(byId('balance'), 'balance');
addMixerValue(byId('master'), 'master');
addMixerValue(byId('output-trim'), 'output-trim', null, 1);

const mixerAdvanced = byId('mixer-advanced');
function setMixerAdvanced(expanded) {
  mixerAdvanced.setAttribute('aria-expanded', String(expanded));
  sourceMixerGroups.querySelectorAll('.mixer-advanced-field').forEach(field => {
    field.hidden = !expanded;
  });
  byId('mixer-technical').hidden = !expanded;
}
try { setMixerAdvanced(localStorage.getItem('navalha2-mixer-advanced') === 'on'); }
catch { /* Storage is optional. */ }
mixerAdvanced.addEventListener('click', () => {
  const expanded = mixerAdvanced.getAttribute('aria-expanded') !== 'true';
  setMixerAdvanced(expanded);
  try { localStorage.setItem('navalha2-mixer-advanced', expanded ? 'on' : 'off'); }
  catch { /* Storage is optional. */ }
});
showActiveSource();

const moduleRail = document.querySelector('.rail');
const moduleVoices = document.querySelector('.virtual-voices');
function sizeModuleRail() {
  const top = byId('pattern-panel').getBoundingClientRect().top;
  const prepare = byId('sources').getBoundingClientRect().top;
  const create = sourceControls[activeSourceIndex].toolbar.getBoundingClientRect().bottom;
  const voices = moduleVoices.getBoundingClientRect();
  const heights = [prepare - top, create - prepare, voices.top - create, voices.height];
  if (heights.every(height => height > 0)) {
    const rows = heights.map(height => `${height}px`).join(' ');
    if (moduleRail.style.getPropertyValue('--module-rows') !== rows)
      moduleRail.style.setProperty('--module-rows', rows);
  }
}
const moduleRailResize = new ResizeObserver(sizeModuleRail);
for (const panel of [byId('pattern-panel'), byId('sources'), moduleVoices,
  document.querySelector('.performance-panel'), document.querySelector('.deck'),
  ...sourceControls.map(({ toolbar }) => toolbar)]) moduleRailResize.observe(panel);
sizeModuleRail();

function updateWaveformSplit(ratio) {
  const defaultLaneHeight = Math.max(72, Math.min(78, window.innerWidth * 0.04));
  const totalHeight = defaultLaneHeight * 2 + 12;
  const editableHeight = totalHeight - 12;
  const minimumRatio = Math.max(0.2, 48 / editableHeight);
  waveformSplitRatio = Math.max(minimumRatio, Math.min(1 - minimumRatio, ratio));
  waveformDisplay.style.height = `${totalHeight}px`;
  waveformCanvas.style.height = `${totalHeight}px`;
  sourceControls[0].header.style.top = '0%';
  const divider = 6 + editableHeight * waveformSplitRatio;
  sourceControls[1].header.style.top = `${divider + 6}px`;
  waveformSplitter.style.top = `${divider}px`;
  waveformSplitter.setAttribute('aria-valuemin', String(Math.round(minimumRatio * 100)));
  waveformSplitter.setAttribute('aria-valuemax', String(Math.round((1 - minimumRatio) * 100)));
  waveformSplitter.setAttribute('aria-valuenow', String(Math.round(waveformSplitRatio * 100)));
  drawWave(0);
}
function resetWaveformSplit() { updateWaveformSplit(0.5); }
let splitPointer = null;
waveformSplitter.addEventListener('pointerdown', event => {
  if (!event.isPrimary || (event.button !== 0 && event.pointerType !== 'touch')) return;
  splitPointer = { id: event.pointerId, y: event.clientY, ratio: waveformSplitRatio };
  waveformSplitter.setPointerCapture(event.pointerId);
  event.preventDefault();
});
waveformSplitter.addEventListener('pointermove', event => {
  if (!splitPointer || splitPointer.id !== event.pointerId
      || !waveformSplitter.hasPointerCapture(event.pointerId)) return;
  const totalHeight = waveformCanvas.getBoundingClientRect().height;
  updateWaveformSplit(splitPointer.ratio + (event.clientY - splitPointer.y) / totalHeight);
});
waveformSplitter.addEventListener('pointerup', event => {
  if (splitPointer?.id === event.pointerId) splitPointer = null;
});
waveformSplitter.addEventListener('pointercancel', () => { splitPointer = null; });
waveformSplitter.addEventListener('dblclick', resetWaveformSplit);
waveformSplitter.addEventListener('keydown', event => {
  if (event.key === 'Home') {
    resetWaveformSplit();
    event.preventDefault();
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    updateWaveformSplit(waveformSplitRatio + (event.key === 'ArrowUp' ? -0.05 : 0.05));
    event.preventDefault();
  }
});
window.addEventListener('resize', () => updateWaveformSplit(waveformSplitRatio));
resetWaveformSplit();
const waveResize = new ResizeObserver(entries => {
  if (entries.length) drawWave(0);
});
waveResize.observe(waveformCanvas);
window.addEventListener('navalha-locale-change', () => {
  drawWave(0);
  drawWave(1);
});

for (let i = 0; i < 10; ++i) byId('pattern').append(option(String(i + 1).padStart(2, '0'), i));
const stepControls = Array.from({ length: 8 }, (_, step) => {
  const label = document.createElement('label');
  const name = document.createElement('span');
  name.className = 'step-name';
  name.textContent = translate(`Passo ${step + 1}`);
  const select = document.createElement('select');
  select.addEventListener('change', doAction(() => {
    const commands = [];
    if (patternTransform?.patternIndex === pattern) {
      commands.push(['commitTransform']);
      patternTransform = null;
    }
    patterns[pattern][step] = number(select);
    commands.push(['cell', pattern, step, number(select)]);
    showPatternTools();
    return edit(commands);
  }));
  label.append(name, select);
  byId('steps').append(label);
  return select;
});
for (let step = 0; step < 8; ++step)
  byId('memory-step').append(option(`Passo ${step + 1}`, step));
showSources();
showPattern();

for (const transition of formTransitions)
  byId('form-transition').append(option(transition.toUpperCase(), transition));
for (const profile of formBankProfiles)
  for (const id of ['form-bank-a', 'form-bank-b'])
    if (!Array.from(byId(id).options).some(item => item.value === profile))
      byId(id).append(option(profile.toUpperCase(), profile));
showFormControls();
window.addEventListener('navalha-locale-change', () => {
  renderActivityLog();
  showFormControls();
  showActiveSource();
});

const runFormEdit = action => doAction(event => withBusy(() => action(event)));
byId('form-scene').addEventListener('change', runFormEdit(async () => {
  const selected = number(byId('form-scene'));
  const instance = await openEngine();
  formState.currentScene = selected;
  formState.bar = 0;
  formState.completed = false;
  await sendFormMaterialCommand(instance, ['formSelect', formState.currentScene]);
  showFormControls();
}));
byId('form-arm').addEventListener('click', runFormEdit(async () => {
  const instance = await openEngine();
  formState.enabled = !formState.enabled;
  if (!formState.enabled) formState.hold = false;
  if (formState.enabled) await sendFormMaterialCommand(instance, ['formEnable', 1]);
  else await instance.send([['formEnable', 0]]);
  showFormControls();
}));
byId('form-hold').addEventListener('click', runFormEdit(async () => {
  if (!formState.enabled) return;
  const instance = await openEngine();
  formState.hold = !formState.hold;
  formState.completed = false;
  await instance.send([['formHold']]);
  showFormControls();
}));
byId('form-next').addEventListener('click', runFormEdit(async () => {
  const instance = await openEngine();
  if (formState.currentScene + 1 < formState.scenes.length) {
    formState.currentScene += 1;
    formState.bar = 0;
    formState.completed = false;
  } else {
    formState.bar = formState.scenes.at(-1).bars;
    formState.completed = true;
    formState.hold = true;
  }
  await sendFormMaterialCommand(instance, ['formNext']);
  showFormControls();
}));
byId('form-reset').addEventListener('click', runFormEdit(async () => {
  const instance = await openEngine();
  formState.currentScene = 0;
  formState.bar = 0;
  formState.completed = false;
  formState.hold = false;
  await sendFormMaterialCommand(instance, ['formReset']);
  showFormControls();
}));

async function editFormField(field, value) {
  const sceneIndex = formState.currentScene;
  const scene = formState.scenes[sceneIndex];
  if (!scene || scene.locked) return;
  const instance = await openEngine();
  pushFormUndo();
  scene[field] = value;
  if (['bars', 'energy', 'variation'].includes(field)) {
    await instance.send([
      ['formCheckpoint'],
      ['formBasic', sceneIndex, 0, scene.bars, scene.energy, scene.variation]
    ]);
  } else if (['continuity', 'contrast', 'stereoMotion'].includes(field)) {
    await instance.send([
      ['formCheckpoint'],
      ['formCharacter', sceneIndex, 0, scene.continuity, scene.contrast, scene.stereoMotion]
    ]);
  } else if (['transition', 'bankA', 'bankB', 'density', 'tension', 'stability'].includes(field)) {
    const packed = formTransitions.indexOf(scene.transition)
      | (formBankProfiles.indexOf(scene.bankA) << 8)
      | (formBankProfiles.indexOf(scene.bankB) << 16) | (1 << 24);
    await sendFormMaterialCommand(instance, ['formProfiles', sceneIndex, packed,
      scene.density, scene.tension, scene.stability]);
  }
  showFormControls();
}
byId('form-name').addEventListener('change', doAction(async () => {
  const value = formText(byId('form-name').value.trim());
  if (!value || value === formState.scenes[formState.currentScene].name) {
    showFormControls();
    return;
  }
  pushFormUndo();
  formState.scenes[formState.currentScene].name = value;
  await (await openEngine()).send([['formCheckpoint']]);
  showFormControls();
}));
byId('form-lock').addEventListener('click', runFormEdit(async () => {
  const instance = await openEngine();
  pushFormUndo();
  const index = formState.currentScene;
  formState.scenes[index].locked = !formState.scenes[index].locked;
  await instance.send([['formLock']]);
  showFormControls();
}));
for (const { field, slider, numeric } of formValuePairs) {
  slider.addEventListener('input', () => { numeric.value = slider.value; });
  numeric.addEventListener('input', () => {
    if (Number.isFinite(numeric.valueAsNumber)) slider.value = numeric.value;
  });
  const applyValue = runFormEdit(async ({ target }) => {
    const scene = formState.scenes[formState.currentScene];
    const value = formControlValue(target, scene[field]);
    numeric.value = slider.value = value;
    if (value !== scene[field]) await editFormField(field, value);
  });
  slider.addEventListener('change', applyValue);
  numeric.addEventListener('change', applyValue);
}
byId('form-transition').addEventListener('change', runFormEdit(() =>
  editFormField('transition', byId('form-transition').value)));
byId('form-bank-a').addEventListener('change', runFormEdit(() =>
  editFormField('bankA', byId('form-bank-a').value)));
byId('form-bank-b').addEventListener('change', runFormEdit(() =>
  editFormField('bankB', byId('form-bank-b').value)));

async function formSceneOperation(type, change) {
  if (formState.scenes.length >= 16 && ['formAdd', 'formDuplicate'].includes(type)) return;
  const instance = await openEngine();
  pushFormUndo();
  const index = formState.currentScene;
  if (type === 'formAdd' || type === 'formDuplicate') {
    const copy = structuredClone(formState.scenes[index]);
    copy.locked = false;
    if (type === 'formAdd') {
      copy.key = `scene${formState.scenes.length + 1}`;
      copy.name = `SCENE ${formState.scenes.length + 1}`;
    } else copy.name = formText(`${copy.name} COPY`);
    formState.scenes.splice(index + 1, 0, copy);
    formState.currentScene = index + 1;
    formState.bar = 0;
    formState.completed = false;
  } else if (type === 'formDelete') {
    if (formState.scenes.length <= 1) return;
    formState.scenes.splice(index, 1);
    formState.currentScene = Math.min(index, formState.scenes.length - 1);
    formState.bar = 0;
    formState.completed = false;
  } else if (type === 'formMove') {
    const delta = change;
    const target = Math.max(0, Math.min(formState.scenes.length - 1, index + delta));
    if (target === index) return;
    [formState.scenes[index], formState.scenes[target]] =
      [formState.scenes[target], formState.scenes[index]];
    formState.currentScene = target;
  }
  await sendFormMaterialCommand(instance, type === 'formMove' ? [type, 0, 0, change] : [type]);
  showFormControls();
}
byId('form-add').addEventListener('click', runFormEdit(() => formSceneOperation('formAdd')));
byId('form-duplicate').addEventListener('click', runFormEdit(() => formSceneOperation('formDuplicate')));
byId('form-delete').addEventListener('click', runFormEdit(() => formSceneOperation('formDelete')));
byId('form-up').addEventListener('click', runFormEdit(() => formSceneOperation('formMove', -1)));
byId('form-down').addEventListener('click', runFormEdit(() => formSceneOperation('formMove', 1)));
byId('form-undo').addEventListener('click', doAction(() => stepFormHistory(formUndo, formRedo)));
byId('form-redo').addEventListener('click', doAction(() => stepFormHistory(formRedo, formUndo)));
for (const [source, id] of [[0, 'form-capture-a'], [1, 'form-capture-b']])
  byId(id).addEventListener('click', runFormEdit(async () => {
    const scene = formState.scenes[formState.currentScene];
    const profile = source === 0 ? scene.bankA : scene.bankB;
    const storedProfile = profile === 'working' ? 'manual' : profile;
    const instance = await openEngine();
    await sendFormMaterialCommand(instance, ['formCaptureBank', source, formBankProfiles.indexOf(profile)]);
    announce(`FORM · SOURCE ${'AB'[source]} captured ${storedProfile.toUpperCase()} bank.`);
  }));
showFormControls();

byId('pattern').addEventListener('change', doAction(() => {
  pattern = number(byId('pattern'));
  showPattern();
  return edit([['pattern', pattern]]);
}));
const randomUnit = () => {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return value[0] / 0x100000000;
};
document.querySelectorAll('[data-order]').forEach(button => {
  button.addEventListener('click', doAction(() => {
    const countA = Math.max(1, number(sourceControls[0].count));
    const countB = Math.max(1, number(sourceControls[1].count));
    const row = Array.from({ length: 8 }, (_, step) => {
      const source = button.dataset.order === 'random-a' ? 0
        : button.dataset.order === 'random-b' ? 1
        : button.dataset.order === 'random-ab' ? Number(randomUnit() >= 0.5)
        : button.dataset.order === 'interleave' ? step % 2 : 0;
      const count = source ? countB : countA;
      switch (button.dataset.order) {
        case 'random-a': case 'random-b': case 'random-ab':
          return source * 128 + Math.min(count - 1, Math.floor(randomUnit() * count));
        case 'interleave': return source * 128 + Math.floor(step / 2) % count;
        case 'forward': return step % countA;
        case 'reverse': return (7 - step) % countA;
        case 'zero': return 0;
        default: return 256;
      }
    });
    const commands = [];
    if (patternTransform?.patternIndex === pattern) {
      commands.push(['commitTransform']);
      patternTransform = null;
    }
    patterns[pattern] = row;
    row.forEach((value, step) => commands.push(['cell', pattern, step, value]));
    showPattern();
    announce(`ORDER · ${button.textContent}`);
    return edit(commands);
  }));
});
byId('memory-step').addEventListener('change', showPatternTools);
byId('memory-toggle').addEventListener('click', doAction(() => queuePatternTools(async () => {
  const step = number(byId('memory-step'));
  patternMemory[pattern][step] = !patternMemory[pattern][step];
  const commands = [['memory', pattern, step, Number(patternMemory[pattern][step])]];
  if (patternTransform?.patternIndex === pattern)
    commands.push(['transform', pattern, 1, patternTransform.mutationAmount,
      patternTransform.erosionAmount, patternTransform.deconstructAmount]);
  const instance = await openEngine();
  await instance.send(commands);
  await inspectPattern(false);
  announce(patternMemory[pattern][step] ? 'Passo protegido na memória.' : 'Passo liberado da memória.');
})));

for (const [name, property] of [['mutation', 'mutationAmount'], ['erosion', 'erosionAmount'],
  ['deconstruct', 'deconstructAmount']]) {
  byId(name).addEventListener('input', () => {
    byId(`${name}-value`).value = byId(name).value;
    byId(`${name}-value`).textContent = byId(name).value;
  });
  byId(name).addEventListener('change', doAction(() => queuePatternTools(async () => {
    const amounts = Object.fromEntries([['mutation', 'mutationAmount'], ['erosion', 'erosionAmount'],
      ['deconstruct', 'deconstructAmount']].map(([id, key]) => [key, number(byId(id))]));
    if (amounts.mutation + amounts.erosion + amounts.deconstruct === 0) {
      if (patternTransform?.patternIndex !== pattern) return;
      const instance = await openEngine();
      await instance.send([['transform', pattern, 1, 0, 0, 0]]);
      patternTransform = null;
      await inspectPattern(false);
      return;
    }
    const instance = await openEngine();
    const base = patternTransform?.patternIndex === pattern
      ? [...patternTransform.base] : [...patterns[pattern]];
    patternTransform = { patternIndex: pattern, base, ...amounts };
    await instance.send([['transform', pattern, 1, amounts.mutationAmount,
      amounts.erosionAmount, amounts.deconstructAmount]]);
    await inspectPattern(false);
    announce('Transformação estrutural aplicada pelo motor compartilhado.');
  })));
}
byId('transform-commit').addEventListener('click', doAction(() => queuePatternTools(async () => {
  if (patternTransform?.patternIndex !== pattern) return;
  const instance = await openEngine();
  await instance.send([['commitTransform', pattern]]);
  patternTransform = null;
  await inspectPattern();
  announce('Transformação incorporada ao padrão.');
})));
byId('transform-restore').addEventListener('click', doAction(() => queuePatternTools(async () => {
  if (patternTransform?.patternIndex !== pattern) return;
  const instance = await openEngine();
  await instance.send([['restoreTransform', pattern]]);
  patternTransform = null;
  await inspectPattern();
  announce('Padrão restaurado à base.');
})));
const settingNames = ['bpm', 'division', 'timing', 'jitter', 'pitch', 'balance', 'master'];
byId('bpm').addEventListener('input', syncTempoControl);
byId('pitch').addEventListener('input', syncPitchControl);
byId('jitter').addEventListener('input', syncJitterControl);
byId('bpm-slider').addEventListener('input', () => {
  byId('bpm').value = byId('bpm-slider').value;
  drawTracePad();
});
byId('pitch-slider').addEventListener('input', () => {
  byId('pitch').value = byId('pitch-slider').value;
  showHeritageControls();
});
for (const name of ['bpm', 'pitch'])
  byId(name).addEventListener('input', drawTracePad);
byId('jitter-slider').addEventListener('input', () => {
  byId('jitter').value = byId('jitter-slider').value;
});
byId('pitch-wet').addEventListener('input', () => {
  byId('pitch-wet-value').value = Number(byId('pitch-wet').value).toFixed(2);
});
byId('pitch-wet-value').addEventListener('change', () => {
  byId('pitch-wet').value = byId('pitch-wet-value').value;
  byId('pitch-wet').dispatchEvent(new Event('change', { bubbles: true }));
});
for (const [slider, setting] of [['bpm-slider', 0], ['jitter-slider', 1], ['pitch-slider', 2]])
  byId(slider).addEventListener('change', doAction(() => {
    if (setting === 2) showHeritageControls();
    return edit([settings()[setting]]);
  }));
for (const name of settingNames) {
  const setting = { bpm: 0, division: 0, timing: 1, jitter: 1, pitch: 2, balance: 3, master: 4 }[name];
  byId(name).addEventListener('change', doAction(() => {
    if (name === 'bpm') {
      syncTempoControl();
      drawTracePad();
    }
    if (name === 'pitch') showHeritageControls();
    if (name === 'jitter') {
      const field = byId('jitter');
      field.value = field.value !== '' ? Math.min(40, Math.max(0, number(field))) : byId('jitter-slider').value;
      syncJitterControl();
      field.value = byId('jitter-slider').value;
    }
    return edit([settings()[setting]]);
  }));
}
byId('pitch-wet').addEventListener('change', doAction(() => {
  pitchWet = number(byId('pitch-wet'));
  showHeritageControls();
  return edit([settings()[2]]);
}));
byId('heritage-toggle').addEventListener('click', doAction(() => {
  pitchWet = pitchWet > 0.0001 ? 0 : 1;
  showHeritageControls();
  return edit([settings()[2]]);
}));
byId('pitch-zero').addEventListener('click', doAction(() => {
  byId('pitch').value = '0';
  showHeritageControls();
  return edit([settings()[2]]);
}));
byId('pitch-audition').addEventListener('click', doAction(async () => {
  const index = activeSourceIndex;
  const control = sourceControls[index];
  if (!files[index]) throw new Error('Abra um áudio em A ou B, ou carregue o exemplo.');
  const slice = Math.max(0, Math.min(currentCuts(index).length - 1, number(control.slice)));
  await edit([['audition', index, slice, 0]]);
  announce('HERITAGE PITCH AUDITION');
}));
byId('apply-timing-seed').addEventListener('click', doAction(async () => {
  const text = byId('timing-seed').value.trim().replace(/^0x/i, '');
  if (!/^[\da-f]{1,8}$/i.test(text)) {
    showTimingSeed();
    announce('INVALID TIMING SEED');
    return;
  }
  timingSeed = Number.parseInt(text, 16) >>> 0;
  showTimingSeed();
  await edit([settings()[1]]);
  announce('TIMING SEED APPLIED');
}));
byId('output-trim').addEventListener('change', doAction(async () => {
  if (engine) await (await engine.ready).setOutput(number(byId('output-trim')),
    byId('output-mute').getAttribute('aria-pressed') === 'true');
}));
byId('output-mute').addEventListener('click', doAction(async () => {
  const muted = byId('output-mute').getAttribute('aria-pressed') !== 'true';
  byId('output-mute').setAttribute('aria-pressed', String(muted));
  byId('output-mute').textContent = translate(muted ? 'OUTPUT MUTE ON' : 'OUTPUT MUTE OFF');
  if (engine) await (await engine.ready).setOutput(number(byId('output-trim')), muted);
}));

byId('play').addEventListener('click', doAction(async () => {
  if (!files.some(Boolean)) throw new Error('Carregue um áudio em A ou B.');
  const instance = await openEngine();
  await instance.send([['play']]);
  announce('Reproduzindo o padrão.');
}));
byId('stop').addEventListener('click', doAction(async () => {
  stopLibraryPreview(false);
  if (engine) await (await engine.ready).send([['stop'], ['reset']], [], recording ? false : undefined);
  if (!take) announce('Transporte parado.');
}));
byId('reset').addEventListener('click', doAction(() => {
  transportElapsedMs = 0;
  transportStartedAt = null;
  showTransportClock(false);
  return edit([['reset']]);
}));

byId('demo').addEventListener('click', doAction(() =>
  loadFiles([[0, exampleFile(0)], [1, exampleFile(1)]], () => {
    pattern = 0;
    patterns[0] = [0, 129, 2, 131, 4, 133, 6, 135];
    projectBase = null;
    authoredCuts.fill(null);
    sourceControls.forEach(({ start, end, count }) => {
      start.value = 0; end.value = 100; count.value = 8;
    });
  })));

function updateLibrary() {
  const selected = libraryFiles[Number(byId('library-files').value)];
  const hasFiles = libraryFiles.length > 0;
  byId('library-files').disabled = !hasFiles || Boolean(busy);
  byId('library-search').disabled = !hasFiles || Boolean(busy);
  byId('library-preview').disabled = !selected || Boolean(busy);
  byId('library-stop').disabled = !libraryPreview || Boolean(busy);
  byId('library-a').disabled = !selected || Boolean(busy);
  byId('library-b').disabled = !selected || Boolean(busy);
  byId('library-file-number').textContent = String(libraryTotalFiles);
  byId('library-file-label').textContent = translate('FILES');
  const isLimited = libraryTotalFiles > libraryFiles.length;
  byId('library-limit-separator').hidden = !isLimited;
  byId('library-limit').textContent = isLimited
    ? translate('FIRST 512 SHOWN; SEARCH IS LIMITED') : '';
  byId('library-drag-hint').textContent = translate('DRAG AUDIO TO SOURCE A/B');
  const path = byId('library-path');
  path.translate = !libraryFolderName;
  path.textContent = libraryFolderName || translate('No folder selected');
  if (!selected) {
    byId('library-selected').textContent = translate('No file selected');
    return;
  }
  const extension = selected.name.split('.').at(-1)?.toUpperCase() ?? '';
  const sizeMb = (selected.size / (1024 * 1024)).toFixed(1);
  byId('library-selected').textContent = `${selected.name}\n${extension} · ${sizeMb} MB · ${translate('READY TO LOAD')}`;
}

function rebuildLibrarySelect(preferred = byId('library-files').value) {
  const query = byId('library-search').value.trim().toLowerCase();
  const choices = libraryFiles.flatMap((file, index) => {
    const path = file.webkitRelativePath || file.name;
    return !query || `${file.name} ${path}`.toLowerCase().includes(query)
      ? [namedOption(path, index)] : [];
  });
  byId('library-files').replaceChildren(...(choices.length
    ? choices : [option(translate(libraryFiles.length ? 'No matching audio files' : 'No folder selected'), -1)]));
  if (choices.some(item => item.value === preferred)) byId('library-files').value = preferred;
  else if (choices.length) byId('library-files').selectedIndex = 0;
  updateLibrary();
}

function stopLibraryPreview(shouldAnnounce = true) {
  const active = libraryPreview;
  if (!active) return;
  libraryPreview = null;
  active.source.onended = null;
  try { active.source.stop(); } catch { /* Already stopped. */ }
  active.source.disconnect();
  active.gain.disconnect();
  updateLibrary();
  if (shouldAnnounce) announce('PREVIEW STOPPED');
}

async function previewLibrarySelection() {
  const file = libraryFiles[Number(byId('library-files').value)];
  if (!file) throw new Error('Selecione um arquivo de áudio primeiro.');
  if (recording) throw new Error('Encerre a gravação antes da pré-escuta.');
  if (file.size > maxFileBytes) throw new Error(`${file.name} excede 32 MiB.`);
  stopLibraryPreview(false);
  const instance = await openEngine();
  await instance.context.resume();
  await instance.send([['stop'], ['reset']]);
  transportElapsedMs = 0;
  transportStartedAt = null;
  showTransportClock(false);
  const bytes = normalizeAiff(await file.arrayBuffer());
  let audio;
  try { audio = await instance.context.decodeAudioData(bytes); }
  catch { throw new Error(`O navegador não conseguiu decodificar ${file.name}.`); }
  if (!audio.length || audio.length > instance.maxFrames || audio.numberOfChannels > 2)
    throw new Error(`${file.name}: escolha um áudio mono ou estéreo de até ${Math.floor(instance.maxFrames / audio.sampleRate)} segundos.`);
  const source = instance.context.createBufferSource();
  const gain = instance.context.createGain();
  source.buffer = audio;
  gain.gain.value = 0.7;
  source.connect(gain);
  gain.connect(instance.context.destination);
  libraryPreview = { source, gain };
  source.onended = () => {
    if (libraryPreview?.source !== source) return;
    libraryPreview = null;
    source.disconnect();
    gain.disconnect();
    updateLibrary();
  };
  source.start();
  updateLibrary();
  announce(`PREVIEW · ${file.name}`);
}

byId('library-search').addEventListener('input', () => rebuildLibrarySelect());
byId('library-files').addEventListener('change', updateLibrary);
byId('library-files').addEventListener('dblclick', doAction(previewLibrarySelection));
byId('library-selected').addEventListener('dragstart', event => {
  const index = Number(byId('library-files').value);
  if (!libraryFiles[index]) { event.preventDefault(); return; }
  event.dataTransfer.effectAllowed = 'copy';
  event.dataTransfer.setData(libraryDragType, String(index));
  event.dataTransfer.setData('text/plain', libraryFiles[index].name);
});
byId('library-preview').addEventListener('click', doAction(previewLibrarySelection));
byId('library-stop').addEventListener('click', doAction(() => stopLibraryPreview()));
byId('folder').addEventListener('change', ({ target }) => {
  const firstPath = target.files[0]?.webkitRelativePath || target.files[0]?.name || '';
  libraryFolderName = firstPath.includes('/') ? firstPath.split('/')[0] : '';
  const found = [];
  for (const file of target.files) {
    if (!sourceExtension.test(file.name)) continue;
    found.push(file);
  }
  found.sort((a, b) => (a.webkitRelativePath || a.name)
    .localeCompare(b.webkitRelativePath || b.name, undefined, { numeric: true, sensitivity: 'base' }));
  libraryTotalFiles = found.length;
  libraryFiles = found.slice(0, 512);
  byId('library-search').value = '';
  rebuildLibrarySelect('0');
  announce(libraryTotalFiles > 512 ? 'Biblioteca limitada às primeiras 512 faixas encontradas.'
    : `${libraryTotalFiles} faixa(s) encontrada(s) na pasta.`);
  target.value = '';
});
for (let i = 0; i < 2; ++i) {
  byId(`library-${'ab'[i]}`).addEventListener('click', doAction(() =>
    loadFiles([[i, libraryFiles[number(byId('library-files'))]]])));
}
updateLibrary();

const storedControls = ['start', 'end', 'count', 'level', 'pan', 'width', 'mute', 'solo'];
function snapshot() {
  return {
    version: 1, files: [...files], pattern, patterns: patterns.map(row => [...row]),
    output: [byId('output-trim').value, byId('output-mute').getAttribute('aria-pressed') === 'true'],
    patternMemory: patternMemory.map(row => [...row]), patternTransform: patternTransform
      ? { ...patternTransform, base: [...patternTransform.base] } : null,
    tracePoints: tracePoints.map(point => ({ ...point })),
    formState: structuredClone(formState), formBanks: structuredClone(formBanks),
    activeFormBanks: [...activeFormBanks],
    assisted: { ...assisted }, assistedSeed, assistedState, assistedCursor,
    motifLocks: { ...motifLocks }, motifSlots: structuredClone(motifSlots),
    selectedMotif, motifVariationState, activeSourceIndex,
    authoredCuts: [...authoredCuts], blade: bladeState.map(state => state ? Array.from(state) : null),
    embeddedWav: [...embeddedWav], projectBase, timingSeed, pitchWet,
    albumProject: JSON.parse(albumProjectJson()),
    voices: virtualVoices.map(voice => ({ ...voice, pattern: [...voice.pattern] })),
    settings: settingNames.map(name => byId(name).value),
    sources: sourceControls.map(source => storedControls.map(name =>
      source[name].type === 'checkbox' ? source[name].checked : source[name].value))
  };
}
function restoreControls(saved, { live = false } = {}) {
  settingNames.forEach((name, i) => { byId(name).value = saved.settings[i]; });
  syncTempoControl();
  syncJitterControl();
  for (let i = 0; i < 2; ++i) {
    const count = sourceControls[i].count;
    const value = saved.sources[i][2];
    if (!Array.from(count.options).some(item => item.value === String(value)))
      count.append(option(value, value));
    storedControls.forEach((name, j) => {
      const control = sourceControls[i][name];
      if (control.type === 'checkbox') control.checked = saved.sources[i][j];
      else control.value = saved.sources[i][j];
    });
    authoredCuts[i] = saved.authoredCuts?.[i] ?? null;
    bladeState[i] = saved.blade?.[i] ?? null;
  }
  saved.patterns.forEach((row, i) => { patterns[i] = [...row]; });
  patternMemory.forEach((row, i) => {
    patternMemory[i] = Array.from({ length: 8 }, (_, step) => Boolean(saved.patternMemory?.[i]?.[step]));
  });
  const savedTransform = saved.patternTransform;
  patternTransform = savedTransform && Array.isArray(savedTransform.base)
    ? { ...savedTransform, patternIndex: Math.max(0, Math.min(9, Number(savedTransform.patternIndex) || 0)),
      base: Array.from({ length: 8 }, (_, step) => Number(savedTransform.base[step]) || 0),
      mutationAmount: Math.max(0, Math.min(100, Number(savedTransform.mutationAmount) || 0)),
      erosionAmount: Math.max(0, Math.min(100, Number(savedTransform.erosionAmount) || 0)),
      deconstructAmount: Math.max(0, Math.min(100, Number(savedTransform.deconstructAmount) || 0)) }
    : null;
  if (!live || !traceRecording)
    tracePoints = Array.isArray(saved.tracePoints) ? saved.tracePoints.slice(0, 512)
      .map(point => ({ t: Math.max(0, Number(point.t) || 0),
        bpm: Math.max(20, Math.min(400, Number(point.bpm) || 120)),
        pitch: Math.max(-12, Math.min(11, Number(point.pitch) || 0)) })) : [];
  if (!live) {
    traceArmed = false;
    traceRecording = false;
    traceLooping = false;
  }
  syncTraceControls();
  formState = normalizedFormState(saved.formState);
  formMaterialDirty = false;
  activeFormBanks = [0, 1].map(index => formBankProfile(saved.activeFormBanks?.[index]));
  formBanks = Array.isArray(saved.formBanks) ? saved.formBanks : [{}, {}];
  formBanks = [0, 1].map(index => Object.fromEntries(formBankProfiles.slice(1).flatMap(profile => {
    const cuts = formBanks[index]?.[profile];
    return Array.isArray(cuts) ? [[profile, cuts.slice(0, 128).map(cut => [
      Number(cut[0]), Number(cut[1])
    ])]] : [];
  })));
  showFormControls();
  assisted = normalizedAssisted(saved.assisted);
  assistedSeed = Number(saved.assistedSeed ?? 0x4e415632) >>> 0;
  assistedState = Number(saved.assistedState ?? assistedSeed) >>> 0;
  assistedCursor = Math.max(0, Math.min(9007199254740991, Number(saved.assistedCursor) || 0));
  Object.assign(motifLocks, saved.motifLocks ?? {});
  motifSlots = Array.from({ length: 8 }, (_, index) => saved.motifSlots?.[index] ?? null);
  selectedMotif = Math.max(0, Math.min(7, Number(saved.selectedMotif) || 0));
  motifVariationState = Number(saved.motifVariationState ?? motifVariationState) >>> 0;
  activeSourceIndex = Math.max(0, Math.min(1, Number(saved.activeSourceIndex) || 0));
  showAssistedControls();
  for (let index = 0; index < virtualVoices.length; ++index) {
    const savedVoice = saved.voices?.[index];
    Object.assign(virtualVoices[index], savedVoice ?? defaultVoice(),
      { pattern: [...(savedVoice?.pattern ?? defaultVoice().pattern)] });
    voiceControls[index].showVoice();
  }
  pattern = saved.pattern;
  projectBase = saved.projectBase ?? null;
  if (!live && saved.albumProject) {
    albumProject = normalizedAlbumProject(saved.albumProject);
    renderAlbumProject(true);
  }
  timingSeed = saved.timingSeed ?? defaultTimingSeed;
  pitchWet = saved.pitchWet ?? Number(number(byId('pitch')) !== 0);
  showTimingSeed();
  showHeritageControls();
  if (saved.output) {
    byId('output-trim').value = saved.output[0];
    const muted = Boolean(saved.output[1]);
    byId('output-mute').setAttribute('aria-pressed', String(muted));
    byId('output-mute').textContent = translate(muted ? 'OUTPUT MUTE ON' : 'OUTPUT MUTE OFF');
  }
  syncMixerValues();
}
function applyRuntimeProject({ runtimeState: runtime, blade }) {
  if (!runtime || runtime.version !== 2) throw new Error('Snapshot do motor inválido.');
  const base = projectBase ? structuredClone(projectBase) : {
    format: 'navalha-project', version: 2, appVersion: '0.2.2-web', activeSource: 'A'
  };
  base.activeSource = runtime.activeSource;
  base.sequencer = { ...base.sequencer, ...runtime.sequencer };
  const engineForm = runtime.gesture?.formDirector ?? {};
  const mergedFormDirector = { ...engineForm,
    scenes: (engineForm.scenes ?? []).map((scene, index) => ({
      ...scene,
      key: formState.scenes[index]?.key ?? scene.key,
      name: formState.scenes[index]?.name ?? scene.name
    })) };
  base.gesture = { ...base.gesture, ...runtime.gesture,
    formDirector: mergedFormDirector,
    motifMemory: { ...base.gesture?.motifMemory, ...runtime.gesture?.motifMemory,
      selected: selectedMotif,
      slots: motifSlots.map(snapshot => snapshot ? structuredClone(snapshot) : null) } };
  base.dsp = { ...base.dsp, ...runtime.dsp,
    sourceMixer: { ...base.dsp?.sourceMixer, ...runtime.dsp?.sourceMixer } };
  base.sources = { ...base.sources };
  for (const key of ['A', 'B']) {
    const previous = base.sources[key] ?? {};
    base.sources[key] = { ...previous, ...runtime.sources[key],
      sample: previous.sample ?? runtime.sources[key].sample,
      slicing: runtime.sources[key].slicing };
  }
  const saved = portableControls(base, base);
  restoreControls({ ...saved, blade }, { live: true });
  projectBase = base;
  activeSourceIndex = runtime.activeSource === 'B' ? 1 : 0;
  showSources();
  showPattern();
  showFormControls();
  showAssistedControls();
}
async function synchronizeEngineState(instance) {
  if (busy || tracePointer !== null || runtimeStateSyncPending || !instance.inspectRuntimeState) return;
  runtimeStateSyncPending = true;
  runtimeStateSyncCursor = assistedCursor;
  try {
    const snapshot = await instance.inspectRuntimeState();
    if (!busy && tracePointer === null) applyRuntimeProject(snapshot);
  } catch (error) {
    announce(`Assisted state sync: ${errorText(error)}`);
  } finally {
    runtimeStateSyncPending = false;
    if (assisted.enabled && assistedCursor !== runtimeStateSyncCursor)
      synchronizeEngineState(instance);
  }
}
async function sessionStorage(mode, action) {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open('navalha2-web', 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('sessions'))
        request.result.createObjectStore('sessions');
      if (!request.result.objectStoreNames.contains('takes'))
        request.result.createObjectStore('takes', { keyPath: 'id' });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('sessions', mode);
      const request = action(transaction.objectStore('sessions'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('Sessão não salva.'));
    });
  } finally { database.close(); }
}
async function takeStorage(mode, action) {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open('navalha2-web', 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('sessions'))
        request.result.createObjectStore('sessions');
      if (!request.result.objectStoreNames.contains('takes'))
        request.result.createObjectStore('takes', { keyPath: 'id' });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('takes', mode);
      const request = action(transaction.objectStore('takes'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('TAKE catalog could not be saved.'));
      transaction.onerror = () => reject(transaction.error ?? new Error('TAKE catalog storage failed.'));
    });
  } finally { database.close(); }
}
function reviewForTake(entry) {
  return `${translate(entry.review.status)}${entry.review.rating ? ` · ${'★'.repeat(entry.review.rating)}` : ''} · ${Number(entry.durationSeconds).toFixed(2)} s`;
}
function renderTakeCatalog(refreshEditor = true) {
  const list = byId('take-catalog-list');
  list.replaceChildren();
  byId('take-catalog-summary').textContent = `${webTakes.length} ${translate(webTakes.length === 1 ? 'TAKE' : 'TAKES')}`;
  byId('take-catalog-empty').hidden = webTakes.length > 0;
  for (const entry of webTakes) {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.takeId = entry.id;
    button.setAttribute('aria-pressed', String(entry.id === selectedWebTake));
    const name = document.createElement('span');
    name.className = 'take-list-name';
    name.translate = false;
    name.textContent = entry.metadata.title || entry.filename;
    const details = document.createElement('span');
    details.className = 'take-list-info';
    details.textContent = `${reviewForTake(entry)}${entry.metadata.artist ? ` · ${entry.metadata.artist}` : ''}`;
    button.append(name, details);
    button.addEventListener('click', () => selectWebTake(entry.id));
    row.append(button);
    list.append(row);
  }
  const selected = webTakes.find(item => item.id === selectedWebTake);
  const enabled = Boolean(selected);
  for (const id of ['take-title', 'take-artist', 'take-project', 'take-year', 'take-comment',
    'take-review-status', 'take-rating', 'take-tags', 'take-notes', 'take-use-a', 'take-use-b',
    'take-save-review', 'take-download', 'take-send-master', 'take-set-preset', 'take-write-riff'])
    byId(id).disabled = !enabled;
  byId('take-download-backup').disabled = !selected?.backups?.length;
  byId('take-export-recipe').disabled = !selected?.recipeJson;
  if (!refreshEditor) {
    if (selected) {
      byId('take-selected-name').textContent = selected.filename;
      byId('take-selected-info').textContent = `${new Date(selected.createdAt).toLocaleString(currentLocale())} · ${selected.sampleRate} Hz · ${selected.sampleFormat} · ${selected.frames} ${translate('FRAMES')}`;
    }
    return;
  }
  if (!selected) {
    byId('take-selected-name').textContent = '—';
    byId('take-selected-info').textContent = '';
    for (const id of ['take-title', 'take-artist', 'take-project', 'take-year', 'take-comment', 'take-tags', 'take-notes'])
      byId(id).value = '';
    byId('take-review-status').value = 'EXPERIMENT';
    byId('take-rating').value = '0';
    return;
  }
  byId('take-selected-name').textContent = selected.filename;
  byId('take-selected-info').textContent = `${new Date(selected.createdAt).toLocaleString(currentLocale())} · ${selected.sampleRate} Hz · ${selected.sampleFormat} · ${selected.frames} ${translate('FRAMES')}`;
  byId('take-title').value = selected.metadata.title ?? '';
  byId('take-artist').value = selected.metadata.artist ?? '';
  byId('take-project').value = selected.metadata.project ?? '';
  byId('take-year').value = selected.metadata.year ?? '';
  byId('take-comment').value = selected.metadata.comment ?? '';
  byId('take-review-status').value = selected.review.status ?? 'EXPERIMENT';
  byId('take-rating').value = String(selected.review.rating ?? 0);
  byId('take-tags').value = selected.review.tags ?? '';
  byId('take-notes').value = selected.review.notes ?? '';
}
async function refreshTakeCatalog(keepSelection = true) {
  const previous = selectedWebTake;
  webTakes = (await takeStorage('readonly', store => store.getAll()))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (!keepSelection || !webTakes.some(item => item.id === previous))
    selectedWebTake = webTakes[0]?.id ?? '';
  renderTakeCatalog();
  byId('album-add-take').disabled = !webTakes.some(item => item.id === selectedWebTake)
    || albumProject.tracks.length >= 99
    || albumProject.tracks.some(track => track.takeId === selectedWebTake);
  renderAlbumProject();
  renderAlbumManifestPanel();
}
function normalizedAlbumProject(value) {
  if (!value || value.format !== 'navalha-album-project' || value.version !== 1
      || !Array.isArray(value.tracks) || value.tracks.length > 99)
    throw new Error('Unsupported ALBUM PROJECT format or version.');
  const statuses = ['EXPERIMENT', 'CANDIDATE', 'SELECTED', 'APPROVED', 'REJECTED', 'MASTER'];
  const limitText = (text, maximum) => String(text ?? '').slice(0, maximum);
  const tracks = value.tracks.map((track, index) => {
    const takeId = limitText(track.takeId ?? track.takeKey, 160);
    const filename = limitText(track.filename, 255);
    const settings = {
      trimDb: Number(track.trim ?? 0), gapAfterSeconds: Number(track.gapAfter ?? 2),
      fadeInSeconds: Number(track.fadeIn ?? 0), fadeOutSeconds: Number(track.fadeOut ?? 0)
    };
    if (!takeId || !filename || Object.values(settings).some(number => !Number.isFinite(number))
        || settings.trimDb < -12 || settings.trimDb > 12 || settings.gapAfterSeconds < 0
        || settings.gapAfterSeconds > 30 || settings.fadeInSeconds < 0 || settings.fadeInSeconds > 20
        || settings.fadeOutSeconds < 0 || settings.fadeOutSeconds > 20)
      throw new Error('ALBUM PROJECT track has invalid identity or settings.');
    const status = statuses.includes(track.status) ? track.status : 'EXPERIMENT';
    const review = track.review ?? {};
    return {
      id: limitText(track.id || takeId, 160), takeId, filename,
      title: limitText(track.title || filename, 160), status,
      notes: limitText(track.notes, 500), durationSeconds: Math.max(0, Number(track.duration) || 0),
      settings, hasAnalysis: Boolean(track.analysis), analysis: track.analysis ?? null,
      review: {
        status: statuses.includes(review.status) ? review.status : status,
        rating: Math.max(0, Math.min(5, Number(review.rating) || 0)),
        tags: limitText(review.tags, 240), notes: limitText(review.notes, 500)
      }, recipe: track.recipe && typeof track.recipe === 'object' ? track.recipe : null
    };
  });
  return { title: limitText(value.title || 'Untitled album', 120),
    artist: limitText(value.artist, 120), notes: limitText(value.notes, 500), tracks };
}
function normalizedAlbumMasterManifest(value) {
  if (!value || value.format !== 'navalha-album-master' || value.version !== 1
      || !value.album || typeof value.album !== 'object' || Array.isArray(value.album)
      || !Array.isArray(value.tracks) || value.tracks.length > 99)
    throw new Error('Unsupported ALBUM MASTER manifest format or version');
  const chain = normalizedTrackMasterRecipe({ format: 'navalha-master-recipe',
    version: 1, parameters: value.chain });
  const safeRelative = path => typeof path === 'string' && path.length > 0
    && !path.startsWith('/') && !path.startsWith('\\') && !path.includes(':')
    && !path.includes('\0') && path.split(/[\\/]/).every(part => part && part !== '.' && part !== '..');
  const textField = (field, fallback, maximumBytes) => {
    const text = value[field] ?? fallback;
    if (typeof text !== 'string' || new TextEncoder().encode(text).byteLength > maximumBytes)
      throw new Error('Incomplete ALBUM MASTER manifest');
    return text;
  };
  const albumText = (field, fallback, maximumBytes) => {
    const text = value.album[field] ?? fallback;
    if (typeof text !== 'string' || new TextEncoder().encode(text).byteLength > maximumBytes)
      throw new Error('Incomplete ALBUM MASTER manifest');
    return text;
  };
  const tracks = value.tracks.map((track, index) => {
    if (!track || typeof track !== 'object' || Array.isArray(track))
      throw new Error('Invalid ALBUM MASTER track settings');
    const filename = track.filename ?? '';
    if (typeof filename !== 'string' || new TextEncoder().encode(filename).byteLength > 4096
        || !safeRelative(filename))
      throw new Error('Unsafe ALBUM MASTER track filename');
    for (const field of ['id', 'title', 'status'])
      if (track[field] !== undefined && (typeof track[field] !== 'string'
          || new TextEncoder().encode(track[field]).byteLength > 4096))
        throw new Error('Invalid ALBUM MASTER track settings');
    const numbers = {
      duration: track.duration ?? 0, trim: track.trim ?? 0,
      gapAfter: track.gapAfter ?? 2, fadeIn: track.fadeIn ?? 0,
      fadeOut: track.fadeOut ?? 0
    };
    if (Object.values(numbers).some(number => typeof number !== 'number' || !Number.isFinite(number)))
      throw new Error('Invalid ALBUM MASTER track settings');
    if (numbers.duration < 0 || numbers.trim < -12 || numbers.trim > 12
        || numbers.gapAfter < 0 || numbers.gapAfter > 30
        || numbers.fadeIn < 0 || numbers.fadeIn > 20
        || numbers.fadeOut < 0 || numbers.fadeOut > 20)
      throw new Error('Invalid ALBUM MASTER track settings');
    let analysis = null;
    if (track.analysis && typeof track.analysis === 'object' && !Array.isArray(track.analysis)) {
      const defaults = { peak: 0, peakDb: -240, rms: 0, rmsDb: -240,
        lufs: -120.691, crest: 0, corr: 0, headroom: 240 };
      analysis = Object.fromEntries(Object.entries(defaults).map(([field, fallback]) => {
        const number = track.analysis[field];
        if (number != null && (typeof number !== 'number' || !Number.isFinite(number)))
          throw new Error('Invalid ALBUM MASTER track settings');
        return [field, number ?? fallback];
      }));
    }
    const basename = filename ? filename.split(/[\\/]/).at(-1) : '';
    const candidates = webTakes.filter(take => take.filename === basename);
    if (candidates.length > 1 && typeof track.id === 'string'
        && candidates.some(take => take.id === track.id)) {
      // The exact take id resolves duplicate basenames below.
    } else if (candidates.length > 1) {
      throw new Error('Album manifest source missing from take catalog.');
    }
    const matched = candidates.length > 1
      ? candidates.find(take => take.id === track.id) : candidates[0];
    const id = typeof track.id === 'string' ? track.id : `track-${index + 1}`;
    const title = typeof track.title === 'string' ? track.title : `Track ${index + 1}`;
    return {
      id: id.slice(0, 160), manifestId: id,
      takeId: (matched?.id ?? `manifest-take-${index + 1}`).slice(0, 160),
      filename: basename || `(missing filename ${index + 1})`, title: title.slice(0, 160),
      status: typeof track.status === 'string' ? track.status.slice(0, 16) : 'EXPERIMENT',
      manifestFilename: filename,
      manifestTitle: title,
      manifestStatus: typeof track.status === 'string' ? track.status : '',
      duration: numbers.duration, trim: numbers.trim, gapAfter: numbers.gapAfter,
      fadeIn: numbers.fadeIn, fadeOut: numbers.fadeOut, analysis
    };
  });
  const project = normalizedAlbumProject({ format: 'navalha-album-project', version: 1,
    title: albumText('title', 'Untitled album', 4096),
    artist: albumText('artist', '', 4096), notes: albumText('notes', '', 64 * 1024), tracks });
  project.tracks.forEach((track, index) => Object.assign(track, {
    manifestId: tracks[index].manifestId,
    manifestFilename: tracks[index].manifestFilename,
    manifestTitle: tracks[index].manifestTitle,
    manifestStatus: tracks[index].manifestStatus
  }));
  return { createdAt: textField('createdAt', '', 4096),
    title: albumText('title', 'Untitled album', 4096),
    artist: albumText('artist', '', 4096), notes: albumText('notes', '', 64 * 1024),
    chain, tracks: project.tracks };
}

function findTakeForManifestTrack(track) {
  if (!albumMasterManifest) return null;
  const basename = (track.manifestFilename ?? track.filename).split(/[\\/]/).at(-1);
  const matches = webTakes.filter(take => take.filename === basename);
  if (matches.length > 1 && matches.some(take => take.id === track.takeId))
    return matches.find(take => take.id === track.takeId);
  return matches.length === 1 ? matches[0] : null;
}

function albumManifestJson(manifest = albumMasterManifest) {
  if (!manifest) throw new Error('No ALBUM MASTER manifest loaded');
  return `${JSON.stringify({ format: 'navalha-album-master', version: 1,
    appVersion: '0.2.2-web', createdAt: manifest.createdAt,
    metering: 'internal-estimate-not-EBU-certified', chain: Object.fromEntries(
      trackMasterRecipeFields.map(([name]) => [name, manifest.chain[name]])),
    album: { title: manifest.title, artist: manifest.artist, notes: manifest.notes },
    tracks: manifest.tracks.map((track, index) => ({ order: index + 1,
      id: track.manifestId ?? track.id,
      title: track.manifestTitle ?? track.title,
      filename: track.manifestFilename ?? track.filename,
      status: track.manifestStatus ?? track.status, duration: track.durationSeconds,
      trim: track.settings.trimDb, gapAfter: track.settings.gapAfterSeconds,
      fadeIn: track.settings.fadeInSeconds, fadeOut: track.settings.fadeOutSeconds,
      analysis: track.analysis })) }, null, 2)}\n`;
}

function renderAlbumManifestPanel() {
  const output = byId('album-manifest-track-list');
  output.replaceChildren();
  if (!albumMasterManifest) {
    byId('album-manifest-summary').textContent = translate('No ALBUM MASTER manifest loaded');
    byId('album-render-manifest').disabled = true;
    return;
  }
  const missing = albumMasterManifest.tracks.filter(track => !findTakeForManifestTrack(track));
  byId('album-manifest-summary').textContent = `${albumMasterManifest.title} · ${albumMasterManifest.tracks.length} ${translate(albumMasterManifest.tracks.length === 1 ? 'TRACK' : 'TRACKS')}${missing.length ? ` · ${missing.length} ${translate('AUDIO MISSING')}` : ''}`;
  albumMasterManifest.tracks.forEach((track, index) => {
    const row = document.createElement('li');
    const take = findTakeForManifestTrack(track);
    row.textContent = `${String(index + 1).padStart(2, '0')} · ${track.manifestTitle ?? track.title} · ${track.manifestFilename ?? track.filename}${take ? '' : ` · ${translate('AUDIO MISSING')}`}`;
    output.append(row);
  });
  byId('album-render-manifest').disabled = !albumMasterManifest.tracks.length || missing.length > 0;
}

async function loadAlbumMasterManifest(file) {
  if (!file) return;
  if (file.size > 4 * 1024 * 1024)
    throw new Error('Album manifest exceeds the 4 MiB web limit.');
  const candidate = normalizedAlbumMasterManifest(JSON.parse(await file.text()));
  albumMasterManifest = candidate;
  renderAlbumManifestPanel();
  announce('ALBUM MASTER MANIFEST LOADED');
}
function findTakeForAlbumTrack(track) {
  return webTakes.find(item => item.id === track.takeId)
    ?? webTakes.find(item => item.filename === track.filename);
}
function renderAlbumProject(syncFields = false) {
  if (syncFields) {
    byId('album-title').value = albumProject.title;
    byId('album-artist').value = albumProject.artist;
    byId('album-notes').value = albumProject.notes;
  }
  const list = byId('album-track-list');
  list.replaceChildren();
  let duration = 0;
  albumProject.tracks.forEach((track, index) => {
    duration += track.durationSeconds;
    const row = document.createElement('li');
    row.className = 'album-track';
    row.dataset.albumTrack = track.takeId;
    const heading = document.createElement('div');
    heading.className = 'album-track-heading';
    const title = document.createElement('strong');
    title.className = 'album-track-title';
    title.textContent = `${String(index + 1).padStart(2, '0')} · ${track.title}`;
    const actions = document.createElement('div');
    actions.className = 'album-track-actions';
    for (const [action, label, disabled] of [
      ['up', '↑', index === 0], ['down', '↓', index === albumProject.tracks.length - 1], ['remove', '×', false]
    ]) {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.albumAction = action;
      button.dataset.albumTrack = track.takeId; button.textContent = label;
      button.setAttribute('aria-label', translate(action === 'up' ? 'MOVE UP'
        : action === 'down' ? 'MOVE DOWN' : 'REMOVE ALBUM TRACK'));
      button.disabled = disabled;
      actions.append(button);
    }
    heading.append(title, actions);
    const take = findTakeForAlbumTrack(track);
    const meta = document.createElement('span');
    meta.className = 'album-track-meta';
    meta.textContent = `${track.filename} · ${translate(track.status)} · ${track.durationSeconds.toFixed(2)} s${take ? '' : ` · ${translate('AUDIO MISSING')}`}${track.analysis ? ` · ${Number(track.analysis.lufs).toFixed(1)} ${translate('LUFS EST.')}` : ''}`;
    const settings = document.createElement('div');
    settings.className = 'album-track-settings';
    for (const [name, key, min, max, step, value] of [
      ['TRIM dB', 'trimDb', -12, 12, 0.1, track.settings.trimDb],
      ['GAP s', 'gapAfterSeconds', 0, 30, 0.1, track.settings.gapAfterSeconds],
      ['FADE IN s', 'fadeInSeconds', 0, 20, 0.1, track.settings.fadeInSeconds],
      ['FADE OUT s', 'fadeOutSeconds', 0, 20, 0.1, track.settings.fadeOutSeconds]
    ]) {
      const label = document.createElement('label'); label.textContent = translate(name);
      const input = document.createElement('input'); input.type = 'number';
      input.min = String(min); input.max = String(max); input.step = String(step); input.value = String(value);
      input.dataset.albumTrack = track.takeId; input.dataset.albumSetting = key;
      label.append(input); settings.append(label);
    }
    row.append(heading, meta, settings); list.append(row);
  });
  byId('album-project-summary').textContent = `${albumProject.tracks.length} ${translate(albumProject.tracks.length === 1 ? 'TRACK' : 'TRACKS')} · ${duration.toFixed(2)} s`;
  byId('album-match').disabled = albumProject.tracks.length === 0;
  byId('album-render').disabled = albumProject.tracks.length === 0
    || albumProject.tracks.some(track => !findTakeForAlbumTrack(track));
}
async function saveAlbumProject() {
  await sessionStorage('readwrite', store => store.put(albumProjectJson(), 'album-project'));
}
async function loadAlbumProject() {
  const saved = await sessionStorage('readonly', store => store.get('album-project'));
  if (saved) albumProject = normalizedAlbumProject(JSON.parse(saved));
  renderAlbumProject(true);
}
async function addSelectedTakeToAlbum() {
  const take = webTakes.find(item => item.id === selectedWebTake);
  if (!take || albumProject.tracks.some(track => track.takeId === take.id)) return;
  if (albumProject.tracks.length >= 99) throw new Error('Album exceeds the 99-track limit.');
  albumProject.tracks.push({ id: take.id, takeId: take.id, filename: take.filename,
    title: take.metadata.title || take.filename, status: take.review.status,
    notes: take.review.notes || '', durationSeconds: take.durationSeconds,
    settings: { trimDb: 0, gapAfterSeconds: 2, fadeInSeconds: 0, fadeOutSeconds: 0 },
    hasAnalysis: false, analysis: null, review: structuredClone(take.review), recipe: null });
  if (albumProject.title === 'Untitled album' && take.metadata.project)
    albumProject.title = take.metadata.project;
  if (!albumProject.artist && take.metadata.artist) albumProject.artist = take.metadata.artist;
  await saveAlbumProject();
  renderAlbumProject(true);
  byId('album-add-take').disabled = true;
  announce('TAKE ADDED TO ALBUM PROJECT');
}
function albumProjectJson() {
  const json = JSON.stringify({ format: 'navalha-album-project', version: 1,
    appVersion: '0.2.2-web', exportedAt: new Date().toISOString(),
    title: albumProject.title, artist: albumProject.artist, notes: albumProject.notes,
    tracks: albumProject.tracks.map((track, index) => ({ order: index + 1, id: track.id,
      takeKey: track.takeId, filename: track.filename, title: track.title,
      duration: track.durationSeconds, status: track.status, notes: track.notes,
      trim: track.settings.trimDb, gapAfter: track.settings.gapAfterSeconds,
      fadeIn: track.settings.fadeInSeconds, fadeOut: track.settings.fadeOutSeconds,
      analysis: track.analysis, recipe: track.recipe, review: track.review })) }, null, 2) + '\n';
  if (new TextEncoder().encode(json).byteLength > 8 * 1024 * 1024)
    throw new Error('ALBUM PROJECT exceeds the 8 MiB limit.');
  return json;
}
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; ++bit) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function storedZip(files) {
  const encoder = new TextEncoder();
  const local = [], central = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const bytes = file.bytes instanceof Uint8Array ? file.bytes : new Uint8Array(file.bytes);
    const checksum = crc32(bytes);
    const header = new Uint8Array(30 + name.length);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true); view.setUint16(4, 20, true);
    view.setUint16(6, 0x0800, true); view.setUint16(8, 0, true);
    view.setUint16(10, 0, true); view.setUint16(12, 0x21, true);
    view.setUint32(14, checksum, true); view.setUint32(18, bytes.length, true);
    view.setUint32(22, bytes.length, true); view.setUint16(26, name.length, true);
    header.set(name, 30); local.push(header, bytes);
    const directory = new Uint8Array(46 + name.length);
    const centralView = new DataView(directory.buffer);
    centralView.setUint32(0, 0x02014b50, true); centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true); centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true); centralView.setUint16(12, 0, true);
    centralView.setUint16(14, 0x21, true); centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, bytes.length, true); centralView.setUint32(24, bytes.length, true);
    centralView.setUint16(28, name.length, true); centralView.setUint32(42, offset, true);
    directory.set(name, 46); central.push(directory);
    offset += header.length + bytes.length;
  }
  const directorySize = central.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22); const view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true); view.setUint16(8, files.length, true);
  view.setUint16(10, files.length, true); view.setUint32(12, directorySize, true);
  view.setUint32(16, offset, true);
  return new Blob([...local, ...central, end], { type: 'application/zip' });
}
async function matchAlbumRelativeLevels() {
  if (!albumProject.tracks.length) throw new Error('ADD TAKES BEFORE RELATIVE MATCHING');
  const target = Number(byId('album-target-lufs').value);
  if (!Number.isFinite(target) || target < -24 || target > -6)
    throw new Error('TARGET LUFS EST. must be between -24 and -6.');
  await withBusy(async () => {
    const analysis = [];
    byId('album-project-editor').setAttribute('aria-busy', 'true');
    try {
      for (let index = 0; index < albumProject.tracks.length; ++index) {
        const track = albumProject.tracks[index];
        const take = findTakeForAlbumTrack(track);
        if (!take) throw new Error('Album track is missing from this browser take catalog.');
        setTrackMasterStatus('ALBUM MATCH ANALYZING');
        await decodeTrackMasterFile(fileForTake(take));
        const result = await runTrackMaster('analyze');
        const metrics = result.metrics;
        analysis.push({ inspectedFrames: metrics[0], peak: metrics[1], peakDb: metrics[2],
          rms: metrics[3], rmsDb: metrics[4], lufs: metrics[5], crest: metrics[6],
          corr: metrics[7], headroom: metrics[8] });
        byId('track-master-status').textContent = `${index + 1}/${albumProject.tracks.length} · ${take.filename}`;
      }
      analysis.forEach((metrics, index) => {
        albumProject.tracks[index].analysis = metrics;
        albumProject.tracks[index].settings.trimDb = Math.max(-6, Math.min(6, target - metrics.lufs));
      });
      await saveAlbumProject(); renderAlbumProject();
      setTrackMasterStatus('ALBUM MATCH READY');
      announce('ALBUM MATCH READY');
    } finally { byId('album-project-editor').setAttribute('aria-busy', 'false'); }
  });
}
async function renderAlbumMaster() {
  if (!albumProject.tracks.length) throw new Error('ADD TAKES BEFORE ALBUM RENDER');
  const project = structuredClone(albumProject);
  await withBusy(async () => {
    byId('album-project-editor').setAttribute('aria-busy', 'true');
    const outputs = [];
    let totalBytes = 0;
    try {
      const baseParameters = trackMasterParameters();
      for (let index = 0; index < project.tracks.length; ++index) {
        const track = project.tracks[index];
        const take = findTakeForAlbumTrack(track);
        if (!take) throw new Error('Album track is missing from this browser take catalog.');
        setTrackMasterStatus('ALBUM RENDERING');
        byId('track-master-status').textContent = `${index + 1}/${project.tracks.length} · ${take.filename}`;
        await decodeTrackMasterFile(fileForTake(take));
        const parameters = [...baseParameters];
        parameters[0] += track.settings.trimDb;
        if (parameters[0] < -24 || parameters[0] > 24)
          throw new Error('Combined TRACK/ALBUM trim must remain between -24 and +24 dB.');
        const rendered = await runTrackMaster('render', parameters);
        const pcmWav = encodeStereoPcm24(trackMasterSource.sampleRate, rendered.left, rendered.right);
        const tagged = await rewriteTakeInWorker(new Blob([pcmWav], { type: 'audio/wav' }), {
          title: track.title, artist: project.artist, project: project.title,
          year: '', comment: 'Navalha 2 ALBUM MASTER'
        });
        const wav = new Uint8Array(tagged.rewritten);
        totalBytes += wav.byteLength;
        if (totalBytes > 128 * 1024 * 1024) throw new Error('ALBUM source/output limit exceeded.');
        const stem = track.title.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'track';
        outputs.push({ name: `audio/${String(index + 1).padStart(2, '0')}_${stem}_MASTER.wav`, bytes: wav });
      }
      outputs.push({ name: 'project.navalha-album.json', bytes: new TextEncoder().encode(albumProjectJson()) });
      download(storedZip(outputs), `${albumProject.title.replace(/[^\p{L}\p{N}_-]+/gu, '-') || 'Navalha2-Album'}-MASTER.zip`);
      setTrackMasterStatus('ALBUM RENDER READY');
      announce('ALBUM RENDER READY');
    } catch (error) {
      setTrackMasterStatus('ALBUM RENDER FAILED');
      throw error;
    } finally { byId('album-project-editor').setAttribute('aria-busy', 'false'); }
  });
}

async function renderAlbumMasterManifest() {
  if (!albumMasterManifest || !albumMasterManifest.tracks.length)
    throw new Error('No ALBUM MASTER manifest loaded');
  if (recording) throw new Error('STOP A/B BEFORE RECORDING');
  const resolved = albumMasterManifest.tracks.map(track => ({
    track, take: findTakeForManifestTrack(track)
  }));
  if (resolved.some(item => !item.take))
    throw new Error('Album manifest source missing from take catalog.');
  const totalInputBytes = resolved.reduce((sum, item) => sum + item.take.audio.size, 0);
  if (totalInputBytes > 256 * 1024 * 1024)
    throw new Error('ALBUM manifest source/output limit exceeded.');
  const sourceSnapshot = trackMasterSource;
  const preparedSnapshot = trackMasterPrepared;
  const sourceInfoSnapshot = byId('track-master-source-info').textContent;
  const metricSnapshot = [...document.querySelectorAll('.track-master-metrics dd')]
    .map(element => element.textContent);
  const outputFiles = [];
  let totalOutputBytes = 0;
  const deadline = Date.now() + 10 * 60 * 1000;
  await withBusy(async () => {
    byId('album-project-editor').setAttribute('aria-busy', 'true');
    stopTrackMasterAudition();
    setTrackMasterStatus('ALBUM MASTER RENDERING');
    try {
      const base = trackMasterRecipeFields.map(([name]) => albumMasterManifest.chain[name]);
      for (let index = 0; index < resolved.length; ++index) {
        if (Date.now() > deadline) throw new Error('ALBUM manifest source/output limit exceeded.');
        const { track, take } = resolved[index];
        setTrackMasterStatus(`${index + 1}/${resolved.length} · ${take.filename}`);
        await decodeTrackMasterFile(fileForTake(take));
        const parameters = [...base];
        parameters[0] += track.settings.trimDb;
        if (parameters[0] < -24 || parameters[0] > 24)
          throw new Error('Invalid ALBUM MASTER track settings');
        const rendered = await runTrackMaster('render', parameters);
        const pcmWav = encodeStereoPcm24(trackMasterSource.sampleRate, rendered.left, rendered.right);
        const tagged = await rewriteTakeInWorker(new Blob([pcmWav], { type: 'audio/wav' }), {
          title: track.manifestTitle ?? track.title,
          artist: albumMasterManifest.artist, project: albumMasterManifest.title,
          year: '', comment: 'Navalha 2 C++ ALBUM MASTER batch render'
        });
        const bytes = new Uint8Array(tagged.rewritten);
        totalOutputBytes += bytes.byteLength;
        if (totalOutputBytes > 128 * 1024 * 1024)
          throw new Error('ALBUM manifest source/output limit exceeded.');
        const stem = (track.manifestTitle ?? track.title)
          .replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'track';
        outputFiles.push({ name: `audio/${String(index + 1).padStart(2, '0')}_${stem}_MASTER.wav`, bytes });
      }
      outputFiles.push({ name: 'manifest.navalha-album-master.json',
        bytes: new TextEncoder().encode(albumManifestJson()) });
      const stem = albumMasterManifest.title.replace(/[^\p{L}\p{N}_-]+/gu, '-') || 'Navalha2-Album';
      download(storedZip(outputFiles), `${stem}-ALBUM-MASTER.zip`);
      setTrackMasterStatus('ALBUM MASTER RENDER READY');
      announce('ALBUM MASTER RENDER READY');
    } catch (error) {
      setTrackMasterStatus('ALBUM MASTER RENDER FAILED');
      throw error;
    } finally {
      trackMasterSource = sourceSnapshot;
      trackMasterPrepared = preparedSnapshot;
      byId('track-master-source-info').textContent = sourceInfoSnapshot;
      [...document.querySelectorAll('.track-master-metrics dd')]
        .forEach((element, index) => { element.textContent = metricSnapshot[index] ?? '—'; });
      updateTrackMasterAbControls();
      byId('album-project-editor').setAttribute('aria-busy', 'false');
    }
  });
}
function selectWebTake(id) {
  selectedWebTake = id;
  renderTakeCatalog();
  byId('album-add-take').disabled = albumProject.tracks.length >= 99
    || albumProject.tracks.some(track => track.takeId === id);
}
async function wavSummary(blob) {
  const buffer = await blob.arrayBuffer();
  const view = new DataView(buffer);
  if (view.byteLength < 44 || view.getUint32(0, false) !== 0x52494646 || view.getUint32(8, false) !== 0x57415645)
    throw new Error('The take is not a valid RIFF/WAVE file.');
  const riffEnd = 8 + view.getUint32(4, true);
  if (riffEnd < 44 || riffEnd > view.byteLength)
    throw new Error('The WAV contains an incomplete chunk.');
  let channels = 0, rate = 0, bits = 0, format = 0, dataBytes = 0, align = 0;
  for (let offset = 12; offset + 8 <= riffEnd;) {
    const size = view.getUint32(offset + 4, true);
    const end = offset + 8 + size;
    if (end > riffEnd) throw new Error('The WAV contains an incomplete chunk.');
    if (view.getUint32(offset, false) === 0x666d7420 && size >= 16) {
      format = view.getUint16(offset + 8, true);
      channels = view.getUint16(offset + 10, true);
      rate = view.getUint32(offset + 12, true);
      align = view.getUint16(offset + 20, true);
      bits = view.getUint16(offset + 22, true);
    } else if (view.getUint32(offset, false) === 0x64617461) dataBytes += size;
    offset = end + (size & 1);
  }
  const supportedEncoding = format === 1 && [16, 24, 32].includes(bits)
    || format === 3 && bits === 32;
  if (!supportedEncoding || ![1, 2].includes(channels) || rate < 8000 || rate > 192000
      || align !== channels * bits / 8 || !dataBytes || dataBytes % align !== 0)
    throw new Error('The WAV encoding is not supported by the take catalog.');
  const frames = dataBytes / align;
  if (!frames || frames > 6_000_000 || blob.size > 36 * 1024 * 1024)
    throw new Error('The WAV exceeds the browser take limit.');
  return { channels, rate, bits, frames, format: bits === 24 ? 'PCM24' : bits === 16 ? 'PCM16' : format === 3 ? 'FLOAT32' : 'PCM32' };
}
async function addTakeToCatalog(blob, filename, recipeJson = '', metadata = {}) {
  if (webTakes.length >= 512) throw new Error('TAKE catalog entry limit exceeded.');
  const info = await wavSummary(blob);
  const createdAt = new Date().toISOString();
  let preset = {};
  try { preset = JSON.parse(localStorage.getItem('navalha2-rec-preset') || '{}'); } catch { /* Ignore damaged preferences. */ }
  const randomId = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  const entry = {
    id: `take-${Date.now().toString(36)}-${randomId}`, filename, createdAt,
    durationSeconds: info.frames / info.rate, frames: info.frames,
    sampleRate: info.rate, sampleFormat: info.format, channels: info.channels,
    bitsPerSample: info.bits,
    audio: blob, recipeJson,
    metadata: { title: preset.title || metadata.title || filename.replace(/\.(wav|wave)$/i, ''),
      artist: preset.artist || metadata.artist || '', project: preset.project || metadata.project || '',
      year: preset.year || metadata.year || '', comment: preset.comment || metadata.comment || '' },
    review: { status: 'EXPERIMENT', rating: 0, tags: '', notes: '' }
  };
  await takeStorage('readwrite', store => store.put(entry));
  await refreshTakeCatalog(false);
  return entry;
}
async function saveSelectedTakeReview() {
  const entry = webTakes.find(item => item.id === selectedWebTake);
  if (!entry) return;
  entry.metadata = { title: byId('take-title').value.trim(), artist: byId('take-artist').value.trim(),
    project: byId('take-project').value.trim(), year: byId('take-year').value.trim(),
    comment: byId('take-comment').value.trim() };
  entry.review = { status: byId('take-review-status').value, rating: Number(byId('take-rating').value),
    tags: byId('take-tags').value.trim(), notes: byId('take-notes').value.trim() };
  await takeStorage('readwrite', store => store.put(entry));
  await refreshTakeCatalog();
  announce('TAKE REVIEW SAVED');
}
function fileForTake(entry) {
  return new File([entry.audio], entry.filename, { type: 'audio/wav', lastModified: Date.parse(entry.createdAt) || Date.now() });
}
async function rewriteTakeInWorker(audio, metadata) {
  const worker = new Worker(new URL('./master-worker.js', import.meta.url), { type: 'module' });
  const bytes = await audio.arrayBuffer();
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => finish(new Error('TRACK MASTER exceeded its 120-second limit.')), 120_000);
      const finish = (error, value) => {
        clearTimeout(timer);
        worker.terminate();
        if (error) reject(error);
        else resolve(value);
      };
      worker.onerror = event => finish(new Error(event.message));
      worker.onmessage = ({ data }) => data.error
        ? finish(new Error(data.error)) : finish(null, data);
      worker.postMessage({ id: 1, rewrite: { audio: bytes, metadata } }, [bytes]);
    });
  } catch (error) {
    worker.terminate();
    throw error;
  }
}
async function writeSelectedTakeRiff() {
  const entry = webTakes.find(item => item.id === selectedWebTake);
  if (!entry) return;
  const metadata = { title: byId('take-title').value.trim(), artist: byId('take-artist').value.trim(),
    project: byId('take-project').value.trim(), year: byId('take-year').value.trim(),
    comment: byId('take-comment').value.trim() };
  await withBusy(async () => {
    const panel = byId('take-timeline');
    panel.setAttribute('aria-busy', 'true');
    try {
      const originalInfo = await wavSummary(entry.audio);
      const result = await rewriteTakeInWorker(entry.audio, metadata);
      const audio = new Blob([result.rewritten], { type: 'audio/wav' });
      const info = await wavSummary(audio);
      const expectedAudioBytes = originalInfo.frames * originalInfo.channels * originalInfo.bits / 8;
      if (result.audioBytes !== expectedAudioBytes || info.frames !== originalInfo.frames
          || info.channels !== originalInfo.channels || info.rate !== originalInfo.rate)
        throw new Error('Rewritten WAV does not match the original audio layout.');
      const createdAt = new Date().toISOString();
      const stem = entry.filename.replace(/\.(wav|wave)$/i, '');
      const extension = entry.filename.match(/\.(wav|wave)$/i)?.[0] ?? '.wav';
      const timestamp = createdAt.replaceAll(':', '-').replaceAll('.', '-');
      const originalBackup = entry.backups?.[0] ?? {
        filename: `${stem}_before-riff-${timestamp}${extension}`,
        createdAt, audio: entry.audio
      };
      entry.backups = [originalBackup];
      entry.audio = audio;
      entry.metadata = metadata;
      entry.frames = info.frames;
      entry.channels = info.channels;
      entry.bitsPerSample = info.bits;
      entry.sampleRate = info.rate;
      await takeStorage('readwrite', store => store.put(entry));
      await refreshTakeCatalog();
      download(audio, entry.filename);
      announce('RIFF METADATA WRITTEN BACKUP SAVED');
    } finally {
      panel.setAttribute('aria-busy', 'false');
    }
  });
}
function recordedTakeFilename() {
  return `Navalha2-${new Date().toISOString().replaceAll(':', '-').slice(0, 19)}Z.wav`;
}
function showRecordingPreset() {
  let preset = {};
  try { preset = JSON.parse(localStorage.getItem('navalha2-rec-preset') || '{}'); } catch { /* Ignore damaged preferences. */ }
  byId('take-preset-info').textContent = preset.title || preset.project || preset.artist
    ? `${translate('REC PRESET')} | ${preset.title || preset.project || preset.artist}`
    : translate('REC PRESET | EMPTY');
}
async function setRecordingPreset() {
  const entry = webTakes.find(item => item.id === selectedWebTake);
  if (!entry) return;
  const metadata = { title: byId('take-title').value.trim(), artist: byId('take-artist').value.trim(),
    project: byId('take-project').value.trim(), year: byId('take-year').value.trim(),
    comment: byId('take-comment').value.trim() };
  localStorage.setItem('navalha2-rec-preset', JSON.stringify(metadata));
  showRecordingPreset();
  announce('REC PRESET SAVED');
}
byId('take-save-review').addEventListener('click', doAction(saveSelectedTakeReview));
byId('take-use-a').addEventListener('click', doAction(() => {
  const entry = webTakes.find(item => item.id === selectedWebTake);
  if (entry) return loadFiles([[0, fileForTake(entry)]]);
}));
byId('take-use-b').addEventListener('click', doAction(() => {
  const entry = webTakes.find(item => item.id === selectedWebTake);
  if (entry) return loadFiles([[1, fileForTake(entry)]]);
}));
byId('take-download').addEventListener('click', () => {
  const entry = webTakes.find(item => item.id === selectedWebTake);
  if (entry) download(entry.audio, entry.filename);
});
byId('take-send-master').addEventListener('click', doAction(async () => {
  const entry = webTakes.find(item => item.id === selectedWebTake);
  if (!entry) return;
  await decodeTrackMasterFile(fileForTake(entry));
  byId('track-master-panel').scrollIntoView({ block: 'start', behavior: 'auto' });
  announce('TAKE SENT TO TRACK MASTER');
}));
byId('take-export-recipe').addEventListener('click', () => {
  const entry = webTakes.find(item => item.id === selectedWebTake);
  if (entry?.recipeJson) download(new Blob([entry.recipeJson], { type: 'application/json' }),
    entry.filename.replace(/\.(wav|wave)$/i, '.recipe.json'));
});
byId('take-write-riff').addEventListener('click', doAction(writeSelectedTakeRiff));
byId('take-download-backup').addEventListener('click', () => {
  const entry = webTakes.find(item => item.id === selectedWebTake);
  const backup = entry?.backups?.at(-1);
  if (backup) {
    download(backup.audio, backup.filename);
    announce('RIFF BACKUP DOWNLOAD STARTED');
  }
});
byId('take-set-preset').addEventListener('click', doAction(setRecordingPreset));
byId('take-clear-preset').addEventListener('click', () => {
  localStorage.removeItem('navalha2-rec-preset');
  showRecordingPreset();
  announce('REC PRESET CLEARED');
});
byId('album-add-take').addEventListener('click', doAction(addSelectedTakeToAlbum));
for (const [id, key] of [['album-title', 'title'], ['album-artist', 'artist'], ['album-notes', 'notes']])
  byId(id).addEventListener('change', doAction(async event => {
    albumProject[key] = event.target.value.trim();
    await saveAlbumProject(); renderAlbumProject();
    announce('ALBUM PROJECT SAVED');
  }));
byId('album-track-list').addEventListener('click', doAction(async event => {
  const button = event.target.closest('button[data-album-action]');
  if (!button) return;
  const index = albumProject.tracks.findIndex(track => track.takeId === button.dataset.albumTrack);
  if (index < 0) return;
  if (button.dataset.albumAction === 'up' && index > 0)
    [albumProject.tracks[index - 1], albumProject.tracks[index]] = [albumProject.tracks[index], albumProject.tracks[index - 1]];
  else if (button.dataset.albumAction === 'down' && index + 1 < albumProject.tracks.length)
    [albumProject.tracks[index + 1], albumProject.tracks[index]] = [albumProject.tracks[index], albumProject.tracks[index + 1]];
  else if (button.dataset.albumAction === 'remove') albumProject.tracks.splice(index, 1);
  await saveAlbumProject(); renderAlbumProject();
  byId('album-add-take').disabled = !webTakes.some(item => item.id === selectedWebTake)
    || albumProject.tracks.length >= 99 || albumProject.tracks.some(track => track.takeId === selectedWebTake);
}));
byId('album-track-list').addEventListener('change', doAction(async event => {
  const input = event.target.closest('input[data-album-setting]');
  if (!input) return;
  const track = albumProject.tracks.find(item => item.takeId === input.dataset.albumTrack);
  const value = Number(input.value);
  if (!track || !Number.isFinite(value) || value < Number(input.min) || value > Number(input.max))
    throw new Error('ALBUM track setting is outside its permitted range.');
  track.settings[input.dataset.albumSetting] = value;
  await saveAlbumProject(); renderAlbumProject();
}));
byId('album-export').addEventListener('click', doAction(() => {
  if (!albumProject.tracks.length) throw new Error('ADD A TAKE BEFORE EXPORTING ALBUM PROJECT');
  const stem = albumProject.title.replace(/[^\p{L}\p{N}_-]+/gu, '-') || 'Navalha2-Album';
  download(new Blob([albumProjectJson()], { type: 'application/json' }), `${stem}.navalha-album.json`);
  announce('ALBUM PROJECT EXPORTED');
}));
byId('album-import').addEventListener('change', doAction(async ({ target }) => {
  const file = target.files?.[0]; target.value = '';
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) throw new Error('ALBUM PROJECT exceeds the 8 MiB limit.');
  albumProject = normalizedAlbumProject(JSON.parse(await file.text()));
  await saveAlbumProject(); renderAlbumProject(true);
  byId('album-add-take').disabled = !webTakes.some(item => item.id === selectedWebTake)
    || albumProject.tracks.length >= 99 || albumProject.tracks.some(track => track.takeId === selectedWebTake);
  announce('ALBUM PROJECT IMPORTED');
}));
byId('album-manifest-file').addEventListener('change', doAction(async ({ target }) => {
  const file = target.files?.[0]; target.value = '';
  await loadAlbumMasterManifest(file);
}));
byId('album-match').addEventListener('click', doAction(matchAlbumRelativeLevels));
byId('album-render').addEventListener('click', doAction(renderAlbumMaster));
byId('album-render-manifest').addEventListener('click', doAction(renderAlbumMasterManifest));
byId('take-import-folder').addEventListener('change', doAction(async ({ target }) => {
  const selected = [...target.files].filter(file => /\.(wav|wave)$/i.test(file.name));
  target.value = '';
  if (!selected.length) throw new Error('Select a folder containing WAV takes.');
  const capacity = Math.max(0, 512 - webTakes.length);
  if (!capacity) throw new Error('TAKE catalog entry limit exceeded.');
  let imported = 0;
  for (const file of selected.slice(0, capacity)) {
    if (file.size > maxFileBytes) continue;
    await addTakeToCatalog(file, file.name);
    imported++;
  }
  if (!imported) throw new Error('The WAV exceeds the browser take limit.');
  announce('WAV TAKE(S) IMPORTED');
}));
showRecordingPreset();
Promise.all([refreshTakeCatalog(false), loadAlbumProject()])
  .catch(() => announce('TAKE CATALOG STORAGE FAILED'));
byId('save').addEventListener('click', doAction(async () => {
  await readProjectRuntime();
  await sessionStorage('readwrite', store => store.put(snapshot(), 'current'));
  announce('Sessão e fontes salvas neste navegador.');
}));
byId('restore').addEventListener('click', doAction(async () => {
  // Start from the click so the browser can unlock the audio context.
  if (busy || recording) return;
  await withBusy(async () => {
    await openEngine();
    const saved = await sessionStorage('readonly', store => store.get('current'));
    if (saved?.version !== 1) throw new Error('Nenhuma sessão salva neste navegador.');
    saved.formState = { ...saved.formState, enabled: false, hold: false };
    await replaceSources(saved.files.map((file, index) => [index, file, saved.embeddedWav?.[index]]),
      () => restoreControls(saved));
    formUndo = [];
    formRedo = [];
  });
}));

async function portableWorker(data, transfer) {
  const worker = new Worker('./project-worker.js');
  let timer;
  try {
    return await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('O leitor de projetos não respondeu.')), 20000);
      worker.onmessage = ({ data: result }) => {
        if (result.error) reject(new Error(result.error));
        else resolve(result);
      };
      worker.onerror = () => reject(new Error('Falha ao iniciar o leitor de projetos.'));
      worker.postMessage(data, transfer);
    });
  } finally {
    clearTimeout(timer);
    worker.terminate();
  }
}

async function legacyCodec(operation, payload = {}) {
  const result = await portableWorker({ legacy: { operation, ...payload } });
  return result.legacy;
}

function portableControls(original, project) {
  const { sequencer, dsp, gesture, sources } = project;
  const { patterns, currentPattern, bpm, tmode } = sequencer;
  const { pitch, pitchMode, gain, sourceMixer } = dsp;
  const { mode, jitter, seed } = gesture.timing;
  const memory = Array.isArray(gesture.memory) ? gesture.memory : [];
  const savedTransform = gesture.transform;
  const transform = savedTransform && Array.isArray(savedTransform.base)
    ? { patternIndex: Math.max(0, Math.min(9, Number(savedTransform.patternIndex) || 0)),
      base: Array.from({ length: 8 }, (_, step) => Number(savedTransform.base[step]) || 0),
      mutationAmount: Number(savedTransform.mutationAmount) || 0,
      erosionAmount: Number(savedTransform.erosionAmount) || 0,
      deconstructAmount: Number(savedTransform.deconstructAmount) || 0 }
    : null;
  const points = Array.isArray(gesture.trace?.points) ? gesture.trace.points : [];
  const savedAssisted = gesture.assistedPerformer ?? {};
  const parsedSeed = Number.parseInt(String(savedAssisted.decisionSeed ?? '4E415632').replace(/^0x/i, ''), 16);
  const motifMemory = gesture.motifMemory ?? {};
  const cuts = ['A', 'B'].map(key => sources[key].slicing.slices);
  const voices = Array.from({ length: 2 }, (_, index) => {
    const saved = dsp.virtualVoices?.[index];
    if (!saved) return { ...virtualVoices[index], pattern: [...virtualVoices[index].pattern] };
    const pattern = Array.isArray(saved.pattern) ? saved.pattern : [];
    return {
      enabled: Boolean(saved.enabled), source: saved.source === 'B' ? 1 : 0,
      division: [1, 2, 4, 8].includes(Number(saved.division)) ? Number(saved.division) : 2,
      patternLength: Math.max(1, Math.min(16, pattern.length || 8)),
      pattern: Array.from({ length: 16 }, (_, step) =>
        Number.isFinite(Number(pattern[step])) ? Math.max(0, Math.min(127, Number(pattern[step]))) : step < 8 ? step : 0),
      focusStart: Math.max(0, Math.min(0.99, Number(saved.focusStart ?? 0) / 100)),
      focusEnd: Math.max(0.01, Math.min(1, Number(saved.focusEnd ?? 100) / 100)),
      pitch: Math.max(-12, Math.min(11, Number(saved.pitch ?? 0))),
      level: Math.max(0, Math.min(0.8, Number(saved.level ?? 0.28))),
      pan: Math.max(-1, Math.min(1, Number(saved.pan ?? 0))),
      attack: Math.max(0.001, Math.min(0.5, Number(saved.attack ?? 8) / 1000)),
      release: Math.max(0.005, Math.min(1.5, Number(saved.release ?? 80) / 1000))
    };
  });
  return {
    settings: [bpm, tmode, timingModes.indexOf(mode), jitter, pitch, sourceMixer.balance, gain],
    pattern: currentPattern - 1, patterns, timingSeed: seed, pitchWet: pitchMode,
    activeSourceIndex: project.activeSource === 'B' ? 1 : 0,
    patternMemory: Array.from({ length: 10 }, (_, row) =>
      Array.from({ length: 8 }, (_, step) => Boolean(memory[row]?.[step]))),
    patternTransform: transform,
    tracePoints: points.slice(0, 512).map(point => ({ t: Math.max(0, Number(point.t) || 0),
      bpm: Math.max(20, Math.min(400, Number(point.bpm) || 120)),
      pitch: Math.max(-12, Math.min(11, Number(point.pitch) || 0)) })),
    formState: normalizedFormState(gesture.formDirector),
    formBanks: normalizedFormBanks(sources),
    activeFormBanks: ['A', 'B'].map(key => formBankProfile(sources[key].slicing.activeSliceBank)),
    assisted: normalizedAssisted(savedAssisted),
    assistedSeed: Number.isFinite(parsedSeed) ? parsedSeed >>> 0 : 0x4e415632,
    assistedState: Number(savedAssisted.decisionState ?? parsedSeed) >>> 0,
    assistedCursor: Math.max(0, Number(savedAssisted.decisionCursor) || 0),
    motifLocks: { ...motifLocks, ...(motifMemory.locks ?? {}) },
    motifSlots: Array.from({ length: 8 }, (_, index) => motifMemory.slots?.[index] ?? null),
    selectedMotif: Math.max(0, Math.min(7, Number(motifMemory.selected) || 0)),
    albumProject: project.albumProject,
    projectBase: original.version === 2 ? original : project, authoredCuts: cuts, voices,
    sources: cuts.map((bank, index) => {
      const { level, pan, width, mute, solo } = sourceMixer['AB'[index]];
      return [Math.min(...bank.map(slice => slice[0])) * 100,
        Math.max(...bank.map(slice => slice[1])) * 100,
        bank.length, level, pan, width, mute, solo];
    })
  };
}

function composedProject(audio) {
  const project = projectBase ? structuredClone(projectBase) : {
    format: 'navalha-project', version: 2, appVersion: '0.2.2-web', activeSource: 'A'
  };
  project.activeSource = 'AB'[activeSourceIndex];
  const [tempo, clock, transpose, balance, master] = settings();
  project.sequencer = { ...project.sequencer, patterns, currentPattern: pattern + 1,
    bpm: tempo[3], tmode: tempo[1] };
  project.gesture = { ...project.gesture, timing: {
    ...project.gesture?.timing, mode: timingModes[clock[1]], jitter: clock[3], seed: clock[4]
  } };
  project.gesture.memory = patternMemory.map(row => [...row]);
  project.gesture.transform = {
    patternIndex: patternTransform?.patternIndex ?? pattern,
    base: patternTransform ? [...patternTransform.base] : null,
    mutationAmount: patternTransform?.mutationAmount ?? 0,
    erosionAmount: patternTransform?.erosionAmount ?? 0,
    deconstructAmount: patternTransform?.deconstructAmount ?? 0
  };
  project.gesture.trace = { ...project.gesture?.trace,
    points: tracePoints.map(point => ({ t: point.t, bpm: point.bpm, pitch: point.pitch })) };
  project.gesture.formDirector = portableFormState();
  project.gesture.assistedPerformer = {
    ...project.gesture?.assistedPerformer,
    ...assisted,
    decisionSeed: assistedSeed.toString(16).toUpperCase().padStart(8, '0'),
    decisionState: assistedState,
    decisionCursor: assistedCursor
  };
  project.gesture.motifMemory = { selected: selectedMotif,
    slots: motifSlots.map(snapshot => snapshot ? structuredClone(snapshot) : null),
    locks: { ...motifLocks } };
  const mixer = { ...project.dsp?.sourceMixer, balance: balance[3],
    automation: { ...project.dsp?.sourceMixer?.automation, enabled: assisted.autoMix,
      dimensions: ['balance', 'pan', 'width'], excludes: ['level', 'mute', 'solo'] } };
  project.dsp = { ...project.dsp, pitch: transpose[3], pitchMode: transpose[4],
    gain: master[3], sourceMixer: mixer };
  project.dsp.virtualVoices = virtualVoices.map((voice, index) => ({
    ...project.dsp.virtualVoices?.[index], enabled: voice.enabled,
    source: voice.source === 1 ? 'B' : 'A', division: voice.division,
    pattern: voice.pattern.slice(0, voice.patternLength),
    focusStart: voice.focusStart * 100, focusEnd: voice.focusEnd * 100,
    pitch: voice.pitch, level: voice.level, pan: voice.pan,
    attack: voice.attack * 1000, release: voice.release * 1000
  }));
  project.sources = { ...project.sources };
  for (const [index, key] of ['A', 'B'].entries()) {
    const [, , flags, level, pan, width] = mix(index);
    mixer[key] = { ...mixer[key], level, pan, width, mute: Boolean(flags & 1), solo: Boolean(flags & 2) };
    const source = project.sources[key];
    const [, , count, first, last] = divide(index);
    const widthOfSlice = (last - first) / count;
    const slices = authoredCuts[index] ?? Array.from({ length: count }, (_, i) =>
      [first + widthOfSlice * i, i + 1 === count ? last : first + widthOfSlice * (i + 1)]);
    project.sources[key] = {
      ...source,
      sample: embeddedWav[index] && source?.sample ? source.sample : {
        filename: files[index]?.name ?? '', type: audio[index] ? 'audio/wav' : '',
        relativePath: '', size: audio[index]?.length ?? 0,
        lastModified: files[index]?.lastModified ?? 0, embedded: false
      },
      slicing: { ...source?.slicing, slices, storedCount: slices.length, operationalCount: slices.length,
        sliceBanks: Object.fromEntries(Object.entries(formBanks[index]).map(([profile, bank]) =>
          [profile.toUpperCase(), bank.map(cut => [...cut])])),
        activeSliceBank: activeFormBanks[index].toUpperCase() }
    };
  }
  project.hasAlbumProject = true;
  project.albumProject = JSON.parse(albumProjectJson());
  return project;
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const legacyFileLimit = 1024 * 1024;
byId('legacy-import').addEventListener('change', doAction(async ({ target }) => {
  const selected = [...target.files];
  target.value = '';
  if (!selected.length) return;
  byId('legacy-dialog').close();
  if (recording) throw new Error('Stop recording before importing legacy files.');
  const nvlFile = selected.filter(file => file.name.toLowerCase().endsWith('.nvl')).at(-1);
  const ptnFile = selected.filter(file => file.name.toLowerCase().endsWith('.ptn')).at(-1);
  if (!nvlFile && !ptnFile) throw new Error('Select a .nvl or .ptn file.');
  for (const file of [nvlFile, ptnFile].filter(Boolean))
    if (file.size > legacyFileLimit) throw new Error('Legacy file exceeds the 1 MiB web limit.');

  await withBusy(async () => {
    const nvl = nvlFile
      ? await legacyCodec('parseNvl', { text: await nvlFile.text(), name: nvlFile.name }) : null;
    const ptn = ptnFile
      ? await legacyCodec('parsePtn', { text: await ptnFile.text(), name: ptnFile.name }) : null;
    const commands = [['stop'], ['reset']];
    if (nvl) commands.push(['divide', 0, nvl.slices.length, 0, 1],
      ...nvl.slices.map(([start, end], index) => ['slice', 0, index, start, end]));
    if (ptn) {
      if (patternTransform) commands.push(['commitTransform', patternTransform.patternIndex]);
      ptn.rows.forEach((row, rowIndex) => row.forEach((cell, step) =>
        commands.push(['cell', rowIndex, step, cell])));
    }
    const instance = await openEngine();
    await instance.send(commands);
    if (nvl) {
      authoredCuts[0] = nvl.slices.map(slice => [...slice]);
      sourceControls[0].start.value = (Math.min(...authoredCuts[0].map(slice => slice[0])) * 100).toFixed(1);
      sourceControls[0].end.value = (Math.max(...authoredCuts[0].map(slice => slice[1])) * 100).toFixed(1);
      waveRegions[0] = [Math.min(...authoredCuts[0].map(slice => slice[0])),
        Math.max(...authoredCuts[0].map(slice => slice[1]))];
      waveSelections[0] = null;
      waveEditMode = 'region';
      bladeState[0] = null;
      legacySampleReference = nvl.sampleReference;
      if (nvl.patternReference) legacyPatternReference = nvl.patternReference;
    }
    if (ptn) {
      ptn.rows.forEach((row, rowIndex) => { patterns[rowIndex] = [...row]; });
      patternTransform = null;
      legacyPatternReference = ptn.name;
    }
    showSources();
    if (nvl) {
      setCountValue(0, authoredCuts[0].length);
      setSlices(0);
      syncSliceBounds(0);
      syncBladeButtons(0);
    }
    showPattern();
    const messages = ['LEGACY IMPORTED'];
    if (nvl) messages.push(`${nvl.operationalCount} SLICES`);
    if (ptn) messages.push('PATTERNS');
    if (nvl?.sampleReference) messages.push('LOAD SOURCE A MANUALLY');
    const warnings = (nvl?.incomplete.length ?? 0) + (nvl?.inverted.length ?? 0)
      + (nvl?.unknownCount ?? 0) + (ptn?.warningCount ?? 0);
    if (warnings) messages.push(`${warnings} WARNINGS`);
    announce(messages.join(' · '));
  });
}));

byId('legacy-export-nvl').addEventListener('click', doAction(async () => {
  byId('legacy-dialog').close();
  if (recording) throw new Error('Stop recording before exporting legacy files.');
  const result = await legacyCodec('encodeNvl', {
    sampleReference: files[0]?.name ?? legacySampleReference,
    patternReference: legacyPatternReference || 'patterns.ptn',
    slices: currentCuts(0)
  });
  download(new Blob([result.text], { type: 'text/plain;charset=utf-8' }), 'Navalha2-Slices.nvl');
  announce('LEGACY .NVL EXPORTED');
}));

byId('legacy-export-ptn').addEventListener('click', doAction(async () => {
  byId('legacy-dialog').close();
  if (recording) throw new Error('Stop recording before exporting legacy files.');
  const result = await legacyCodec('encodePtn', { rows: patterns });
  download(new Blob([result.text], { type: 'text/plain;charset=utf-8' }), 'Navalha2-Patterns.ptn');
  announce('LEGACY .PTN EXPORTED');
}));

function libraryRelativePath(file) {
  const path = file.webkitRelativePath;
  return path ? path.slice(path.indexOf('/') + 1) : file.name;
}

function findProjectSource(reference) {
  const relative = (reference.relativePath || reference.filename).replaceAll('\\', '/');
  if (!relative || /[:\0]/.test(relative)
      || relative.split('/').some(part => !part || part === '.' || part === '..')) return null;
  const suitable = file => file.size > 0 && file.size <= maxFileBytes
    && (!reference.size || file.size === reference.size);
  const exact = libraryFiles.find(file => libraryRelativePath(file) === relative && suitable(file));
  if (exact) return exact;
  if (relative.includes('/')) return null;
  const matches = libraryFiles.filter(file => file.name === relative && suitable(file));
  return matches.length === 1 ? matches[0] : null;
}

byId('open-project').addEventListener('change', doAction(async ({ target }) => {
  const file = target.files[0];
  target.value = '';
  if (!file) return;
  if (recording) throw new Error('Encerre a gravação antes de abrir um projeto.');
  const lightweight = /\.navalha$/i.test(file.name);
  const limit = lightweight ? 1024 * 1024 : 2 * maxFileBytes + 1024 * 1024 + 4096;
  if (file.size > limit)
    throw new Error('O projeto excede o limite desta edição web.');
  await withBusy(async () => {
    announce(lightweight ? 'Reading Navalha project…' : 'Lendo projeto portátil…');
    const bytes = await file.arrayBuffer();
    const request = lightweight ? { project: bytes } : { open: bytes };
    const { normalized, original, audio } = await portableWorker(request, [bytes]);
    const missing = new Set();
    const replacements = audio.map((payload, index) => {
      const source = 'AB'[index];
      const reference = normalized.sources[source].sample;
      if (payload.length) {
        const name = reference.filename || `Fonte-${source}.wav`;
        return [index, new File([payload], name, { type: 'audio/wav' }), true];
      }
      const external = lightweight ? findProjectSource(reference) : null;
      if (lightweight && !external && (reference.filename || reference.relativePath)) missing.add(source);
      return [index, external];
    });
    const saved = portableControls(original, normalized);
    saved.assisted.enabled = false;
    await replaceSources(replacements, () => restoreControls(saved),
      lightweight ? index => missing.add('AB'[index]) : null);
    formUndo = [];
    formRedo = [];
    announce(`Projeto aberto · ${file.name}`);
    if (missing.size) announce(`PROJECT SOURCES MISSING · ${[...missing].sort().join('/')}`);
  });
}));

async function readProjectRuntime() {
  await patternToolsQueue;
  if (!engine) return;
  applyRuntimeProject(await (await engine.ready).inspectRuntimeState());
}

byId('save-lightweight').addEventListener('click', doAction(async () => {
  if (recording) throw new Error('Encerre a gravação antes de exportar o projeto.');
  await withBusy(async () => {
    await readProjectRuntime();
    const metadata = composedProject([null, null]);
    for (const [index, key] of ['A', 'B'].entries()) {
      const prior = projectBase?.sources?.[key]?.sample;
      const file = files[index];
      if (file && !embeddedWav[index]) {
        metadata.sources[key].sample = {
          filename: file.name, type: file.type, relativePath: libraryRelativePath(file),
          size: file.size, lastModified: file.lastModified, embedded: false
        };
      } else if (prior) {
        metadata.sources[key].sample = {
          ...prior, size: embeddedWav[index] ? 0 : prior.size,
          embedded: false
        };
      }
    }
    const body = new TextEncoder().encode(JSON.stringify(metadata));
    await portableWorker({ project: body.buffer });
    download(new Blob([body], { type: 'application/json' }), 'Navalha2-Projeto.navalha');
    announce('Navalha project download started.');
  });
}));

byId('save-project').addEventListener('click', doAction(async () => {
  if (recording) throw new Error('Encerre a gravação antes de exportar o projeto.');
  await withBusy(async () => {
    announce('Preparando projeto portátil…');
    const instance = files.some(Boolean) ? await openEngine() : null;
    await readProjectRuntime();
    const audio = [];
    for (const [index, file] of files.entries()) {
      if (!file) {
        audio.push(null);
      } else if (embeddedWav[index]) {
        audio.push(new Uint8Array(await file.arrayBuffer()));
      } else {
        const { left, right } = await decode(instance, file, index);
        audio.push(encodeProjectSource(instance.context.sampleRate, left, right));
      }
    }
    const metadata = composedProject(audio);
    const transfer = audio.filter(Boolean).map(bytes => bytes.buffer);
    const { archive } = await portableWorker({ metadata, audio }, transfer);
    download(new Blob([archive], { type: 'application/zip' }), 'Navalha2-Projeto.zip');
    announce('Download do projeto ZIP iniciado.');
  });
}));

byId('record').addEventListener('click', doAction(async () => {
  const instance = await openEngine();
  if (recording) {
    await instance.send([], [], false);
    return;
  }
  if (!files.some(Boolean)) throw new Error('Carregue uma fonte antes de gravar.');
  if (take) throw new Error('Salve o WAV anterior antes de iniciar outra gravação.');
  const sampleFormat = byId('record-format').value;
  recording = createTakeEncoder(instance.context.sampleRate, sampleFormat);
  byId('record-format').disabled = true;
  const projectSnapshot = snapshot();
  projectSnapshot.files = files.map(file => file?.name ?? null);
  recordingRecipe = JSON.stringify({ format: 'navalha-take-recipe', version: 1,
    appVersion: '0.2.2-web', capturedAt: new Date().toISOString(),
    captureScope: 'web-state-before-recording', sampleFormat, project: projectSnapshot }, null, 2);
  try {
    await instance.send([], [], true);
    byId('record').setAttribute('aria-pressed', 'true');
    announce('Gravando a saída estéreo. Pressione REC novamente para concluir.');
  } catch (error) {
    recording = null;
    recordingRecipe = '';
    byId('record-format').disabled = false;
    throw error;
  }
}));
byId('save-take').addEventListener('click', doAction(async () => {
  if (!take) return;
  const name = `Navalha2-${new Date().toISOString().replaceAll(':', '-').slice(0, 19)}Z.wav`;
  if (typeof globalThis.showSaveFilePicker === 'function') {
    let handle;
    try {
      handle = await showSaveFilePicker({
        id: 'navalha2-takes', suggestedName: name,
        types: [{ description: 'Áudio WAV', accept: { 'audio/wav': ['.wav'] } }]
      });
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (error.name !== 'SecurityError') throw error;
    }
    if (handle) {
      const writer = await handle.createWritable();
      await writer.write(take);
      await writer.close();
      take = null;
      refreshTakeDownload();
      announce('WAV gravado no local escolhido.');
      return;
    }
  }
  download(take, name);
  take = null;
  refreshTakeDownload();
  announce('Download do WAV iniciado nas preferências do navegador.');
}));
