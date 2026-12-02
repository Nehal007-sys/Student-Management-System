
const User = require("../models/User");

const authorizeAdmin = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user.id);

    if (!currentUser || currentUser.role !== "admin") {
      return res.status(403).json({
        message: "Access Denied. Admin Only."
      });
    }

    req.user.role = currentUser.role;
    next();
  } catch (error) {
    res.status(500).json({
      message: "Unable to verify admin permission."
    });
  }
};

module.exports = authorizeAdmin;
