/*
 * ไฟล์: controllers/userController.js
 * หน้าที่:
 * - register: สมัครสมาชิกใหม่ + JWT Token
 * - login: เข้าสู่ระบบ + สร้าง JWT Token
 * - refreshToken: ต่ออายุ JWT Token
 * - getProfile: ดูโปรไฟล์ตัวเอง
 * - updateProfile: แก้ไขข้อมูลส่วนตัว + อัพโหลดรูปไป Cloudinary
 * - softDeleteUser: ลบผู้ใช้แบบ soft delete (Admin)
 * - restoreUser: กู้คืนผู้ใช้ที่ถูกลบ (Admin)
 * - getAllUsers: ดูผู้ใช้ทั้งหมด (Admin)
 */

const User = require("../models/userModel");
const jwt = require('jsonwebtoken');
const { deleteImage } = require("../config/cloudinary");

// Function สำหรับสร้าง JWT Token
const generateToken = (userId) => {
    return jwt.sign(
        { userId: userId },
        '07c417d16f5f7a7e183f0adc2fd11cf5',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

// สมัครสมาชิก
exports.register = async (req, res, next) => {
    try {
        const { username, email, password } = req.body;
        console.log("สมัครสมาชิก:", username, email);
        
        // เช็ค email ซ้ำ
        const existsEmail = await User.findOne({ email: email });
        if (existsEmail) {
            return res.status(400).json({
                message: "อีเมลนี้ถูกใช้แล้ว"
            });
        }
        
        // สร้าง user ใหม่
        const user = new User({
            username: username,
            email: email,
        });
        
        user.password = await user.encryptPassword(password);
        await user.save();
        
        // สร้าง JWT Token
        const token = generateToken(user._id);
        
        res.status(201).json({
            message: "ลงทะเบียนเรียบร้อย",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                image: user.image,
                role: user.role
            },
            token: token,
            expiresIn: process.env.JWT_EXPIRES_IN || '7d'
        });
        
    } catch (error) {
        console.error("Register error:", error.message);
        res.status(500).json({
            message: "เกิดข้อผิดพลาดในการสมัครสมาชิก"
        });
    }
};

// เข้าสู่ระบบ
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        console.log("พยายาม login:", email);
        
        // หาผู้ใช้จาก email (รวมที่ถูก soft delete ด้วย)
        const user = await User.findOne({ email: email }).select('+isDeleted');
        if (!user) {
            return res.status(401).json({
                message: "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
            });
        }
        
        // เช็คว่าถูก soft delete หรือไม่
        if (user.isDeleted) {
            return res.status(403).json({
                message: "บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ"
            });
        }
        
        // เช็ค password
        const isValidPassword = await user.checkPassword(password);
        if (!isValidPassword) {
            return res.status(401).json({
                message: "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
            });
        }
        
        // login สำเร็จ - สร้าง JWT Token
        const token = generateToken(user._id);
        
        res.json({
            message: "เข้าสู่ระบบสำเร็จ",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                image: user.image,
                role: user.role
            },
            token: token,
            expiresIn: process.env.JWT_EXPIRES_IN || '7d'
        });
        
    } catch (error) {
        console.error("Login error:", error.message);
        res.status(500).json({
            message: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ"
        });
    }
};

// ต่ออายุ Token
exports.refreshToken = async (req, res, next) => {
    try {
        // ใช้ข้อมูล user จาก middleware
        const user = req.user;
        
        // สร้าง token ใหม่
        const newToken = generateToken(user._id);
        
        res.json({
            message: "ต่ออายุ Token สำเร็จ",
            token: newToken,
            expiresIn: process.env.JWT_EXPIRES_IN || '7d',
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                image: user.image,
                role: user.role
            }
        });
        
    } catch (error) {
        console.error("Refresh token error:", error.message);
        res.status(500).json({
            message: "ต่ออายุ Token ไม่สำเร็จ"
        });
    }
};

// ดูโปรไฟล์ตัวเอง  
exports.getProfile = async (req, res, next) => {
    try {
        // ใช้ข้อมูล user จาก middleware
        const user = req.user;
        
        res.json({
            message: "ดึงข้อมูลโปรไฟล์สำเร็จ",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                image: user.image,
                role: user.role,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt
            }
        });
        
    } catch (error) {
        console.error("Get profile error:", error.message);
        res.status(500).json({
            message: "ดึงข้อมูลโปรไฟล์ไม่สำเร็จ"
        });
    }
};

