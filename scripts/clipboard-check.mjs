/**
 * Verifies the clipboard helper's fallback chain using stubbed browser APIs.
 *
 * Run: npm run check:clipboard
 */
import { copyToClipboard } from './clipboard.bundle.mjs';

let failures = 0;
const check = (label, ok) => {
  console.log(`${ok ? '✅' : '❌'} ${label}`);
  if (!ok) failures += 1;
};

/* Node 24 exposes descriptor-protected globals — override them explicitly. */
function setGlobal(name, value) {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

/** Minimal document stub that records what the legacy path did. */
function makeDocument(execResult = true) {
  const appended = [];
  let selectionCalls = 0;
  return {
    appended,
    selectionCalls: () => selectionCalls,
    body: {
      appendChild: (el) => appended.push(el),
      removeChild: (el) => {
        const i = appended.indexOf(el);
        if (i >= 0) appended.splice(i, 1);
      },
    },
    createElement: () => ({
      style: {},
      value: '',
      setAttribute() {},
      select() {},
      setSelectionRange() {},
    }),
    execCommand: () => execResult,
    getSelection: () => ({
      rangeCount: 1,
      getRangeAt: () => ({}),
      removeAllRanges: () => { selectionCalls += 1; },
      addRange: () => { selectionCalls += 1; },
    }),
  };
}

// 1 ── Async Clipboard API on a secure origin
{
  let written = null;
  setGlobal('window', { isSecureContext: true });
  setGlobal('navigator', { clipboard: { writeText: async (t) => { written = t; } } });
  setGlobal('document', makeDocument());
  const ok = await copyToClipboard('hello-secure');
  check('secure context uses navigator.clipboard', ok === true && written === 'hello-secure');
}

// 2 ── Non-secure origin (no clipboard API) falls back to execCommand
{
  setGlobal('window', { isSecureContext: false });
  setGlobal('navigator', {}); // http://<lan-ip> exposes no clipboard API
  const doc = makeDocument(true);
  setGlobal('document', doc);
  const ok = await copyToClipboard('hello-http');
  check('non-secure origin falls back to execCommand', ok === true);
  check('fallback removes its temporary textarea', doc.appended.length === 0);
  check('fallback restores the previous selection', doc.selectionCalls() === 2);
}

// 3 ── Clipboard API rejects (permission / focus) → fallback still copies
{
  setGlobal('window', { isSecureContext: true });
  setGlobal('navigator', { clipboard: { writeText: async () => { throw new Error('NotAllowedError'); } } });
  setGlobal('document', makeDocument(true));
  check('rejected async API falls back to execCommand', (await copyToClipboard('hello-rejected')) === true);
}

// 4 ── Everything blocked → false (so the UI can guide the user)
{
  setGlobal('window', { isSecureContext: true });
  setGlobal('navigator', { clipboard: { writeText: async () => { throw new Error('blocked'); } } });
  setGlobal('document', makeDocument(false));
  check('reports failure instead of throwing', (await copyToClipboard('hello-blocked')) === false);
}

// 5 ── Empty input
{
  check('empty string returns false', (await copyToClipboard('')) === false);
  check('undefined returns false', (await copyToClipboard(undefined)) === false);
}

// 6 ── Clipboard API is not used on a non-secure origin
{
  let used = false;
  setGlobal('window', { isSecureContext: false });
  setGlobal('navigator', { clipboard: { writeText: async () => { used = true; } } });
  setGlobal('document', makeDocument(true));
  await copyToClipboard('check-origin');
  check('does not call clipboard API on non-secure origin', used === false);
}

console.log(failures ? `\n${failures} check(s) failed` : '\nAll clipboard checks passed');
process.exit(failures ? 1 : 0);
