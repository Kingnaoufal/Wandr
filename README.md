# Wandr 🌍

A full-stack social travel platform where users discover, share, and join travel experiences. Swipe through travel proposals Tinder-style, join trip communities, chat in real time, and book securely with Stripe or PayPal.

---

## Features

### 🔍 Discovery
- Tinder-style swipe interface (drag physics with Framer Motion)
- Filter by type: all / proposals / experience reviews
- Right swipe → instantly join the trip community

### ✈️ Travel Proposals
- Create detailed multi-stop trips with itinerary (transport, accommodation, activities, food notes per stop)
- Set group size, age range, languages, dietary options, health requirements
- Configure pricing, registration deadline, cancellation policy (flexible / moderate / strict)
- Require identity verification for sensitive trips
- Publish as open or save as draft

### 📖 Experience Reviews
- Share past travel experiences with per-stop ratings
- Rate transport, accommodation, activities, must-eat recommendations
- Global ratings: overall, safety, value for money
- Community auto-created on publish for discussion

### 💬 Communities & Real-time Chat
- Every proposal/review has its own community room
- Real-time messaging via Socket.io
- Typing indicators, message timestamps, date separators
- Member list with role (organiser / participant) and booking status

### 💳 Payments & Bookings
- Stripe payment intents (card payments)
- PayPal order flow (redirect-based)
- Configurable platform fee (default 5%)
- Refund logic based on cancellation policy and days remaining before departure
  - **Flexible**: >7 days → 100%, >24 h → 50%
  - **Moderate**: >14 days → 100%, >7 days → 50%
  - **Strict**: >30 days → 50%

### 🔒 Security & Identity
- JWT authentication with auto-refresh
- ID document upload and verification workflow (passport, national ID, driver's licence)
- Stripe webhook signature verification
- Rate limiting (200 req / 15 min), Helmet.js headers, CORS

### 🌐 Internationalisation
- Full French / English bilingual support (i18next)
- Language detection from browser

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5, Tailwind CSS 3 |
| Animations | Framer Motion 11 |
| Routing | React Router DOM 6 |
| State | React Context (Auth + Socket) |
| Real-time | Socket.io client 4 |
| HTTP | Axios (auto token refresh on 401) |
| i18n | i18next + react-i18next |
| Backend | Node.js, Express 4 |
| Database | MongoDB + Mongoose 8 |
| Real-time | Socket.io 4 |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| Payments | Stripe 14, PayPal REST API |
| File storage | Cloudinary + multer-storage-cloudinary |
| Security | Helmet, cors, express-rate-limit, express-validator |
| Email | Nodemailer |

---

## Project Structure

```
travel-claude/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # AuthModal, Navbar
│   │   ├── context/         # AuthContext, SocketContext
│   │   ├── i18n/            # fr.json, en.json, i18next config
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── Onboarding.jsx
│   │   │   ├── Discovery.jsx        # Tinder swipe
│   │   │   ├── CreateProposal.jsx   # 4-step form
│   │   │   ├── ProposalDetail.jsx
│   │   │   ├── CreateReview.jsx     # 3-step form
│   │   │   ├── ReviewDetail.jsx
│   │   │   ├── Community.jsx        # Real-time chat
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── MyProposals.jsx
│   │   │   └── MyBookings.jsx
│   │   └── services/
│   │       └── api.js               # Axios instance with token refresh
│   ├── tailwind.config.js
│   └── vite.config.js               # Proxy → localhost:5000
│
└── server/                  # Node.js + Express backend
    ├── config/db.js          # MongoDB connection
    ├── middleware/auth.js    # protect, adminOnly, verifiedOnly
    ├── models/
    │   ├── User.js
    │   ├── TravelProposal.js
    │   ├── ExperienceReview.js
    │   ├── Community.js
    │   ├── Message.js
    │   └── Booking.js
    ├── controllers/          # authController, userController, …
    ├── routes/               # /auth, /users, /proposals, /reviews, …
    ├── socket/socketHandler.js
    └── server.js
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [MongoDB](https://www.mongodb.com/try/download/community) (local or Atlas)
- A [Cloudinary](https://cloudinary.com/) account (for image uploads)
- A [Stripe](https://stripe.com/) account (for card payments)
- A [PayPal Developer](https://developer.paypal.com/) account (optional)

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd travel-claude
```

### 2. Configure the backend

```bash
cd server
cp .env.example .env
```

Edit `server/.env` and fill in your values:

```env
MONGODB_URI=mongodb://localhost:27017/wandr
JWT_SECRET=your_secret_here

CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
```

Install dependencies and start the server:

```bash
npm install
npm run dev       # uses nodemon for auto-reload
# or
npm start
```

The API will be available at `http://localhost:5000`.

### 3. Start the frontend

```bash
cd ../client
npm install
npm run dev
```

The app will be available at `http://localhost:5173`. All `/api` and `/socket.io` requests are automatically proxied to `localhost:5000`.

---

## API Overview

| Prefix | Description |
|--------|-------------|
| `POST /api/auth/register` | Create account |
| `POST /api/auth/login` | Login, returns JWT |
| `GET  /api/users/me` | Current user profile |
| `GET  /api/users/feed` | Swipe feed (proposals + reviews) |
| `POST /api/users/swipe` | Record swipe |
| `GET  /api/proposals` | List proposals |
| `POST /api/proposals` | Create proposal (verified users) |
| `POST /api/proposals/:id/publish` | Publish draft |
| `GET  /api/reviews` | List experience reviews |
| `POST /api/reviews` | Create review |
| `GET  /api/communities/:id` | Get community + members |
| `GET  /api/communities/:id/messages` | Paginated chat history |
| `POST /api/communities/:id/messages` | Send a message |
| `POST /api/payments/stripe/create-intent` | Create Stripe PaymentIntent |
| `POST /api/payments/stripe/webhook` | Stripe webhook |
| `POST /api/payments/paypal/create-order` | Create PayPal order |
| `GET  /api/payments/bookings` | My bookings |
| `POST /api/upload/image` | Upload single image to Cloudinary |
| `POST /api/upload/images` | Upload multiple images |
| `POST /api/upload/document` | Upload ID document |

---

## Socket Events

| Event (client → server) | Description |
|--------------------------|-------------|
| `join_community` | Join a community chat room |
| `leave_community` | Leave a community chat room |
| `typing_start` | Broadcast typing indicator |
| `typing_stop` | Stop typing indicator |

| Event (server → client) | Description |
|--------------------------|-------------|
| `new_message` | New chat message |
| `user_typing` | Someone is typing |
| `user_stopped_typing` | Typing stopped |
| `user_joined` | Member joined the community |
| `user_left` | Member left the community |

---

## Environment Variables

All required environment variables are documented in [`server/.env.example`](server/.env.example).

> **⚠️ Never commit your `.env` file.** It is already listed in `.gitignore`.

---

## License

MIT
