const express = require("express");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const http = require("http");
const { WebSocketServer } = require("ws");
require("dotenv").config();

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());


const client = new MongoClient(process.env.MONGODB_URI);
const dbName = "CampusFlowDB";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    console.error("JWT_SECRET is missing from .env");
    process.exit(1);
}

// --------------------------------------------------
// Helper: Create JWT token
// --------------------------------------------------
function createToken(user) {
    return jwt.sign(
        {
            userId: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role
        },
        JWT_SECRET,
        {
            expiresIn: "2h"
        }
    );
}

// --------------------------------------------------
// Middleware: Authenticate JWT token
// --------------------------------------------------
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];

    const token =
        authHeader && authHeader.startsWith("Bearer ")
            ? authHeader.split(" ")[1]
            : null;

    if (!token) {
        return res.status(401).json({
            message: "Access token required."
        });
    }

    jwt.verify(
        token,
        JWT_SECRET,
        (error, user) => {
            if (error) {
                return res.status(403).json({
                    message: "Invalid or expired token."
                });
            }

            req.user = user;
            next();
        }
    );
}


function authorizeAdmin(req, res, next) {
    if (req.user.role !== "Admin") {
        return res.status(403).json({
            message: "Access denied. Admin permission required."
        });
    }

    next();
}


// ==================================================
// START SERVER
// ==================================================

