# MongoDB Setup Guide

## Tổng quan

Backend sử dụng MongoDB để lưu trữ dữ liệu revenue và events. Hướng dẫn này sẽ giúp bạn setup MongoDB để chạy backend.

## Các phương pháp cài đặt MongoDB

### 1. MongoDB Community Server (Local)

#### Windows

1. **Tải MongoDB Community Server:**

   - Truy cập: https://www.mongodb.com/try/download/community
   - Chọn Windows và tải về

2. **Cài đặt:**

   - Chạy file `.msi` đã tải
   - Chọn "Complete" installation
   - Chọn "Install MongoDB as a Service"
   - Chọn "Run service as Network Service user"
   - Chọn "Install MongoDB Compass" (GUI tool)

3. **Kiểm tra cài đặt:**

   ```bash
   # Mở Command Prompt hoặc PowerShell
   mongod --version
   mongo --version
   ```

4. **Khởi động MongoDB:**

   ```bash
   # Khởi động MongoDB service
   net start MongoDB

   # Hoặc khởi động thủ công
   mongod --dbpath "C:\data\db"
   ```

#### macOS

1. **Sử dụng Homebrew:**

   ```bash
   # Cài đặt Homebrew nếu chưa có
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

   # Cài đặt MongoDB
   brew tap mongodb/brew
   brew install mongodb-community
   ```

2. **Khởi động MongoDB:**

   ```bash
   # Khởi động MongoDB service
   brew services start mongodb/brew/mongodb-community

   # Hoặc khởi động thủ công
   mongod --config /usr/local/etc/mongod.conf
   ```

#### Linux (Ubuntu/Debian)

1. **Cài đặt MongoDB:**

   ```bash
   # Import public key
   wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

   # Create list file
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

   # Update package database
   sudo apt-get update

   # Install MongoDB
   sudo apt-get install -y mongodb-org
   ```

2. **Khởi động MongoDB:**

   ```bash
   # Start MongoDB
   sudo systemctl start mongod

   # Enable MongoDB to start on boot
   sudo systemctl enable mongod
   ```

### 2. MongoDB Atlas (Cloud) - Khuyến nghị

1. **Tạo tài khoản:**

   - Truy cập: https://www.mongodb.com/atlas
   - Đăng ký tài khoản miễn phí

2. **Tạo cluster:**

   - Chọn "Build a Database"
   - Chọn "FREE" tier (M0)
   - Chọn region gần nhất
   - Đặt tên cluster

3. **Cấu hình security:**

   - Tạo database user
   - Whitelist IP address (0.0.0.0/0 cho development)

4. **Lấy connection string:**
   - Click "Connect" → "Connect your application"
   - Copy connection string

### 3. Docker (Khuyến nghị cho development)

1. **Cài đặt Docker:**

   - Tải Docker Desktop từ: https://www.docker.com/products/docker-desktop

2. **Chạy MongoDB container:**

   ```bash
   # Pull MongoDB image
   docker pull mongo:latest

   # Run MongoDB container
   docker run -d \
     --name mongodb \
     -p 27017:27017 \
     -e MONGO_INITDB_ROOT_USERNAME=admin \
     -e MONGO_INITDB_ROOT_PASSWORD=password \
     -e MONGO_INITDB_DATABASE=revenue_dashboard \
     mongo:latest
   ```

3. **Kiểm tra container:**

   ```bash
   # Xem container đang chạy
   docker ps

   # Xem logs
   docker logs mongodb
   ```

## Cấu hình Backend

### 1. Tạo file .env

Tạo file `.env` trong thư mục `revenue-dashboard-backend/`:

