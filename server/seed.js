
require("dotenv").config();

const { MongoClient } = require("mongodb");

const DB_NAME = process.env.MONGODB_DB_NAME || "CampusFlowDB";

async function main() {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is missing from .env");
    }

    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();

        const db = client.db(DB_NAME);

        const users = db.collection("users");
        const projects = db.collection("projects");
        const tasks = db.collection("tasks");
        const feedback = db.collection("feedback");

        // Find your existing test accounts.
        const admin = await users.findOne({
            email: "admin@campusflow.com"
        });

        const supervisor = await users.findOne({
            email: "supervisor.test@campusflow.com"
        });

        const student = await users.findOne({
            email: "teststudent@campusflow.com"
        });

        // Check that all accounts exist and have the correct roles.
        if (!admin || !supervisor || !student) {
            throw new Error(
                "One or more test accounts were not found. Check the emails in MongoDB."
            );
        }

        if (
            admin.role !== "Admin" ||
            supervisor.role !== "Supervisor" ||
            student.role !== "Student"
        ) {
            throw new Error(
                "The test accounts do not have the expected roles. Please check MongoDB."
            );
        }

        const adminId = admin._id.toString();
        const supervisorId = supervisor._id.toString();
        const studentId = student._id.toString();

        const now = new Date();

        // Create sample project.
        await projects.updateOne(
            {
                title: "CampusFlow Sample Project",
                createdBy: studentId
            },
            {
                $setOnInsert: {
                    title: "CampusFlow Sample Project",
                    description:
                        "Sample academic project for testing CampusFlow.",
                    studentId,
                    supervisorId,
                    status: "In Progress",
                    createdBy: studentId,
                    createdAt: now,
                    updatedAt: now
                }
            },
            { upsert: true }
        );

        const project = await projects.findOne({
            title: "CampusFlow Sample Project",
            createdBy: studentId
        });

        const projectId = project._id.toString();

        // Create sample task.
        await tasks.updateOne(
            {
                title: "Prepare Project Documentation",
                projectId
            },
            {
                $setOnInsert: {
                    title: "Prepare Project Documentation",
                    description:
                        "Prepare the initial project documentation and requirements.",
                    projectId,
                    assignedTo: studentId,
                    studentId,
                    supervisorId,
                    dueDate: new Date(
                        Date.now() + 7 * 24 * 60 * 60 * 1000
                    ).toISOString().slice(0, 10),
                    status: "In Progress",
                    createdBy: studentId,
                    createdByRole: "Student",
                    createdAt: now,
                    updatedAt: now
                }
            },
            { upsert: true }
        );

        // Create Supervisor feedback with sample replies.
        await feedback.updateOne(
            {
                projectId,
                createdBy: supervisorId,
                comment: "Good progress. Please improve the system design."
            },
            {
                $setOnInsert: {
                    projectId,
                    studentId,
                    supervisorId,
                    comment:
                        "Good progress. Please improve the system design.",
                    rating: 4,
                    createdBy: supervisorId,
                    createdByRole: "Supervisor",
                    replies: [
                        {
                            userId: studentId,
                            userName: student.name,
                            userRole: "Student",
                            comment:
                                "Thank you. I will update the system design.",
                            createdAt: now
                        },
                        {
                            userId: adminId,
                            userName: admin.name,
                            userRole: "Admin",
                            comment:
                                "Please include the revised design in the next review.",
                            createdAt: now
                        }
                    ],
                    createdAt: now,
                    updatedAt: now
                }
            },
            { upsert: true }
        );

        // Create Admin feedback.
        await feedback.updateOne(
            {
                projectId,
                createdBy: adminId,
                comment: "Please keep your project milestones updated."
            },
            {
                $setOnInsert: {
                    projectId,
                    studentId,
                    supervisorId,
                    comment:
                        "Please keep your project milestones updated.",
                    rating: 5,
                    createdBy: adminId,
                    createdByRole: "Admin",
                    replies: [],
                    createdAt: now,
                    updatedAt: now
                }
            },
            { upsert: true }
        );

        console.log("==================================");
        console.log("CampusFlow database seeded!");
        console.log("Database:", DB_NAME);
        console.log("Admin:", admin.email);
        console.log("Supervisor:", supervisor.email);
        console.log("Student:", student.email);
        console.log("Sample project created or already exists.");
        console.log("Sample task created or already exists.");
        console.log("Sample feedback created or already exists.");
        console.log("Existing passwords were not changed.");
        console.log("==================================");

    } finally {
        await client.close();
    }
}

main().catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
});

