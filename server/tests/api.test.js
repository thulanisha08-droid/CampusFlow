const { test } = require("node:test");
const assert = require("node:assert/strict");

const BASE_URL = process.env.API_BASE_URL || "http://localhost:5000";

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

// Test 2: Projects API should reject unauthenticated users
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