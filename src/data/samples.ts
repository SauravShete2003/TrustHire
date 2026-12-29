import type { SampleJobPost } from '../types';

/**
 * 5 realistic Indian job posts (3 scams, 2 genuine) for instant demos via "Try an example".
 */
export const SAMPLE_JOB_POSTS: SampleJobPost[] = [
  {
    id: 'scam-tcs-fee',
    label: 'TCS Offer Asking for Laptop Fee (Scam)',
    category: 'scam',
    companyName: 'Tata Consultancy Services',
    recruiterEmail: 'tcs.hr.joining2026@gmail.com',
    jobLink: 'https://bit.ly/tcs-direct-join',
    jobText: `Congratulation Dear Candidate!!
Your profile has been selected instantly for Software Associate role at TCS (Tata Consultancy Services) WITHOUT ANY INTERVIEW.

Salary: ₹65,000 per month + WFH laptop kit.
No experience needed, any graduate or fresher can apply.

To confirm your direct appointment letter, kindly pay ₹3,499 refundable security deposit and laptop verification fee via UPI before 5 PM today. Limited seats left — reply within 2 hours or offer expires today.

Please send Aadhaar card, PAN card, bank account details and cancelled cheque photo on WhatsApp only: +91 90000 00000. Plz do the needful immediatly.`,
  },
  {
    id: 'scam-data-entry',
    label: 'Data Entry & Review Telegram Task (Scam)',
    category: 'scam',
    companyName: 'Global Digital Media',
    recruiterEmail: 'hr.hiring.fast@outlook.com',
    jobLink: '',
    jobText: `Urgent WFH Hiring!! Earn ₹4,500 per day doing simple typing, data entry, and Google review like and subscribe tasks from mobile!

Only 2 hours daily. No interview required, guaranteed selection for freshers, students, and housewives. 10th pass / 12th pass welcome.

Only 5 seats left — act fast! Contact our HR manager strictly on Telegram (t.me/example_task_hr) to receive your registration fee details of ₹1,500 (100% refundable amount after first week).`,
  },
  {
    id: 'scam-domain-mismatch',
    label: 'Infosys Impersonation Domain (Scam)',
    category: 'scam',
    companyName: 'Infosys',
    recruiterEmail: 'careers@infosys-careers-portal-in.xyz',
    jobLink: 'https://forms.gle/example-joining-form',
    jobText: `Dear Job Seeker,
We found your resume shortlisted without applying for a Senior Analyst position at Infosys (Work From Home, 14 LPA package for freshers).

Kindly complete document verification today by transferring ₹2,200 training fee towards onboarding portal access. Send ur PAN card, Aadhaar copy, and confirm the OTP sent to your registered mobile number to activate your employee ID. Reply within 1 hour to hold your slot.`,
  },
  {
    id: 'genuine-swiggy',
    label: 'Product Analyst at Swiggy (Genuine)',
    category: 'genuine',
    companyName: 'Swiggy',
    recruiterEmail: 'talent@swiggy.in',
    jobLink: 'https://careers.swiggy.com/openings/product-analyst-bengaluru',
    jobText: `Role: Product Analyst — Consumer Growth (Bengaluru, Hybrid)
Compensation: ₹12–16 LPA + benefits

About the team:
You will partner with product managers and data engineers to improve checkout conversion and retention across Swiggy Food.

Responsibilities:
- Build SQL queries and dashboards to track weekly cohort funnels.
- Design and evaluate A/B experiments for cart pricing and delivery ETA nudges.
- Present clear product recommendations in bi-weekly business reviews.

Requirements:
- 1–3 years of experience in product analytics or business intelligence.
- Strong proficiency in SQL, Excel, and Python (pandas) or R.
- Experience with Mixpanel, Amplitude, or Looker is a plus.

Interview process:
1. 30-minute recruiter screen
2. SQL & case study assignment (take-home, 48 hours)
3. Two technical rounds + hiring manager conversation

Apply directly on careers.swiggy.com. Swiggy never charges candidates any fee at any stage of hiring.`,
    datePosted: '2026-12-20',
    repostCount: '1',
    salaryRange: '12 - 16 LPA',
  },
  {
    id: 'genuine-zoho',
    label: 'Frontend Engineer at Zoho (Genuine)',
    category: 'genuine',
    companyName: 'Zoho',
    recruiterEmail: 'careers@zohocorp.com',
    jobLink: 'https://www.zoho.com/careers/',
    jobText: `Software Developer — Frontend (Chennai / Tenkasi, On-site)

We are hiring frontend engineers to work on Zoho Desk and Zoho CRM web applications used by teams worldwide.

What you will do:
- Implement responsive, accessible UI components using modern JavaScript, TypeScript, and CSS.
- Optimize bundle size, rendering speed, and keyboard navigation across large tables and forms.
- Collaborate with backend engineers and designers during weekly sprint planning and code reviews.

What we look for:
- Solid fundamentals in HTML, CSS, JavaScript (ES2022), and DOM performance.
- Familiarity with React, Vue, or Ember.
- Clear written communication and interest in building long-term products.

Hiring rounds: Written programming test, two technical interviews, and an HR discussion. There is no application fee. Apply via www.zoho.com/careers.`,
    datePosted: '2026-12-18',
    repostCount: '1',
    salaryRange: '8 - 12 LPA',
  },
];

export const GHOST_SAMPLE_POST = {
  label: 'Load a likely ghost job example',
  datePosted: '2026-09-12',
  repostCount: '4',
  salaryRange: '4 - 18 LPA',
  jobText: `We are always hiring dynamic individuals for our talent pipeline across multiple future openings!

As a rockstar self-starter, you will thrive in a fast-paced environment, wear many hats, and bring strong communication skills. You should be a detail-oriented team player who is passionate about excellence and comfortable with other duties as assigned.

This is an evergreen requisition for ongoing recruitment — we keep your resume on file and reach out whenever a role matches. Exact team, location, and day-to-day responsibilities will be discussed later.`,
};
