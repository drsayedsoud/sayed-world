const { put } = require('@vercel/blob');
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (/HeadlessChrome/.test(req.headers['user-agent'] || '')) return res.status(204).end();
    let b = req.body;
    if (typeof b === 'string') b = JSON.parse(b || '{}');
    b = b || {};
    const t = b.t === 'click' ? 'click' : b.t === 'app' ? 'app' : 'view';
    const a = /^[a-z0-9-]{1,40}$/.test(b.a || '') ? b.a : 'x';
    const v = /^[a-z0-9]{6,20}$/.test(b.v || '') ? b.v : 'anon';
    const r = Math.random().toString(36).slice(2, 8);
    await put(`ev/${Date.now()}_${t}_${a}_${v}_${r}`, '1', { access: 'public', addRandomSuffix: false, contentType: 'text/plain' });
    res.status(204).end();
  } catch (e) { res.status(204).end(); }
};
