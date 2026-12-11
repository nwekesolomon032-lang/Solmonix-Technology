import {
  ProjectItem,
  ServiceCategory,
  TestimonialItem,
  WebsiteSettings,
} from '../types/solmonix';

export const OFFICIAL_LOGO_URL = '/assets/aistudio/solmonix_f7947120.png';

export const USER_PORTRAIT_URL =
  '/assets/aistudio/file_0000000054d08210a42b676004f72b1e_9b1a7fcd.png';

export const BRAND_VIDEOS = {
  studioIntro: '/assets/aistudio/my_portfolio_video_90b7e0d3.mp4',
};

export const GENERATED_ASSETS = {
  heroComposition: '/src/assets/images/hero_digital_composition_1796646122696.jpg',
  founderPortrait: USER_PORTRAIT_URL,
  estatelyHero: '/assets/aistudio/estately_hero.png',
  fintechWeb: '/src/assets/images/project_fintech_web_1796646123277.jpg',
  brandIdentity: '/src/assets/images/project_brand_identity_1796646123982.jpg',
  aiAutomation: '/src/assets/images/project_ai_automation_1796646124790.jpg',
  videoEditing: '/src/assets/images/project_video_editing_1796646123927.jpg',
};

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Website Design',
  'Website Development',
  'Graphic Design',
  'Logo & Branding',
  'AI Automation',
  'Data Analysis',
  'Video Editing',
];

export const BUDGET_OPTIONS = [
  'Under $500 / ₦500k',
  '$500 – $1,500',
  '$1,500 – $3,500',
  '$3,500 – $7,500',
  '$7,500+',
  'Need a tailored quote',
];

export const TIMELINE_OPTIONS = [
  'Urgent (1–2 Weeks)',
  'Standard (3–4 Weeks)',
  'Structured (1–2 Months)',
  'Long-Term / Ongoing',
  'Flexible',
];

export const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Discover',
    description:
      'Deep audit of your business objectives, audience expectations, operational bottlenecks, and competitive landscape.',
  },
  {
    step: '02',
    title: 'Plan',
    description:
      'Clear project architecture, milestone schedule, technical stack selection, and deliverable specifications before production begins.',
  },
  {
    step: '03',
    title: 'Design',
    description:
      'High-craft visual interfaces, brand systems, wireframes, and interactive prototypes built for clarity and conversion.',
  },
  {
    step: '04',
    title: 'Develop',
    description:
      'Clean, modular implementation across web engineering, automation workflows, data pipelines, and media post-production.',
  },
  {
    step: '05',
    title: 'Deliver',
    description:
      'Rigorous QA across desktop and mobile, deployment, documentation, and smooth handover built to scale.',
  },
];

export const WHY_WORK_WITH_ME = [
  {
    title: 'Direct Specialist Execution',
    description:
      'You collaborate directly with the designer, developer, and strategist executing your work—no middlemen or lost context.',
  },
  {
    title: 'Design + Engineering Unity',
    description:
      'Visual craft, brand consistency, clean code, and automation live under one roof so every touchpoint feels cohesive.',
  },
  {
    title: 'Conversion-Minded Architecture',
    description:
      'Every layout, headline hierarchy, and user journey is structured to turn visitor attention into measurable inquiries.',
  },
  {
    title: 'Transparent Communication',
    description:
      'Clear milestones, realistic timelines, proactive updates, and responsive support across email and WhatsApp.',
  },
  {
    title: 'Detail-Obsessed Craft',
    description:
      'From micro-typography and spacing ratios to clean API error handling and color-calibrated video exports.',
  },
  {
    title: 'Built for Growth',
    description:
      'Maintainable architectures, documented brand systems, and scalable workflows that serve your business long after launch.',
  },
];

