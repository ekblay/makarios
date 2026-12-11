# Makarios — Product & Build Specification
## Customer Acquisition Portal, Customer Control Plane, Admin Console & Frappe Provisioning Integration

**Document status:** Build specification  
**Primary implementation target:** Replit / full-stack web application  
**Initial market:** Ghana  
**Expansion markets:** Nigeria, Canada, then additional countries  
**Primary vertical at launch:** Event-service businesses (photographers first; then caterers, videographers, decorators, makeup artists, event planners, DJs/MCs, cake makers, venues)  
**Underlying business application platform:** Frappe ecosystem, provisioned separately from the Makarios portal  
**Document version:** 1.0  
**Date:** September 2026

---

# 1. Executive Summary

Makarios is a managed digital-business platform for small and growing businesses.

The product should allow a business owner to visit the Makarios public website, understand how Makarios can help their specific kind of business, select an industry solution and subscription plan, create an account, pay using the most suitable payment method for their country, and have a preconfigured business workspace provisioned for them.

Makarios is **not** positioned as “Frappe hosting,” “ERP software,” or simply a “website builder.”

The customer proposition is:

> **Everything your business needs to establish its presence, win customers, and run the work behind the scenes — in one place.**

For the initial Ghana launch, the strongest use case is an event-service business that gets attention and enquiries from Instagram, TikTok, Facebook, WhatsApp, referrals, and a website but currently manages those enquiries manually.

A typical Makarios customer should be able to receive:

- a professional website;
- a lead inbox / CRM;
- a sales pipeline;
- customer records;
- quotations;
- invoices or simple payment requests;
- bookings;
- deposits and balance tracking;
- Ghana Mobile Money support;
- automated reminders and follow-ups;
- team access;
- training;
- support;
- domain and email setup options;
- analytics.

Makarios should be composed of two major customer-facing application layers:

1. **Makarios Portal** — the user's account, subscription, setup, services, domain, integrations, training, support, and provisioning control plane.
2. **Makarios Business Workspace** — the operational business system powered primarily by Frappe applications and Makarios custom Frappe applications.

The customer should have **one Makarios identity and one branded login journey**. Moving from the Makarios Portal to the provisioned Frappe workspace should eventually use SSO or a secure authenticated handoff so the user is not asked to log in twice.

There is a separate **Makarios Admin Console** for internal staff to manage customers, plans, country settings, industry blueprints, subscriptions, payments, provisioning, Frappe sites, domains, support, usage, and system health.

---

# 2. Brand: Makarios

## 2.1 Recommended spelling

Use:

# **Makarios**

with a **K**, not “Macarios.”

The Greek word **μακάριος (makarios)** is commonly transliterated *makarios* and carries the sense of **blessed, fortunate, happy, or in an enviable/favored position**.

The K spelling is:

- closer to the source word;
- more distinctive as an international technology brand;
- visually stronger in a modern wordmark;
- easier to create product sub-brands around;
- less likely to be read as a personal surname in English-speaking markets.

The brand should not require customers to understand the Greek background to use it. The meaning is the story behind the brand, not a religious requirement for the customer.

## 2.2 Brand idea

Makarios exists to help businesses **flourish through better structure, presence, connection, and opportunity**.

The internal brand philosophy:

> A good business should not be held back because its owner does not know how to build a website, configure a CRM, automate follow-ups, set up professional email, integrate payments, or maintain business software.

Makarios makes those capabilities accessible as a ready-to-use business platform.

## 2.3 Recommended primary tagline

> **Everything your business needs to flourish.**

Alternative lines for use throughout the site:

- **Build your presence. Win more customers. Run your business.**
- **Your business, beautifully connected.**
- **From first enquiry to paid customer.**
- **Turn attention into business.**
- **One place to build, sell, and grow.**
- **Built for the way modern businesses work.**

Avoid overusing the literal word “blessed” in commercial UI. The etymology can live on the About page.

## 2.4 Brand personality

Makarios should feel:

- refined;
- warm;
- calm;
- capable;
- modern;
- premium but accessible;
- trustworthy;
- not overly corporate;
- not “AI gimmicky”;
- not like an ERP from the 2000s;
- not visually loud.

Avoid excessive gradients, neon palettes, giant rounded cards, floating 3D blobs, or generic “AI SaaS” design language.

## 2.5 Visual identity direction

Recommended initial direction:

- Wordmark-led identity: **MAKARIOS** or **Makarios**
- Minimal M or MK monogram can be explored later.
- Typography should carry much of the brand quality.
- Neutral backgrounds with one deep signature accent.
- Strong whitespace.
- Photography and real customer imagery should be used prominently on vertical landing pages.
- Product UI screenshots should be crisp and spacious.

The UI should be designed so a photography professional in Accra, a business in Lagos, and a Canadian service company can all feel that Makarios is made for them.

---

# 3. Product Principles

Every implementation decision should be tested against these principles.

## 3.1 Makarios owns the experience

Customers sign up for **Makarios**, not for Frappe.

Frappe is an implementation platform underneath the product.

Do not expose unnecessary technical language such as:

- Bench
- DocType
- MariaDB
- Frappe Site
- Redis
- Docker
- Worker
- ERPNext module names

to ordinary customers.

## 3.2 One login journey

Customers should log into Makarios once.

The customer should not have to:

1. log into Makarios;
2. click “CRM”;
3. see a second unrelated Frappe login screen;
4. type another password.

Design the architecture for SSO / authenticated handoff.

## 3.3 Curated, not infinitely configurable

Makarios should make decisions for customers.

A photographer should not be presented with 50 modules and asked what they want.

Instead:

> “You run a photography business. We recommend Makarios Business.”

That plan contains a sensible preconfigured setup.

## 3.4 Blueprints over one-off customization

Every reusable vertical solution should be represented as a versioned **Industry Blueprint**.

Do not hard-code special logic such as:

```text
if photography then ...
if catering then ...
```

throughout the application.

Use configuration-driven records.

## 3.5 Country packs over country forks

Country behavior should be configuration driven.

Do not create separate applications for Ghana, Nigeria, and Canada.

A customer environment is effectively:

```text
Core Platform
+ Country Pack
+ Industry Blueprint
+ Subscription Plan
+ Website Theme
+ Customer Data
```

## 3.6 Portability and ownership

Makarios should be a managed platform, not a hostage model.

Customers should be able to understand:

- what they own;
- what Makarios manages;
- what can be exported;
- what happens if they cancel.

## 3.7 Automate setup, not judgment

AI should accelerate website copy, template adaptation, onboarding, and content generation.

Critical business workflows, permissions, accounting rules, billing, plan limits, and industry processes should remain deterministic and curated.

---

# 4. Launch Scope

## 4.1 Launch market

**Ghana first.**

The architecture must support multiple countries from day one, but Ghana receives the first complete experience.

## 4.2 Launch vertical

### Event Services

Initial presets:

1. Photography
2. Videography
3. Catering
4. Decoration
5. Makeup
6. Event Planning
7. DJ / MC
8. Cake / Pastry
9. Venue
10. General Event Services

Photography should be the first fully polished preset and demo tenant.

## 4.3 Expansion verticals

Later:

- Real Estate
- Restaurant / Hospitality
- Schools
- Professional Services
- Home / Field Services
- Retail / Commerce
- Nonprofit / Church
- Other service businesses

Do not attempt to fully implement these during the first Replit build.

They should appear only if necessary as “Coming Soon” or internal seed data.

---

# 5. System Boundaries

## 5.1 What Replit should build now

The Replit project should build the **Makarios Control Plane application**, including:

- public marketing site;
- authentication;
- account registration;
- country-aware onboarding;
- industry/use-case selection;
- plan selection;
- subscription state;
- checkout/payment integration abstraction;
- customer dashboard;
- service cards;
- provisioning state UI;
- domain management UI;
- integration management UI;
- training/resource UI;
- support request UI;
- customer team UI;
- billing UI;
- admin console;
- blueprint administration;
- plan administration;
- country configuration;
- customer management;
- payment/subscription management;
- provisioning job management;
- Frappe site registry;
- audit log;
- notifications;
- API layer/contracts for provisioning and Frappe integration.

## 5.2 What Replit should NOT try to host

Do **not** host production Frappe benches, ERPNext, MariaDB clusters, Redis, or customer sites inside the Makarios Replit app.

Production customer workspaces should be hosted separately, initially expected on DigitalOcean.

The Makarios portal communicates with a **Provisioning Service**.

Initially that service can be:

- mocked;
- implemented as a small authenticated API;
- or connected later.