// อัพเดทโปรไฟล์ + อัพโหลดรูปไป Cloudinary
exports.updateProfile = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { username, email, password } = req.body;
        
        console.log("อัพเดทผู้ใช้:", id);
        console.log("ไฟล์ที่อัพโหลด:", req.file);
        
        // หาผู้ใช้
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({
                message: "ไม่พบผู้ใช้นี้"
            });
        }
        
        // เก็บ cloudinaryId เก่าไว้ก่อน (เผื่อต้องลบ)
        const oldCloudinaryId = user.cloudinaryId;
        
        // อัพเดทข้อมูลทั่วไป
        if (username) user.username = username;
        
        if (email) {
            // เช็ค email ซ้ำ (ไม่รวมตัวเอง)
            const existEmail = await User.findOne({ email: email, _id: { $ne: id } });
            if (existEmail) {
                return res.status(400).json({
                    message: "อีเมลนี้ถูกใช้แล้ว"
                });
            }
            user.email = email;
        }
        
        if (password) {
            user.password = await user.encryptPassword(password);
        }
        
        // จัดการไฟล์รูปภาพ (1 ไฟล์)
        if (req.file) {
            user.image = req.file.path; // URL จาก cloudinary
            user.cloudinaryId = req.file.filename; // public_id จาก cloudinary
            
            console.log("รูปภาพใหม่:", {
                url: req.file.path,
                publicId: req.file.filename,
                originalName: req.file.originalname
            });
            
            // ลบรูปเก่าจาก cloudinary (ถ้ามี และไม่ใช่รูป default)
            if (oldCloudinaryId && oldCloudinaryId !== 'nopic.png') {
                try {
                    await deleteImage(oldCloudinaryId);
                    console.log("ลบรูปเก่าสำเร็จ:", oldCloudinaryId);
                } catch (deleteError) {
                    console.error("ลบรูปเก่าไม่สำเร็จ:", deleteError);
                    // ไม่ให้ error นี้หยุดการทำงาน
                }
            }
        }
        
        await user.save();
        
        res.json({
            message: "อัพเดทข้อมูลสำเร็จ",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                image: user.image,
                role: user.role
            },
            uploadedFile: req.file ? {
                url: req.file.path,
                publicId: req.file.filename,
                originalName: req.file.originalname
            } : null
        });
        
    } catch (error) {
        console.error("Update error:", error.message);
        res.status(500).json({
            message: "อัพเดทข้อมูลไม่สำเร็จ: " + error.message
        });
    }
};

// Soft Delete ผู้ใช้ (Admin เท่านั้น)
exports.softDeleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({
                message: "ไม่พบผู้ใช้นี้"
            });
        }
        
        // ป้องกันไม่ให้ลบตัวเอง
        if (req.user._id.toString() === id) {
            return res.status(400).json({
                message: "ไม่สามารถระงับบัญชีตัวเองได้"
            });
        }
        
        // ใช้ method จาก model
        await user.softDelete();
        
        res.json({
            message: "ระงับการใช้งานบัญชีสำเร็จ",
            user: {
                id: user._id,
                username: user.username,
                deletedAt: user.deletedAt
            }
        });
        
    } catch (error) {
        console.error("Soft delete error:", error.message);
        res.status(500).json({
            message: "ระงับการใช้งานไม่สำเร็จ"
        });
    }
};

// กู้คืนผู้ใช้ (Admin เท่านั้น)
exports.restoreUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        
        // หาผู้ใช้รวมที่ถูกลบด้วย
        const user = await User.findOne({ _id: id, isDeleted: true });
        if (!user) {
            return res.status(404).json({
                message: "ไม่พบผู้ใช้ที่ถูกระงับ"
            });
        }
        
        // กู้คืน
        await user.restore();
        
        res.json({
            message: "กู้คืนบัญชีสำเร็จ",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
        
    } catch (error) {
        console.error("Restore error:", error.message);
        res.status(500).json({
            message: "กู้คืนบัญชีไม่สำเร็จ"
        });
    }
};

// ดูผู้ใช้ทั้งหมด (Admin เท่านั้น)
exports.getAllUsers = async (req, res, next) => {
    try {
        const users = await User.find().select('-password');
        
        res.json({
            message: "ดึงข้อมูลผู้ใช้สำเร็จ",
            count: users.length,
            users: users
        });
        
    } catch (error) {
        console.error("Get users error:", error.message);
        res.status(500).json({
            message: "ดึงข้อมูลผู้ใช้ไม่สำเร็จ"
        });
    }
};