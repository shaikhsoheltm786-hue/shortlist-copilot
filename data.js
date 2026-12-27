/* Shortlist Copilot prototype - sample data.
   Everything here is made-up demo data. No real candidates, clients or company data. */

var SKILL_PATTERNS = {
  'sourcing': ['sourcing', 'sourced', 'source candidates', 'talent sourcing'],
  'screening': ['screening', 'screened', 'resume screen', 'phone screen', 'phone screens'],
  'communication': ['communication', 'communicat*', 'spoken english', 'verbal communication', 'written communication'],
  'ms excel': ['ms excel', 'excel', 'spreadsheet', 'vlookup', 'pivot'],
  'naukri': ['naukri', 'resdex'],
  'linkedin': ['linkedin'],
  'recruitment': ['recruitment', 'recruiting', 'recruiter', 'talent acquisition'],
  'ms word': ['ms word', 'microsoft word', 'word document'],
  'ms office': ['ms office', 'microsoft office', 'ms office suite'],
  'data entry': ['data entry', 'data-entry', 'entered data', 'data feeding'],
  'reporting': ['reporting', 'daily report', 'daily reports', 'weekly reports', 'mis report', 'reports'],
  'accuracy': ['accuracy', 'accurate', 'error-free', 'attention to detail'],
  'english': ['english', 'english typing', 'written english'],
  'email': ['email', 'e-mail', 'outlook', 'gmail'],
  'tally': ['tally', 'tally erp'],
  'campus': ['campus', 'college placement', 'campus drive'],
  'sales': ['sales', 'business development', 'cold call'],
  'field work': ['field work', 'field visits'],
  'travel': ['travel', 'travelling', 'traveling'],
  'learning attitude': ['quick learner', 'willing to learn', 'eager to learn', 'learning attitude'],
  'crm': ['crm', 'customer relationship management'],
  'zoho': ['zoho', 'zoho crm'],
  'salesforce': ['salesforce', 'sales force'],
  'hubspot': ['hubspot'],
  'lead generation': ['lead generation', 'lead gen', 'lead-generation', 'generate leads', 'generating leads', 'lead pipeline'],
  'cold calling': ['cold calling', 'cold calls', 'cold call'],
  'negotiation': ['negotiation', 'negotiations', 'negotiating', 'negotiate'],
  'sales targets': ['sales target', 'sales targets', 'monthly target', 'monthly targets', 'quarterly target', 'quarterly targets', 'target achievement', 'achieve targets', 'achieving targets', 'meeting targets', 'meet targets'],
  'field sales': ['field sales', 'door-to-door sales', 'door to door sales', 'on-field sales', 'on field sales'],
  'b2b sales': ['b2b sales', 'b2b'],
  'telecalling': ['telecalling', 'tele calling', 'tele-sales', 'telesales', 'tele sales'],
  'client handling': ['client handling', 'client coordination', 'client servicing', 'client management'],
  'relationship management': ['relationship management', 'client relationship', 'client relationships', 'customer relationship', 'customer relationships'],
  'product demo': ['product demo', 'product demos', 'product demonstration', 'product demonstrations'],
  'presentation': ['presentation', 'presentations', 'presentation skills', 'powerpoint', 'ppt'],
  'business development': ['business development'],
  'troubleshooting': ['troubleshooting', 'troubleshoot'],
  'installation': ['installation', 'installing', 'installations'],
  'maintenance': ['maintenance', 'preventive maintenance', 'repair', 'repairs', 'servicing'],
  'electrical': ['electrical', 'electrical wiring', 'electrician'],
  'plc': ['plc', 'plc programming'],
  'mechanical': ['mechanical'],
  'two-wheeler': ['two-wheeler', 'two wheeler']
};