async function startServer() {
    try {
        await client.connect();

        console.log(
            "Connected to Docker MongoDB successfully!"
        );

        const db = client.db(dbName);

        const usersCollection =
            db.collection("users");

        const projectsCollection =
            db.collection("projects");

        const tasksCollection =
            db.collection("tasks");

        const feedbackCollection =
            db.collection("feedback");

        // ==================================================
        // HOME ROUTE
        // ==================================================

        app.get("/", (req, res) => {
            res.json({
                message:
                    "CampusFlow backend is running successfully!"
            });
        });

        // ==================================================
        // AUTHENTICATION
        // ==================================================

        // --------------------------------------------------
        // REGISTER
        // --------------------------------------------------

        
app.post(
    "/api/auth/register",
    async (req, res) => {
        try {
            const { name, email, password } = req.body;

            if (!name || !email || !password) {
                return res.status(400).json({
                    message: "Name, email and password are required."
                });
            }

            const existingUser = await usersCollection.findOne({
                email: email.trim().toLowerCase()
            });

            if (existingUser) {
                return res.status(409).json({
                    message: "Email already registered."
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            const newUser = {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password: hashedPassword,
                role: "Student",
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result = await usersCollection.insertOne(newUser);

            res.status(201).json({
                message: "User registered successfully!",
                userId: result.insertedId
            });

        } catch (error) {
            console.error("Registration error:", error);

            res.status(500).json({
                message: "Registration failed."
            });
        }
    }
);



        // --------------------------------------------------
        // LOGIN
        // --------------------------------------------------
app.post(
    "/api/auth/login",
    async (req, res) => {
        try {
            const {
                email,
                password
            } = req.body;

            if (
                !email ||
                !password
            ) {
                return res.status(400).json({
                    message:
                        "Email and password are required."
                });
            }

            // Normalize email before searching MongoDB
            const normalizedEmail =
                email.trim().toLowerCase();

            const user =
                await usersCollection.findOne({
                    email: normalizedEmail
                });

            if (!user) {
                return res.status(401).json({
                    message:
                        "Invalid email or password."
                });
            }

            const passwordMatch =
                await bcrypt.compare(
                    password,
                    user.password
                );

            if (!passwordMatch) {
                return res.status(401).json({
                    message:
                        "Invalid email or password."
                });
            }

            const token =
                createToken(user);

            res.json({
                message:
                    "Login successful!",
                token,
                user: {
                    _id:
                        user._id,
                    name:
                        user.name,
                    email:
                        user.email,
                    role:
                        user.role
                }
            });
        } catch (error) {
            console.error(
                "Login error:",
                error
            );

            res.status(500).json({
                message:
                    "Login failed."
            });
        }
    }
);

        // --------------------------------------------------
        // GET CURRENT USER
        // --------------------------------------------------

        app.get(
            "/api/auth/me",
            authenticateToken,
            async (req, res) => {
                try {
                    const user =
                        await usersCollection.findOne(
                            {
                                _id:
                                    new ObjectId(
                                        req.user.userId
                                    )
                            },
                            {
                                projection: {
                                    password: 0
                                }
                            }
                        );

                    if (!user) {
                        return res.status(404).json({
                            message:
                                "User not found."
                        });
                    }

                    res.json(user);
                } catch (error) {
                    console.error(
                        "Error getting current user:",
                        error
                    );

                    res.status(500).json({
                        message:
                            "Failed to get current user."
                    });
                }
            }
        );

        // ==================================================
        // USERS CRUD
        // ==================================================

        // --------------------------------------------------
        // CREATE USER
        // --------------------------------------------------

       
app.post(
    "/api/users",
    authenticateToken,
    authorizeAdmin,
    async (req, res) => {
        try {
            const {
                name,
                email,
                password,
                role
            } = req.body;

            if (!name || !email || !password || !role) {
                return res.status(400).json({
                    message: "All fields are required."
                });
            }

            const allowedRoles = ["Supervisor"];

            if (!allowedRoles.includes(role)) {
                return res.status(400).json({
                    message: "Invalid user role."
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            const existingUser = await usersCollection.findOne({
                email: normalizedEmail
            });

            if (existingUser) {
                return res.status(409).json({
                    message: "Email already exists."
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            const newUser = {
                name: name.trim(),
                email: normalizedEmail,
                password: hashedPassword,
                role,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result = await usersCollection.insertOne(newUser);

            res.status(201).json({
                message: "User created successfully!",
                userId: result.insertedId
            });

        } catch (error) {
            console.error("Error creating user:", error);

            res.status(500).json({
                message: "Failed to create user."
            });
        }
    }
);


        // --------------------------------------------------
        // GET ALL USERS
        // --------------------------------------------------

      
app.get(
    "/api/users",
    authenticateToken,
    authorizeAdmin,
    async (req, res) => {
        try {
            const users = await usersCollection
                .find(
                    {},
                    {
                        projection: {
                            password: 0
                        }
                    }
                )
                .toArray();

            res.json(users);

        } catch (error) {
            console.error("Error getting users:", error);

            res.status(500).json({
                message: "Failed to get users."
            });
        }
    }
);


        // --------------------------------------------------
        // GET ALL SUPERVISORS
        // --------------------------------------------------

        
app.get(
    "/api/supervisors",
    authenticateToken,
    async (req, res) => {
        try {
            const supervisors = await usersCollection
                .find(
                    { role: "Supervisor" },
                    {
                        projection: {
                            _id: 1,
                            name: 1,
                            email: 1
                        }
                    }
                )
                .toArray();

            res.json(supervisors);

        } catch (error) {
            console.error("Error getting supervisors:", error);

            res.status(500).json({
                message: "Failed to retrieve supervisors."
            });
        }
    }
);



        // --------------------------------------------------
        // GET USER BY ID
        // --------------------------------------------------

       
app.get(
    "/api/users/:id",
    authenticateToken,
    authorizeAdmin,
    async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid user ID."
                });
            }

            const user = await usersCollection.findOne(
                {
                    _id: new ObjectId(req.params.id)
                },
                {
                    projection: {
                        password: 0
                    }
                }
            );

            if (!user) {
                return res.status(404).json({
                    message: "User not found."
                });
            }

            res.json(user);

        } catch (error) {
            console.error("Error getting user:", error);

            res.status(500).json({
                message: "Failed to get user."
            });
        }
    }
);

        // --------------------------------------------------
        // UPDATE USER
        // --------------------------------------------------

       
app.put(
    "/api/users/:id",
    authenticateToken,
    authorizeAdmin,
    async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid user ID."
                });
            }

            const {
                name,
                email,
                password,
                role
            } = req.body;

            const updateData = {
                updatedAt: new Date()
            };

            if (name !== undefined) {
                if (!name.trim()) {
                    return res.status(400).json({
                        message: "Name cannot be empty."
                    });
                }
                updateData.name = name.trim();
            }

            if (email !== undefined) {
                if (!email.trim()) {
                    return res.status(400).json({
                        message: "Email cannot be empty."
                    });
                }

                const normalizedEmail = email.trim().toLowerCase();

                const existingUser = await usersCollection.findOne({
                    email: normalizedEmail,
                    _id: { $ne: new ObjectId(req.params.id) }
                });

                if (existingUser) {
                    return res.status(409).json({
                        message: "Email already exists."
                    });
                }

                updateData.email = normalizedEmail;
            }

            if (role !== undefined) {
                const allowedRoles = ["Student", "Supervisor", "Admin"];

                if (!allowedRoles.includes(role)) {
                    return res.status(400).json({
                        message: "Invalid user role."
                    });
                }

                updateData.role = role;
            }

            if (password !== undefined && password !== "") {
                updateData.password = await bcrypt.hash(password, 10);
            }

            const result = await usersCollection.updateOne(
                {
                    _id: new ObjectId(req.params.id)
                },
                {
                    $set: updateData
                }
            );

            if (result.matchedCount === 0) {
                return res.status(404).json({
                    message: "User not found."
                });
            }

            res.json({
                message: "User updated successfully!",
                userId: req.params.id
            });

        } catch (error) {
            console.error("Error updating user:", error);

            res.status(500).json({
                message: "Failed to update user."
            });
        }
    }
);


        // --------------------------------------------------
        // DELETE USER
        // --------------------------------------------------

       
app.delete(
    "/api/users/:id",
    authenticateToken,
    authorizeAdmin,
    async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid user ID."
                });
            }

            const result = await usersCollection.deleteOne({
                _id: new ObjectId(req.params.id)
            });

            if (result.deletedCount === 0) {
                return res.status(404).json({
                    message: "User not found."
                });
            }

            res.json({
                message: "User deleted successfully!",
                userId: req.params.id
            });

        } catch (error) {
            console.error("Error deleting user:", error);

            res.status(500).json({
                message: "Failed to delete user."
            });
        }
    }
);


        // ==================================================
        // PROJECTS CRUD
        // ==================================================

        // --------------------------------------------------
        // CREATE PROJECT
        // --------------------------------------------------

   