```env
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/revenue_dashboard
MONGODB_TEST_URI=mongodb://localhost:27017/revenue_dashboard_test

# Server Configuration
PORT=3001
NODE_ENV=development
API_BASE_URL=http://localhost:3001/api

# JWT Configuration (required)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 2. Cấu hình cho MongoDB Atlas

Nếu sử dụng MongoDB Atlas, thay đổi `MONGODB_URI`:

```env
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/revenue_dashboard?retryWrites=true&w=majority
```

### 3. Cấu hình cho Docker

Nếu sử dụng Docker với authentication:

```env
MONGODB_URI=mongodb://admin:password@localhost:27017/revenue_dashboard?authSource=admin
```

## Khởi động Backend

### 1. Cài đặt dependencies

```bash
cd revenue-dashboard-backend
npm install
```

### 2. Build TypeScript

```bash
npm run build
```

### 3. Seed database (tùy chọn)

```bash
# Chạy script seed data
npm run seed
```

### 4. Khởi động server

```bash
# Development mode
npm run dev

# Production mode
npm start
```

## Kiểm tra kết nối

### 1. Kiểm tra logs

Khi khởi động backend, bạn sẽ thấy:

```
✅ Connected to MongoDB successfully
🚀 Server running on port 3001
```

### 2. Test API endpoints

```bash
# Test health endpoint
curl http://localhost:3001/api/health

# Test revenue endpoints
curl http://localhost:3001/api/revenue/current-week
curl http://localhost:3001/api/revenue/dashboard
```

### 3. Kiểm tra database

#### Sử dụng MongoDB Compass:

- Mở MongoDB Compass
- Kết nối với `mongodb://localhost:27017`
- Xem database `revenue_dashboard`

#### Sử dụng mongo shell:

```bash
# Kết nối MongoDB
mongo

# Chuyển sang database
use revenue_dashboard

# Xem collections
show collections

# Xem dữ liệu
db.revenuedatas.find().limit(5)
db.events.find().limit(5)
```

## Troubleshooting

### 1. MongoDB không khởi động được

**Windows:**

```bash
# Kiểm tra service
sc query MongoDB

# Khởi động service
net start MongoDB

# Xem logs
# Mở Event Viewer → Windows Logs → Application
```

**macOS:**

```bash
# Kiểm tra service
brew services list | grep mongodb

# Khởi động service
brew services start mongodb/brew/mongodb-community

# Xem logs
tail -f /usr/local/var/log/mongodb/mongo.log
```

**Linux:**

```bash
# Kiểm tra service
sudo systemctl status mongod

# Khởi động service
sudo systemctl start mongod

# Xem logs
sudo journalctl -u mongod
```

### 2. Connection refused

- Kiểm tra MongoDB có đang chạy không
- Kiểm tra port 27017 có bị block không
- Kiểm tra firewall settings

### 3. Authentication failed

- Kiểm tra username/password trong connection string
- Kiểm tra database user có quyền truy cập không
- Kiểm tra IP address có được whitelist không (MongoDB Atlas)

### 4. Database không có dữ liệu

```bash
# Chạy seed script
npm run seed

# Hoặc chạy thủ công
node dist/scripts/seedData.js
```

## Production Setup

### 1. Security

- Thay đổi JWT_SECRET
- Sử dụng strong password cho database
- Cấu hình firewall
- Sử dụng SSL/TLS

### 2. Performance

- Cấu hình connection pooling
- Sử dụng indexes
- Monitor performance

### 3. Backup

- Thiết lập backup tự động
- Test restore process
- Monitor disk space

## Useful Commands

```bash
# MongoDB commands
mongod --version                    # Check version
mongo --version                     # Check mongo shell version
mongod --dbpath /path/to/data       # Start with custom data path
mongod --port 27018                 # Start on custom port

# Docker commands
docker ps                           # List running containers
docker logs mongodb                 # View container logs
docker exec -it mongodb mongo       # Connect to MongoDB in container
docker stop mongodb                 # Stop container
docker start mongodb                # Start container
docker rm mongodb                   # Remove container

# Backend commands
npm run dev                         # Development mode
npm run build                       # Build TypeScript
npm run seed                        # Seed database
npm start                           # Production mode
```


