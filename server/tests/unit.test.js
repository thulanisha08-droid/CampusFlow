
const { test } = require("node:test");
const assert = require("node:assert");

const {
    normalizeEmail,
    isValidTaskStatus,
    isValidRating,
    getProjectAccessFilter
} = require("../utils");

// 1. Email normalisation
test("should convert email to lowercase and remove spaces", () => {
    assert.strictEqual(
        normalizeEmail(" STUDENT@GMAIL.COM "),
        "student@gmail.com"
    );
});

// 2. Valid task status
test("should accept a valid task status", () => {
    assert.strictEqual(
        isValidTaskStatus("In Progress"),
        true
    );
});

// 3. Invalid task status
test("should reject an invalid task status", () => {
    assert.strictEqual(
        isValidTaskStatus("Pending"),
        false
    );
});

// 4. Valid feedback rating
test("should accept a rating between 1 and 5", () => {
    assert.strictEqual(isValidRating(5), true);
});

// 5. Invalid feedback rating
test("should reject a rating outside 1 to 5", () => {
    assert.strictEqual(isValidRating(6), false);
});

// 6. Admin project access
test("should allow Admin to view all projects", () => {
    assert.deepStrictEqual(
        getProjectAccessFilter("Admin", "admin123"),
        {}
    );
});

// 7. Student project access
test("should filter projects by Student ID", () => {
    assert.deepStrictEqual(
        getProjectAccessFilter("Student", "student123"),
        { createdBy: "student123" }
    );
});

// 8. Supervisor project access
test("should filter projects by Supervisor ID", () => {
    assert.deepStrictEqual(
        getProjectAccessFilter("Supervisor", "supervisor123"),
        { supervisorId: "supervisor123" }
    );
});

// 9. Reject unauthorised role
test("should reject an unauthorised role", () => {
    assert.strictEqual(
        getProjectAccessFilter("Guest", "guest123"),
        null
    );
});