app.post(
    "/api/projects",
    authenticateToken,
    async (req, res) => {
        try {
            const {
                title,
                description,
                studentId,
                supervisorId,
                status
            } = req.body;

            if (
                !title ||
                !description ||
                !studentId ||
                !supervisorId ||
                !status
            ) {
                return res.status(400).json({
                    message:
                        "All project fields are required."
                });
            }

            const newProject = {
                title,
                description,
                studentId,
                supervisorId,
                status,
                createdBy: req.user.userId,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result =
                await projectsCollection.insertOne(
                    newProject
                );

            res.status(201).json({
                message:
                    "Project created successfully!",
                projectId:
                    result.insertedId
            });

        } catch (error) {
            console.error(
                "Error creating project:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to create project."
            });
        }
    }
);


        // --------------------------------------------------
        // GET ALL PROJECTS
        // --------------------------------------------------

      
app.get(
    "/api/projects",
    authenticateToken,
    async (req, res) => {
        try {
            let filter = {};

            if (req.user.role === "Admin") {
                // Admin can view all projects
                filter = {};
            } else if (req.user.role === "Student") {
                // Student can view only their own projects
                filter = {
                    createdBy: req.user.userId
                };
            } else if (req.user.role === "Supervisor") {
                // Supervisor can view only projects assigned to them
                filter = {
                    supervisorId: req.user.userId
                };
            } else {
                return res.status(403).json({
                    message: "You are not authorised to view projects."
                });
            }

            const projects = await projectsCollection
                .find(filter)
                .toArray();

            res.json(projects);

        } catch (error) {
            console.error("Error getting projects:", error);

            res.status(500).json({
                message: "Failed to get projects."
            });
        }
    }
);

        // --------------------------------------------------
        // GET PROJECT BY ID
        // --------------------------------------------------

        
app.get(
    "/api/projects/:id",
    authenticateToken,
    async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid project ID."
                });
            }

            let filter = {
                _id: new ObjectId(req.params.id)
            };

            if (req.user.role === "Student") {
                filter.createdBy = req.user.userId;
            } else if (req.user.role === "Supervisor") {
                filter.supervisorId = req.user.userId;
            } else if (req.user.role !== "Admin") {
                return res.status(403).json({
                    message: "You are not authorised to view this project."
                });
            }

            const project = await projectsCollection.findOne(filter);

            if (!project) {
                return res.status(404).json({
                    message: "Project not found."
                });
            }

            res.json(project);

        } catch (error) {
            console.error("Error getting project:", error);

            res.status(500).json({
                message: "Failed to get project."
            });
        }
    }
);


        // --------------------------------------------------
        // UPDATE PROJECT
        // --------------------------------------------------

app.put(
    "/api/projects/:id",
    authenticateToken,
    async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid project ID."
                });
            }

            const {
                title,
                description,
                studentId,
                supervisorId,
                status
            } = req.body;

            const updateData = {
                updatedAt: new Date()
            };

            if (title !== undefined) {
                updateData.title = title;
            }

            if (description !== undefined) {
                updateData.description = description;
            }

            if (studentId !== undefined) {
                updateData.studentId = studentId;
            }

            // Only Admin can change the assigned Supervisor
            if (req.user.role === "Admin" && supervisorId !== undefined) {
                updateData.supervisorId = supervisorId;
            }

            if (status !== undefined) {
                updateData.status = status;
            }

            let filter = {
                _id: new ObjectId(req.params.id)
            };

            if (req.user.role === "Student") {
                filter.createdBy = req.user.userId;
            } else if (req.user.role === "Supervisor") {
                filter.supervisorId = req.user.userId;
            } else if (req.user.role !== "Admin") {
                return res.status(403).json({
                    message: "You are not authorised to update this project."
                });
            }

            const result = await projectsCollection.updateOne(
                filter,
                {
                    $set: updateData
                }
            );

            if (result.matchedCount === 0) {
                return res.status(404).json({
                    message: "Project not found."
                });
            }

            res.json({
                message: "Project updated successfully!",
                projectId: req.params.id
            });

        } catch (error) {
            console.error("Error updating project:", error);

            res.status(500).json({
                message: "Failed to update project."
            });
        }
    }
);

        // --------------------------------------------------
        // DELETE PROJECT
        // --------------------------------------------------

       
app.delete(
    "/api/projects/:id",
    authenticateToken,
    async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid project ID."
                });
            }

            let filter = {
                _id: new ObjectId(req.params.id)
            };

            if (req.user.role === "Student") {
                filter.createdBy = req.user.userId;
            } else if (req.user.role === "Supervisor") {
                filter.supervisorId = req.user.userId;
            } else if (req.user.role !== "Admin") {
                return res.status(403).json({
                    message: "You are not authorised to delete this project."
                });
            }

            const result = await projectsCollection.deleteOne(filter);

            if (result.deletedCount === 0) {
                return res.status(404).json({
                    message: "Project not found."
                });
            }

            res.json({
                message: "Project deleted successfully!",
                projectId: req.params.id
            });

        } catch (error) {
            console.error("Error deleting project:", error);

            res.status(500).json({
                message: "Failed to delete project."
            });
        }
    }
);

        // ==================================================
        // TASKS CRUD
        // ==================================================

        // --------------------------------------------------
        // CREATE TASK
        // --------------------------------------------------

        