The portal must be production-ready for the integration without pretending that provisioning occurs locally.

---

# 6. High-Level Architecture

```text
                           MAKARIOS

                    ┌──────────────────┐
                    │ Public Website   │
                    │ makarios...      │
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │ Authentication   │
                    └────────┬─────────┘
                             │
                 ┌───────────┴───────────┐
                 │                       │
                 ▼                       ▼
       ┌──────────────────┐     ┌──────────────────┐
       │ Customer Portal  │     │ Admin Console    │
       │ app.makarios...  │     │ admin.makarios  │
       └────────┬─────────┘     └────────┬─────────┘
                │                        │
                └──────────┬─────────────┘
                           ▼
                 ┌────────────────────┐
                 │ Makarios API / DB  │
                 │ Control Plane      │
                 └─────────┬──────────┘
                           │
        ┌──────────────────┼────────────────────┐
        │                  │                    │
        ▼                  ▼                    ▼
 Payments Layer    Provisioning Service    External Services
        │                  │                    │
 Paystack/Stripe           │               Domain/DNS
                           ▼               Email
                     Frappe Hosting         WhatsApp
                     DigitalOcean           Analytics
                           │
                    Customer Sites
```

---

# 7. Recommended Technical Stack for Replit

Use a modern full-stack TypeScript architecture.

Recommended:

- **Next.js** (App Router)
- **React**
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui** as a component foundation, heavily customized
- **PostgreSQL**
- **Prisma ORM** or Drizzle ORM
- **Auth.js** or another mature authentication solution
- **Zod** for runtime validation
- **React Hook Form**
- **TanStack Query** where client-side server state is needed
- **Recharts** for admin/customer analytics where needed
- a queue abstraction for provisioning events (implementation may initially be DB-backed)
- structured logging
- environment variable validation

The application must not be implemented as a collection of disconnected demo pages. It must use persistent data and real account/role relationships.

---

# 8. Application Surfaces

There are three primary Makarios surfaces.

## 8.1 Public Site

Purpose:

- explain Makarios;
- communicate value;
- showcase vertical solutions;
- showcase features;
- pricing;
- use cases;
- convert visitors into trials/customers.

## 8.2 Customer Portal

Purpose:

- account home;
- setup/onboarding;
- subscription;
- provisioning;
- business services;
- workspace access;
- website setup;
- domain;
- payment configuration;
- integrations;
- team;
- usage;
- training;
- support.

## 8.3 Admin Console

Purpose:

- operate Makarios;
- view and manage all customer accounts;
- plans;
- subscriptions;
- payment events;
- blueprints;
- countries;
- provisioning;
- tenant registry;
- customer health;
- support;
- usage;
- audit logs.

Use role-based access.

---

# 9. Public Marketing Site

## 9.1 Required routes

```text
/
/solutions
/solutions/event-services
/solutions/photographers
/solutions/caterers
/solutions/videographers
/solutions/decorators
/solutions/makeup-artists
/solutions/event-planners
/features
/features/websites
/features/leads
/features/crm
/features/bookings
/features/payments
/features/automations
/pricing
/about
/resources
/login
/signup
/legal/terms
/legal/privacy
```

Additional pages can be added through configuration.

## 9.2 Homepage structure

Recommended:

1. Navigation
2. Hero
3. Social proof / customer logos placeholder
4. “From enquiry to paid customer” workflow
5. Industry solution selector
6. Core product areas
7. Ghana/MoMo value section when Geo/Country = GH
8. Product screenshots
9. Use cases
10. How Makarios works
11. Pricing preview
12. Testimonials
13. FAQ
14. Final CTA
15. Footer

Hero recommendation:

### Heading

> **Everything your business needs to flourish.**

### Supporting copy

> Build your online presence, capture leads, manage customers, send quotes, take payments, automate follow-ups, and keep your business moving — from one connected platform.

Primary CTA:

**Start Free**

Secondary:

**See how it works**

For Ghana-specific traffic, supporting product copy can emphasize Mobile Money.

## 9.3 Vertical landing pages

Photographer example:

Hero:

> **Turn more photography enquiries into confirmed bookings.**

Benefit stack:

- beautiful portfolio website;
- Instagram and web leads in one place;
- enquiry pipeline;
- packages and quotations;
- deposit requests;
- booking calendar;
- MoMo;
- reminders;
- balance tracking;
- customer history.

Include a visual journey:

```text
Instagram / Website
       ↓
    Enquiry
       ↓
      Lead
       ↓
     Quote
       ↓
 MoMo Deposit
       ↓
    Booking
       ↓
   Reminder
       ↓
     Event
       ↓
Final Payment
       ↓
    Review
```

Every vertical page should feel specific to that industry, not generic text with the industry name swapped.

---

# 10. Authentication & Identity

## 10.1 Customer identity

A user can belong to one or more Makarios Organizations.

Core entities:

```text
User
Organization
OrganizationMembership
```

A user should not equal a business.

This allows:

- one owner with multiple businesses;
- multiple team members in one business;
- agency/accountant access later.

## 10.2 Roles

At minimum:

### Platform roles

- SUPER_ADMIN
- ADMIN
- SUPPORT
- BILLING_ADMIN
- OPERATIONS

### Customer organization roles

- OWNER
- ADMIN
- MEMBER
- BILLING

Role permissions must be implemented server-side.

## 10.3 Authentication options

MVP:

- Email + password
- Email verification
- Password reset

Optional soon after:

- Google login
- Microsoft login

The architecture must allow SSO into customer Frappe workspaces later.

---

# 11. Signup & Onboarding Flow

This is a critical experience.

The user should never face a giant setup wizard full of ERP terminology.

## 11.1 Step 1 — Account

Fields:

- First name
- Last name
- Email
- Password
- Consent to Terms/Privacy

## 11.2 Step 2 — Location

Question:

> Where is your business based?

Options initially:

- Ghana
- Nigeria
- Canada
- Other

Store ISO country code.

Country choice determines:

- currency;
- timezone default;
- phone format;
- payment gateway recommendation;
- available payment channels;
- country-specific plans/prices;
- tax-related UI;
- available integrations;
- legal wording.

Do not call this “nationality.” Use **business country** or **business location**, because payment eligibility should be based on the business’s operating/registration location, not ethnicity/citizenship.

## 11.3 Step 3 — Industry

Question:

> What kind of business do you run?

Industry cards.

For launch:

- Photography
- Catering
- Videography
- Decoration
- Makeup
- Event Planning
- DJ / MC
- Venue
- Cake / Pastry
- Other Event Service

## 11.4 Step 4 — Business profile

Collect:

- Business name
- Business phone
- WhatsApp number
- City
- Website status:
  - I have a website
  - I need a website
  - Not sure
- Domain status:
  - I own a domain
  - I need a domain
  - Later
- Team size
- Instagram handle optional
- Facebook optional
- Current lead handling:
  - WhatsApp
  - Instagram
  - Spreadsheet
  - Notebook/paper
  - existing CRM
  - other

Use this data for personalization.

## 11.5 Step 5 — Recommended solution

System evaluates:

```text
country
industry
team size
selected needs
```

and selects a recommended Plan + Blueprint.

Example:

```text
Photography Business
Recommended: Business

Website
Lead Inbox
CRM Pipeline
Quotes
Bookings
Payments
Automations
3 Team Members
5GB Storage
```

The user may switch plans.

## 11.6 Step 6 — Trial or payment

Support two acquisition strategies via admin configuration:

### Strategy A — Free trial first

- Create account
- Provision limited trial environment
- Payment required before custom domain / paid services
- Trial expires after configurable number of days

### Strategy B — Payment first

- Checkout
- Payment success
- Provision environment

The admin should be able to change this strategy without code changes.

## 11.7 Step 7 — Provisioning

Show a polished progress screen.

Do not use fake percentage progression.

Represent real states:

```text
Creating your business account
Preparing your workspace
Installing your business tools
Setting up your sales pipeline
Preparing your website
Applying your country settings
Final checks
```

Backend state values should drive progress.

## 11.8 Step 8 — Welcome checklist

Example:

```text
Welcome to Makarios, Ama.

Your business workspace is ready.

✓ Business workspace created
✓ Photography pipeline ready
✓ Website starter created

Next:

○ Upload your logo
○ Add your packages
○ Upload portfolio photos
○ Connect Instagram
○ Connect WhatsApp
○ Choose/connect your domain
○ Invite your team
```

---

# 12. Industry Blueprint System

This is one of the most important system concepts.

## 12.1 Blueprint definition

