import { Calendar, ChefHat, CreditCard, Globe, Inbox, LayoutGrid, Package, Receipt, Users } from "lucide-react";

/** Marketing copy. Describes the planned product, so check it against what ships before launch. */
/** Tags say who a template suits and what it switches on. A business finds its template by them, not by trade. */
export const templates = [
  {
    slug: "creative-services",
    tags: ["Photographers","Videographers","Designers","Makeup artists","Decorators","Bookings","Deposits","Website"],
    name: "Creative services",
    signupType: "Creative services",
    headline: "Turn more enquiries into confirmed bookings.",
    summary: "For photographers whose clients arrive through Instagram, WhatsApp and referrals.",
    journey: ["Enquiry", "Quote", "Deposit", "Booking", "Shoot", "Balance", "Review"],
    setUp: [
      "A portfolio website with an enquiry form",
      "A pipeline for every enquiry",
      "Your packages and prices, ready to quote",
      "Deposits and balances tracked per booking",
      "A booking calendar with reminders",
    ],
    questions: ["What do you shoot?", "What are your packages?", "What deposit do you ask for?"],
  },
  {
    slug: "personal-brand",
    tags: ["Speakers","Pastors","Public figures","Itinerary","Conversations"],
    name: "Personal brand",
    signupType: "Personal brand",
    headline: "Run your diary and your enquiries from one place.",
    summary: "For speakers, pastors and public figures who are booked for events and reached on many channels.",
    journey: ["Enquiry", "Proposal", "Deposit", "Confirmed", "Travel", "Event", "Follow-up"],
    setUp: [
      "An itinerary of every engagement, as a calendar and a pipeline",
      "A website with a booking enquiry form",
      "Your engagements and fees, ready to quote",
      "Deposits and balances tracked per engagement",
      "One inbox for enquiries, with WhatsApp and email",
    ],
    questions: ["What are you booked for?", "What do you charge?", "Where do people reach you?"],
  },
  {
    slug: "musicians-freelancers",
    tags: ["Musicians", "DJs and MCs", "Freelancers", "Gigs and projects", "Deposits", "Conversations"],
    name: "Musicians and freelancers",
    signupType: "Musicians and freelancers",
    headline: "Know what you are booked for, and get paid for it.",
    summary: "For musicians, DJs and freelancers who take gigs and projects from people who message them.",
    journey: ["Enquiry", "Quote", "Deposit", "Booked", "Gig or delivery", "Balance", "Review"],
    setUp: [
      "A diary of every gig and project, as a calendar and a pipeline",
      "A website with an enquiry form",
      "Your services and rates, ready to quote",
      "Deposits and balances tracked per booking",
      "One inbox for enquiries, with WhatsApp and email",
    ],
    questions: ["What do you do?", "What are your rates?", "Where do people reach you?"],
  },
  {
    slug: "hotels-and-stays",
    soon: true,
    tags: ["Hotels", "Guest houses", "Lodges", "Short-term rentals", "Rooms", "Reservations", "Housekeeping", "Front desk"],
    name: "Hotels and stays",
    signupType: "Hotels and stays",
    headline: "Fill your rooms and know who is arriving.",
    summary: "For hotels, guest houses, lodges and short-term rentals that take reservations and look after guests.",
    journey: ["Enquiry", "Reservation", "Deposit", "Check-in", "Stay", "Check-out", "Review"],
    setUp: [
      "Your rooms, room types and nightly rates",
      "A reservation chart and a front desk screen for today",
      "Housekeeping, with each room's status",
      "A bill for each guest, with deposits taken off",
      "A page where guests can book direct",
    ],
    questions: ["What kind of place is it?", "How many rooms?", "What do your rooms cost?"],
  },
  {
    slug: "food-and-drink",
    tags: ["Restaurants","Cafes","Bars","Takeaway","Orders","Kitchen","Stock"],
    name: "Food and drink",
    signupType: "Food and drink",
    headline: "Keep orders, kitchen and cash in step.",
    summary: "For restaurants, cafes, bars and takeaways that serve at tables or over the counter.",
    journey: ["Order", "Kitchen", "Serve", "Bill", "Payment", "Stock", "Day close"],
    setUp: [
      "Your tables and menu",
      "A kitchen screen that receives each order",
      "Bills with tax shown line by line",
      "Cash, card and Mobile Money at the till",
      "Ingredient stock and a daily close",
    ],
    questions: ["Table service or counter?", "How many tables?", "What is on your menu?"],
  },
];

export const laterTemplates = ["Catering", "Cakes and pastry", "Venues"];

export const capabilities = [
  { icon: Globe, title: "A website of your own", copy: "Show your work, your menu or your packages, and let people reach you from one address." },
  { icon: Inbox, title: "Every enquiry in one place", copy: "See who asked, what they want and what happens next, so nobody is left waiting." },
  { icon: Receipt, title: "Quotes and invoices", copy: "Send a clear quote, turn it into an invoice and see what is still owed." },
  { icon: CreditCard, title: "Mobile Money and cards", copy: "Take deposits and payments through your own Paystack account, in cedis." },
  { icon: Calendar, title: "Bookings and reminders", copy: "Keep the diary straight and remind clients before the day." },
  { icon: ChefHat, title: "Orders and kitchen", copy: "Table orders go to the kitchen screen and come back as a bill." },
  { icon: Package, title: "Stock and purchasing", copy: "Know what you have, what you used and what to buy." },
  { icon: Users, title: "Your team, with limits", copy: "Give each person access to their own work and nothing more." },
  { icon: LayoutGrid, title: "One set of books", copy: "Sales, expenses and tax records that agree with each other." },
];

export const faqs = [
  ["Do I need to be technical?", "No. You pick a template and answer a few questions about your business. We set up the rest."],
  ["My business is not listed yet.", "Check the tags on each template. If your work takes bookings, serves food and drink, or is you as a brand, one of them fits. If nothing does, tell us, and we will add it."],
  ["Do I have to use the website?", "No. The website is optional. The rest of your workspace works without it."],
  ["Where does my customers' money go?", "To your own Paystack account. What you pay for Makarios is billed separately."],
];
