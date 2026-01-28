#!/bin/bash

# FitForge Database Reset Script
# Resets the database to initial state with seed data

set -e

echo "🔄 Resetting FitForge Database..."
echo "================================"
echo ""
echo "⚠️  WARNING: This will delete all data!"
read -p "Are you sure? (y/N) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Cancelled."
    exit 1
fi

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

PGUSER=${PGUSER:-fitforge_user}
PGDATABASE=${PGDATABASE:-fitforge_db}

echo "📦 Dropping and recreating database..."

# Run schema
docker compose exec -T postgres psql -U $PGUSER -d $PGDATABASE -f /docker-entrypoint-initdb.d/01-schema.sql

# Run seed data
docker compose exec -T postgres psql -U $PGUSER -d $PGDATABASE -f /docker-entrypoint-initdb.d/02-seed.sql

echo ""
echo "✅ Database reset complete!"
echo ""