var SKILL_ALIASES = {
  'candidate sourcing': 'Sourcing',
  'sourcing': 'Sourcing',
  'talent sourcing': 'Sourcing',
  'resume screening': 'Screening',
  'screening': 'Screening',
  'phone screening': 'Screening',
  'communication': 'Communication',
  'communication skills': 'Communication',
  'ms excel': 'MS Excel',
  'excel': 'MS Excel',
  'naukri': 'Naukri',
  'linkedin': 'LinkedIn',
  'recruitment': 'Recruitment',
  'recruitment experience': 'Recruitment',
  'ms word': 'MS Word',
  'ms office': 'MS Office',
  'data entry': 'Data entry',
  'reporting': 'Reporting',
  'accuracy': 'Accuracy',
  'english': 'English',
  'email': 'Email',
  'tally': 'Tally',
  'campus': 'Campus',
  'sales': 'Sales',
  'field work': 'Field work',
  'travel': 'Travel',
  'learning attitude': 'Learning attitude',
  'crm': 'CRM',
  'zoho': 'Zoho',
  'salesforce': 'Salesforce',
  'hubspot': 'HubSpot',
  'lead generation': 'Lead generation',
  'cold calling': 'Cold calling',
  'negotiation': 'Negotiation',
  'sales targets': 'Sales targets',
  'field sales': 'Field sales',
  'b2b sales': 'B2B sales',
  'business development': 'Business development',
  'telecalling': 'Telecalling',
  'client handling': 'Client handling',
  'relationship management': 'Relationship management',
  'product demo': 'Product demo',
  'presentation': 'Presentation',
  'troubleshooting': 'Troubleshooting',
  'installation': 'Installation',
  'maintenance': 'Maintenance',
  'electrical': 'Electrical',
  'plc': 'PLC',
  'mechanical': 'Mechanical',
  'two-wheeler': 'Two-wheeler'
};

/* Canonical display names for the skill keys used in SKILL_PATTERNS. */
var SKILL_LABELS = {
  'sourcing': 'Sourcing',
  'screening': 'Screening',
  'communication': 'Communication',
  'ms excel': 'MS Excel',
  'naukri': 'Naukri',
  'linkedin': 'LinkedIn',
  'recruitment': 'Recruitment',
  'ms word': 'MS Word',
  'ms office': 'MS Office',
  'data entry': 'Data entry',
  'reporting': 'Reporting',
  'accuracy': 'Accuracy',
  'english': 'English',
  'email': 'Email',
  'tally': 'Tally',
  'campus': 'Campus',
  'sales': 'Sales',
  'field work': 'Field work',
  'travel': 'Travel',
  'learning attitude': 'Learning attitude',
  'crm': 'CRM',
  'zoho': 'Zoho',
  'salesforce': 'Salesforce',
  'hubspot': 'HubSpot',
  'lead generation': 'Lead generation',
  'cold calling': 'Cold calling',
  'negotiation': 'Negotiation',
  'sales targets': 'Sales targets',
  'field sales': 'Field sales',
  'b2b sales': 'B2B sales',
  'telecalling': 'Telecalling',
  'client handling': 'Client handling',
  'relationship management': 'Relationship management',
  'product demo': 'Product demo',
  'presentation': 'Presentation',
  'business development': 'Business development',
  'troubleshooting': 'Troubleshooting',
  'installation': 'Installation',
  'maintenance': 'Maintenance',
  'electrical': 'Electrical',
  'plc': 'PLC',
  'mechanical': 'Mechanical',
  'two-wheeler': 'Two-wheeler'
};

/* Indian city dictionary for natural-language JDs. First alias is the display name.
   Longer/overlapping names (Navi Mumbai, New Delhi) win because the earliest match is used. */