app.post(
    "/api/tasks",
    authenticateToken,
    async (req, res) => {
        try {
            const {
                title,
                description,
                projectId,
                dueDate,
                status
            } = req.body;

            // Validate required fields
            if (
                !title ||
                !description ||
                !projectId ||
                !dueDate ||
                !status
            ) {
                return res.status(400).json({
                    message: "Title, description, project and due date are required."
                });
            }

            // Validate project ID
            if (!ObjectId.isValid(projectId)) {
                return res.status(400).json({
                    message: "Invalid project ID."
                });
            }

            // Validate task status
            const allowedStatuses = [
                "Not Started",
                "In Progress",
                "Completed"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid task status."
                });
            }

            // Find project according to user role
            let projectFilter = {
                _id: new ObjectId(projectId)
            };

            if (req.user.role === "Student") {
                projectFilter.createdBy = req.user.userId;
            } else if (req.user.role === "Supervisor") {
                projectFilter.supervisorId = req.user.userId;
            } else if (req.user.role !== "Admin") {
                return res.status(403).json({
                    message: "You are not authorised to create tasks."
                });
            }

            const project = await projectsCollection.findOne(
                projectFilter
            );

            if (!project) {
                return res.status(403).json({
                    message: "You are not authorised to create tasks for this project."
                });
            }

            // Automatically retrieve Student and Supervisor
            const newTask = {
                title: title.trim(),
                description: description.trim(),

                projectId: project._id.toString(),

                assignedTo: project.studentId,
                studentId: project.studentId,
                supervisorId: project.supervisorId,

                dueDate,
                status,

                createdBy: req.user.userId,
                createdByRole: req.user.role,

                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result = await tasksCollection.insertOne(
                newTask
            );

            res.status(201).json({
                message: "Task created successfully!",
                taskId: result.insertedId
            });

        } catch (error) {
            console.error("Error creating task:", error);

            res.status(500).json({
                message: "Failed to create task."
            });
        }
    }
);

  
        
// --------------------------------------------------
// GET ALL TASKS
// --------------------------------------------------

app.get(
    "/api/tasks",
    authenticateToken,
    async (req, res) => {
        try {
            let projectFilter = {};

            if (req.user.role === "Student") {
                // Students can view tasks from their own projects
                projectFilter = {
                    createdBy: req.user.userId
                };

            } else if (req.user.role === "Supervisor") {
                // Supervisors can view tasks from assigned projects
                projectFilter = {
                    supervisorId: req.user.userId
                };

            } else if (req.user.role !== "Admin") {
                return res.status(403).json({
                    message: "You are not authorised to view tasks."
                });
            }

            // Find projects accessible to the logged-in user
            const accessibleProjects = await projectsCollection
                .find(projectFilter)
                .project({ _id: 1 })
                .toArray();

            const projectIds = accessibleProjects.map(
                (project) => project._id.toString()
            );

            // Admin can view all tasks
            const taskFilter = req.user.role === "Admin"
                ? {}
                : {
                    projectId: {
                        $in: projectIds
                    }
                };

            const tasks = await tasksCollection
                .find(taskFilter)
                .toArray();

            res.json(tasks);

        } catch (error) {
            console.error("Error getting tasks:", error);

            res.status(500).json({
                message: "Failed to retrieve tasks."
            });
        }
    }
);

        // --------------------------------------------------
        // GET TASK BY ID
        // --------------------------------------------------


        
app.get(
    "/api/tasks/:id",
    authenticateToken,
    async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid task ID."
                });
            }

            const taskId = new ObjectId(req.params.id);

            const task = await tasksCollection.findOne({
                _id: taskId
            });

            if (!task) {
                return res.status(404).json({
                    message: "Task not found."
                });
            }

            // Admin can access all tasks
            if (req.user.role === "Admin") {
                return res.json(task);
            }

            // Validate the associated project ID
            if (!ObjectId.isValid(task.projectId)) {
                return res.status(403).json({
                    message: "Task project is invalid."
                });
            }

            let projectFilter = {
                _id: new ObjectId(task.projectId)
            };

            if (req.user.role === "Student") {
                projectFilter.createdBy = req.user.userId;

            } else if (req.user.role === "Supervisor") {
                projectFilter.supervisorId = req.user.userId;

            } else {
                return res.status(403).json({
                    message: "You are not authorised to access this task."
                });
            }

            const project = await projectsCollection.findOne(
                projectFilter
            );

            if (!project) {
                return res.status(403).json({
                    message: "You are not authorised to access this task."
                });
            }

            res.json(task);

        } catch (error) {
            console.error("Error getting task:", error);

            res.status(500).json({
                message: "Failed to retrieve task."
            });
        }
    }
);



        // --------------------------------------------------
        // UPDATE TASK
        // --------------------------------------------------


            
