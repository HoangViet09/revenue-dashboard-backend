# Revenue Dashboard Backend

A comprehensive backend API for managing revenue data, events, and user authentication with admin access control.

## 🚀 Features

-   **Authentication & Authorization**: JWT-based auth with admin/user roles
-   **Revenue Management**: Track POS revenue, EatClub revenue, labour costs, and covers
-   **Event Management**: Track positive/negative events with impact analysis
-   **Admin Panel**: Full CRUD operations for all data types
-   **Analytics**: Comprehensive revenue and event analytics
-   **Data Export**: Export data in various formats
-   **Rate Limiting**: Built-in API rate limiting
-   **Security**: Helmet, CORS, input validation, and error handling

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your system:

-   **Node.js** (v16 or higher) - [Download](https://nodejs.org/)
-   **npm** (comes with Node.js)
-   **MongoDB** (v4.4 or higher) - [Download](https://www.mongodb.com/try/download/community)
-   **Git** - [Download](https://git-scm.com/)

## 🛠️ Installation Guide

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd revenue-dashboard-backend
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Environment Configuration

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

Edit the `.env` file with your configuration:

```env
# Server Configuration
PORT=3001
NODE_ENV=development
API_BASE_URL=http://localhost:3001/api

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/revenue_dashboard
MONGODB_TEST_URI=mongodb://localhost:27017/revenue_dashboard_test

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-12345
JWT_EXPIRES_IN=24h

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

### Step 4: Database Setup

#### Option A: Using Docker (Recommended)

```bash
# Start MongoDB using Docker
docker run -d --name mongodb-revenue-dashboard -p 27017:27017 mongo:latest
```

#### Option B: Local MongoDB Installation

**Ubuntu/Debian:**

```bash
# Import MongoDB public GPG key
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# Create list file for MongoDB
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Update package database
sudo apt-get update

# Install MongoDB
sudo apt-get install -y mongodb-org

# Start MongoDB service
sudo systemctl start mongod
sudo systemctl enable mongod
```

**macOS (using Homebrew):**

```bash
# Install MongoDB
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB service
brew services start mongodb/brew/mongodb-community
```

**CentOS/RHEL:**

```bash
# Create repo file
sudo vi /etc/yum.repos.d/mongodb-org-6.0.repo

# Add the following content:
[mongodb-org-6.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/redhat/$releasever/mongodb-org/6.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-6.0.asc

# Install MongoDB
sudo yum install -y mongodb-org

# Start MongoDB service
sudo systemctl start mongod
sudo systemctl enable mongod
```

### Step 5: Build and Start the Application

```bash
# Build the TypeScript code
npm run build

# Start the application
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

### Step 6: Seed the Database (Optional)

```bash
npm run seed
```

This will create sample data including:

-   Admin user: `admin@revenue-dashboard.com` / `admin123`
-   Regular user: `user@revenue-dashboard.com` / `user123`
-   Sample revenue data
-   Sample events

## 🔧 Available Scripts

-   `npm run build` - Build TypeScript to JavaScript
-   `npm start` - Start the production server
-   `npm run dev` - Start development server with auto-reload
-   `npm run seed` - Seed the database with sample data
-   `npm test` - Run tests
-   `npm run lint` - Run ESLint
-   `npm run lint:fix` - Fix ESLint errors

## 📚 API Documentation

### Base URL

```
http://localhost:3001/api
```

### Authentication

All admin routes require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### API Endpoints

#### Authentication

-   `POST /api/auth/login` - User login
-   `POST /api/auth/register` - User registration
-   `POST /api/auth/refresh` - Refresh JWT token

#### Revenue Data

-   `GET /api/revenue/dashboard` - Get dashboard data (current & previous week)
-   `GET /api/revenue/current-week` - Get current week data
-   `GET /api/revenue/previous-week` - Get previous week data
-   `GET /api/revenue/range?startDate=&endDate=` - Get data by date range
-   `GET /api/revenue/date/:date` - Get data for specific date
-   `POST /api/revenue` - Create/update revenue data
-   `PUT /api/revenue/:date` - Update revenue data
-   `DELETE /api/revenue/:date` - Delete revenue data
-   `GET /api/revenue/statistics` - Get revenue statistics
-   `GET /api/revenue/trends` - Get revenue trends

#### Events

-   `GET /api/events` - Get events with pagination
-   `GET /api/events/date/:date` - Get events for specific date
-   `GET /api/events/range?startDate=&endDate=` - Get events by date range
-   `GET /api/events/type/:type` - Get events by type (positive/negative)
-   `GET /api/events/:id` - Get event by ID
-   `POST /api/events` - Create event (Admin only)
-   `PUT /api/events/:id` - Update event (Admin only)
-   `DELETE /api/events/:id` - Delete event (Admin only)
-   `GET /api/events/statistics` - Get event statistics
-   `GET /api/events/monthly/:year` - Get monthly events

#### Admin Routes (Require Admin Authentication)

-   `GET /api/admin/dashboard` - Admin dashboard overview
-   `GET /api/admin/users` - Get all users
-   `POST /api/admin/users` - Create user
-   `PUT /api/admin/users/:id` - Update user
-   `DELETE /api/admin/users/:id` - Delete user
-   `GET /api/admin/revenue` - Get all revenue data
-   `POST /api/admin/revenue/bulk` - Bulk create/update revenue
-   `DELETE /api/admin/revenue/bulk` - Bulk delete revenue
-   `GET /api/admin/events` - Get all events
-   `POST /api/admin/events/bulk` - Bulk create events
-   `GET /api/admin/analytics` - Get comprehensive analytics
-   `POST /api/admin/export` - Export data

### Sample API Requests

#### Login

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@revenue-dashboard.com",
    "password": "admin123"
  }'
```

#### Get Dashboard Data

```bash
curl -X GET http://localhost:3001/api/revenue/dashboard \
  -H "Authorization: Bearer <your-jwt-token>"
```

#### Create Revenue Data (Admin)

```bash
curl -X POST http://localhost:3001/api/admin/revenue \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "date": "2024-01-15",
    "posRevenue": 1500.50,
    "eatclubRevenue": 800.25,
    "labourCosts": 300.00,
    "covers": 45
  }'
```

## 🗄️ Database Schema

### Users Collection

```javascript
{
  _id: ObjectId,
  email: String (unique),
  password: String (hashed),
  name: String,
  role: String (enum: ["admin", "user"]),
  createdAt: Date,
  updatedAt: Date
}
```

### Revenue Data Collection

```javascript
{
  _id: ObjectId,
  date: Date (unique),
  posRevenue: Number,
  eatclubRevenue: Number,
  labourCosts: Number,
  covers: Number,
  createdAt: Date,
  updatedAt: Date
}
```

### Events Collection

```javascript
{
  _id: ObjectId,
  date: Date,
  type: String (enum: ["positive", "negative"]),
  impact: Number (-100 to 100),
  description: String,
  createdAt: Date,
  updatedAt: Date
}
```

## 🔒 Security Features

-   **JWT Authentication**: Secure token-based authentication
-   **Password Hashing**: bcrypt with salt rounds
-   **Input Validation**: Comprehensive request validation
-   **Rate Limiting**: API rate limiting to prevent abuse
-   **CORS Protection**: Configurable CORS settings
-   **Helmet**: Security headers
-   **Error Handling**: Secure error responses without sensitive data

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## 🚀 Deployment

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3001
MONGODB_URI=mongodb://your-production-mongodb-uri
JWT_SECRET=your-super-secure-production-secret
CORS_ORIGIN=https://your-frontend-domain.com
```

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY dist ./dist

EXPOSE 3001

CMD ["npm", "start"]
```

### PM2 Deployment

```bash
# Install PM2 globally
npm install -g pm2

# Start application with PM2
pm2 start dist/server.js --name "revenue-dashboard"

# Save PM2 configuration
pm2 save
pm2 startup
```

## 📊 Monitoring & Logging

The application includes:

-   Request logging with Morgan
-   Error tracking and logging
-   Health check endpoint: `GET /api/health`
-   Database connection monitoring

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit your changes: `git commit -am 'Add new feature'`
4. Push to the branch: `git push origin feature/new-feature`
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Troubleshooting

### Common Issues

**MongoDB Connection Error:**

```bash
# Check if MongoDB is running
sudo systemctl status mongod  # Linux
brew services list | grep mongodb  # macOS

# Check MongoDB logs
sudo tail -f /var/log/mongodb/mongod.log
```

**Port Already in Use:**

```bash
# Find process using port 3001
lsof -i :3001

# Kill the process
kill -9 <PID>
```

**Permission Errors:**

```bash
# Fix npm permissions (Linux/macOS)
sudo chown -R $(whoami) ~/.npm
```

### Getting Help

-   Check the [Issues](https://github.com/your-repo/issues) page
-   Review the API documentation above
-   Ensure all prerequisites are installed correctly

## 📞 Support

For support and questions:

-   Create an issue in the repository
-   Check the troubleshooting section above
-   Review the API documentation

---

**Happy coding! 🎉**
