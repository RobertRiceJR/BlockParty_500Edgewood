// Gate for all /api/admin/* routes. If ADMIN_PASS isn't configured, admin
// access is refused entirely rather than silently comparing undefined ===
// undefined and letting anyone in.
function requireAdmin(req, res, next) {
  const configured = process.env.ADMIN_PASS;
  if (!configured) {
    return res.status(401).json({ error: 'Admin passcode is not configured on the server.' });
  }
  if (req.headers['x-admin-pass'] !== configured) {
    return res.status(401).json({ error: 'Incorrect admin passcode.' });
  }
  next();
}

module.exports = { requireAdmin };
