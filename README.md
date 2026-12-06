# CampusFlow – Smart Academic Project Management and Collaboration System

CampusFlow is a full-stack web application designed to simplify academic project management and collaboration between students, supervisors and administrators. It provides a centralised platform for managing academic projects, tasks, feedback and real-time notifications.

## Project Overview

CampusFlow aims to improve communication, organisation and project monitoring within an academic environment. The system provides role-based access to ensure that each user can access the features and information relevant to their responsibilities.

## User Roles

- **Admin:** Manages users, supervises system activities and provides feedback.
- **Supervisor:** Manages assigned academic projects, monitors student progress and provides feedback.
- **Student:** Creates and manages projects, organises tasks, communicates with supervisors and responds to feedback.

## Main Features

- User authentication and role-based authorisation.
- Student registration and login.
- Admin user management.
- Academic project creation, viewing, updating and deletion (CRUD).
- Task creation and management.
- Project supervisor assignment.
- Feedback management and replies.
- Real-time notifications using WebSockets.
- Secure API endpoints with JWT authentication.
- MongoDB data persistence.

## Technology Stack

| Component               | Technology                      |
| ----------------------- | ------------------------------- |
| Frontend                | React.js, JavaScript, HTML, CSS |
| Backend                 | Node.js, Express.js             |
| Database                | MongoDB                         |
| Authentication          | JSON Web Token (JWT)            |
| Real-time Communication | WebSocket                       |
| Containerisation        | Docker                          |
| Container Management    | Docker Compose                  |
| Version Control         | Git and GitHub                  |
| CI/CD                   | GitHub Actions                  |

## System Architecture

CampusFlow uses a three-tier architecture:

1. **Frontend:** React.js provides the user interface.
2. **Backend:** Node.js and Express.js handle API requests, authentication and business logic.
3. **Database:** MongoDB stores user, project, task and feedback information.

Docker Compose manages the frontend, backend and database as separate containers.

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- Node.js and npm
- Git
- Docker Desktop
- Visual Studio Code (recommended)

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/thulanisha08-droid/CampusFlow.git
```

**2. Navigate to the project folder**

```bash
cd CampusFlow
```

**3. Configure environment variables**

Create the required `.env` file inside the `server` directory.

Configure the environment variables required by the backend, including:

- `MONGODB_URI`
- `MONGODB_DB_NAME`
- `JWT_SECRET`

Use your own secure values and never commit environment files or credentials to GitHub.

### Run Using Docker Compose (Recommended)

From the project root directory, execute:

```bash
docker compose up -d --build
```

Docker Compose starts the three services:

| Service  | Local URL                                      |
| -------- | ---------------------------------------------- |
| Frontend | [http://localhost:5173](http://localhost:5173) |
| Backend  | [http://localhost:5000](http://localhost:5000) |
| MongoDB  | localhost:27018                                |

To check running containers:

```bash
docker ps
```

To stop the application:

```bash
docker compose down
```

The MongoDB data is stored using a Docker named volume for persistence.

## Running Automated Tests

Backend automated tests can be executed using:

```bash
cd server
npm test
```

The automated test suite covers API authentication, registration validation, project access, task access, feedback permissions and other security-related scenarios.

## CI/CD Pipeline

CampusFlow uses GitHub Actions to automate the development and deployment workflow.

**Continuous Integration (CI):**

- Installs project dependencies.
- Performs frontend linting.
- Builds the frontend.
- Executes backend automated tests.
- Builds Docker images.

**Continuous Deployment (CD):**

- Uses a self-hosted GitHub Actions runner.
- Deploys the application to the development laptop.
- Rebuilds and starts the services using Docker Compose after successful CI checks on the configured branch.

## Repository


## Environment Configuration

The `.env` file is excluded from the repository for security reasons.

After cloning the repository:

1. Navigate to the `server` directory.
2. Copy `.env.example` and rename the copy to `.env`.
3. Configure the required environment variables:

```env
MONGODB_URI=mongodb://mongodb:27017
MONGODB_DB_NAME=CampusFlowDB
JWT_SECRET=your_own_secure_random_secret
```

4. Save the `.env` file.
5. Return to the project root directory.

## Run CampusFlow Using Docker

Execute:

```bash
docker compose up -d --build
```

Once the containers are running, access:

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

To verify the containers:

```bash
docker ps
```

## Access MongoDB Using MongoDB Compass

Connect using:

```text
mongodb://localhost:27018
```

Select the `CampusFlowDB` database to inspect the available collections and records.
GitHub: [https://github.com/thulanisha08-droid/CampusFlow](https://github.com/thulanisha08-droid/CampusFlow)

## Project Author

**Thulasi Vijayaraj**

BSSE2509287



---

*CampusFlow – Plan smarter. Work better. Achieve more.*
