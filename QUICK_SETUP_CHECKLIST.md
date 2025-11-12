# ⚡ Quick Setup Checklist

## Your Product ID: `prod_TFlQUFAGNFzzwU` ✅

---

## 🎯 3 Things You Must Do Right Now

### 1. Get Your Price ID from Stripe

In the Stripe dashboard where you're creating the product:
1. Fill in the **Name** field (e.g., "Pro Plan")
2. Scroll down to **Pricing** section
3. Enter **$19** for the price
4. Select **Recurring** > **Monthly**
5. Click **Save product**
6. Copy the **Price ID** that appears (looks like: `price_1ABC2def3GHI4jkl`)

### 2. Update This File

Open: `constants/index.ts` (line 246)

**Change:**
```typescript
priceId: "price_YOUR_PRICE_ID_HERE",
```

**To:**
```typescript
priceId: "price_YOUR_ACTUAL_PRICE_ID", // Paste the Price ID from Stripe
```

### 3. Install Stripe

Run this command:
```bash
cd /home/whoami/my-ecommerce-site/AI_Platform_Interview-main1
npm install stripe @stripe/stripe-js
```

---

## 📋 After That, Do These (5-10 minutes)

### 4. Get API Keys from Stripe

Go to: **Stripe Dashboard > Developers > API Keys**

Copy these two keys:
- **Publishable key** (starts with `pk_test_`)
- **Secret key** (starts with `sk_test_`)

### 5. Create `.env.local` File

Create a new file called `.env.local` in your project root:

```bash
STRIPE_SECRET_KEY=sk_test_PASTE_HERE
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_PASTE_HERE
STRIPE_WEBHOOK_SECRET=whsec_LEAVE_THIS_FOR_NOW
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

### 6. Enable Stripe Code

**File 1:** `app/api/stripe/create-checkout/route.ts`
- Find the comment `// Uncomment when Stripe is installed` (line 35)
- Remove the `/*` before it and `*/` after line 57
- Comment out lines 60-67 (the error message)

**File 2:** `app/api/stripe/webhook/route.ts`
- Find the comment `// Note: Uncomment when Stripe is installed` (line 18)
- Remove the `/*` before it and `*/` after line 54
- Find line 72 and remove `/*` and the `*/` at line 183
- Comment out lines 57-61

---

## 🧪 Test It

```bash
# Start your app
npm run dev

# Go to this URL
http://localhost:3000/pricing

# Click "Subscribe Now" on Pro plan

# Use this test card:
# Card: 4242 4242 4242 4242
# Expiry: 12/25
# CVC: 123
```

---

## ✅ Success Indicators

You'll know it's working when:
- ✅ Clicking "Subscribe Now" redirects to Stripe checkout
- ✅ After checkout, you're redirected to dashboard
- ✅ No error messages in the console
- ✅ You can download PDFs

---

## 📱 Current Status

| Step | Status |
|------|--------|
| Product ID added | ✅ Done |
| Price ID added | ⚠️ Need your action |
| Stripe installed | ⚠️ Need to run `npm install` |
| Environment variables | ⚠️ Need to create `.env.local` |
| Code enabled | ⚠️ Need to uncomment |

---

## 🆘 Common Issues

**"Cannot find module 'stripe'"**
→ Run: `npm install stripe @stripe/stripe-js`

**"Missing required fields"**
→ Check that Price ID is updated in `constants/index.ts`

**"Stripe is not configured yet"**
→ You haven't uncommented the code in the API routes

**Checkout not opening**
→ Check browser console and terminal for error messages

---

## 📚 Full Documentation

For complete details, see: `STRIPE_PRODUCT_SETUP.md`

---

**Time to complete:** ~10 minutes  
**Difficulty:** Easy  
**Your product ID:** `prod_TFlQUFAGNFzzwU` ✅


