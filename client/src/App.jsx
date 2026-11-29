import "./App.css";
import { useEffect, useRef, useState } from "react";
import Login from "./Login";
import Signup from "./Signup";

function App() {
  // ==================================================
  // AUTHENTICATION
  // ==================================================

  const [loggedInUser, setLoggedInUser] = useState(() => {
    const savedUser = localStorage.getItem("campusflowUser");

    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [showSignup, setShowSignup] = useState(false);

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
    comment: "",
    rating: "5"
});

const [editingFeedbackId, setEditingFeedbackId] = useState(null);

const [replyDrafts, setReplyDrafts] = useState({});
const [replySubmittingId, setReplySubmittingId] = useState(null);
const [replyError, setReplyError] = useState("");
const websocketRef = useRef(null);


  // ==================================================
// USER MANAGEMENT
// ==================================================

const [users, setUsers] = useState([]);
const [supervisors, setSupervisors] = useState([]);
const [userLoading, setUserLoading] = useState(true);
const [userError, setUserError] = useState("");

const [userFormData, setUserFormData] = useState({
  name: "",
  email: "",
  password: "",
  role: "Supervisor",
});






  // ==================================================
  // GET ALL TASKS
  // ==================================================


const fetchProjects = () => {
  const token = localStorage.getItem("campusflowToken");

  fetch("http://localhost:5000/api/projects", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Failed to fetch projects");
      }

      return response.json();
    })
    .then((data) => {
      setProjects(data);
      setLoading(false);
      setError("");
    })
    .catch((error) => {
      console.error(error);
      setError("Unable to connect to CampusFlow backend.");
      setLoading(false);
    });
};


  const fetchTasks = () => {
    fetch("http://localhost:5000/api/tasks",{
        headers: {
          Authorization: `Bearer ${localStorage.getItem("campusflowToken")}`,
        },
      })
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
    const token = localStorage.getItem("campusflowToken");

    const feedbackRequest = token
        ? fetch("http://localhost:5000/api/feedback", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
        : Promise.reject(
            new Error("Please log in to view feedback.")
        );

    feedbackRequest
        .then((response) => {
            if (!response.ok) {
                return response.json().then((data) => {
                    throw new Error(
                        data.message || "Failed to fetch feedback."
                    );
                });
            }

            return response.json();
        })
        .then((data) => {
            if (!Array.isArray(data)) {
                throw new Error(
                    "Invalid feedback response from server."
                );
            }

            setFeedback(data);
            setFeedbackError("");
        })
        .catch((error) => {
            console.error("Error fetching feedback:", error);
            setFeedback([]);
            setFeedbackError(
                error.message || "Unable to load feedback."
            );
        })
        .finally(() => {
            setFeedbackLoading(false);
        });
};

// ==================================================
// GET ALL USERS (ADMIN ONLY)
// ==================================================

const fetchUsers = () => {
  const token = localStorage.getItem("campusflowToken");

  fetch("http://localhost:5000/api/users", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Failed to fetch users");
      }

      return response.json();
    })
    .then((data) => {
      setUsers(data);
      setUserLoading(false);
      setUserError("");
    })
    .catch((error) => {
      console.error(error);
      setUserError("Unable to load users.");
      setUserLoading(false);
    });
};


// ==================================================
// GET ALL SUPERVISORS
// ==================================================

const fetchSupervisors = () => {
  const token = localStorage.getItem("campusflowToken");

  fetch("http://localhost:5000/api/supervisors", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Failed to fetch supervisors");
      }

      return response.json();
    })
    .then((data) => {
      setSupervisors(data);
    })
    .catch((error) => {
      console.error(error);
      console.error("Unable to load supervisors.");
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

    if (loggedInUser.role === "Admin") {
    fetchUsers();
}

if (
    loggedInUser.role === "Admin" ||
    loggedInUser.role === "Student"
) {
    fetchSupervisors();
}
  }
}, [loggedInUser]);

// ==================================================
// WEBSOCKET CONNECTION
// ==================================================

useEffect(() => {
    if (!loggedInUser) return;

    const token = localStorage.getItem("campusflowToken");

    if (!token) {
        console.error("WebSocket: Authentication token not found.");
        return;
    }

    const ws = new WebSocket("ws://localhost:5000/ws");

    websocketRef.current = ws;

    ws.onopen = () => {
        console.log("WebSocket connected. Authenticating...");

        ws.send(JSON.stringify({
            type: "authenticate",
            token: token
        }));
    };

    ws.onmessage = (event) => {
    console.log("WebSocket server message:", event.data);

    try {
        const message = JSON.parse(event.data);

        // Confirm successful authentication
        if (message.type === "connection") {
            ws.isAuthenticated = true;

            console.log(
                "WebSocket authenticated:",
                message.user?.name,
                message.user?.role
            );

            return;
        }

        // Process real-time data notifications
        if (message.type !== "data_change") {
            return;
        }

        switch (message.entity) {
            case "projects":
                fetchProjects();
                fetchTasks();
                fetchFeedback();
                break;

            case "tasks":
                fetchTasks();
                break;

            case "feedback":
                fetchFeedback();
                break;

            default:
                console.warn("Unknown WebSocket event:", message);
        }

    } catch (error) {
        console.error(
            "Error processing WebSocket message:",
            error
        );
    }
};

    ws.onerror = (error) => {
        console.error("CampusFlow WebSocket error:", error);
    };

    ws.onclose = (event) => {
        console.log(
            "CampusFlow WebSocket disconnected:",
            event.code,
            event.reason
        );

        if (websocketRef.current === ws) {
            websocketRef.current = null;
        }
    };

    return () => {
        ws.close(1000, "User logged out or component unmounted.");

        if (websocketRef.current === ws) {
            websocketRef.current = null;
        }
    };

}, [loggedInUser]);

