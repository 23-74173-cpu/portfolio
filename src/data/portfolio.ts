export const profile = {
  name: 'John Eduard De Villa',
  role: 'Backend Development · Data Engineering · Analytics',
  location: 'Nasugbu, Batangas, Philippines',
  email: 'johneduarddevilla09@gmail.com',
  phone: '+63 970 300 3516',
  github: 'https://github.com/23-74173-cpu',
  linkedin: 'https://www.linkedin.com/in/john-eduard-de-villa-78689935a/',
  resume: '/resume/Joed_De_Villa_Resume.pdf',
}

export const projects = [
  {
    id: 'layrate', title: 'LayRate', type: 'IoT · Data Engineering', year: '2026',
    description: 'An offline embedded monitoring and forecasting system for layer chicken egg production. A Raspberry Pi 5 hosts the local Laravel and MySQL application; an Arduino Uno R3 gathers readings from one DHT22 and one IR break-beam pair at a single egg collection slot. Other sections are logged manually.',
    contribution: 'Built the sensor-to-database pipeline, production monitoring, and forecasting workflow. The system tracks environmental conditions, egg output, HDEP, feed conversion, and relay-controlled ventilation. Python experiments compare XGBoost and SARIMA forecasts.',
    stack: ['Laravel', 'PHP', 'MySQL', 'JavaScript', 'Python', 'XGBoost', 'SARIMA', 'Raspberry Pi 5', 'Arduino Uno R3'],
    visual: ['DHT22 + IR pair', 'Arduino Uno R3', 'Local Pi 5 system'],
    status: 'Capstone · in progress',
  },
  {
    id: 'hilom-ehr', title: 'HILOM EHR', type: 'Backend · Full stack', year: '2025–2026',
    description: 'An electronic health record system designed around privacy, controlled access, and traceable record changes.',
    contribution: 'Designed a 28+ table relational schema and implemented audit logging, role-based workflows, field-level AES-256-GCM encryption, and PII sanitization. No user or deployment statistics are presented.',
    stack: ['React', 'Node.js', 'Express.js', 'MySQL', 'Docker', 'AES-256-GCM'],
    visual: ['Role-based access', 'Encrypted fields', 'Audit trail'],
    status: 'Private project',
  },
  {
    id: 'chs-sc-uim', title: 'CHS SC · UIM', type: 'Backend · Web systems', year: '2026',
    description: 'A document and information management system for the College of Health Sciences Student Council.',
    contribution: 'Built member and administrator portals for committee-scoped document management and request tracking. Role-based access governs visibility; document sharing and committee requests move through multi-level approval workflows, with guest request tracking alongside member requests.',
    stack: ['Laravel', 'PHP', 'MySQL', 'JavaScript'],
    visual: ['Request or document', 'Committee review', 'Approval workflow'],
    status: 'Freelance project',
  },
  {
    id: 'talent-scout-ai', title: 'Talent Scout AI', type: 'Full stack · Matching', year: '2025',
    description: 'A local job-matching platform connecting candidate profiles with roles using skills and preference signals.',
    contribution: 'Built the application and matching flow with a React interface, Node.js services, and a MySQL data layer.',
    stack: ['React', 'Node.js', 'MySQL', 'AI integration'], visual: ['Candidate profile', 'Match signals', 'Relevant roles'], status: 'Selected project',
  },
  {
    id: 'hairconnect', title: 'HairConnect', type: 'Full stack · Recommendations', year: '2025',
    description: 'A hairstyle recommendation and salon discovery project combining AI-assisted suggestions with community ratings.',
    contribution: 'Worked across the React client, Node.js backend, and MySQL persistence layer.',
    stack: ['React', 'Node.js', 'MySQL', 'AI integration'], visual: ['Style preferences', 'Suggestions', 'Local salons'], status: 'Selected project',
  },
  {
    id: 'plant-system', title: 'Plant Selling & Management System', type: 'Desktop · Data', year: '2023',
    description: 'A Java Swing point-of-sale and inventory system backed by MySQL.',
    contribution: 'Built desktop workflows for sales and inventory management.',
    stack: ['Java Swing', 'MySQL'], visual: ['Inventory', 'Sales entry', 'Stock records'], status: 'Academic project',
  },
]

