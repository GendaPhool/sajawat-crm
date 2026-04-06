import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Star, Shield, Lock, Zap, Users, Calendar, FileText, TrendingUp, Building2, Mic, ArrowRight, ChevronDown, ChevronUp, BadgeCheck, Globe, Heart } from "lucide-react";

const PLANS = [
  {
    name: "Starter",
    price: "Free",
    priceNote: "Forever free",
    color: "border-gray-200",
    badge: null,
    cta: "Get Started Free",
    ctaClass: "bg-gray-900 text-white hover:bg-gray-800",
    features: [
      "Up to 50 leads",
      "Up to 2 active events",
      "Up to 2 users",
      "Basic quotations",
      "Calendar view",
      "Manual expense tracking",
    ],
    locked: ["PDF quotations", "Financial dashboard", "Venue intelligence", "Vendor module", "Voice input"],
  },
  {
    name: "Pro",
    price: "₹2,999",
    priceNote: "per month",
    color: "border-primary ring-2 ring-primary",
    badge: "Most Popular",
    cta: "Start 7-Day Free Trial",
    ctaClass: "bg-primary text-white hover:bg-primary/90",
    features: [
      "Unlimited leads",
      "Up to 15 active events",
      "Up to 10 users",
      "Full quotation module + PDF branding",
      "Customer module",
      "Vendor & workforce module",
      "Venue module",
      "Financial dashboard",
      "Voice input",
      "Google Sheets integration",
    ],
    locked: ["Advanced analytics", "Meta Ads integration", "Custom branding", "Priority support"],
  },
  {
    name: "Enterprise",
    price: "₹7,999",
    priceNote: "per month",
    color: "border-purple-300",
    badge: "Full Power",
    cta: "Contact Sales",
    ctaClass: "bg-purple-700 text-white hover:bg-purple-800",
    features: [
      "Unlimited leads & events",
      "Unlimited users",
      "Advanced financial tracking",
      "Profit dashboard",
      "Vendor & venue intelligence",
      "Meta Ads integration",
      "Advanced analytics dashboard",
      "Custom branding",
      "Priority support",
      "Dedicated onboarding",
    ],
    locked: [],
  },
];

const FEATURES = [
  { icon: Users, title: "Lead Management", desc: "Capture, track, and convert leads from Meta Ads, Instagram, referrals & walk-ins. Full pipeline visibility." },
  { icon: Calendar, title: "Event Planning", desc: "Manage every function, checklist, vendor, and timeline from one place. Never miss a detail." },
  { icon: FileText, title: "Quotation Engine", desc: "Create beautiful branded quotations in seconds. Send via WhatsApp or email. Clients accept online." },
  { icon: TrendingUp, title: "Financial Tracking", desc: "Track every payment, expense, and profit in real-time. Know your margins at a glance." },
  { icon: Building2, title: "Venue Intelligence", desc: "A private database of venues — capacity, rates, contacts, relationships. Your competitive edge." },
  { icon: Mic, title: "Voice Input", desc: "Dictate call notes, event updates, and memos hands-free. Faster than typing on mobile." },
];

const FAQS = [
  { q: "Is there really no credit card required for the free trial?", a: "Correct. Start your 7-day Pro trial with just an email. No card, no commitment." },
  { q: "Can I import my existing data?", a: "Yes — you can import leads, events, and vendor lists via CSV or Google Sheets." },
  { q: "Is my client data safe?", a: "100%. Your data is stored in a private, encrypted cloud. We have zero access to your client relationships and we never sell or share your data." },
  { q: "Can I use this on mobile?", a: "Yes. The platform is fully responsive and works on any device — phone, tablet, or desktop." },
  { q: "What happens after my trial ends?", a: "You'll be prompted to choose a plan. Your data is always safe and never deleted." },
];

