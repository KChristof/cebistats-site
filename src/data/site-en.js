// Version anglaise des contenus de site.js. Les montants, années, lieux et coordonnées viennent
// toujours de site.js : seuls les textes sont traduits ici. Un élément ajouté dans site.js sans
// traduction s'affiche en français sur les pages anglaises.
import * as fr from './site.js';

export const waDefaut = 'Hello CEBI Stats, I would like some information about your services.';

export const nav = [
  { href: '/en/services', label: 'Services' },
  { href: '/en/pricing', label: 'Pricing' },
  { href: '/en/dashboards', label: 'Dashboards' },
  { href: '/en/projects', label: 'Projects' },
  { href: '/outils', label: 'Tools', fr: true },
  { href: '/blog', label: 'Blog', fr: true },
  { href: '/en/about', label: 'About' },
  { href: '/suivi', label: 'Track my project', fr: true },
];

const servicesEn = {
  biostatistique: {
    title: 'Biostatistics',
    tagline: 'Analyse',
    short: 'Tests, regressions, survival analysis. Interpreted results, ready for your manuscript.',
    lead: 'We choose the method with you and deliver results you can defend before a jury or a review committee.',
    methods: [
      'Descriptive statistics and results tables',
      'Comparison tests: Student’s t, ANOVA, chi-square, Fisher, Mann-Whitney, Kruskal-Wallis',
      'Linear, logistic and Poisson regression (univariable and multivariable)',
      'Survival analysis: Kaplan-Meier, log-rank, Cox model',
      'Sample size and power calculation',
      'Statistical analysis plan (SAP)',
    ],
    deliverables: [
      'Interpreted analysis report',
      'Interpreted results, ready to use in your text',
      'Tables and figures to publication standards',
      'Cleaned database, with every correction logged',
      'Optional, on quotation: R, SPSS or Stata scripts',
    ],
    audience: 'Medical, pharmacy and dental theses, dissertations, scientific articles.',
  },
  donnees: {
    title: 'Data collection & management',
    tagline: 'Collect',
    short: 'KoboToolbox and ODK forms, cleaning and documentation of your databases.',
    lead: 'We design forms that block data-entry errors, and we put existing databases back in order.',
    methods: [
      'XLSForm forms (KoboToolbox, ODK) with entry checks',
      'Skip logic, required fields, value ranges',
      'Offline collection on tablet or smartphone',
      'Cleaning: duplicates, outliers, missing data',
      'Recoding, file merging, data dictionary',
      'Consistency checks on routine data',
    ],
    deliverables: [
      'Tested and deployed form',
      'Clean, documented database',
      'Correction log',
      'Enumerator training',
    ],
    audience: 'Field surveys, hospital studies, health programmes, NGOs.',
  },
  'tableaux-de-bord': {
    title: 'Interactive dashboards',
    tagline: 'Monitor',
    short: 'Online monitoring apps, connected to your data and updated without manual work.',
    lead: 'Your teams look at the same figures, updated automatically, instead of emailing Excel files to each other.',
    methods: [
      'R Shiny apps and web dashboards',
      'Direct connection to KoboToolbox, DHIS2, SQL databases or Excel files',
      'Collection monitoring: completeness, targets, alerts by enumerator or by site',
      'Indicators, maps, time series, filters by period and area',
      'Automatic data quality checks',
      'Password-protected access, Excel and PDF export',
    ],
    deliverables: [
      'Online app, usable on computer and phone',
      'Automatic data updates',
      'User guide and training',
      'Maintenance on quotation',
    ],
    audience: 'Survey coordination teams, health programmes, NGOs, hospital departments and management.',
  },
  formation: {
    title: 'Training & software',
    tagline: 'Teach',
    short: 'Tailored training in R, Stata, SPSS, Excel. Installation and maintenance.',
    lead: 'Our training starts from your own data and your real needs.',
    methods: [
      'Beginner and advanced courses: R, Stata, SPSS, Epi Info',
      'Advanced Excel: pivot tables, formulas, charts',
      'Word for your thesis: styles, table of contents, automatic numbering',
      'Software installation and configuration',
      'IT maintenance',
    ],
    deliverables: [
      'One-to-one or group sessions',
      'Materials and exercises based on your data',
      'Follow-up after the training',
    ],
    audience: 'Students, research teams, administrative and health staff.',
  },
  'sites-web': {
    title: 'Website design',
    tagline: 'Publish',
    short: 'Business websites, project or study websites, from specifications to hosting.',
    lead: 'We design your website with you, from defining the need to going live, and we show you how to edit your content.',
    methods: [
      'Writing or reviewing the specifications',
      'Site structure, mock-ups and visual identity',
      'Development: business website, project or study website, blog',
      'Mobile display, search engine optimisation, audience measurement',
      'Contact forms, dashboard integration',
      'Domain name, hosting, security certificate (HTTPS)',
    ],
    deliverables: [
      'Website live on your own domain name',
      'Access to edit your content',
      'Documentation and onboarding',
      'Maintenance and hosting on quotation',
    ],
    audience: 'Consultancies, associations, NGOs, research projects, health facilities.',
  },
};
export const services = fr.services.map((s) => ({ ...s, ...servicesEn[s.id] }));

