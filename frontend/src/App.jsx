import UserManagement from "./UserManagement";
import { useEffect, useState } from "react";
import API from "./api";
import CourseManagement from "./CourseManagement";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import "./App.css";

function Dashboard({ user, onLogout }) {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [passwordMessage, setPasswordMessage] = useState("");
  const isAdmin = user?.role === "admin";

  // Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage("");

    if (passwordData.newPassword.length < 8) {
      setPasswordMessage("New password must contain at least 8 characters.");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordMessage("New password and confirm password do not match.");
      return;
    }

    try {
      const response = await API.put("/auth/change-password", {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });

      setPasswordMessage(response.data.message || "Password changed successfully.");
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setTimeout(() => setShowPasswordForm(false), 1200);
    } catch (error) {
      setPasswordMessage(error.response?.data?.message || "Unable to change password.");
    }
  };

  // Photo States
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");

  const recordsPerPage = 5;

  const initialForm = {
    name: "",
    email: "",
    mobile: "",
    gender: "",
    course: "",
    address: ""
  };

  const [formData, setFormData] = useState(initialForm);

  // Fetch Students
  const fetchStudents = async () => {
    try {
      const response = await API.get("/students");
      setStudents(response.data);
    } catch (error) {
      setMessage("Students load કરવામાં Error આવ્યો.");
    }
  };

  // Fetch Courses
  const fetchCourses = async () => {
    try {
      const response = await API.get("/courses");
      setCourses(response.data);
    } catch (error) {
      console.log("Course loading error:", error);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchCourses();
  }, []);

  // Course Names
  const courseNames =
    courses.length > 0
      ? courses.map((course) => course.courseName)
      : ["MCA", "BCA", "BBA", "B.Com", "MBA"];

  // Handle Input
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value
    });

    setErrors({
      ...errors,
      [name]: ""
    });
  };

  // Form Validation
  const validateForm = () => {
    const newErrors = {};

    if (!/^[A-Za-z ]+$/.test(formData.name.trim())) {
      newErrors.name = "Enter a valid name";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Enter a valid email";
    }

    if (!/^[0-9]{10}$/.test(formData.mobile)) {
      newErrors.mobile = "Mobile must contain 10 digits";
    }

    if (!formData.gender) {
      newErrors.gender = "Please select gender";
    }

    if (!formData.course) {
      newErrors.course = "Please select course";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Add / Update Student
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      const data = new FormData();

      Object.keys(formData).forEach((key) => {
        data.append(key, formData[key]);
      });

      if (photo) {
        data.append("photo", photo);
      }

      if (editId) {
        await API.put(`/students/${editId}`, data);
        setMessage("Student Updated Successfully!");
      } else {
        await API.post("/students", data);
        setMessage("Student Added Successfully!");
      }

      setFormData(initialForm);
      setEditId(null);
      setPhoto(null);
      setPhotoPreview("");
      setShowForm(false);
      setErrors({});

      await fetchStudents();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Something went wrong!"
      );
    }
  };

  // Edit Student
  const handleEdit = (student) => {
    setFormData({
      name: student.name,
      email: student.email,
      mobile: student.mobile,
      gender: student.gender,
      course: student.course,
      address: student.address
    });

    setPhoto(null);

    setPhotoPreview(
      student.photo
        ? `http://localhost:3000${student.photo}`
        : ""
    );

    setEditId(student._id);
    setShowForm(true);
    setErrors({});
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Delete Student
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this student?"
    );

    if (!confirmDelete) return;

    try {
      await API.delete(`/students/${id}`);
      setMessage("Student Deleted Successfully!");
      await fetchStudents();
    } catch (error) {
      setMessage("Student Delete કરવામાં Error આવ્યો.");
    }
  };

  // Reset Form
  const resetForm = () => {
    setFormData(initialForm);
    setEditId(null);
    setErrors({});
    setPhoto(null);
    setPhotoPreview("");
    setShowForm(false);
  };

  // Search and Course Filter
  let filteredStudents = students.filter((student) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      student.name.toLowerCase().includes(search) ||
      student.email.toLowerCase().includes(search) ||
      student.mobile.includes(search);

    const matchesCourse =
      courseFilter === "All" ||
      student.course === courseFilter;

    return matchesSearch && matchesCourse;
  });

  // Sorting
  filteredStudents = [...filteredStudents].sort((a, b) => {
    if (sortBy === "nameAsc") {
      return a.name.localeCompare(b.name);
    }

    if (sortBy === "nameDesc") {
      return b.name.localeCompare(a.name);
    }

    if (sortBy === "course") {
      return a.course.localeCompare(b.course);
    }

    if (sortBy === "oldest") {
      return new Date(a.createdAt) - new Date(b.createdAt);
    }

    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  // Pagination
  const totalPages = Math.ceil(
    filteredStudents.length / recordsPerPage
  );

  const startIndex = (currentPage - 1) * recordsPerPage;

  const currentStudents = filteredStudents.slice(
    startIndex,
    startIndex + recordsPerPage
  );

  // Course Wise Count
  const courseCounts = courseNames.map((course) => ({
    course,
    count: students.filter(
      (student) => student.course === course
    ).length
  }));

  // Gender Count
  const maleCount = students.filter(
    (student) => student.gender === "Male"
  ).length;

  const femaleCount = students.filter(
    (student) => student.gender === "Female"
  ).length;

  const otherCount = students.filter(
    (student) => student.gender === "Other"
  ).length;

  // Export CSV
  const exportCSV = () => {
    if (students.length === 0) {
      alert("No students available to export");
      return;
    }

    const headers = [
      "Name",
      "Email",
      "Mobile",
      "Gender",
      "Course",
      "Address"
    ];

    const rows = students.map((student) => [
      student.name,
      student.email,
      student.mobile,
      student.gender,
      student.course,
      student.address
    ]);

    const csvContent = [
      headers,
      ...rows
    ]
      .map((row) =>
        row.map((value) =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "students.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  // Export PDF
  const exportPDF = () => {
    if (students.length === 0) {
      alert("No students available to export");
      return;
    }

    const doc = new jsPDF();

    doc.text("Student Management System", 14, 15);

    autoTable(doc, {
      startY: 25,
      head: [[
        "Name",
        "Email",
        "Mobile",
        "Gender",
        "Course"
      ]],
      body: students.map((student) => [
        student.name,
        student.email,
        student.mobile,
        student.gender,
        student.course
      ])
    });

    doc.save("students.pdf");
  };

  // Student Photo URL
  const getPhotoUrl = (student) => {
    return student.photo
      ? `http://localhost:3000${student.photo}`
      : "";
  };

  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>Student MS</h2>

        <nav>
          <a href="#dashboard">Dashboard</a>
          {isAdmin && <a href="#student-form">Add Student</a>}
          <a href="#student-list">Student List</a>
          <a href="#analytics">Analytics</a>
          {isAdmin && <a href="#courses">Course Management</a>}
        </nav>

        {isAdmin && <a href="#users">User Management</a>}
      </aside>

      {/* Main Content */}
      <main className="main-content">

        {/* Topbar */}
        <div className="topbar">
          <div>
            <h1 id="dashboard">{isAdmin ? "Admin Dashboard" : "User Dashboard"}</h1>
            <p>Welcome, {user.name} ({user.role})</p>
          </div>

          <div className="topbar-actions">
            {isAdmin && (
              <button
                onClick={() => {
                  resetForm();
                  setShowForm(true);
                }}
              >
                + Add Student
              </button>
            )}

            <button type="button" onClick={() => setShowPasswordForm(true)}>
              Change Password
            </button>

            <button type="button" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>

        {message && (
          <div className="course-message">
            {message}
          </div>
        )}

        {/* Statistics */}
        <section className="stats-container">
          <div className="stat-card">
            <h3>Total Students</h3>
            <h2>{students.length}</h2>
          </div>

          <div className="stat-card">
            <h3>Male Students</h3>
            <h2>{maleCount}</h2>
          </div>

          <div className="stat-card">
            <h3>Female Students</h3>
            <h2>{femaleCount}</h2>
          </div>

          <div className="stat-card">
            <h3>Other</h3>
            <h2>{otherCount}</h2>
          </div>
        </section>

        {/* Student Form */}
        {isAdmin && showForm && (
          <section
            className="form-section"
            id="student-form"
          >
            <h2>
              {editId ? "Edit Student" : "Add New Student"}
            </h2>

            <form onSubmit={handleSubmit} noValidate>

              <label>Student Name</label>
              <input
                type="text"
                name="name"
                placeholder="Enter Name"
                value={formData.name}
                onChange={handleChange}
              />
              {errors.name && (
                <p className="error-message">{errors.name}</p>
              )}

              <label>Email</label>
              <input
                type="email"
                name="email"
                placeholder="Enter Email"
                value={formData.email}
                onChange={handleChange}
              />
              {errors.email && (
                <p className="error-message">{errors.email}</p>
              )}

              <label>Mobile</label>
              <input
                type="text"
                name="mobile"
                placeholder="Enter 10 Digit Mobile"
                value={formData.mobile}
                onChange={handleChange}
              />
              {errors.mobile && (
                <p className="error-message">{errors.mobile}</p>
              )}

              <label>Gender</label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
              {errors.gender && (
                <p className="error-message">{errors.gender}</p>
              )}

              <label>Course</label>
              <select
                name="course"
                value={formData.course}
                onChange={handleChange}
              >
                <option value="">Select Course</option>

                {courseNames.map((course) => (
                  <option key={course} value={course}>
                    {course}
                  </option>
                ))}
              </select>
              {errors.course && (
                <p className="error-message">{errors.course}</p>
              )}

              <label>Address</label>
              <textarea
                name="address"
                placeholder="Enter Address"
                value={formData.address}
                onChange={handleChange}
              />
              {errors.address && (
                <p className="error-message">{errors.address}</p>
              )}

              {/* Student Photo Upload */}
              <label>Student Photo</label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const selectedFile = e.target.files[0];

                  if (!selectedFile) return;

                  const allowedTypes = [
                    "image/jpeg",
                    "image/png",
                    "image/webp"
                  ];

                  if (!allowedTypes.includes(selectedFile.type)) {
                    alert("Only JPG, PNG and WEBP images are allowed.");
                    e.target.value = "";
                    return;
                  }

                  if (selectedFile.size > 2 * 1024 * 1024) {
                    alert("Photo size must be less than 2 MB.");
                    e.target.value = "";
                    return;
                  }

                  setPhoto(selectedFile);
                  setPhotoPreview(URL.createObjectURL(selectedFile));
                }}
              />

              {/* Photo Preview */}
              {photoPreview && (
                <div className="photo-preview">
                  <img
                    src={photoPreview}
                    alt="Student Preview"
                    width="120"
                    height="120"
                  />
                </div>
              )}

              <button type="submit">
                {editId ? "Update Student" : "Save Student"}
              </button>

              <button
                type="button"
                onClick={resetForm}
              >
                Cancel
              </button>
            </form>
          </section>
        )}

        {/* Course Count */}
        <section className="course-section">
          <h2>Course Wise Student Count</h2>

          <div className="course-count-list">
            {courseCounts.map((item) => (
              <div key={item.course} className="course-count-card">
                <h3>{item.course}</h3>
                <p>{item.count} Students</p>
              </div>
            ))}
          </div>
        </section>

        {/* Analytics */}
        <section
          className="analytics-section"
          id="analytics"
        >
          <h2>Dashboard Analytics</h2>

          <p>Male Students: {maleCount}</p>
          <p>Female Students: {femaleCount}</p>
          <p>Other Students: {otherCount}</p>

          <h3>Course Statistics</h3>

          {courseCounts.map((item) => {
            const percentage = students.length
              ? (item.count / students.length) * 100
              : 0;

            return (
              <div key={item.course} className="analytics-item">
                <p>
                  {item.course} - {item.count} Students
                </p>

                <div className="progress-background">
                  <div
                    className="progress-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </section>

        {/* Student List */}
        <section
          className="table-section"
          id="student-list"
        >
          <h2>All Students</h2>

          {/* Search */}
          <input
            type="text"
            placeholder="Search by Name, Email or Mobile"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />

          {/* Course Filter */}
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="All">All Courses</option>

            {courseNames.map((course) => (
              <option key={course} value={course}>
                {course}
              </option>
            ))}
          </select>

          {/* Sorting */}
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="nameAsc">Name A-Z</option>
            <option value="nameDesc">Name Z-A</option>
            <option value="course">Course Wise</option>
          </select>

          {/* Export Buttons */}
          <button onClick={exportCSV}>
            Export CSV
          </button>

          <button onClick={exportPDF}>
            Export PDF
          </button>

          {/* Student Table */}
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Photo</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Gender</th>
                  <th>Course</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {currentStudents.length === 0 ? (
                  <tr>
                    <td colSpan="8">
                      No Students Found
                    </td>
                  </tr>
                ) : (
                  currentStudents.map((student, index) => (
                    <tr key={student._id}>
                      <td>{startIndex + index + 1}</td>

                      <td>
                        {student.photo ? (
                          <img
                            src={getPhotoUrl(student)}
                            alt={student.name}
                            className="student-table-photo"
                          />
                        ) : (
                          "No Photo"
                        )}
                      </td>

                      <td>{student.name}</td>
                      <td>{student.email}</td>
                      <td>{student.mobile}</td>
                      <td>{student.gender}</td>
                      <td>{student.course}</td>

                      <td>
                        <button
                          onClick={() => setSelectedStudent(student)}
                        >
                          View
                        </button>

                        {isAdmin && (
                          <>
                            <button onClick={() => handleEdit(student)}>
                              Edit
                            </button>
                            <button onClick={() => handleDelete(student._id)}>
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pagination">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(currentPage - 1)}
            >
              Previous
            </button>

            <span>
              Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
            </span>

            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}
            >
              Next
            </button>
          </div>
        </section>

        {/* Student Details Popup */}
        {selectedStudent && (
          <div className="profile-overlay">
            <div className="profile-modal">
              <h2>Student Details</h2>

              {selectedStudent.photo && (
                <img
                  src={getPhotoUrl(selectedStudent)}
                  alt={selectedStudent.name}
                  className="student-profile-photo"
                />
              )}

              <p>
                <strong>Name:</strong> {selectedStudent.name}
              </p>

              <p>
                <strong>Email:</strong> {selectedStudent.email}
              </p>

              <p>
                <strong>Mobile:</strong> {selectedStudent.mobile}
              </p>

              <p>
                <strong>Gender:</strong> {selectedStudent.gender}
              </p>

              <p>
                <strong>Course:</strong> {selectedStudent.course}
              </p>

              <p>
                <strong>Address:</strong> {selectedStudent.address}
              </p>

              <button
                onClick={() => setSelectedStudent(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Course Management: Admin Only */}
        {isAdmin && (
          <section id="courses">
            <CourseManagement />
          </section>
        )}
        {/* User Management: Admin Only */}
        {isAdmin && (
          <section id="users">
            <UserManagement />
          </section>
        )}

        {/* Change Password Modal */}
        {showPasswordForm && (
          <div className="profile-overlay">
            <div className="profile-modal password-modal">
              <h2>Change Password</h2>

              {passwordMessage && <p className="auth-message">{passwordMessage}</p>}

              <form onSubmit={handleChangePassword}>
                <label>Current Password</label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  required
                />

                <label>New Password</label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  minLength="8"
                  required
                />

                <label>Confirm New Password</label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  minLength="8"
                  required
                />

                <button type="submit">Update Password</button>
                <button type="button" onClick={() => {
                  setShowPasswordForm(false);
                  setPasswordMessage("");
                  setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
                }}>Cancel</button>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

// ===============================
// LOGIN & REGISTRATION
// ===============================

function App() {
  const [user, setUser] = useState(null);
  const [checkingLogin, setCheckingLogin] = useState(true);
  const [authMode, setAuthMode] = useState("login");
  const [authData, setAuthData] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Check existing login
  useEffect(() => {
    const checkLogin = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setCheckingLogin(false);
        return;
      }

      try {
        const response = await API.get("/auth/me");
        setUser(response.data);
      } catch (error) {
        localStorage.removeItem("token");
        setUser(null);
      } finally {
        setCheckingLogin(false);
      }
    };

    checkLogin();
  }, []);

  const handleAuthChange = (e) => {
    setAuthData({
      ...authData,
      [e.target.name]: e.target.value
    });
  };

  // Login / Register
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthMessage("");
    setAuthLoading(true);

    try {
      if (authMode === "register") {
        await API.post("/auth/register", {
          name: authData.name.trim(),
          email: authData.email.trim(),
          password: authData.password
        });

        setAuthMessage("Registration successful! Please login.");
        setAuthMode("login");
        setAuthData({
          name: "",
          email: authData.email,
          password: ""
        });
      } else {
        const response = await API.post("/auth/login", {
          email: authData.email.trim(),
          password: authData.password
        });

        localStorage.setItem("token", response.data.token);
        setUser(response.data.user);
        setAuthData({
          name: "",
          email: "",
          password: ""
        });
      }
    } catch (error) {
      setAuthMessage(
        error.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setAuthMode("login");
    setAuthData({
      name: "",
      email: "",
      password: ""
    });
    setAuthMessage("You have been logged out.");
  };

  if (checkingLogin) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>Student Management System</h2>
          <p>Checking login...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Dashboard user={user} onLogout={handleLogout} />;
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-heading">
          <h1>Student MS</h1>
          <p>Student Management System</p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={authMode === "login" ? "active" : ""}
            onClick={() => {
              setAuthMode("login");
              setAuthMessage("");
            }}
          >
            Login
          </button>

          <button
            type="button"
            className={authMode === "register" ? "active" : ""}
            onClick={() => {
              setAuthMode("register");
              setAuthMessage("");
            }}
          >
            Register
          </button>
        </div>

        <h2>{authMode === "login" ? "Welcome Back!" : "Create Account"}</h2>

        <p>
          {authMode === "login"
            ? "Login to continue to your dashboard."
            : "Register to create a new user account."}
        </p>

        {authMessage && (
          <div className="auth-message">
            {authMessage}
          </div>
        )}

        <form onSubmit={handleAuthSubmit}>
          {authMode === "register" && (
            <>
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                placeholder="Enter your name"
                value={authData.name}
                onChange={handleAuthChange}
                required
                minLength="2"
              />
            </>
          )}

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            value={authData.email}
            onChange={handleAuthChange}
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="At least 8 characters"
            value={authData.password}
            onChange={handleAuthChange}
            required
            minLength="8"
          />

          <button type="submit" disabled={authLoading}>
            {authLoading
              ? "Please Wait..."
              : authMode === "login"
              ? "Login"
              : "Create Account"}
          </button>
        </form>

        <p className="auth-switch-text">
          {authMode === "login"
            ? "Don't have an account? "
            : "Already have an account? "}

          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === "login" ? "register" : "login");
              setAuthMessage("");
            }}
          >
            {authMode === "login" ? "Register Now" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default App;