app.put(
    "/api/tasks/:id",
    authenticateToken,
    async (req, res) => {
        try {
            // Validate task ID
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid task ID."
                });
            }

            const taskId = new ObjectId(req.params.id);

            const {
                title,
                description,
                projectId,
                dueDate,
                status
            } = req.body;

            // Validate required fields
            if (
                !title ||
                !description ||
                !projectId ||
                !dueDate ||
                !status
            ) {
                return res.status(400).json({
                    message: "Title, description, project and due date are required."
                });
            }

            if (!ObjectId.isValid(projectId)) {
                return res.status(400).json({
                    message: "Invalid project ID."
                });
            }

            const allowedStatuses = [
                "Not Started",
                "In Progress",
                "Completed"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid task status."
                });
            }

            // Find existing task
            const existingTask = await tasksCollection.findOne({
                _id: taskId
            });

            if (!existingTask) {
                return res.status(404).json({
                    message: "Task not found."
                });
            }

            // Admin can update tasks under any project
            if (req.user.role === "Admin") {
                // Admin access is allowed
            } else if (
                req.user.role === "Student" ||
                req.user.role === "Supervisor"
            ) {
                // Validate the existing project ID
                if (!ObjectId.isValid(existingTask.projectId)) {
                    return res.status(403).json({
                        message: "Existing task project is invalid."
                    });
                }

                let currentProjectFilter = {
                    _id: new ObjectId(existingTask.projectId)
                };

                let targetProjectFilter = {
                    _id: new ObjectId(projectId)
                };

                if (req.user.role === "Student") {
                    currentProjectFilter.createdBy = req.user.userId;
                    targetProjectFilter.createdBy = req.user.userId;

                } else {
                    currentProjectFilter.supervisorId = req.user.userId;
                    targetProjectFilter.supervisorId = req.user.userId;
                }

                // Check access to existing and selected projects
                const currentProject = await projectsCollection.findOne(
                    currentProjectFilter
                );

                const targetProject = await projectsCollection.findOne(
                    targetProjectFilter
                );

                if (!currentProject || !targetProject) {
                    return res.status(403).json({
                        message: "You are not authorised to update this task."
                    });
                }

            } else {
                return res.status(403).json({
                    message: "You are not authorised to update tasks."
                });
            }

            // Retrieve selected project
            const targetProject = await projectsCollection.findOne({
                _id: new ObjectId(projectId)
            });

            if (!targetProject) {
                return res.status(404).json({
                    message: "Selected project not found."
                });
            }

            // Automatically retrieve Student and Supervisor details
            const updateData = {
                title: title.trim(),
                description: description.trim(),
                projectId: targetProject._id.toString(),
                assignedTo: targetProject.studentId,
                studentId: targetProject.studentId,
                supervisorId: targetProject.supervisorId,
                dueDate,
                status,
                updatedAt: new Date()
            };

            const result = await tasksCollection.updateOne(
                {
                    _id: taskId
                },
                {
                    $set: updateData
                }
            );

            if (result.matchedCount === 0) {
                return res.status(404).json({
                    message: "Task not found."
                });
            }

            res.json({
                message: "Task updated successfully!",
                taskId: req.params.id
            });

        } catch (error) {
            console.error("Error updating task:", error);

            res.status(500).json({
                message: "Failed to update task."
            });
        }
    }
);



        // --------------------------------------------------
        // DELETE TASK
        // --------------------------------------------------


app.delete(
    "/api/tasks/:id",
    authenticateToken,
    async (req, res) => {
        try {
            // Validate task ID
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid task ID."
                });
            }

            const taskId = new ObjectId(req.params.id);

            // Find the existing task
            const task = await tasksCollection.findOne({
                _id: taskId
            });

            if (!task) {
                return res.status(404).json({
                    message: "Task not found."
                });
            }

            // Admin can delete any task
            if (req.user.role === "Admin") {
                // Admin access is allowed

            } else if (
                req.user.role === "Student" ||
                req.user.role === "Supervisor"
            ) {
                if (!ObjectId.isValid(task.projectId)) {
                    return res.status(403).json({
                        message: "Task project is invalid."
                    });
                }

                let projectFilter = {
                    _id: new ObjectId(task.projectId)
                };

                if (req.user.role === "Student") {
                    projectFilter.createdBy = req.user.userId;
                } else {
                    projectFilter.supervisorId = req.user.userId;
                }

                const project = await projectsCollection.findOne(
                    projectFilter
                );

                if (!project) {
                    return res.status(403).json({
                        message: "You are not authorised to delete this task."
                    });
                }

            } else {
                return res.status(403).json({
                    message: "You are not authorised to delete tasks."
                });
            }

            // Delete the authorised task
            const result = await tasksCollection.deleteOne({
                _id: taskId
            });

            if (result.deletedCount === 0) {
                return res.status(404).json({
                    message: "Task not found."
                });
            }

            res.json({
                message: "Task deleted successfully!",
                taskId: req.params.id
            });

        } catch (error) {
            console.error("Error deleting task:", error);

            res.status(500).json({
                message: "Failed to delete task."
            });
        }
    }
);

        // ==================================================
        // FEEDBACK CRUD
        // ==================================================

        // --------------------------------------------------
        // CREATE FEEDBACK
        // --------------------------------------------------

