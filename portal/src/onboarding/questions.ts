/**
 * The setup questionnaire, shared by the server (validation) and the screens.
 * Change the wording and options here.
 */
export type Question = {
  id: string;
  label: string;
  type: "single" | "multi" | "number" | "text" | "priceList";
  options?: string[];
  hint?: string;
  optional?: boolean;
};
export type Step = { title: string; questions: Question[] };
export type PriceRow = { name: string; price: number };

const payments: Question = { id: "payments", label: "How do customers pay you?", type: "multi", options: ["Mobile money", "Cash", "Bank transfer", "Card"] };

const website: Step = {
  title: "Your website",
  questions: [
    { id: "website", label: "Do you want a website?", type: "single", options: ["Yes, from a template", "I already have one", "Not now"] },
    { id: "about", label: "Describe your business in a sentence or two", type: "text", optional: true, hint: "We use this as a starting point for your website." },
    { id: "domain", label: "Do you own a domain name?", type: "text", optional: true, hint: "For example amastudio.com. Leave blank if not." },
  ],
};

const templates: Record<string, Step[]> = {
  "Creative services": [
    { title: "Your work", questions: [
      { id: "craft", label: "What do you do?", type: "multi", options: ["Photography", "Videography", "Design", "Makeup and beauty", "Decoration", "Event planning", "Other"] },
      { id: "studio", label: "Where do you work?", type: "single", options: ["In my studio", "At the client's location", "Both"] },
    ] },
    { title: "Packages and deposits", questions: [
      { id: "packages", label: "Your packages and prices", type: "priceList", hint: "Add a few. You can change them later.", optional: true },
      { id: "deposit", label: "What deposit do you take to confirm a booking?", type: "single", options: ["None", "30%", "50%", "Full payment"] },
    ] },
    { title: "Payment and delivery", questions: [
      payments,
      { id: "delivery", label: "How do clients receive their work?", type: "multi", options: ["Online gallery", "Prints", "USB drive", "Messaging apps"] },
    ] },
  ],
  "Personal brand": [
    { title: "Who you are", questions: [
      { id: "role", label: "What best describes you?", type: "single", options: ["Speaker", "Pastor or minister", "Author or coach", "Public figure or influencer", "Other"] },
      { id: "booked", label: "What are you booked for?", type: "multi", options: ["Conferences", "Church services and crusades", "Corporate events", "Weddings and private events", "Media appearances", "Workshops and trainings"] },
    ] },
    { title: "Fees and deposits", questions: [
      { id: "fees", label: "Your engagements and fees", type: "priceList", hint: "For example a keynote or a half-day workshop. Add a few. You can change them later.", optional: true },
      { id: "deposit", label: "What deposit do you take to confirm an engagement?", type: "single", options: ["None", "30%", "50%", "Full payment"] },
      { id: "team", label: "Who handles your diary?", type: "single", options: ["Just me", "A manager or assistant"] },
    ] },
    { title: "Payment and conversations", questions: [
      payments,
      { id: "channels", label: "Where do people reach you?", type: "multi", options: ["WhatsApp", "Email", "Instagram", "Facebook Messenger", "Phone calls"] },
      { id: "whatsapp", label: "Do you have a WhatsApp Business account?", type: "single", options: ["Yes", "No", "Not sure"] },
    ] },
  ],
  "Musicians and freelancers": [
    { title: "What you do", questions: [
      { id: "craft", label: "What do you do?", type: "multi", options: ["Musician or band", "DJ or MC", "Videographer", "Designer", "Writer or editor", "Developer", "Consultant", "Other"] },
      { id: "work", label: "What kind of work do you take?", type: "multi", options: ["Gigs and shows", "Studio sessions", "Corporate events", "Weddings and private events", "Projects", "Retainers"] },
    ] },
    { title: "Rates and deposits", questions: [
      { id: "services", label: "Your services and rates", type: "priceList", hint: "For example a two-hour set or a logo design. Add a few. You can change them later.", optional: true },
      { id: "deposit", label: "What deposit do you take to confirm a booking?", type: "single", options: ["None", "30%", "50%", "Full payment"] },
    ] },
    { title: "Payment and conversations", questions: [
      payments,
      { id: "channels", label: "Where do people reach you?", type: "multi", options: ["WhatsApp", "Email", "Instagram", "Facebook Messenger", "Phone calls"] },
      { id: "whatsapp", label: "Do you have a WhatsApp Business account?", type: "single", options: ["Yes", "No", "Not sure"] },
    ] },
  ],
  "Hotels and stays": [
    { title: "Your property", questions: [
      { id: "kind", label: "What kind of place is it?", type: "single", options: ["Hotel", "Guest house", "Lodge or resort", "Short-term rental"] },
      { id: "address", label: "Street address", type: "text", hint: "Shown to guests on your booking page.", optional: true },
      { id: "rooms", label: "How many rooms or units do you have?", type: "number" },
      { id: "roomTypes", label: "Your room types and nightly rates", type: "priceList", hint: "For example a standard double or a family suite. Add a few. You can change them later.", optional: true },
    ] },
    { title: "Guests and payment", questions: [
      { id: "booking", label: "How do guests book?", type: "multi", options: ["Phone and WhatsApp", "Walk-in", "Our own website", "Booking sites"] },
      { id: "deposit", label: "What deposit do you take to confirm a stay?", type: "single", options: ["None", "30%", "50%", "Full payment"] },
      { id: "securityDeposit", label: "Refundable security deposit per booking, in cedis", type: "number", hint: "Held against damage and handed back at check-out. Enter 0 for none." },
      payments,
    ] },
    { title: "Services", questions: [
      { id: "food", label: "Do you serve food to guests?", type: "single", options: ["A restaurant or bar", "Breakfast only", "No"] },
      { id: "housekeeping", label: "Do you want to track cleaning and room status?", type: "single", options: ["Yes", "Not yet"] },
    ] },
  ],
  "Food and drink": [
    { title: "Your service", questions: [
      { id: "service", label: "How do you serve customers?", type: "multi", options: ["Table service", "Counter and takeaway", "Delivery"] },
      { id: "tables", label: "How many tables do you have?", type: "number", hint: "Enter 0 if you have none." },
    ] },
    { title: "Your menu", questions: [
      { id: "menu", label: "Some of your dishes and drinks, with prices", type: "priceList", hint: "Add a few. We can load the full menu with you.", optional: true },
      { id: "kitchen", label: "How should orders reach the kitchen?", type: "single", options: ["Kitchen screen", "Printed tickets", "Staff call them out"] },
    ] },
    { title: "Payment and stock", questions: [
      payments,
      { id: "stock", label: "Do you want to track ingredients and stock?", type: "single", options: ["Yes", "Not yet"] },
    ] },
  ],
};

