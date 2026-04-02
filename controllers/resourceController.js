const Resource = require('../models/Resource');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// @desc    Get all resources with search, filter, sort, and pagination
// @route   GET /api/resources
// @access  Public
const getResources = async (req, res) => {
  try {
    const {
      search,
      semester,
      type,
      subject,
      sort = 'createdAt',
      order = 'desc',
      page = 1,
      limit = 10,
    } = req.query;

    // Build query
    const query = {};

    // Search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Filter by semester
    if (semester) {
      query.semester = semester;
    }

    // Filter by type
    if (type) {
      query.type = type;
    }

    // Filter by subject
    if (subject) {
      query.subject = { $regex: subject, $options: 'i' };
    }

    // Build sort object
    const sortObj = {};
    sortObj[sort] = order === 'asc' ? 1 : -1;

    // Pagination
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Execute query
    const resources = await Resource.find(query)
      .populate('uploadedBy', 'name email')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum);

    // Get total count for pagination
    const total = await Resource.countDocuments(query);

    res.status(200).json({
      success: true,
      count: resources.length,
      total,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
      data: resources,
    });
  } catch (error) {
    console.error('Get resources error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching resources',
    });
  }
};

// @desc    Get single resource by ID
// @route   GET /api/resources/:id
// @access  Public
const getResourceById = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id).populate(
      'uploadedBy',
      'name email'
    );

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
      });
    }

    res.status(200).json({
      success: true,
      data: resource,
    });
  } catch (error) {
    console.error('Get resource error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching resource',
    });
  }
};

// @desc    Create new resource
// @route   POST /api/resources
// @access  Private
const createResource = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { title, subject, semester, type, description, fileUrl } = req.body;

    const resource = await Resource.create({
      title,
      subject,
      semester,
      type,
      description,
      fileUrl,
      uploadedBy: req.user._id,
    });

    const populatedResource = await Resource.findById(resource._id).populate(
      'uploadedBy',
      'name email'
    );

    res.status(201).json({
      success: true,
      message: 'Resource created successfully',
      data: populatedResource,
    });
  } catch (error) {
    console.error('Create resource error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating resource',
    });
  }
};

// @desc    Update resource
// @route   PUT /api/resources/:id
// @access  Private
const updateResource = async (req, res) => {
  try {
    const { title, subject, semester, type, description, fileUrl } = req.body;

    let resource = await Resource.findById(req.params.id);

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
      });
    }

    // Check if user is the uploader or admin
    if (
      resource.uploadedBy.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this resource',
      });
    }

    // Update fields
    resource.title = title || resource.title;
    resource.subject = subject || resource.subject;
    resource.semester = semester || resource.semester;
    resource.type = type || resource.type;
    resource.description = description || resource.description;
    resource.fileUrl = fileUrl || resource.fileUrl;

    const updatedResource = await resource.save();
    const populatedResource = await Resource.findById(updatedResource._id).populate(
      'uploadedBy',
      'name email'
    );

    res.status(200).json({
      success: true,
      message: 'Resource updated successfully',
      data: populatedResource,
    });
  } catch (error) {
    console.error('Update resource error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating resource',
    });
  }
};

// @desc    Delete resource
// @route   DELETE /api/resources/:id
// @access  Private
const deleteResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
      });
    }

    // Check if user is the uploader or admin
    if (
      resource.uploadedBy.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this resource',
      });
    }

    // Remove resource from users' saved resources
    await User.updateMany(
      { savedResources: resource._id },
      { $pull: { savedResources: resource._id } }
    );

    await resource.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Resource deleted successfully',
    });
  } catch (error) {
    console.error('Delete resource error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting resource',
    });
  }
};

// @desc    Save/bookmark a resource
// @route   POST /api/resources/save/:id
// @access  Private
const saveResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
      });
    }

    const user = await User.findById(req.user._id);

    // Check if already saved
    const isSaved = user.savedResources.includes(resource._id);

    if (isSaved) {
      // Remove from saved
      user.savedResources = user.savedResources.filter(
        (id) => id.toString() !== resource._id.toString()
      );
      await user.save();

      return res.status(200).json({
        success: true,
        message: 'Resource removed from saved',
        saved: false,
      });
    } else {
      // Add to saved
      user.savedResources.push(resource._id);
      await user.save();

      return res.status(200).json({
        success: true,
        message: 'Resource saved successfully',
        saved: true,
      });
    }
  } catch (error) {
    console.error('Save resource error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while saving resource',
    });
  }
};

// @desc    Get saved resources for logged in user
// @route   GET /api/resources/saved
// @access  Private
const getSavedResources = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'savedResources',
      populate: {
        path: 'uploadedBy',
        select: 'name email',
      },
    });

    res.status(200).json({
      success: true,
      count: user.savedResources.length,
      data: user.savedResources,
    });
  } catch (error) {
    console.error('Get saved resources error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching saved resources',
    });
  }
};

// @desc    Get all unique subjects (for filter options)
// @route   GET /api/resources/subjects
// @access  Public
const getSubjects = async (req, res) => {
  try {
    const subjects = await Resource.distinct('subject');

    res.status(200).json({
      success: true,
      data: subjects,
    });
  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching subjects',
    });
  }
};

module.exports = {
  getResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
  saveResource,
  getSavedResources,
  getSubjects,
};
