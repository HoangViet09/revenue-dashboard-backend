#!/bin/bash

# Quick Setup Script for Revenue Dashboard Backend
# This script provides a simple way to setup MongoDB and start the backend

set -e

echo "🚀 Quick Setup for Revenue Dashboard Backend"
echo "==========================================="

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "ℹ️  $1"
}

# Check if Docker is available
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    print_status "Docker is available"
    
    # Check if MongoDB container exists
    if docker ps -a --format "table {{.Names}}" | grep -q "mongodb"; then
        print_info "Starting existing MongoDB container..."
        docker start mongodb
    else
        print_info "Creating MongoDB container..."
        docker run -d \
            --name mongodb \
            -p 27017:27017 \
            -e MONGO_INITDB_ROOT_USERNAME=admin \
            -e MONGO_INITDB_ROOT_PASSWORD=password \
            -e MONGO_INITDB_DATABASE=revenue_dashboard \
            mongo:latest
        
        print_info "Waiting for MongoDB to start..."
        sleep 10
    fi
    
    # Create .env file for Docker
    cat > .env << EOF
# Database Configuration
MONGODB_URI=mongodb://admin:password@localhost:27017/revenue_dashboard?authSource=admin
MONGODB_TEST_URI=mongodb://localhost:27017/revenue_dashboard_test

# Server Configuration
PORT=3001
NODE_ENV=development
API_BASE_URL=http://localhost:3001/api

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-$(date +%s)
JWT_EXPIRES_IN=24h

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
EOF
    
    print_status "MongoDB setup with Docker completed"
    
else
    print_warning "Docker not available, using local MongoDB"
    
    # Create .env file for local MongoDB
    cat > .env << EOF
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/revenue_dashboard
MONGODB_TEST_URI=mongodb://localhost:27017/revenue_dashboard_test

# Server Configuration
PORT=3001
NODE_ENV=development
API_BASE_URL=http://localhost:3001/api

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-$(date +%s)
JWT_EXPIRES_IN=24h

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
EOF
    
    print_info "Please make sure MongoDB is running locally"
    print_info "Default connection: mongodb://localhost:27017/revenue_dashboard"
fi

# Install dependencies
print_info "Installing dependencies..."
npm install

# Build project
print_info "Building project..."
npm run build

# Seed database
print_info "Seeding database..."
npm run seed

print_status "Setup completed!"
echo
print_info "To start the backend:"
echo "  npm run dev"
echo
print_info "To test the API:"
echo "  curl http://localhost:3001/api/health"
echo
print_info "MongoDB connection:"
grep "MONGODB_URI" .env