var INDIAN_CITIES = [
  { name: 'Mumbai', aliases: ['Mumbai'] },
  { name: 'Navi Mumbai', aliases: ['Navi Mumbai'] },
  { name: 'Thane', aliases: ['Thane'] },
  { name: 'Pune', aliases: ['Pune'] },
  { name: 'Nashik', aliases: ['Nashik', 'Nasik'] },
  { name: 'Nagpur', aliases: ['Nagpur'] },
  { name: 'Aurangabad', aliases: ['Aurangabad', 'Chhatrapati Sambhajinagar'] },
  { name: 'Kolhapur', aliases: ['Kolhapur'] },
  { name: 'Solapur', aliases: ['Solapur'] },
  { name: 'Delhi', aliases: ['Delhi', 'New Delhi'] },
  { name: 'NCR', aliases: ['NCR'] },
  { name: 'Gurugram', aliases: ['Gurugram', 'Gurgaon'] },
  { name: 'Noida', aliases: ['Noida', 'Greater Noida'] },
  { name: 'Faridabad', aliases: ['Faridabad'] },
  { name: 'Ghaziabad', aliases: ['Ghaziabad'] },
  { name: 'Bengaluru', aliases: ['Bengaluru', 'Bangalore'] },
  { name: 'Chennai', aliases: ['Chennai'] },
  { name: 'Hyderabad', aliases: ['Hyderabad'] },
  { name: 'Kolkata', aliases: ['Kolkata', 'Calcutta'] },
  { name: 'Ahmedabad', aliases: ['Ahmedabad'] },
  { name: 'Surat', aliases: ['Surat'] },
  { name: 'Vadodara', aliases: ['Vadodara', 'Baroda'] },
  { name: 'Rajkot', aliases: ['Rajkot'] },
  { name: 'Gandhinagar', aliases: ['Gandhinagar'] },
  { name: 'Indore', aliases: ['Indore'] },
  { name: 'Bhopal', aliases: ['Bhopal'] },
  { name: 'Jaipur', aliases: ['Jaipur'] },
  { name: 'Jodhpur', aliases: ['Jodhpur'] },
  { name: 'Udaipur', aliases: ['Udaipur'] },
  { name: 'Kota', aliases: ['Kota'] },
  { name: 'Lucknow', aliases: ['Lucknow'] },
  { name: 'Kanpur', aliases: ['Kanpur'] },
  { name: 'Agra', aliases: ['Agra'] },
  { name: 'Varanasi', aliases: ['Varanasi'] },
  { name: 'Meerut', aliases: ['Meerut'] },
  { name: 'Chandigarh', aliases: ['Chandigarh'] },
  { name: 'Mohali', aliases: ['Mohali'] },
  { name: 'Amritsar', aliases: ['Amritsar'] },
  { name: 'Ludhiana', aliases: ['Ludhiana'] },
  { name: 'Jalandhar', aliases: ['Jalandhar'] },
  { name: 'Coimbatore', aliases: ['Coimbatore'] },
  { name: 'Kochi', aliases: ['Kochi', 'Cochin', 'Ernakulam'] },
  { name: 'Thiruvananthapuram', aliases: ['Thiruvananthapuram', 'Trivandrum'] },
  { name: 'Visakhapatnam', aliases: ['Visakhapatnam', 'Vizag'] },
  { name: 'Vijayawada', aliases: ['Vijayawada'] },
  { name: 'Mysuru', aliases: ['Mysuru', 'Mysore'] },
  { name: 'Mangaluru', aliases: ['Mangaluru', 'Mangalore'] },
  { name: 'Dehradun', aliases: ['Dehradun'] },
  { name: 'Patna', aliases: ['Patna'] },
  { name: 'Ranchi', aliases: ['Ranchi'] },
  { name: 'Raipur', aliases: ['Raipur'] },
  { name: 'Bhubaneswar', aliases: ['Bhubaneswar'] },
  { name: 'Guwahati', aliases: ['Guwahati'] },
  { name: 'Goa', aliases: ['Goa', 'Panaji'] }
];

