// Необов'язково: переклад слів українською через API Claude з твоїм власним ключем.
// Ключ зберігається лише в цьому браузері. Запит іде напряму з твого пристрою.
const URL_ = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-haiku-4-5-20251001';

export async function translateWords(apiKey, words) {
  const list = words.map((w, i) => `${i + 1}. ${w.w}${w.pos ? ' (' + w.pos + ')' : ''}${w.ctx ? ' — «' + w.ctx + '»' : ''}`).join('\n');
  const prompt = 'Переклади англійські слова українською: найкоротший природний відповідник, 1–3 слова, ' +
    'у значенні, яке підходить до контексту. Поверни ЛИШЕ JSON-об\'єкт виду {"слово": "переклад"} ' +
    'з англійськими словами як ключами, без пояснень.\n\n' + list;
  const res = await fetch(URL_, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({ model: MODEL, max_tokens: 1500, messages: [{ role: 'user', content: prompt }] }),
  });
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json()).error?.message || ''; } catch (e) { /* ignore */ }
    throw new Error(`Помилка ${res.status}${detail ? ': ' + detail : ''}`);
  }
  const data = await res.json();
  const text = (data.content || []).map((c) => c.text || '').join('');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('Відповідь не схожа на JSON.');
  const obj = JSON.parse(m[0]);
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k.toLowerCase().trim()] = String(v).trim();
  return out;
}