An Industry Blueprint is a versioned configuration representing the recommended operating system for a business category.

Example:

```text
Event Services Core
Photography Preset
v1.0
```

## 12.2 Blueprint fields

```text
id
name
slug
description
industry_id
parent_blueprint_id
version
status
supported_country_codes[]
supported_plan_ids[]
required_frappe_apps[]
optional_frappe_apps[]
website_template_ids[]
default_website_template_id
pipeline_template_id
form_template_ids[]
automation_template_ids[]
role_template_ids[]
training_collection_id
provisioning_config JSON
feature_flags JSON
created_at
published_at
deprecated_at
```

## 12.3 Composable blueprint model

Avoid creating:

```text
Photography Ghana Starter
Photography Ghana Business
Photography Canada Starter
...
```

Instead calculate:

```text
Industry Blueprint: Photography
Country Pack: Ghana
Plan: Business
Website Theme: Editorial
```

at provisioning time.

## 12.4 Event Services Core

Shared lead stages:

```text
NEW ENQUIRY
CONTACTED
QUALIFIED
QUOTE SENT
AWAITING DEPOSIT
BOOKED
COMPLETED
LOST
```

Shared concepts:

- event date;
- event location;
- customer;
- lead source;
- estimated value;
- quote;
- deposit;
- balance;
- booking;
- reminder;
- review.

## 12.5 Photography preset

Additional fields:

- Shoot type
- Event date
- Venue
- Estimated hours
- Second photographer required
- Video required
- Drone required
- Album
- Delivery timeline
- Package
- Budget

## 12.6 Catering preset

Additional fields:

- Event type
- Guest count
- Venue
- Menu preference
- Dietary needs
- Service type
- Staff required
- Equipment requirements

---

# 13. Website Template System

## 13.1 Strategy

Do not generate every website from zero.

Create curated reusable templates and allow AI to personalize them.

A website is:

```text
Structure
+ Theme
+ Content
+ Business Data
+ Images
```

## 13.2 Launch website styles

Create at least four initial styles:

1. Editorial
2. Elegant
3. Bold
4. Minimal

Later:

5. Luxury
6. Vibrant

## 13.3 Template metadata

```text
WebsiteTemplate
- id
- name
- slug
- industry_tags[]
- style
- preview_image
- demo_url
- frappe_builder_template_ref
- version
- supported_sections
- config_schema
- published
```

## 13.4 AI role

AI can be used to:

- write initial hero copy;
- create About copy;
- create service descriptions;
- FAQ;
- calls to action;
- SEO titles/descriptions;
- suggest section ordering;
- adapt a template to an industry;
- summarize onboarding answers;
- create first-draft package descriptions.

AI should **not** autonomously alter platform permissions, billing rules, accounting, plan restrictions, or core business workflows.

## 13.5 Website onboarding

Collect:

- logo;
- brand colors;
- social links;
- business summary;
- service area;
- business photos;
- service list;
- key differentiator;
- desired tone;
- selected style.

Generate a preview.

User can:

- accept;
- edit later in workspace;
- regenerate copy;
- switch template before publishing.

---

# 14. Customer Portal Information Architecture

Recommended left navigation:

```text
Overview
My Business
Website
Leads & Sales
Payments
Integrations
Domain & Email
Team
Usage
Training
Support
Billing
Settings
```

Some links may open the Frappe workspace.

## 14.1 Overview page

Header:

```text
Good morning, Ama
Ama K. Photography
Business Plan
```

Widgets:

- Workspace status
- Website status
- Subscription
- New leads
- Upcoming bookings
- Outstanding setup tasks
- Storage usage
- Recent payment / next renewal
- Important alerts

Action cards:

- Open Business Workspace
- Edit Website
- View Leads
- Connect Instagram
- Connect WhatsApp
- Invite Team Member

## 14.2 My Business

Business profile:

- legal/display name;
- logo;
- contact;
- industry;
- country;
- timezone;
- currency;
- address;
- social links;
- branding.

## 14.3 Website

Display:

- status;
- live URL;
- custom domain;
- theme;
- preview;
- publish status;
- storage;
- buttons:
  - Open Website
  - Edit Website
  - Change Theme
  - Domain Settings

## 14.4 Leads & Sales

This page should summarize Frappe data through Makarios APIs where practical.

Do not rebuild an entire CRM in the portal.

Show:

- leads this month;
- source breakdown;
- pipeline summary;
- open value;
- CTA “Open Sales Workspace.”

## 14.5 Payments

Customer payment configuration, not Makarios subscription billing.

Show:

- local supported channels;
- connected gateway;
- business collection status;
- payouts summary if available;
- connection/setup CTA.

Keep this separate from `/billing`, which controls what the customer pays Makarios.

## 14.6 Integrations

Cards:

- Instagram / Meta
- Facebook
- WhatsApp
- Google
- Microsoft
- Calendar
- Accounting integrations later

States:

```text
AVAILABLE
CONNECTED
ACTION_REQUIRED
ERROR
COMING_SOON
```

## 14.7 Domain & Email

Domain:

- Connect existing domain
- Register domain
- DNS status
- SSL status

Email:

- “Professional email”
- Microsoft 365 setup
- Google Workspace later
- mailbox count
- setup status

Do not bundle mailbox licensing invisibly into core subscription costs.

## 14.8 Team

List organization members:

- name
- email
- Makarios role
- workspace role
- status

Invite workflow.

## 14.9 Usage

Meters:

- storage
- users
- automation executions if relevant
- sites
- monthly leads if plan-limited
- SMS/WhatsApp usage if applicable

Use clear warning states at 80%, 95%, 100%.

## 14.10 Training

Training center must be searchable.

Categories:

- Getting Started
- Website
- Leads
- Quotes
- Bookings
- Payments
- Team
- Integrations

Training content can be videos hosted externally plus Makarios metadata.

Track completion optionally.

## 14.11 Support

Allow:

- create support request;
- category;
- severity;
- description;
- attachments;
- related service;
- ticket status.

Include links to training before escalation.

## 14.12 Billing

Makarios subscription:

- plan;
- status;
- price;
- billing period;
- next due date;
- payment method;
- invoices;
- renew now;
- change plan;
- cancel;
- payment history.

---

# 15. Admin Console

The admin console is a first-class product, not a hidden table viewer.

Recommended navigation:

```text
Overview

Customers
Organizations
Users

Subscriptions
Plans
Payments
Invoices

Solutions
Industries
Blueprints
Website Templates
Country Packs
Automations
Training

Provisioning
Sites
Servers
Jobs
Domains

Support

Analytics
Audit Log

Configuration
Feature Flags
Integrations
Admin Users
```

---

# 16. Admin Dashboard

Display:

- Total customers
- Active subscriptions
- Trials
- MRR by currency
- New signups
- Conversions
- Failed payments
- Provisioning failures
- Active sites
- Suspended sites
- Customers requiring action
- Support tickets
- Growth chart
- Revenue chart
- Country distribution
- Industry distribution
- Plan distribution

Do not combine GHS, NGN, and CAD into a single misleading currency amount without an explicit reporting conversion.

Use:

- native-currency totals;
- optionally normalized reporting currency separately.

---

# 17. Customer Administration

Customer detail page should include tabs:

```text
Overview
Organization
Subscription
Payments
Provisioning
Frappe
Website
Domain
Integrations
Users
Usage
Support
Audit
```

Admin actions:

- resend welcome email;
- extend trial;
- change plan;
- apply credit;
- retry payment;
- suspend;
- reactivate;
- retry provisioning;
- regenerate SSO link;
- change blueprint only through migration flow;
- adjust limits;
- add internal note.

Dangerous actions require confirmation and audit entry.

---

# 18. Subscription Plan System

Plans are country-aware.

Core model:

```text
Plan
PlanPrice
PlanFeature
PlanLimit
```

Example conceptual plans:

### Starter
Presence + basic lead capture.

### Business
Recommended plan:
website + CRM + pipeline + quotes + bookings + payment + automations.

### Growth
Additional users, storage, integrations, automation, analytics, support.

Do not hardcode Ghana prices in React components.

Admin-managed plan price:

```text
PlanPrice
plan_id
country_code
currency
amount_minor
billing_interval
setup_fee_minor
active
effective_from
effective_to
```

This allows:

```text
Business / Ghana / GHS
Business / Nigeria / NGN
Business / Canada / CAD
```

---

# 19. Country Packs

Core model:

```text
CountryConfig
- country_code
- country_name
- default_currency
- default_timezone
- phone_country_code
- primary_payment_gateway
- secondary_payment_gateway
- enabled_payment_methods
- tax_ui_mode
- supported
- launch_status
- metadata
```

