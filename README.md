# Revenue Dashboard Backend

Backend API cho Revenue Dashboard sử dụng Express.js, TypeScript và MongoDB.

## 🚀 Quick Start

### Cách 1: Sử dụng Docker (Khuyến nghị)

```bash
# Chạy script setup tự động
chmod +x quick-setup.sh
./quick-setup.sh

# Hoặc trên Windows
quick-setup.bat
```

### Cách 2: Setup thủ công

1. **Cài đặt MongoDB:**

   - **Docker:** `docker run -d --name mongodb -p 27017:27017 mongo:latest`
   - **Local:** Tải từ https://www.mongodb.com/try/download/community

2. **Cài đặt dependencies:**

   ```bash
   npm install
   ```

3. **Tạo file .env:**

   ```env
   MONGODB_URI=mongodb://localhost:27017/revenue_dashboard
   JWT_SECRET=your-super-secret-jwt-key
   PORT=3001
   ```

4. **Build và chạy:**
   ```bash
   npm run build
   npm run seed
   npm run dev
   ```

## 📋 API Endpoints

### Revenue Endpoints

- `GET /api/revenue/current-week` - Dữ liệu tuần hiện tại
- `GET /api/revenue/previous-week` - Dữ liệu tuần trước
- `GET /api/revenue/dashboard` - Dữ liệu dashboard
- `GET /api/revenue/range?startDate=...&endDate=...` - Dữ liệu theo khoảng thời gian

### Auth Endpoints

- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/register` - Đăng ký

### Events Endpoints

- `GET /api/events` - Danh sách events
- `POST /api/events` - Tạo event mới

## 🛠️ Development

```bash
# Development mode
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Seed database
npm run seed

# Run tests
npm test
```

## 📁 Project Structure

```
src/
├── config/          # Configuration files
├── middleware/      # Express middleware
├── models/          # Mongoose models
├── routes/          # API routes
├── services/        # Business logic
├── scripts/         # Utility scripts
├── types/           # TypeScript types
└── utils/           # Utility functions
```

## 🔧 Configuration

### Environment Variables

| Variable      | Description               | Default                                       |
| ------------- | ------------------------- | --------------------------------------------- |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/revenue_dashboard` |
| `JWT_SECRET`  | JWT secret key            | Required                                      |
| `PORT`        | Server port               | `3001`                                        |
| `NODE_ENV`    | Environment               | `development`                                 |
| `CORS_ORIGIN` | CORS origin               | `http://localhost:3000`                       |

### MongoDB Setup

Xem file `MONGODB_SETUP.md` để biết chi tiết cách setup MongoDB.

## 🧪 Testing

```bash
# Test API endpoints
curl http://localhost:3001/api/health
curl http://localhost:3001/api/revenue/current-week
curl http://localhost:3001/api/revenue/dashboard
```

## 📊 Database Schema

### RevenueData

```typescript
{
  date: string; // YYYY-MM-DD
  posRevenue: number; // POS revenue
  eatclubRevenue: number; // Eatclub revenue
  labourCosts: number; // Labour costs
  covers: number; // Number of covers
}
```

### Event

```typescript
{
  date: string; // YYYY-MM-DD
  type: "positive" | "negative";
  impact: number; // Impact percentage
  description: string; // Event description
}
```

## 🚨 Troubleshooting

### MongoDB Connection Issues

- Kiểm tra MongoDB có đang chạy không
- Kiểm tra connection string trong .env
- Kiểm tra port 27017 có bị block không

### API Not Responding

- Kiểm tra server có đang chạy trên port 3001 không
- Kiểm tra CORS settings
- Kiểm tra logs trong console

### Database Empty

- Chạy `npm run seed` để populate data
- Kiểm tra MongoDB connection
- Kiểm tra database name

## 📝 Scripts

- `npm run dev` - Development mode với hot reload
- `npm run build` - Build TypeScript
- `npm run start` - Production mode
- `npm run seed` - Seed database với sample data
- `npm run test` - Run tests

## 🔗 Frontend Integration

Frontend đã được cấu hình để kết nối với backend:

- API URL: `http://localhost:3001/api`
- CORS enabled cho `http://localhost:3000`
- Fallback mechanism nếu API không khả dụng

## 📚 Documentation

- [MongoDB Setup Guide](MONGODB_SETUP.md)
- [API Specification](../revenue-dashboard/API_SPECIFICATION.md)
- [Frontend Integration Guide](../revenue-dashboard/INTEGRATION_GUIDE.md)
