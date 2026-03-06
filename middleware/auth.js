function isAdmin(req, res, next) {
  if (!req.session.admin) {
    return res.redirect('/auth/login');
  }
  next();
}

module.exports = { isAdmin };
