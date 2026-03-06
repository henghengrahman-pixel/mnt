const express = require('express');
const productController = require('../controllers/productController');

const router = express.Router();

router.get('/', productController.home);
router.get('/search', productController.searchPage);
router.get('/kategori/:slug', productController.categoryPage);
router.get('/produk/:slug', productController.productPage);
router.get('/go/:slug', productController.redirectAffiliate);

module.exports = router;
