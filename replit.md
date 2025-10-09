# NeuraFeed - AI-Powered Customer Sentiment Analysis Platform

## Overview

NeuraFeed is a real-time customer sentiment analysis platform that uses AI to analyze feedback, track emotions, and reward engagement with tokens. The application provides a dashboard for visualizing sentiment metrics, emotion breakdowns, and customer satisfaction scores, with live updates every 5 seconds. Users can submit feedback which is automatically analyzed using the Hugging Face Inference API, and customers earn NeuraFeed tokens for each submission.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool

**UI Framework**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling

**Design System**:
- Dark-mode first aesthetic with custom color palette
- Typography: Inter for primary text, JetBrains Mono for metrics
- Professional analytics dashboard inspired by Linear and Material Design
- Token gamification integrated seamlessly into the UI

**State Management**: 
- TanStack React Query for server state management with 5-second auto-refresh intervals
- React Hook Form with Zod validation for form handling
- Theme context for dark/light mode switching

**Routing**: Wouter for lightweight client-side routing

**Key Pages**:
- Landing page with hero section and call-to-action
- Feedback submission form with real-time validation
- Real-time dashboard with metrics cards, charts (line and pie), and live feedback stream
- Admin panel for data management and CSV export

**Data Visualization**: Recharts library for sentiment trend line charts and emotion breakdown pie charts

### Backend Architecture

**Framework**: Express.js with TypeScript running on Node.js

**API Design**: RESTful API with the following endpoints:
- POST `/api/feedback` - Submit customer feedback with sentiment analysis
- GET `/api/metrics` - Retrieve aggregated metrics (sentiment score, CSAT, token counts)
- GET `/api/feedback/latest` - Get recent feedback with customer details
- GET `/api/customers` - List all customers (admin)
- POST `/api/admin/generate-dummy` - Generate test data

**Sentiment Analysis**: 
- Hugging Face Inference API integration using `distilbert-base-uncased-finetuned-sst-2-english` model
- Real-time analysis of feedback text to determine sentiment (Positive/Negative/Neutral)
- Confidence scoring and emotion detection
- Fallback emotion randomization for demo purposes

**Data Flow**:
1. Customer submits feedback through form
2. Backend validates input using Zod schemas
3. Customer record created or retrieved from database
4. Feedback analyzed via Hugging Face API
5. Results stored in database with sentiment metadata
6. Customer token count incremented
7. Frontend receives response and updates UI

### Database Architecture

**ORM**: Drizzle ORM with PostgreSQL dialect

**Database Provider**: Configured for Neon serverless PostgreSQL (via `@neondatabase/serverless`)

**Schema Design**:

**Customers Table**:
- `id` (varchar, primary key, auto-generated UUID)
- `name` (text, required)
- `email` (text, required, unique)
- `tokens` (integer, default 0)
- `created_at` (timestamp, auto-generated)

**Feedback Table**:
- `id` (varchar, primary key, auto-generated UUID)
- `customer_id` (varchar, foreign key to customers)
- `comment` (text, required)
- `rating` (integer, 1-5)
- `sentiment` (text, analyzed result)
- `confidence` (real number, analysis confidence)
- `emotion` (text, optional emotion detection)
- `created_at` (timestamp, auto-generated)

**Migrations**: Drizzle Kit for schema migrations stored in `/migrations` directory

**Storage Abstraction**: Interface-based storage layer (`IStorage`) with in-memory implementation for testing/fallback

### Authentication & Security

**Current State**: Simple admin password mechanism (not fully implemented in routes)

**Security Measures**:
- Input validation using Zod schemas
- Email validation for customer records
- Rating constraints (1-5 scale)
- Minimum character requirements for feedback text
- CORS and express JSON/URL-encoded body parsing

## External Dependencies

### Third-Party Services

**Hugging Face Inference API**:
- Model: `distilbert-base-uncased-finetuned-sst-2-english`
- Used for real-time sentiment analysis
- Requires `HF_API_KEY` environment variable
- Hosted on Hugging Face cloud infrastructure

**Database**:
- Neon PostgreSQL (serverless)
- Requires `DATABASE_URL` environment variable
- Connection via postgres-js client library

### Key NPM Packages

**UI Components**: 
- @radix-ui/* (primitives for accessible components)
- Shadcn/ui component library
- Recharts for data visualization
- Embla carousel for carousels

**Backend**:
- Express.js for HTTP server
- Drizzle ORM for database operations
- Zod for runtime validation
- Connect-pg-simple for session storage

**Development Tools**:
- Vite for frontend build and HMR
- tsx for TypeScript execution
- esbuild for backend bundling
- TypeScript for type safety

### Environment Variables Required

- `DATABASE_URL` - PostgreSQL connection string
- `HF_API_KEY` - Hugging Face API authentication token
- `NODE_ENV` - Environment setting (development/production)

### Deployment Architecture

**Intended Platform**: Vercel (both frontend and backend as serverless functions)

**Build Process**:
- Frontend: Vite builds React app to `dist/public`
- Backend: esbuild bundles server to `dist/index.js`
- Database migrations run via `drizzle-kit push`

**Development Environment**: 
- Replit for coding workspace
- No heavy ML libraries installed locally
- Backend development server runs via tsx