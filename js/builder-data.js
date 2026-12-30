/* ==========================================================================
   Form Builder Data: ALL 33 Basic Elements, Payments, Widgets, Industries, Themes
   Exact match to the user's 3 uploaded Form Builder screenshots
   ========================================================================== */

window.FBData = {
  // Exact order & section groupings from uploaded Screenshot 3
  basicElements: [
    { type: "heading", label: "Heading", section: "top", icon: "H" },
    { type: "fullname", label: "Full Name", section: "top", icon: "user" },
    { type: "email", label: "Email", section: "top", icon: "mail" },
    { type: "address", label: "Address", section: "top", icon: "pin" },
    { type: "phone", label: "Phone", section: "top", icon: "phone" },
    { type: "datepicker", label: "Date Picker", section: "top", icon: "calendar" },
    { type: "appointment", label: "Appointment", section: "top", icon: "appt" },
    { type: "signature", label: "Signature", section: "top", icon: "sign" },
    { type: "fillblank", label: "Fill in the Blank", section: "top", icon: "blank" },
    { type: "productlist", label: "Product List", section: "top", icon: "cart" },

    { type: "shorttext", label: "Short Text", section: "BASIC ELEMENTS", icon: "shorttext" },
    { type: "longtext", label: "Long Text", section: "BASIC ELEMENTS", icon: "longtext" },
    { type: "paragraph", label: "Paragraph", section: "BASIC ELEMENTS", icon: "aa" },
    { type: "dropdown", label: "Dropdown", section: "BASIC ELEMENTS", icon: "dropdown" },
    { type: "singlechoice", label: "Single Choice", section: "BASIC ELEMENTS", icon: "radio" },
    { type: "multiplechoice", label: "Multiple Choice", section: "BASIC ELEMENTS", icon: "checkbox" },
    { type: "checklist", label: "Checklist", section: "BASIC ELEMENTS", icon: "checklist", isNew: true },
    { type: "number", label: "Number", section: "BASIC ELEMENTS", icon: "number" },
    { type: "image", label: "Image", section: "BASIC ELEMENTS", icon: "image" },
    { type: "fileupload", label: "File Upload", section: "BASIC ELEMENTS", icon: "upload" },
    { type: "time", label: "Time", section: "BASIC ELEMENTS", icon: "clock" },
    { type: "captcha", label: "Captcha", section: "BASIC ELEMENTS", icon: "captcha" },
    { type: "spinner", label: "Spinner", section: "BASIC ELEMENTS", icon: "spinner" },
    { type: "submit", label: "Submit", section: "BASIC ELEMENTS", icon: "submit" },

    { type: "inputtable", label: "Input Table", section: "SURVEY ELEMENTS", icon: "table" },
    { type: "starrating", label: "Star Rating", section: "SURVEY ELEMENTS", icon: "star" },
    { type: "scalerating", label: "Scale Rating", section: "SURVEY ELEMENTS", icon: "scale" },

    { type: "divider", label: "Divider", section: "PAGE ELEMENTS", icon: "divider" },
    { type: "collapse", label: "Section Collapse", section: "PAGE ELEMENTS", icon: "collapse" },
    { type: "pagebreak", label: "Page Break", section: "PAGE ELEMENTS", icon: "pagebreak" },

    { type: "donation", label: "Donation", section: "PAYMENT ELEMENTS", icon: "donation" },
    { type: "subscription", label: "Subscription", section: "PAYMENT ELEMENTS", icon: "subscription" },
    { type: "customamount", label: "Custom Amount", section: "PAYMENT ELEMENTS", icon: "coins" }
  ],

  paymentGateways: [
    { type: "pay_stripe", label: "Stripe", desc: "Credit/Debit cards & Apple Pay", color: "#635bff", img: "assets/img/integrations/stripe.svg" },
    { type: "pay_paypal", label: "PayPal", desc: "PayPal checkout & Pay Later", color: "#003087", img: "assets/img/integrations/paypal.svg" },
    { type: "pay_square", label: "Square", desc: "In-person & online payments", color: "#000000", img: "assets/img/integrations/square.svg" },
    { type: "donation", label: "Donation Box", desc: "Accept preset or custom donations", color: "#ff6100" },
    { type: "subscription", label: "Recurring Subscription", desc: "Weekly, monthly, or annual billing", color: "#007862" },
    { type: "customamount", label: "User Defined Amount", desc: "Let payers enter any amount", color: "#7923dd" }
  ],

  widgets: [
    { type: "w_calc", label: "Form Calculation", desc: "Perform live numeric calculations" },
    { type: "w_terms", label: "Terms & Conditions", desc: "Checkbox with legal terms link" },
    { type: "w_progress", label: "Progress Bar", desc: "Show completion status" },
    { type: "w_photo", label: "Take Photo", desc: "Capture images from webcam" },
    { type: "w_configlist", label: "Configurable List", desc: "Dynamic add-more rows" },
    { type: "w_geo", label: "Geolocation", desc: "Pin address on interactive map" },
    { type: "w_youtube", label: "YouTube Embed", desc: "Embed a video inside your form" },
    { type: "w_date_res", label: "Date Reservation", desc: "Block already-booked dates" }
  ],

  industries: [
    "Event Organization",
    "Education",
    "Healthcare & Medical",
    "Technology & Software",
    "Marketing & Agency",
    "E-Commerce & Retail",
    "Finance & Accounting",
    "Legal Services",
    "Real Estate",
    "Non-Profit & Charity",
    "Hospitality & Travel",
    "Human Resources",
    "Construction & Engineering",
    "Other"
  ],

  themes: [
    { id: "default", name: "Default White", canvas: "#f3f3fe", card: "#ffffff", accent: "#0a1551", preview: "linear-gradient(135deg,#f3f3fe 50%,#fff 50%)" },
    { id: "pastel", name: "Pastel Glow", canvas: "linear-gradient(135deg,#efe8ff 0%,#fff4e6 100%)", card: "#ffffff", accent: "#7923dd", preview: "linear-gradient(135deg,#d8b4fe,#fed7aa)" },
    { id: "navy", name: "Corporate Navy", canvas: "#0f1c52", card: "#ffffff", accent: "#0a1551", preview: "linear-gradient(135deg,#0a1551,#1e3a8a)" },
    { id: "emerald", name: "Emerald Fresh", canvas: "#ecfdf5", card: "#ffffff", accent: "#047857", preview: "linear-gradient(135deg,#a7f3d0,#047857)" },
    { id: "sunset", name: "Warm Sunset", canvas: "linear-gradient(135deg,#fff1eb 0%,#ffe4d6 100%)", card: "#ffffff", accent: "#c2410c", preview: "linear-gradient(135deg,#ffba42,#ff6100)" },
    { id: "slate", name: "Modern Slate", canvas: "#e2e8f0", card: "#f8fafc", accent: "#1e293b", preview: "linear-gradient(135deg,#cbd5e1,#334155)" }
  ],

  // Initial default form matching Screenshot 2 (File Upload, Heading, Phone Number, Time)
  defaultFields: [
    { id: "f_upload_1", type: "fileupload", label: "File Upload", sublabel: "Drag and drop files here", required: false },
    { id: "f_heading_1", type: "heading", label: "Heading", sublabel: "", required: false },
    { id: "f_phone_1", type: "phone", label: "Phone Number", sublabel: "Please enter a valid phone number.", required: false },
    { id: "f_time_1", type: "time", label: "Time", sublabel: "Hour Minutes", required: false }
  ],

  // Crisp inline SVG icon library for all Form Elements
  icons: {
    H: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 4h3v6.5h8V4h3v16h-3v-6.5H8V20H5V4Z"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5Z"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Zm2 1 7 5 7-5H5Z"/></svg>`,
    pin: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"/></svg>`,
    phone: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.4 11.4 0 0 0 .57 3.6 1 1 0 0 1-.25 1L6.6 10.8Z"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V2Zm-2 8v10h14V10H5Z"/></svg>`,
    appt: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V2Zm3.6 14.5-2.6-2.6 1.4-1.4 1.2 1.2 3.8-3.8 1.4 1.4-5.2 5.2Z"/></svg>`,
    sign: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 18c3-4 5 2 8-3s4 4 10 0"/><path d="m14 5 5 5-8 8H6v-5l8-8Z"/></svg>`,
    blank: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h6M14 8h6M4 16h10M17 16h3"/></svg>`,
    cart: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM4 3H2v2h2l3.6 7.6-1.35 2.45A2 2 0 0 0 8 18h12v-2H8l1.1-2h7.45a2 2 0 0 0 1.75-1.03L21 6H6.2L5.27 4A1 1 0 0 0 4 3Z"/></svg>`,
    shorttext: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h6"/></svg>`,
    longtext: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/></svg>`,
    aa: `<svg viewBox="0 0 24 24" fill="currentColor"><text x="3" y="17" font-size="13" font-weight="700">Aa</text></svg>`,
    dropdown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="m8 11 4 4 4-4"/></svg>`,
    radio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>`,
    checkbox: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm5 13 7-7-1.4-1.4L10 13.2 7.4 10.6 6 12l4 4Z"/></svg>`,
    checklist: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 6h10M10 12h10M10 18h10M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17"/></svg>`,
    number: `<svg viewBox="0 0 24 24" fill="currentColor"><text x="6" y="17" font-size="14" font-weight="700">#</text></svg>`,
    image: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2 12h12l-3.8-5-2.7 3.5L9.5 12 6 16Z"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.99 5.99 0 0 0 0 14c0 3.31 2.69 6 6 6h13a5 5 0 0 0 .35-9.96ZM14 13v4h-4v-4H7l5-5 5 5h-3Z"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    captcha: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 4 6v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>`,
    spinner: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 7v10M16 7v10M5 10l3-3 3 3M13 14l3 3 3-3"/></svg>`,
    submit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="18" height="10" rx="5"/><path d="M8 12h8"/></svg>`,
    table: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 9v11M15 9v11"/></svg>`,
    star: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1L12 2Z"/></svg>`,
    scale: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="12" width="3" height="8" rx="1"/><rect x="8.5" y="9" width="3" height="11" rx="1"/><rect x="14" y="6" width="3" height="14" rx="1"/><rect x="19" y="10" width="2" height="10" rx="1"/></svg>`,
    divider: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 12h18"/></svg>`,
    collapse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 18h16M12 9v6M9 12h6"/></svg>`,
    pagebreak: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9h18M3 15h18M6 12h2M11 12h2M16 12h2"/></svg>`,
    donation: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7-4.5-7-9.5a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11.5c0 5-7 9.5-7 9.5Z"/></svg>`,
    subscription: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16M3 12a9 9 0 0 1 15.4-6.4L21 8"/><path d="M12 8v8M9.5 10.5c0-1 1-1.5 2.5-1.5s2.5.5 2.5 1.5-1 1.5-2.5 1.5-2.5.5-2.5 1.5 1 1.5 2.5 1.5 2.5-.5 2.5-1.5"/></svg>`,
    coins: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="12" r="5"/><path d="M15 7a5 5 0 0 1 0 10"/></svg>`
  }
};
