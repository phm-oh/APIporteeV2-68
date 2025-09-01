/*
 * ไฟล์: models/userModel.js
 * หน้าที่: 
 * - กำหนดโครงสร้างข้อมูลผู้ใช้ใน MongoDB
 * - เพิ่ม soft delete (isDeleted, deletedAt)
 * - methods สำหรับ encrypt/check password
 * - เพิ่ม cloudinaryId สำหรับเก็บ reference รูปใน cloudinary
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const schema = new mongoose.Schema({
    username: { type:String , require: true , trim: true} ,
    email: {type:String , require: true , trim: true , unique:true, index:true } ,
    password:{type:String , require: true , trim: true ,minlenght:6},
    image:{type:String , default:'nopic.png'},
    cloudinaryId: {type:String , default: null}, // เก็บ public_id จาก cloudinary
    role:{type:String , default:'member'},
    
    // Soft Delete Fields
    isDeleted: {type: Boolean, default: false},
    deletedAt: {type: Date, default: null},
    
}, {
    timestamps: true // createdAt, updatedAt อัตโนมัติ
});

// Method สำหรับ encrypt password
schema.methods.encryptPassword = async function(password){
   const salt = await bcrypt.genSalt(5); 
   const hashPassword = await bcrypt.hash(password,salt) ;
   return hashPassword ;
}

// Method สำหรับเช็ค password
schema.methods.checkPassword = async function (password){
   const isValid = await bcrypt.compare(password,this.password);
   return isValid;
}

// Method สำหรับ soft delete
schema.methods.softDelete = function(){
    this.isDeleted = true;
    this.deletedAt = new Date();
    return this.save();
}

// Method สำหรับ restore
schema.methods.restore = function(){
    this.isDeleted = false;
    this.deletedAt = null;
    return this.save();
}

// Query middleware - ซ่อนข้อมูลที่ถูกลบ
schema.pre(/^find/, function(next) {
    this.find({ isDeleted: { $ne: true } });
    next();
});

const user = mongoose.model('users' , schema);
module.exports = user;