## 19.1 Ghana

```text
Country: Ghana
ISO: GH
Currency: GHS
Timezone: Africa/Accra
Primary payment gateway: Paystack
Preferred customer payment method: Mobile Money
Also support: cards, bank transfer where available
```

The portal should emphasize MoMo.

The Makarios subscription engine should support:

- monthly payment requests;
- manual renewals;
- prepaid 3/6/12 month periods;
- card recurring flow when available;
- configurable grace periods.

Because MoMo subscriptions may require customer authorization per collection depending on gateway/channel, **Makarios owns the subscription state** rather than assuming the payment provider owns the business logic.

## 19.2 Nigeria

Initial configuration:

```text
Country: Nigeria
ISO: NG
Currency: NGN
Timezone: Africa/Lagos
Primary gateway: Paystack
```

Payment methods exposed should be based on the provider capabilities enabled for the merchant account.

## 19.3 Canada

```text
Country: Canada
ISO: CA
Currency: CAD
Timezone: user-selected Canadian timezone
Primary gateway: Stripe
```

Use Stripe Billing when/if true automatic subscription billing is enabled.

Country configuration must remain dynamic.

---

# 20. Payment Gateway Abstraction

Never spread Paystack/Stripe logic throughout UI components.

Define a provider abstraction.

```ts
interface PaymentGateway {
  createCheckoutSession(...)
  verifyPayment(...)
  createRenewalRequest(...)
  getPaymentStatus(...)
  refundPayment(...)
  getSupportedMethods(...)
}
```

Implement providers:

```text
PAYSTACK
STRIPE
MANUAL
```

Future:

```text
HUBTEL
FLUTTERWAVE
```

## 20.1 Payment routing

Example:

```text
GH → Paystack
NG → Paystack
CA → Stripe
```

But routing must be configuration-driven.

## 20.2 Never trust frontend success

All payments must be confirmed server-side through:

- provider webhook;
- provider verification API;
- idempotent processing.

Never activate subscriptions because the browser returned to `/success`.

## 20.3 PaymentEvent table

Store every provider event.

```text
id
provider
provider_event_id
event_type
payload_json
processing_status
organization_id
subscription_id
created_at
processed_at
error
```

Enforce idempotency.

---

# 21. Subscription State Machine

Suggested states:

```text
TRIALING
PENDING_PAYMENT
ACTIVE
PAST_DUE
GRACE_PERIOD
SUSPENDED
CANCELED
EXPIRED
```

Do not model this as a simple boolean `isPaid`.

## 21.1 Ghana renewal example

```text
ACTIVE
  ↓ billing date
PENDING_PAYMENT
  ↓ payment successful
ACTIVE

or

PENDING_PAYMENT
  ↓ due date missed
GRACE_PERIOD
  ↓ retry successful
ACTIVE

or

GRACE_PERIOD
  ↓ grace expires
SUSPENDED
```

Do not immediately delete customer data.

---

# 22. Free Trial Model

Trial configuration should be admin-controlled.

Fields:

```text
trial_days
requires_card_or_momo
provision_workspace
allow_custom_domain
storage_limit
user_limit
watermark_enabled
```

Recommended Ghana launch:

- 14 days
- no card/MoMo required initially if abuse is manageable
- limited storage
- no included paid third-party licenses
- no custom domain until subscription
- trial workspace can be suspended after expiry
- retain data configurable number of days before deletion

Admin can:

- extend trial;
- convert manually;
- suspend abusive accounts.

---

# 23. Provisioning Architecture

The portal should model provisioning as an asynchronous job.

Even if the first implementation calls an API synchronously behind the scenes, the data model must support async orchestration.

## 23.1 Provisioning job states

```text
QUEUED
VALIDATING
CREATING_SITE
INSTALLING_APPS
APPLYING_BLUEPRINT
CONFIGURING_COUNTRY
CONFIGURING_WORKSPACE
CREATING_OWNER
CONFIGURING_DOMAIN
FINALIZING
READY
FAILED
ROLLING_BACK
ROLLED_BACK
```

## 23.2 Provision request

Example contract:

```json
{
  "organizationId": "org_123",
  "requestedHostname": "amak",
  "countryCode": "GH",
  "planCode": "BUSINESS",
  "blueprint": {
    "slug": "photography",
    "version": "1.0"
  },
  "websiteTemplate": "photo-editorial-v1",
  "owner": {
    "name": "Ama Mensah",
    "email": "ama@example.com"
  }
}
```

## 23.3 Provisioning response

```json
{
  "jobId": "prov_456",
  "status": "QUEUED"
}
```

The Makarios application polls or receives webhook updates.

---

# 24. Frappe Provisioning Responsibilities

Actual infrastructure/provisioning service should eventually:

1. select a Frappe hosting node;
2. create a new Frappe site;
3. create a tenant database;
4. install required apps;
5. install Makarios custom apps;
6. apply blueprint configuration;
7. create owner user;
8. assign roles;
9. configure country/currency/timezone;
10. create website/template;
11. configure tenant hostname;
12. configure storage;
13. register site in Makarios;
14. return workspace URL;
15. run health check.

Frappe currently supports multi-tenancy where each tenant is a **site** with its own database.

A standard site can be created using Frappe Bench's `new-site` capability, and apps available on the bench can then be installed at the site level.

The portal should not execute shell commands directly. The provisioning service owns that responsibility.

---

# 25. Frappe API Integration

Frappe generates REST APIs for DocTypes automatically and supports calling whitelisted server methods.

Current API patterns include:

```text
/api/resource/{DocType}
/api/resource/{DocType}/{name}
/api/method/{dotted.method.path}
```

Frappe Framework v15+ also provides newer `/api/v1/` and `/api/v2/` patterns.

Use a Makarios integration layer rather than allowing the React client to call customer Frappe sites with secret credentials.

Architecture:

```text
Browser
  ↓
Makarios API
  ↓
Frappe Connector
  ↓
Customer Frappe Site
```

## 25.1 Authentication

For server-to-server integration, support:

- Frappe API key/secret token credentials scoped to a dedicated integration user; or
- OAuth2.

Credentials must be encrypted and stored server-side.

Never expose API secrets to the browser.

## 25.2 FrappeConnection model

```text
id
organization_id
site_id
base_url
auth_type
encrypted_credentials
integration_user
status
last_verified_at
frappe_version
metadata
```

## 25.3 Makarios proxy/read endpoints

Examples:

```text
GET /api/organizations/:id/metrics/leads
GET /api/organizations/:id/pipeline
GET /api/organizations/:id/workspace-health
POST /api/organizations/:id/sso
```

The customer dashboard receives summarized data without having to understand Frappe.

---

# 26. Frappe SSO / Workspace Handoff

Desired customer flow:

```text
app.makarios.com
       ↓
logged-in user
       ↓
Open Business Workspace
       ↓
server validates membership
       ↓
issue secure, short-lived workspace handoff
       ↓
customer is logged into provisioned Frappe workspace
```

Do not implement a fake SSO by putting Frappe usernames/passwords in URLs.

Phase 1 can display an “Open Workspace” button using a temporary placeholder if SSO is not ready, but the application architecture must treat SSO as a required integration.

Frappe supports OAuth2 / OpenID-oriented capabilities, so the final design should be implemented with supported authentication mechanisms rather than core hacks.

---

# 27. Makarios Custom Frappe App

Plan for an app such as:

```text
makarios_core
```

to be installed into customer sites.

Responsibilities may include:

- Makarios branding configuration;
- tenant subscription metadata;
- supported navigation/workspaces;
- industry preset hooks;
- custom fields;
- workflows;
- API methods;
- setup completion callbacks;
- plan limits;
- usage reporting;
- support links;
- SSO integration;
- integration callbacks;
- Makarios-specific pages.

Do not directly fork Frappe core unless absolutely necessary.

---

# 28. Branding the Frappe Workspace

Customers should experience the operational workspace as part of Makarios.

Target visual result:

```text
MAKARIOS

Ama K. Photography

Overview
Leads
Bookings
Customers
Quotes
Payments
Website
Calendar
Reports
Settings
```

Rather than:

```text
Frappe
DocTypes
Selling
Buying
Stock
...
```

Use supported customization:

- Makarios logo;
- favicon;
- organization name;
- default app;
- custom workspace/navigation;
- custom theme styles where supported;
- hide irrelevant modules through roles/permissions;
- industry-specific terminology.

