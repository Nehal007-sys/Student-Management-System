
import { useEffect, useState } from "react";
import API from "./api";

function CourseManagement() {
  const [courses, setCourses] = useState([]);

  const [formData, setFormData] = useState({
    courseName: "",
    courseCode: "",
    duration: "",
    description: ""
  });

  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Fetch Courses
  const fetchCourses = async () => {
    try {
      const response = await API.get("/courses");
      setCourses(response.data);
    } catch (error) {
      setMessage("Courses load કરવામાં Error આવ્યો.");
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Handle Input
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Reset Form
  const resetForm = () => {
    setFormData({
      courseName: "",
      courseCode: "",
      duration: "",
      description: ""
    });

    setEditId(null);
  };

  // Add / Update Course
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (editId) {
        await API.put(`/courses/${editId}`, formData);
        setMessage("Course Updated Successfully!");
      } else {
        await API.post("/courses", formData);
        setMessage("Course Added Successfully!");
      }

      resetForm();
      fetchCourses();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Something went wrong!"
      );
    } finally {
      setLoading(false);
    }
  };

  // Edit Course
  const handleEdit = (course) => {
    setFormData({
      courseName: course.courseName,
      courseCode: course.courseCode,
      duration: course.duration,
      description: course.description || ""
    });

    setEditId(course._id);
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Delete Course
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this course?"
    );

    if (!confirmDelete) return;

    try {
      await API.delete(`/courses/${id}`);
      setMessage("Course Deleted Successfully!");
      fetchCourses();

      if (editId === id) {
        resetForm();
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Course delete થઈ શક્યો નથી."
      );
    }
  };

  return (
    <div className="course-management">
      <h2>Course Management</h2>
      <p className="course-subtitle">
        Add, Update and Manage Courses
      </p>

      {message && (
        <div className="course-message">
          {message}
        </div>
      )}

      {/* Course Form */}
      <div className="course-form-card">
        <h3>{editId ? "Update Course" : "Add New Course"}</h3>

        <form onSubmit={handleSubmit}>
          <div className="course-form-grid">
            <div>
              <label>Course Name</label>
              <input
                type="text"
                name="courseName"
                placeholder="Enter Course Name"
                value={formData.courseName}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Course Code</label>
              <input
                type="text"
                name="courseCode"
                placeholder="Example: MCA01"
                value={formData.courseCode}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Duration</label>
              <input
                type="text"
                name="duration"
                placeholder="Example: 2 Years"
                value={formData.duration}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Description</label>
              <input
                type="text"
                name="description"
                placeholder="Enter Description"
                value={formData.description}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="course-form-buttons">
            <button type="submit" disabled={loading}>
              {loading
                ? "Please Wait..."
                : editId
                ? "Update Course"
                : "Add Course"}
            </button>

            {editId && (
              <button
                type="button"
                className="course-cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Course List */}
      <div className="course-list-card">
        <h3>All Courses ({courses.length})</h3>

        {courses.length === 0 ? (
          <p>No Courses Available. Add Your First Course.</p>
        ) : (
          <div className="course-table-wrapper">
            <table className="course-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Course Name</th>
                  <th>Course Code</th>
                  <th>Duration</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {courses.map((course, index) => (
                  <tr key={course._id}>
                    <td>{index + 1}</td>
                    <td>{course.courseName}</td>
                    <td>{course.courseCode}</td>
                    <td>{course.duration}</td>
                    <td>{course.description || "-"}</td>
                    <td>
                      <button
                        className="course-edit-btn"
                        onClick={() => handleEdit(course)}
                      >
                        Edit
                      </button>

                      <button
                        className="course-delete-btn"
                        onClick={() => handleDelete(course._id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default CourseManagement;
