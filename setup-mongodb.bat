@echo off
setlocal enabledelayedexpansion

echo 🚀 MongoDB Setup Script for Revenue Dashboard Backend
echo ==================================================

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    echo Download from: https://nodejs.org/
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo ✅ Node.js and npm are installed

REM Check if Docker is available
docker --version >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Docker is available
    set DOCKER_AVAILABLE=1
) else (
    echo ⚠️  Docker is not available
    set DOCKER_AVAILABLE=0
)

echo.
echo Choose MongoDB setup method:
echo 1) Docker (recommended for development)
echo 2) Local installation (manual)
echo 3) Skip MongoDB setup (assume already installed)
echo.
set /p choice="Enter your choice (1-3): "

if "%choice%"=="1" goto setup_docker
if "%choice%"=="2" goto setup_local
if "%choice%"=="3" goto skip_setup
echo ❌ Invalid choice
pause
exit /b 1

:setup_docker
if %DOCKER_AVAILABLE%==0 (
    echo ❌ Docker is not available. Please install Docker Desktop first.
    echo Download from: https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)

echo ℹ️  Setting up MongoDB with Docker...

REM Check if MongoDB container already exists
docker ps -a --format "table {{.Names}}" | findstr "mongodb" >nul 2>&1
if %errorlevel% equ 0 (
    echo ⚠️  MongoDB container already exists
    set /p recreate="Do you want to remove and recreate it? (y/N): "
    if /i "!recreate!"=="y" (
        docker stop mongodb 2>nul
        docker rm mongodb 2>nul
    ) else (
        echo ℹ️  Starting existing MongoDB container...
        docker start mongodb
        goto create_env_docker
    )
)

REM Create MongoDB container
echo ℹ️  Creating MongoDB container...
docker run -d --name mongodb -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=password -e MONGO_INITDB_DATABASE=revenue_dashboard mongo:latest

REM Wait for MongoDB to start
echo ℹ️  Waiting for MongoDB to start...
timeout /t 10 /nobreak >nul

REM Check if container is running
docker ps --format "table {{.Names}}" | findstr "mongodb" >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ MongoDB container is running
) else (
    echo ❌ Failed to start MongoDB container
    pause
    exit /b 1
)

goto create_env_docker

:setup_local
echo ℹ️  Setting up MongoDB locally...
echo.
echo Please install MongoDB manually:
echo 1. Download from: https://www.mongodb.com/try/download/community
echo 2. Install with default settings
echo 3. Start MongoDB service: net start MongoDB
echo.
echo After installation, press any key to continue...
pause >nul
goto create_env_local

:skip_setup
echo ℹ️  Skipping MongoDB setup
goto create_env_local

:create_env_docker
echo ℹ️  Creating .env file for Docker setup...

if exist ".env" (
    echo ⚠️  .env file already exists
    set /p overwrite="Do you want to overwrite it? (y/N): "
    if /i not "!overwrite!"=="y" (
        echo ℹ️  Keeping existing .env file
        goto install_deps
    )
)

(
echo # Database Configuration
echo MONGODB_URI=mongodb://admin:password@localhost:27017/revenue_dashboard?authSource=admin
echo MONGODB_TEST_URI=mongodb://localhost:27017/revenue_dashboard_test
echo.
echo # Server Configuration
echo PORT=3001
echo NODE_ENV=development
echo API_BASE_URL=http://localhost:3001/api
echo.
echo # JWT Configuration (required)
echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-%RANDOM%
echo JWT_EXPIRES_IN=24h
echo.
echo # CORS Configuration
echo CORS_ORIGIN=http://localhost:3000
echo.
echo # Rate Limiting
echo RATE_LIMIT_WINDOW_MS=900000
echo RATE_LIMIT_MAX_REQUESTS=100
) > .env

echo ✅ .env file created for Docker setup
goto install_deps

:create_env_local
echo ℹ️  Creating .env file for local setup...

if exist ".env" (
    echo ⚠️  .env file already exists
    set /p overwrite="Do you want to overwrite it? (y/N): "
    if /i not "!overwrite!"=="y" (
        echo ℹ️  Keeping existing .env file
        goto install_deps
    )
)

(
echo # Database Configuration
echo MONGODB_URI=mongodb://localhost:27017/revenue_dashboard
echo MONGODB_TEST_URI=mongodb://localhost:27017/revenue_dashboard_test
echo.
echo # Server Configuration
echo PORT=3001
echo NODE_ENV=development
echo API_BASE_URL=http://localhost:3001/api
echo.
echo # JWT Configuration (required)
echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-%RANDOM%
echo JWT_EXPIRES_IN=24h
echo.
echo # CORS Configuration
echo CORS_ORIGIN=http://localhost:3000
echo.
echo # Rate Limiting
echo RATE_LIMIT_WINDOW_MS=900000
echo RATE_LIMIT_MAX_REQUESTS=100
) > .env

echo ✅ .env file created for local setup

:install_deps
echo ℹ️  Installing dependencies...
npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)
echo ✅ Dependencies installed

echo ℹ️  Building project...
npm run build
if %errorlevel% neq 0 (
    echo ❌ Failed to build project
    pause
    exit /b 1
)
echo ✅ Project built successfully

echo ℹ️  Testing MongoDB connection...
timeout /t 5 /nobreak >nul

REM Test connection with Node.js
node -e "const mongoose = require('mongoose'); const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/revenue_dashboard'; mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 }).then(() => { console.log('✅ MongoDB connection successful'); process.exit(0); }).catch((error) => { console.log('❌ MongoDB connection failed:', error.message); process.exit(1); });"
if %errorlevel% neq 0 (
    echo ❌ MongoDB connection test failed
    echo Please check if MongoDB is running
    pause
    exit /b 1
)

echo ℹ️  Seeding database...
npm run seed
if %errorlevel% neq 0 (
    echo ⚠️  Failed to seed database (this is optional)
) else (
    echo ✅ Database seeded successfully
)

echo.
echo ✅ Setup completed successfully!
echo.
echo ℹ️  Next steps:
echo 1. Start the backend server: npm run dev
echo 2. Test the API: curl http://localhost:3001/api/health
echo 3. Start the frontend: cd ../revenue-dashboard ^&^& npm run dev
echo.
echo ℹ️  MongoDB connection string:
if exist ".env" (
    findstr "MONGODB_URI" .env
)

pause