// Clé : titre français de l'étude dans site.js
const etudesEn = {
  'Survie à 5 ans des patientes atteintes d’un cancer du sein': {
    domain: 'Oncology', title: 'Five-year survival of patients with breast cancer',
    summary: 'Survival analysis of patients followed for breast cancer.', methods: ['Kaplan-Meier', 'Cox model', 'R'],
  },
  'Survie à 5 ans des patientes atteintes d’un cancer du col de l’utérus': {
    domain: 'Oncology', title: 'Five-year survival of patients with cervical cancer',
    summary: 'Survival analysis and prognostic factors of cervical cancer.', methods: ['Kaplan-Meier', 'Cox model', 'R'],
  },
  'Facteurs pronostiques des patients admis en réanimation dans un pôle de gynécologie, d’obstétrique et de pédiatrie': {
    domain: 'Intensive care', title: 'Prognostic factors of patients admitted to intensive care in a gynaecology, obstetrics and paediatrics unit',
    summary: 'Identification of the factors associated with the outcome of patients admitted to intensive care.',
    methods: ['Descriptive analyses', 'Comparison tests', 'Logistic regression', 'R'],
  },
  'Délais de prise en charge des urgences chirurgicales pédiatriques': {
    domain: 'Paediatrics', title: 'Time to treatment for paediatric surgical emergencies',
    summary: 'Measurement of the time to treatment and associated factors.', methods: ['Descriptive analyses', 'Comparison tests'],
  },
  'Enfants et adolescents handicapés abandonnés en pouponnière': {
    domain: 'Public health', title: 'Abandoned children and adolescents with disabilities in residential nurseries',
    summary: 'Epidemiology of abandoned children with disabilities admitted to residential nurseries in Côte d’Ivoire.',
    methods: ['Cross-sectional survey', 'Mapping'],
  },
  'Facteurs pronostiques des syndromes épileptiques': {
    domain: 'Neurology', title: 'Prognostic factors of epileptic syndromes',
    summary: 'Patients seen in epilepsy outpatient consultations.', methods: ['Logistic regression'],
  },
  'Lésions auditives et nuisances sonores chez les téléopérateurs': {
    domain: 'Occupational health', title: 'Hearing damage and noise exposure among call-centre operators',
    summary: 'Hearing impairment related to noise exposure.', methods: ['Longitudinal study', 'Audiometry'],
  },
  'Fréquentation des urgences cardiologiques': {
    domain: 'Cardiology', title: 'Attendance at cardiology emergency services',
    summary: 'Analysis of attendance at the emergency department.', methods: ['Time series', 'Flow analysis'],
  },
  'Prévention des plaies du pied chez le patient diabétique': {
    domain: 'Endocrinology', title: 'Prevention of foot ulcers in patients with diabetes',
    summary: 'Knowledge, attitudes and practices (KAP) of patients with diabetes.', methods: ['KAP study', 'SPSS'],
  },
};
export const projects = fr.projects.map((p) => ({ ...p, ...etudesEn[p.title] }));

