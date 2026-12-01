
const { test } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

require("dotenv").config();

const BASE_URL = process.env.API_BASE_URL || "http://localhost:5000";

// Generate test JWT tokens for role-based API testing
function createTestToken(role) {
    return jwt.sign(
        {
            userId: "test-user-id",
            name: "Test User",
            email: "test@example.com",
            role
        },
        process.env.JWT_SECRET,
        { expiresIn: "5m" }
    );
}

// Helper function to send API requests
async function sendRequest(path, options = {}) {
    const response = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const body = await response.json();

    return { response, body };
}

// Test 1: Backend health check
test("Backend should respond successfully", async () => {
    const { response, body } = await sendRequest("/");

    assert.equal(response.status, 200);
    assert.equal(
        body.message,
        "CampusFlow backend is running successfully!"
    );
});

// Test 2: Projects API should require authentication
test("Projects API should require authentication", async () => {
    const { response, body } = await sendRequest("/api/projects");

    assert.equal(response.status, 401);
    assert.equal(body.message, "Access token required.");
});

// Test 3: Users API should require authentication
test("Users API should require authentication", async () => {
    const { response, body } = await sendRequest("/api/users");

    assert.equal(response.status, 401);
    assert.equal(body.message, "Access token required.");
});

// Test 4: Registration should reject missing fields
test("Registration should reject empty input", async () => {
    const { response, body } = await sendRequest(
        "/api/auth/register",
        {
            method: "POST",
            body: JSON.stringify({})
        }
    );

    assert.equal(response.status, 400);
    assert.equal(
        body.message,
        "Name, email and password are required."
    );
});

// Test 5: Login should reject missing fields
test("Login should reject empty input", async () => {
    const { response, body } = await sendRequest(
        "/api/auth/login",
        {
            method: "POST",
            body: JSON.stringify({})
        }
    );

    assert.equal(response.status, 400);
    assert.equal(
        body.message,
        "Email and password are required."
    );
});

// Test 6: Tasks API should require authentication
test("Tasks API should require authentication", async () => {
    const { response, body } = await sendRequest("/api/tasks");

    assert.equal(response.status, 401);
    assert.equal(body.message, "Access token required.");
});

// Test 7: Feedback API should require authentication
test("Feedback API should require authentication", async () => {
    const { response, body } = await sendRequest("/api/feedback");

    assert.equal(response.status, 401);
    assert.equal(body.message, "Access token required.");
});

// Test 8: Projects API should reject invalid tokens
test("Projects API should reject invalid JWT tokens", async () => {
    const { response, body } = await sendRequest("/api/projects", {
        headers: {
            Authorization: "Bearer invalid.token.value"
        }
    });

    assert.equal(response.status, 403);
    assert.equal(body.message, "Invalid or expired token.");
});

// Test 9: Current user API should require authentication
test("Current user API should require authentication", async () => {
    const { response, body } = await sendRequest("/api/auth/me");

    assert.equal(response.status, 401);
    assert.equal(body.message, "Access token required.");
});

// Test 10: Supervisors API should require authentication
test("Supervisors API should require authentication", async () => {
    const { response, body } = await sendRequest("/api/supervisors");

    assert.equal(response.status, 401);
    assert.equal(body.message, "Access token required.");
});

// Test 11: Students should not access Admin-only User Management
test("Student should be denied access to Users API", async () => {
    const token = createTestToken("Student");

    const { response, body } = await sendRequest("/api/users", {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    assert.equal(response.status, 403);
    assert.equal(
        body.message,
        "Access denied. Admin permission required."
    );
});

// Test 12: Supervisors should not access Admin-only User Management
test("Supervisor should be denied access to Users API", async () => {
    const token = createTestToken("Supervisor");

    const { response, body } = await sendRequest("/api/users", {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    assert.equal(response.status, 403);
    assert.equal(
        body.message,
        "Access denied. Admin permission required."
    );
});

// Test 13: Students should not create initial feedback
test("Student should not be allowed to create initial feedback", async () => {
    const token = createTestToken("Student");

    const { response, body } = await sendRequest("/api/feedback", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            projectId: "507f1f77bcf86cd799439011",
            comment: "Test feedback",
            rating: 5
        })
    });

    assert.equal(response.status, 403);
    assert.equal(
        body.message,
        "Only Admins and Supervisors can create feedback."
    );
});

// Test 14: Students should not update initial feedback
test("Student should not be allowed to update initial feedback", async () => {
    const token = createTestToken("Student");

    const { response, body } = await sendRequest(
        "/api/feedback/507f1f77bcf86cd799439011",
        {
            method: "PUT",
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                comment: "Updated feedback",
                rating: 4
            })
        }
    );

    assert.equal(response.status, 403);
    assert.equal(
        body.message,
        "You are not authorised to update feedback."
    );
});

// Test 15: Students should not delete initial feedback
test("Student should not be allowed to delete initial feedback", async () => {
    const token = createTestToken("Student");

    const { response, body } = await sendRequest(
        "/api/feedback/507f1f77bcf86cd799439011",
        {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    assert.equal(response.status, 403);
    assert.equal(
        body.message,
        "You are not authorised to delete feedback."
    );
});