export const DEFAULT_SITE_SETTINGS: WebsiteSettings = {
  heroLabel: 'INDEPENDENT DIGITAL SOLUTIONS SPECIALIST',
  heroHeadline: 'Transforming Ideas Into Exceptional Digital Experiences.',
  heroSubheadline:
    'With four years of professional experience, I help businesses build powerful digital experiences through innovative design, intelligent automation, modern web technologies and data-driven solutions.',
  availabilityText: 'Available for Q1/Q2 2027 client projects',
  introHeadline: 'Where Strategy, Design, and Technology Converge.',
  introBody:
    'SOLMONIX TECHNOLOGY is an independent digital solutions practice built for startups, entrepreneurs, and established organizations that value precision. Instead of juggling disconnected vendors for branding, web engineering, automation, analytics, and media production, you work with one experienced specialist who delivers cohesive, high-performing digital systems end to end.',
  aboutHeadline:
    'Four Years of Turning Complex Ideas Into Clear, High-Performing Digital Systems.',
  aboutBio:
    'I am the founder and lead specialist behind SOLMONIX TECHNOLOGY. Over the past four years, I have worked across UI/UX design, full-stack web development, visual branding, AI-powered operational automation, data analysis, and commercial video editing—helping founders and growing teams bridge the gap between creative vision and technical execution.',
  aboutPhilosophy:
    'Great digital work is never decorative noise. It begins with understanding the commercial goal, strips away friction for the end user, and pairs disciplined visual hierarchy with reliable engineering. Every pixel, workflow node, and line of code should earn its place.',
  aboutApproach:
    'I approach every engagement as a strategic partnership: diagnosing the root business bottleneck first, architecting a pragmatic roadmap, iterating transparently with interactive previews, and delivering production-ready assets with clean documentation.',
  founderPortraitUrl: GENERATED_ASSETS.founderPortrait,
  toolsAndTech: [
    'Next.js & React',
    'TypeScript',
    'Tailwind CSS',
    'Node.js & Express',
    'PostgreSQL & Firestore',
    'Figma & Design Systems',
    'Adobe Creative Suite',
    'Gemini & OpenAI APIs',
    'n8n / Make Automation',
    'Python & SQL Analytics',
    'Power BI & Looker',
    'DaVinci Resolve & Premiere Pro',
  ],
  stats: [
    {
      label: 'Professional Experience',
      value: '4 Years',
      context: 'Across design, web engineering, automation, and media',
    },
    {
      label: 'Core Disciplines',
      value: '7 Services',
      context: 'Integrated creative, technical, and analytical capabilities',
    },
    {
      label: 'Delivery Framework',
      value: '5 Stages',
      context: 'Discover, Plan, Design, Develop, and Deliver',
    },
    {
      label: 'Client Collaboration',
      value: '1-on-1 Direct',
      context: 'Dedicated specialist attention from brief to launch',
    },
  ],
  services: [
    {
      id: 'svc-web-design',
      slug: 'website-design',
      title: 'Website Design',
      shortDesc:
        'Editorial, conversion-focused UI/UX systems, landing pages, and responsive prototypes tailored to elevate brand credibility.',
      fullDesc:
        'Bespoke website and product interface design crafted around user psychology, typographic clarity, and effortless multi-device navigation.',
      problemsSolved:
        'Eliminates outdated layouts, confusing navigation, weak first impressions, and low visitor-to-inquiry conversion rates.',
      deliverables: [
        'Discovery wireframe & information architecture',
        'Custom responsive UI system (desktop, tablet, mobile)',
        'Interactive Figma prototype & component library',
        'Design tokens, typography scale, and developer handoff specs',
      ],
      benefits: [
        'Immediate executive credibility with prospects and investors',
        'Clearer value proposition that guides visitors toward inquiry',
        'Consistent visual language across every page and campaign',
      ],
    },
    {
      id: 'svc-web-dev',
      slug: 'website-development',
      title: 'Website Development',
      shortDesc:
        'Fast, scalable, full-stack web applications and corporate sites engineered with React, Next.js, TypeScript, and modern databases.',
      fullDesc:
        'End-to-end frontend and backend engineering that transforms ambitious designs into secure, responsive, SEO-ready digital products.',
      problemsSolved:
        'Replaces slow template sites, fragile plugins, broken mobile layouts, and manual data workflows with resilient custom software.',
      deliverables: [
        'Production React / Next.js & TypeScript web application',
        'Secure database integration, auth, and admin dashboards',
        'Technical SEO, Open Graph metadata, and speed optimization',
        'Deployment pipeline setup and post-launch documentation',
      ],
      benefits: [
        'Sub-second perceived performance across desktop and mobile',
        'Full ownership of scalable, maintainable source code',
        'Dynamic content management without touching code',
      ],
    },
    {
      id: 'svc-graphic-design',
      slug: 'graphic-design',
      title: 'Graphic Design',
      shortDesc:
        'High-impact campaign visuals, social media systems, pitch decks, and print-ready brand collateral that command attention.',
      fullDesc:
        'Strategic visual communication assets designed to make your campaigns, product launches, and presentations unmistakably memorable.',
      problemsSolved:
        'Fixes inconsistent social feeds, amateur marketing flyers, and low-contrast promotional assets that fail to stop the scroll.',
      deliverables: [
        'Social media & digital ad campaign kits',
        'Investor pitch decks and corporate profiles',
        'Event banners, packaging, and print-ready artwork',
        'Editable source templates for your internal team',
      ],
      benefits: [
        'Stronger visual recall across digital and print channels',
        'Higher engagement on launches and paid promotions',
        'Cohesive brand polish without agency retainers',
      ],
    },
    {
      id: 'svc-logo-branding',
      slug: 'logo-branding',
      title: 'Logo & Branding',
      shortDesc:
        'Distinctive custom logos, visual identity systems, color palettes, typography pairings, and comprehensive brand guidelines.',
      fullDesc:
        'Complete visual identity architecture engineered to position startups and established businesses with timeless authority.',
      problemsSolved:
        'Resolves generic or forgettable logos, mismatched color usage, and fragmented brand presence across platforms.',
      deliverables: [
        'Primary emblem, wordmark, and responsive logo lockups',
        'Color system (print & digital) and typographic hierarchy',
        'Stationery, social avatars, and brand mockups',
        'Comprehensive Brand Identity Guidelines PDF',
      ],
      benefits: [
        'Instant differentiation in crowded markets',
        'Effortless consistency across web, print, and merch',
        'High-resolution vector assets ready for any scale',
      ],
    },
    {
      id: 'svc-ai-automation',
      slug: 'ai-automation',
      title: 'AI Automation',
      shortDesc:
        'Intelligent workflow orchestration, custom AI assistants, lead qualification pipelines, and automated reporting that save hours weekly.',
      fullDesc:
        'Practical, reliable AI integrations and workflow automations connecting your website, CRM, email, spreadsheets, and support tools.',
      problemsSolved:
        'Eliminates repetitive manual data entry, slow lead response times, and disconnected operational tools.',
      deliverables: [
        'Workflow audit & automation architecture blueprint',
        'Custom AI chat assistants or document processors',
        'Automated CRM, WhatsApp/Email, and webhook pipelines',
        'Monitoring safeguards, error handling, and team training',
      ],
      benefits: [
        'Faster response times to inbound client leads 24/7',
        'Significant reduction in repetitive manual admin tasks',
        'Scalable operations without proportionally adding headcount',
      ],
    },
    {
      id: 'svc-data-analysis',
      slug: 'data-analysis',
      title: 'Data Analysis',
      shortDesc:
        'Clean data modeling, executive KPI dashboards, conversion tracking, and actionable reporting that turn raw numbers into clarity.',
      fullDesc:
        'Structured data cleaning, statistical exploration, and visual reporting dashboards that empower confident business decisions.',
      problemsSolved:
        'Untangles messy spreadsheets, fragmented sales/marketing metrics, and guesswork in performance reviews.',
      deliverables: [
        'Data cleaning, normalization, and validation scripts',
        'Interactive KPI dashboards (Looker, Power BI, or custom web)',
        'Executive summary report with clear strategic insights',
        'Automated recurring data refresh pipelines',
      ],
      benefits: [
        'Immediate visibility into revenue, retention, and bottlenecks',
        'Hours saved preparing weekly or monthly executive reports',
        'Evidence-backed decisions for marketing and operations',
      ],
    },
    {
      id: 'svc-video-editing',
      slug: 'video-editing',
      title: 'Video Editing',
      shortDesc:
        'Sharp commercial promos, brand storytelling reels, motion graphics, sound design, and color-graded edits for web and social.',
      fullDesc:
        'Retention-driven post-production combining narrative pacing, clean motion typography, balanced audio, and cinematic color grading.',
      problemsSolved:
        'Transforms raw, unpolished footage into compelling brand stories that retain viewer attention and drive action.',
      deliverables: [
        'Commercial brand promos, product demos, or YouTube/Reels edits',
        'Custom motion graphics, lower thirds, and kinetic titles',
        'Color correction/grading and audio mastering',
        'Multi-aspect exports (16:9 widescreen, 9:16 vertical, 1:1)',
      ],
      benefits: [
        'Higher viewer retention across landing pages and social feeds',
        'Broadcast-grade visual and audio polish for your brand',
        'Ready-to-publish formats optimized for each platform',
      ],
    },
  ],
  contactEmail: 'solmonix.tech@gmail.com',
  primaryPhone: '+234 916 140 7826',
  altPhone: '+234 906 865 3628',
  whatsappNumber: '+234 916 140 7826',
};

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'estately-vacation-design',
    title: 'ESTATELY — Real Estate & Property Management Platform',
    slug: 'estately-vacation-real-estate',
    category: 'Website Development',
    shortDescription:
      'An intelligent real estate and property management platform engineered to organize luxury residential developments, tenants, rental operations, and portfolio performance.',
    thumbnailUrl: GENERATED_ASSETS.estatelyHero,
    screenshots: [GENERATED_ASSETS.estatelyHero],
    videoUrl: '',
    liveUrl: 'https://vacationdesign.vercel.app',
    clientIndustry: 'Luxury Real Estate & Vacation Properties',
    isDemo: false,
    featured: true,
    published: true,
    overview:
      'ESTATELY is a full-featured real estate and property management web platform designed and built to present luxury residential developments while uniting tenant workflows, rental operations, and portfolio analytics in one seamless experience.',
    challenge:
      'Real estate and vacation property operators needed a flagship digital presence that pairs luxury architectural presentation with structured multi-section workflows across properties, solutions, pricing, and workspace management.',
    solution:
      'Designed and built a high-contrast architectural hero experience alongside dedicated Overview, Properties, Solutions, Features, Pricing, Contact, and Workspace views deployed cleanly on Vercel.',
    outcome:
      'Launched a fast, responsive property management platform showcasing residential developments with clear navigation and immediate conversion paths.',
    tools: ['React', 'TypeScript', 'Tailwind CSS', 'UI/UX Design', 'Vercel'],
    displayOrder: 1,
  },
  {
    id: 'veyora-profesional-design',
    title: 'VEYORA — Architectural Objects, Lighting, Leather & Ceramics',
    slug: 'veyora-architectural-objects-ecommerce',
    category: 'Website Design',
    shortDescription:
      'Editorial architectural commerce platform designed and curated for small-batch acoustic hardware, solid alabaster lighting, hand-thrown stoneware, and vegetable-tanned carry goods.',
    thumbnailUrl: '',
    screenshots: [],
    videoUrl: '',
    liveUrl: 'https://profesionaldesign.vercel.app',
    clientIndustry: 'Architectural Objects & Luxury E-Commerce',
    isDemo: false,
    featured: true,
    published: true,
    overview:
      'VEYORA is a bespoke architectural objects and design e-commerce experience built around EDITION 04 — presenting small-batch acoustic hardware, solid alabaster lighting, brushed bronze fixtures, hand-thrown stoneware, and full-grain vegetable-tanned carry goods with restrained editorial precision.',
    challenge:
      'Design-led home and object brands need an elevated digital storefront that conveys material craft, tactile warmth, and architectural calm without noisy promotional clutter.',
    solution:
      'Designed and built an editorial split-hero commerce experience pairing refined serif typography with clean collection browsing, curated Shop and New Arrivals pathways, and fast Vercel deployment.',
    outcome:
      'Delivered a cohesive luxury object storefront with immediate hero storytelling and clear navigation into full collections and product exploration.',
    tools: ['React', 'TypeScript', 'Tailwind CSS', 'E-Commerce UI/UX', 'Vercel'],
    displayOrder: 2,
  },
  {
    id: 'demo-fintech-platform',
    title: 'Meridian Treasury — B2B Financial Platform',
    slug: 'meridian-treasury-platform',
    category: 'Website Development',
    shortDescription:
      'Demonstration full-stack corporate treasury portal with real-time multi-currency cashflow views, role-based approvals, and responsive mobile parity.',
    thumbnailUrl: GENERATED_ASSETS.fintechWeb,
    screenshots: [GENERATED_ASSETS.fintechWeb, GENERATED_ASSETS.heroComposition],
    videoUrl: '',
    liveUrl: '',
    clientIndustry: 'Financial Technology (Demo Case Study)',
    isDemo: true,
    featured: true,
    published: true,
    overview:
      'A demonstration B2B treasury and financial analytics web application designed to showcase SOLMONIX TECHNOLOGY’s ability to engineer clean, data-dense, responsive SaaS interfaces.',
    challenge:
      'Financial controllers often struggle with fragmented banking portals and cluttered spreadsheet exports that obscure daily liquidity across accounts.',
    solution:
      'Architected a unified React + TypeScript interface featuring tabular numeric alignment, instant cashflow breakdowns, role-gated approval queues, and responsive mobile review cards.',
    outcome:
      'Demonstrates a cohesive end-to-end financial UI system ready for production API integration, strict access controls, and fast executive reporting.',
    tools: ['React', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'Chart Architecture'],
    displayOrder: 3,
  },
  {
    id: 'demo-nova-brand-identity',
    title: 'Nova Architectural — Complete Brand Identity',
    slug: 'nova-architectural-brand-identity',
    category: 'Logo & Branding',
    shortDescription:
      'Demonstration corporate brand identity system encompassing geometric monogram design, monochrome & navy stationery, and a structured brand guidelines monograph.',
    thumbnailUrl: GENERATED_ASSETS.brandIdentity,
    screenshots: [GENERATED_ASSETS.brandIdentity],
    videoUrl: '',
    liveUrl: '',
    clientIndustry: 'Architecture & Advisory (Demo Case Study)',
    isDemo: true,
    featured: true,
    published: true,
    overview:
      'A demonstration brand identity suite crafted to illustrate precision monogram design, tactile print collateral, and strict brand governance.',
    challenge:
      'Modern advisory firms require a visual identity that communicates authority equally well on embossed stationery, architectural signage, and digital screens.',
    solution:
      'Developed an interlocking geometric emblem, disciplined Midnight Navy and brushed silver palette, clear-space rules, and ready-to-print business card & monograph templates.',
    outcome:
      'Showcases complete visual consistency across print and digital surfaces backed by a clear, actionable brand guidelines specification.',
    tools: ['Adobe Illustrator', 'InDesign', 'Typography Systems', 'Print Production'],
    displayOrder: 4,
  },
  {
    id: 'demo-ai-workflow-engine',
    title: 'PulseFlow — AI Lead Qualification & Ops Automation',
    slug: 'pulseflow-ai-automation',
    category: 'AI Automation',
    shortDescription:
      'Demonstration intelligent workflow pipeline integrating Gemini AI classification, automated CRM routing, and instant client brief summarization.',
    thumbnailUrl: GENERATED_ASSETS.aiAutomation,
    screenshots: [GENERATED_ASSETS.aiAutomation],
    videoUrl: '',
    liveUrl: '',
    clientIndustry: 'B2B Operations & Services (Demo Case Study)',
    isDemo: true,
    featured: true,
    published: true,
    overview:
      'A demonstration AI automation architecture built to eliminate manual lead triage, accelerate response speed, and keep operational dashboards synchronized.',
    challenge:
      'Growing service businesses lose qualified leads when inbound inquiries sit uncategorized in inboxes for hours or require repetitive manual formatting.',
    solution:
      'Designed an event-driven workflow combining structured LLM parsing, automated urgency & budget scoring, calendar routing, and real-time operational telemetry.',
    outcome:
      'Demonstrates how bespoke AI orchestration turns unstructured inquiry messages into structured, actionable project records in seconds.',
    tools: ['Gemini API', 'Node.js', 'Webhook Pipelines', 'TypeScript', 'Firestore'],
    displayOrder: 5,
  },
  {
    id: 'demo-commercial-showreel',
    title: 'Vanguard Launch — Commercial Brand Film Edit',
    slug: 'vanguard-commercial-film-edit',
    category: 'Video Editing',
    shortDescription:
      'Demonstration widescreen commercial edit featuring precision pacing, custom color grading, multi-track audio mastering, and clean motion typography.',
    thumbnailUrl: GENERATED_ASSETS.videoEditing,
    screenshots: [GENERATED_ASSETS.videoEditing],
    videoUrl: '',
    liveUrl: '',
    clientIndustry: 'Media & Product Launch (Demo Case Study)',
    isDemo: true,
    featured: true,
    published: true,
    overview:
      'A demonstration commercial post-production showcase highlighting narrative pacing, calibrated color grading, and multi-format brand storytelling.',
    challenge:
      'Raw product and studio footage often lacks tonal consistency, rhythmic momentum, and clear visual hierarchy for social and landing-page embeds.',
    solution:
      'Executed a calibrated Rec.709 color pass, multi-track dialogue & ambient sound mix, subtle kinetic title cards, and platform-tailored 16:9 and 9:16 deliverables.',
    outcome:
      'Delivers a polished, broadcast-ready commercial showcase engineered to hold viewer attention on flagship product pages.',
    tools: ['DaVinci Resolve', 'Adobe Premiere Pro', 'After Effects', 'Audio Mastering'],
    displayOrder: 6,
  },
  {
    id: 'demo-editorial-web-design',
    title: 'Aether Studio — Editorial SaaS Web Design',
    slug: 'aether-studio-web-design',
    category: 'Website Design',
    shortDescription:
      'Demonstration multi-screen UI/UX design system built with bold typographic rhythm, dark/light surface contrast, and high-converting lead capture flows.',
    thumbnailUrl: GENERATED_ASSETS.heroComposition,
    screenshots: [GENERATED_ASSETS.heroComposition, GENERATED_ASSETS.fintechWeb],
    videoUrl: '',
    liveUrl: '',
    clientIndustry: 'Digital Products & SaaS (Demo Case Study)',
    isDemo: true,
    featured: false,
    published: true,
    overview:
      'A demonstration UI/UX web design concept illustrating how editorial spacing, restrained accent color, and clear device mockups elevate software positioning.',
    challenge:
      'Software startups often blend together behind generic gradient templates that fail to explain the product clearly within the first five seconds.',
    solution:
      'Crafted an asymmetric two-column hero system, modular component tokens, interactive prototype states, and an intuitive mobile navigation hierarchy.',
    outcome:
      'Establishes a sharp, authoritative visual presence tailored to convert technical buyers and executive stakeholders.',
    tools: ['Figma', 'Design Tokens', 'Responsive Grid Systems', 'UX Copywriting'],
    displayOrder: 7,
  },
  {
    id: 'demo-analytics-intelligence',
    title: 'Kestrel Retail — Revenue & Cohort Data Analysis',
    slug: 'kestrel-retail-data-analysis',
    category: 'Data Analysis',
    shortDescription:
      'Demonstration executive analytics and customer retention study transforming fragmented multi-channel sales exports into clear cohort & margin insights.',
    thumbnailUrl: GENERATED_ASSETS.fintechWeb,
    screenshots: [GENERATED_ASSETS.fintechWeb, GENERATED_ASSETS.aiAutomation],
    videoUrl: '',
    liveUrl: '',
    clientIndustry: 'E-Commerce & Retail (Demo Case Study)',
    isDemo: true,
    featured: false,
    published: true,
    overview:
      'A demonstration data analysis workflow illustrating how raw transaction logs can be normalized into actionable customer lifetime value and margin dashboards.',
    challenge:
      'Retail operators frequently track orders, ad spend, and refunds across separate spreadsheets, masking true net profitability by channel.',
    solution:
      'Built a repeatable cleaning and aggregation model paired with cohort retention curves, SKU margin rankings, and weekly anomaly alerts.',
    outcome:
      'Transforms raw multi-sheet exports into a single source of analytical truth for inventory and marketing allocation.',
    tools: ['Python', 'SQL', 'Power BI', 'Excel / Data Modeling'],
    displayOrder: 8,
  },
  {
    id: 'demo-campaign-graphic-kit',
    title: 'Solstice Summit — Campaign Graphic Design System',
    slug: 'solstice-summit-graphic-design',
    category: 'Graphic Design',
    shortDescription:
      'Demonstration multi-channel visual campaign kit spanning keynote speaker cards, digital display banners, presentation decks, and print collateral.',
    thumbnailUrl: GENERATED_ASSETS.brandIdentity,
    screenshots: [GENERATED_ASSETS.brandIdentity],
    videoUrl: '',
    liveUrl: '',
    clientIndustry: 'Corporate Events & Marketing (Demo Case Study)',
    isDemo: true,
    featured: false,
    published: true,
    overview:
      'A demonstration graphic design system built to maintain crisp visual discipline across dozens of social, web, and print deliverables.',
    challenge:
      'Multi-day launches and summits require high-volume visual assets produced quickly without sacrificing typographic balance or brand consistency.',
    solution:
      'Constructed a modular grid framework with reusable master templates for social announcements, slide decks, stage backdrops, and digital badges.',
    outcome:
      'Enables rapid rollout of unified campaign creatives across every marketing channel.',
    tools: ['Adobe Photoshop', 'Illustrator', 'Figma', 'Layout Grids'],
    displayOrder: 9,
  },
];

