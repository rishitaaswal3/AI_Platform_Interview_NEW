# 🎯 Stripe Product Setup Guide

## ✅ What I've Done

I've added your Stripe Product ID (`prod_TFlQUFAGNFzzwU`) to the codebase with proper integration logic:

1. ✅ Added `STRIPE_CONFIG` object in `constants/index.ts`
2. ✅ Updated subscription plans to use the product ID
3. ✅ Enhanced checkout route with product validation
4. ✅ Improved webhook handler with product tracking
5. ✅ Added TypeScript types for product IDs

---

## 📋 Next Steps - Complete Your Stripe Setup

### Step 1: Finish Creating the Product in Stripe

From your Stripe dashboard screenshot, you need to:

1. **Set the Product Name**: e.g., "Pro Plan" or "Premium Plan"
2. **Add a Description** (optional): Describe what the plan includes
3. **Add a Price**:
   - Click "Add pricing" or set the price field
   - Enter amount: **$19.00** (or your desired price)
   - Select billing period: **Monthly (recurring)**
   - Click "Save"

4. After saving, Stripe will generate a **Price ID** (starts with `price_`)
   - Example: `price_1OGbX2KYlo4eZvKYpPxyz123`
   - Copy this Price ID

### Step 2: Update the Code with Your Price ID

Open `/home/whoami/my-ecommerce-site/AI_Platform_Interview-main1/constants/index.ts` and update line 246:

```typescript
// Change this line:
priceId: "price_YOUR_PRICE_ID_HERE", 

// To your actual Price ID:
priceId: "price_1OGbX2KYlo4eZvKYpPxyz123", // Example
```

### Step 3: Create Enterprise Product (Optional)

If you want to offer an Enterprise plan:

1. In Stripe Dashboard > Products, click **"Add product"**
2. Name: "Enterprise Plan"
3. Description: "Advanced features for teams"
4. Add pricing: **$49.00/month** (recurring)
5. Save and copy the **Product ID** and **Price ID**

Update `constants/index.ts` lines 248-250:

```typescript
enterprise: {
  productId: "prod_YOUR_ENTERPRISE_PRODUCT_ID", // Your new product ID
  priceId: "price_YOUR_ENTERPRISE_PRICE_ID",   // Your new price ID
},
```

### Step 4: Install Stripe Packages

Run this command in your terminal:

```bash
cd /home/whoami/my-ecommerce-site/AI_Platform_Interview-main1
npm install stripe @stripe/stripe-js
```

### Step 5: Configure Environment Variables

Create or update your `.env.local` file:

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Base URL
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

**Where to find these keys:**
- Go to Stripe Dashboard > **Developers > API Keys**
- Copy the **Publishable key** (starts with `pk_test_`)
- Copy the **Secret key** (starts with `sk_test_`)
- For webhook secret, see Step 6

### Step 6: Enable the Stripe Integration

Once you have:
- ✅ Created products and got Price IDs
- ✅ Updated constants/index.ts with Price IDs
- ✅ Installed Stripe packages
- ✅ Added environment variables

**Uncomment the Stripe code in these files:**

1. **`app/api/stripe/create-checkout/route.ts`**
   - Uncomment lines 36-57 (the Stripe checkout session code)
   - Comment out or remove lines 60-67 (temporary error response)

2. **`app/api/stripe/webhook/route.ts`**
   - Uncomment lines 18-54 (webhook event handling)
   - Uncomment lines 73-182 (helper functions)
   - Comment out lines 57-61 (temporary error response)

### Step 7: Test the Integration

1. **Start your development server:**
   ```bash
   npm run dev
   ```

2. **Go to the pricing page:**
   - Navigate to `http://localhost:3000/pricing`
   - Click "Subscribe Now" on the Pro plan

3. **Use Stripe test cards:**
   - Card number: `4242 4242 4242 4242`
   - Expiry: Any future date (e.g., 12/25)
   - CVC: Any 3 digits (e.g., 123)
   - ZIP: Any 5 digits (e.g., 12345)

