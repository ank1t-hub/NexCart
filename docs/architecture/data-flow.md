# Data Flow

## Core Data Movement

```mermaid
flowchart TD
    Frontend[Frontend App] -->|GET/POST requests| Backend[Backend API]
    Admin[Admin App] -->|GET/POST requests| Backend
    Backend --> UserModel[(User Model)]
    Backend --> ProductModel[(Product Model)]
    Backend --> OrderModel[(Order Model)]
    ProductModel --> Cloud[(Cloudinary)]
    UserModel --> CartData[Cart Data]
    OrderModel --> OrderData[Orders]
```

## Product Data Flow

- Admin uploads product images and metadata
- Backend stores uploaded image URLs from Cloudinary
- Product model records the product details in MongoDB
- Frontend reads the catalog from the backend

## Cart Data Flow

- Cart is updated in the frontend state
- Authenticated requests sync cart data with the user model
- User document stores `cartData` as an object

## Order Data Flow

- Delivery details and product IDs, sizes, and quantities are sent by the frontend
- The backend validates current catalog data and calculates order totals
- COD stock deduction, order creation, and cart clearing run in a MongoDB transaction
- Admin can view and update order states

## Observations

The customer collection now uses server-side search, filtering, sorting, and pagination. Home and admin catalog views still fetch the full list, and inventory is tracked by product rather than size.
