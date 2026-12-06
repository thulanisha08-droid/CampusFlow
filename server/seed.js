
require("dotenv").config();

const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");

const DB_NAME = process.env.MONGODB_DB_NAME || "CampusFlowDB";

const DEMO_USERS = [
    {
        name: "CampusFlow Admin",
        email: "admin@campusflow.com",
        password: "ADMIN123456",
        role: "Admin"
    },
    {
        name: "CampusFlow Supervisor",
        email: "supervisor.test@campusflow.com",
        password: "Supervisor@123",
        role: "Supervisor"
    },
    {
        name: "Test Student",
        email: "teststudent@campusflow.com",
        password: "ChooseYourOwnTestPassword123!",
        role: "Student"
    }
];

async function main() {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is missing.");
    }

    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();

        const db = client.db(DB_NAME);

        const users = db.collection("users");
        const projects = db.collection("projects");
        const tasks = db.collection("tasks");
        const feedback = db.collection("feedback");

        // Create demo accounts if they do not already exist.
        const accounts = {};

        for (const user of DEMO_USERS) {
            const email = user.email.trim().toLowerCase();

            let existingUser = await users.findOne({ email });

            if (!existingUser) {
                const hashedPassword = await bcrypt.hash(
                    user.password,
                    10
                );

                const result = await users.insertOne({
                    name: user.name,
                    email,
                    password: hashedPassword,
                    role: user.role,
                    createdAt: new Date(),
                    updatedAt: new Date()
                });

                existingUser = await users.findOne({
                    _id: result.insertedId
                });

                console.log(`Created ${user.role} account: ${email}`);
            } else {
                console.log(`Existing account found: ${email}`);

                if (existingUser.role !== user.role) {
                    throw new Error(
                        `Incorrect role for ${email}. Expected ${user.role}.`
                    );
                }
            }

            accounts[user.role] = existingUser;
        }

        const admin = accounts.Admin;
        const supervisor = accounts.Supervisor;
        const student = accounts.Student;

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

        // Create sample Supervisor feedback.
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

        // Create sample Admin feedback.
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

        console.log("\n==================================");
        console.log("CampusFlow database seeded!");
        console.log("Database:", DB_NAME);
        console.log("Admin:", admin.email);
        console.log("Supervisor:", supervisor.email);
        console.log("Student:", student.email);
        console.log("Sample project, task and feedback checked.");
        console.log("Existing account passwords were not changed.");
        console.log("==================================");

    } finally {
        await client.close();
    }
}

main().catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
});
