# SportsGoods E-commerce (MERN Stack)

This project is a university assignment for an e-commerce platform selling sports goods (cricket, football, tennis, etc.) built using the **MERN** stack:

- **MongoDB Atlas** for data storage
- **Express & Node.js** for the backend API
- **React** (Create React App) for the frontend UI
- **SEO-friendly** components with `react-helmet`

## Features

### User
- Register, login, and maintain a profile
- Browse product catalog and details
- Add/remove items from shopping cart
- Save shipping address and choose payment method
- Place orders and view order details

### Admin
- Add, update, and delete products
- View all orders

## Data Models

- **User**: name, email, password (hashed), isAdmin flag
- **Product**: name, description, category, price, countInStock, image
- **Order**: user reference, orderItems, shippingAddress, payment details, pricing breakdown, status flags

All data is stored in MongoDB Atlas; configure your connection string in `.env`.

---

## Getting Started

### Prerequisites
1. Node.js (>= 18)
2. npm
3. MongoDB Atlas account & cluster

### Backend Setup

1. Navigate to the backend folder:
   ```bash
   cd "e:\e commerce project\backend"
   ```
2. Copy `.env.example` to `.env` and fill in your MongoDB URI and JWT secret:
   ```bash
   cp .env.example .env
   # edit .env with your values
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. (Optional) Seed sample products:
   ```bash
   npm run data:import
   # remove with npm run data:destroy
   ```
5. Start the server in development mode:
   ```bash
   npm run dev
   ```
   API will listen on `http://localhost:5000`.

### Frontend Setup

1. In a separate terminal, go to the frontend folder:
   ```bash
   cd "e:\e commerce project\frontend"
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start the React development server:
   ```bash
   npm start
   ```
   The app will open at `http://localhost:3000` and proxy API requests to the backend.

### Common Scripts

- **Backend**
  - `npm run dev` – start server with nodemon
  - `npm run start` – start production server
  - `npm run data:import` – seed sample products
  - `npm run data:destroy` – clear seeded data

- **Frontend**
  - `npm start` – start development server
  - `npm run build` – build for production

## UI/UX & SEO Notes

- Uses **react-bootstrap** for responsive layouts and components.
- Header/nav adapts for signed-in users and admins.
- `react-helmet` sets page titles and descriptions for better SEO.
- Forms validate on the client side; enhance with libraries such as Formik/React Hook Form as needed.

## Project Structure Overview
```
/backend           ← Express server, models, routes, middleware
/frontend          ← React app created with Create React App
  /src/components  ← shared UI components (Header, Footer, Product card)
  /src/screens     ← page-level views (Home, Product, Cart, etc.)
  /src/Store.js    ← global state using Context + Reducer
```

## Next Steps & Enhancements
- Add user order history page
- Implement OAuth/social login
- Integrate payment gateway (Stripe/PayPal)
- Improve accessibility and SEO using server-side rendering or Next.js
- Add pagination, product search/filters
- Deploy to Heroku/Vercel with environment variables

Enjoy building your sports goods shop! 🏏⚽🎾
