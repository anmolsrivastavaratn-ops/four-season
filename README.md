# 🍽️ Restaurant Management & QR Ordering System

A modern restaurant management platform with QR-based digital ordering, designed to simplify restaurant operations, improve customer experience, and streamline order management.

## 🚀 Overview

This platform allows restaurants to manage their digital menu, receive orders through QR codes, manage kitchen operations, and handle restaurant activities from a centralized dashboard.

Customers can simply scan the QR code placed on their table, browse the menu, select items, and place orders without waiting for a waiter.

## ✨ Key Features

### 📱 QR-Based Ordering
- Unique QR codes for restaurant tables.
- Scan and access the digital menu instantly.
- Browse food items with images, descriptions, and prices.
- Add items to cart and place orders.
- Table-based order identification.

### 🏪 Restaurant Management
- Centralized restaurant dashboard.
- Manage food categories and menu items.
- Add, update, and remove food products.
- Manage incoming customer orders.
- Track order status.

### 👨‍🍳 Kitchen Order Management
- Automatic Kitchen Order Ticket (KOT) generation.
- Manage pending and preparing orders.
- Update order preparation status.
- Streamline communication between restaurant staff and kitchen.

### 💳 Payment Management
- Digital payment support.
- UPI and online payment integration.
- Payment status tracking.

### 🧾 Billing & Printing
- Bill generation and management.
- KOT printing support.
- Restaurant billing workflow.
- POS/billing integration support.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend |
| JavaScript | Application Logic |
| Tailwind CSS | UI Styling |
| Supabase | Backend & Database |
| PostgreSQL | Database |
| Razorpay / UPI | Payment Integration |
| QR Code | Table-Based Ordering |

## 🔄 How It Works

1. Restaurant creates its digital menu.
2. A unique QR code is generated for each table.
3. Customer scans the QR code.
4. Customer browses the menu and adds food items to cart.
5. Customer places an order.
6. Order appears on the restaurant dashboard.
7. Kitchen receives the order and generates a KOT.
8. Staff prepares the order and updates its status.
9. Customer receives the ordered food.

## 📂 Project Modules

- Customer Ordering Interface
- Restaurant Admin Dashboard
- Digital Menu Management
- QR Code Management
- Order Management
- Kitchen Management
- KOT Printing
- Billing & Payment Management

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd YOUR_PROJECT_FOLDER
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory.

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your
