#!/bin/bash

# FitForge Backend Start Script
# Starts both PostgreSQL and Node.js backend with a single command

set -e

echo "🚀 Starting FitForge Backend..."
echo "================================"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is available
if ! docker compose version &> /dev/null; then
    echo "❌ Docker Compose is not available. Please install Docker Compose."
    exit 1
fi

# Load environment variables if .env exists
if [ -f .env ]; then
    echo "📁 Loading environment from .env file..."
    export $(cat .env | grep -v '^#' | xargs)
fi

# Build and start containers
echo "🔨 Building and starting containers..."
docker compose up --build -d

# Wait for services to be healthy
echo "⏳ Waiting for services to be ready..."

# Wait for database
echo "   Waiting for PostgreSQL..."
until docker compose exec -T postgres pg_isready -U ${PGUSER:-fitforge_user} -d ${PGDATABASE:-fitforge_db} > /dev/null 2>&1; do
    sleep 2
done
echo "   ✅ PostgreSQL is ready"

# Wait for backend
echo "   Waiting for Backend API..."
until curl -sf http://localhost:8001/health > /dev/null 2>&1; do
    sleep 2
done
echo "   ✅ Backend API is ready"

echo ""
echo "================================"
echo "✅ FitForge Backend is running!"
echo "================================"
echo ""
echo "📊 Services:"
echo "   • API:      http://localhost:8001/api"
echo "   • Health:   http://localhost:8001/health"
echo "   • Database: localhost:5432"
echo ""
echo "📝 Useful Commands:"
echo "   • View logs:     docker compose logs -f"
echo "   • Stop:          ./stop.sh"
echo "   • Reset DB:      ./reset-db.sh"
echo ""
