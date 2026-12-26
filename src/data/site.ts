/** Everything on the site comes from this file. */

export type Job = {
  role: string;
  company: string;
  /** Path to a logo in /public, e.g. '/logos/traton.svg'. Until set, the first letter shows. */
  logo?: string;
  place: string;
  period: string;
};

export type Site = {
  /** While true, the site asks search engines not to list it. */
  draft: boolean;
  name: string;
  /** Used in the menu, where space is tight. */
  role: string;
  /** Shown next to the role, with a pin. */
  location: string;
  /** The description search engines and link previews show. */
  intro: string;
  /** Put the PDF in /public and set this to '/cv.pdf' to show a "Read my CV" button under "Say hello." */
  cv?: string;
  links: { label: string; url: string }[];
  /** Newest first, as on the timeline. */
  jobs: Job[];
  thesis: { title: string; /** Where people can read it. */ url: string; /** The first page, in public/. */ cover: string; company: string; logo?: string; place: string; period: string; };
  about: { /** The words in {braces} get a small picture: capture, validate, deliver. */ lead: string; text: string; /** Four points on one line. */ focus: string[] };
  /** The line under "Say hello." */
  invite: string;
  /** One row each, with up to six tools to a line. */
  skills: { area: string; tools: string[] }[];
  /** Exactly two, newest first. The position places it on the map. */
  education: { level: string; subject: string; school: string; country: string; /** Three-letter country code. */ code: string; /** Middle of the country, where the pin goes. */ lat: number; lng: number }[];
  languages: { hello: string; name: string; level: string }[];
};

export const site: Site = {
  draft: false,
  name: 'Joshyka Jothi Singaaravadivelu',
  role: 'Software engineer',
  location: 'Stockholm, Sweden',
  intro:
    'Software engineer in Stockholm with 5+ years of experience building logging platforms that capture, validate and deliver high-bandwidth data from edge to cloud.',
  links: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/joshykajothi' },
    { label: 'GitHub', url: 'https://github.com/joshyka' },
  ],

  jobs: [
    {
      role: 'Software Engineer',
      company: 'TRATON Group',
      place: 'Stockholm',
      period: 'Aug 2025 to now',
    },
    {
      role: 'Software Engineer',
      company: 'Volvo Cars',
      place: 'Gothenburg',
      period: 'Sep 2022 to Aug 2025',
    },
    {
      role: 'Junior Engineer',
      company: 'New Minds',
      place: 'Gothenburg',
      period: 'Jul 2021 to Sep 2022',
    },
  ],

  thesis: {
    title: 'Energy Efficiency of Convolutional Neural Network Inference on FPGAs and Accelerated GPUs',
    url: 'https://hdl.handle.net/20.500.12380/304178',
    cover: '/thesis.webp',
    company: 'Volvo Cars',
    place: 'Gothenburg',
    period: 'Jan to Jun 2021',
  },

  about: {
    lead: 'I build platforms that {capture}, {validate} and {deliver} high-bandwidth data from edge to cloud.',
    text: '5+ years of experience in real-time data logging systems.',
    focus: ['System Design', 'Data Validation', 'Monitoring and Observability', 'Agentic Workflow'],
  },
  invite: 'Always open to exchanging ideas about data systems, and to new opportunities.',

  skills: [
    { area: 'Programming', tools: ['Python', 'C/C++', 'Go', 'SQL', 'Bash', 'JavaScript'] },
    { area: 'Data and cloud', tools: ['Kafka', 'Databricks', 'AWS S3'] },
    { area: 'Infrastructure and CI/CD', tools: ['Linux', 'Docker', 'Ansible', 'Git', 'GitLab CI', 'GitHub Actions'] },
    { area: 'Observability', tools: ['OpenTelemetry', 'Prometheus', 'Loki', 'Grafana'] },
    { area: 'AI-assisted development', tools: ['Claude Code', 'Codex', 'GitHub Copilot'] },
  ],
  education: [
    { level: 'MSc', subject: 'Embedded Electronic System Design', school: 'Chalmers University of Technology', country: 'Sweden', code: 'SWE', lat: 62, lng: 15.5 },
    { level: 'BTech', subject: 'Electronics and Communication Engineering', school: 'Pondicherry University', country: 'India', code: 'IND', lat: 22.5, lng: 79 },
  ],
  languages: [
    { hello: 'Hello', name: 'English', level: 'Fluent' },
    { hello: 'Hej', name: 'Swedish', level: 'SFI C' },
  ],
};