// ==================================================
// SEND REAL-TIME DATA CHANGE NOTIFICATION
// ==================================================

const broadcastDataChange = (entity, action) => {
    const ws = websocketRef.current;

    if (
        !ws ||
        ws.readyState !== WebSocket.OPEN ||
        !ws.isAuthenticated
    ) {
        console.warn(
            "WebSocket notification not sent. Connection is not authenticated."
        );
        return;
    }

    const notification = {
        type: "data_change",
        entity,
        action,
        changedBy: loggedInUser?.name || "Unknown",
        timestamp: new Date().toISOString()
    };

    ws.send(JSON.stringify(notification));

    console.log("WebSocket notification sent:", notification);
};

// ==================================================
// USER FORM INPUT
// ==================================================

const handleUserChange = (event) => {
  setUserFormData({
    ...userFormData,
    [event.target.name]: event.target.value,
  });
};


 // ==================================================
 // CREATE SUPERVISOR ACCOUNT
 // ==================================================

 const handleUserSubmit = async (event) => {
   event.preventDefault();

   try {
     const token = localStorage.getItem("campusflowToken");

     const response = await fetch("http://localhost:5000/api/users", {
       method: "POST",
       headers: {
         "Content-Type": "application/json",
         Authorization: `Bearer ${token}`,
       },
       body: JSON.stringify(userFormData),
     });

     const data = await response.json();

     if (!response.ok) {
       alert(data.message || "Failed to create Supervisor account.");
       return;
     }

     alert("Supervisor account created successfully!");

     setUserFormData({
       name: "",
       email: "",
       password: "",
       role: "Supervisor",
     });

     fetchUsers();

   } catch (error) {
     console.error(error);
     alert("Unable to connect to CampusFlow backend.");
   }
 };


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
        const token = localStorage.getItem("campusflowToken");

        const url = editingId
            ? `http://localhost:5000/api/projects/${editingId}`
            : "http://localhost:5000/api/projects";

        const method = editingId ? "PUT" : "POST";

        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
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

        broadcastDataChange(
            "projects",
            editingId ? "updated" : "created"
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
    const token = localStorage.getItem("campusflowToken");

    const response = await fetch(
      `http://localhost:5000/api/projects/${projectId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Failed to delete project.");
      return;
    }

    alert("Project deleted successfully!");

    broadcastDataChange("projects", "deleted");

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
    const { name, value } = event.target;

    if (name === "projectId") {
        const selectedProject = projects.find(
            (project) => project._id === value
        );

        setTaskFormData((previousData) => ({
            ...previousData,
            projectId: value,
            assignedTo: selectedProject
                ? selectedProject.studentId
                : "",
        }));

        return;
    }

    setTaskFormData((previousData) => ({
        ...previousData,
        [name]: value,
    }));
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
          Authorization: `Bearer ${localStorage.getItem("campusflowToken")}`,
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

      broadcastDataChange(
    "tasks",
    editingTaskId ? "updated" : "created"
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
          headers: {
          Authorization: `Bearer ${localStorage.getItem("campusflowToken")}`,
        },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Failed to delete task.");
        return;
      }

      alert("Task deleted successfully!");

      broadcastDataChange("tasks", "deleted");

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
          const { name, value } = event.target;

          setFeedbackFormData((previousData) => ({
              ...previousData,
              [name]: value
          }));
      };

      const handleFeedbackReply = async (feedbackId) => {
    const comment = (replyDrafts[feedbackId] || "").trim();

    if (!comment) {
        setReplyError("Please enter a reply before submitting.");
        return;
    }

    const token = localStorage.getItem("campusflowToken");

    if (!token) {
        setReplyError("Please log in again to continue.");
        return;
    }

    setReplySubmittingId(feedbackId);
    setReplyError("");

    try {
        const response = await fetch(
            `http://localhost:5000/api/feedback/${feedbackId}/replies`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ comment })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Failed to submit reply."
            );
        }

        broadcastDataChange("feedback", "replied");

        setReplyDrafts((previousDrafts) => ({
            ...previousDrafts,
            [feedbackId]: ""
        }));

        await fetchFeedback();

        setReplyError("");

    } catch (error) {
        console.error("Error submitting feedback reply:", error);
        setReplyError(error.message || "Unable to submit reply.");

    } finally {
        setReplySubmittingId(null);
    }
};

const handleReplyDraftChange = (feedbackId, value) => {
    setReplyDrafts((previousDrafts) => ({
        ...previousDrafts,
        [feedbackId]: value
    }));
};

  // ==================================================
  // CREATE OR UPDATE FEEDBACK
  // ==================================================
