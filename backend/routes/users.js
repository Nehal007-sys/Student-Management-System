
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const authenticateToken = require("../middleware/auth");
const authorizeAdmin = require("../middleware/authorizeAdmin");

// Get All Users - Admin Only
router.get("/", authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch users."
    });
  }
});

// Update User Role - Admin Only
router.patch("/:id/role", authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { role } = req.body;

    if (!["admin", "user"].includes(role)) {
      return res.status(400).json({
        message: "Invalid role."
      });
    }

    if (req.user.id === req.params.id) {
      return res.status(400).json({
        message: "You cannot change your own role."
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    // Prevent removing the last Admin
    if (user.role === "admin" && role === "user") {
      const adminCount = await User.countDocuments({
        role: "admin"
      });

      if (adminCount <= 1) {
        return res.status(400).json({
          message: "At least one Admin must remain."
        });
      }
    }

    user.role = role;
    await user.save();

    res.json({
      message: "User Role Updated Successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update user role."
    });
  }
});

module.exports = router;
