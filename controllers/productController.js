const Product = require('../models/Product');
const Category = require('../models/Category');

exports.home = async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  const featuredProducts = await Product.find().populate('category').sort({ createdAt: -1 }).limit(12).lean();

  res.render('public/home', {
    title: 'TemanBelanja - Rekomendasi Affiliate Shopee Terbaik',
    metaDescription: 'Temukan rekomendasi produk affiliate Shopee terbaik di TemanBelanja untuk skincare, fashion, parfum, dan lainnya.',
    categories,
    products: featuredProducts
  });
};

exports.categoryPage = async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  const category = await Category.findOne({ slug: req.params.slug }).lean();

  if (!category) {
    return res.status(404).render('public/category', {
      title: 'Kategori tidak ditemukan',
      categories,
      category: null,
      products: []
    });
  }

  const products = await Product.find({ category: category._id }).populate('category').sort({ createdAt: -1 }).lean();

  return res.render('public/category', {
    title: `${category.name} - TemanBelanja`,
    metaDescription: category.description || `Kumpulan produk ${category.name} terbaik dari TemanBelanja.`,
    categories,
    category,
    products
  });
};

exports.productPage = async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  const product = await Product.findOne({ slug: req.params.slug }).populate('category').lean();

  if (!product) {
    return res.status(404).render('public/product', {
      title: 'Produk tidak ditemukan',
      categories,
      product: null,
      relatedProducts: []
    });
  }

  const relatedProducts = await Product.find({
    category: product.category?._id,
    _id: { $ne: product._id }
  }).limit(4).lean();

  return res.render('public/product', {
    title: product.metaTitle || `${product.title} - TemanBelanja`,
    metaDescription: product.metaDescription || product.shortDescription || product.description,
    categories,
    product,
    relatedProducts
  });
};

exports.searchPage = async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  const keyword = (req.query.q || '').trim();
  let products = [];

  if (keyword) {
    products = await Product.find({
      $or: [
        { title: { $regex: keyword, $options: 'i' } },
        { brand: { $regex: keyword, $options: 'i' } },
        { tags: { $elemMatch: { $regex: keyword, $options: 'i' } } }
      ]
    }).populate('category').lean();
  }

  return res.render('public/search', {
    title: keyword ? `Hasil pencarian: ${keyword}` : 'Cari Produk',
    categories,
    products,
    keyword,
    message: keyword && products.length === 0 ? 'Produk tidak ditemukan.' : null
  });
};

exports.redirectAffiliate = async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug });

  if (!product) {
    return res.redirect('/');
  }

  product.clickCount += 1;
  await product.save();

  return res.redirect(product.affiliateUrl);
};
