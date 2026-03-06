const Admin = require('../models/Admin');

exports.showLogin = (req, res) => {
  if (req.session.admin) {
    return res.redirect('/admin/dashboard');
  }

  return res.render('admin/login', {
    title: 'Login Admin',
    error: null
  });
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email: email.toLowerCase().trim() });

    if (!admin) {
      return res.status(401).render('admin/login', {
        title: 'Login Admin',
        error: 'Email tidak ditemukan.'
      });
    }

    const isMatch = await admin.comparePassword(password);

    if (!isMatch) {
      return res.status(401).render('admin/login', {
        title: 'Login Admin',
        error: 'Password salah.'
      });
    }

    req.session.admin = {
      id: admin._id,
      name: admin.name,
      email: admin.email
    };

    return res.redirect('/admin/dashboard');
  } catch (error) {
    return res.status(500).render('admin/login', {
      title: 'Login Admin',
      error: 'Terjadi kesalahan saat login.'
    });
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/auth/login');
  });
};
