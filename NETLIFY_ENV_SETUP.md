# Environment Variables for PayPal Integration

## Required Environment Variables (Add these to Netlify)

### Firebase Admin SDK
```
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----"
```

**How to get Firebase Admin credentials:**
1. Go to Firebase Console → Project Settings → Service Accounts
2. Click "Generate New Private Key"
3. Download the JSON file
4. Copy `project_id` → `FIREBASE_PROJECT_ID`
5. Copy `client_email` → `FIREBASE_CLIENT_EMAIL`
6. Copy `private_key` → `FIREBASE_PRIVATE_KEY` (keep the \n characters)

### PayPal Credentials

#### For Development/Testing (Sandbox)
```
VITE_PAYPAL_CLIENT_ID=your-sandbox-client-id
PAYPAL_CLIENT_ID=your-sandbox-client-id
PAYPAL_CLIENT_SECRET=your-sandbox-client-secret
PAYPAL_MODE=sandbox
```

#### For Production (Live)
```
VITE_PAYPAL_CLIENT_ID=your-live-client-id
PAYPAL_CLIENT_ID=ATxEMYAYlSEJNZLvSQl6WetEhRrnSh44u9ffVNtjctdzVcbddh-X2ISW3ggDV_3pRC10EonJMujJDMeF
PAYPAL_CLIENT_SECRET=EGNXjDsBOPhQwAHcwVAr3TEuLAKORzn_Ap9OOI4ZJfh6FZkfOUnLuBuLtBXtYhMnHh4wnnRGzbuVcz9g
PAYPAL_MODE=live
```

**How to get PayPal credentials:**
1. Go to https://developer.paypal.com/dashboard/
2. Create a REST API app
3. For Sandbox:
   - Copy "Client ID" from Sandbox section
   - Copy "Secret" from Sandbox section
4. For Live (when ready):
   - Copy "Client ID" from Live section
   - Copy "Secret" from Live section

### Netlify Site URL (auto-populated by Netlify)
```
URL=https://your-site.netlify.app
```
This is automatically set by Netlify, no action needed.

---

## Setting Environment Variables in Netlify

### Via Netlify Dashboard:
1. Go to your site in Netlify Dashboard
2. Navigate to **Site settings** → **Environment variables**
3. Click **Add a variable**
4. Add each variable listed above

### Via Netlify CLI:
```bash
netlify env:set FIREBASE_PROJECT_ID "your-value"
netlify env:set FIREBASE_CLIENT_EMAIL "your-value"
netlify env:set FIREBASE_PRIVATE_KEY "your-value"
netlify env:set PAYPAL_CLIENT_ID "your-value"
netlify env:set PAYPAL_CLIENT_SECRET "your-value"
netlify env:set PAYPAL_MODE "sandbox"
netlify env:set VITE_PAYPAL_CLIENT_ID "your-value"
```

---

## Security Notes

> **NEVER commit secrets to git!**
> - Keep `.env.local` in `.gitignore`
> - Only set sensitive values in Netlify Dashboard
> - Use Sandbox credentials for development
> - Switch to Live credentials only after thorough testing

---

## Testing Locally with Netlify CLI

To test functions locally:

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Create .env file (DO NOT COMMIT)
cp .env.example .env.local

# Add your environment variables to .env.local
# Then link to your Netlify site
netlify link

# Pull environment variables from Netlify
netlify env:pull

# Run dev server with functions
netlify dev
```

This will run your site at `http://localhost:8888` with functions at `http://localhost:8888/.netlify/functions/`