app.post(
    "/api/feedback",
    authenticateToken,
    async (req, res) => {
        try {
            const {
                projectId,
                comment,
                rating
            } = req.body;

            // Validate required fields
            if (!projectId || !comment || rating === undefined) {
                return res.status(400).json({
                    message: "Project ID, comment and rating are required."
                });
            }

            // Only Admin and Supervisor can create initial feedback
            if (
                req.user.role !== "Admin" &&
                req.user.role !== "Supervisor"
            ) {
                return res.status(403).json({
                    message: "Only Admins and Supervisors can create feedback."
                });
            }

            // Validate project ID
            if (!ObjectId.isValid(projectId)) {
                return res.status(400).json({
                    message: "Invalid project ID."
                });
            }

            // Validate rating
            const numericRating = Number(rating);

            if (
                !Number.isInteger(numericRating) ||
                numericRating < 1 ||
                numericRating > 5
            ) {
                return res.status(400).json({
                    message: "Rating must be a whole number between 1 and 5."
                });
            }

            // Find the selected project
            let projectFilter = {
                _id: new ObjectId(projectId)
            };

            // Supervisor can only provide feedback
            // for projects assigned to them
            if (req.user.role === "Supervisor") {
                projectFilter.supervisorId = req.user.userId;
            }

            const project = await projectsCollection.findOne(
                projectFilter
            );

            if (!project) {
                return res.status(403).json({
                    message: "You are not authorised to provide feedback for this project."
                });
            }

            // Automatically retrieve Student and Supervisor details
            const newFeedback = {
                projectId: project._id.toString(),
                studentId: project.studentId,
                supervisorId: project.supervisorId,

                comment: comment.trim(),
                rating: numericRating,

                createdBy: req.user.userId,
                createdByRole: req.user.role,

                // Stores future Student replies and Admin comments
                replies: [],

                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result = await feedbackCollection.insertOne(
                newFeedback
            );

            res.status(201).json({
                message: "Feedback created successfully!",
                feedbackId: result.insertedId
            });

        } catch (error) {
            console.error("Error creating feedback:", error);

            res.status(500).json({
                message: "Failed to create feedback."
            });
        }
    }
);



        // --------------------------------------------------
        // GET ALL FEEDBACK
        // --------------------------------------------------

 
app.get(
    "/api/feedback",
    authenticateToken,
    async (req, res) => {
        try {
            let projectFilter = {};

            if (req.user.role === "Student") {
                // Students can view feedback for their own projects
                projectFilter = {
                    createdBy: req.user.userId
                };

            } else if (req.user.role === "Supervisor") {
                // Supervisors can view feedback for assigned projects
                projectFilter = {
                    supervisorId: req.user.userId
                };

            } else if (req.user.role !== "Admin") {
                return res.status(403).json({
                    message: "You are not authorised to view feedback."
                });
            }

            // Find projects accessible to the current user
            const accessibleProjects = await projectsCollection
                .find(projectFilter)
                .project({ _id: 1 })
                .toArray();

            const projectIds = accessibleProjects.map(
                (project) => project._id.toString()
            );

            // Admin can view all feedback
            const feedbackFilter = req.user.role === "Admin"
                ? {}
                : {
                    projectId: {
                        $in: projectIds
                    }
                };

            const feedback = await feedbackCollection
                .find(feedbackFilter)
                .sort({ createdAt: -1 })
                .toArray();

            res.json(feedback);

        } catch (error) {
            console.error("Error getting feedback:", error);

            res.status(500).json({
                message: "Failed to retrieve feedback."
            });
        }
    }
);

        // --------------------------------------------------
        // GET FEEDBACK BY ID
        // --------------------------------------------------

        
app.get(
    "/api/feedback/:id",
    authenticateToken,
    async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid feedback ID."
                });
            }

            const feedback = await feedbackCollection.findOne({
                _id: new ObjectId(req.params.id)
            });

            if (!feedback) {
                return res.status(404).json({
                    message: "Feedback not found."
                });
            }

            // Admin can access all feedback
            if (req.user.role === "Admin") {
                return res.json(feedback);
            }

            if (!ObjectId.isValid(feedback.projectId)) {
                return res.status(403).json({
                    message: "Feedback project is invalid."
                });
            }

            let projectFilter = {
                _id: new ObjectId(feedback.projectId)
            };

            if (req.user.role === "Student") {
                projectFilter.createdBy = req.user.userId;

            } else if (req.user.role === "Supervisor") {
                projectFilter.supervisorId = req.user.userId;

            } else {
                return res.status(403).json({
                    message: "You are not authorised to access this feedback."
                });
            }

            const project = await projectsCollection.findOne(
                projectFilter
            );

            if (!project) {
                return res.status(403).json({
                    message: "You are not authorised to access this feedback."
                });
            }

            res.json(feedback);

        } catch (error) {
            console.error("Error getting feedback:", error);

            res.status(500).json({
                message: "Failed to retrieve feedback."
            });
        }
    }
);


