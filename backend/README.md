# NEXUS NIDS Backend API

Production-ready FastAPI/PostgreSQL backend for the NEXUS NIDS cybersecurity platform.

## Technology Stack

- **Framework**: FastAPI (async)
- **Database**: PostgreSQL with SQLAlchemy 2.0
- **ORM**: SQLAlchemy 2.0
- **Migrations**: Alembic
- **Authentication**: JWT with refresh tokens
- **WebSockets**: Real-time updates
- **Validation**: Pydantic v2
- **Testing**: Pytest

## Prerequisites

- Python 3.11+
- PostgreSQL 14+
- Node.js (for frontend)

## Installation

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Configuration

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Key configuration options:
- `DATABASE_URL`: PostgreSQL connection string
- `SECRET_KEY`: JWT signing key (minimum 32 characters)
- `CORS_ORIGINS`: Comma-separated list of allowed origins
- `API_HOST` / `API_PORT`: API server settings

## Database Setup

1. Create PostgreSQL database:
```bash
createdb nexus_nids
```

2. Create database user (if needed):
```bash
psql -c "CREATE USER nexus WITH PASSWORD 'nexus';"
psql -c "GRANT ALL PRIVILEGES ON DATABASE nexus_nids TO nexus;"
```

3. Run migrations:
```bash
export ALEMBIC_CONFIG=alembic.ini  # On Windows: set ALEMBIC_CONFIG=alembic.ini
alembic upgrade head
```

## Running the Server

### Development
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Production (Gunicorn)
```bash
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### With Docker
```bash
docker-compose up -d
```

## API Endpoints

All endpoints are prefixed with `/api/v1`.

### Authentication
- `POST /api/v1/auth/login` - Login with email/username and password
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout and revoke tokens
- `GET /api/v1/auth/me` - Get current user info

### Dashboard
- `GET /api/v1/dashboard/overview` - Get overview statistics
- `GET /api/v1/dashboard/traffic` - Traffic chart data
- `GET /api/v1/dashboard/threats` - Threat distribution
- `GET /api/v1/dashboard/top-entities` - Top IPs/ports
- `GET /api/v1/dashboard/events` - Network events
- `GET /api/v1/dashboard/flows` - Paginated flows with filters

### Alerts
- `GET /api/v1/alerts` - Get paginated alerts
- `GET /api/v1/alerts/stats` - Alert statistics
- `GET /api/v1/alerts/{id}` - Get specific alert
- `PATCH /api/v1/alerts/{id}` - Update alert status
- `POST /api/v1/alerts/{id}/notes` - Add investigation note
- `POST /api/v1/alerts/bulk` - Bulk actions on alerts

### ML Models
- `GET /api/v1/ml/models` - Get all models
- `GET /api/v1/ml/models/{type}` - Get specific model
- `GET /api/v1/ml/models/{type}/performance` - Model performance metrics
- `GET /api/v1/ml/models/{type}/feature-importance` - Feature importance
- `GET /api/v1/ml/comparison` - Model comparison data
- `GET /api/v1/ml/detections` - Detection results
- `GET /api/v1/ml/threats/{id}` - Threat analysis

### Datasets
- `GET /api/v1/datasets` - Get all datasets
- `GET /api/v1/datasets/{id}` - Get dataset
- `GET /api/v1/datasets/{id}/preview` - Get dataset preview
- `POST /api/v1/datasets` - Upload dataset
- `PATCH /api/v1/datasets/{id}` - Update dataset
- `DELETE /api/v1/datasets/{id}` - Delete dataset

### Topology
- `GET /api/v1/topology` - Get network topology
- `GET /api/v1/topology/nodes/{id}` - Get specific node
- `GET /api/v1/topology/nodes/{id}/details` - Get node details with alerts

### Reports
- `GET /api/v1/reports/configs` - Get report templates
- `POST /api/v1/reports` - Generate new report
- `GET /api/v1/reports/settings` - Get app settings
- `PATCH /api/v1/reports/settings` - Update settings

### WebSocket
- `WS /api/v1/ws` - Real-time updates
- Subscribe topics: `flows`, `alerts`, `threats`, `traffic`, `topology`, `models`, `system`

### Health
- `GET /api/v1/health` - Health check

## Frontend Integration

The backend provides demo data marked with `is_demo=true`. To integrate with real data:

1. Disable demo mode in settings
2. Populate database with real network traffic data
3. Run detection models against real data
4. Update frontend to use backend data instead of constants

## API Documentation

Swagger UI: http://localhost:8000/docs
Redoc: http://localhost:8000/redoc

## Testing

```bash
cd backend
pytest tests/ -v --cov=app --cov-report=html
```

## Project Structure

```
backend/
├── app/
│   ├── api/
│   │   └── routes/          # API route handlers
│   ├── core/
│   │   ├── config.py        # Application settings
│   │   ├── database.py      # Database connection
│   │   └── security.py      # Auth/security utilities
│   ├── models/              # SQLAlchemy models
│   ├── schemas/             # Pydantic schemas
│   ├── services/            # Business logic
│   ├── websocket/           # WebSocket handlers
│   └── main.py              # FastAPI app
├── alembic/                 # Database migrations
├── tests/                   # Test files
├── requirements.txt
├── .env.example
├── alembic.ini
└── README.md
```

## WebSocket Usage Example

```javascript
const ws = new WebSocket('ws://localhost:8000/api/v1/ws');

ws.onopen = () => {
  ws.send(JSON.stringify({ type: 'subscribe', topic: 'alerts' }));
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'new_alert') {
    console.log('New alert:', data.data);
  }
};
```

## License

MIT License