var SAMPLE_ROLES = [
  {
    id: 'hr-recruiter',
    label: 'HR Recruiter (franchise team) - Mumbai',
    jd: [
      'Role: HR Recruiter (franchise team)',
      'Location: Mumbai',
      'Experience: 0-3 years',
      'Budget: up to Rs 4.2 LPA',
      'Notice period: 30 days or less',
      '',
      'Must-have: candidate sourcing, resume screening, communication, MS Excel',
      'Good-to-have: Naukri, LinkedIn, recruitment experience',
      '',
      'What you will do:',
      '- Source candidates for client roles',
      '- Screen resumes and run first phone screens (Quality Call Pitch)',
      '- Keep the candidate tracker up to date in MS Excel',
      '- Coordinate with the recruiter and franchise team'
    ].join('\n')
  },
  {
    id: 'campus-trainee',
    label: 'Campus Trainee - Operations (SME client) - Nashik',
    jd: [
      'Role: Campus Trainee - Operations',
      'Location: Nashik',
      'Experience: 0-1 years',
      'Budget: up to Rs 3.0 LPA',
      'Notice period: 15 days or less',
      '',
      'Must-have: communication, MS Excel, data entry, reporting',
      'Good-to-have: MS Word, email, English',
      '',
      'What you will do:',
      '- Track daily operations data in MS Excel',
      '- Prepare simple daily reports',
      '- Handle basic data entry and email updates',
      '- Coordinate with the client team after campus selection'
    ].join('\n')
  },
  {
    id: 'back-office',
    label: 'Back Office Executive - Pune',
    jd: [
      'Role: Back Office Executive',
      'Location: Pune',
      'Experience: 0-2 years',
      'Budget: up to Rs 3.2 LPA',
      'Notice period: 30 days or less',
      '',
      'Must-have: MS Excel, data entry, accuracy, English',
      'Good-to-have: MS Word, email, Tally',
      '',
      'What you will do:',
      '- Enter and check daily records with high accuracy',
      '- Maintain reports in MS Excel',
      '- Reply to routine email updates',
      '- Support the accounts team with basic paperwork'
    ].join('\n')
  }
];

/* Inserted by the "Use example format" button: a known-good explicit-format JD. */
var EXAMPLE_JD_TEXT = [
  'Role: Sales Executive',
  'Location: Mumbai',
  'Experience: 1-4 years',
  'Budget: up to Rs 5 LPA',
  'Notice period: 30 days or less',
  '',
  'Must-have: communication, MS Excel, CRM, Zoho',
  'Good-to-have: lead generation, cold calling, negotiation',
  '',
  'What you will do:',
  '- Follow up with leads and update CRM tools like Zoho',
  '- Prepare daily sales trackers in MS Excel'
].join('\n');

