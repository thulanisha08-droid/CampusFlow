import { useEffect, useState } from "react";
import Login from "./Login";

function App() {
  // ==================================================
  // AUTHENTICATION
  // ==================================================

  const [loggedInUser, setLoggedInUser] = useState(() => {
    const savedUser = localStorage.getItem("campusflowUser");

    return savedUser ? JSON.parse(savedUser) : null;
  });

  // ==================================================
  // PROJECT MANAGEMENT
  // ==================================================

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    studentId: "",
    supervisorId: "",
    status: "In Progress",
  });

  const [editingId, setEditingId] = useState(null);

  // ==================================================
  // TASK MANAGEMENT
  // ==================================================

  const [tasks, setTasks] = useState([]);
  const [taskLoading, setTaskLoading] = useState(true);
  const [taskError, setTaskError] = useState("");

  const [taskFormData, setTaskFormData] = useState({
    title: "",
    description: "",
    projectId: "",
    assignedTo: "",
    dueDate: "",
    status: "Not Started",
  });

  const [editingTaskId, setEditingTaskId] = useState(null);

  // ==================================================
  // FEEDBACK MANAGEMENT
  // ==================================================

  const [feedback, setFeedback] = useState([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackError, setFeedbackError] = useState("");

  const [feedbackFormData, setFeedbackFormData] = useState({
    projectId: "",
    studentId: "",
    supervisorId: "",
    comment: "",
    rating: "5",
  });

  const [editingFeedbackId, setEditingFeedbackId] = useState(null);

  // ==================================================
  // GET ALL PROJECTS
  // ==================================================

  const fetchProjects = () => {
    fetch("http://localhost:5000/api/projects")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch projects");
        }

        return response.json();
      })
      .then((data) => {
        setProjects(data);
        setLoading(false);
      })
      .catch((error) => {
        console.error(error);
        setError("Unable to connect to CampusFlow backend.");
        setLoading(false);
      });
  };

  // ==================================================
  // GET ALL TASKS
  // ==================================================

  const fetchTasks = () => {
    fetch("http://localhost:5000/api/tasks")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch tasks");
        }

        return response.json();
      })
      .then((data) => {
        setTasks(data);
        setTaskLoading(false);
      })
      .catch((error) => {
        console.error(error);
        setTaskError("Unable to load tasks.");
        setTaskLoading(false);
      });
  };

  // ==================================================
  // GET ALL FEEDBACK
  // ==================================================

  const fetchFeedback = () => {
    fetch("http://localhost:5000/api/feedback")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch feedback");
        }

        return response.json();
      })
      .then((data) => {
        setFeedback(data);
        setFeedbackLoading(false);
      })
      .catch((error) => {
        console.error(error);
        setFeedbackError("Unable to load feedback.");
        setFeedbackLoading(false);
      });
  };

  // ==================================================
  // LOAD DATA WHEN USER LOGS IN
  // ==================================================

  useEffect(() => {
    if (loggedInUser) {
      fetchProjects();
      fetchTasks();
      fetchFeedback();
    }
  }, [loggedInUser]);

  // ==================================================
  // PROJECT FORM INPUT
  // ==================================================

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  // ==================================================
  // CREATE OR UPDATE PROJECT
  // ==================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      const url = editingId
        ? `http://localhost:5000/api/projects/${editingId}`
        : "http://localhost:5000/api/projects";

      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Operation failed.");
        return;
      }

      alert(
        editingId
          ? "Project updated successfully!"
          : "Project created successfully!"
      );

      setFormData({
        title: "",
        description: "",
        studentId: "",
        supervisorId: "",
        status: "In Progress",
      });

      setEditingId(null);

      fetchProjects();
    } catch (error) {
      console.error(error);
      alert("Unable to connect to CampusFlow backend.");
    }
  };

  // ==================================================
  // EDIT PROJECT
  // ==================================================

  const handleEdit = (project) => {
    setEditingId(project._id);

    setFormData({
      title: project.title,
      description: project.description,
      studentId: project.studentId,
      supervisorId: project.supervisorId,
      status: project.status,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==================================================
  // CANCEL PROJECT EDIT
  // ==================================================

  const handleCancel = () => {
    setEditingId(null);

    setFormData({
      title: "",
      description: "",
      studentId: "",
      supervisorId: "",
      status: "In Progress",
    });
  };

  // ==================================================
  // DELETE PROJECT
  // ==================================================

  const handleDelete = async (projectId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/projects/${projectId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Failed to delete project.");
        return;
      }

      alert("Project deleted successfully!");

      fetchProjects();
    } catch (error) {
      console.error(error);
      alert("Unable to connect to CampusFlow backend.");
    }
  };

  // ==================================================
  // TASK FORM INPUT
  // ==================================================

  const handleTaskChange = (event) => {
    setTaskFormData({
      ...taskFormData,
      [event.target.name]: event.target.value,
    });
  };

  // ==================================================
  // CREATE OR UPDATE TASK
  // ==================================================

  const handleTaskSubmit = async (event) => {
    event.preventDefault();

    try {
      const url = editingTaskId
        ? `http://localhost:5000/api/tasks/${editingTaskId}`
        : "http://localhost:5000/api/tasks";

      const method = editingTaskId ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(taskFormData),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Task operation failed.");
        return;
      }

      alert(
        editingTaskId
          ? "Task updated successfully!"
          : "Task created successfully!"
      );

      setTaskFormData({
        title: "",
        description: "",
        projectId: "",
        assignedTo: "",
        dueDate: "",
        status: "Not Started",
      });

      setEditingTaskId(null);

      fetchTasks();
    } catch (error) {
      console.error(error);
      alert("Unable to connect to CampusFlow backend.");
    }
  };

  // ==================================================
  // EDIT TASK
  // ==================================================

  const handleTaskEdit = (task) => {
    setEditingTaskId(task._id);

    setTaskFormData({
      title: task.title,
      description: task.description,
      projectId: task.projectId,
      assignedTo: task.assignedTo,
      dueDate: task.dueDate,
      status: task.status,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==================================================
  // CANCEL TASK EDIT
  // ==================================================

  const handleTaskCancel = () => {
    setEditingTaskId(null);

    setTaskFormData({
      title: "",
      description: "",
      projectId: "",
      assignedTo: "",
      dueDate: "",
      status: "Not Started",
    });
  };

  // ==================================================
  // DELETE TASK
  // ==================================================

  const handleTaskDelete = async (taskId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/tasks/${taskId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Failed to delete task.");
        return;
      }

      alert("Task deleted successfully!");

      fetchTasks();
    } catch (error) {
      console.error(error);
      alert("Unable to connect to CampusFlow backend.");
    }
  };

  // ==================================================
  // FEEDBACK FORM INPUT
  // ==================================================

  const handleFeedbackChange = (event) => {
    setFeedbackFormData({
      ...feedbackFormData,
      [event.target.name]: event.target.value,
    });
  };

  // ==================================================
  // CREATE OR UPDATE FEEDBACK
  // ==================================================

  const handleFeedbackSubmit = async (event) => {
    event.preventDefault();

    try {
      const url = editingFeedbackId
        ? `http://localhost:5000/api/feedback/${editingFeedbackId}`
        : "http://localhost:5000/api/feedback";

      const method = editingFeedbackId ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...feedbackFormData,
          rating: Number(feedbackFormData.rating),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Feedback operation failed.");
        return;
      }

      alert(
        editingFeedbackId
          ? "Feedback updated successfully!"
          : "Feedback created successfully!"
      );

      setFeedbackFormData({
        projectId: "",
        studentId: "",
        supervisorId: "",
        comment: "",
        rating: "5",
      });

      setEditingFeedbackId(null);

      fetchFeedback();
    } catch (error) {
      console.error(error);
      alert("Unable to connect to CampusFlow backend.");
    }
  };

  // ==================================================
  // EDIT FEEDBACK
  // ==================================================

  const handleFeedbackEdit = (item) => {
    setEditingFeedbackId(item._id);

    setFeedbackFormData({
      projectId: item.projectId,
      studentId: item.studentId,
      supervisorId: item.supervisorId,
      comment: item.comment,
      rating: String(item.rating),
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==================================================
  // CANCEL FEEDBACK EDIT
  // ==================================================

  const handleFeedbackCancel = () => {
    setEditingFeedbackId(null);

    setFeedbackFormData({
      projectId: "",
      studentId: "",
      supervisorId: "",
      comment: "",
      rating: "5",
    });
  };

  // ==================================================
  // DELETE FEEDBACK
  // ==================================================

  const handleFeedbackDelete = async (feedbackId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this feedback?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/feedback/${feedbackId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Failed to delete feedback.");
        return;
      }

      alert("Feedback deleted successfully!");

      fetchFeedback();
    } catch (error) {
      console.error(error);
      alert("Unable to connect to CampusFlow backend.");
    }
  };

  // ==================================================
  // SHOW LOGIN PAGE
  // ==================================================

  if (!loggedInUser) {
    return (
      <Login
        onLoginSuccess={(user) => {
          setLoggedInUser(user);
        }}
      />
    );
  }

  // ==================================================
  // MAIN CAMPUSFLOW PAGE
  // ==================================================

  return (
    <div>
      <h1>CampusFlow</h1>

      <p>Smart Academic Project Management System</p>

      <hr />

      {/* ==================================================
          LOGGED-IN USER
          ================================================== */}

      <h2>Welcome, {loggedInUser.name}</h2>

      <p>
        <strong>Email:</strong> {loggedInUser.email}
      </p>

      <p>
        <strong>Role:</strong> {loggedInUser.role}
      </p>

      <hr />

      {/* ==================================================
          PROJECT MANAGEMENT
          ================================================== */}

      <h2>
        {editingId ? "Edit Project" : "Create New Project"}
      </h2>

      <form onSubmit={handleSubmit}>
        <div>
          <label>Project Title</label>
          <br />

          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="Enter project title"
            required
          />
        </div>

        <br />

        <div>
          <label>Description</label>
          <br />

          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Enter project description"
            rows="4"
            required
          />
        </div>

        <br />

        <div>
          <label>Student ID</label>
          <br />

          <input
            type="text"
            name="studentId"
            value={formData.studentId}
            onChange={handleChange}
            placeholder="Enter student ID"
            required
          />
        </div>

        <br />

        <div>
          <label>Supervisor ID</label>
          <br />

          <input
            type="text"
            name="supervisorId"
            value={formData.supervisorId}
            onChange={handleChange}
            placeholder="Enter supervisor ID"
            required
          />
        </div>

        <br />

        <div>
          <label>Status</label>
          <br />

          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
          >
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <br />

        <button type="submit">
          {editingId ? "Update Project" : "Create Project"}
        </button>

        {editingId && (
          <button type="button" onClick={handleCancel}>
            Cancel
          </button>
        )}
      </form>

      <hr />

      <h2>Projects</h2>

      {loading && <p>Loading projects...</p>}

      {error && <p>{error}</p>}

      {!loading && !error && projects.length === 0 && (
        <p>No projects found.</p>
      )}

      {!loading &&
        !error &&
        projects.map((project) => (
          <div key={project._id}>
            <h3>{project.title}</h3>

            <p>{project.description}</p>

            <p>
              <strong>Status:</strong> {project.status}
            </p>

            <p>
              <strong>Student ID:</strong> {project.studentId}
            </p>

            <p>
              <strong>Supervisor ID:</strong>{" "}
              {project.supervisorId}
            </p>

            <button onClick={() => handleEdit(project)}>
              Edit
            </button>

            <button onClick={() => handleDelete(project._id)}>
              Delete
            </button>

            <hr />
          </div>
        ))}

      {/* ==================================================
          TASK MANAGEMENT
          ================================================== */}

      <h2>
        {editingTaskId ? "Edit Task" : "Create New Task"}
      </h2>

      <form onSubmit={handleTaskSubmit}>
        <div>
          <label>Task Title</label>
          <br />

          <input
            type="text"
            name="title"
            value={taskFormData.title}
            onChange={handleTaskChange}
            placeholder="Enter task title"
            required
          />
        </div>

        <br />

        <div>
          <label>Task Description</label>
          <br />

          <textarea
            name="description"
            value={taskFormData.description}
            onChange={handleTaskChange}
            placeholder="Enter task description"
            rows="4"
            required
          />
        </div>

        <br />

        <div>
          <label>Project ID</label>
          <br />

          <input
            type="text"
            name="projectId"
            value={taskFormData.projectId}
            onChange={handleTaskChange}
            placeholder="Enter project ID"
            required
          />
        </div>

        <br />

        <div>
          <label>Assigned To</label>
          <br />

          <input
            type="text"
            name="assignedTo"
            value={taskFormData.assignedTo}
            onChange={handleTaskChange}
            placeholder="Enter user ID"
            required
          />
        </div>

        <br />

        <div>
          <label>Due Date</label>
          <br />

          <input
            type="date"
            name="dueDate"
            value={taskFormData.dueDate}
            onChange={handleTaskChange}
            required
          />
        </div>

        <br />

        <div>
          <label>Status</label>
          <br />

          <select
            name="status"
            value={taskFormData.status}
            onChange={handleTaskChange}
          >
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <br />

        <button type="submit">
          {editingTaskId ? "Update Task" : "Create Task"}
        </button>

        {editingTaskId && (
          <button type="button" onClick={handleTaskCancel}>
            Cancel
          </button>
        )}
      </form>

      <hr />

      <h2>Tasks</h2>

      {taskLoading && <p>Loading tasks...</p>}

      {taskError && <p>{taskError}</p>}

      {!taskLoading && !taskError && tasks.length === 0 && (
        <p>No tasks found.</p>
      )}

      {!taskLoading &&
        !taskError &&
        tasks.map((task) => (
          <div key={task._id}>
            <h3>{task.title}</h3>

            <p>{task.description}</p>

            <p>
              <strong>Project ID:</strong> {task.projectId}
            </p>

            <p>
              <strong>Assigned To:</strong> {task.assignedTo}
            </p>

            <p>
              <strong>Due Date:</strong>{" "}
              {task.dueDate
                ? task.dueDate.split("-").reverse().join("-")
                : ""}
            </p>

            <p>
              <strong>Status:</strong> {task.status}
            </p>

            <button onClick={() => handleTaskEdit(task)}>
              Edit
            </button>

            <button onClick={() => handleTaskDelete(task._id)}>
              Delete
            </button>

            <hr />
          </div>
        ))}

      {/* ==================================================
          FEEDBACK MANAGEMENT
          ================================================== */}

      <h2>
        {editingFeedbackId
          ? "Edit Feedback"
          : "Create New Feedback"}
      </h2>

      <form onSubmit={handleFeedbackSubmit}>
        {/* Project ID */}

        <div>
          <label>Project ID</label>
          <br />

          <input
            type="text"
            name="projectId"
            value={feedbackFormData.projectId}
            onChange={handleFeedbackChange}
            placeholder="Enter project ID"
            required
          />
        </div>

        <br />

        {/* Student ID */}

        <div>
          <label>Student ID</label>
          <br />

          <input
            type="text"
            name="studentId"
            value={feedbackFormData.studentId}
            onChange={handleFeedbackChange}
            placeholder="Enter student ID"
            required
          />
        </div>

        <br />

        {/* Supervisor ID */}

        <div>
          <label>Supervisor ID</label>
          <br />

          <input
            type="text"
            name="supervisorId"
            value={feedbackFormData.supervisorId}
            onChange={handleFeedbackChange}
            placeholder="Enter supervisor ID"
            required
          />
        </div>

        <br />

        {/* Comment */}

        <div>
          <label>Comment</label>
          <br />

          <textarea
            name="comment"
            value={feedbackFormData.comment}
            onChange={handleFeedbackChange}
            placeholder="Enter feedback comment"
            rows="4"
            required
          />
        </div>

        <br />

        {/* Rating */}

        <div>
          <label>Rating</label>
          <br />

          <select
            name="rating"
            value={feedbackFormData.rating}
            onChange={handleFeedbackChange}
          >
            <option value="1">1 - Very Poor</option>
            <option value="2">2 - Poor</option>
            <option value="3">3 - Average</option>
            <option value="4">4 - Good</option>
            <option value="5">5 - Excellent</option>
          </select>
        </div>

        <br />

        {/* Submit */}

        <button type="submit">
          {editingFeedbackId
            ? "Update Feedback"
            : "Create Feedback"}
        </button>

        {/* Cancel */}

        {editingFeedbackId && (
          <button
            type="button"
            onClick={handleFeedbackCancel}
          >
            Cancel
          </button>
        )}
      </form>

      <hr />

      {/* ==================================================
          FEEDBACK LIST
          ================================================== */}

      <h2>Feedback</h2>

      {feedbackLoading && <p>Loading feedback...</p>}

      {feedbackError && <p>{feedbackError}</p>}

      {!feedbackLoading &&
        !feedbackError &&
        feedback.length === 0 && (
          <p>No feedback found.</p>
        )}

      {!feedbackLoading &&
        !feedbackError &&
        feedback.map((item) => (
          <div key={item._id}>
            <h3>Feedback</h3>

            <p>
              <strong>Project ID:</strong>{" "}
              {item.projectId}
            </p>

            <p>
              <strong>Student ID:</strong>{" "}
              {item.studentId}
            </p>

            <p>
              <strong>Supervisor ID:</strong>{" "}
              {item.supervisorId}
            </p>

            <p>
              <strong>Comment:</strong>{" "}
              {item.comment}
            </p>

            <p>
              <strong>Rating:</strong>{" "}
              {item.rating}/5
            </p>

            <button
              onClick={() => handleFeedbackEdit(item)}
            >
              Edit
            </button>

            <button
              onClick={() =>
                handleFeedbackDelete(item._id)
              }
            >
              Delete
            </button>

            <hr />
          </div>
        ))}
    </div>
  );
}

export default App;