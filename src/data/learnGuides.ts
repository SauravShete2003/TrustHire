export interface LearnGuide {
  id: string;
  title: string;
  subtitle: string;
  items: { heading: string; detail: string }[];
}

export const LEARN_GUIDES: LearnGuide[] = [
  {
    id: 'ten-signs',
    title: '10 signs of a fake job',
    subtitle: 'Check these signals before replying to any recruiter or clicking an offer link.',
    items: [
      {
        heading: '1. Asking for money upfront',
        detail:
          'No genuine company in India charges registration, training, laptop, uniform, ID card, or "refundable" security deposit fees.',
      },
      {
        heading: '2. Free email claiming to be a big brand',
        detail:
          'Offer letters from gmail.com, yahoo.com, or outlook.com pretending to be TCS, Infosys, HDFC, or Amazon are almost certainly fake.',
      },
      {
        heading: '3. Look-alike email domains',
        detail:
          'Domains like @infosys-careers-india.xyz or @tcs-hiring.co are not the company’s official domain. Check the official site spelling.',
      },
      {
        heading: '4. Selection without an interview',
        detail:
          'Real hiring takes at least one conversation or assessment. "Selected instantly" or "direct appointment letter" is a classic trap.',
      },
      {
        heading: '5. WhatsApp or Telegram-only hiring',
        detail:
          'Legitimate recruiters keep offers and interview schedules on corporate email and portals, not disappearing Telegram chats.',
      },
      {
        heading: '6. Too-good-to-be-true pay for simple work',
        detail:
          'High daily payouts for typing, data entry, Google reviews, or YouTube likes are bait for advance-fee and task scams.',
      },
      {
        heading: '7. Pressure to decide within hours',
        detail:
          'Phrases like "pay today", "limited seats", or "reply within 1 hour" are designed to stop you from double-checking.',
      },
      {
        heading: '8. Early requests for Aadhaar, PAN, bank details, or OTP',
        detail:
          'Identity and banking documents are collected only during verified onboarding after a real offer—never share an OTP with anyone.',
      },
      {
        heading: '9. Frequent typos and generic greetings',
        detail:
          'Messages opening with "Congratulation Dear Candidate!!" with repeated exclamation marks or shorthand ("ur", "plz") come from templates.',
      },
      {
        heading: '10. Shortened links or public Google Forms',
        detail:
          'Be cautious of bit.ly links or personal forms asking for ID scans or payment screenshots instead of a proper careers portal.',
      },
    ],
  },
  {
    id: 'paid-scammer',
    title: 'What to do if you paid a scammer',
    subtitle: 'Act quickly—the first 24 hours matter most for freezing funds.',
    items: [
      {
        heading: 'Call 1930 and report at cybercrime.gov.in immediately',
        detail:
          'Report the UPI ID, bank account, transaction reference (UTR), and phone number on India’s National Cyber Crime Reporting Portal.',
      },
      {
        heading: 'Alert your bank and UPI app',
        detail:
          'File an unauthorized or fraud dispute in your bank app or PhonePe/GPay/Paytm support right away and ask them to flag the recipient account.',
      },
      {
        heading: 'Stop all further payments',
        detail:
          'Scammers often claim your refund is stuck behind a "GST fee" or "verification charge." Do not send another rupee to recover earlier money.',
      },
      {
        heading: 'Save every screenshot before blocking',
        detail:
          'Keep uncropped screenshots of chats, emails, offer letters, payment receipts, UTR numbers, and recruiter phone numbers.',
      },
      {
        heading: 'Protect your identity if you shared Aadhaar or PAN',
        detail:
          'Lock your Aadhaar biometrics via the mAadhaar app or UIDAI portal, monitor your CIBIL credit report for unknown loans, and change reused passwords.',
      },
    ],
  },
  {
    id: 'verify-company',
    title: 'How to verify a company',
    subtitle: 'Five quick checks that take under three minutes.',
    items: [
      {
        heading: 'Visit the official website directly',
        detail:
          'Type the company name into a search engine yourself instead of clicking links in the message. Look up the job ID on its /careers page.',
      },
      {
        heading: 'Inspect the exact email domain',
        detail:
          'Match the domain after "@" character-by-character with the company’s official website URL. Watch out for extra hyphens or .xyz/.top endings.',
      },
      {
        heading: 'Check MCA registration for lesser-known firms',
        detail:
          'Indian registered companies have a CIN listed on the Ministry of Corporate Affairs (mca.gov.in) portal. Verify the legal name and incorporation date.',
      },
      {
        heading: 'Verify the recruiter on LinkedIn',
        detail:
          'Confirm the person actually works at that company with a real history and consistent company connections. Do not trust brand-new empty profiles.',
      },
      {
        heading: 'Search the phone number or email in quotes',
        detail:
          'Put the exact email, UPI ID, or phrase like "company name fake offer letter" in search to see if other Indian job seekers flagged it.',
      },
    ],
  },
  {
    id: 'safe-checklist',
    title: 'Safe application checklist',
    subtitle: 'A quick routine before submitting your resume or accepting an offer.',
    items: [
      {
        heading: 'Apply on official portals whenever possible',
        detail:
          'Cross-check aggregator listings against the employer’s official careers page before uploading personal details.',
      },
      {
        heading: 'Keep your resume free of sensitive numbers',
        detail:
          'Never include Aadhaar, PAN, full home address, date of birth, or passport numbers on a resume.',
      },
      {
        heading: 'Insist on a proper interview trail',
        detail:
          'Expect calendar invites from a company email and live voice or video conversations before discussing salary letters.',
      },
      {
        heading: 'Never share OTPs or install remote apps',
        detail:
          'No recruiter needs AnyDesk, TeamViewer, screen-sharing access to banking apps, or any OTP sent to your phone.',
      },
      {
        heading: 'Track every application you send',
        detail:
          'Log the company, role, link, and date applied in TrustHire’s Tracker so you spot stale postings and remember where you applied.',
      },
    ],
  },
];
