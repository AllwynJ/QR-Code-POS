#!/bin/bash

# ============================================
# Quick Start Script for Local Development
# ============================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}Restaurant POS - Quick Start${NC}"
echo "=============================="

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}Node.js not found. Please install Node.js 20+ first.${NC}"
    echo "Visit: https://nodejs.org/"
    exit 1
fi

# Check Node version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${YELLOW}Node.js version 18+ required. You have: $(node -v)${NC}"
    exit 1
fi

echo "Node.js $(node -v) detected"

# Check for Docker (optional for dev)
if command -v docker &> /dev/null; then
    echo "Docker detected - will use for PostgreSQL"
    USE_DOCKER=true
else
    echo "Docker not found - you'll need to configure PostgreSQL manually"
    USE_DOCKER=false
fi

# Install dependencies
echo ""
echo "Installing dependencies..."
npm install

# Setup environment
if [ ! -f .env ]; then
    echo ""
    echo "Creating .env file..."
    cp .env.example .env
    
    # Generate a random secret
    RANDOM_SECRET=$(openssl rand -base64 32 2>/dev/null || head -c 32 /dev/urandom | base64)
    
    # Update the .env file with the random secret
    if [[ "$OSTYPE" == "darwin"* ]]; then
        sed -i '' "s/your-super-secret-key-change-in-production/$RANDOM_SECRET/" .env
    else
        sed -i "s/your-super-secret-key-change-in-production/$RANDOM_SECRET/" .env
    fi
    
    echo -e "${YELLOW}Please edit .env and add your Stripe API keys${NC}"
fi

# Start PostgreSQL with Docker if available
if [ "$USE_DOCKER" = true ]; then
    echo ""
    echo "Starting PostgreSQL..."
    docker run -d \
        --name restaurant-pos-db \
        -e POSTGRES_USER=postgres \
        -e POSTGRES_PASSWORD=postgres \
        -e POSTGRES_DB=restaurant_pos \
        -p 5432:5432 \
        postgres:15-alpine 2>/dev/null || echo "Database container may already exist"
    
    # Wait for database
    echo "Waiting for database to be ready..."
    sleep 5
fi

# Generate Prisma client
echo ""
echo "Generating Prisma client..."
npx prisma generate

# Push database schema
echo ""
echo "Setting up database schema..."
npx prisma db push

# Seed database
echo ""
echo "Seeding demo data..."
npm run db:seed

echo ""
echo -e "${GREEN}=============================="
echo "Setup Complete!"
echo "==============================${NC}"
echo ""
echo "To start the development server:"
echo -e "  ${GREEN}npm run dev${NC}"
echo ""
echo "Then open:"
echo "  - Customer Menu: http://localhost:3000/menu/main-table-1-token"
echo "  - Admin Dashboard: http://localhost:3000/admin/login"
echo "  - Kitchen Display: http://localhost:3000/kitchen"
echo ""
echo "Admin login:"
echo "  Email: admin@demo.com"
echo "  Password: admin123"
echo ""
if [ ! -f .env ] || grep -q "sk_test_\.\.\." .env; then
    echo -e "${YELLOW}Note: Configure your Stripe keys in .env for payments to work${NC}"
fi
