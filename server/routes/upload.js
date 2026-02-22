const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: { folder: 'wandr', allowed_formats: ['jpg', 'jpeg', 'png', 'webp'], transformation: [{ width: 1200, crop: 'limit', quality: 'auto' }] },
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/image', protect, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: req.file.path });
});

router.post('/images', protect, upload.array('images', 10), (req, res) => {
  const urls = req.files.map(f => f.path);
  res.json({ urls });
});

router.post('/document', protect, upload.single('document'), (req, res) => {
  res.json({ url: req.file.path });
});

module.exports = router;
