#!/bin/bash

# MongoDB Setup Script for Revenue Dashboard Backend
# This script helps setup MongoDB for the backend

set -e

echo "🚀 MongoDB Setup Script for Revenue Dashboard Backend"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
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
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Check if running on Windows (Git Bash)
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "cygwin" ]]; then
    IS_WINDOWS=true
else
    IS_WINDOWS=false
fi

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if MongoDB is running
check_mongodb_running() {
    if command_exists mongod; then
        if pgrep -x "mongod" > /dev/null; then
            return 0
        fi
    fi
    return 1
}

# Function to check if Docker is running
check_docker_running() {
    if command_exists docker; then
        if docker info >/dev/null 2>&1; then
            return 0
        fi
    fi
    return 1
}

# Function to setup MongoDB with Docker
setup_mongodb_docker() {
    print_info "Setting up MongoDB with Docker..."
    
    if ! check_docker_running; then
        print_error "Docker is not running. Please start Docker Desktop first."
        exit 1
    fi
    
    # Check if MongoDB container already exists
    if docker ps -a --format "table {{.Names}}" | grep -q "mongodb"; then
        print_warning "MongoDB container already exists"
        read -p "Do you want to remove and recreate it? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            docker stop mongodb 2>/dev/null || true
            docker rm mongodb 2>/dev/null || true
        else
            print_info "Starting existing MongoDB container..."
            docker start mongodb
            return 0
        fi
    fi
    
    # Create MongoDB container
    print_info "Creating MongoDB container..."
    docker run -d \
        --name mongodb \
        -p 27017:27017 \
        -e MONGO_INITDB_ROOT_USERNAME=admin \
        -e MONGO_INITDB_ROOT_PASSWORD=password \
        -e MONGO_INITDB_DATABASE=revenue_dashboard \
        mongo:latest
    
    # Wait for MongoDB to start
    print_info "Waiting for MongoDB to start..."
    sleep 10
    
    # Check if container is running
    if docker ps --format "table {{.Names}}" | grep -q "mongodb"; then
        print_status "MongoDB container is running"
    else
        print_error "Failed to start MongoDB container"
        exit 1
    fi
}

# Function to setup MongoDB locally
setup_mongodb_local() {
    print_info "Setting up MongoDB locally..."
    
    if [[ "$IS_WINDOWS" == true ]]; then
        print_info "Windows detected. Please install MongoDB manually:"
        print_info "1. Download from: https://www.mongodb.com/try/download/community"
        print_info "2. Install with default settings"
        print_info "3. Start MongoDB service: net start MongoDB"
        return 0
    fi
    
    # Check OS and install MongoDB
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        if command_exists brew; then
            print_info "Installing MongoDB with Homebrew..."
            brew tap mongodb/brew
            brew install mongodb-community
            brew services start mongodb/brew/mongodb-community
        else
            print_error "Homebrew not found. Please install Homebrew first:"
            print_info "/bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
            exit 1
        fi
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        print_info "Installing MongoDB on Linux..."
        wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
        echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
        sudo apt-get update
        sudo apt-get install -y mongodb-org
        sudo systemctl start mongod
        sudo systemctl enable mongod
    else
        print_error "Unsupported operating system: $OSTYPE"
        exit 1
    fi
}

# Function to create .env file
create_env_file() {
    print_info "Creating .env file..."
    
    if [[ -f ".env" ]]; then
        print_warning ".env file already exists"
        read -p "Do you want to overwrite it? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            print_info "Keeping existing .env file"
            return 0
        fi
    fi
    
    # Determine MongoDB URI based on setup method
    if [[ "$1" == "docker" ]]; then
        MONGODB_URI="mongodb://admin:password@localhost:27017/revenue_dashboard?authSource=admin"
    else
        MONGODB_URI="mongodb://localhost:27017/revenue_dashboard"
    fi
    
    cat > .env << EOF
# Database Configuration
MONGODB_URI=${MONGODB_URI}
MONGODB_TEST_URI=mongodb://localhost:27017/revenue_dashboard_test

# Server Configuration
PORT=3001
NODE_ENV=development
API_BASE_URL=http://localhost:3001/api

# JWT Configuration (required)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-$(date +%s)
JWT_EXPIRES_IN=24h

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
EOF
    
    print_status ".env file created"
}

# Function to install dependencies
install_dependencies() {
    print_info "Installing dependencies..."
    npm install
    print_status "Dependencies installed"
}

# Function to build project
build_project() {
    print_info "Building project..."
    npm run build
    print_status "Project built successfully"
}

# Function to seed database
seed_database() {
    print_info "Seeding database..."
    npm run seed
    print_status "Database seeded successfully"
}

# Function to test connection
test_connection() {
    print_info "Testing MongoDB connection..."
    
    # Wait a bit for MongoDB to be ready
    sleep 5
    
    # Test connection with Node.js
    node -e "
    const mongoose = require('mongoose');
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/revenue_dashboard';
    
    mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
        .then(() => {
            console.log('✅ MongoDB connection successful');
            process.exit(0);
        })
        .catch((error) => {
            console.log('❌ MongoDB connection failed:', error.message);
            process.exit(1);
        });
    "
}

# Main setup function
main() {
    echo
    print_info "Choose MongoDB setup method:"
    echo "1) Docker (recommended for development)"
    echo "2) Local installation"
    echo "3) Skip MongoDB setup (assume already installed)"
    echo
    read -p "Enter your choice (1-3): " -n 1 -r
    echo
    
    case $REPLY in
        1)
            setup_mongodb_docker
            create_env_file "docker"
            ;;
        2)
            setup_mongodb_local
            create_env_file "local"
            ;;
        3)
            print_info "Skipping MongoDB setup"
            create_env_file "local"
            ;;
        *)
            print_error "Invalid choice"
            exit 1
            ;;
    esac
    
    # Install dependencies
    install_dependencies
    
    # Build project
    build_project
    
    # Test connection
    test_connection
    
    # Seed database
    seed_database
    
    echo
    print_status "Setup completed successfully!"
    echo
    print_info "Next steps:"
    echo "1. Start the backend server: npm run dev"
    echo "2. Test the API: curl http://localhost:3001/api/health"
    echo "3. Start the frontend: cd ../revenue-dashboard && npm run dev"
    echo
    print_info "MongoDB connection string:"
    if [[ -f ".env" ]]; then
        grep "MONGODB_URI" .env
    fi
}

# Run main function
main "$@"


