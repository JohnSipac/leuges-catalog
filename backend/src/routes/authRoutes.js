const express = require('express');
const router = express.Router();
const {
    loginUser,
    registerUser,
    updateProfile,
    updatePassword,
    updateAdminCode,
    getUsers,
    deleteUser
} = require('../controller/authController');

router.post('/login', loginUser);
router.post('/register', registerUser);
router.put('/profile', updateProfile);
router.put('/password', updatePassword);
router.put('/admin-code', updateAdminCode);
router.get('/users', getUsers);
router.delete('/users/:id', deleteUser);

module.exports = router;