app.post(
    "/api/feedback/:id/replies",
    authenticateToken,
    async (req, res) => {
        try {
            // Validate feedback ID
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid feedback ID."
                });
            }

            const { comment } = req.body;

            if (!comment || !comment.trim()) {
                return res.status(400).json({
                    message: "Reply or comment is required."
                });
            }

            // Find original feedback
            const feedback = await feedbackCollection.findOne({
                _id: new ObjectId(req.params.id)
            });

            if (!feedback) {
                return res.status(404).json({
                    message: "Feedback not found."
                });
            }

            // Determine who created the original feedback
            let feedbackAuthorRole = feedback.createdByRole;

            // Support older feedback records without createdByRole
            if (
                !feedbackAuthorRole &&
                feedback.createdBy &&
                ObjectId.isValid(feedback.createdBy)
            ) {
                const feedbackAuthor = await usersCollection.findOne(
                    {
                        _id: new ObjectId(feedback.createdBy)
                    },
                    {
                        projection: {
                            role: 1
                        }
                    }
                );

                feedbackAuthorRole = feedbackAuthor?.role;
            }

            // Student can reply to Supervisor or Admin feedback
            if (req.user.role === "Student") {

                if (
                    !["Supervisor", "Admin"].includes(feedbackAuthorRole)
                ) {
                    return res.status(403).json({
                        message: "You can only reply to Supervisor or Admin feedback."
                    });
                }

                if (!ObjectId.isValid(feedback.projectId)) {
                    return res.status(403).json({
                        message: "Feedback project is invalid."
                    });
                }

                // Student must own the feedback project
                const project = await projectsCollection.findOne({
                    _id: new ObjectId(feedback.projectId),
                    createdBy: req.user.userId
                });

                if (!project) {
                    return res.status(403).json({
                        message: "You are not authorised to reply to this feedback."
                    });
                }

            // Admin can comment on Supervisor feedback
            } else if (req.user.role === "Admin") {

                if (feedbackAuthorRole !== "Supervisor") {
                    return res.status(403).json({
                        message: "Admin comments are permitted on Supervisor feedback."
                    });
                }

            } else {
                return res.status(403).json({
                    message: "You are not authorised to reply to feedback."
                });
            }

            // Create reply or comment
            const newReply = {
                _id: new ObjectId(),
                userId: req.user.userId,
                userName: req.user.name,
                userRole: req.user.role,
                comment: comment.trim(),
                createdAt: new Date()
            };

            // Add reply to original feedback
            const result = await feedbackCollection.updateOne(
                {
                    _id: new ObjectId(req.params.id)
                },
                {
                    $push: {
                        replies: newReply
                    },
                    $set: {
                        updatedAt: new Date()
                    }
                }
            );

            if (result.matchedCount === 0) {
                return res.status(404).json({
                    message: "Feedback not found."
                });
            }

            res.status(201).json({
                message: "Reply or comment added successfully!",
                reply: newReply
            });

        } catch (error) {
            console.error("Error adding feedback reply:", error);

            res.status(500).json({
                message: "Failed to add feedback reply."
            });
        }
    }
);


        // --------------------------------------------------
        // UPDATE FEEDBACK
        // --------------------------------------------------
app.put(
    "/api/feedback/:id",
    authenticateToken,
    async (req, res) => {
        try {
            // Validate feedback ID
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid feedback ID."
                });
            }

            // Only Admin and Supervisor can edit initial feedback
            if (!["Admin", "Supervisor"].includes(req.user.role)) {
                return res.status(403).json({
                    message: "You are not authorised to update feedback."
                });
            }

            const feedbackId = new ObjectId(req.params.id);

            const { comment, rating } = req.body;

            // Validate required fields
            if (
                typeof comment !== "string" ||
                !comment.trim() ||
                rating === undefined
            ) {
                return res.status(400).json({
                    message: "Comment and rating are required."
                });
            }

            // Validate rating
            const numericRating = Number(rating);

            if (
                !Number.isInteger(numericRating) ||
                numericRating < 1 ||
                numericRating > 5
            ) {
                return res.status(400).json({
                    message: "Rating must be a whole number between 1 and 5."
                });
            }

            // Find feedback created by the logged-in user
            const existingFeedback = await feedbackCollection.findOne({
                _id: feedbackId,
                createdBy: req.user.userId
            });

            if (!existingFeedback) {
                return res.status(404).json({
                    message: "Feedback not found or you are not authorised to update it."
                });
            }

            // Confirm the original feedback creator's role
            const creatorRole =
                existingFeedback.createdByRole || req.user.role;

            if (!["Admin", "Supervisor"].includes(creatorRole)) {
                return res.status(403).json({
                    message: "Only Admin or Supervisor feedback can be updated."
                });
            }

            // Supervisor must still be assigned to the feedback project
