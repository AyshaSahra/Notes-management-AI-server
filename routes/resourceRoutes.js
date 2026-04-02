const express = require('express');
const { body } = require('express-validator');
const {
  getResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
  saveResource,
  getSavedResources,
  getSubjects,
} = require('../controllers/resourceController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Validation rules for resource creation
const resourceValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 200 })
    .withMessage('Title cannot be more than 200 characters'),
  body('subject')
    .trim()
    .notEmpty()
    .withMessage('Subject is required'),
  body('semester')
    .notEmpty()
    .withMessage('Semester is required')
    .isIn(['1', '2', '3', '4', '5', '6', '7', '8'])
    .withMessage('Invalid semester'),
  body('type')
    .notEmpty()
    .withMessage('Resource type is required')
    .isIn(['notes', 'assignment', 'question-paper', 'lab-manual', 'other'])
    .withMessage('Invalid resource type'),
  body('fileUrl')
    .notEmpty()
    .withMessage('File URL is required')
    .isURL()
    .withMessage('Please provide a valid URL'),
];

// Routes
router.get('/subjects', getSubjects);
router.get('/saved', protect, getSavedResources);
router.post('/save/:id', protect, saveResource);

router.route('/')
  .get(getResources)
  .post(protect, resourceValidation, createResource);

router.route('/:id')
  .get(getResourceById)
  .put(protect, updateResource)
  .delete(protect, deleteResource);

module.exports = router;
