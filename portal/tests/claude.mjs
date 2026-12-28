// A stand-in for the Claude API, for the tests only: it checks every request against the rules of the real one
// (docs of Claude Sonnet 5.6, read on 25 Dec 2026) and answers what the test tells it to. No key, no cost.
import http from 'node:http';

export const KEY = 'sk-ant-test-this-is-not-a-real-key';
const bad = (m) => ({ status: 400, body: { type: 'error', error: { type: 'invalid_request_error', message: m } } });

function rules(b, headers, earlier) {
  if (headers['x-api-key'] !== KEY) return { status: 401, body: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } } };
  if (!headers['anthropic-version']) return bad('anthropic-version: header is required');
  if (b.model !== 'claude-sonnet-5-6') return bad('model: ' + b.model);
  for (const k of ['temperature', 'top_p', 'top_k']) if (k in b) return bad(k + ' is not supported for this model');
  if (!['adaptive', undefined].includes(b.thinking?.type)) return bad('thinking.type is not supported for this model');
  if (!Number.isInteger(b.max_tokens)) return bad('max_tokens: Field required');
  if (b.tool_choice && !['auto', 'none'].includes(b.tool_choice.type)) return bad('tool_choice is not supported for this model');
  const known = ['model', 'max_tokens', 'cache_control', 'system', 'tools', 'tool_choice', 'thinking', 'output_config', 'messages'];
  for (const k of Object.keys(b)) if (!known.includes(k)) return bad(k + ': Extra inputs are not permitted');
  if ([b.cache_control, ...(b.system ?? []).map((s) => s.cache_control)].filter(Boolean).length > 4) return bad('A maximum of 4 blocks with cache_control may be provided');
  const strictObj = (s, at) => { if (s.type === 'object') { if (s.additionalProperties !== false) return at + ': additionalProperties must be false'; for (const [k, v] of Object.entries(s.properties)) { const e = strictObj(v, at + '.' + k); if (e) return e; } } if (s.type === 'array') return strictObj(s.items, at + '[]'); for (const k of ['minItems', 'maxItems', 'minimum', 'maximum', 'minLength', 'maxLength']) if (k in s) return `${at}: ${k} is not supported`; return null; };
  const f = b.output_config?.format;
  if (f) { if (f.type !== 'json_schema') return bad('output_config.format.type'); const e = strictObj(f.schema, 'schema'); if (e) return bad(e); }
  const m = b.messages;
  if (!m?.length || m[0].role !== 'user') return bad('messages: first message must use the "user" role');
  if (m[m.length - 1].role !== 'user') return bad('This model does not support assistant message prefill. The conversation must end with a user message.');
  for (let i = 0; i < m.length; i++) {
    if (i && m[i].role === m[i - 1].role) return bad('messages: roles must alternate');
    if (typeof m[i].content === 'string' ? !m[i].content.trim() : !m[i].content.length) return bad(`messages.${i}: content must be non-empty`);
    const calls = m[i].role === 'assistant' && Array.isArray(m[i].content) ? m[i].content.filter((x) => x.type === 'tool_use').map((x) => x.id) : [];
    if (calls.length) { const got = Array.isArray(m[i + 1]?.content) ? m[i + 1].content.filter((x) => x.type === 'tool_result').map((x) => x.tool_use_id) : []; if (calls.some((c) => !got.includes(c))) return bad('tool_use ids were found without tool_result blocks immediately after'); }
    // Thinking that comes back is bound to the system prompt, the tools and every message before it.
    for (const x of Array.isArray(m[i].content) ? m[i].content : []) if (x.type === 'thinking' && earlier.get(x.signature) !== JSON.stringify([b.system, b.tools, m.slice(0, i)])) return bad('thinking block is bound to a different conversation');
  }
  return null;
}

export async function standIn(answer, port = 0) {
  const seen = [], earlier = new Map();
  let n = 0;
  const me = { seen, answer, url: '' };
  const server = http.createServer((req, res) => {
    let t = '';
    req.on('data', (c) => (t += c));
    req.on('end', async () => {
      const b = JSON.parse(t || '{}');
      seen.push({ body: b, headers: req.headers, raw: t });
      const send = (status, body, h = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...h }); res.end(JSON.stringify(body)); };
      const no = rules(b, req.headers, earlier);
      if (no) return send(no.status, no.body);
      const a = await me.answer(b, seen.length);
      if (a.status) return send(a.status, { type: 'error', error: { type: a.type ?? 'overloaded_error', message: a.message ?? 'Overloaded' } }, a.headers);
      const signature = 'sig' + ++n;
      earlier.set(signature, JSON.stringify([b.system, b.tools, b.messages]));
      const content = [{ type: 'thinking', thinking: '', signature }, ...(a.tools ?? []).map(([name, input], i) => ({ type: 'tool_use', id: `toolu_${n}_${i}`, name, input })), ...(a.json ? [{ type: 'text', text: JSON.stringify(a.json) }] : [])];
      send(200, { id: 'msg_' + n, type: 'message', role: 'assistant', model: b.model, content, stop_reason: a.stop ?? (a.tools ? 'tool_use' : 'end_turn'), usage: { input_tokens: 400, cache_creation_input_tokens: 0, cache_read_input_tokens: 5000, output_tokens: 300 } });
    });
  });
  await new Promise((ok) => server.listen(me.port ?? port, '127.0.0.1', ok));
  me.url = `http://127.0.0.1:${server.address().port}`;
  me.close = () => server.close();
  return me;
}
export const last = (b) => { const m = b.messages[b.messages.length - 1].content; return typeof m === 'string' ? m : m.map((x) => (typeof x.content === 'string' ? x.content : x.text ?? '')).join('\n'); };
export const say = (x) => ({ json: { title: 'Answer', lines: [], open: [], not_known: '', ask: '', draft: { to_kind: 'none', buyer: '', channel: 'WhatsApp', text: '' }, ...x } });