Do not define success as “no byte anywhere contains the word Frappe.” The goal is a coherent Makarios customer experience while respecting upstream software licenses and trademarks.

---

# 29. Data Model — Core

Minimum Makarios database entities:

## Identity

```text
User
Organization
OrganizationMembership
Role
```

## Catalog

```text
Industry
IndustryPreset
Blueprint
BlueprintVersion
CountryConfig
Plan
PlanPrice
PlanFeature
PlanLimit
WebsiteTemplate
TrainingCollection
TrainingItem
```

## Subscription/Billing

```text
Subscription
SubscriptionPeriod
Invoice
Payment
PaymentEvent
CreditAdjustment
```

## Provisioning

```text
ProvisioningJob
ProvisioningStep
FrappeSite
FrappeConnection
InfrastructureNode
Domain
DomainVerification
```

## Integrations

```text
IntegrationDefinition
OrganizationIntegration
OAuthCredential
```

## Customer operations

```text
SupportTicket
SupportMessage
Notification
UsageRecord
AuditEvent
```

---

# 30. Suggested Schema Details

## Organization

```text
id
name
slug
business_country_code
currency
timezone
industry_id
industry_preset_id
status
logo_url
phone
whatsapp
city
created_by
created_at
updated_at
```

## Subscription

```text
id
organization_id
plan_id
status
billing_interval
current_period_start
current_period_end
trial_start
trial_end
grace_period_end
cancel_at_period_end
canceled_at
gateway
provider_customer_id
provider_subscription_id
created_at
updated_at
```

## FrappeSite

```text
id
organization_id
provisioning_job_id
hostname
workspace_url
site_identifier
infrastructure_node_id
status
blueprint_version_id
frappe_version
apps_json
storage_limit_bytes
last_backup_at
last_health_check_at
created_at
```

## ProvisioningJob

```text
id
organization_id
type
status
current_step
payload_json
attempts
external_job_id
started_at
completed_at
failed_at
error_code
error_message
created_at
updated_at
```

## Payment

```text
id
organization_id
subscription_id
invoice_id
provider
provider_reference
currency
amount_minor
status
method
paid_at
metadata_json
created_at
```

---

# 31. Admin Blueprint Builder

Create a polished form/wizard.

## Step 1 — Basics

- Name
- Industry
- Description
- Version
- Supported countries

## Step 2 — Apps

Selectable configuration:

- CRM
- Builder
- ERPNext
- Helpdesk
- Makarios Core
- Makarios Booking
- Future apps

## Step 3 — Sales workflow

- pipeline template;
- lead fields;
- stages;
- terminology.

## Step 4 — Website

- allowed themes;
- default theme;
- required pages.

## Step 5 — Automations

Select predefined automation templates.

## Step 6 — Roles

- Owner
- Manager
- Sales
- Team Member
- custom

## Step 7 — Training

Associate training collection.

## Step 8 — Publish

Validate dependencies and publish immutable version.

Never edit a published blueprint version in place. Create a new version.

---

# 32. Plan Builder

Admin can configure:

- plan name;
- summary;
- features;
- limits;
- recommended badge;
- trial eligibility;
- setup fee behavior;
- countries;
- prices;
- billing intervals;
- provisioning blueprint compatibility.

Limits:

- users;
- storage;
- website count;
- automation count;
- integrations;
- leads;
- support level.

---

# 33. Domain Management

MVP UI must support domain states even if registrar automation comes later.

Domain status:

```text
NONE
REQUESTED
REGISTERING
REGISTERED
AWAITING_DNS
VERIFYING
ACTIVE
ERROR
TRANSFER_PENDING
```

Customer options:

### I already own a domain

Collect domain and present DNS connection instructions or automate via provider later.

### I need a domain

Search/register workflow can be implemented via registrar integration later.

The Domain model should be ready.

---

# 34. Business Email

Email service is separate from Makarios authentication email.

UI:

```text
Professional Email

ama@amakphotography.com
bookings@amakphotography.com
```

Initial service option:

- Microsoft 365

Later:

- Google Workspace

Email plan/license costs should be transparent add-ons unless deliberately bundled.

Makarios should manage setup status; credentials should remain appropriately customer-owned.

---

# 35. Sales Channels & Lead Generation

This is strategically important.

Customer integrations should eventually unify inbound channels:

```text
Website
Instagram
Facebook
WhatsApp
Referral
Manual Entry
Future Marketplace
```

Portal widget:

```text
Sales Channels

Website        Connected   14 leads
Instagram      Connected   32 leads
Facebook       Connected    8 leads
WhatsApp       Connected   ...
Google         Available
```

Makarios can surface aggregate statistics while the operational CRM remains in the workspace.

Future differentiator:

**Makarios Marketplace / Discovery**

Consumers could search for:

- photographer;
- caterer;
- makeup artist;
- venue;
- date;
- location;
- price range.

A marketplace enquiry can become a CRM lead automatically.

Do not implement marketplace in MVP, but preserve `lead_source = MAKARIOS_MARKETPLACE`.

---

# 36. Notifications

Build in-app notification system.

Notification categories:

- Billing
- Provisioning
- Domain
- Integration
- Account
- Support
- Product

Delivery channels:

- in-app;
- email;
- WhatsApp later;
- SMS later.

Notification table:

```text
id
user_id
organization_id
type
title
body
action_url
read_at
created_at
```

---

# 37. Transactional Emails

Templates:

- Verify email
- Welcome
- Trial started
- Workspace ready
- Payment receipt
- Renewal due
- Payment failed
- Grace period warning
- Suspended
- Subscription reactivated
- Trial ending
- Domain action required
- Team invitation
- Support update

Use a transactional provider abstraction.

Do not send product transactional mail directly from a personal Gmail account.

---

# 38. UI / UX Requirements

This section is mandatory.

The portal must **not** look like a generic generated dashboard.

## 38.1 Design characteristics

- generous whitespace;
- strong typographic hierarchy;
- excellent mobile responsiveness;
- restrained border use;
- subtle shadows only where helpful;
- clear interactive states;
- strong empty states;
- polished loading skeletons;
- accessible contrast;
- keyboard usability;
- meaningful icons;
- contextual help;
- progressive disclosure.

## 38.2 Desktop layout

Customer portal:

- compact left navigation;
- top organization switcher;
- right-side account menu;
- main content max-width appropriate to page;
- cards used sparingly.

Admin:

- denser information;
- configurable tables;
- filters;
- saved searches later.

## 38.3 Mobile

Customer portal must work exceptionally well on mobile because many Ghanaian operators will use their phone as their primary device.

Prioritize:

- bottom-safe-area;
- large touch targets;
- collapsible navigation;
- simple tables transformed to cards;
- sticky primary action where useful;
- no desktop-only workflow.

Admin can be desktop-first but must remain usable on tablet.

## 38.4 Loading states

Use skeletons.

Do not show blank sections while fetching.

## 38.5 Empty states

Every empty state should teach and provide an action.

Example:

> **No integrations connected yet**
>
> Connect Instagram, Facebook, or WhatsApp so your customer enquiries can flow into Makarios.

Button:

**Explore integrations**

## 38.6 Error states

Explain what happened and what the user can do.

Avoid raw stack traces or codes.

Admin may see technical details behind an expandable “Details” section.

---

# 39. Design System Components

At minimum:

```text
Button
IconButton
Input
Textarea
Select
Combobox
Checkbox
RadioGroup
Switch
Tabs
Badge
Avatar
Tooltip
Popover
Dropdown
Dialog
AlertDialog
Drawer
Sheet
Toast
Progress
Skeleton
Breadcrumb
Pagination
DataTable
MetricCard
EmptyState
ErrorState
StatusBadge
CountryFlag
PlanCard
FeatureList
PricingCard
UsageMeter
ProvisioningTimeline
PaymentMethodCard
IntegrationCard
ServiceCard
ActivityFeed
Timeline
FilterBar
SearchInput
PageHeader
SectionHeader
SideNav
TopNav
OrganizationSwitcher
```

All should be reusable.

---

# 40. Status Language

Use consistent statuses.

Subscription:

- Trial
- Active
- Payment Due
- Grace Period
- Suspended
- Cancelled

Workspace:

- Setting Up
- Ready
- Attention Needed
- Suspended
- Error

Integration:

- Connected
- Not Connected
- Action Required
- Error

Domain:

- Connected
- Verifying
- Action Required
- Error

Avoid exposing raw enums directly.

---

# 41. Search & Filters

Admin tables must support:

- search;
- status;
- country;
- industry;
- plan;
- date;
- payment gateway.

