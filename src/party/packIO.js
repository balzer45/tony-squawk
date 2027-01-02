// The CSV picker and download for Mingo Kingdom trivia and for basketball rosters, and VoxForge status signature helpers.
// Keeps desktop IPC, browser Blob/input fallbacks, and error reporting testable in Node as well as the browser.
export const TEMPLATE_FILENAME = 'mingo-kingdom-template.csv';
export const BLOB_REVOKE_MS = 60000;

/** Triggers a browser Blob download by temporarily attaching the link to document.body and keeping the URL alive long enough for Safari/WebKit. */
export function downloadBlobCsv(text, filename = TEMPLATE_FILENAME, { doc = globalThis.document, urlApi = globalThis.URL, BlobCtor = globalThis.Blob, schedule = setTimeout } = {}) {
  if (!doc?.createElement || !doc?.body || !urlApi?.createObjectURL) throw new Error('Browser download is unavailable.');
  const url = urlApi.createObjectURL(new BlobCtor([text], { type: 'text/csv;charset=utf-8' }));
  const a = doc.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  if (a.style) a.style.display = 'none';
  doc.body.appendChild(a);
  try { a.click(); } finally { a.remove?.(); }
  schedule(() => { try { urlApi.revokeObjectURL?.(url); } catch { /* ignore */ } }, BLOB_REVOKE_MS);
  return true;
}

/** Creates the CSV import/template controller used by Mingo Kingdom's rules card. */
export function createPackIO({ templateCsv, onImport, toast, desktop = () => globalThis.tonyDesktop, doc = globalThis.document, urlApi = globalThis.URL, BlobCtor = globalThis.Blob, schedule = setTimeout } = {}) {
  let fileInput = null, picking = false, saving = false;

  const ensureInput = () => {
    if (!doc?.createElement || !doc?.body) return null;
    fileInput = doc.getElementById?.('pack-csv-picker') ?? fileInput;
    if (!fileInput) {
      fileInput = doc.createElement('input');
      fileInput.id = 'pack-csv-picker';
      fileInput.type = 'file';
      fileInput.accept = '.csv,.tsv,.txt,text/csv,text/plain';
      if (fileInput.style) fileInput.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
    }
    if (!fileInput.isConnected) doc.body.appendChild(fileInput);
    fileInput.onchange = () => {
      const f = fileInput.files?.[0];
      fileInput.value = '';
      if (f) importFile(f);
    };
    return fileInput;
  };

  async function importFile(file) {
    if (!file) return false;
    try {
      const text = await file.text();
      await onImport(file.name, text);
      return true;
    } catch (e) {
      toast?.(`Could not read CSV file: ${e?.message || 'unknown error'}`);
      return false;
    }
  }

  async function pickFile() {
    if (picking) return false;
    const api = desktop?.();
    if (api?.pickCSV) {
      picking = true;
      try {
        const picked = await api.pickCSV();
        if (!picked || picked.canceled) return false;
        if (picked.error) { toast?.(picked.error); return false; }
        await onImport(picked.name, picked.text);
        return true;
      } catch (e) {
        toast?.(`Could not open file chooser: ${e?.message || 'unknown error'}`);
        return false;
      } finally {
        picking = false;
      }
    }
    const input = ensureInput();
    if (!input) { toast?.('File chooser is unavailable here.'); return false; }
    input.value = '';
    input.click();
    return true;
  }

  const downloadTemplate = () => saveText(templateCsv, TEMPLATE_FILENAME, 'template');
  /** Saves any table under a name. what: how to call it in the messages. */
  async function saveText(text, name, what = 'table') {
    if (saving) return false;
    const api = desktop?.();
    if (api?.saveCSV) {
      saving = true;
      try {
        const res = await api.saveCSV(text, name);
        if (!res || res.canceled) return false;
        if (res.error) { toast?.(res.error); return false; }
        toast?.(`Saved ${what}: ${res.name || name}`);
        return true;
      } catch (e) {
        toast?.(`Could not save ${what}: ${e?.message || 'unknown error'}`);
        return false;
      } finally {
        saving = false;
      }
    }
    try {
      downloadBlobCsv(text, name, { doc, urlApi, BlobCtor, schedule });
      toast?.(`Downloaded ${name}`);
      return true;
    } catch (e) {
      toast?.(`Could not download ${what}: ${e?.message || 'unknown error'}`);
      return false;
    }
  }

  if (doc) ensureInput();
  return { pickFile, downloadTemplate, saveText, importFile, busy: () => picking || saving };
}

