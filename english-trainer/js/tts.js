// Озвучення через Web Speech API (працює на пристрої, без мережі, якщо голос встановлено).
let voices = [];
function load() { try { voices = window.speechSynthesis.getVoices(); } catch (e) { voices = []; } }

export function hasTTS() { return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window; }

if (hasTTS()) {
  load();
  window.speechSynthesis.addEventListener?.('voiceschanged', load);
}

export function englishVoices() { load(); return voices.filter((v) => /^en/i.test(v.lang)); }

function chooseVoice(accent) {
  load();
  const want = accent.toLowerCase().replace('_', '-');
  const en = voices.filter((v) => /^en/i.test(v.lang));
  return en.find((v) => v.lang.toLowerCase().replace('_', '-') === want) || en[0] || null;
}

export function speak(text, { accent = 'en-GB', rate = 0.9 } = {}) {
  if (!hasTTS()) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = chooseVoice(accent);
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = accent;
  u.rate = rate;
  synth.speak(u);
  return true;
}