function NavBar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-white font-bold text-sm">S</span>
          </div>
          <span className="font-display font-bold text-lg text-gray-900">Sajawat</span>
          <span className="text-xs text-muted-foreground hidden sm:block">by Genda Phool</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/" className="text-sm text-gray-600 hover:text-gray-900 hidden md:block">Login</Link>
          <Link to="/" className="bg-primary text-white text-sm px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors">
            Start Free Trial
          </Link>
        </div>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <section className="pt-24 pb-20 px-4 text-center" style={{ background: "linear-gradient(160deg, #f8f4ff 0%, #fff5f9 50%, #f0f7ff 100%)" }}>
      <div className="max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
          <Zap className="h-3.5 w-3.5" /> Built exclusively for Indian Event Planners
        </div>
        <h1 className="font-display text-4xl md:text-6xl font-bold text-gray-900 leading-tight mb-6">
          The Operating System<br />
          <span className="text-primary">for Event Planners</span>
        </h1>
        <p className="text-lg md:text-xl text-gray-600 mb-4 max-w-2xl mx-auto">
          Manage leads, plan events, track finances, and send quotations — all in one place.
          Built for wedding planners, event agencies & destination planners across India.
        </p>
        <p className="text-sm text-gray-500 mb-8">Not a generic CRM. Not a lead marketplace. A pure operations platform.</p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-10">
          <Link to="/" className="w-full sm:w-auto bg-primary text-white px-8 py-3.5 rounded-xl font-semibold text-lg hover:bg-primary/90 transition-all shadow-lg shadow-primary/25 flex items-center justify-center gap-2">
            Start 7-Day Free Trial <ArrowRight className="h-5 w-5" />
          </Link>
          <a href="#pricing" className="w-full sm:w-auto border border-gray-300 text-gray-700 px-8 py-3.5 rounded-xl font-semibold text-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
            View Pricing
          </a>
        </div>
        <div className="flex items-center justify-center gap-6 text-sm text-gray-500 flex-wrap">
          <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-green-500" /> No credit card required</span>
          <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-green-500" /> 7-day free Pro trial</span>
          <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-green-500" /> Cancel anytime</span>
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <section id="features" className="py-20 px-4 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-gray-900 mb-4">Everything you need to run your business</h2>
          <p className="text-gray-500 max-w-xl mx-auto">From the first inquiry to the final payment — Sajawat handles it all.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="p-6 rounded-2xl border border-gray-100 hover:border-primary/30 hover:shadow-md transition-all group">
              <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-gray-900 text-lg mb-2">{title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhySection() {
  return (
    <section className="py-20 px-4" style={{ background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)" }}>
      <div className="max-w-5xl mx-auto text-center">
        <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-4">First of its kind in India</h2>
        <p className="text-indigo-200 text-lg mb-14 max-w-2xl mx-auto">No other platform is built specifically for the way Indian event planners work.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          {[
            { icon: "🇮🇳", title: "Built for India", desc: "GST-compliant quotations, INR currency, Indian event types (Mehendi, Sangeet, Haldi), WhatsApp-first workflows." },
            { icon: "🚫", title: "Not a Marketplace", desc: "We do NOT sell leads, run ads, or connect clients to planners. This is a private operations tool for YOUR business." },
            { icon: "⚡", title: "Not a Generic CRM", desc: "Salesforce and HubSpot aren't built for event planners. We are. Every feature is purpose-built for your workflow." },
          ].map(item => (
            <div key={item.title} className="bg-white/10 rounded-2xl p-6 border border-white/10">
              <span className="text-3xl mb-3 block">{item.icon}</span>
              <h3 className="font-semibold text-white text-lg mb-2">{item.title}</h3>
              <p className="text-indigo-200 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TrustSection() {
  return (
    <section className="py-20 px-4 bg-white">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-gray-900 mb-4">Your data. Your business. Your privacy.</h2>
          <p className="text-gray-500 max-w-xl mx-auto">We are obsessed with privacy. Here is our promise to you.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          {[
            { icon: Shield, color: "text-green-600 bg-green-50", title: "Your data is completely private and secure", desc: "All data is encrypted at rest and in transit. Hosted on enterprise-grade cloud infrastructure in India." },
            { icon: Lock, color: "text-blue-600 bg-blue-50", title: "We DO NOT sell leads or ads", desc: "Your client relationships belong to you. We will never sell, share, or use your client data for any marketing purpose." },
            { icon: BadgeCheck, color: "text-purple-600 bg-purple-50", title: "100% Ad-free platform", desc: "You will never see ads inside the platform. We are funded by subscriptions, not by selling your attention." },
            { icon: Globe, color: "text-orange-600 bg-orange-50", title: "Transparent & honest pricing", desc: "No hidden fees. No surprise charges. You always know exactly what you're paying for and why." },
          ].map(({ icon: Icon, color, title, desc }) => (
            <div key={title} className="flex gap-4 p-6 rounded-2xl border border-gray-100">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  const testimonials = [
    { name: "Priya Sharma", role: "Wedding Planner, Mumbai", quote: "Managing 8 events simultaneously used to be chaotic. Now everything is in one place. The quotation tool alone saves me 3 hours a week.", stars: 5 },
    { name: "Rahul Mehta", role: "Event Agency, Delhi", quote: "The financial dashboard showed me I was underpricing 30% of my events. That insight alone paid for the subscription 10x over.", stars: 5 },
    { name: "Anjali Kapoor", role: "Destination Wedding Planner, Udaipur", quote: "My clients love receiving the professional quotation link. It builds trust instantly. The 'Accept Quotation' button has closed 3 deals this month.", stars: 5 },
  ];
  return (
    <section className="py-20 px-4 bg-gray-50">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-gray-900 mb-4">Trusted by planners across India</h2>
          <p className="text-gray-500">Real stories from real event planners.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map(t => (
            <div key={t.name} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <div className="flex gap-0.5 mb-4">
                {Array.from({ length: t.stars }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 text-amber-400 fill-amber-400" />
                ))}
              </div>
              <p className="text-gray-700 text-sm leading-relaxed mb-4">"{t.quote}"</p>
              <div>
                <p className="font-semibold text-gray-900 text-sm">{t.name}</p>
                <p className="text-gray-500 text-xs">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PricingSection() {
  return (
    <section id="pricing" className="py-20 px-4 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-gray-900 mb-4">Simple, transparent pricing</h2>
          <p className="text-gray-500 mb-2">Start free. Grow when you're ready.</p>
          <span className="inline-flex items-center gap-2 bg-green-50 text-green-700 text-sm font-medium px-3 py-1.5 rounded-full">
            <Zap className="h-3.5 w-3.5" /> 7-day free Pro trial — no credit card required
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map(plan => (
            <div key={plan.name} className={`rounded-2xl border-2 p-6 relative flex flex-col ${plan.color}`}>
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-4 py-1 rounded-full">{plan.badge}</div>
              )}
              <div className="mb-6">
                <h3 className="font-display font-bold text-xl text-gray-900 mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-gray-900">{plan.price}</span>
                  <span className="text-gray-500 text-sm">{plan.priceNote}</span>
                </div>
              </div>
              <ul className="space-y-2.5 mb-6 flex-1">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                    <span className="text-gray-700">{f}</span>
                  </li>
                ))}
                {plan.locked.map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm opacity-40">
                    <Lock className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
                    <span className="text-gray-500">{f}</span>
                  </li>
                ))}
              </ul>
              <Link to="/" className={`w-full py-3 rounded-xl font-semibold text-sm text-center transition-colors ${plan.ctaClass}`}>
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQSection() {
  const [open, setOpen] = useState(null);
  return (
    <section className="py-20 px-4 bg-gray-50">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl font-bold text-gray-900 mb-3">Frequently asked questions</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((faq, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              <button
                className="w-full text-left px-6 py-4 flex items-center justify-between font-medium text-gray-900 hover:bg-gray-50 transition-colors"
                onClick={() => setOpen(open === i ? null : i)}
              >
                {faq.q}
                {open === i ? <ChevronUp className="h-4 w-4 text-gray-400 shrink-0" /> : <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />}
              </button>
              {open === i && (
                <div className="px-6 pb-4 text-sm text-gray-600 leading-relaxed border-t border-gray-50 pt-3">{faq.a}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="py-20 px-4" style={{ background: "linear-gradient(135deg, #7c3aed 0%, #be185d 100%)" }}>
      <div className="max-w-3xl mx-auto text-center">
        <Heart className="h-10 w-10 text-white/60 mx-auto mb-4" />
        <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-4">Ready to run your best events ever?</h2>
        <p className="text-purple-100 text-lg mb-8">Join event planners across India who've made Sajawat their operations backbone.</p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/" className="w-full sm:w-auto bg-white text-purple-700 px-8 py-3.5 rounded-xl font-bold text-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
            Start Free Trial — No card needed <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
        <p className="text-purple-200 text-sm mt-4">7 days free · Full Pro access · Cancel anytime</p>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="py-10 px-4 bg-gray-900 text-gray-400">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-white font-bold text-xs">S</span>
          </div>
          <span className="font-semibold text-white">Sajawat</span>
          <span className="text-gray-500">by Genda Phool</span>
        </div>
        <p className="text-gray-500">© 2026 Sajawat. All rights reserved. We do NOT sell leads or run ads.</p>
        <div className="flex gap-4">
          <a href="#" className="hover:text-white transition-colors">Privacy</a>
          <a href="#" className="hover:text-white transition-colors">Terms</a>
          <Link to="/" className="hover:text-white transition-colors">Login</Link>
        </div>
      </div>
    </footer>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen">
      <NavBar />
      <Hero />
      <FeaturesSection />
      <WhySection />
      <TrustSection />
      <TestimonialsSection />
      <PricingSection />
      <FAQSection />
      <CTASection />
      <Footer />
    </div>
  );
}