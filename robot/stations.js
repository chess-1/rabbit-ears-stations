'use strict';
// The rules for a line in the list: what is allowed in, and how it is written. Lines are only ever added.
const HEAD = 'name,address,description,logo,code,adult,added';
class Bad extends Error {}
const clean = (s, max) => String(s || '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const words = (s, max, what) => { s = clean(s, max); if (/https?:|www\.|discord\.gg|\/\/|@everyone|@here|<[@#]/i.test(s)) throw new Bad(`Leave links and mentions out of the ${what}.`); return s.replace(/^[=+\-@\s]+/, ''); };      // a spreadsheet takes a line that starts with = as a formula

// Only an address the whole internet can reach. Kept as it is used: name or number, and the port
function address(s) {
  s = clean(s, 300).replace(/^https?:\/\//i, '').replace(/\/$/, ''); const m = /^([a-z0-9.-]+)(?::(\d{1,5}))?$/i.exec(s); if (!m) throw new Bad('That address does not look right. It should be like tv.example.com:9443 or 203.0.113.9:9443, with nothing after it.');
  const host = m[1].toLowerCase(), port = m[2] ? +m[2] : 0; if (m[2] && (port < 1 || port > 65535)) throw new Bad('The number after the colon should be between 1 and 65535.');
  if (/^[\d.]+$/.test(host)) {
    const p = host.split('.').map(Number); if (p.length !== 4 || host.split('.').some((x) => !/^(0|[1-9]\d{0,2})$/.test(x)) || p.some((x) => x > 255)) throw new Bad('That IP address does not look right.'); const [a, b, c] = p;
    if (a === 0 || a === 10 || a === 127 || a >= 224 || a === 100 && b >= 64 && b < 128 || a === 169 && b === 254 || a === 172 && b >= 16 && b < 32 || a === 192 && b === 168 || a === 192 && b === 0 && (c === 0 || c === 2) || a === 198 && (b === 18 || b === 19 || b === 51 && c === 100) || a === 203 && b === 0 && c === 113) throw new Bad('That address only works inside your own home. Use your public address: Rabbit Ears shows it on Home as "Your public IP address".');
  } else if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(host) || host.length > 253 || /\.(local|lan|home|internal|localhost|test|invalid|example|arpa|onion)$/.test(host)) throw new Bad('That address can\'t be reached from the internet.');
  return host + (port ? ':' + port : '');
}
function code(s) { s = clean(s, 40).toUpperCase().replace(/[^0-9A-Z]/g, ''); if (!s) return ''; if (!/^[0-9A-HJKMNP-TV-Z]{12}$/.test(s)) throw new Bad('The Security code is 12 letters and numbers, like ABCD-EFGH-JKMN. It is in Rabbit Ears, under Accounts. You can also leave it empty.'); return s.match(/.{4}/g).join('-'); }
const adult = (s) => { s = clean(s, 80); const m = /^- \[([ x])\] This station contains adult/i.exec(s); if (!m) throw new Bad('The adult content box is missing. Fill in the form again.'); return m[1] === ' ' ? 'no' : 'yes'; };
function entry(f) { const name = words(f.name, 40, 'name'), description = words(f.description, 200, 'description'); if (name.length < 2) throw new Bad('Give your station a name.'); if (description.length < 3) throw new Bad('Say in a few words what is on your station.'); return { name, address: address(f.address), description, code: code(f.code), adult: adult(f.adult) }; }

const cell = (s) => /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
const line = (e) => [e.name, e.address, e.description, e.logo || '', e.code || '', e.adult, e.added].map(cell).join(',');
function read(text) { const rows = []; let row = [], c = '', q = false; text = text.replace(/^\ufeff/, ''); for (let i = 0; i < text.length; i++) { const x = text[i]; if (q) { if (x === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === ',') { row.push(c); c = ''; } else if (x === '\n') { row.push(c.replace(/\r$/, '')); rows.push(row); row = []; c = ''; } else c += x; } if (c || row.length) { row.push(c); rows.push(row); } const [h = [], ...r] = rows; return r.filter((x) => x.some(Boolean)).map((x) => Object.fromEntries(h.map((k, i) => [k, x[i] || '']))); }
const same = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function fresh(e, text) { for (const x of read(text)) { if (x.address.toLowerCase() === e.address) throw new Bad('That address is already on the list. To change a station, ask in the Discord server.'); if (same(x.name) && same(x.name) === same(e.name)) throw new Bad('There is already a station with that name.'); } }
const append = (text, e) => { text = text.trim() ? text.replace(/\n*$/, '\n') : HEAD + '\n'; return text + line(e) + '\n'; };
// A real picture, going by what is in the file and not by its name
function picture(b) { if (b.length > 2e6) throw new Bad('The logo should be smaller than 2 MB.'); if (b.length > 24 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) { const w = b.readUInt32BE(16), h = b.readUInt32BE(20); if (w > 6000 || h > 6000 || w < 16 || h < 16) throw new Bad('The logo should be between 16 and 6000 points wide.'); return 'png'; } if (b.length > 24 && b[0] === 255 && b[1] === 216 && b[2] === 255) return 'jpg'; throw new Bad('The logo should be a PNG or JPEG picture.'); }
module.exports = { HEAD, Bad, entry, address, code, line, read, fresh, append, picture };
