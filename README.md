# SkillXchange MVP

A peer-to-peer skill exchange platform where users can teach and learn skills through live video sessions.

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (Next.js)     │◄──►│   (Node.js)     │◄──►│   (PostgreSQL)  │
│                 │    │                 │    │                 │
│ - Landing       │    │ - Auth API      │    │ - Users         │
│ - Auth          │    │ - Matching      │    │ - Skills        │
│ - Marketplace   │    │ - Sessions      │    │ - Sessions      │
│ - Sessions      │    │ - AI Coach      │    │ - Credits       │
│ - Wallet        │    │ - WebRTC        │    │ - Ratings       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         └──────────────►│   Redis        │◄─────────────┘
                        │                 │
                        │ - Presence      │
                        │ - Signaling     │
                        └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- PostgreSQL (via Docker)
- Redis (via Docker)

### Environment Setup

1. **Clone and setup**:
```bash
git clone <repository-url>
cd skill-exchange
```

2. **Environment variables**:
```bash
# Copy environment files
cp .env.example .env
cp frontend/.env.example frontend/.env
```

3. **Start services**:
```bash
# Start all services (PostgreSQL, Redis, Backend, Frontend)
docker-compose up -d

# Or start individually:
docker-compose up -d postgres redis
npm run dev:backend
npm run dev:frontend
```

4. **Database setup**:
```bash
# Run migrations
npm run db:migrate

# Seed database
npm run db:seed
```

5. **Access the application**:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### Development Commands

```bash
# Backend
npm run dev:backend          # Start backend in dev mode
npm run build:backend        # Build backend
npm run test:backend         # Run backend tests
npm run lint:backend         # Lint backend code

# Frontend
npm run dev:frontend         # Start frontend in dev mode
npm run build:frontend       # Build frontend
npm run test:frontend        # Run frontend tests
npm run lint:frontend        # Lint frontend code

# Database
npm run db:migrate           # Run migrations
npm run db:seed              # Seed database
npm run db:reset             # Reset database
npm run db:studio            # Open Prisma Studio

# Docker
docker-compose up -d         # Start all services
docker-compose down          # Stop all services
docker-compose logs -f       # View logs
```

## 📁 Project Structure

```
skill-exchange/
├── backend/                 # Node.js + TypeScript backend
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Auth, validation, rate limiting
│   │   ├── services/        # Business logic
│   │   ├── models/          # Prisma models
│   │   ├── utils/           # Utilities
│   │   └── server.ts        # Main server file
│   ├── prisma/              # Database schema & migrations
│   ├── tests/               # Jest tests
│   └── package.json
├── frontend/                # Next.js + TypeScript frontend
│   ├── src/
│   │   ├── app/             # App router pages
│   │   ├── components/      # React components
│   │   ├── lib/             # Utilities & configs
│   │   ├── hooks/           # Custom hooks
│   │   └── types/           # TypeScript types
│   ├── public/              # Static assets
│   └── package.json
├── docker-compose.yml       # Local development services
├── Dockerfile.backend       # Backend container
├── Dockerfile.frontend      # Frontend container
├── terraform/               # Infrastructure as code
└── .github/                 # GitHub Actions CI/CD
```

## 🔧 Environment Variables

### Backend (.env)
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/skillxchange"

# JWT
JWT_SECRET="your-super-secret-jwt-key"

# Redis
REDIS_URL="redis://localhost:6379"

# OpenAI (optional)
OPENAI_API_KEY="sk-..."

# Server
PORT=8000
NODE_ENV=development
```

### Frontend (.env.local)
```env
# Backend API
NEXT_PUBLIC_API_URL="http://localhost:8000"

# WebRTC
NEXT_PUBLIC_SIGNALING_URL="ws://localhost:8000"
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:backend
npm run test:frontend

# Run tests with coverage
npm run test:coverage
```

## 🐳 Docker Development

The project includes Docker Compose for local development:

- **PostgreSQL**: Database for persistent data
- **Redis**: Caching and session storage
- **Backend**: Node.js API server
- **Frontend**: Next.js development server

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 🚀 Deployment

### Terraform Infrastructure

The `terraform/` directory contains minimal infrastructure setup:

```bash
cd terraform
terraform init
terraform plan
terraform apply
```

This provisions:
- Managed PostgreSQL instance
- S3 bucket for file storage
- VPC and security groups

### Production Deployment

1. Build containers:
```bash
docker build -f Dockerfile.backend -t skillxchange-backend .
docker build -f Dockerfile.frontend -t skillxchange-frontend .
```

2. Deploy using your preferred method (ECS, Kubernetes, etc.)

## 🔐 Security Features

- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Input validation with Zod
- Rate limiting on auth and AI endpoints
- CORS configuration
- SQL injection prevention via Prisma

## 💳 Credit System

- Users start with 100 credits
- Teaching sessions earn credits
- Learning sessions cost credits
- Atomic transactions ensure data consistency
- Transaction history tracking

## 🤖 AI Coach

The AI Coach provides personalized exercise recommendations:

- **OpenAI Mode**: Uses GPT-4 for intelligent coaching (requires API key)
- **Fallback Mode**: Deterministic rule-based coaching with progressive difficulty

## 📊 Matching Algorithm

- **OpenAI Mode**: Uses embeddings for semantic matching
- **Fallback Mode**: TF-IDF cosine similarity on skill descriptions
- Returns explainable scores with sub-scores for transparency

## 🎥 WebRTC Sessions

- P2P video/audio communication
- Shared whiteboard with real-time sync
- Socket.IO signaling server
- Session recording (optional)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

