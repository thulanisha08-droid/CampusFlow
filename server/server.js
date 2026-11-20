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
                    const {
                        name,
                        email,
                        password,
                        role
                    } = req.body;

                    if (
                        !name ||
                        !email ||
                        !password ||
                        !role
                    ) {
                        return res.status(400).json({
                            message:
                                "All fields are required."
                        });
                    }

                    const existingUser =
                        await usersCollection.findOne({
                            email
                        });

                    if (existingUser) {
                        return res.status(409).json({
                            message:
                                "Email already registered."
                        });
                    }

                    const hashedPassword =
                        await bcrypt.hash(
                            password,
                            10
                        );

                    const newUser = {
                        name,
                        email,
                        password:
                            hashedPassword,
                        role,
                        createdAt:
                            new Date(),
                        updatedAt:
                            new Date()
                    };

                    const result =
                        await usersCollection.insertOne(
                            newUser
                        );

                    res.status(201).json({
                        message:
                            "User registered successfully!",
                        userId:
                            result.insertedId
                    });
                } catch (error) {
                    console.error(
                        "Registration error:",
                        error
                    );

                    res.status(500).json({
                        message:
                            "Registration failed."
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

                    const user =
                        await usersCollection.findOne({
                            email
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
            async (req, res) => {
                try {
                    const {
                        name,
                        email,
                        password,
                        role
                    } = req.body;

                    if (
                        !name ||
                        !email ||
                        !password ||
                        !role
                    ) {
                        return res.status(400).json({
                            message:
                                "All fields are required."
                        });
                    }

                    const existingUser =
                        await usersCollection.findOne({
                            email
                        });

                    if (existingUser) {
                        return res.status(409).json({
                            message:
                                "Email already exists."
                        });
                    }

                    const hashedPassword =
                        await bcrypt.hash(
                            password,
                            10
                        );

                    const newUser = {
                        name,
                        email,
                        password:
                            hashedPassword,
                        role,
                        createdAt:
                            new Date(),
                        updatedAt:
                            new Date()
                    };

                    const result =
                        await usersCollection.insertOne(
                            newUser
                        );

                    res.status(201).json({
                        message:
                            "User created successfully!",
                        userId:
                            result.insertedId
                    });
                } catch (error) {
                    console.error(
                        "Error creating user:",
                        error
                    );

                    res.status(500).json({
                        message:
                            "Failed to create user."
                    });
                }
            }
        );

        // --------------------------------------------------
        // GET ALL USERS
        // --------------------------------------------------

        app.get(
            "/api/users",
            async (req, res) => {
                try {
                    const users =
                        await usersCollection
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
                    console.error(
                        "Error getting users:",
                        error
                    );

                    res.status(500).json({
                        message:
                            "Failed to get users."
                    });
                }
            }
        );

        // --------------------------------------------------
        // GET USER BY ID
        // --------------------------------------------------

        app.get(
            "/api/users/:id",
            async (req, res) => {
                try {
                    const user =
                        await usersCollection.findOne(
                            {
                                _id:
                                    new ObjectId(
                                        req.params.id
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
                        "Error getting user:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid user ID."
                    });
                }
            }
        );

        // --------------------------------------------------
        // UPDATE USER
        // --------------------------------------------------

        app.put(
            "/api/users/:id",
            async (req, res) => {
                try {
                    const {
                        name,
                        email,
                        password,
                        role
                    } = req.body;

                    const updateData = {
                        updatedAt:
                            new Date()
                    };

                    if (name !== undefined) {
                        updateData.name = name;
                    }

                    if (email !== undefined) {
                        updateData.email = email;
                    }

                    if (role !== undefined) {
                        updateData.role = role;
                    }

                    if (password) {
                        updateData.password =
                            await bcrypt.hash(
                                password,
                                10
                            );
                    }

                    const result =
                        await usersCollection.updateOne(
                            {
                                _id:
                                    new ObjectId(
                                        req.params.id
                                    )
                            },
                            {
                                $set:
                                    updateData
                            }
                        );

                    if (
                        result.matchedCount === 0
                    ) {
                        return res.status(404).json({
                            message:
                                "User not found."
                        });
                    }

                    res.json({
                        message:
                            "User updated successfully!",
                        userId:
                            req.params.id
                    });
                } catch (error) {
                    console.error(
                        "Error updating user:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid user ID."
                    });
                }
            }
        );

        // --------------------------------------------------
        // DELETE USER
        // --------------------------------------------------

        app.delete(
            "/api/users/:id",
            async (req, res) => {
                try {
                    const result =
                        await usersCollection.deleteOne(
                            {
                                _id:
                                    new ObjectId(
                                        req.params.id
                                    )
                            }
                        );

                    if (
                        result.deletedCount === 0
                    ) {
                        return res.status(404).json({
                            message:
                                "User not found."
                        });
                    }

                    res.json({
                        message:
                            "User deleted successfully!",
                        userId:
                            req.params.id
                    });
                } catch (error) {
                    console.error(
                        "Error deleting user:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid user ID."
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
                        createdAt:
                            new Date(),
                        updatedAt:
                            new Date()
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
            async (req, res) => {
                try {
                    const projects =
                        await projectsCollection
                            .find({})
                            .toArray();

                    res.json(projects);
                } catch (error) {
                    console.error(
                        "Error getting projects:",
                        error
                    );

                    res.status(500).json({
                        message:
                            "Failed to get projects."
                    });
                }
            }
        );

        // --------------------------------------------------
        // GET PROJECT BY ID
        // --------------------------------------------------

        app.get(
            "/api/projects/:id",
            async (req, res) => {
                try {
                    const project =
                        await projectsCollection.findOne(
                            {
                                _id:
                                    new ObjectId(
                                        req.params.id
                                    )
                            }
                        );

                    if (!project) {
                        return res.status(404).json({
                            message:
                                "Project not found."
                        });
                    }

                    res.json(project);
                } catch (error) {
                    console.error(
                        "Error getting project:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid project ID."
                    });
                }
            }
        );

        // --------------------------------------------------
        // UPDATE PROJECT
        // --------------------------------------------------

        app.put(
            "/api/projects/:id",
            async (req, res) => {
                try {
                    const {
                        title,
                        description,
                        studentId,
                        supervisorId,
                        status
                    } = req.body;

                    const updateData = {
                        updatedAt:
                            new Date()
                    };

                    if (title !== undefined) {
                        updateData.title = title;
                    }

                    if (
                        description !==
                        undefined
                    ) {
                        updateData.description =
                            description;
                    }

                    if (
                        studentId !==
                        undefined
                    ) {
                        updateData.studentId =
                            studentId;
                    }

                    if (
                        supervisorId !==
                        undefined
                    ) {
                        updateData.supervisorId =
                            supervisorId;
                    }

                    if (status !== undefined) {
                        updateData.status =
                            status;
                    }

                    const result =
                        await projectsCollection.updateOne(
                            {
                                _id:
                                    new ObjectId(
                                        req.params.id
                                    )
                            },
                            {
                                $set:
                                    updateData
                            }
                        );

                    if (
                        result.matchedCount === 0
                    ) {
                        return res.status(404).json({
                            message:
                                "Project not found."
                        });
                    }

                    res.json({
                        message:
                            "Project updated successfully!",
                        projectId:
                            req.params.id
                    });
                } catch (error) {
                    console.error(
                        "Error updating project:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid project ID."
                    });
                }
            }
        );

        // --------------------------------------------------
        // DELETE PROJECT
        // --------------------------------------------------

        app.delete(
            "/api/projects/:id",
            async (req, res) => {
                try {
                    const result =
                        await projectsCollection.deleteOne(
                            {
                                _id:
                                    new ObjectId(
                                        req.params.id
                                    )
                            }
                        );

                    if (
                        result.deletedCount === 0
                    ) {
                        return res.status(404).json({
                            message:
                                "Project not found."
                        });
                    }

                    res.json({
                        message:
                            "Project deleted successfully!",
                        projectId:
                            req.params.id
                    });
                } catch (error) {
                    console.error(
                        "Error deleting project:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid project ID."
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

        app.post("/api/tasks", async (req, res) => {
            try {
                const {
                    title,
                    description,
                    projectId,
                    assignedTo,
                    dueDate,
                    status
                } = req.body;

                if (
                    !title ||
                    !description ||
                    !projectId ||
                    !assignedTo ||
                    !dueDate ||
                    !status
                ) {
                    return res.status(400).json({
                        message:
                            "Title, description, projectId, assignedTo, dueDate and status are required."
                    });
                }

                const newTask = {
                    title,
                    description,
                    projectId,
                    assignedTo,
                    dueDate,
                    status,
                    createdAt: new Date()
                };

                const result =
                    await tasksCollection.insertOne(
                        newTask
                    );

                res.status(201).json({
                    message:
                        "Task created successfully!",
                    taskId: result.insertedId
                });

            } catch (error) {
                console.error(
                    "Error creating task:",
                    error
                );

                res.status(500).json({
                    message:
                        "Failed to create task."
                });
            }
        });

        // --------------------------------------------------
        // GET ALL TASKS
        // --------------------------------------------------

        app.get("/api/tasks", async (req, res) => {
            try {
                const tasks =
                    await tasksCollection
                        .find({})
                        .toArray();

                res.json(tasks);

            } catch (error) {
                console.error(
                    "Error getting tasks:",
                    error
                );

                res.status(500).json({
                    message:
                        "Failed to retrieve tasks."
                });
            }
        });

        // --------------------------------------------------
        // GET TASK BY ID
        // --------------------------------------------------

        app.get(
            "/api/tasks/:id",
            async (req, res) => {
                try {
                    const taskId =
                        new ObjectId(
                            req.params.id
                        );

                    const task =
                        await tasksCollection
                            .findOne({
                                _id: taskId
                            });

                    if (!task) {
                        return res.status(404).json({
                            message:
                                "Task not found."
                        });
                    }

                    res.json(task);

                } catch (error) {
                    console.error(
                        "Error getting task:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid task ID."
                    });
                }
            }
        );

        // --------------------------------------------------
        // UPDATE TASK
        // --------------------------------------------------

        app.put(
            "/api/tasks/:id",
            async (req, res) => {
                try {
                    const taskId =
                        new ObjectId(
                            req.params.id
                        );

                    const {
                        title,
                        description,
                        projectId,
                        assignedTo,
                        dueDate,
                        status
                    } = req.body;

                    if (
                        !title ||
                        !description ||
                        !projectId ||
                        !assignedTo ||
                        !dueDate ||
                        !status
                    ) {
                        return res.status(400).json({
                            message:
                                "Title, description, projectId, assignedTo, dueDate and status are required."
                        });
                    }

                    const result =
                        await tasksCollection
                            .updateOne(
                                {
                                    _id: taskId
                                },
                                {
                                    $set: {
                                        title,
                                        description,
                                        projectId,
                                        assignedTo,
                                        dueDate,
                                        status,
                                        updatedAt:
                                            new Date()
                                    }
                                }
                            );

                    if (
                        result.matchedCount === 0
                    ) {
                        return res.status(404).json({
                            message:
                                "Task not found."
                        });
                    }

                    res.json({
                        message:
                            "Task updated successfully!",
                        taskId:
                            req.params.id
                    });

                } catch (error) {
                    console.error(
                        "Error updating task:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid task ID."
                    });
                }
            }
        );

        // --------------------------------------------------
        // DELETE TASK
        // --------------------------------------------------

        app.delete(
            "/api/tasks/:id",
            async (req, res) => {
                try {
                    const taskId =
                        new ObjectId(
                            req.params.id
                        );

                    const result =
                        await tasksCollection
                            .deleteOne({
                                _id: taskId
                            });

                    if (
                        result.deletedCount === 0
                    ) {
                        return res.status(404).json({
                            message:
                                "Task not found."
                        });
                    }

                    res.json({
                        message:
                            "Task deleted successfully!",
                        taskId:
                            req.params.id
                    });

                } catch (error) {
                    console.error(
                        "Error deleting task:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid task ID."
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
            async (req, res) => {
                try {
                    const {
                        projectId,
                        studentId,
                        supervisorId,
                        comment,
                        rating
                    } = req.body;

                    if (
                        !projectId ||
                        !studentId ||
                        !supervisorId ||
                        !comment ||
                        rating === undefined
                    ) {
                        return res.status(400).json({
                            message:
                                "Project ID, student ID, supervisor ID, comment and rating are required."
                        });
                    }

                    const numericRating =
                        Number(rating);

                    if (
                        !Number.isInteger(
                            numericRating
                        ) ||
                        numericRating < 1 ||
                        numericRating > 5
                    ) {
                        return res.status(400).json({
                            message:
                                "Rating must be a whole number between 1 and 5."
                        });
                    }

                    const newFeedback = {
                        projectId,
                        studentId,
                        supervisorId,
                        comment,
                        rating:
                            numericRating,
                        createdAt:
                            new Date(),
                        updatedAt:
                            new Date()
                    };

                    const result =
                        await feedbackCollection
                            .insertOne(
                                newFeedback
                            );

                    res.status(201).json({
                        message:
                            "Feedback created successfully!",
                        feedbackId:
                            result.insertedId
                    });

                } catch (error) {
                    console.error(
                        "Error creating feedback:",
                        error
                    );

                    res.status(500).json({
                        message:
                            "Failed to create feedback."
                    });
                }
            }
        );

        // --------------------------------------------------
        // GET ALL FEEDBACK
        // --------------------------------------------------

        app.get(
            "/api/feedback",
            async (req, res) => {
                try {
                    const feedback =
                        await feedbackCollection
                            .find({})
                            .toArray();

                    res.json(feedback);

                } catch (error) {
                    console.error(
                        "Error getting feedback:",
                        error
                    );

                    res.status(500).json({
                        message:
                            "Failed to retrieve feedback."
                    });
                }
            }
        );

        // --------------------------------------------------
        // GET FEEDBACK BY ID
        // --------------------------------------------------

        app.get(
            "/api/feedback/:id",
            async (req, res) => {
                try {
                    const feedbackId =
                        new ObjectId(
                            req.params.id
                        );

                    const feedback =
                        await feedbackCollection
                            .findOne({
                                _id:
                                    feedbackId
                            });

                    if (!feedback) {
                        return res.status(404).json({
                            message:
                                "Feedback not found."
                        });
                    }

                    res.json(feedback);

                } catch (error) {
                    console.error(
                        "Error getting feedback:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid feedback ID."
                    });
                }
            }
        );

        // --------------------------------------------------
        // UPDATE FEEDBACK
        // --------------------------------------------------

        app.put(
            "/api/feedback/:id",
            async (req, res) => {
                try {
                    const feedbackId =
                        new ObjectId(
                            req.params.id
                        );

                    const {
                        projectId,
                        studentId,
                        supervisorId,
                        comment,
                        rating
                    } = req.body;

                    if (
                        !projectId ||
                        !studentId ||
                        !supervisorId ||
                        !comment ||
                        rating === undefined
                    ) {
                        return res.status(400).json({
                            message:
                                "Project ID, student ID, supervisor ID, comment and rating are required."
                        });
                    }

                    const numericRating =
                        Number(rating);

                    if (
                        !Number.isInteger(
                            numericRating
                        ) ||
                        numericRating < 1 ||
                        numericRating > 5
                    ) {
                        return res.status(400).json({
                            message:
                                "Rating must be a whole number between 1 and 5."
                        });
                    }

                    const result =
                        await feedbackCollection
                            .updateOne(
                                {
                                    _id:
                                        feedbackId
                                },
                                {
                                    $set: {
                                        projectId,
                                        studentId,
                                        supervisorId,
                                        comment,
                                        rating:
                                            numericRating,
                                        updatedAt:
                                            new Date()
                                    }
                                }
                            );

                    if (
                        result.matchedCount === 0
                    ) {
                        return res.status(404).json({
                            message:
                                "Feedback not found."
                        });
                    }

                    res.json({
                        message:
                            "Feedback updated successfully!",
                        feedbackId:
                            req.params.id
                    });

                } catch (error) {
                    console.error(
                        "Error updating feedback:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid feedback ID."
                    });
                }
            }
        );

        // --------------------------------------------------
        // DELETE FEEDBACK
        // --------------------------------------------------

        app.delete(
            "/api/feedback/:id",
            async (req, res) => {
                try {
                    const feedbackId =
                        new ObjectId(
                            req.params.id
                        );

                    const result =
                        await feedbackCollection
                            .deleteOne({
                                _id:
                                    feedbackId
                            });

                    if (
                        result.deletedCount === 0
                    ) {
                        return res.status(404).json({
                            message:
                                "Feedback not found."
                        });
                    }

                    res.json({
                        message:
                            "Feedback deleted successfully!",
                        feedbackId:
                            req.params.id
                    });

                } catch (error) {
                    console.error(
                        "Error deleting feedback:",
                        error
                    );

                    res.status(400).json({
                        message:
                            "Invalid feedback ID."
                    });
                }
            }
        );
        // ==================================================
        // START HTTP SERVER + WEBSOCKET SERVER
        // ==================================================

        const server = http.createServer(app);

        const wss = new WebSocketServer({
            server
        });

        // --------------------------------------------------
        // WEBSOCKET CONNECTION
        // --------------------------------------------------

        wss.on("connection", (ws) => {
            console.log(
                "WebSocket client connected!"
            );

            // Send connection message to new client
            ws.send(
                JSON.stringify({
                    type: "connection",
                    message:
                        "Connected to CampusFlow real-time server."
                })
            );

            // --------------------------------------------------
            // RECEIVE MESSAGE
            // --------------------------------------------------

            ws.on("message", (message) => {
                console.log(
                    "WebSocket message received:",
                    message.toString()
                );

                // --------------------------------------------------
                // BROADCAST MESSAGE TO ALL CONNECTED CLIENTS
                // --------------------------------------------------

                wss.clients.forEach((client) => {
                    if (
                        client.readyState === 1
                    ) {
                        client.send(
                            message.toString()
                        );
                    }
                });
            });

            // --------------------------------------------------
            // CLIENT DISCONNECTED
            // --------------------------------------------------

            ws.on("close", () => {
                console.log(
                    "WebSocket client disconnected."
                );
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