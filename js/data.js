/* ==========================================================================
   Chennai Techs Form Workspace Data
   ========================================================================== */

window.JFData = {
  // Empty-State Starting-Point Products
  products: [
    {
      id: "form",
      name: "Forms",
      shortName: "Form",
      desc: "Collect responses",
      color: "#1d4ed8",
      labelColor: "#0f3278",
      modalTitle: "Describe your form",
      modalSubtitle: "Collect the information you need with a custom form",
      placeholder: "Create an RSVP form for an event",
      prompts: [
        {
          label: "Job Application Form",
          value: 'Create a Job Application Form. Require name, email, position, and relevant experience. Make résumé optional. Include a data-use note and required accuracy acknowledgment. Label the button "Submit Application".'
        },
        {
          label: "Feedback Form",
          value: 'Create an anonymous Feedback Form about a recent product or service experience. Require one satisfaction question: Very dissatisfied, Dissatisfied, Neutral, Satisfied, Very satisfied. Add one optional text question: "What worked well or could we improve?" Label the button "Send Feedback".'
        },
        {
          label: "Order Form",
          value: 'Create an Order Form requiring full name, email, and more than one product. Use the native Product List with owner-set prices, product options, whole-number quantities, and an automatic total. Label the button "Place Order".'
        }
      ],
      sampleFields: ["Full Name", "Email Address", "Phone Number", "Message / Details"]
    },
    {
      id: "sign",
      name: "Sign",
      shortName: "Sign Document",
      desc: "Collect e-signatures",
      color: "#059669",
      labelColor: "#047857",
      modalTitle: "Describe your sign document",
      modalSubtitle: "Create a legally binding document ready for e-signatures",
      placeholder: "Create an NDA agreement between two companies",
      prompts: [
        { label: "Non-Disclosure Agreement", value: "Create a mutual Non-Disclosure Agreement with party names, effective date, confidentiality term, and two signature blocks." },
        { label: "Freelance Contract", value: "Create a freelance services contract with scope of work, payment schedule, deliverables, and client/contractor signatures." },
        { label: "Liability Waiver", value: "Create an event liability waiver form with participant info, emergency contact, acknowledgment checkbox, and signature." }
      ],
      sampleFields: ["Document Title", "Recipient Full Name", "Recipient Email", "Signature Date"]
    },
    {
      id: "workflow",
      name: "Workflows",
      shortName: "Workflow",
      desc: "Automate your processes",
      color: "#0e7490",
      labelColor: "#155e75",
      modalTitle: "Describe your workflow",
      modalSubtitle: "Automate multi-step approvals, alerts, and handoffs",
      placeholder: "Create an employee leave request approval workflow",
      prompts: [
        { label: "Leave Request Approval", value: "Build a leave request workflow that routes submissions to a manager for approval, notifies HR, and emails the employee." },
        { label: "Purchase Order Flow", value: "Build a purchase order approval workflow with conditional branching based on budget threshold ($1,000+ goes to Finance VP)." },
        { label: "Content Review Pipeline", value: "Build a content publishing approval workflow from writer submission to editor review and final sign-off." }
      ],
      sampleFields: ["Trigger Form", "First Approver Email", "Approval Condition", "Notification Subject"]
    }
  ],

  // Extra product types available via App Switcher & + CREATE picker
  extraProducts: [
    { id: "table", name: "Tables", shortName: "Table", desc: "Organize & manage data", color: "#0075e3", labelColor: "#005eb8" },
    { id: "board", name: "Boards", shortName: "Board", desc: "Track tasks visually", color: "#00829c", labelColor: "#006275" },
    { id: "report", name: "Reports", shortName: "Report", desc: "Visualize response data", color: "#f59e0b", labelColor: "#b45309" }
  ],

  // Header App Switcher Destinations (exact match to live site)
  appSwitcher: [
    { id: "all", label: "My Workspace", filter: null, hash: "#/workspace", badgeColor: "#0a1551", icon: null },
    { id: "form", label: "My Forms", filter: "form", hash: "#/forms", img: "assets/img/products/form-builder.svg" },
    { id: "workflow", label: "My Workflows", filter: "workflow", hash: "#/workflows", img: "assets/img/products/approvals.svg" },
    { id: "table", label: "My Tables", filter: "table", hash: "#/tables", img: "assets/img/products/tables.svg" },
    { id: "sign", label: "My Sign Documents", filter: "sign", hash: "#/sign", img: "assets/img/products/sign.svg" },
    { id: "board", label: "My Boards", filter: "board", hash: "#/boards", img: "assets/img/products/boards.svg" },
    { id: "report", label: "My Reports", filter: "report", hash: "#/reports", img: "assets/img/products/report-builder.svg" }
  ],

  // Modal 5 Bottom Creation Cards
  creationOptions: [
    { id: "scratch", title: "Start from scratch", sub: "A blank slate is all you need", img: null, blank: true },
    { id: "import", title: "Import form", sub: "Convert an existing form in seconds", img: "assets/img/modal/import-form.svg" },
    { id: "pdf", title: "Document to form", sub: "Convert your PDF to an online form", img: "assets/img/modal/document-to-form.svg" },
    { id: "sign", title: "Collect signatures", sub: "Request signatures with forms", img: "assets/img/modal/collect-signatures.svg" },
    { id: "template", title: "Use template", sub: "Choose from a ready-made form", img: "assets/img/modal/use-template.svg" }
  ],

  // Mega-Menu: Templates (10 items with exact local PNGs)
  templatesMenu: [
    { name: "Form Templates", desc: "Surveys, registrations, orders, and applications", img: "assets/img/templates/form.png", type: "form" },
    { name: "Card Form Templates", desc: "Quizzes, feedback, and signups, one question at a time", img: "assets/img/templates/card-form.png", type: "form" },
    { name: "Sign Templates", desc: "NDAs, leases, waivers, and employment offers", img: "assets/img/templates/sign.png", type: "sign" },
    { name: "Workflow Templates", desc: "Leave requests, purchase orders, content approvals", img: "assets/img/templates/workflow.png", type: "workflow" },
    { name: "Board Templates", desc: "Sprint planning, content calendars, hiring pipelines", img: "assets/img/templates/board.png", type: "board" },
    { name: "PDF Templates", desc: "Invoices, certificates, contracts, and receipts", img: "assets/img/templates/pdf.png", type: "sign" },
    { name: "Table Templates", desc: "Trackers, inventories, schedules, and contact lists", img: "assets/img/templates/table.png", type: "table" }
  ],

  // Mega-Menu: Integrations (20 items)
  integrationCats: ["Featured Integrations", "CRM", "Storage", "Payment", "Email", "Automations"],
  integrationsMenu: [
    { name: "Microsoft Excel", desc: "Sync form submissions to Microsoft Excel automatically", img: "assets/img/integrations/microsoft-excel.svg", cat: "Storage" },
    { name: "Microsoft Teams", desc: "Sync form submissions to Teams channels or teammates", img: "assets/img/integrations/microsoft-teams.svg", cat: "Automations" },
    { name: "Square", desc: "Collect Square payments directly through your forms", img: "assets/img/integrations/square.svg", cat: "Payment" },
    { name: "PayPal", desc: "Securely collect online payments for your business", img: "assets/img/integrations/paypal.svg", cat: "Payment" },
    { name: "Slack", desc: "Sync form submissions to Slack channels or teammates", img: "assets/img/integrations/slack.svg", cat: "Automations" },
    { name: "Google Sheets", desc: "Instantly populate your spreadsheets with form data", img: "assets/img/integrations/google-sheets.svg", cat: "Storage" },
    { name: "Mailchimp", desc: "Add and update contacts in your email lists", img: "assets/img/integrations/mailchimp.svg", cat: "Email" },
    { name: "Google Calendar", desc: "Automatically add new events to your calendar", img: "assets/img/integrations/google-calendar.svg", cat: "Automations" },
    { name: "Salesforce", desc: "Send new leads, contacts, or accounts to your CRM", img: "assets/img/integrations/salesforce.svg", cat: "CRM" },
    { name: "Canva", desc: "Add forms to your Canva designs", img: "assets/img/integrations/canva.svg", cat: "Automations" },
    { name: "Zapier", desc: "Sync Chennai Techs Form submissions to 3000+ platforms", img: "assets/img/integrations/zapier.svg", cat: "Automations" },
    { name: "HubSpot", desc: "Send new contacts to your CRM and create deals", img: "assets/img/integrations/hubspot.svg", cat: "CRM" },
    { name: "Stripe", desc: "Accept payments and donations online", img: "assets/img/integrations/stripe.svg", cat: "Payment" },
    { name: "Dropbox", desc: "Send uploaded files to your cloud storage", img: "assets/img/integrations/dropbox.svg", cat: "Storage" },
    { name: "Google Drive", desc: "Sync file uploads and submissions to Google Drive", img: "assets/img/integrations/google-drive.svg", cat: "Storage" },
    { name: "WhatsApp Business", desc: "Send form submission notifications to WhatsApp", img: "assets/img/integrations/whatsapp-business.svg", cat: "Email" },
    { name: "OneDrive", desc: "Sync file uploads and submission PDFs to OneDrive", img: "assets/img/integrations/onedrive.svg", cat: "Storage" },
    { name: "monday.com", desc: "Add new items and updates on project boards", img: "assets/img/integrations/monday.svg", cat: "CRM" }
  ],
  platforms: [
    { name: "Canva", img: "assets/img/platforms/canva.svg" },
    { name: "WordPress", img: "assets/img/platforms/wordpress.svg" }
  ],

  // Mega-Menu: Products (core workspace modules)
  productsMenu: [
    { name: "Form Builder", desc: "Create powerful forms with drag-and-drop builder", img: "assets/img/products/form-builder.svg", create: "form" },
    { name: "Sign", desc: "Create, share, and e-sign documents in minutes", img: "assets/img/products/sign.svg", create: "sign" },
    { name: "Workflows", desc: "Automate tasks, streamline approvals, track progress", img: "assets/img/products/approvals.svg", create: "workflow" },
    { name: "Boards", desc: "Convert form responses into tasks for your team", img: "assets/img/products/boards.svg", create: "board" },
    { name: "PDF Editor", desc: "Create polished PDFs from form submissions", img: "assets/img/products/pdf-editor.svg", create: "sign" },
    { name: "Tables", desc: "Collect, organize, and manage data in one workspace", img: "assets/img/products/tables.svg", create: "table" },
    { name: "Smart PDF Forms", desc: "Turn your PDF forms into fillable online forms", img: "assets/img/products/smart-pdf-forms.svg", create: "form" },
    { name: "Report Builder", desc: "Convert responses into visual reports and charts", img: "assets/img/products/report-builder.svg", create: "report" },
    { name: "Inbox", desc: "Manage submissions and conversations in one place", img: "assets/img/products/inbox.svg", create: "form" }
  ],
  aiProductsMenu: [
    { name: "AI Form Builder", img: "assets/img/products/ai-form-builder.svg", create: "form" },
    { name: "AI Data Assistant", img: "assets/img/products/ai-data.svg", create: "form" }
  ],
  featuresMenu: [
    "Team Workspaces", "Prefill Forms", "Encrypted Forms",
    "Secure Forms", "Assign Forms", "Form Notifications", "Online Payments"
  ],

  // Ready-to-use Template Gallery items (instantiatable inside Workspace!)
  templateGallery: [
    { id: "tpl-rsvp", title: "Event RSVP Form", type: "form", desc: "Collect guest attendance, meal preferences, and plus-one counts.", img: "assets/img/templates/form.png", fields: ["Full Name", "Email", "Attending?", "Meal Preference", "Dietary Notes"] },
    { id: "tpl-job", title: "Job Application Form", type: "form", desc: "Screen candidates with résumé upload and experience fields.", img: "assets/img/templates/card-form.png", fields: ["Full Name", "Email", "Position Applied", "LinkedIn URL", "Years of Experience"] },
    { id: "tpl-feedback", title: "Customer Feedback Survey", type: "form", desc: "Measure CSAT and gather actionable product feedback.", img: "assets/img/templates/form.png", fields: ["Overall Satisfaction", "What worked well?", "What can we improve?", "Email (Optional)"] },
    { id: "tpl-nda", title: "Mutual NDA Agreement", type: "sign", desc: "Standard non-disclosure agreement with dual e-signature blocks.", img: "assets/img/templates/sign.png", fields: ["Disclosing Party", "Receiving Party", "Effective Date", "Term Length"] },
    { id: "tpl-leave", title: "Leave Request Workflow", type: "workflow", desc: "Automated manager approval & HR notification pipeline.", img: "assets/img/templates/workflow.png", fields: ["Employee Name", "Leave Dates", "Approver Email"] },
    { id: "tpl-sprint", title: "Sprint Planning Board", type: "board", desc: "Kanban task tracker synced with incoming form submissions.", img: "assets/img/templates/board.png", fields: ["Sprint Name", "Columns", "Team Owner"] },
    { id: "tpl-inventory", title: "Asset Inventory Table", type: "table", desc: "Spreadsheet-database view for equipment & stock tracking.", img: "assets/img/templates/table.png", fields: ["Item SKU", "Category", "Quantity", "Location"] }
  ],

  // Pricing Plans
  pricingPlans: [
    { name: "Starter", monthly: 0, annual: 0, desc: "For individuals getting started", features: ["5 Forms", "100 Monthly Submissions", "100 MB Available Space", "1,000 Monthly Form Views", "10 Signed Documents"] },
    { name: "Bronze", monthly: 39, annual: 24, desc: "For growing teams & projects", features: ["25 Forms", "1,000 Monthly Submissions", "1 GB Available Space", "10,000 Monthly Form Views", "100 Signed Documents"] },
    { name: "Silver", monthly: 49, annual: 29, popular: true, desc: "Best value with EOY discount", features: ["50 Forms", "2,500 Monthly Submissions", "10 GB Available Space", "100,000 Monthly Form Views", "250 Signed Documents"] },
    { name: "Gold", monthly: 129, annual: 64, desc: "Full power & HIPAA option", features: ["100 Forms", "10,000 Monthly Submissions", "100 GB Available Space", "1,000,000 Monthly Form Views", "1,000 Signed Documents"] }
  ],

  labelColors: ["#1d4ed8", "#0f3278", "#059669", "#4338ca", "#0e7490", "#0284c7", "#334155", "#60a5fa"]
};
