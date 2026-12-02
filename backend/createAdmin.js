const mongoose = require("mongoose");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

dotenv.config();

const createAdmin = async () => {
  try {
    if (!process.env.MONGO_URI ||
        !process.env.ADMIN_EMAIL ||
        !process.env.ADMIN_PASSWORD) {
      throw new Error("Please configure ADMIN_EMAIL and ADMIN_PASSWORD in .env");
    }

    if (process.env.ADMIN_PASSWORD.length < 8) {
      throw new Error("Admin password must be at least 8 characters.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    const email = process.env.ADMIN_EMAIL.toLowerCase().trim();

    let admin = await User.findOne({ email });

    if (admin) {
      admin.role = "admin";
      await admin.save();

      console.log("Existing account promoted to Admin.");
    } else {
      const hashedPassword = await bcrypt.hash(
        process.env.ADMIN_PASSWORD,
        12
      );

      admin = await User.create({
        name: "Admin",
        email,
        password: hashedPassword,
        role: "admin"
      });

      console.log("Admin Account Created Successfully.");
    }

    console.log("Admin Email:", email);
  } catch (error) {
    console.error("Admin Setup Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();