if (req.user.role === "Supervisor") {
    if (!ObjectId.isValid(existingFeedback.projectId)) {
        return res.status(403).json({
            message: "Invalid project ID linked to feedback."
        });
    }

    const assignedProject = await projectsCollection.findOne({
        _id: new ObjectId(existingFeedback.projectId),
        supervisorId: req.user.userId
    });

    if (!assignedProject) {
        return res.status(403).json({
            message: "You are not authorised to update feedback for this project."
        });
    }
}

            // Update only the comment and rating
            await feedbackCollection.updateOne(
                {
                    _id: feedbackId,
                    createdBy: req.user.userId
                },
                {
                    $set: {
                        comment: comment.trim(),
                        rating: numericRating,
                        updatedAt: new Date()
                    }
                }
            );

            res.json({
                message: "Feedback updated successfully!",
                feedbackId: req.params.id
            });

        } catch (error) {
            console.error("Error updating feedback:", error);

            res.status(500).json({
                message: "Failed to update feedback."
            });
        }
    }
);


        // --------------------------------------------------
        // DELETE FEEDBACK
        // --------------------------------------------------
                
        app.delete(
            "/api/feedback/:id",
            authenticateToken,
            async (req, res) => {
                try {
                    // Validate feedback ID
                    if (!ObjectId.isValid(req.params.id)) {
                        return res.status(400).json({
                            message: "Invalid feedback ID."
                        });
                    }

                    // Only Admin and Supervisor can delete initial feedback
                    if (!["Admin", "Supervisor"].includes(req.user.role)) {
                        return res.status(403).json({
                            message: "You are not authorised to delete feedback."
                        });
                    }

                    const feedbackId = new ObjectId(req.params.id);

                    // Find existing feedback
                    const feedback = await feedbackCollection.findOne({
                        _id: feedbackId
                    });

                    if (!feedback) {
                        return res.status(404).json({
                            message: "Feedback not found."
                        });
                    }

                    // Only the original creator can delete the feedback
                    if (feedback.createdBy !== req.user.userId) {
                        return res.status(403).json({
                            message: "You can only delete feedback that you created."
                        });
                    }

                    // Supervisor must still be assigned to the project
                    if (req.user.role === "Supervisor") {
                        if (!ObjectId.isValid(feedback.projectId)) {
                            return res.status(400).json({
                                message: "Invalid project ID linked to feedback."
                            });
                        }

                        const assignedProject = await projectsCollection.findOne({
                            _id: new ObjectId(feedback.projectId),
                            supervisorId: req.user.userId
                        });

                        if (!assignedProject) {
                            return res.status(403).json({
                                message: "You are not authorised to delete feedback for this project."
                            });
                        }
                    }

                    // Delete feedback
                    await feedbackCollection.deleteOne({
                        _id: feedbackId,
                        createdBy: req.user.userId
                    });

                    res.json({
                        message: "Feedback deleted successfully!",
                        feedbackId: req.params.id
                    });

                } catch (error) {
                    console.error("Error deleting feedback:", error);

                    res.status(500).json({
                        message: "Failed to delete feedback."
                    });
                }
            }
        );

        // ==================================================
        // START HTTP SERVER + WEBSOCKET SERVER
        // ==================================================

        const server = http.createServer(app);

        const wss = new WebSocketServer({
    server,
    path: "/ws"
});

// --------------------------------------------------
// WEBSOCKET CONNECTION WITH JWT AUTHENTICATION
// --------------------------------------------------

wss.on("connection", (ws) => {

    let isAuthenticated = false;

    // Allow 5 seconds for authentication
    const authenticationTimeout = setTimeout(() => {
        if (!isAuthenticated) {
            ws.close(1008, "Authentication required.");
        }
    }, 5000);

    ws.on("message", (message) => {

        // ------------------------------------------
        // VERIFY FIRST MESSAGE
        // ------------------------------------------

        if (!isAuthenticated) {

            let authData;

            try {
                authData = JSON.parse(message.toString());
            } catch (error) {
                ws.close(1008, "Invalid authentication message.");
                return;
            }

            if (
                authData.type !== "authenticate" ||
                typeof authData.token !== "string"
            ) {
                ws.close(1008, "Authentication required.");
                return;
            }

            try {
                const authenticatedUser = jwt.verify(
                    authData.token,
                    JWT_SECRET
                );

                ws.user = authenticatedUser;
                ws.isAuthenticated = true;
                isAuthenticated = true;

                clearTimeout(authenticationTimeout);

                console.log(
                    "WebSocket client authenticated:",
                    authenticatedUser.role
                );

                // Confirm successful connection
                ws.send(JSON.stringify({
                    type: "connection",
                    message: "Connected to CampusFlow real-time server.",
                    user: {
                        name: authenticatedUser.name,
                        role: authenticatedUser.role
                    }
                }));

            } catch (error) {
                ws.close(1008, "Invalid or expired token.");
            }

            return;
        }

        // ------------------------------------------
        // BROADCAST TO AUTHENTICATED CLIENTS ONLY
        // ------------------------------------------

        wss.clients.forEach((client) => {

            if (
                client.readyState === 1 &&
                client.isAuthenticated
            ) {
                client.send(message.toString());
            }

        });

    });

    // ------------------------------------------
    // CLIENT DISCONNECTED
    // ------------------------------------------

    ws.on("close", () => {

        clearTimeout(authenticationTimeout);

        if (isAuthenticated) {
            console.log("WebSocket client disconnected.");
        }

    });

    });

       

        // ==================================================
        // START SERVER
        // ==================================================

        server.listen(PORT, () => {
            console.log(
                `CampusFlow server running on http://localhost:${PORT}`
            );

            console.log(
                `CampusFlow WebSocket server running on ws://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error(
            "MongoDB connection failed:",
            error
        );
    }
}

// ==================================================
// RUN SERVER
// ==================================================

startServer();