export const steps = [
  { title: 'First conversation', text: 'By WhatsApp, email or form. Free and with no obligation: we look at your needs and the state of your data.' },
  { title: 'Quotation and analysis plan', text: 'A clear quotation and a schedule built around your deadline. Objectives, variables and methods are agreed with you before we start.' },
  { title: 'Analysis', text: 'Processing in R, Stata or SPSS. Every choice of method is explained, and you are kept informed.' },
  { title: 'Delivery and explanations', text: 'Interpreted report, tables and figures ready to insert. We remain available until your defence.' },
];

export const faq = [
  {
    q: 'How do I make a request?',
    a: 'Contact us by WhatsApp, by email or through the contact form. Briefly describe your project: type of study, objectives, progress of the data. We then arrange a free first conversation, with no obligation.',
  },
  {
    q: 'What do I need to provide for a statistical analysis?',
    a: 'Ideally: the protocol (or a description of the methodology), the database, and the statistical analysis plan if one already exists. These let us assess the quality of the data and the complexity of the methods required.',
  },
  {
    q: 'How much does it cost?',
    a: 'Our starting prices are listed on the Pricing page. The final amount depends on the size of your database, the analyses needed and your deadline. You receive a quotation before any commitment.',
    link: { href: '/en/pricing', label: 'See pricing' },
  },
  {
    q: 'How long does it take?',
    a: 'It depends on the size of the database and the analyses requested. The turnaround time is set in the quotation, taking your submission or defence date into account.',
  },
  {
    q: 'Does my data remain confidential?',
    a: 'Yes. Your data is used only for your project, is never shared, and is deleted at your request at the end of the assignment. We prefer to work on anonymised databases.',
  },
  {
    q: 'Do you work remotely?',
    a: 'Yes. The consultancy is based in Abidjan and works with clients throughout Côte d’Ivoire and abroad, by WhatsApp, email and video call.',
  },
];

// Mêmes lignes et mêmes montants que site.js : seul l'intitulé est traduit.
const tarifsEn = [
  ['Dissertation analysis (bachelor’s, master’s)', 'Analysis plan agreed with you, tables and figures, results explained'],
  ['Thesis analysis', 'Analysis plan agreed with you, tables and figures, results explained, statistical corrections to our work until your defence'],
  ['Help with discussing your results', 'Interpretation of your results, comparison with the literature, annotated outline, review of your text'],
  ['Research protocol', 'Study design, justified sample size, analysis plan'],
  ['Database cleaning', 'Checks for duplicates and inconsistencies, clean database, correction log'],
  ['One-to-one training (R, Stata, SPSS, Epi Info, KoboToolbox, Excel)', 'Hands-on exercises, course materials'],
  ['Group training', 'Programme adapted to your team'],
  ['Option: analysis scripts (R, SPSS or Stata)', 'Code files used for your analysis'],
  ['Dashboards, field data collection, websites', 'Scope defined together'],
];
const prixEn = (prix) => prix
  .replace('À partir de ', 'From ')
  .replace(/(\d+) (\d{3})/g, '$1,$2')
  .replace(' par personne', ' per person')
  .replace('Sur devis', 'On quotation');
export const tarifs = fr.tarifs.map((r, i) => ({ ...r, p: tarifsEn[i]?.[0] ?? r.p, c: tarifsEn[i]?.[1] ?? r.c, prix: prixEn(r.prix) }));

export const legal = [
  { href: '/en/legal-notice', label: 'Legal notice' },
  { href: '/en/privacy', label: 'Privacy' },
];
