/*
 * ไฟล์: middleware/auth.js
 * หน้าที่: 
 * - เช็ค JWT Token ใน request header
 * - Verify token และดึงข้อมูล user
 * - Protect routes ที่ต้องการการยืนยันตัวตน
 */

const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Middleware สำหรับเช็ค JWT Token
const authenticateToken = async (req, res, next) => {
    try {
        // ดึง token จาก header  Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2OGFjNGMxMDY5ZjZlM2Q2M2U5N2VjOGIiLCJpYXQiOjE3NTYxMjQwMDYsImV4cCI6MTc1NjcyODgwNn0.Ja0u24u4Afk1amdRmmV7dbaTfoam0KmDRrrq3qLRD0Y
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
        
        if (!token) {
            return res.status(401).json({
                message: "ไม่พบ Token กรุณา Login ก่อน"
            });
        }
        
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // หา user จาก token (เช็คว่ายังไม่ถูก soft delete)
        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({
                message: "ไม่พบผู้ใช้นี้"
            });
        }
        
        // เก็บข้อมูล user ไว้ใน req
        req.user = user;
        next();
        
    } catch (error) {
        console.error("Token verification error:", error.message);
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                message: "Token หมดอายุ กรุณา Login ใหม่"
            });
        }
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                message: "Token ไม่ถูกต้อง"
            });
        }
        
        return res.status(500).json({
            message: "เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์"
        });
    }
};






// Middleware สำหรับเช็ค role (admin, member)
const authorizeRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                message: "ไม่ได้รับการยืนยันตัวตน"
            });
        }
        
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "ไม่มีสิทธิ์เข้าถึงข้อมูลนี้"
            });
        }
        
        next();
    };
};

// Middleware สำหรับเช็คว่าเป็นเจ้าของข้อมูลหรือ admin
const checkOwnershipOrAdmin = (req, res, next) => {
    try {
        const { id } = req.params;
        const currentUser = req.user;
        
        // Admin ทำอะไรก็ได้
        if (currentUser.role === 'admin') {
            return next();
        }
        
        // User ธรรมดาแก้ไขได้แค่ข้อมูลตัวเอง
        if (currentUser._id.toString() === id) {
            return next();
        }
        
        return res.status(403).json({
            message: "ไม่มีสิทธิ์แก้ไขข้อมูลของผู้ใช้รายอื่น"
        });
        
    } catch (error) {
        return res.status(500).json({
            message: "เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์"
        });
    }
};

module.exports = {
    authenticateToken,
    authorizeRole,
    checkOwnershipOrAdmin
};