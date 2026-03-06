require('dotenv').config();

const express = require('express');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const methodOverride = require('method-override');

const connectDB = require('./config/db');
const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');
const authRoutes = require('./routes/authRoutes');
const Admin = require('./models/Admin');

const app = express();

connectDB();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(compression());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false
}));

app.use(session({
  secret: process.env.SESSION_SECRET || 'temanbelanja-secret',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_URI
  }),
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24
  }
}));

app.use((req, res, next) => {
  res.locals.siteName = 'TemanBelanja';
  res.locals.currentYear = new Date().getFullYear();
  res.locals.admin = req.session.admin || null;
  res.locals.query = req.query || {};
  next();
});

async function ensureDefaultAdmin() {
  try {
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const existing = await Admin.findOne({ email: process.env.ADMIN_EMAIL });
      if (!existing) {
        await Admin.create({
          name: 'Admin TemanBelanja',
          email: process.env.ADMIN_EMAIL,
          password: process.env.ADMIN_PASSWORD
        });
        console.log('Admin default berhasil dibuat.');
      }
    }
  } catch (error) {
    console.error('Gagal membuat admin default:', error.message);
  }
}

ensureDefaultAdmin();

app.use('/', publicRoutes);
app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);

app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send(`User-agent: *\nAllow: /\nSitemap: ${process.env.BASE_URL || 'http://localhost:3000'}/sitemap.xml`);
});

app.get('/sitemap.xml', async (req, res) => {
  const Product = require('./models/Product');
  const Category = require('./models/Category');

  try {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    const products = await Product.find({}, 'slug updatedAt').lean();
    const categories = await Category.find({}, 'slug updatedAt').lean();

    const urls = [
      `${baseUrl}/`,
      `${baseUrl}/search`
    ];

    categories.forEach((category) => {
      urls.push(`${baseUrl}/kategori/${category.slug}`);
    });

    products.forEach((product) => {
      urls.push(`${baseUrl}/produk/${product.slug}`);
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (error) {
    res.status(500).send('Gagal membuat sitemap');
  }
});


app.use((req, res) => {
  res.status(404).render('public/search', {
    title: 'Halaman tidak ditemukan',
    products: [],
    categories: [],
    keyword: '',
    message: 'Halaman yang Anda cari tidak ditemukan.'
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`TemanBelanja running on port ${PORT}`);
});
