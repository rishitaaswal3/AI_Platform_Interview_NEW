# 🎯 Billing System & PDF Enhancement Setup Guide

## Overview
I've successfully implemented a comprehensive billing/subscription system with improved PDF visibility. This guide will help you complete the setup.

---

## ✅ What's Been Implemented

### 1. **Subscription Plans Configuration**
- ✅ Added 3 subscription tiers: Free, Pro, and Enterprise
- ✅ Created TypeScript interfaces for subscriptions
- ✅ Configured plan features and pricing

### 2. **Beautiful Pricing Page** 
- ✅ Created `/pricing` page with modern UI
- ✅ Plan comparison cards with features
- ✅ FAQ section
- ✅ Responsive design with animations

### 3. **Subscription Management**
- ✅ Created subscription helper functions
- ✅ Functions to check PDF download permissions
- ✅ Interview creation limits for free tier
- ✅ Monthly usage tracking

### 4. **PDF Access Control**
- ✅ Added subscription check to PDF download
- ✅ Returns proper error with upgrade URL
- ✅ Only Pro/Enterprise users can download PDFs

### 5. **Enhanced PDF Design**
- ✅ Improved text visibility with better contrast
- ✅ Added colored sections and headers
- ✅ Professional formatting with badges
- ✅ Rounded cards for questions
- ✅ Color-coded scores (green/orange/red)
- ✅ Beautiful header and footer
- ✅ Better spacing and readability

### 6. **UI Components**
- ✅ Created SubscriptionBadge component
- ✅ Shows current plan status
- ✅ Upgrade button for free users

---

## 🔧 Setup Instructions

### Step 1: Install Stripe Dependencies

```bash
npm install stripe @stripe/stripe-js
```

### Step 2: Create Stripe Account & Get Keys