Persist query in URL where reasonable.

Customer support/training should be searchable.

---

# 42. Analytics Events

Instrument product analytics.

Events:

```text
landing_view
vertical_view
pricing_view
signup_started
signup_completed
onboarding_country_selected
onboarding_industry_selected
plan_viewed
plan_selected
trial_started
checkout_started
payment_succeeded
payment_failed
provisioning_started
provisioning_failed
workspace_ready
workspace_opened
website_setup_started
domain_connected
integration_connected
team_member_invited
subscription_upgraded
subscription_canceled
```

Never log secrets or full payment payloads into analytics.

---

# 43. Audit Logging

Every meaningful admin action must create an AuditEvent.

Examples:

- plan changed;
- subscription modified;
- trial extended;
- account suspended;
- usage limit overridden;
- provisioning retried;
- blueprint published;
- payment manually marked;
- admin role assigned.

Fields:

```text
actor_user_id
organization_id
event_type
entity_type
entity_id
before_json
after_json
ip_address
created_at
```

---

# 44. Security Requirements

Mandatory:

- server-side authorization;
- no client-trusted roles;
- CSRF protections where applicable;
- secure cookies;
- rate limiting;
- encrypted credentials;
- secret rotation strategy;
- webhook signature verification;
- idempotent payment handlers;
- no Frappe API secrets in browser;
- no provider secret keys in client code;
- organization-level tenant isolation;
- input validation with Zod or equivalent;
- file upload validation;
- audit trail;
- MFA-ready architecture for admins.

Customer Makarios data must always be scoped by OrganizationMembership.

Write automated tests specifically for cross-tenant access.

---

# 45. Webhooks

Required webhook endpoint pattern:

```text
/api/webhooks/payments/paystack
/api/webhooks/payments/stripe
/api/webhooks/provisioning
/api/webhooks/frappe
```

Each handler:

1. verify signature;
2. store raw event safely;
3. deduplicate;
4. enqueue/process;
5. return rapidly;
6. log result.

---

# 46. Internal API Structure

Suggested route groups:

```text
/api/auth/*
/api/me
/api/organizations
/api/organizations/:id
/api/organizations/:id/members
/api/organizations/:id/services
/api/organizations/:id/subscription
/api/organizations/:id/billing
/api/organizations/:id/workspace
/api/organizations/:id/integrations
/api/organizations/:id/domains
/api/organizations/:id/support

/api/catalog/countries
/api/catalog/industries
/api/catalog/plans
/api/catalog/templates

/api/checkout
/api/payments/verify

/api/admin/customers
/api/admin/subscriptions
/api/admin/payments
/api/admin/blueprints
/api/admin/plans
/api/admin/countries
/api/admin/provisioning
/api/admin/sites
/api/admin/support
/api/admin/analytics
```

---

# 47. Demo / Seed Data

Seed the development environment with realistic data.

## Demo customer

```text
Ama K. Photography
Accra, Ghana
Photography
Business Plan
Active
```

Leads:

- Wedding — Instagram
- Engagement — Website
- Corporate shoot — Referral

Bookings.

Subscription history.

Domain:

```text
amakphotography.example
```

Integrations:

- Instagram connected
- WhatsApp action required
- Facebook available

## Demo admin metrics

Seed:

- 28 customers
- Ghana 24
- Nigeria 3
- Canada 1
- mix of trial/active/past due
- some provisioning errors
- multiple blueprints.

This allows every screen to be visually evaluated.

---

# 48. Core Customer Journeys to Implement

## Journey A — Ghana photographer trial

1. Public site
2. Photographer landing page
3. Start Free
4. Create account
5. Select Ghana
6. Select Photography
7. Enter business profile
8. Recommended Business Plan
9. Choose trial
10. Provisioning job
11. Workspace ready
12. Welcome checklist
13. Open Workspace

## Journey B — Ghana paid signup

Same flow but:

- Paystack checkout
- MoMo payment
- webhook
- activate subscription
- provision

## Journey C — Existing customer renewal

1. Login
2. Billing alert
3. Renew
4. Paystack/MoMo
5. Webhook
6. subscription extends
7. receipt.

## Journey D — Canada signup

1. Canada selected
2. CAD pricing
3. Stripe checkout
4. Stripe subscription
5. provisioning.

## Journey E — Admin support

1. Search customer
2. customer page
3. identify failed provisioning
4. inspect error
5. retry
6. audit log
7. customer notified.

---

# 49. Feature Flags

Implement a feature flag system.

Examples:

```text
marketplace
ai_website_generation
domain_registration
m365_provisioning
whatsapp
instagram
erpnext
annual_prepaid
customer_self_migration
```

Flags can be:

- global;
- by country;
- by plan;
- by organization.

This prevents half-finished features from appearing.

---

# 50. Configuration — No Hardcoding

Admin-configurable:

- countries;
- plans;
- prices;
- trial duration;
- grace period;
- payment gateway mapping;
- industry list;
- blueprints;
- website themes;
- training;
- limits;
- support tiers.

Environment-configured:

- secrets;
- database;
- provider credentials;
- provisioning API URL;
- signing secrets.

---

# 51. Frappe Facts the Implementation Must Respect

As of the current Frappe Framework documentation:

- Frappe is multi-tenant and a tenant is represented as a **site** with its own database.
- `bench new-site` creates a site and its database.
- apps available on a bench can be installed on a specific site.
- Frappe automatically exposes REST APIs for DocTypes.
- Frappe supports token-based REST authentication.
- Frappe supports OAuth2 and OpenID-related integration capabilities.

Do not build brittle integrations that rely on scraping Frappe pages.

Use supported APIs/custom methods.

---

# 52. Payment Facts the Implementation Must Respect

As of September 2026:

## Paystack

Paystack supports businesses in Ghana and Nigeria, among other African markets.

For Ghana, Paystack supports local channels including Mobile Money. Its published transaction pricing is country/channel specific.

For Nigeria, local pricing differs from Ghana.

Therefore:

- never calculate gateway fees with one global percentage;
- keep gateway fee logic out of subscription entitlement calculations;
- store provider transaction metadata.

## Stripe

For Canada, Stripe is a suitable initial provider for cards and subscription billing.

Again, keep Stripe as an implementation of the payment abstraction, not a platform-wide assumption.

---

# 53. Legal / Compliance UI

Before production:

- Terms of Service;
- Privacy Policy;
- Refund / cancellation policy;
- acceptable use;
- data retention;
- cookie notice where required;
- payment processor disclosures;
- third-party service disclosure;
- export/delete account request process.

Do not invent legal language in production without legal review.

The Replit build can contain structured placeholders clearly marked for legal review.

---

# 54. Accessibility

Target WCAG 2.1 AA quality.

Requirements:

- semantic HTML;
- labels;
- keyboard navigation;
- focus states;
- color contrast;
- reduced motion consideration;
- accessible dialogs;
- alt text;
- screen-reader table labels.

---

# 55. Performance

Public marketing pages should be fast.

Targets:

- optimized images;
- lazy loading below fold;
- responsive image sizes;
- no huge client JS bundles;
- server components where appropriate;
- cache public catalog data;
- avoid waterfall fetching.

Customer/admin screens should use pagination.

Do not load all customers/payments at once.

---

# 56. Testing

## Unit

- plan recommendation;
- country gateway selection;
- subscription state transitions;
- entitlement calculation;
- price resolution;
- validation;
- permissions.

## Integration

- signup;
- organization creation;
- checkout;
- webhook handling;
- subscription activation;
- provisioning callback;
- admin retry.

## E2E

Playwright recommended.

Critical E2E:

```text
Ghana photographer signup → plan → payment mocked → workspace provisioned.
```

Also:

- failed payment;
- failed provisioning;
- expired trial;
- unauthorized cross-tenant access;
- admin action.

---

# 57. Error Handling

Use error codes internally.

Example:

```text
PROVISION_001 SITE_CREATE_FAILED
PAYMENT_002 WEBHOOK_VERIFICATION_FAILED
DOMAIN_004 DNS_VERIFICATION_TIMEOUT
FRAPPE_003 AUTH_FAILED
```

User message remains human:

> We couldn't finish setting up your workspace. Your payment is safe and our system will retry automatically.

Admin sees technical details.

---

# 58. Observability

Implement:

- structured logs;
- request IDs;
- organization IDs in relevant logs;
- provisioning job IDs;
- payment refs;
- error tracking;
- health endpoints.

Never log:

- passwords;
- payment secrets;
- API secrets;
- auth tokens.

---

