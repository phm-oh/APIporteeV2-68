/*
 * ไฟล์: config/cloudinary.js
 * หน้าที่: 
 * - ตั้งค่าการเชื่อมต่อ Cloudinary
 * - กำหนด upload options สำหรับรูปภาพ
 * - จัดการ folder และ transformation
 */

const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

// กำหนดค่า Cloudinary (ใส่ใน .env จริงๆ นะสหาย!)
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'your_cloud_name',
    api_key: process.env.CLOUDINARY_API_KEY || 'your_api_key',
    api_secret: process.env.CLOUDINARY_API_SECRET || 'your_api_secret'
});

// ตั้งค่า Storage สำหรับ Multer + Cloudinary
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'user_profiles', // folder ใน cloudinary
        allowed_formats: ['jpg', 'jpeg', 'png', 'gif'],
        transformation: [
            { width: 400, height: 400, crop: 'fill' }, // resize รูป
            { quality: 'auto' }
        ]
    }
});

// สร้าง multer instance
const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // จำกัดขนาด 5MB
        files: 1 // ส่งได้ครั้งละ 1 ไฟล์
    },
    fileFilter: (req, file, cb) => {
        // เช็คประเภทไฟล์
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('กรุณาอัพโหลดไฟล์รูปภาพเท่านั้น!'), false);
        }
    }
});

// Function สำหรับลบรูปจาก Cloudinary
const deleteImage = async (publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result;
    } catch (error) {
        console.error('ลบรูปไม่สำเร็จ:', error);
        throw error;
    }
};

module.exports = {
    cloudinary,
    upload,
    deleteImage
};