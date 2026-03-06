const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'public/img');
  },
  filename(req, file, cb) {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp|mp4|mov|avi|mkv/;
  const ext = allowed.test(path.extname(file.originalname).toLowerCase());
  const mime = allowed.test(file.mimetype.toLowerCase());

  if (ext || mime) {
    return cb(null, true);
  }

  return cb(new Error('File tidak didukung. Hanya gambar dan video.'));
};

module.exports = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024
  },
  fileFilter
});