1. Go to [https://stripe.com](https://stripe.com) and create an account
2. Navigate to **Developers > API Keys**
3. Copy your keys:
   - **Publishable Key** (starts with `pk_`)
   - **Secret Key** (starts with `sk_`)
4. Get your **Webhook Secret** (we'll do this in Step 4)

### Step 3: Add Environment Variables

Add these to your `.env.local` file:

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Base URL
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

### Step 4: Create Stripe Products & Prices

1. Go to Stripe Dashboard > **Products**
2. Create two products:

**Product 1: Pro Plan**
- Name: "Pro Plan"
- Price: $19/month (recurring)
- Copy the **Price ID** (starts with `price_`)

**Product 2: Enterprise Plan**  
- Name: "Enterprise Plan"
- Price: $49/month (recurring)
- Copy the **Price ID**

3. Update the Price IDs in `constants/index.ts`:

```typescript
export const subscriptionPlans: SubscriptionPlan[] = [
  // ... free plan ...
  {
    id: "pro",
    name: "Pro",
    price: 19,
    interval: "month",
    priceId: "price_YOUR_PRO_PRICE_ID_HERE", // ← Update this
    popular: true,
    features: [...]
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: 49,
    interval: "month",
    priceId: "price_YOUR_ENTERPRISE_PRICE_ID_HERE", // ← Update this
    features: [...]
  },
];
```

### Step 5: Enable Stripe API Routes

Uncomment the Stripe code in these files:

**File: `app/api/stripe/create-checkout/route.ts`**
```typescript
// Uncomment lines 12-35 (Stripe checkout session creation)
// Comment out lines 38-45 (temporary response)
```

**File: `app/api/stripe/webhook/route.ts`**
```typescript
// Uncomment all the commented Stripe code
// Uncomment the helper functions at the bottom
```

### Step 6: Set Up Webhooks (For Production)

1. In Stripe Dashboard, go to **Developers > Webhooks**
2. Click **Add Endpoint**
3. Enter your webhook URL: `https://yourdomain.com/api/stripe/webhook`
4. Select events to listen for:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
5. Copy the **Signing Secret** and add it to your `.env.local`

For local testing, use Stripe CLI:
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

### Step 7: Add Subscription Badge to Navbar (Optional)

In `components/Navbar.tsx`, add the subscription badge:

```typescript
import SubscriptionBadge from "@/components/SubscriptionBadge";

// Inside the dropdown menu, add:
<SubscriptionBadge userId={user.id} className="mt-4" />
```

### Step 8: Add Pricing Link to Navigation

Update your navigation to include a link to `/pricing`:

```tsx
<Link href="/pricing" className="nav-link">
  Pricing
</Link>
```

---

## 📱 Usage Flow

### For Users:

1. **Free Users:**
   - Can take 3 interviews per month
   - Can view feedback online
   - Cannot download PDFs
   - See "Upgrade" prompt when trying to download

2. **Pro Users ($19/month):**
   - Unlimited interviews
   - Download PDF reports
   - Advanced analytics
   - Priority support

3. **Enterprise Users ($49/month):**
   - Everything in Pro
   - Custom templates
   - API access
   - Team collaboration

### Subscription Flow:

1. User clicks "Subscribe Now" on pricing page
2. Redirects to Stripe Checkout
3. After payment, webhook updates Firestore
4. User can now download PDFs
5. Subscription auto-renews monthly

---

## 🗄️ Database Schema

The subscription data is stored in Firestore:

**Collection: `subscriptions`**
```typescript
{
  userId: string;
  planId: "free" | "pro" | "enterprise";
  status: "active" | "inactive" | "cancelled" | "past_due";
  currentPeriodStart: string;
  currentPeriodEnd: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  createdAt: string;
  updatedAt: string;
}
```

---

## 🎨 PDF Improvements

The PDF now features:
- **Blue header** with white text
- **Color-coded scores**: Green (70+), Orange (50-69), Red (<50)
- **Section headers** with icons (✓ Strengths, ⚡ Areas for Improvement)
- **Question cards** with borders
- **Numbered circles** for recommendations
- **Professional footer** with dark background
- **Better font sizes** and line spacing
- **Improved contrast** throughout

---

## 🧪 Testing

### Test the Subscription Flow:

1. Use Stripe test cards:
   - Success: `4242 4242 4242 4242`
   - Decline: `4000 0000 0000 0002`
   - Any future date for expiry
   - Any 3-digit CVC

2. Subscribe to Pro plan with test card
3. Check Firestore - subscription should be created
4. Try downloading a PDF - should work now
5. Cancel subscription in Stripe dashboard
6. Try downloading PDF again - should be blocked

### Test Interview Limits (Free Tier):

1. Create an account without subscribing
2. Create 3 interviews
3. Try to create a 4th - should see limit message
4. Subscribe to Pro
5. Should now have unlimited interviews

---

## 🚀 Deployment Checklist

Before going live:

- [ ] Install Stripe packages: `npm install stripe @stripe/stripe-js`
- [ ] Add all environment variables to production
- [ ] Create products and prices in Stripe (use live mode)
- [ ] Update price IDs in `constants/index.ts`
- [ ] Uncomment Stripe code in API routes
- [ ] Set up webhook endpoint in Stripe Dashboard
- [ ] Test complete checkout flow in production
- [ ] Verify PDF download restrictions work
- [ ] Test subscription cancellation flow

---

## 📚 Key Files

**Configuration:**
- `types/index.d.ts` - TypeScript types
- `constants/index.ts` - Subscription plans

**Pages:**
- `app/(root)/pricing/page.tsx` - Pricing page

**API Routes:**
- `app/api/stripe/create-checkout/route.ts` - Checkout session
- `app/api/stripe/webhook/route.ts` - Stripe webhooks
- `app/api/feedback/pdf/route.ts` - PDF generation (with auth)

**Actions:**
- `lib/actions/subscription.action.ts` - Subscription helpers

**Components:**
- `components/SubscriptionBadge.tsx` - Subscription status badge

---

## 🆘 Troubleshooting

**PDF Download Shows "Subscription Required":**
- Make sure user's subscription status is "active" in Firestore
- Check that planId is "pro" or "enterprise"
- Verify currentPeriodEnd is in the future

**Stripe Checkout Not Working:**
- Verify environment variables are set
- Check that price IDs match your Stripe products
- Look at browser console and server logs for errors

**Webhooks Not Firing:**
- Verify webhook URL is correct in Stripe
- Check webhook signing secret matches .env
- Use Stripe CLI for local testing

---

## 🎉 Success!

You now have a complete billing system with:
- ✅ Beautiful pricing page
- ✅ Stripe payment integration
- ✅ Subscription management
- ✅ PDF download restrictions
- ✅ Enhanced PDF design
- ✅ Free tier limits

Need help? Check the console logs or Stripe Dashboard for detailed error messages.

---

## 💡 Next Steps (Optional Enhancements)

1. **Email Notifications:**
   - Send welcome email on subscription
   - Payment failure alerts
   - Subscription renewal reminders

2. **Analytics:**
   - Track conversion rates
   - Monitor churn
   - A/B test pricing

3. **Annual Plans:**
   - Add yearly billing options
   - Offer discounts for annual plans

4. **Promo Codes:**
   - Create discount codes in Stripe
   - Add coupon field to checkout

5. **Usage Dashboard:**
   - Show remaining interviews (free tier)
   - Display subscription renewal date
   - Usage statistics

---

**Questions?** The code is well-commented and includes error handling. Check the console for helpful debug messages!

