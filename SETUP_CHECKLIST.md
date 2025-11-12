# ✅ Setup Checklist

## Pre-Launch Checklist

Use this checklist to ensure everything is set up correctly:

---

## 📦 Installation

- [ ] Run `npm install stripe @stripe/stripe-js`
- [ ] Verify installation: Check `node_modules/stripe` exists
- [ ] Restart dev server if running

---

## 🔑 Stripe Configuration

- [ ] Create/login to Stripe account at [stripe.com](https://stripe.com)
- [ ] Navigate to **Developers** → **API Keys**
- [ ] Copy **Publishable Key** (starts with `pk_test_`)
- [ ] Copy **Secret Key** (starts with `sk_test_`)
- [ ] Add keys to `.env.local` file
- [ ] Add `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

---

## 💰 Stripe Products

- [ ] Go to Stripe **Products**
- [ ] Create "Pro Plan" product
  - [ ] Set price: $19.00 USD
  - [ ] Billing period: Monthly
  - [ ] Copy Price ID (starts with `price_`)
- [ ] Create "Enterprise Plan" product
  - [ ] Set price: $49.00 USD
  - [ ] Billing period: Monthly
  - [ ] Copy Price ID
- [ ] Update Price IDs in `constants/index.ts` lines 259 & 275

---

## 🔧 Code Updates

- [ ] Open `app/api/stripe/create-checkout/route.ts`
  - [ ] Uncomment lines 12-35 (Stripe code)
  - [ ] Comment out lines 38-45 (temp response)
- [ ] Open `app/api/stripe/webhook/route.ts`
  - [ ] Uncomment all commented code
  - [ ] Uncomment helper functions at bottom

---

## 🔗 Webhooks (Production Only)

- [ ] Deploy app to production first
- [ ] In Stripe **Developers** → **Webhooks**
- [ ] Click **Add Endpoint**
- [ ] Enter: `https://yourdomain.com/api/stripe/webhook`
- [ ] Select events:
  - [ ] `checkout.session.completed`
  - [ ] `customer.subscription.updated`
  - [ ] `customer.subscription.deleted`
- [ ] Copy **Signing Secret**
- [ ] Add to production environment variables

---

## 🧪 Testing

### Before Stripe Setup:
- [ ] Visit `/pricing` page - should load
- [ ] Click "Subscribe Now" - shows "not configured" message
- [ ] Try downloading PDF as free user - blocked ✓
- [ ] Create 3 interviews - works
- [ ] Try 4th interview - blocked ✓

### After Stripe Setup:
- [ ] Visit `/pricing` page
- [ ] Click "Subscribe Now" on Pro plan
- [ ] Should redirect to Stripe Checkout
- [ ] Use test card: `4242 4242 4242 4242`
- [ ] Complete payment
- [ ] Should redirect back to `/dashboard`
- [ ] Check Firestore - subscription created
- [ ] Try downloading PDF - works now ✓
- [ ] Create unlimited interviews ✓

---

## 🗄️ Database

- [ ] Verify Firebase is connected
- [ ] Check Firestore rules allow subscription reads/writes
- [ ] Manually test adding subscription document:
  ```javascript
  {
    userId: "test123",
    planId: "pro",
    status: "active",
    currentPeriodStart: "2025-01-01T00:00:00Z",
    currentPeriodEnd: "2025-12-31T23:59:59Z",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
  ```
- [ ] Test PDF download with this test user

---

## 🎨 UI/UX

- [ ] Pricing page loads correctly
- [ ] Cards are responsive (mobile/tablet/desktop)
- [ ] "Most Popular" badge shows on Pro plan
- [ ] FAQ section displays
- [ ] Loading states work
- [ ] Error messages are clear
- [ ] Navigation links work

---

## 📄 PDF

- [ ] Generate a PDF (as Pro user)
- [ ] Check header has blue background
- [ ] Verify score is color-coded
- [ ] Confirm sections have icons
- [ ] Check question cards have borders
- [ ] Verify text is readable
- [ ] Test footer appears
- [ ] Try printing - looks good

---

## 🔒 Security

- [ ] Subscription checks on server-side ✓
- [ ] User IDs validated ✓
- [ ] Stripe webhook signatures verified ✓
- [ ] Environment variables not in code ✓
- [ ] Firebase security rules configured

---

## 📱 Mobile

- [ ] Pricing page on mobile
- [ ] Cards stack properly
- [ ] Buttons are tappable
- [ ] Text is readable
- [ ] Forms work correctly

---

## 🚀 Pre-Production

- [ ] All environment variables in production
- [ ] Switch to Stripe live keys (remove `_test_`)
- [ ] Create live products in Stripe
- [ ] Update Price IDs with live ones
- [ ] Set up production webhook
- [ ] Test complete flow in production
- [ ] Monitor Stripe Dashboard

---

## 📊 Monitoring

- [ ] Set up error tracking (Sentry, etc.)
- [ ] Monitor Stripe Dashboard daily
- [ ] Check failed payments
- [ ] Watch subscription metrics
- [ ] Monitor webhook deliveries

---

## 📈 Marketing

- [ ] Add pricing link to navbar
- [ ] Update homepage with pricing info
- [ ] Create pricing comparison chart
- [ ] Add testimonials
- [ ] Set up email campaigns
- [ ] Announce on social media

---

## 🎯 Success Metrics

Track these metrics:
- [ ] Free signups
- [ ] Free → Pro conversion rate
- [ ] Pro → Enterprise conversion rate
- [ ] Monthly Recurring Revenue (MRR)
- [ ] Churn rate
- [ ] Average revenue per user

---

## 🆘 Troubleshooting

If something doesn't work:

1. **Checkout not working:**
   - [ ] Check environment variables
   - [ ] Verify Price IDs match Stripe
   - [ ] Check browser console
   - [ ] Check server logs

2. **PDF blocked incorrectly:**
   - [ ] Check subscription in Firestore
   - [ ] Verify status is "active"
   - [ ] Check currentPeriodEnd is future
   - [ ] Confirm planId is "pro" or "enterprise"

3. **Webhooks failing:**
   - [ ] Verify webhook URL is correct
   - [ ] Check webhook secret matches
   - [ ] Test with Stripe CLI locally
   - [ ] Check Stripe Dashboard for errors

---

## ✨ Optional Enhancements

Future improvements to consider:

- [ ] Annual billing options (save 20%)
- [ ] Promo codes/coupons
- [ ] Team plans
- [ ] Usage analytics dashboard
- [ ] Email notifications
- [ ] Subscription renewal reminders
- [ ] Failed payment retries
- [ ] Referral program
- [ ] Custom plan requests

---

## 📚 Documentation

Read these docs for details:

- [ ] `QUICK_START.md` - Fast setup
- [ ] `BILLING_SETUP_GUIDE.md` - Complete guide
- [ ] `PDF_IMPROVEMENTS.md` - PDF details
- [ ] `IMPLEMENTATION_SUMMARY.md` - Overview

---

## 🎉 Launch Day

- [ ] All items above completed
- [ ] Tested thoroughly
- [ ] Backup database
- [ ] Monitor closely
- [ ] Celebrate! 🎊

---

**Print this and check off items as you complete them!**

Good luck with your launch! 🚀

