#!/bin/bash

# FitForge Backend Stop Script
# Gracefully stops all services

echo "🛑 Stopping FitForge Backend..."
echo "================================"

# Stop containers
docker compose down

echo ""
echo "✅ FitForge Backend stopped successfully!"
echo ""
echo "💡 To remove data volumes as well, run:"
echo "   docker compose down -v"
echo ""
