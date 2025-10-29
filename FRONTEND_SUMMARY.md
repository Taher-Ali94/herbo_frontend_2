# Frontend Summary - Herbomark E-commerce

## Overview
Modern React-based e-commerce application built with TypeScript, Vite, and Tailwind CSS.

## Technology Stack
- **React 18.3.1** - UI library
- **TypeScript 5.8.3** - Type safety
- **Vite 5.4.19** - Build tool
- **Tailwind CSS 3.4.17** - Styling
- **Radix UI** - Accessible components
- **React Router DOM 6.30.1** - Routing
- **Axios 1.12.2** - HTTP client
- **React Query 5.83.0** - Data fetching

## Project Structure

### Core Pages
- **Index.tsx** - Homepage with hero and featured products
- **Products.tsx** - Product listing
- **ProductDetails.tsx** - Product details view
- **Auth.tsx** - Login/Register
- **Checkout.tsx** - Order placement with Razorpay
- **Orders.tsx** - User order history
- **AdminDashboard.tsx** - Admin dashboard with analytics
- **AdminProducts.tsx** - Product management (CRUD)
- **AdminOrders.tsx** - Order management
- **AdminCustomers.tsx** - Customer management

### Key Components
- **Navbar.tsx** - Navigation with user menu, cart, theme toggle
- **Footer.tsx** - Site footer
- **CartDrawer.tsx** - Shopping cart sidebar
- **AdminLayout.tsx** - Layout wrapper for admin pages
- **Sidebar.tsx** - Admin navigation sidebar

### Context Providers
- **AuthContext.tsx** - Authentication state
- **CartContext.tsx** - Shopping cart with offline support
- **AddressContext.tsx** - User addresses
- **LanguageContext.tsx** - i18n support

### API Layer (`lib/api.ts`)
Centralized API client with:
- Bearer token authentication
- Auto token refresh on 401/403
- Services: AuthService, ProductService, PaymentService, CartService, AddressService, UserService

### Payment Flow
1. Cart calculates total (₹)
2. Checkout adds shipping + tax
3. Backend converts to paise (amount × 100) for Razorpay
4. Razorpay processes payment
5. Backend stores amount in paise in database
6. Frontend displays amount / 100 for rupees

## Key Features
- JWT-based authentication
- Real-time cart synchronization
- Offline cart support
- Razorpay payment integration
- Admin dashboard with analytics
- Responsive design
- Dark mode support
- Multi-language support

## Amount Handling
- Database stores amounts in paise (centi-units)
- Backend multiplies by 100 for Razorpay
- Frontend divides by 100 for display
- Example: ₹500 → 50000 paise in DB

## Admin Routes
- `/admin` - Dashboard
- `/admin/products` - Products management
- `/admin/orders` - Orders management
- `/admin/customers` - Customers list

## Environment Variables
```
VITE_API_URL=http://localhost:3500/api
```

## Build & Development
```bash
npm install
npm run dev
npm run build
```

