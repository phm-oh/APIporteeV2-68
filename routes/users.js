
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { upload } = require('../config/cloudinary');
const { authenticateToken, authorizeRole, checkOwnershipOrAdmin } = require('../middleware/auth');


router.post('/register', userController.register);


router.post('/login', userController.login);


router.get('/test', (req, res) => {
    res.json({ 
        message: "Users API ทำงานได้แล้ว!", 
        version: "1.0.0",
        features: ["JWT Auth", "Cloudinary Upload", "Soft Delete"]
    });
});


router.post('/refresh-token', authenticateToken, userController.refreshToken);

router.get('/profile', authenticateToken, userController.getProfile);


router.put('/profile/:id', 
    authenticateToken, 
    checkOwnershipOrAdmin, 
    upload.single('image'), 
    userController.updateProfile
);


router.get('/all', authenticateToken    ,userController.getAllUsers);

router.delete('/soft-delete/:id', 
    authenticateToken, 
    authorizeRole('admin'), 
    userController.softDeleteUser
);


router.put('/restore/:id', 
    authenticateToken, 
    authorizeRole('admin'), 
    userController.restoreUser
);

module.exports = router;