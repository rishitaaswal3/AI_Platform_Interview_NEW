#!/bin/bash

echo "Creating .env.local file..."

cat > .env.local << 'ENVFILE'
# Vapi AI Configuration (REQUIRED for interviews to work)
NEXT_PUBLIC_VAPI_WEB_TOKEN=
NEXT_PUBLIC_VAPI_WORKFLOW_ID=

# Google Generative AI (Gemini)
GOOGLE_GENERATIVE_AI_API_KEY=

# Base URL (for development use http://localhost:3000)
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# Firebase Client Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Firebase Admin Configuration
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# Python Backend URL (for AI resume analysis)
NEXT_PUBLIC_PYTHON_BACKEND_URL=http://localhost:5000
ENVFILE

echo "✅ .env.local file created!"
echo ""
echo "📝 Next steps:"
echo "1. Edit .env.local and add your API keys"
echo "2. Get VAPI key from: https://vapi.ai"
echo "3. Get Firebase config from: https://console.firebase.google.com"
echo "4. Get Google Gemini API from: https://makersuite.google.com/app/apikey"
echo "5. Restart your dev server: npm run dev"
echo ""
echo "See SETUP_INSTRUCTIONS.md for detailed setup guide"

chmod +x create-env.sh
