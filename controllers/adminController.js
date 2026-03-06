const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Article = require('../models/Article');
const cloudinary = require('../config/cloudinary');
const slugify = require('../utils/slugify');

async function seedDefaultCategories() {
  const defaultCategories = [
    'Skincare',
    'Baju Wanita',
    'Baju Pria',
    'Parfum',
    'Celana Cowok',
    'Celana Cewek',
    'Aksesoris',
    'Lainnya'
  ];

  for (const name of defaultCategories) {
    const slug = slugify(name);
    const existing = await Category.findOne({ slug });
    if (!existing) {
      await Category.create({ name, slug, description: `Kumpulan produk ${name} terbaik di TemanBelanja.` });
    }
  }
}

exports.dashboard = async (req, res) => {
  await seedDefaultCategories();

  const [productCount, categoryCount, articleCount, latestProducts] = await Promise.all([
    Product.countDocuments(),
    Category.countDocuments(),
    Article.countDocuments(),
    Product.find().sort({ createdAt: -1 }).limit(6).populate('category').lean()
  ]);

  res.render('admin/dashboard', {
    title: 'Dashboard Admin',
    stats: { productCount, categoryCount, articleCount },
    latestProducts
  });
};

exports.listProducts = async (req, res) => {
  const products = await Product.find().populate('category').sort({ createdAt: -1 }).lean();
  res.render('admin/products', {
    title: 'Kelola Produk',
    products
  });
};

exports.showCreateProduct = async (req, res) => {
  await seedDefaultCategories();
  const categories = await Category.find().sort({ name: 1 }).lean();
  res.render('admin/product-form', {
    title: 'Tambah Produk',
    product: null,
    categories,
    formAction: '/admin/products',
    method: 'POST'
  });
};

exports.showEditProduct = async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  const categories = await Category.find().sort({ name: 1 }).lean();

  if (!product) {
    return res.redirect('/admin/products');
  }

  return res.render('admin/product-form', {
    title: 'Edit Produk',
    product,
    categories,
    formAction: `/admin/products/${product._id}?_method=PUT`,
    method: 'POST'
  });
};

async function uploadToCloudinary(localFilePath, resourceType = 'image') {
  try {
    const result = await cloudinary.uploader.upload(localFilePath, {
      resource_type: resourceType,
      folder: 'temanbelanja'
    });
    fs.unlinkSync(localFilePath);
    return result.secure_url;
  } catch (error) {
    return `/${localFilePath.replace(/\\/g, '/')}`;
  }
}

exports.createProduct = async (req, res) => {
  try {
    const {
      title,
      category,
      shortDescription,
      description,
      price,
      comparePrice,
      affiliateUrl,
      brand,
      tags,
      rating,
      imageUrls,
      videoUrls,
      metaTitle,
      metaDescription,
      isFeatured,
      isTrending
    } = req.body;

    const slug = slugify(title);
    const images = [];
    const videos = [];
    let sourceType = 'upload';

    if (req.files?.images?.length) {
      for (const file of req.files.images) {
        const imageUrl = await uploadToCloudinary(file.path, 'image');
        images.push(imageUrl);
      }
    }

    if (req.files?.videos?.length) {
      for (const file of req.files.videos) {
        const videoUrl = await uploadToCloudinary(file.path, 'video');
        videos.push(videoUrl);
      }
    }

    if (imageUrls) {
      imageUrls.split('\n').map((item) => item.trim()).filter(Boolean).forEach((item) => images.push(item));
    }

    if (videoUrls) {
      videoUrls.split('\n').map((item) => item.trim()).filter(Boolean).forEach((item) => videos.push(item));
    }

    if ((req.files?.images?.length || req.files?.videos?.length) && (imageUrls || videoUrls)) {
      sourceType = 'mixed';
    } else if (imageUrls || videoUrls) {
      sourceType = 'url';
    }

    await Product.create({
      title,
      slug,
      category,
      shortDescription,
      description,
      price: Number(price || 0),
      comparePrice: Number(comparePrice || 0),
      affiliateUrl,
      images,
      videos,
      sourceType,
      brand,
      tags: tags ? tags.split(',').map((item) => item.trim()).filter(Boolean) : [],
      rating: Number(rating || 4.8),
      metaTitle,
      metaDescription,
      isFeatured: isFeatured === 'on',
      isTrending: isTrending === 'on'
    });

    return res.redirect('/admin/products');
  } catch (error) {
    console.error(error);
    return res.status(500).send('Gagal menambahkan produk.');
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.redirect('/admin/products');
    }

    const {
      title,
      category,
      shortDescription,
      description,
      price,
      comparePrice,
      affiliateUrl,
      brand,
      tags,
      rating,
      imageUrls,
      videoUrls,
      metaTitle,
      metaDescription,
      isFeatured,
      isTrending
    } = req.body;

    const images = [...(product.images || [])];
    const videos = [...(product.videos || [])];

    if (req.files?.images?.length) {
      for (const file of req.files.images) {
        const imageUrl = await uploadToCloudinary(file.path, 'image');
        images.push(imageUrl);
      }
    }

    if (req.files?.videos?.length) {
      for (const file of req.files.videos) {
        const videoUrl = await uploadToCloudinary(file.path, 'video');
        videos.push(videoUrl);
      }
    }

    if (imageUrls) {
      imageUrls.split('\n').map((item) => item.trim()).filter(Boolean).forEach((item) => images.push(item));
    }

    if (videoUrls) {
      videoUrls.split('\n').map((item) => item.trim()).filter(Boolean).forEach((item) => videos.push(item));
    }

    product.title = title;
    product.slug = slugify(title);
    product.category = category;
    product.shortDescription = shortDescription;
    product.description = description;
    product.price = Number(price || 0);
    product.comparePrice = Number(comparePrice || 0);
    product.affiliateUrl = affiliateUrl;
    product.images = [...new Set(images)];
    product.videos = [...new Set(videos)];
    product.brand = brand;
    product.tags = tags ? tags.split(',').map((item) => item.trim()).filter(Boolean) : [];
    product.rating = Number(rating || 4.8);
    product.metaTitle = metaTitle;
    product.metaDescription = metaDescription;
    product.isFeatured = isFeatured === 'on';
    product.isTrending = isTrending === 'on';

    await product.save();
    return res.redirect('/admin/products');
  } catch (error) {
    console.error(error);
    return res.status(500).send('Gagal mengubah produk.');
  }
};

exports.deleteProduct = async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.redirect('/admin/products');
};

exports.listCategories = async (req, res) => {
  await seedDefaultCategories();
  const categories = await Category.find().sort({ name: 1 }).lean();
  res.render('admin/categories', {
    title: 'Kelola Kategori',
    categories
  });
};

exports.createCategory = async (req, res) => {
  const { name, description } = req.body;
  const slug = slugify(name);

  await Category.findOneAndUpdate(
    { slug },
    { name, slug, description },
    { upsert: true, new: true }
  );

  res.redirect('/admin/categories');
};

exports.deleteCategory = async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.redirect('/admin/categories');
};