export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'placeholder-slot-1',
    clientName: 'Client Feedback Slot 01',
    role: 'Editable Placeholder',
    company: 'Manage in Admin Dashboard',
    quote:
      'This dedicated space is reserved for verified client feedback. Once you complete or log a client engagement, replace this placeholder with their authentic review in the Admin Dashboard.',
    projectType: 'Website Design & Development',
    isPlaceholder: true,
    published: true,
    displayOrder: 1,
  },
  {
    id: 'placeholder-slot-2',
    clientName: 'Client Feedback Slot 02',
    role: 'Editable Placeholder',
    company: 'Manage in Admin Dashboard',
    quote:
      'SOLMONIX TECHNOLOGY never publishes fabricated reviews. Use the Testimonials manager in your private Admin Dashboard to add, edit, or unpublish genuine client endorsements anytime.',
    projectType: 'Logo & Brand Identity',
    isPlaceholder: true,
    published: true,
    displayOrder: 2,
  },
  {
    id: 'placeholder-slot-3',
    clientName: 'Client Feedback Slot 03',
    role: 'Editable Placeholder',
    company: 'Manage in Admin Dashboard',
    quote:
      'Ready for your next verified client outcome story—covering challenge, collaboration experience, and measurable business results.',
    projectType: 'AI Automation & Analytics',
    isPlaceholder: true,
    published: true,
    displayOrder: 3,
  },
];
