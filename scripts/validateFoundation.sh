#!/usr/bin/env bash

set -euo pipefail

ROOT_DIRECTORY="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIRECTORY"

echo ""
echo "Validating Docker Compose configuration"

docker compose config --quiet

echo ""
echo "Installing frontend dependencies"

cd frontend

npm ci

echo ""
echo "Running frontend lint"

npm run lint

echo ""
echo "Running frontend type checking"

npm run typecheck

echo ""
echo "Running frontend tests"

npm run test

echo ""
echo "Building Next.js application"

npm run build

cd "$ROOT_DIRECTORY"

echo ""
echo "Building and starting Docker services"

docker compose up -d --build --wait

echo ""
echo "Validating backend JavaScript syntax"

docker compose exec -T \
  backend npm run check:syntax

echo ""
echo "Validating backend models"

docker compose exec -T \
  backend npm run validate:models

echo ""
echo "Running backend tests"

docker compose exec -T \
  -e NODE_ENV=test \
  -e 'MONGO_URI=mongodb://mongodb:27017/finmarket_test?replicaSet=rs0' \
  -e 'DELIVERY_TEST_MONGO_URI=mongodb://mongodb:27017/finmarket_delivery_test?replicaSet=rs0' \
  -e 'CAMPAIGN_TEST_MONGO_URI=mongodb://mongodb:27017/finmarket_campaign_test?replicaSet=rs0' \
  -e DELIVERY_EMAIL_PROVIDER=mock \
  -e DELIVERY_FACEBOOK_PROVIDER=mock \
  -e SEED_TEST_MONGO_URI= \
  backend npm run test:ci

echo ""
echo "Validating Nginx configuration"

docker compose exec -T nginx nginx -t

echo ""
echo "Running gateway integration tests"

node --test scripts/testGateway.mjs

echo ""
echo "Foundation validation completed successfully."