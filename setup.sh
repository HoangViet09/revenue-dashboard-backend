#!/bin/bash

# Revenue Dashboard Backend - Automated Setup Script
# This script sets up the entire backend from scratch

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Print colored output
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

print_header() {
    echo -e "${BLUE}"
    echo "=========================================="
    echo "  Revenue Dashboard Backend Setup"
    echo "=========================================="
    echo -e "${NC}"
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
check_prerequisites() {
    print_info "Checking prerequisites..."
    
    # Check Node.js
    if command_exists node; then
        NODE_VERSION=$(node --version | cut -d'v' -f2)
        print_status "Node.js found: v$NODE_VERSION"
        
        # Check if version is >= 16
        if [ "$(printf '%s\n' "16.0.0" "$NODE_VERSION" | sort -V | head -n1)" = "16.0.0" ]; then
            print_status "Node.js version is compatible"
        else
            print_error "Node.js version must be 16.0.0 or higher"
            exit 1
        fi
    else
        print_error "Node.js is not installed. Please install Node.js 16+ from https://nodejs.org/"
        exit 1
    fi
    
    # Check npm
    if command_exists npm; then
        NPM_VERSION=$(npm --version)
        print_status "npm found: v$NPM_VERSION"
    else
        print_error "npm is not installed"
        exit 1
    fi
    
    # Check Git
    if command_exists git; then
        GIT_VERSION=$(git --version | cut -d' ' -f3)
        print_status "Git found: v$GIT_VERSION"
    else
        print_warning "Git is not installed. Some features may not work properly."
    fi
    
    # Check MongoDB
    if command_exists mongod; then
        print_status "MongoDB found"
    elif command_exists docker; then
        print_status "Docker found - will use Docker for MongoDB"
    else
        print_warning "Neither MongoDB nor Docker found. You'll need to install one of them."
    fi
}

# Setup MongoDB
setup_mongodb() {
    print_info "Setting up MongoDB..."
    
    if command_exists docker; then
        print_info "Using Docker for MongoDB..."
        
        # Check if MongoDB container already exists
        if docker ps -a --format "table {{.Names}}" | grep -q "mongodb-revenue-dashboard"; then
            print_info "MongoDB container already exists. Starting it..."
            docker start mongodb-revenue-dashboard
        else
            print_info "Creating MongoDB container..."
            docker run -d \
                --name mongodb-revenue-dashboard \
                -p 27017:27017 \
                -e MONGO_INITDB_DATABASE=revenue_dashboard \
                mongo:latest
        fi
        
        # Wait for MongoDB to be ready
        print_info "Waiting for MongoDB to be ready..."
        sleep 10
        
        # Test connection
        if docker exec mongodb-revenue-dashboard mongosh --eval "db.runCommand('ping')" >/dev/null 2>&1; then
            print_status "MongoDB is ready"
        else
            print_warning "MongoDB might not be ready yet. Continuing anyway..."
        fi
        
    elif command_exists mongod; then
        print_info "Using local MongoDB installation..."
        
        # Check if MongoDB is running
        if pgrep mongod >/dev/null; then
            print_status "MongoDB is already running"
        else
            print_info "Starting MongoDB service..."
            if command_exists systemctl; then
                sudo systemctl start mongod
                sudo systemctl enable mongod
            elif command_exists brew; then
                brew services start mongodb/brew/mongodb-community
            else
                print_warning "Please start MongoDB manually"
            fi
        fi
    else
        print_error "No MongoDB setup found. Please install MongoDB or Docker."
        exit 1
    fi
}

# Install dependencies
install_dependencies() {
    print_info "Installing dependencies..."
    
    if [ -f "package-lock.json" ]; then
        npm ci
    else
        npm install
    fi
    
    print_status "Dependencies installed"
}

# Setup environment
setup_environment() {
    print_info "Setting up environment..."
    
    if [ ! -f ".env" ]; then
        if [ -f ".env.example" ]; then
            cp .env.example .env
            print_status "Environment file created from .env.example"
        else
            print_error ".env.example file not found"
            exit 1
        fi
    else
        print_status "Environment file already exists"
    fi
    
    # Generate a secure JWT secret if not set
    if grep -q "your-super-secret-jwt-key-change-this-in-production" .env; then
        JWT_SECRET=$(openssl rand -base64 32 2>/dev/null || date +%s | sha256sum | base64 | head -c 32)
        sed -i.bak "s/your-super-secret-jwt-key-change-this-in-production/$JWT_SECRET/" .env
        rm -f .env.bak
        print_status "Generated secure JWT secret"
    fi
}

# Build the project
build_project() {
    print_info "Building the project..."
    npm run build
    print_status "Project built successfully"
}

# Run migrations
run_migrations() {
    print_info "Running database migrations..."
    npm run migrate
    print_status "Database migrations completed"
}

# Seed the database
seed_database() {
    print_info "Seeding the database..."
    npm run seed
    print_status "Database seeded with sample data"
}

# Test the setup
test_setup() {
    print_info "Testing the setup..."
    
    # Test if the server can start
    timeout 10s npm start >/dev/null 2>&1 &
    SERVER_PID=$!
    
    sleep 5
    
    # Test health endpoint
    if curl -s http://localhost:3001/api/health >/dev/null; then
        print_status "Server is running and responding"
    else
        print_warning "Server might not be responding yet"
    fi
    
    # Kill the test server
    kill $SERVER_PID 2>/dev/null || true
}

# Main setup function
main() {
    print_header
    
    print_info "Starting automated setup..."
    
    # Check prerequisites
    check_prerequisites
    
    # Setup MongoDB
    setup_mongodb
    
    # Install dependencies
    install_dependencies
    
    # Setup environment
    setup_environment
    
    # Build project
    build_project
    
    # Run migrations
    run_migrations
    
    # Seed database
    seed_database
    
    # Test setup
    test_setup
    
    echo ""
    print_status "Setup completed successfully!"
    echo ""
    echo -e "${GREEN}🎉 Revenue Dashboard Backend is ready!${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Start the server: ${BLUE}npm start${NC}"
    echo "2. Or start in development mode: ${BLUE}npm run dev${NC}"
    echo "3. Access the API at: ${BLUE}http://localhost:3001/api${NC}"
    echo "4. Health check: ${BLUE}http://localhost:3001/api/health${NC}"
    echo ""
    echo "Default admin credentials:"
    echo "  Email: ${BLUE}admin@revenue-dashboard.com${NC}"
    echo "  Password: ${BLUE}admin123${NC}"
    echo ""
    echo "Default user credentials:"
    echo "  Email: ${BLUE}user@revenue-dashboard.com${NC}"
    echo "  Password: ${BLUE}user123${NC}"
    echo ""
}

# Handle script interruption
trap 'print_error "Setup interrupted"; exit 1' INT TERM

# Run main function
main "$@"
