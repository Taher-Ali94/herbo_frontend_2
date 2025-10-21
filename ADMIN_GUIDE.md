# HerboMark Admin Panel Guide

## Overview
Your HerboMark application now has a fully functional admin panel with Firebase integration for product management.

## Features

### 🔐 Admin Authentication
- **Access Control**: Only users with admin emails can access the admin panel
- **Current Admin Emails**: 
  - `paragbhat2007@gmail.com`
  - `parag@herbomark.com`
  - Any email containing 'admin' or 'herbomark'

### 📦 Product Management
- **Add Products**: Create new products with images
- **Edit Products**: Update existing product information
- **Delete Products**: Remove products from the database
- **List Products**: View all products in a table format

### 🖼️ Image Upload
- **Firebase Storage**: Direct image upload to Firebase Storage
- **Image Preview**: See image preview before saving
- **Fallback URL**: Option to use image URLs instead of uploads
- **Automatic Naming**: Images are automatically named with timestamps

## How to Access Admin Panel

1. **Login**: First, authenticate with one of the admin emails
2. **Navigate**: Click on your profile in the navbar
3. **Admin Link**: Click "Admin" in the dropdown menu
4. **Direct Access**: Go to `/admin` route directly

## How to Use the Admin Panel

### Adding a New Product
1. Click the "Add Product" button
2. Fill in the form:
   - **Name**: Product name
   - **Description**: Detailed product description
   - **Price**: Product price (in ₹)
   - **Category**: Product category
   - **Stock**: Available quantity
   - **Image**: Upload image file or provide URL
3. Click "Save"

### Editing a Product
1. Find the product in the table
2. Click the edit (pencil) icon
3. Modify the information
4. Click "Save"

### Deleting a Product
1. Find the product in the table
2. Click the delete (trash) icon
3. Confirm the deletion

## Database Structure

Products are stored in Firebase Firestore with the following structure:
```typescript
interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  stock: number;
  createdAt: Date;
}
```

## Firebase Configuration

The admin panel uses:
- **Firestore**: For product data storage
- **Firebase Storage**: For image uploads
- **Firebase Auth**: For user authentication

## Security Features

- **Email-based Admin Access**: Only specific emails can access admin features
- **Authentication Required**: Must be logged in to access admin panel
- **Automatic Redirect**: Non-admin users are redirected to home page

## Troubleshooting

### Common Issues
1. **Access Denied**: Make sure you're logged in with an admin email
2. **Upload Failed**: Check your internet connection and Firebase configuration
3. **Image Not Loading**: Verify the image URL or try uploading a new image

### Firebase Setup
Ensure your Firebase project has:
- Firestore Database enabled
- Firebase Storage enabled
- Authentication enabled
- Proper security rules configured

## Next Steps

You can now:
1. Add your products to the database
2. Manage inventory through the admin panel
3. Update product information as needed
4. Monitor your product catalog

The admin panel is fully integrated with your existing HerboMark application and will automatically sync with your product listings on the main site.
