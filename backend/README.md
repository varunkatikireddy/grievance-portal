# Grievance Portal Backend

A Node.js/Express backend API for managing grievances with email notifications.

## Features

- RESTful API for grievance management
- Email notifications via SMTP
- PostgreSQL database with Prisma ORM
- TypeScript for type safety
- Production-ready security features

## Prerequisites

- Node.js 18+ 
- PostgreSQL database
- SMTP server (for email notifications)

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables (see `.env.example`):
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. Set up the database:
   ```bash
   npx prisma migrate deploy
   ```

## Development

Run the development server:
```bash
npm run dev
```

The server will start on `http://localhost:4000` (or the port specified in `PORT` env var).

## Production

1. Build the TypeScript code:
   ```bash
   npm run build
   ```

2. Run database migrations:
   ```bash
   npm run migrate:deploy
   ```

3. Start the server:
   ```bash
   npm start
   ```

## API Endpoints

### Health Check
- `GET /health` - Check server and database status

### Grievances
- `GET /api/grievances` - List grievances (supports `page` and `pageSize` query params)
- `GET /api/grievances/:id` - Get a specific grievance
- `POST /api/grievances` - Create a new grievance

## Environment Variables

See `.env.example` for all required environment variables.

## Security Features

- Helmet.js for security headers
- Rate limiting (100 req/15min general, 10 req/15min for grievance creation)
- CORS protection
- Input validation with Zod
- XSS protection via input sanitization
- Request size limits

## Production Readiness

See [PRODUCTION_READINESS.md](./PRODUCTION_READINESS.md) for detailed information about production deployment and remaining recommendations.

## License

ISC

