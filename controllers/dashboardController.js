const User = require('../models/User');
const Resource = require('../models/Resource');
const Announcement = require('../models/Announcement');

// @desc    Get student dashboard data
// @route   GET /api/dashboard/student
// @access  Private
const getStudentDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get user's saved resources with full details
    const user = await User.findById(userId).populate({
      path: 'savedResources',
      populate: {
        path: 'uploadedBy',
        select: 'name email',
      },
    });

    // Get user's uploaded resources
    const myUploads = await Resource.find({ uploadedBy: userId })
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 });

    // Get recent announcements (last 5)
    const recentAnnouncements = await Announcement.find()
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(5);

    // Calculate stats
    const savedCount = user.savedResources.length;
    const uploadsCount = myUploads.length;
    const totalDownloads = 0; // Placeholder for future download tracking

    res.status(200).json({
      success: true,
      data: {
        stats: {
          savedResources: savedCount,
          myUploads: uploadsCount,
          totalDownloads,
        },
        savedResources: user.savedResources,
        myUploads,
        recentAnnouncements,
      },
    });
  } catch (error) {
    console.error('Student dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching student dashboard',
    });
  }
};

// @desc    Get admin dashboard data
// @route   GET /api/dashboard/admin
// @access  Private/Admin
const getAdminDashboard = async (req, res) => {
  try {
    // Get counts
    const totalUsers = await User.countDocuments();
    const totalResources = await Resource.countDocuments();
    const totalAnnouncements = await Announcement.countDocuments();

    // Get user counts by role
    const studentCount = await User.countDocuments({ role: 'student' });
    const adminCount = await User.countDocuments({ role: 'admin' });

    // Get recent users (last 10)
    const recentUsers = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get recent resources (last 10)
    const recentResources = await Resource.find()
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get recent announcements (last 10)
    const recentAnnouncements = await Announcement.find()
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get resources by type
    const resourcesByType = await Resource.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // Get resources by semester
    const resourcesBySemester = await Resource.aggregate([
      {
        $group: {
          _id: '$semester',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    // Get top contributors (users with most uploads)
    const topContributors = await Resource.aggregate([
      {
        $group: {
          _id: '$uploadedBy',
          uploadCount: { $sum: 1 },
        },
      },
      {
        $sort: { uploadCount: -1 },
      },
      {
        $limit: 5,
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      {
        $unwind: '$user',
      },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          name: '$user.name',
          email: '$user.email',
          uploadCount: 1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalResources,
          totalAnnouncements,
          studentCount,
          adminCount,
        },
        resourcesByType,
        resourcesBySemester,
        topContributors,
        recentUsers,
        recentResources,
        recentAnnouncements,
      },
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching admin dashboard',
    });
  }
};

module.exports = {
  getStudentDashboard,
  getAdminDashboard,
};