/** The steps a business answers. The website plan has no business tools, so it only covers the website. */
export function stepsFor(type: string, planId: string): Step[] {
  return planId === "website" ? [website] : [...(templates[type] || []), website];
}

export const isAnswered = (value: unknown) => (Array.isArray(value) ? value.length > 0 : value !== undefined && value !== "");

/** Returns the tidied value, "" or [] when cleared, or undefined when the value is not acceptable. */
export function cleanAnswer(question: Question, value: unknown): unknown {
  const text = (v: unknown, max: number) => (typeof v === "string" && v.trim().length <= max ? v.trim() : undefined);
  switch (question.type) {
    case "single":
      return value === "" || question.options!.includes(value as string) ? value : undefined;
    case "multi":
      return Array.isArray(value) && value.every(v => question.options!.includes(v)) ? [...new Set(value)] : undefined;
    case "number":
      return value === "" || (Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 500) ? value : undefined;
    case "text":
      return text(value, 500);
    case "priceList": {
      if (!Array.isArray(value) || value.length > 50) return undefined;
      const rows = value.filter(r => r?.name || r?.price).map(r => ({ name: text(r.name, 80), price: Number(r.price) }));
      return rows.every(r => r.name && r.price > 0 && r.price <= 1_000_000) ? rows : undefined;
    }
  }
}
