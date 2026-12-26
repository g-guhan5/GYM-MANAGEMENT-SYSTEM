export const GYM_CONFIG = {
  GYM_NAME: 'SARO FITNESS CENTER',
  SHORT_NAME: 'SARO GYM',
  TAGLINE: 'Strength • Discipline • Transformation',
  ADDRESS: import.meta.env.VITE_GYM_ADDRESS || '123 Main Road, Chennai, Tamil Nadu - 600001',
  PHONE: import.meta.env.VITE_GYM_PHONE || '+91 98765 43210',
  UPI_ID: import.meta.env.VITE_GYM_UPI_ID || 'sarofitness@okaxis',
  OWNER_PIN: import.meta.env.VITE_OWNER_PIN || '1234',
  CURRENCY: '₹',
  TERMS: [
    'Membership fees are non-refundable and non-transferable.',
    'Please carry a clean towel and indoor gym shoes.',
    'Follow equipment safety guidelines and rack weights after use.',
    'Renewal before expiry date keeps your Member ID active without interruption.',
  ],
};

export const WHATSAPP_TEMPLATES = {
  friendly: {
    id: 'friendly',
    label: 'Friendly Reminder',
    buildMessage: ({ Name, Plan_Name, Amount, Expiry_Date }) =>
      `Hi ${Name}! 👋 Hope your workouts at *${GYM_CONFIG.GYM_NAME}* are going great!\n\nJust a friendly reminder that your *${Plan_Name}* plan (₹${Amount}) is expiring on *${Expiry_Date}*.\n\nRenew at the desk or via UPI anytime to keep your streak going! 💪`,
  },
  expiringToday: {
    id: 'expiringToday',
    label: 'Expiring Today',
    buildMessage: ({ Name, Plan_Name, Amount, Expiry_Date }) =>
      `Hi ${Name}, your *${Plan_Name}* membership at *${GYM_CONFIG.GYM_NAME}* expires *today (${Expiry_Date})*! ⏳\n\nRenewal Amount: *₹${Amount}*\nLet us know if you'd like to renew today so your gym access stays uninterrupted. 🏋️`,
  },
  overdue: {
    id: 'overdue',
    label: 'Overdue Follow-up',
    buildMessage: ({ Name, Plan_Name, Amount, Expiry_Date }) =>
      `Hi ${Name}, we miss seeing you at *${GYM_CONFIG.GYM_NAME}*! 🔔\n\nYour *${Plan_Name}* plan expired on *${Expiry_Date}* (Renewal: ₹${Amount}).\n\nDrop by the front desk or reply here to reactivate your membership!`,
  },
};

export const DEFAULT_PLANS = [
  {
    Plan_Name: 'Monthly',
    Duration_Days: 30,
    Price: 1000,
    Description: 'Full gym access for 30 days',
  },
  {
    Plan_Name: 'Quarterly',
    Duration_Days: 90,
    Price: 2700,
    Description: '3 months strength & cardio access',
  },
  {
    Plan_Name: 'Half-Yearly',
    Duration_Days: 180,
    Price: 5000,
    Description: '6 months transformation plan',
  },
  {
    Plan_Name: 'Annual',
    Duration_Days: 365,
    Price: 9000,
    Description: '12 months all-access membership',
  },
];

