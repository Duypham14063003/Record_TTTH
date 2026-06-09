#!/bin/bash

echo "🚀 Teacher Desktop Recorder - Setup Script"
echo "=========================================="
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found"
    echo "Please run this script from apps/desktop directory"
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

echo ""
echo "=========================================="
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env file with your backend URL and Bunny credentials"
echo "2. Run 'npm run dev' to start development mode"
echo ""
echo "📚 Documentation:"
echo "  - QUICKSTART.md - How to run the app"
echo "  - PROJECT_SUMMARY.md - Overview and next steps"
echo "  - TODO.md - Features roadmap"
echo ""
echo "Happy coding! 🎉"
