
const TASK_STATUSES = [
    "Not Started",
    "In Progress",
    "Completed"
];

// Normalise email addresses
function normalizeEmail(email) {
    return email.trim().toLowerCase();
}

// Validate task status
function isValidTaskStatus(status) {
    return TASK_STATUSES.includes(status);
}

// Validate feedback rating
function isValidRating(rating) {
    const numericRating = Number(rating);

    return (
        Number.isInteger(numericRating) &&
        numericRating >= 1 &&
        numericRating <= 5
    );
}

// Get project access filter based on user role
function getProjectAccessFilter(role, userId) {
    if (role === "Admin") {
        return {};
    }

    if (role === "Student") {
        return { createdBy: userId };
    }

    if (role === "Supervisor") {
        return { supervisorId: userId };
    }

    return null;
}

module.exports = {
    normalizeEmail,
    isValidTaskStatus,
    isValidRating,
    getProjectAccessFilter
};
