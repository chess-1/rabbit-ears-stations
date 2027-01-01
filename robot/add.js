'use strict';
// Runs on GitHub. A new station: is it right? Say so. The owner answers "approve": add one line to the list. There is no code here that changes or removes a line.
const fs = require('fs'), crypto = require('crypto'), { Bad, entry, fresh, append, picture } = require('./stations');
const E = process.env, API = E.GITHUB_API_URL || 'https://api.github.com', REPO = E.GITHUB_REPOSITORY, OWNER = REPO.split('/')[0], ev = JSON.parse(fs.readFileSync(E.GITHUB_EVENT_PATH, 'utf8')), N = Number(ev.issue.number), MARK = '<!-- station ', wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function hub(method, p, body) { const r = await fetch(`${API}/repos/${REPO}/${p}`, { method, headers: { Authorization: 'Bearer ' + E.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'rabbit-ears-stations' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Object.assign(new Error(`GitHub said ${r.status} to ${method} ${p}`), { status: r.status }); return r.status === 204 ? null : r.json(); }
const say = (body) => hub('POST', `issues/${N}/comments`, { body }), plain = (s) => s.replace(/([\\*_~`|>#[\]()<!@])/g, '\\$1'), hash = (s) => crypto.createHash('sha256').update(s || '').digest('hex').slice(0, 24);
const LABELS = { 'Station name': 'name', Address: 'address', 'What is on?': 'description', 'Is it for adults only (18+)?': 'adult', 'Security code': 'code', Logo: 'logo' };
function form(body) { const f = {}; let k = null; for (const l of String(body || '').replace(/\r/g, '').split('\n')) { const m = /^### (.+)$/.exec(l); if (m) { k = LABELS[m[1].trim()] || null; if (k && k in f) k = null; if (k) f[k] = ''; } else if (k) f[k] += l + '\n'; } for (const x in f) { f[x] = f[x].trim(); if (f[x] === '_No response_') f[x] = ''; } return 'name' in f && 'address' in f ? f : null; }
async function logo(text) {
  if (!text) return null; const u = /https:\/\/(?:github\.com\/user-attachments\/assets\/[0-9a-f-]{36}|user-images\.githubusercontent\.com\/[\w./-]+)/i.exec(text); if (!u) throw new Bad('The logo did not come through. Drag the picture into the Logo box, and wait until it has loaded.');
  const r = await fetch(E.TEST_LOGO || u[0], { signal: AbortSignal.timeout(20000) }); if (!r.ok || +r.headers.get('content-length') > 2e6) throw new Bad('The logo could not be read, or it is larger than 2 MB.'); const data = Buffer.from(await r.arrayBuffer()); return { data, kind: picture(data) };
}
const list = async () => { const r = await hub('GET', 'contents/stations.csv'); return { text: Buffer.from(r.content, 'base64').toString('utf8'), sha: r.sha }; };
async function look(issue) { const f = form(issue.body); if (!f) throw new Bad('This was not made with the form. Use "Add your station".'); const e = entry(f); fresh(e, (await list()).text); return { e, pic: await logo(f.logo) }; }
// The robot's own answer, found by its mark. Anyone can write that mark, so it also has to be from the robot
const mine = async () => (await hub('GET', `issues/${N}/comments?per_page=100`)).find((c) => c.user.login === 'github-actions[bot]' && c.body.startsWith(MARK));
(async () => {
  const issue = await hub('GET', `issues/${N}`); if (issue.state !== 'open') return;
  if (!ev.comment) {
    const old = await mine(); let text; if (!old && !form(issue.body)) return;
    try { const { e, pic } = await look(issue); text = `${MARK}${hash(issue.body)} -->\nThanks! **${plain(e.name)}** looks right, and is waiting to be approved.\n\n| | |\n| --- | --- |\n| Address | \`${e.address}\` |\n| What is on | ${plain(e.description)} |\n| Adults only | ${e.adult === 'yes' ? '**Yes, 18+**' : 'No'} |\n| Security code | ${e.code || 'None'} |\n| Logo | ${pic ? 'Yes' : 'None'} |\n\n@${OWNER}: answer **approve** or **decline**. Answering the email works too.`; }
    catch (x) { if (!(x instanceof Bad)) throw x; text = `${MARK}no -->\n${x.message}\n\nPress the three dots at the top of your form, then **Edit**, and it is checked again.`; }
    return old ? hub('PATCH', `issues/comments/${old.id}`, { body: text }) : say(text);
  }
  if (ev.comment.user.login !== OWNER) return; const word = (/^[\s>*]*([a-z]+)/i.exec(ev.comment.body) || [])[1]; if (!/^(approved?|yes|declined?|no)$/i.test(word || '')) return;
  if (/^(d|n)/i.test(word)) { await say('This station was not added.'); return hub('PATCH', `issues/${N}`, { state: 'closed', state_reason: 'not_planned' }); }
  // what goes on the list is what the owner saw: not something it was changed to since
  const seen = await mine(); if (!seen || !seen.body.startsWith(`${MARK}${hash(issue.body)} -->`) || Date.parse(seen.updated_at) > Date.parse(ev.comment.created_at)) return say(`@${OWNER}: this was changed, or is not right yet. Look at it again, then answer **approve** once more.`);
  try {
    const { e, pic } = await look(issue); e.added = new Date().toISOString().slice(0, 10);
    for (let n = 0; ; n++) {
      const { text, sha } = await list(); fresh(e, text); if (pic && !e.logo) { const p = `logos/${crypto.randomBytes(8).toString('hex')}.${pic.kind}`; await hub('PUT', 'contents/' + p, { message: `Logo for station ${N}`, content: pic.data.toString('base64') }); e.logo = p; }
      try { await hub('PUT', 'contents/stations.csv', { message: `New station, from number ${N}`, content: Buffer.from(append(text, e)).toString('base64'), sha }); break; } catch (x) { if (x.status !== 409 || n > 5) throw x; await wait(700 * (n + 1)); }
    }
    await say(`**${plain(e.name)}** is on the list. Welcome!`); await hub('PATCH', `issues/${N}`, { state: 'closed', state_reason: 'completed' }); console.log('Added');
  } catch (x) { if (!(x instanceof Bad)) throw x; await say('It was not added. ' + x.message); }
})().catch((e) => { console.error(e); process.exit(1); });
