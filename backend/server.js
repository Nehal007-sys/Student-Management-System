
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");


const Student = require("./models/Student");
const Course = require("./models/Course");
const authRoutes = require("./routes/auth");
const authenticateToken = require("./middleware/auth");
const userRoutes = require("./routes/users");

dotenv.config();

const app = express();

// ===============================
// BASIC MIDDLEWARE
// ===============================

app.use(cors());
app.use(express.json());

// Authentication Routes
// Login and Register are public routes
app.use("/auth", authRoutes);
app.use("/users", userRoutes);

// ===============================
// UPLOAD FOLDER
// ===============================

const uploadDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Static Uploads
app.use("/uploads", express.static(uploadDir));

// ===============================
// MULTER CONFIGURATION
// ===============================

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + extension);
  }
});

// Image File Validation
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG and WEBP images are allowed."));
  }
};

// Upload Configuration
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024
  }
});

// ===============================
// HOME ROUTE
// ===============================

app.get("/", (req, res) => {
  res.send("Student Management System API Running");
});

// ===============================
// STUDENT APIs
// All routes require Login
// ===============================

// Get All Students
app.get("/students", authenticateToken, async (req, res) => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });

    res.json(students);
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch students."
    });
  }
});

// Get Single Student
app.get("/students/:id", authenticateToken, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        message: "Student not found."
      });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch student."
    });
  }
});

// Add Student
app.post(
  "/students",
  authenticateToken,
  upload.single("photo"),
  async (req, res) => {
    try {
      const studentData = {
        ...req.body,
        photo: req.file ? `/uploads/${req.file.filename}` : ""
      };

      const student = new Student(studentData);
      await student.save();

      res.status(201).json({
        message: "Student Added Successfully!",
        student
      });
    } catch (error) {
      res.status(400).json({
        message: error.message || "Unable to add student."
      });
    }
  }
);

// Update Student
app.put(
  "/students/:id",
  authenticateToken,
  upload.single("photo"),
  async (req, res) => {
    try {
      const updateData = { ...req.body };

      if (req.file) {
        updateData.photo = `/uploads/${req.file.filename}`;
      }

      const student = await Student.findByIdAndUpdate(
        req.params.id,
        updateData,
        {
          new: true,
          runValidators: true
        }
      );

      if (!student) {
        return res.status(404).json({
          message: "Student not found."
        });
      }

      res.json({
        message: "Student Updated Successfully!",
        student
      });
    } catch (error) {
      res.status(400).json({
        message: error.message || "Unable to update student."
      });
    }
  }
);

// Delete Student
app.delete("/students/:id", authenticateToken, async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) {
      return res.status(404).json({
        message: "Student not found."
      });
    }

    res.json({
      message: "Student Deleted Successfully!"
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to delete student."
    });
  }
});

// ===============================
// COURSE APIs
// All routes require Login
// ===============================

// Get All Courses
app.get("/courses", authenticateToken, async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });

    res.json(courses);
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch courses."
    });
  }
});

// Add Course
app.post("/courses", authenticateToken, async (req, res) => {
  try {
    const course = new Course(req.body);
    await course.save();

    res.status(201).json({
      message: "Course Added Successfully!",
      course
    });
  } catch (error) {
    res.status(400).json({
      message: error.message || "Unable to add course."
    });
  }
});

// Update Course
app.put("/courses/:id", authenticateToken, async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!course) {
      return res.status(404).json({
        message: "Course not found."
      });
    }

    res.json({
      message: "Course Updated Successfully!",
      course
    });
  } catch (error) {
    res.status(400).json({
      message: error.message || "Unable to update course."
    });
  }
});

// Delete Course
app.delete("/courses/:id", authenticateToken, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        message: "Course not found."
      });
    }

    const assignedStudents = await Student.findOne({
      course: course.courseName
    });

    if (assignedStudents) {
      return res.status(400).json({
        message: "This course is assigned to students and cannot be deleted."
      });
    }

    await Course.findByIdAndDelete(req.params.id);

    res.json({
      message: "Course Deleted Successfully!"
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to delete course."
    });
  }
});

// ===============================
// MULTER ERROR HANDLING
// ===============================

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message: "Image size must be less than 2 MB."
      });
    }

    return res.status(400).json({
      message: err.message
    });
  }

  if (err) {
    return res.status(400).json({
      message: err.message
    });
  }

  next();
});

// ===============================
// MONGODB CONNECTION
// ===============================

const PORT = process.env.PORT || 3000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.log("MongoDB Connection Error:", error.message);
  });
