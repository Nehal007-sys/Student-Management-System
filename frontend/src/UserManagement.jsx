
import { useEffect, useState } from "react";
import API from "./api";

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await API.get("/users");
      setUsers(response.data);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const changeRole = async (id, role) => {
    const confirmed = window.confirm(
      `Are you sure you want to change this user's role to ${role}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(id);
      setMessage("");

      const response = await API.patch(`/users/${id}/role`, {
        role
      });

      setUsers((previousUsers) =>
        previousUsers.map((user) =>
          user._id === id
            ? { ...user, role: response.data.user.role }
            : user
        )
      );

      setMessage("User role updated successfully.");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to update role."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="user-management-section">
      <div className="user-management-heading">
        <div>
          <h2>User Management</h2>
          <p>Manage registered users and their permissions.</p>
        </div>

        <button onClick={fetchUsers}>
          Refresh Users
        </button>
      </div>

      {message && (
        <div className="course-message">{message}</div>
      )}

      {loading ? (
        <p>Loading users...</p>
      ) : (
        <>
          <div className="user-summary">
            <div>
              <h3>{users.length}</h3>
              <p>Total Users</p>
            </div>

            <div>
              <h3>
                {users.filter((user) => user.role === "admin").length}
              </h3>
              <p>Admins</p>
            </div>

            <div>
              <h3>
                {users.filter((user) => user.role === "user").length}
              </h3>
              <p>Normal Users</p>
            </div>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Change Role</th>
                </tr>
              </thead>

              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan="5">No users found.</td>
                  </tr>
                ) : (
                  users.map((user, index) => (
                    <tr key={user._id}>
                      <td>{index + 1}</td>
                      <td>{user.name}</td>
                      <td>{user.email}</td>

                      <td>
                        <span className={`role-badge ${user.role}`}>
                          {user.role.toUpperCase()}
                        </span>
                      </td>

                      <td>
                        <select
                          value={user.role}
                          disabled={updatingId === user._id}
                          onChange={(e) =>
                            changeRole(user._id, e.target.value)
                          }
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>

                        {updatingId === user._id && (
                          <small>Updating...</small>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default UserManagement;
