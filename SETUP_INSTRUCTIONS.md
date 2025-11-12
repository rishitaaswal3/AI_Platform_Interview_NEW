# AI Interview Platform - Setup Instructions

## Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Python** (v3.8 or higher)
- **Git**

## Quick Setup Guide

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd AI_Platform_Interview-main1
```

### 2. Install Dependencies

#### Frontend (Next.js)
```bash
npm install
```

#### Backend (Python)
```bash
cd python-backend
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
cd ..
```

### 3. Environment Variables Setup

1. Copy the example environment file:
```bash
cp .env.local.example .env.local
```

2. Edit `.env.local` and add your API keys:

#### Firebase Configuration
- Go to [Firebase Console](https://console.firebase.google.com/)
- Create a new project or use existing
- Go to **Project Settings** > **Service Accounts**
- Click **Generate New Private Key**
- Copy the credentials to your `.env.local`:
  - `FIREBASE_PROJECT_ID`
  - `FIREBASE_CLIENT_EMAIL`
  - `FIREBASE_PRIVATE_KEY`

- Go to **Project Settings** > **General** > **Your apps**
- Copy the Firebase config to `.env.local`:
  - `NEXT_PUBLIC_FIREBASE_API_KEY`
  - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
  - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
  - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
  - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
  - `NEXT_PUBLIC_FIREBASE_APP_ID`

#### Stripe Configuration (for payments)
- Go to [Stripe Dashboard](https://dashboard.stripe.com/)
- Get your keys from **Developers** > **API keys**:
  - `STRIPE_SECRET_KEY`
  - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- Set up webhook and get:
  - `STRIPE_WEBHOOK_SECRET`

#### VAPI AI Configuration (for AI interviews)
- Sign up at [Vapi.ai](https://vapi.ai/)
- Get your API keys:
  - `VAPI_API_KEY`
  - `NEXT_PUBLIC_VAPI_PUBLIC_KEY`
  - `NEXT_PUBLIC_VAPI_WORKFLOW_ID`

#### Google AI Configuration
- Get API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
  - `GOOGLE_GENERATIVE_AI_API_KEY`

### 4. Run the Application

#### Start the Next.js development server
```bash
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000)

#### Start the Python backend (in a separate terminal)
```bash
cd python-backend
# Activate venv first
venv\Scripts\activate  # Windows
# or
source venv/bin/activate  # Mac/Linux

python app.py
```

The Python backend will run at [http://localhost:5000](http://localhost:5000)

## Project Structure

```
AI_Platform_Interview-main1/
├── app/                      # Next.js app directory
│   ├── (auth)/              # Authentication pages
│   ├── (root)/              # Main app pages
│   └── api/                 # API routes
├── components/              # React components
├── lib/                     # Utility functions
│   └── actions/             # Server actions
├── firebase/                # Firebase configuration
├── python-backend/          # Python Flask backend
│   ├── app.py              # Main Flask app
│   ├── requirements.txt    # Python dependencies
│   └── venv/               # Virtual environment (not in git)
├── public/                  # Static assets
├── types/                   # TypeScript types
├── .env.local              # Environment variables (not in git)
├── .env.local.example      # Environment template
├── .gitignore              # Git ignore rules
└── package.json            # Node.js dependencies
```

## Common Issues & Solutions

### Authentication Not Working
1. **Check Firebase credentials** in `.env.local`
2. **Verify Firebase Authentication** is enabled in Firebase Console
3. **Check browser console** for error messages
4. **Clear browser cache** and cookies

### Python Backend Errors
1. **Ensure virtual environment is activated**
2. **Reinstall Python dependencies**: `pip install -r requirements.txt`
3. **Check Python version**: `python --version` (should be 3.8+)

### Build Errors
1. **Delete node_modules** and reinstall: `rm -rf node_modules && npm install`
2. **Clear Next.js cache**: `rm -rf .next`
3. **Check Node version**: `node --version` (should be 18+)

## Deployment

### Vercel (Recommended for Next.js)
1. Push your code to GitHub
2. Import project to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Python Backend Deployment
- Deploy to services like:
  - Heroku
  - AWS Lambda
  - Google Cloud Run
  - Railway

Remember to update `NEXT_PUBLIC_PYTHON_BACKEND_URL` with your deployed backend URL.

## Security Notes

⚠️ **NEVER commit these files to Git:**
- `.env.local`
- `.env`
- `python-backend/venv/`
- `node_modules/`
- `.next/`

✅ **Always commit:**
- `.env.local.example` (with placeholder values)
- Source code files
- Configuration files

## Support

For issues or questions:
1. Check the documentation files in the repo
2. Review Firebase/Stripe/VAPI documentation
3. Check browser console for errors
4. Create an issue in the repository

## License

[Your License Here]
