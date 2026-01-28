# FitForge Backend

Production-ready Node.js/Express backend with PostgreSQL database for the FitForge fitness tracking application.

## 🚀 Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (v20.10+)
- [Docker Compose](https://docs.docker.com/compose/install/) (v2.0+)

### Running Locally

1. **Clone and navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Copy environment file (optional - defaults work out of the box):**
   ```bash
   cp .env.example .env
   # Edit .env if you need custom configuration
   ```

3. **Start everything with a single command:**
   ```bash
   ./start.sh
   ```

   This will:
   - Start PostgreSQL database
   - Initialize database schema and seed data
   - Start the Node.js backend API
   - Wait for all services to be healthy

4. **Access the API:**
   - API Base URL: `http://localhost:8001/api`
   - Health Check: `http://localhost:8001/health`

### Stopping the Application

```bash
./stop.sh
```

### Reset Database

To reset the database to initial state with seed data:

```bash
./reset-db.sh
```

---

## 📁 Project Structure

```
backend/
├── docker-compose.yml    # Container orchestration
├── Dockerfile            # Backend container image
├── start.sh              # One-command start script
├── stop.sh               # Graceful shutdown script
├── reset-db.sh           # Database reset utility
├── .env.example          # Environment template
├── package.json          # Node.js dependencies
├── server.js             # Server entry point
├── app.js                # Express application
├── config/
│   └── db.js             # Database connection pool
├── controllers/          # Route handlers
│   ├── aiController.js
│   ├── authController.js
│   ├── exerciseController.js
│   ├── foodController.js
│   ├── logController.js
│   ├── userController.js
│   └── workoutController.js
├── middleware/
│   └── auth.js           # JWT authentication
├── routes/               # API route definitions
│   ├── index.js
│   ├── ai.js
│   ├── auth.js
│   ├── exercises.js
│   ├── food.js
│   ├── logs.js
│   ├── users.js
│   └── workouts.js
└── scripts/
    ├── schema.sql        # Database schema
    └── seed_data.sql     # Initial seed data
```

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/refresh` | Refresh access token |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/profile` | Get user profile |
| PUT | `/api/users/profile` | Update user profile |

### Workouts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/workouts` | List all workouts |
| GET | `/api/workouts/:id` | Get workout details |
| POST | `/api/workouts` | Create custom workout |

### Exercises
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/exercises` | List all exercises |
| GET | `/api/exercises/:id` | Get exercise details |

### Logs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/logs` | Get workout logs |
| POST | `/api/logs` | Log a workout |
| GET | `/api/logs/weight` | Get weight history |
| POST | `/api/logs/weight` | Log weight |

### AI Workouts
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/generate-workout` | Generate AI workout |

### Food/Nutrition
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/food/search` | Search food database |
| POST | `/api/food/log` | Log food intake |

---

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|----------|
| `NODE_ENV` | Environment mode | `production` |
| `PORT` | Server port | `8001` |
| `PGUSER` | PostgreSQL username | `fitforge_user` |
| `PGPASSWORD` | PostgreSQL password | `fitforge_pass123` |
| `PGHOST` | PostgreSQL host | `postgres` |
| `PGPORT` | PostgreSQL port | `5432` |
| `PGDATABASE` | Database name | `fitforge_db` |
| `JWT_SECRET` | JWT signing secret | (required) |
| `JWT_EXPIRATION` | Token expiration | `24h` |
| `EMERGENT_LLM_KEY` | AI integration key | (optional) |

---

## 🛠️ Development

### Running Without Docker

If you prefer to run without Docker:

1. **Install PostgreSQL 15+** and create database:
   ```sql
   CREATE USER fitforge_user WITH PASSWORD 'fitforge_pass123';
   CREATE DATABASE fitforge_db OWNER fitforge_user;
   ```

2. **Initialize database:**
   ```bash
   psql -U fitforge_user -d fitforge_db -f scripts/schema.sql
   psql -U fitforge_user -d fitforge_db -f scripts/seed_data.sql
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Update `.env` with local database settings:**
   ```env
   PGHOST=localhost
   ```

5. **Start the server:**
   ```bash
   npm start
   # or for development with auto-reload:
   npm run dev
   ```

### Viewing Logs

```bash
# All services
docker compose logs -f

# Backend only
docker compose logs -f backend

# Database only
docker compose logs -f postgres
```

---

## 🚢 Production Deployment

### Security Checklist

- [ ] Change all default passwords in `.env`
- [ ] Set strong `JWT_SECRET` (32+ characters)
- [ ] Configure `CORS_ORIGIN` for your domains only
- [ ] Use HTTPS/TLS termination
- [ ] Enable database connection SSL
- [ ] Set `NODE_ENV=production`

### Scaling

For horizontal scaling, consider:
- Using a managed PostgreSQL service (AWS RDS, Google Cloud SQL)
- Running multiple backend containers behind a load balancer
- Adding Redis for session/cache management

---

## 📝 License

MIT License