var CANDIDATES = {
  'hr-recruiter': [
    {
      id: 'hr1',
      name: 'Sample Candidate A',
      exp: 2,
      location: 'Mumbai',
      noticeDays: 30,
      expectedLpa: 4.0,
      summary: '2 years as an HR recruiter at a staffing firm in Mumbai. Sourced candidates through Naukri and LinkedIn for junior and mid-level roles. Screened 40 to 50 resumes a week and ran first-round phone screens. Kept a daily candidate tracker in MS Excel using VLOOKUP. Strong verbal and written communication in English and Hindi. Notice period: 30 days. Expected salary: 4.0 LPA.'
    },
    {
      id: 'hr2',
      name: 'Sample Candidate B',
      exp: 1.5,
      location: 'Mumbai',
      noticeDays: 45,
      expectedLpa: 3.8,
      summary: '1.5 years as a recruitment coordinator in Mumbai. Sourced profiles on Naukri for three client roles. Screened resumes and scheduled phone screens with shortlisted candidates. Updated a daily tracker in MS Excel. Good communication and a confident phone manner. Notice period: 45 days. Expected salary: 3.8 LPA.'
    },
    {
      id: 'hr3',
      name: 'Sample Candidate C',
      exp: 3,
      location: 'Mumbai',
      noticeDays: 30,
      expectedLpa: 4.1,
      summary: '3 years as an HR executive in Mumbai. Worked on recruitment for back-office and field roles. Handled candidate sourcing through LinkedIn and referrals. Ran screening calls and shortlisted profiles for the hiring manager. Strong communication skills; prepared weekly reports in MS Excel. Notice period: 30 days. Expected salary: 4.1 LPA.'
    },
    {
      id: 'hr4',
      name: 'Sample Candidate D',
      exp: 1,
      location: 'Thane',
      noticeDays: 15,
      expectedLpa: 2.8,
      summary: '1 year as a back-office executive in Thane. Did data entry and report updates in MS Excel. Good communication in English and Marathi. Handled email replies and walk-in form filling. Notice period: 15 days. Expected salary: 2.8 LPA.'
    },
    {
      id: 'hr5',
      name: 'Sample Candidate E',
      exp: 3,
      location: 'Pune',
      noticeDays: 30,
      expectedLpa: 4.2,
      summary: '3 years as a recruiter in Pune. Sourced and screened candidates for sales and operations roles using Naukri, LinkedIn and referrals. Strong communication and MS Excel reporting. Willing to relocate to Mumbai. Notice period: 30 days. Expected salary: 4.2 LPA.'
    },
    {
      id: 'hr6',
      name: 'Sample Candidate F',
      exp: 0,
      location: 'Mumbai',
      noticeDays: 0,
      expectedLpa: 2.7,
      summary: 'Fresher based in Mumbai with a 3-month internship at a recruitment agency. Sourced candidates on Naukri and called candidates for basic screening. Strong communication and comfortable with MS Excel. Quick learner. Available immediately (notice: 0 days). Expected salary: 2.7 LPA.'
    }
  ],
  'campus-trainee': [
    {
      id: 'ct1',
      name: 'Sample Candidate A',
      exp: 0,
      location: 'Nashik',
      noticeDays: 0,
      expectedLpa: 2.6,
      summary: 'B.Com graduate from Nashik with a 6-month internship in operations. Handled data entry of 100+ records a day in MS Excel and prepared daily reports. Confident communication in Marathi, Hindi and English. Sends updates by email and uses MS Word for checklists. Available immediately (notice: 0 days). Expected salary: 2.6 LPA.'
    },
    {
      id: 'ct2',
      name: 'Sample Candidate B',
      exp: 1,
      location: 'Nashik',
      noticeDays: 20,
      expectedLpa: 2.8,
      summary: 'Graduate from Nashik. One year as an office assistant: data entry in MS Excel and daily stock reports. Good communication; handles email and MS Word documents. Notice period: 20 days. Expected salary: 2.8 LPA.'
    },
    {
      id: 'ct3',
      name: 'Sample Candidate C',
      exp: 0,
      location: 'Pune',
      noticeDays: 15,
      expectedLpa: 2.7,
      summary: 'B.A. graduate from Pune. Worked 4 months as a campus volunteer: data entry and daily reporting in MS Excel; good communication. Willing to relocate to Nashik. Notice period: 15 days. Expected salary: 2.7 LPA.'
    },
    {
      id: 'ct4',
      name: 'Sample Candidate D',
      exp: 0,
      location: 'Nashik',
      noticeDays: 0,
      expectedLpa: 2.4,
      summary: 'Fresher from Nashik. Completed a basic computer course: MS Excel and MS Word practice. Good communication and a quick learner. Notice: 0 days. Expected salary: 2.4 LPA.'
    },
    {
      id: 'ct5',
      name: 'Sample Candidate E',
      exp: 1.5,
      location: 'Nashik',
      noticeDays: 30,
      expectedLpa: 2.9,
      summary: '1.5 years as a back-office assistant in Nashik with data entry, reporting and MS Excel. Notice period: 30 days. Expected salary: 2.9 LPA.'
    },
    {
      id: 'ct6',
      name: 'Sample Candidate F',
      exp: 0,
      location: 'Nashik',
      noticeDays: 0,
      expectedLpa: 2.5,
      summary: 'M.Com fresher from Nashik. Interned 3 months in a warehouse: daily reports in MS Excel, data entry and email coordination. Good communication in English. Hands-on with MS Word. Notice: 0 days. Expected salary: 2.5 LPA.'
    }
  ],
  'back-office': [
    {
      id: 'bo1',
      name: 'Sample Candidate A',
      exp: 1,
      location: 'Pune',
      noticeDays: 30,
      expectedLpa: 3.0,
      summary: '1 year as a back-office executive in Pune. Did daily data entry of 150+ records with high accuracy and error-free month-end checks. Strong written English and English typing. Used MS Excel daily and MS Word for letters; replied to email queries. Notice period: 30 days. Expected salary: 3.0 LPA.'
    },
    {
      id: 'bo2',
      name: 'Sample Candidate B',
      exp: 0,
      location: 'Pune',
      noticeDays: 0,
      expectedLpa: 2.4,
      summary: 'Fresher from Pune. Typing speed 35 WPM with good accuracy; data entry practice in MS Excel and MS Word. Comfortable with Marathi and Hindi. Notice: 0 days. Expected salary: 2.4 LPA.'
    },
    {
      id: 'bo3',
      name: 'Sample Candidate C',
      exp: 2,
      location: 'Pune',
      noticeDays: 30,
      expectedLpa: 3.5,
      summary: '2 years as an accounts assistant in Pune. Data entry in Tally and MS Excel; prepared reports; accuracy and attention to detail. Good English. Notice period: 30 days. Expected salary: 3.5 LPA.'
    },
    {
      id: 'bo4',
      name: 'Sample Candidate D',
      exp: 0.5,
      location: 'Mumbai',
      noticeDays: 15,
      expectedLpa: 2.6,
      summary: '6 months as a data entry operator in Mumbai. Entered data in MS Excel with accuracy; good English typing. Open to relocate to Pune. Notice period: 15 days. Expected salary: 2.6 LPA.'
    },
    {
      id: 'bo5',
      name: 'Sample Candidate E',
      exp: 0,
      location: 'Pune',
      noticeDays: 0,
      expectedLpa: 2.2,
      summary: 'Fresher from Pune. Good communication and basic MS Excel; interested in back-office work. Notice: 0 days. Expected salary: 2.2 LPA.'
    },
    {
      id: 'bo6',
      name: 'Sample Candidate F',
      exp: 2,
      location: 'Pune',
      noticeDays: 45,
      expectedLpa: 3.1,
      summary: '2 years as an office executive in Pune. Did daily data entry and accuracy checks; strong written English and spoken English. Maintained MS Excel trackers; drafted letters in MS Word; replied to emails. Notice period: 45 days. Expected salary: 3.1 LPA.'
    }
  ]
};

