# CampusFlow – Smart Academic Project Management and Collaboration System

CampusFlow is a full-stack web application designed to simplify academic project management and collaboration between Students, Supervisors and Administrators.

The system provides project management, task tracking, feedback management, user management and role-based access control through a centralized platform.

## 1. Project Information

**Project Name:** CampusFlow – Smart Academic Project Management and Collaboration System

**Project Type:** Full-Stack Web Application

**GitHub Repository:** https://github.com/thulanisha08-droid/CampusFlow

## 2. Technologies Used

| Component | Technology |
|---|---|
| Frontend | React.js, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Authentication | JWT |
| Password Security | bcryptjs |
| Real-Time Communication | WebSocket |
| Containerization | Docker |
| Container Management | Docker Compose |
| Version Control | Git and GitHub |
| CI/CD | GitHub Actions |

## 3. Main System Features

### Admin
- Manage system users.
- Manage and monitor academic projects.
- Access administrative feedback functions.
- View and manage system information.

### Student
- Register and log in to the system.
- Create and manage academic projects.
- Create and manage project tasks.
- View supervisor and administrator feedback.
- Reply to feedback.

### Supervisor
- Log in to the system.
- View assigned student projects.
- Provide feedback to students.
- Participate in project feedback discussions.

### General Features
- JWT-based authentication.
- Role-based access control.
- Password hashing.
- Project and task management.
- Feedback and reply management.
- Real-time communication using WebSocket.
- MongoDB data persistence.

## 4. System Requirements

Install the following software before running CampusFlow:

- Git
- Docker Desktop
- A modern web browser
- Internet connection

Make sure Docker Desktop is running before executing the Docker commands.

## 5. Installation and Setup

### Step 1: Clone the Repository

Open a terminal and run:

```bash
git clone https://github.com/thulanisha08-droid/CampusFlow.git
```

Navigate into the project directory:

```bash
cd CampusFlow
```

### Step 2: Configure Environment Variables

Create the backend environment file by copying the example file.

For Windows PowerShell:

```powershell
Copy-Item .\server\.env.example .\server\.env
```

Open `server/.env` and configure the following variables:

```env
MONGODB_URI=mongodb://mongodb:27017/CampusFlowDB
MONGODB_DB_NAME=CampusFlowDB
JWT_SECRET=replace_with_a_long_random_secret
```

Replace the JWT secret placeholder with your own long, randomly generated secret.

**Important:**
- Do not upload your actual `.env` file to GitHub.
- Do not share your JWT secret.
- The `.env.example` file is provided as a configuration template.

### Step 3: Validate Docker Compose

From the main CampusFlow project directory, run:

```bash
docker compose config --quiet
```

If the command returns without an error, the Docker Compose configuration is valid.

### Step 4: Build and Start the Application

Run:

```bash
docker compose up -d --build
```

Docker Compose will build and start the three services:

1. Frontend container
2. Backend container
3. MongoDB container

### Step 5: Verify the Containers

Run:

```bash
docker compose ps
```

Ensure all three containers show an `Up` status.

### Step 6: Seed the Database

Run the following command from the main project directory:

```bash
docker compose exec backend npm run seed
```

The seed program automatically creates demo accounts if they do not already exist and inserts sample project, task and feedback records.

The database will be initialized with sample data for testing.

**Note:** Existing accounts are not overwritten, and their passwords are not changed by the seed program.

## 6. Demo Login Accounts

Use the following credentials when testing a fresh installation where the seed program has created the accounts.

| Role | Email | Password |
|---|---|---|
| Admin | admin@campusflow.com | ADMIN123456 |
| Supervisor | supervisor.test@campusflow.com | Supervisor@123 |
| Student | teststudent@campusflow.com | ChooseYourOwnTestPassword123! |

**Important:** These are demonstration credentials for local testing only. Change them before using the application in a real environment.

If an account already exists in the database, the seed program will not reset its password.

## 7. Accessing the Application

After successfully starting the containers, access CampusFlow through:

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |
| MongoDB | mongodb://localhost:27018 |

The MongoDB connection can also be accessed through MongoDB Compass using:

```text
mongodb://localhost:27018
```

The database name is:

```text
CampusFlowDB
```

## 8. Running Tests

To execute the backend automated tests:

```bash
cd server
npm install
npm test
```

The backend test suite uses Node.js test functionality.

To run the tests inside the running Docker backend container:

```bash
docker compose exec backend npm test
```

## 9. Docker Management Commands

**View running containers:**

```bash
docker compose ps
```

**View application logs:**

```bash
docker compose logs
```

**View backend logs:**

```bash
docker compose logs backend
```

**View frontend logs:**

```bash
docker compose logs frontend
```

**Restart the application:**

```bash
docker compose restart
```

**Stop the containers:**

```bash
docker compose down
```

The MongoDB data is stored in a Docker named volume, so stopping the containers using `docker compose down` does not remove the database data.

**Important:** Avoid using `docker compose down -v` unless you intentionally want to delete the database volume and its stored data.

## 10. Troubleshooting

### Issue 1: Missing `.env` File

If Docker reports that `server/.env` cannot be found, create it using:

```powershell
Copy-Item .\server\.env.example .\server\.env
```

Then configure the JWT secret.

### Issue 2: MongoDB Connection Error

Make sure the MongoDB container is running:

```bash
docker compose ps
```

If necessary, restart the application:

```bash
docker compose restart
```

Check the backend logs:

```bash
docker compose logs backend
```

### Issue 3: Invalid Email or Password

For a fresh installation, run the database seed program:

```bash
docker compose exec backend npm run seed
```

Check that you are using the correct demo credentials.

Remember that the seed program does not reset existing account passwords.

### Issue 4: Port Already in Use

If a port is already being used by another application, stop the conflicting service or configure an available port in `docker-compose.yml`.

## 11. Database Storage

CampusFlow uses MongoDB as its database.

MongoDB runs inside a dedicated Docker container and stores its data using the `mongodb_data` Docker named volume.

The database contains the following main collections:

- `users`
- `projects`
- `tasks`
- `feedback`

The Docker volume allows database records to persist when containers are stopped and restarted.

## 12. CI/CD

CampusFlow uses GitHub Actions to automate development checks and build processes.

The CI workflow includes:
- Dependency installation.
- Frontend linting.
- Frontend production build.
- Backend automated testing.
- Docker image building.

The project also includes a Continuous Deployment workflow using a self-hosted runner.

## 13. Project Repository

GitHub Repository:

https://github.com/thulanisha08-droid/CampusFlow

---

**CampusFlow – Smart Academic Project Management and Collaboration System**

Developed as part of the MAL3020 Full-Stack Development Assessment 2.

## Project Author

**Thulasi Vijayaraj**

BSSE2509287



---

*CampusFlow – Plan smarter. Work better. Achieve more.*
