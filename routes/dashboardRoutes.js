const express = require('express');
const {
  getStudentDashboard,
  getAdminDashboard,
} = require('../controllers/dashboardController');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

// Routes
router.get('/student', protect, getStudentDashboard);
router.get('/admin', protect, admin, getAdminDashboard);

module.exports = router;