# 59. Recommended Build Phases

## Phase 0 — Brand/Foundation

Deliver:

- Makarios identity;
- design system;
- information architecture;
- DB schema;
- auth;
- country/plan/blueprint seed data.

## Phase 1 — Public Acquisition

Deliver:

- homepage;
- photography solution;
- event-services solution;
- pricing;
- signup/login;
- onboarding.

## Phase 2 — Customer Portal

Deliver:

- Overview;
- My Business;
- Billing;
- Workspace state;
- integrations;
- domain;
- team;
- training;
- support.

Use simulated Frappe/provisioning records if infrastructure is not connected.

## Phase 3 — Admin Console

Deliver:

- admin dashboard;
- customer management;
- plans;
- prices;
- country config;
- blueprints;
- provisioning jobs;
- site registry;
- payment event viewer;
- support.

## Phase 4 — Ghana Payments

Deliver:

- Paystack test integration;
- checkout;
- Mobile Money-compatible checkout flow;
- webhook;
- subscription lifecycle;
- invoice/payment history.

## Phase 5 — Provisioning Integration

Deliver:

- authenticated provisioning API client;
- provisioning jobs;
- callbacks;
- workspace URLs;
- health states;
- retries.

## Phase 6 — Frappe Integration

Deliver:

- Frappe connector;
- summarized lead metrics;
- workspace health;
- SSO/handoff;
- branded workspace link.

## Phase 7 — Production Hardening

- security;
- observability;
- backup operational processes;
- privacy;
- customer data exports;
- rate limiting;
- support workflows;
- infrastructure dashboards.

---

# 60. MVP Definition

The MVP is complete when a Ghanaian photographer can:

1. land on a polished Makarios site;
2. understand the photography use case;
3. create an account;
4. select Ghana;
5. create their business;
6. receive a recommended plan;
7. start a trial or complete a Ghana-compatible checkout;
8. see real provisioning state;
9. receive a ready Makarios organization;
10. access their customer portal;
11. see workspace/domain/integration/billing state;
12. open a provisioned business workspace or a realistic integration placeholder;
13. manage their subscription;
14. invite a teammate;
15. access training;
16. open a support request.

An admin must be able to manage that entire lifecycle without editing the database manually.

---

# 61. Explicit Non-Goals for First Build

Do not spend MVP time on:

- full accounting;
- Ghana chart of accounts;
- payroll;
- school management;
- restaurant POS;
- consumer marketplace;
- custom AI model training;
- Kubernetes;
- complex infrastructure autoscaling;
- building a CRM from scratch;
- building a Webflow clone;
- building a complete registrar;
- implementing every possible country;
- developing every Frappe app.

---

# 62. Product Roadmap After MVP

## Near term

- Ghana launch;
- photography;
- catering;
- videography;
- decorators;
- makeup;
- Paystack;
- website templates;
- Meta lead integrations;
- WhatsApp;
- domain provisioning;
- Microsoft 365 setup.

## Medium term

- Nigeria;
- Canada;
- Stripe Billing;
- real estate;
- advanced analytics;
- marketplace;
- AI-assisted website onboarding;
- automated template generation;
- referral program.

## Longer term

- schools;
- hospitality;
- industry app marketplace;
- partner/reseller program;
- dedicated enterprise tenants;
- white-label agency tier;
- country expansion.

---

# 63. Replit Agent Instructions

The implementation agent should follow these rules.

## 63.1 Build for real data

Do not create static-only mock dashboards.

Use PostgreSQL and persistent entities.

Seed development data but make every major screen read from the data layer.

## 63.2 Build mobile-first customer UX

Customer portal must be excellent on a phone.

## 63.3 Keep integrations behind services

Create service interfaces for:

```text
PaymentService
ProvisioningService
FrappeService
DomainService
EmailProvisioningService
NotificationService
```

Use mock implementations where real credentials are unavailable.

Do not remove interfaces simply to make the demo work.

## 63.4 Never fake payment success

Provide dev/test mock mode clearly separated from production mode.

## 63.5 Never fake provisioning success silently

A mock provisioning provider may simulate realistic state transitions in development.

It must be explicit in configuration.

## 63.6 Use production-quality design

Do not settle for the first generated shadcn dashboard.

Customize spacing, typography, cards, navigation, empty states, data visualization, onboarding, and mobile behavior.

## 63.7 Avoid unnecessary complexity

Do not introduce microservices into the Replit project.

The portal can be a well-structured modular monolith.

External Frappe infrastructure provisioning remains a separate service boundary.

---

# 64. Suggested Repository Structure

```text
/src
  /app
    /(marketing)
    /(auth)
    /(customer)
    /(admin)
    /api

  /components
    /ui
    /marketing
    /customer
    /admin
    /billing
    /provisioning
    /integrations

  /features
    /auth
    /organizations
    /catalog
    /onboarding
    /subscriptions
    /payments
    /provisioning
    /frappe
    /domains
    /integrations
    /training
    /support
    /admin

  /lib
    /auth
    /db
    /validation
    /security
    /logging
    /country
    /entitlements

  /services
    /payments
      paystack.ts
      stripe.ts
      mock.ts
    /provisioning
      http.ts
      mock.ts
    /frappe
      client.ts
    /notifications

/prisma
  schema.prisma
  seed.ts

/tests
  /unit
  /integration
  /e2e
```

Equivalent structure is acceptable if separation remains clear.

---

# 65. Acceptance Checklist for UI Quality

Before declaring pages complete:

- Does it look intentional rather than generated?
- Is the primary action obvious?
- Is the page useful with zero data?
- Is the page useful with lots of data?
- Does it work at 360px width?
- Are loading states polished?
- Are errors recoverable?
- Are destructive actions protected?
- Is business terminology customer-friendly?
- Is Frappe terminology hidden unless necessary?
- Does Ghana/MoMo feel first-class rather than bolted on?
- Does the same architecture work for Canada?
- Are prices/configuration coming from data rather than hard-coded UI?
- Does navigation remain coherent?
- Does every status have a human label?

---

# 66. Makarios Product Language

Use these preferred terms:

| Technical concept | Customer term |
|---|---|
| Tenant | Business |
| Frappe Site | Business Workspace |
| Provisioning | Setting up your business |
| DocType | Never expose |
| Bench | Never expose |
| ERP module | Business tool |
| Lead | Enquiry / Lead depending context |
| Deal | Opportunity / Booking Opportunity |
| Frappe app | Tool / Feature |
| Site administrator | Business Owner |
| Integration credential | Connection |
| Subscription entitlement | Included in your plan |

---

# 67. Example Customer Experience

## Ama K. Photography

Ama discovers Makarios from Instagram.

She sees:

> **Turn your enquiries into confirmed bookings.**

She creates an account.

Makarios asks:

> Where is your business based?

**Ghana**

> What kind of business do you run?

**Photography**

Makarios recommends:

### Business
Website, Leads, Quotes, Bookings, Payments and Follow-ups.

Ama enters her business details and chooses the Editorial website style.

She starts a free trial or pays through the Ghana checkout.

Makarios provisions:

```text
Makarios Core
Photography Blueprint
CRM
Website Builder
Booking capabilities
Ghana country settings
```

Ama receives:

> **Your business is ready.**

She logs into:

```text
app.makarios...
```

and sees:

```text
Ama K. Photography

Website        Ready
Leads          3 new
Bookings       2 upcoming
Payments       Connected
Workspace      Ready
```

She clicks **Open My Business** and enters the branded operational workspace without another credential prompt.

A visitor submits her website enquiry form.

It becomes a lead.

Ama sends a quote.

The customer pays a MoMo deposit.

The booking is confirmed.

The system reminds both parties.

After the event, Ama requests the balance and later a review.

This is the core Makarios promise.

---

# 68. Brand Story Draft

Use/adapt for About page:

> **Makarios comes from a Greek word meaning blessed or fortunate — a picture of flourishing and being well-positioned.**
>
> We built Makarios around a simple idea: good businesses should have access to good systems.
>
> A business owner should not need to become a web developer, CRM administrator, payments engineer, or automation specialist just to run a modern business.
>
> Makarios brings the essential pieces together — your online presence, customer enquiries, sales process, payments, bookings, workflows and business tools — and gives you a platform designed to grow with you.
>
> **Everything your business needs to flourish.**

---

# 69. Suggested Public Copy

## Hero

### Everything your business needs to flourish.

Build your online presence, turn enquiries into customers, take payments, manage your work, and keep everything connected with Makarios.

**Start Free**  
**Explore Solutions**

## Three-value section

