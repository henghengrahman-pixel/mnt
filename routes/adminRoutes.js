const express = require('express');
const upload = require('../middleware/upload');
const { isAdmin } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.get('/dashboard', isAdmin, adminController.dashboard);
router.get('/products', isAdmin, adminController.listProducts);
router.get('/products/new', isAdmin, adminController.showCreateProduct);
router.post('/products', isAdmin, upload.fields([
  { name: 'images', maxCount: 10 },
  { name: 'videos', maxCount: 3 }
]), adminController.createProduct);
router.get('/products/:id/edit', isAdmin, adminController.showEditProduct);
router.put('/products/:id', isAdmin, upload.fields([
  { name: 'images', maxCount: 10 },
  { name: 'videos', maxCount: 3 }
]), adminController.updateProduct);
router.delete('/products/:id', isAdmin, adminController.deleteProduct);

router.get('/categories', isAdmin, adminController.listCategories);
router.post('/categories', isAdmin, adminController.createCategory);
router.delete('/categories/:id', isAdmin, adminController.deleteCategory);

module.exports = router;