const handleFeedbackSubmit = async (event) => {
    event.preventDefault();

    const token = localStorage.getItem("campusflowToken");

    if (!token) {
        alert("Please log in again to continue.");
        return;
    }

    try {
        const isEditing = Boolean(editingFeedbackId);

        const url = isEditing
            ? `http://localhost:5000/api/feedback/${editingFeedbackId}`
            : "http://localhost:5000/api/feedback";

        const payload = isEditing
            ? {
                comment: feedbackFormData.comment,
                rating: Number(feedbackFormData.rating)
            }
            : {
                projectId: feedbackFormData.projectId,
                comment: feedbackFormData.comment,
                rating: Number(feedbackFormData.rating)
            };

        const response = await fetch(url, {
            method: isEditing ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Feedback operation failed.");
            return;
        }

        alert(
            isEditing
                ? "Feedback updated successfully!"
                : "Feedback created successfully!"
        );

        broadcastDataChange(
    "feedback",
    isEditing ? "updated" : "created"
);

        setFeedbackFormData({
            projectId: "",
            comment: "",
            rating: "5"
        });

        setEditingFeedbackId(null);

        await fetchFeedback();

    } catch (error) {
        console.error("Error submitting feedback:", error);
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
        comment: item.comment,
        rating: String(item.rating)
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
};

  // ==================================================
  // CANCEL FEEDBACK EDIT
  // ==================================================
const handleFeedbackCancel = () => {
    setEditingFeedbackId(null);

    setFeedbackFormData({
        projectId: "",
        comment: "",
        rating: "5"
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

    const token = localStorage.getItem("campusflowToken");

    if (!token) {
        alert("Please log in again to continue.");
        return;
    }

    try {
        const response = await fetch(
            `http://localhost:5000/api/feedback/${feedbackId}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Failed to delete feedback.");
            return;
        }

        alert("Feedback deleted successfully!");

        broadcastDataChange("feedback", "deleted");

        await fetchFeedback();

    } catch (error) {
        console.error("Error deleting feedback:", error);
        alert("Unable to connect to CampusFlow backend.");
    }
};

  // ==================================================
  // REDESIGNED CAMPUSFLOW INTERFACE
  // ==================================================

  const [activePage, setActivePage] = useState("dashboard");

if (!loggedInUser) {
  if (showSignup) {
    return (
      <Signup
        onBackToLogin={() => setShowSignup(false)}
      />
    );
  }

  return (
    <Login
      onLoginSuccess={(user) => {
        setLoggedInUser(user);
      }}
      onShowSignup={() => setShowSignup(true)}
    />
  );
}

  const pageTitles = {
    dashboard: "Dashboard",
    projects: "Projects",
    tasks: "Tasks",
    feedback: "Feedback",
    users: "User Management",
  };

  const completedProjects = projects.filter((project) => project.status === "Completed").length;
  const inProgressProjects = projects.filter((project) => project.status === "In Progress").length;
  const completedTasks = tasks.filter((task) => task.status === "Completed").length;
  const pendingTasks = tasks.filter((task) => task.status !== "Completed").length;

  const logout = () => {
    localStorage.removeItem("campusflowUser");
    localStorage.removeItem("campusflowToken");

    setActivePage("dashboard");
    setShowSignup(false);
    setLoggedInUser(null);
};

  const statusClass = (status) => {
    if (status === "Completed") return "cf-status cf-status-completed";
    if (status === "In Progress") return "cf-status cf-status-progress";
    if (status === "Not Started") return "cf-status cf-status-pending";
    return "cf-status";
  };

  const initials = (name) => (name || "U").split(" ").filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");

  const renderDashboard = () => (
    <div className="cf-page-content">
      <div className="cf-welcome-panel">
        <div>
          <span className="cf-eyebrow">ACADEMIC PROJECT WORKSPACE</span>
          <h2>Welcome back, {loggedInUser.name}!</h2>
          <p>Here's an overview of your academic projects and tasks.</p>
        </div>
        <div className="cf-welcome-icon" aria-hidden="true">
  <svg
    viewBox="0 0 48 48"
    width="58"
    height="58"
    fill="none"
  >
    <rect
      x="9" y="6" width="30" height="25" rx="3"
      stroke="currentColor" strokeWidth="2.5"
    />
    <path
      d="M5 36h38l-3 5H8z"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M20 36h8"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  </svg>
</div>
      </div>

      <div className="cf-stat-grid">
        <div className="cf-stat-card"><div className="cf-stat-top"><span>Total Projects</span><span className="cf-stat-icon cf-purple">▣</span></div><strong>{loading ? "—" : projects.length}</strong><small>Projects in workspace</small></div>
        <div className="cf-stat-card"><div className="cf-stat-top"><span>In Progress</span><span className="cf-stat-icon cf-blue">◷</span></div><strong>{loading ? "—" : inProgressProjects}</strong><small>Projects underway</small></div>
        <div className="cf-stat-card"><div className="cf-stat-top"><span>Completed Projects</span><span className="cf-stat-icon cf-green">✓</span></div><strong>{loading ? "—" : completedProjects}</strong><small>Successfully completed</small></div>
        <div className="cf-stat-card"><div className="cf-stat-top"><span>Pending Tasks</span><span className="cf-stat-icon cf-orange">☰</span></div><strong>{taskLoading ? "—" : pendingTasks}</strong><small>{taskLoading ? "Loading tasks" : `${completedTasks} completed`}</small></div>
      </div>

      <div className="cf-dashboard-grid">
        <section className="cf-panel cf-panel-large">
          <div className="cf-panel-heading"><div><h3>Recent Projects</h3><p>Your latest academic projects</p></div><button className="cf-text-button" onClick={() => setActivePage("projects")}>View all →</button></div>
          {loading ? <div className="cf-empty">Loading projects…</div> : error ? <div className="cf-message cf-error">{error}</div> : projects.length === 0 ? <div className="cf-empty"><div className="cf-empty-icon">▣</div><strong>No projects yet</strong><p>Create your first project to get started.</p><button className="cf-button cf-button-primary" onClick={() => setActivePage("projects")}>Go to Projects</button></div> : (
            <div className="cf-list-table"><div className="cf-table-head"><span>Project</span><span>Student</span><span>Status</span></div>
              {projects.slice(0, 5).map((project) => <div className="cf-table-row" key={project._id}><div className="cf-project-name"><span className="cf-project-dot">●</span><div><strong>{project.title}</strong><small>{project.description || "No description"}</small></div></div><span>{project.studentId}</span><span><span className={statusClass(project.status)}>{project.status}</span></span></div>)}
            </div>
          )}
        </section>
        <section className="cf-panel">
          <div className="cf-panel-heading"><div><h3>Task Overview</h3><p>Current task progress</p></div><button className="cf-text-button" onClick={() => setActivePage("tasks")}>View tasks →</button></div>
          {taskLoading ? <div className="cf-empty">Loading tasks…</div> : taskError ? <div className="cf-message cf-error">{taskError}</div> : tasks.length === 0 ? <div className="cf-empty"><div className="cf-empty-icon">☰</div><strong>No tasks yet</strong><p>Tasks will appear here when created.</p></div> : <div className="cf-task-overview"><div className="cf-progress-summary"><strong>{completedTasks} <span>of {tasks.length}</span></strong><small>Tasks completed</small></div><div className="cf-progress-track"><div className="cf-progress-fill" style={{ width: `${tasks.length ? (completedTasks / tasks.length) * 100 : 0}%` }} /></div><div className="cf-progress-legend"><span><i className="cf-legend-complete"/> Completed <strong>{completedTasks}</strong></span><span><i className="cf-legend-pending"/> Remaining <strong>{pendingTasks}</strong></span></div>{tasks.slice(0, 4).map(task => <div className="cf-mini-task" key={task._id}><div><strong>{task.title}</strong><small>{task.dueDate ? `Due ${task.dueDate.split("-").reverse().join("-")}` : "No due date"}</small></div><span className={statusClass(task.status)}>{task.status}</span></div>)}</div>}
        </section>
      </div>
      <section className="cf-panel cf-quick-panel"><div className="cf-panel-heading"><div><h3>Quick Access</h3><p>Go directly to a workspace section</p></div></div><div className="cf-quick-actions"><button onClick={() => setActivePage("projects")}><span>▣</span><div><strong>Manage Projects</strong><small>Create and update projects</small></div><b>→</b></button><button onClick={() => setActivePage("tasks")}><span>☰</span><div><strong>Manage Tasks</strong><small>Track tasks and deadlines</small></div><b>→</b></button><button onClick={() => setActivePage("feedback")}><span>✧</span><div><strong>Manage Feedback</strong><small>Review feedback and ratings</small></div><b>→</b></button></div></section>
    </div>
  );

 const renderProjects = () => (
    <div className="cf-page-content">

        {(loggedInUser.role === "Admin" ||
          loggedInUser.role === "Student" ||
          editingId) && (

<section className="cf-panel cf-form-panel">
  <div className="cf-panel-heading">
    <div>
      <h3>{editingId ? "Edit Project" : "Create New Project"}</h3>
      <p>
        {editingId
          ? "Update the details of this project."
          : "Add a new academic project to your workspace."}
      </p>
    </div>
  </div>

  <form className="cf-form" onSubmit={handleSubmit}>
    <div className="cf-form-grid">

      <div className="cf-form-group">
        <label htmlFor="project-title">Project Title</label>
        <input
          id="project-title"
          name="title"
          value={formData.title}
          onChange={handleChange}
          placeholder="Enter project title"
          required
        />
      </div>

      <div className="cf-form-group">
        <label htmlFor="project-status">Status</label>
        <select
          id="project-status"
          name="status"
          value={formData.status}
          onChange={handleChange}
        >
          <option value="Not Started">Not Started</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      <div className="cf-form-group cf-full-width">
        <label htmlFor="project-description">Description</label>
        <textarea
          id="project-description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Describe the project"
          rows="3"
          required
        />
      </div>

      <div className="cf-form-group">
        <label htmlFor="project-student">Student ID</label>
        <input
          id="project-student"
          name="studentId"
          value={formData.studentId}
          onChange={handleChange}
          placeholder="Enter student ID"
          required
        />
      </div>

      <div className="cf-form-group">
        <label htmlFor="project-supervisor">
          Assign Supervisor
        </label>

        {loggedInUser.role === "Admin" ||
        loggedInUser.role === "Student" ? (
          <select
            id="project-supervisor"
            name="supervisorId"
            value={formData.supervisorId}
            onChange={handleChange}
            required
          >
            <option value="">Select a Supervisor</option>

            {supervisors.map((supervisor) => (
              <option
                key={supervisor._id}
                value={supervisor._id}
              >
                {supervisor.name} ({supervisor.email})
              </option>
            ))}
          </select>
        ) : (
          <input
            id="project-supervisor"
            name="supervisorId"
            value={formData.supervisorId}
            onChange={handleChange}
            placeholder="Supervisor ID"
            required
          />
        )}
      </div>

    </div>

    <div className="cf-form-actions">
      <button
        className="cf-button cf-button-primary"
        type="submit"
      >
        {editingId ? "Update Project" : "+ Create Project"}
      </button>

      {editingId && (
        <button
          className="cf-button cf-button-secondary"
          type="button"
          onClick={handleCancel}
        >
          Cancel
        </button>
      )}
    </div>
  </form>
</section>

          )}

      <section className="cf-panel"><div className="cf-panel-heading"><div><h3>All Projects <span className="cf-count">{projects.length}</span></h3><p>View and manage your project records.</p></div></div>{loading ? <div className="cf-empty">Loading projects…</div> : error ? <div className="cf-message cf-error">{error}</div> : projects.length === 0 ? <div className="cf-empty"><div className="cf-empty-icon">▣</div><strong>No projects found</strong><p>Your created projects will appear here.</p></div> : <div className="cf-list-table"><div className="cf-table-head cf-project-table-head"><span>Project</span><span>Student ID</span><span>Supervisor ID</span><span>Status</span><span>Actions</span></div>{projects.map(project => <div className="cf-table-row cf-project-table-row" key={project._id}><div className="cf-project-name"><span className="cf-project-dot">●</span><div><strong>{project.title}</strong><small>{project.description}</small></div></div><span>{project.studentId}</span><span>{project.supervisorId}</span><span><span className={statusClass(project.status)}>{project.status}</span></span><div className="cf-row-actions"><button className="cf-button cf-button-secondary cf-button-small" onClick={() => handleEdit(project)}>Edit</button><button className="cf-button cf-button-danger cf-button-small" onClick={() => handleDelete(project._id)}>Delete</button></div></div>)}</div>}</section>
    </div>
  );

  
const renderTasks = () => (
    <div className="cf-page-content">

        {/* CREATE / EDIT TASK FORM */}
        <section className="cf-panel cf-form-panel">

            <div className="cf-panel-heading">
                <div>
                    <h3>
                        {editingTaskId ? "Edit Task" : "Create New Task"}
                    </h3>
                    <p>
                        {editingTaskId
                            ? "Update task details."
                            : "Create and assign a task."}
                    </p>
                </div>
            </div>

            <form
                className="cf-form"
                onSubmit={handleTaskSubmit}
            >
                <div className="cf-form-grid">

                    {/* TASK TITLE */}
                    <div className="cf-form-group">
                        <label htmlFor="task-title">Task Title</label>
                        <input
                            id="task-title"
                            name="title"
                            value={taskFormData.title}
                            onChange={handleTaskChange}
                            placeholder="Enter task title"
                            required
                        />
                    </div>

                    {/* TASK STATUS */}
                    <div className="cf-form-group">
                        <label htmlFor="task-status">Status</label>
                        <select
                            id="task-status"
                            name="status"
                            value={taskFormData.status}
                            onChange={handleTaskChange}
                        >
                            <option value="Not Started">Not Started</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                        </select>
                    </div>

                    {/* TASK DESCRIPTION */}
                    <div className="cf-form-group cf-full-width">
                        <label htmlFor="task-description">
                            Description
                        </label>
                        <textarea
                            id="task-description"
                            name="description"
                            value={taskFormData.description}
                            onChange={handleTaskChange}
                            placeholder="Enter task description"
                            rows="3"
                            required
                        />
                    </div>

                    {/* SELECT PROJECT */}
                    <div className="cf-form-group">
                        <label htmlFor="task-project">
                            Select Project
                        </label>

                        <select
                            id="task-project"
                            name="projectId"
                            value={taskFormData.projectId}
                            onChange={handleTaskChange}
                            required
                        >
                            <option value="">
                                Select a project
                            </option>

                            {projects.map((project) => (
                                <option
                                    key={project._id}
                                    value={project._id}
                                >
                                    {project.title}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* AUTOMATIC STUDENT ID */}
                    <div className="cf-form-group">
                        <label htmlFor="task-assigned">
                            Assigned Student
                        </label>

                        <input
                            id="task-assigned"
                            value={
                                projects.find(
                                    (project) =>
                                        project._id === taskFormData.projectId
                                )?.studentId || ""
                            }
                            placeholder="Automatically populated"
                            readOnly
                        />
                    </div>

                    {/* AUTOMATIC SUPERVISOR ID */}
                    <div className="cf-form-group">
                        <label htmlFor="task-supervisor">
                            Supervisor ID
                        </label>

                        <input
                            id="task-supervisor"
                            value={
                                projects.find(
                                    (project) =>
                                        project._id === taskFormData.projectId
                                )?.supervisorId || ""
                            }
                            placeholder="Automatically populated"
                            readOnly
                        />
                    </div>

                    {/* DUE DATE */}
                    <div className="cf-form-group">
                        <label htmlFor="task-due-date">
                            Due Date
                        </label>

                        <input
                            id="task-due-date"
                            type="date"
                            name="dueDate"
                            value={taskFormData.dueDate}
                            onChange={handleTaskChange}
                            required
                        />
                    </div>

                </div>

                {/* FORM BUTTONS */}
                <div className="cf-form-actions">
                    <button
                        className="cf-button cf-button-primary"
                        type="submit"
                    >
                        {editingTaskId
                            ? "Update Task"
                            : "+ Create Task"}
                    </button>

                    {editingTaskId && (
                        <button
                            className="cf-button cf-button-secondary"
                            type="button"
                            onClick={handleTaskCancel}
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </form>
        </section>

        {/* TASK RECORDS */}
        <section className="cf-panel">

            <div className="cf-panel-heading">
                <div>
                    <h3>
                        All Tasks
                        <span className="cf-count">{tasks.length}</span>
                    </h3>
                    <p>Track assignments, progress and deadlines.</p>
                </div>
            </div>

            {taskLoading ? (
                <div className="cf-empty">Loading tasks…</div>
            ) : taskError ? (
                <div className="cf-message cf-error">
                    {taskError}
                </div>
            ) : tasks.length === 0 ? (
                <div className="cf-empty">
                    <div className="cf-empty-icon">☰</div>
                    <strong>No tasks found</strong>
                    <p>Tasks will appear here once created.</p>
                </div>
            ) : (
                <div className="cf-list-table">

                    <div className="cf-table-head cf-task-table-head">
                        <span>Task</span>
                        <span>Project ID</span>
                        <span>Assigned To</span>
                        <span>Due Date</span>
                        <span>Status</span>
                        <span>Actions</span>
                    </div>

                    {tasks.map((task) => (
                        <div
                            className="cf-table-row cf-task-table-row"
                            key={task._id}
                        >
                            <div className="cf-project-name">
                                <div>
                                    <strong>{task.title}</strong>
                                    <small>{task.description}</small>
                                </div>
                            </div>

                            <span>{task.projectId}</span>
                            <span>{task.assignedTo}</span>

                            <span>
                                {task.dueDate
                                    ? task.dueDate.split("-").reverse().join("-")
                                    : "—"}
                            </span>

                            <span>
                                <span className={statusClass(task.status)}>
                                    {task.status}
                                </span>
                            </span>

                            <div className="cf-row-actions">
                                <button
                                    className="cf-button cf-button-secondary cf-button-small"
                                    onClick={() => handleTaskEdit(task)}
                                >
                                    Edit
                                </button>

                                <button
                                    className="cf-button cf-button-danger cf-button-small"
                                    onClick={() => handleTaskDelete(task._id)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}

                </div>
            )}

        </section>
    </div>
);


  const renderFeedback = () => {
    const userRole = loggedInUser?.role;

    const canCreateFeedback =
        ["Admin", "Supervisor"].includes(userRole);

    const editingItem = feedback.find(
        (item) => item._id === editingFeedbackId
    );

    const isFeedbackOwner = (item) => {
        const currentUserIds = [
            loggedInUser?.userId,
            loggedInUser?._id,
            loggedInUser?.id
        ].filter(Boolean);

        return currentUserIds.includes(item.createdBy);
    };

    const canReplyToFeedback = (item) => {
        if (
            userRole === "Student" &&
            ["Supervisor", "Admin"].includes(item.createdByRole)
        ) {
            return true;
        }

        if (
            userRole === "Admin" &&
            item.createdByRole === "Supervisor"
        ) {
            return true;
        }

        return false;
    };

    return (
        <div className="cf-page-content">

            {/* CREATE OR EDIT FEEDBACK */}
            {canCreateFeedback && (
                <section className="cf-panel cf-form-panel">

                    <div className="cf-panel-heading">
                        <div>
                            <h3>
                                {editingFeedbackId
                                    ? "Edit Feedback"
                                    : "Create New Feedback"}
                            </h3>

                            <p>
                                {editingFeedbackId
                                    ? "Update your feedback details."
                                    : "Provide feedback for an academic project."}
                            </p>
                        </div>
                    </div>

                    <form
                        className="cf-form"
                        onSubmit={handleFeedbackSubmit}
                    >
                        <div className="cf-form-grid">

                            <div className="cf-form-group cf-full-width">
                                <label htmlFor="feedback-project">
                                    Select Project
                                </label>

                                <select
                                    id="feedback-project"
                                    name="projectId"
                                    value={feedbackFormData.projectId}
                                    onChange={handleFeedbackChange}
                                    required
                                    disabled={Boolean(editingFeedbackId)}
                                >
                                    <option value="">
                                        Select a project
                                    </option>

                                    {editingItem &&
                                        !projects.some(
                                            (project) =>
                                                project._id === editingItem.projectId
                                        ) && (
                                            <option value={editingItem.projectId}>
                                                {editingItem.projectId}
                                            </option>
                                        )}

                                    {projects.map((project) => (
                                        <option
                                            key={project._id}
                                            value={project._id}
                                        >
                                            {project.title || project.name || project._id}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="cf-form-group">
                                <label htmlFor="feedback-rating">
                                    Rating
                                </label>

                                <select
                                    id="feedback-rating"
                                    name="rating"
                                    value={feedbackFormData.rating}
                                    onChange={handleFeedbackChange}
                                    required
                                >
                                    <option value="1">1 - Very Poor</option>
                                    <option value="2">2 - Poor</option>
                                    <option value="3">3 - Average</option>
                                    <option value="4">4 - Good</option>
                                    <option value="5">5 - Excellent</option>
                                </select>
                            </div>

                            <div className="cf-form-group cf-full-width">
                                <label htmlFor="feedback-comment">
                                    Feedback Comment
                                </label>

                                <textarea
                                    id="feedback-comment"
                                    name="comment"
                                    value={feedbackFormData.comment}
                                    onChange={handleFeedbackChange}
                                    placeholder="Enter your feedback..."
                                    rows="4"
                                    required
                                />
                            </div>

                        </div>

                        <div className="cf-form-actions">

                            <button
                                className="cf-button cf-button-primary"
                                type="submit"
                            >
                                {editingFeedbackId
                                    ? "Update Feedback"
                                    : "+ Submit Feedback"}
                            </button>

                            {editingFeedbackId && (
                                <button
                                    className="cf-button cf-button-secondary"
                                    type="button"
                                    onClick={handleFeedbackCancel}
                                >
                                    Cancel
                                </button>
                            )}

                        </div>
                    </form>
                </section>
            )}

            {/* FEEDBACK RECORDS */}
            <section className="cf-panel">

                <div className="cf-panel-heading">
                    <div>
                        <h3>
                            Feedback Records{" "}
                            <span className="cf-count">
                                {feedback.length}
                            </span>
                        </h3>

                        <p>
                            Review project feedback and conversations.
                        </p>
                    </div>
                </div>

                {feedbackLoading ? (
                    <div className="cf-empty">
                        Loading feedback...
                    </div>

                ) : feedbackError ? (
                    <div className="cf-message cf-error">
                        {feedbackError}
                    </div>

                ) : feedback.length === 0 ? (
                    <div className="cf-empty">
                        <div className="cf-empty-icon">✧</div>
                        <strong>No feedback found</strong>
                        <p>Feedback records will appear here.</p>
                    </div>

                ) : (

                    <div className="cf-feedback-grid">

                        {feedback.map((item) => {

                            const project = projects.find(
                                (project) =>
                                    project._id === item.projectId
                            );

                            const canManage =
                                canCreateFeedback &&
                                isFeedbackOwner(item);

                            const canReply =
                                canReplyToFeedback(item);

                            const replies = Array.isArray(item.replies)
                                ? item.replies
                                : [];

                            return (

                                <article
                                    className="cf-feedback-card"
                                    key={item._id}
                                >

                                    {/* FEEDBACK INFORMATION */}
                                    <div className="cf-feedback-card-top">

                                        <div>
                                            <span className="cf-feedback-label">
                                                PROJECT
                                            </span>

                                            <strong>
                                                {project?.title ||
                                                    item.projectId}
                                            </strong>
                                        </div>

                                        <div className="cf-rating">
                                            ★ {item.rating}/5
                                        </div>

                                    </div>

                                    <p className="cf-feedback-comment">
                                        {item.comment}
                                    </p>

                                    <div className="cf-feedback-meta">

                                        <span>
                                            Student: {item.studentId || "N/A"}
                                        </span>

                                        <span>
                                            Supervisor: {item.supervisorId || "N/A"}
                                        </span>

                                        <span>
                                            Feedback by: {item.createdByRole || "Unknown"}
                                        </span>

                                    </div>

                                    {/* EDIT AND DELETE */}
                                    {canManage && (
                                        <div className="cf-row-actions">

                                            <button
                                                className="cf-button cf-button-secondary cf-button-small"
                                                type="button"
                                                onClick={() =>
                                                    handleFeedbackEdit(item)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="cf-button cf-button-danger cf-button-small"
                                                type="button"
                                                onClick={() =>
                                                    handleFeedbackDelete(item._id)
                                                }
                                            >
                                                Delete
                                            </button>

                                        </div>
                                    )}

                                    {/* REPLY CONVERSATION */}
                                    <div className="cf-feedback-conversation">

                                        <h4>
                                            Feedback Conversation ({replies.length})
                                        </h4>

                                        {replies.length === 0 ? (
                                            <p>
                                                No replies yet.
                                            </p>
                                        ) : (

                                            replies.map((reply, index) => (

                                                <div
                                                    className="cf-feedback-reply"
                                                    key={reply._id || index}
                                                >

                                                    <div className="cf-feedback-reply-header">

                                                        <strong>
                                                             {reply.userName || "User"} · {reply.userRole || "Member"}
                                                        </strong>

                                                    </div>

                                                    <p>
                                                        {reply.comment}
                                                    </p>

                                                    <small>
                                                       {reply.createdAt
                                                      ? (() => {
                                                          const date = new Date(reply.createdAt);

                                                          const day = String(date.getDate()).padStart(2, "0");
                                                          const month = String(date.getMonth() + 1).padStart(2, "0");
                                                          const year = date.getFullYear();

                                                          const time = date.toLocaleTimeString("en-US", {
                                                              hour: "numeric",
                                                              minute: "2-digit",
                                                              hour12: true
                                                          });

                                                          return `${day}.${month}.${year}, ${time}`;
                                                      })()
                                                      : ""}
                                                    </small>

                                                </div>  

                                            ))

                                        )}

                                        {/* STUDENT AND ADMIN REPLY FORM */}
                                        {canReply && (

                                            <div className="cf-feedback-reply-form">

                                                <label>
                                                    Write a Reply
                                                </label>

                                                <textarea
                                                    rows="3"
                                                    value={
                                                        replyDrafts[item._id] || ""
                                                    }
                                                    onChange={(event) =>
                                                        handleReplyDraftChange(
                                                            item._id,
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder="Write your reply..."
                                                />

                                                {replyError && (
                                                    <div className="cf-message cf-error">
                                                        {replyError}
                                                    </div>
                                                )}

                                                <button
                                                    className="cf-button cf-button-primary cf-button-small"
                                                    type="button"
                                                    disabled={
                                                        replySubmittingId === item._id
                                                    }
                                                    onClick={() =>
                                                        handleFeedbackReply(item._id)
                                                    }
                                                >
                                                    {replySubmittingId === item._id
                                                        ? "Sending..."
                                                        : "Send Reply"}
                                                </button>

                                            </div>

                                        )}

                                    </div>

                                </article>

                            );

                        })}

                    </div>

                )}

            </section>

        </div>
    );
};

  // ==================================================
  // USER MANAGEMENT PAGE
  // ==================================================

  const renderUsers = () => (
    <div className="cf-page-content">

      <section className="cf-panel cf-form-panel">

        <div className="cf-panel-heading">
          <div>
            <h3>Create Supervisor Account</h3>
            <p>Add a new supervisor to CampusFlow.</p>
          </div>
        </div>

        <form className="cf-form" onSubmit={handleUserSubmit}>

          <div className="cf-form-grid">

            <div className="cf-form-group">
              <label htmlFor="user-name">Full Name</label>
              <input
                id="user-name"
                name="name"
                value={userFormData.name}
                onChange={handleUserChange}
                placeholder="Enter supervisor name"
                required
              />
            </div>

            <div className="cf-form-group">
              <label htmlFor="user-email">Email Address</label>
              <input
                id="user-email"
                type="email"
                name="email"
                value={userFormData.email}
                onChange={handleUserChange}
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="cf-form-group">
              <label htmlFor="user-password">Password</label>
              <input
                id="user-password"
                type="password"
                name="password"
                value={userFormData.password}
                onChange={handleUserChange}
                placeholder="Enter password"
                required
              />
            </div>

            <div className="cf-form-group">
              <label htmlFor="user-role">Role</label>
              <input
                id="user-role"
                value="Supervisor"
                readOnly
              />
            </div>

          </div>

          <div className="cf-form-actions">
            <button
              className="cf-button cf-button-primary"
              type="submit"
            >
              + Create Supervisor
            </button>
          </div>

        </form>

      </section>

      <section className="cf-panel">

        <div className="cf-panel-heading">
          <div>
            <h3>
              Registered Users
              <span className="cf-count">{users.length}</span>
            </h3>
            <p>View all registered CampusFlow users.</p>
          </div>
        </div>

        {userLoading ? (
          <div className="cf-empty">Loading users...</div>
        ) : userError ? (
          <div className="cf-message cf-error">{userError}</div>
        ) : users.length === 0 ? (
          <div className="cf-empty">
            <strong>No users found</strong>
            <p>Registered users will appear here.</p>
          </div>
        ) : (
          <div className="cf-list-table">

            <div className="cf-table-head">
              <span>Name</span>
              <span>Email Address</span>
              <span>Role</span>
            </div>

            {users.map((user) => (
              <div className="cf-table-row" key={user._id}>
                <strong>{user.name}</strong>
                <span>{user.email}</span>
                <span>{user.role}</span>
              </div>
            ))}

          </div>
        )}

      </section>

    </div>
  );


  return (
    <div className="cf-app-shell">
      <aside className="cf-sidebar"><div className="cf-brand"><div className="cf-brand-mark">C</div><div><strong>CampusFlow</strong><small>Academic Workspace</small></div></div><div className="cf-nav-label">WORKSPACE</div><nav className="cf-navigation"><button className={activePage === "dashboard" ? "cf-nav-item active" : "cf-nav-item"} onClick={() => setActivePage("dashboard")}><span className="cf-nav-icon">⌂</span>Dashboard</button><button className={activePage === "projects" ? "cf-nav-item active" : "cf-nav-item"} onClick={() => setActivePage("projects")}><span className="cf-nav-icon">▣</span>Projects</button><button className={activePage === "tasks" ? "cf-nav-item active" : "cf-nav-item"} onClick={() => setActivePage("tasks")}><span className="cf-nav-icon">☰</span>Tasks</button><button className={activePage === "feedback" ? "cf-nav-item active" : "cf-nav-item"} onClick={() => setActivePage("feedback")}><span className="cf-nav-icon">✧</span>Feedback</button>{loggedInUser.role === "Admin" && (
  <button
    className={activePage === "users" ? "cf-nav-item active" : "cf-nav-item"}
    onClick={() => setActivePage("users")}
  >
    
<span className="cf-nav-icon">♙</span>
    User Management
  </button>
)}</nav><div className="cf-sidebar-bottom"><div className="cf-sidebar-help"><span className="cf-sidebar-calendar-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none"><rect x="3" y="5" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8"/><path d="M7 3v4M17 3v4M3 10h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="m8 15 2 2 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span><strong>Stay organized</strong><small>Manage your academic work in one place.</small></div><div className="cf-sidebar-user"><div className="cf-avatar">{initials(loggedInUser.name)}</div><div className="cf-user-details"><strong>{loggedInUser.name}</strong><small>{loggedInUser.role}</small></div><button className="cf-logout-button" title="Log out" onClick={logout}>↪</button></div></div></aside>
      <main className="cf-main"><header className="cf-topbar"><div><span className="cf-topbar-overline">CAMPUSFLOW / WORKSPACE</span><h1>{pageTitles[activePage]}</h1></div><div className="cf-topbar-user"><div className="cf-avatar cf-avatar-small">{initials(loggedInUser.name)}</div><div><strong>{loggedInUser.name}</strong><small>{loggedInUser.email}</small></div></div></header><div className="cf-main-inner">{activePage === "dashboard" && renderDashboard()}{activePage === "projects" && renderProjects()}
        {activePage === "tasks" && renderTasks()}{activePage === "feedback" && renderFeedback()}{activePage === "users" &&
  loggedInUser.role === "Admin" &&
  renderUsers()}</div><footer className="cf-footer">CampusFlow <span>•</span> Smart Academic Project Management System</footer></main>
    </div>
  );
}


export default App;