4. **Complete the checkout**
   - You should be redirected to the dashboard
   - Check your Firestore database for the subscription record

---

## 🔍 Verification Checklist

Use this checklist to ensure everything is set up correctly:

- [ ] Product created in Stripe with Price ID
- [ ] Price ID added to `constants/index.ts`
- [ ] Stripe packages installed (`npm install stripe @stripe/stripe-js`)
- [ ] Environment variables configured in `.env.local`
- [ ] Stripe code uncommented in checkout route
- [ ] Stripe code uncommented in webhook route
- [ ] Test purchase completed successfully
- [ ] Subscription record appears in Firestore
- [ ] User can download PDFs after subscribing

---

## 📊 Current Configuration

### Your Product Setup:

**Pro Plan:**
- Product ID: `prod_TFlQUFAGNFzzwU` ✅
- Price ID: `price_YOUR_PRICE_ID_HERE` ⚠️ (Needs update)
- Amount: $19/month
- Features: Unlimited interviews, PDF downloads, analytics

**Enterprise Plan:**
- Product ID: `prod_YOUR_ENTERPRISE_PRODUCT_ID` ⚠️ (Not created yet)
- Price ID: `price_YOUR_ENTERPRISE_PRICE_ID` ⚠️ (Not created yet)
- Amount: $49/month
- Features: Everything in Pro + API access, team features

---

## 🐛 Troubleshooting

### "Invalid price ID" Error
- Make sure the Price ID in `constants/index.ts` matches exactly what's in Stripe
- Price IDs are case-sensitive and must include the `price_` prefix

### "Stripe is not configured yet" Error
- You haven't uncommented the Stripe code in the API routes
- Environment variables are missing or incorrect

### Checkout Session Not Creating
- Check that `STRIPE_SECRET_KEY` is set correctly
- Verify the Price ID exists in your Stripe account
- Check the browser console and terminal logs for errors

### Webhook Not Working (for production)
- Make sure you've added the webhook endpoint in Stripe Dashboard
- Verify the webhook secret matches your environment variable
- For local testing, use Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe/webhook`

---

## 📚 Key Files Modified

1. **`constants/index.ts`** - Added STRIPE_CONFIG with your product ID
2. **`types/index.d.ts`** - Added productId to SubscriptionPlan interface
3. **`app/api/stripe/create-checkout/route.ts`** - Enhanced with product validation
4. **`app/api/stripe/webhook/route.ts`** - Improved webhook handlers with product tracking

---

## 🚀 Quick Commands

```bash
# Install Stripe packages
npm install stripe @stripe/stripe-js

# Start development server
npm run dev

# Test Stripe webhooks locally
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook

# Check if packages are installed
npm list stripe @stripe/stripe-js
```

---

## 💡 Tips

1. **Use Test Mode First**: Always test in Stripe's test mode before going live
2. **Keep Keys Secret**: Never commit your secret keys to Git
3. **Monitor Logs**: Watch the terminal and browser console for helpful error messages
4. **Start Simple**: Get Pro plan working first, then add Enterprise later
5. **Use Stripe CLI**: It's invaluable for testing webhooks locally

---

## 📞 Need Help?

If you run into issues:
1. Check the console logs (both browser and server)
2. Review Stripe Dashboard > Developers > Logs for API errors
3. Verify all environment variables are set correctly
4. Make sure all Price IDs match between Stripe and your code

---

## ✨ What Happens After Setup

Once configured, your users will be able to:
- ✅ View pricing plans on `/pricing`
- ✅ Click "Subscribe Now" and checkout via Stripe
- ✅ Automatically get upgraded to Pro/Enterprise
- ✅ Download PDF feedback reports
- ✅ Create unlimited interviews
- ✅ See their subscription status in the dashboard

The system will automatically:
- ✅ Create subscription records in Firestore
- ✅ Handle subscription renewals
- ✅ Process cancellations
- ✅ Enforce feature access based on plan

---

**Ready to go?** Start with Step 1 above! 🚀


