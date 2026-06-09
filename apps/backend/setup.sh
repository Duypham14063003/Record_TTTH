#!/bin/bash

echo "🚀 Teacher Recorder Backend - Setup Script"
echo "=========================================="
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found"
    echo "Please run this script from apps/backend directory"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "⚠️  Warning: Node.js 18+ recommended (you have v$NODE_VERSION)"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

# Create .env if not exists
if [ ! -f ".env" ]; then
    echo ""
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created"
    echo "⚠️  Don't forget to update .env with your values!"
else
    echo "✅ .env file already exists"
fi

# Start PostgreSQL with Docker
echo ""
echo "🐘 Starting PostgreSQL with Docker..."
docker-compose up -d postgres

if [ $? -ne 0 ]; then
    echo "⚠️  Docker Compose failed. Please ensure Docker is running."
    echo "Or setup PostgreSQL manually and update DATABASE_URL in .env"
else
    echo "✅ PostgreSQL started"
    echo "⏳ Waiting for database to be ready..."
    sleep 5
fi

# Generate Prisma Client
echo ""
echo "🔨 Generating Prisma Client..."
npm run prisma:generate

if [ $? -ne 0 ]; then
    echo "❌ Failed to generate Prisma Client"
    exit 1
fi

# Run migrations
echo ""
echo "🗄️  Running database migrations..."
npm run prisma:migrate

if [ $? -ne 0 ]; then
    echo "⚠️  Migration failed. Check your DATABASE_URL in .env"
else
    echo "✅ Migrations completed"
fi

echo ""
echo "=========================================="
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env with your API keys and credentials"
echo "2. Run 'npm run start:dev' to start development server"
echo "3. Visit http://localhost:3001/api/docs for Swagger docs"
echo ""
echo "📚 Documentation:"
echo "  - README.md - Full documentation"
echo "  - Swagger: http://localhost:3001/api/docs"
echo ""
echo "Happy coding! 🎉"