/* Where the helper touches the hiring flow. 50% target applies only to the first pass. */
var STAGES = [
  { n: 1, name: 'Requirement intake', tag: 'helper', text: 'JD is turned into a scorecard draft; recruiter edits and approves.' },
  { n: 2, name: 'Sourcing / job posting', tag: 'none', text: 'Not touched in this prototype.' },
  { n: 3, name: 'Resume screening', tag: 'helper', text: 'Each resume becomes an evidence table: matches, gaps, flags.' },
  { n: 4, name: 'Quality Call Pitch prep', tag: 'helper', text: 'Draft 5 call questions and a one-page call sheet; recruiter edits.' },
  { n: 5, name: 'Shortlist / client review', tag: 'human', text: 'Recruiter marks shortlist / hold / reject. Final call stays in Saarthi 360.' },
  { n: 6, name: 'Interview + assessment', tag: 'none', text: '' },
  { n: 7, name: 'BGV + documents', tag: 'none', text: '' },
  { n: 8, name: 'Offer + e-sign', tag: 'none', text: '' },
  { n: 9, name: 'Onboarding', tag: 'none', text: '' },
  { n: 10, name: 'Follow-up + analytics', tag: 'none', text: '' }
];

var PILOT_WEEKS = [
  { week: 'Week 1', title: 'Map + measure', text: 'Shadow the current first pass on 5 real requirements. Record where time actually goes (read JD, screen resumes, prep questions). Agree the scorecard format.' },
  { week: 'Week 2', title: 'Build', text: 'No Saarthi 360 API needed in Week 2 - pasted JD or approved export; LLM runs in an approved environment.' },
  { week: 'Week 3', title: 'Test side by side', text: 'Run one role family with one recruiter team and 2-3 franchise partners. Compare fit table with recruiter calls.' },
  { week: 'Week 4', title: 'Decide', text: 'Check first-pass time, agreement with recruiter decisions, and feedback. Integrate or stop.' }
];