/** Formats a duration in seconds for compact UI timers and ETAs. */
export function formatDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60), rem = s % 60;
  return rem ? `${m}m ${rem}s` : `${m}m`;
}

/** Summarizes the VoxForge voice setup UI so unchanged polls never redraw the card and text-only updates never rebuild buttons. */
export function voiceUiState({ studioState, voiceOk = null, voiceReason = '', voiceSetup, baked = 0, web = false }) {
  const busy = ['downloading', 'installing', 'starting'].includes(voiceSetup?.status);
  const voiceBad = studioState === 'on' && voiceOk === false;
  const needsVoices = !busy && (studioState === 'none' || voiceBad);
  const btnMode = busy ? 'cancel' : needsVoices ? (voiceBad ? 'repair' : 'download') : 'none';
  const showBar = busy || studioState === 'checking' || studioState === 'waking';
  const indeterminate = !busy && (studioState === 'checking' || studioState === 'waking');
  const pct = busy ? Math.max(2, Math.min(100, Math.round((Number(voiceSetup?.progress) || 0) * 100))) : 0;
  const elapsed = Number(voiceSetup?.elapsedSec) || 0;
  const eta = Number.isFinite(voiceSetup?.etaSec) ? voiceSetup.etaSec : null;
  const metaParts = [];
  if (busy) {
    metaParts.push(`${pct}%`);
    if (elapsed > 0) metaParts.push(`Elapsed ${formatDuration(elapsed)}`);
    if (eta != null) metaParts.push(eta <= 5 ? 'Almost done…' : `~${formatDuration(eta)} left`);
  } else if (studioState === 'checking') {
    metaParts.push(web ? 'Looking for the voices…' : 'Checking local voice server…');
  } else if (studioState === 'waking') {
    metaParts.push(web ? 'Starting the voices…' : 'Starting local voice server…');
  }
  const meta = metaParts.join(' · ');
  const detail = busy ? String(voiceSetup?.detail ?? '') : '';
  const logs = Array.isArray(voiceSetup?.logs) ? voiceSetup.logs : [];
  const note = busy
    ? (voiceSetup?.step || (web ? 'Fetching the voices…' : 'Setting up VoxForge Studio…'))
    : baked
      ? `Pre-voiced pack ready (${baked} audio clips) — questions pre-buffer during play.`
      : studioState === 'checking'
        ? 'Verifying Kokoro realtime voice AI…'
        : studioState === 'waking'
          ? (web ? 'Starting the voices…' : 'Starting VoxForge Studio & verifying voice AI…')
          : studioState === 'on' && voiceOk !== false
            ? 'Voice AI verified (Kokoro realtime) — upcoming questions pre-buffer in the background.'
            : voiceBad
              ? (voiceReason || 'VoxForge Studio is running, but the Kokoro realtime voice AI model is missing.')
              : web
                ? (voiceReason || 'Press "Download voices" (92 MB, once) and the host reads your own questions aloud. They are kept in this browser. Until then he babbles.')
                : 'Install VoxForge Studio (Kokoro voice AI) with "Download voices" for live AI voicing, or pre-voice offline with node tools/kingdom-pack.mjs (babbles otherwise).';
  const error = voiceSetup?.status === 'error' && voiceSetup?.error
    ? voiceSetup.error
    : voiceBad
      ? (voiceReason || 'Kokoro voice AI model not verified.')
      : '';
  const logTail = logs.length ? logs.at(-1) : '';
  return {
    busy, voiceBad, needsVoices, btnMode, showBar, indeterminate, pct, meta, detail, logs, note, error,
    sig: `${btnMode}|${showBar ? 1 : 0}|${indeterminate ? 1 : 0}|${pct}|${meta}|${detail}|${logs.length}|${logTail}|${note}|${error}`,
  };
}