### Be found
Launch a professional online presence built for your business.

### Win more customers
Capture enquiries, manage your pipeline, send quotes, and follow up without losing track.

### Run with clarity
Keep bookings, payments, customers, workflows, and your team in one connected system.

---

# 70. Source / Integration Notes for Engineering

These references were current when this specification was written and should be rechecked before production implementation.

## Frappe REST API
https://docs.frappe.io/framework/user/en/api/rest

## Frappe REST integration overview
https://docs.frappe.io/framework/user/en/guides/integration/rest_api

## Frappe token authentication
https://docs.frappe.io/framework/user/en/guides/integration/rest_api/token_based_authentication

## Frappe OAuth2
https://docs.frappe.io/framework/user/en/guides/integration/rest_api/oauth-2

## Frappe Sites / Multi-tenancy
https://docs.frappe.io/framework/user/en/basics/sites

## Frappe new-site
https://docs.frappe.io/framework/user/en/bench/reference/new-site

## Paystack current supported-country overview
https://support.paystack.com/en/articles/2130562

## Paystack pricing
https://support.paystack.com/en/articles/2130306

## Stripe Canada pricing
https://stripe.com/en-ca/pricing

## Stripe Billing pricing
https://stripe.com/en-ca/billing/pricing

---

# 71. Final Product Direction

Makarios should not be built as:

> “a portal that sends users to Frappe.”

It should be built as:

> **a business platform with a Makarios control plane and curated business workspaces powered by Frappe.**

The long-term moat is not Frappe itself.

The Makarios intellectual property and customer value comes from:

- industry blueprints;
- country packs;
- onboarding;
- design;
- website templates;
- AI-assisted setup;
- payments;
- lead-channel integrations;
- automation;
- provisioning;
- training;
- support;
- customer acquisition;
- marketplace/discovery later;
- a coherent cross-country experience.

Frappe prevents Makarios from having to rebuild commodity CRM/ERP infrastructure from scratch.

Makarios should own everything that makes that infrastructure simple, relevant, local, and valuable to the business owner.

---

# 72. Definition of Success

The product has succeeded when an owner can say:

> “I signed up for Makarios, told it what kind of business I run, and it gave me the website, tools, payments, customer pipeline and setup I needed without me having to know how any of the technology works.”

That is the experience every product, design, architecture, and engineering decision should optimize for.

---

# 73. Brand Color System

Makarios should use a visual system that communicates **flourishing, stability, prosperity, warmth, trust, and modern professionalism** without feeling overly religious, region-specific, or like a generic SaaS product.

## 73.1 Recommended Core Palette

| Role | Color Name | Hex |
|---|---|---|
| Primary | Deep Evergreen | `#183F35` |
| Primary Dark | Forest | `#102D27` |
| Accent | Muted Gold | `#C99A3D` |
| Background | Warm Ivory | `#F8F6F0` |
| Surface | Soft White | `#FFFFFF` |
| Secondary | Sage | `#82998F` |
| Main Text | Charcoal | `#202523` |
| Muted Text | Stone Gray | `#68706C` |
| Border | Warm Gray | `#E5E2D9` |

## 73.2 Brand Rationale

### Deep Evergreen

Evergreen should be the dominant Makarios brand color.

It represents:

- growth;
- flourishing;
- stability;
- maturity;
- trust;
- long-term value.

It connects naturally with the Makarios brand idea of helping businesses flourish.

### Muted Gold

Gold should be used as a restrained accent rather than the primary UI color.

It subtly communicates:

- value;
- prosperity;
- opportunity;
- excellence;
- the “fortunate / blessed” meaning behind Makarios.

Avoid bright yellow-gold or metallic gradients.

### Warm Ivory

Warm ivory gives Makarios a more premium, human, and approachable feeling than a cold pure-white SaaS interface.

It should be used extensively on:

- marketing pages;
- large content backgrounds;
- onboarding;
- pricing sections;
- empty states.

### Charcoal

Use charcoal instead of pure black for primary text to maintain a softer premium feel.

## 73.3 Recommended Visual Balance

Approximate visual balance:

```text
70% Neutral / Ivory / White
20% Evergreen
10% Gold / Sage / Supporting accents
```

Do not make every surface green.

The interface should feel primarily neutral and spacious, with evergreen used to guide attention.

## 73.4 Button System

### Primary Button

```text
Background: #183F35
Text:       #FFFFFF
Hover:      #102D27
```

Use for:

- Start Free
- Continue
- Save
- Pay
- Create
- Open Workspace
- Complete Setup

### Secondary Button

Recommended:

```text
Background: #FFFFFF or #F8F6F0
Text:       #183F35
Border:     #E5E2D9
```

Use for:

- Learn More
- Preview
- Back
- View Details
- Secondary actions

### Accent / Premium Indicators

Use `#C99A3D` selectively for:

- Recommended plan labels;
- premium feature indicators;
- small visual accents;
- selected chart series;
- status highlights where semantically appropriate;
- decorative brand elements.

Do not use gold as the default primary CTA color.

## 73.5 Dashboard Usage

Customer dashboards should remain visually calm.

Recommended:

```text
Application background     #F8F6F0
Primary surfaces           #FFFFFF
Navigation / primary CTA   #183F35
Primary text               #202523
Muted text                 #68706C
Borders                    #E5E2D9
Accent details             #C99A3D
Supporting accents         #82998F
```

Avoid filling large dashboard cards with saturated brand colors.

Prefer white cards, soft borders, and subtle status accents.

## 73.6 Marketing Site Usage

Marketing pages may use larger evergreen sections selectively.

Example:

```text
Warm Ivory Hero
        ↓
Deep Evergreen Heading / Logo
        ↓
Evergreen Primary CTA
        ↓
Muted Gold Micro-accent
```

A dark evergreen section may be used for:

- customer testimonials;
- pricing CTA;
- platform overview;
- footer;
- important brand storytelling.

## 73.7 Brand Typography & Wordmark Direction

Preferred customer-facing wordmark:

> **Makarios**

rather than always using all caps.

`MAKARIOS` may still be used in formal logo treatments or small navigation marks.

The wordmark should feel:

- refined;
- modern;
- confident;
- readable;
- not overly decorative.

Avoid script fonts, ornamental serif styles, and overtly religious motifs.

A small monogram may later be created using:

- `M`;
- `MK`;
- a restrained growth / upward form;
- a subtle flourishing motif.

Do not force an icon into the initial brand if the wordmark is strong enough.

## 73.8 Dark Mode Guidance

If dark mode is introduced:

```text
Main background       #102D27
Elevated surface      #183F35
Primary text          #F8F6F0
Muted text            #C7CEC9
Accent                #C99A3D
Borders               rgba(255,255,255,0.10)
```

Dark mode should still feel restrained and premium.

## 73.9 Semantic Colors

Do not repurpose brand green or gold for every semantic state.

Use dedicated accessible semantic tokens for:

- Success
- Warning
- Error
- Info

These should be selected for WCAG-compliant contrast and kept separate from brand tokens.

Example token naming:

```text
--brand-primary
--brand-primary-dark
--brand-accent
--brand-secondary

--surface-page
--surface-card
--surface-muted

--text-primary
--text-secondary
--border-default

--status-success
--status-warning
--status-error
--status-info
```

## 73.10 CSS Token Example

The implementation should centralize colors in tokens rather than hard-code hex values throughout components.

Example:

```css
:root {
  --brand-primary: #183F35;
  --brand-primary-dark: #102D27;
  --brand-accent: #C99A3D;
  --brand-secondary: #82998F;

  --surface-page: #F8F6F0;
  --surface-card: #FFFFFF;

  --text-primary: #202523;
  --text-secondary: #68706C;

  --border-default: #E5E2D9;
}
```

Tailwind configuration should map to these semantic tokens.

## 73.11 Brand Accessibility

Before final production:

- verify foreground/background combinations for WCAG 2.1 AA;
- never communicate status through color alone;
- ensure gold text is not used on light backgrounds where contrast is insufficient;
- preserve visible keyboard focus states;
- ensure buttons have clear hover, active, focus, and disabled states.

## 73.12 Desired Brand Impression

When a customer sees Makarios, the visual impression should be:

> **Established enough to trust, modern enough to grow with, and simple enough to use.**

Avoid visual cues that make Makarios feel like:

- a generic AI-generated SaaS application;
- a crypto/fintech product;
- a church-management product;
- a Ghana-only platform;
- a low-cost website builder.

The identity should comfortably serve businesses in Ghana, Nigeria, Canada, and future markets.