export const skillGroups = [
  { label: 'Backend engineering', items: ['Node.js', 'Express.js', 'Laravel', 'PHP', 'REST APIs', 'Authentication & access control'] },
  { label: 'Data & analytics', items: ['Python', 'SQL', 'Power BI', 'Tableau', 'Data modeling', 'SARIMA', 'XGBoost'] },
  { label: 'Databases', items: ['MySQL', 'MariaDB', 'SQLite', 'Relational schema design', 'AES-256-GCM'] },
  { label: 'Infrastructure & embedded', items: ['Docker', 'Linux', 'Git / GitHub', 'Raspberry Pi', 'Arduino', 'Basic networking'] },
  { label: 'Languages & interfaces', items: ['JavaScript', 'TypeScript', 'Java', 'C#', 'React', 'HTML', 'CSS'] },
]

export const experience = [
  { date: '2026', title: 'CHS SC · UIM', role: 'Freelance Web Developer', detail: 'Committee-scoped document management, request tracking, and approval workflows for a student council.' },
  { date: '2026', title: 'LayRate', role: 'Full-stack Developer · Capstone', detail: 'Offline farm monitoring and forecasting with embedded sensors and a local web application.' },
  { date: '2025–2026', title: 'HILOM EHR', role: 'Full-stack Developer', detail: 'Electronic health records with privacy-aware storage, access controls, and audit logging.' },
  { date: '2025', title: 'Selected client and academic systems', role: 'Developer', detail: 'Built web, desktop, booking, and data systems across freelance and academic projects.' },
]

export const education = [
  { place: 'Batangas State University – ARASOF Nasugbu', program: 'BS Information Technology, major in Business Analytics', years: '2023–2027', note: 'Dean’s List; current undergraduate studies.' },
  { place: 'Nasugbu East Senior High School', program: 'Senior High School', years: '2021–2023', note: 'With High Honors.' },
  { place: 'Bilaran National High School', program: 'Junior High School', years: '2017–2021', note: 'With Honors.' },
]

export const certifications = [
  { title: 'Microsoft IT Specialist: Data Analytics', image: '/certs/its-data-analytics.jpg', pdf: '/certs/its-data-analytics.pdf' },
  { title: 'Microsoft IT Specialist: Databases', image: '/certs/its-databases.jpg', pdf: '/certs/its-databases.pdf' },
  { title: 'Microsoft IT Specialist: Device Configuration and Management', image: '/certs/its-device-configuration.jpg', pdf: '/certs/its-device-configuration.pdf' },
  { title: 'Cisco CCNA: Switching, Routing, and Wireless Essentials', image: '/certs/cisco-ccna.jpg', pdf: '/certs/cisco-ccna.pdf' },
  { title: 'Cisco Data Analytics Essentials', image: '/certs/cisco-data-analytics-essentials.jpg', pdf: '/certs/cisco-data-analytics-essentials.pdf' },
  { title: 'Cisco Introduction to Data Science', image: '/certs/cisco-data-science.jpg', pdf: '/certs/cisco-data-science.pdf' },
  { title: 'Cisco AI Fundamentals with IBM SkillsBuild', image: '/certs/cisco-ai-fundamentals-ibm.jpg', pdf: '/certs/cisco-ai-fundamentals-ibm.pdf' },
  { title: 'Cisco Introduction to Modern AI', image: '/certs/cisco-modern-ai.jpg', pdf: '/certs/cisco-modern-ai.pdf' },
  { title: 'Cisco Introduction to Packet Tracer', image: '/certs/cisco-packet-tracer.jpg', pdf: '/certs/cisco-packet-tracer.pdf' },
  { title: 'Cisco Apply AI: Analyze Customer Reviews', image: '/certs/cisco-apply-ai-reviews.jpg', pdf: '/certs/cisco-apply-ai-reviews.pdf' },
  { title: 'Cisco English for IT 1', image: '/certs/cisco-english-it-1.jpg', pdf: '/certs/cisco-english-it-1.pdf' },
  { title: 'Cisco English for IT 2', image: '/certs/cisco-english-it-2.jpg', pdf: '/certs/cisco-english-it-2.pdf' },
]
