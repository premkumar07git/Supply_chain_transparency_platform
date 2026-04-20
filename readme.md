# Supply Chain Transparency Platform

A full-stack role-based supply chain tracking system that provides end-to-end product traceability from farmer to consumer.

## Overview

This project helps stakeholders record and verify each product movement in the supply chain.
Instead of mutable status fields, the backend stores an append-only transaction history for auditability and trust.

## Core Features

- Role-based authentication and authorization (Farmer, Transporter, Wholesaler, Retailer, Admin, Consumer view)
- Product registration with QR support for tracking
- Transaction timeline per product (logistics, pricing, quality, ownership flow)
- Purchase request management
- Inventory and wallet modules
- Notification system
- Public/consumer tracking view
- Separate backend and frontend codebases for clean deployment

## Tech Stack

### Backend

- Node.js
- Express
- MongoDB + Mongoose
- JWT authentication
- bcryptjs for password hashing

### Frontend

- React
- Vite
- React Router
- Axios

## Project Structure

```text
supply/
|-- backend/
|   |-- config/
|   |-- controllers/
|   |-- middleware/
|   |-- models/
|   |-- routes/
|   |-- utils/
|   |-- server.js
|   `-- package.json
|-- frontend/
|   |-- src/
|   |   |-- api/
|   |   |-- components/
|   |   |-- context/
|   |   `-- pages/
|   `-- package.json
`-- readme.md
```

## Architecture Notes

- Backend API is mounted under `/api/*`
- Frontend consumes API via Axios client
- CORS is controlled via `FRONTEND_URL`
- Transaction history is handled as append-only events

## Main Backend Routes

- `/api/health`
- `/api/auth`
- `/api/products`
- `/api/transactions`
- `/api/wallet`
- `/api/inventory`
- `/api/notifications`
- `/api/purchase-request`

## Local Setup

### Prerequisites

- Node.js 18+
- npm 9+
- MongoDB local instance or MongoDB Atlas

### 1. Clone the repository

```bash
git clone https://github.com/premkumar07git/Supply_chain_transparency_platform.git
cd Supply_chain_transparency_platform
```

### 2. Setup backend

```bash
cd backend
npm install
```

Create `.env` in `backend/`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=<your_mongodb_connection_string>
JWT_SECRET=<your_jwt_secret>
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
```

Run backend:

```bash
npm run dev
```

### 3. Setup frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend dev server default: `http://localhost:5173`
Backend default: `http://localhost:5000`

## Role Access (Frontend)

- Farmer dashboard: `/farmer`
- Transporter dashboard: `/transporter`
- Wholesaler dashboard: `/wholesaler`
- Retailer dashboard: `/retailer`
- Admin dashboard: `/admin`
- Consumer tracking: `/consumer` and `/track/:productId`

## NPM Scripts

### Backend

- `npm run dev` - start backend with nodemon
- `npm start` - start backend with node

### Frontend

- `npm run dev` - start Vite dev server
- `npm run build` - create production build
- `npm run preview` - preview build
- `npm run lint` - run ESLint

## API Usage Quick Example

1. Register or login from `/api/auth`
2. Use returned JWT in `Authorization: Bearer <token>`
3. Create products and add transactions based on role
4. View full product trace through transaction timeline

## Security and Best Practices

- Never commit real `.env` credentials
- Rotate JWT and DB secrets if they were ever pushed
- Restrict CORS origin in production
- Validate and sanitize all incoming payloads

## Deployment Checklist

- Set production environment variables
- Use managed MongoDB with restricted network/IP access
- Configure HTTPS and reverse proxy (Nginx or cloud equivalent)
- Build frontend (`npm run build`) and deploy static assets
- Run backend with a process manager (PM2/systemd/container)

## Troubleshooting

- If frontend cannot reach backend, verify `FRONTEND_URL` and API base URL
- If MongoDB connection fails, verify `MONGODB_URI` and DB network access
- If auth fails, check token expiry and `JWT_SECRET`

## Future Improvements

- Add automated tests (unit + integration)
- Add CI/CD pipeline
- Add API documentation (OpenAPI/Swagger)
- Add centralized logging and monitoring

## License

This project is for educational and portfolio use unless a separate license is added.
