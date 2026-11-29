const { list } = require('@vercel/blob');
const crypto = require('crypto');
module.exports = async (req, res) => {
  try {
    let b = req.body;
    if (typeof b === 'string') b = JSON.parse(b || '{}');
    const pin = String((b && b.pin) || '');
    const h = crypto.createHash('sha256').update('sw:' + pin).digest('hex');
    const ok = process.env.PIN_HASH && h.length === process.env.PIN_HASH.length &&
      crypto.timingSafeEqual(Buffer.from(h), Buffer.from(process.env.PIN_HASH));
    if (!ok) { await new Promise(r => setTimeout(r, 1500)); return res.status(401).json({ error: 'bad' }); }
    let cursor, views = 0, clicks = 0;
    const perDayC = {}, perDayApp = {}, perDayVis = {}, perDayVU = {}, appTotal = {}, appU = {};
    const uniq = new Set(), perApp = {}, perDay = {}, perDayU = {};
    do {
      const r = await list({ prefix: 'ev/', limit: 1000, cursor });
      for (const x of r.blobs) {
        const p = x.pathname.slice(3).split('_');
        const ts = +p[0], t = p[1], a = p[2], v = p[3]; if (v === 'selftest') continue;
        const day = new Date(ts + 2 * 3600e3).toISOString().slice(0, 10);
        if (t === 'app') { appTotal[a] = (appTotal[a] || 0) + 1; (appU[a] = appU[a] || new Set()).add(v); (perDayVis[day] = perDayVis[day] || {})[a] = ((perDayVis[day] || {})[a] || 0) + 1; ((perDayVU[day] = perDayVU[day] || {})[a] = perDayVU[day][a] || new Set()).add(v); }
        else if (t === 'view') { views++; uniq.add(v); perDay[day] = (perDay[day] || 0) + 1; (perDayU[day] = perDayU[day] || new Set()).add(v); }
        else { clicks++; perApp[a] = (perApp[a] || 0) + 1; perDayC[day] = (perDayC[day] || 0) + 1; (perDayApp[day] = perDayApp[day] || {})[a] = ((perDayApp[day] || {})[a] || 0) + 1; }
      }
      cursor = r.hasMore ? r.cursor : null;
    } while (cursor);
    const days = Object.keys(perDay).sort().map(d => ({ d, views: perDay[d], uniques: perDayU[d].size }));
    const daily = [];
    for (let i = 4; i >= 0; i--) {
      const d = new Date(Date.now() + 2 * 3600e3 - i * 86400e3).toISOString().slice(0, 10);
      daily.push({ d, views: perDay[d] || 0, uniques: perDayU[d] ? perDayU[d].size : 0, clicks: perDayC[d] || 0, apps: perDayApp[d] || {}, visits: perDayVis[d] || {}, vu: Object.fromEntries(Object.entries(perDayVU[d] || {}).map(([k, v]) => [k, v.size])) });
    }
    const appTot = Object.fromEntries(Object.entries(appTotal).map(([k, v]) => [k, { visits: v, uniques: appU[k].size }]));
    res.status(200).json({ appTot, views, uniques: uniq.size, clicks, perApp, days, daily });
  } catch (e) { res.status(500).json({ error: 'fail' }); }
};
