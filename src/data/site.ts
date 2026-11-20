/**
 * Site-wide content that isn't a project. Edit here; layouts read from it.
 * Privacy: never add a phone number or street address / ZIP to this file.
 */
export const SITE = {
  name: 'Jose Perez Flores',
  shortName: 'JPF',
  url: 'https://josemflores.github.io',
  title: 'Jose Perez Flores — Electrical Engineering @ UT Arlington',
  description:
    'Electrical Engineering junior at UT Arlington (4.0 GPA) building hardware: analog circuits, PCBs, FPGA/HDL, and embedded systems. Seeking semiconductor, power electronics, and embedded internships.',
  headline: 'Electrical Engineering @ UT Arlington',
  focus: 'Semiconductors · Power electronics · Embedded systems',
  location: 'Fort Worth / Dallas, TX',
  github: 'https://github.com/josemflores',
  githubHandle: 'josemflores',
  // TODO: Jose — paste your LinkedIn profile URL here, e.g. 'https://www.linkedin.com/in/your-handle'
  linkedin: '',
  // Email is stored split + reversed and assembled in the browser (see EmailLink.astro).
  emailUserReversed: '6271pmj',
  emailDomainReversed: 'ude.atu.svam',
  workAuth: 'U.S. Permanent Resident — no visa sponsorship required',
};

export const NAV = [
  { href: '/projects', label: 'Projects' },
  { href: '/research', label: 'Research' },
  { href: '/about', label: 'About' },
  { href: '/resume', label: 'Resume' },
] as const;

export const STATS = [
  { value: '4.0', label: 'GPA', note: 'President’s & Dean’s List' },
  { value: '61', label: 'Credit hrs', note: 'Junior standing' },
  { value: '5th', label: 'HackUTA 2026', note: '24-hour hackathon' },
  { value: '2', label: 'Research groups', note: 'Gong Group · ACM' },
] as const;

export const EDUCATION = {
  school: 'The University of Texas at Arlington',
  degree: 'B.S. Electrical Engineering',
  expected: 'Expected Fall 2028',
  gpa: '4.0 / 4.0',
  credits: '61 credit hours completed (junior standing)',
  honors: ['President’s List', 'College of Engineering Dean’s List'],
  scholarships: [
    'Maverick Scholarship ($8,000/yr, renewable)',
    'Samuel Quinn EE Scholarship ($2,200/yr, renewable)',
  ],
  coursework: [
    'Embedded Systems',
    'Circuit Analysis',
    'Digital Circuits & Systems',
    'Passive and Active Devices',
    'Electronics',
  ],
};

export const SKILLS = [
  {
    group: 'Hardware & HDL',
    items: [
      'Verilog',
      'VHDL',
      'KiCad PCB design',
      'LTspice',
      'Multisim',
      'Xilinx Vivado',
      'Intel Quartus',
      'FPGA (Artix-7, MAX 10)',
      'Schematic capture',
      'Computer architecture',
      'Power electronics',
    ],
  },
  {
    group: 'Programming & Platforms',
    items: [
      'C',
      'C++',
      'Python (PCAP certified)',
      'MATLAB',
      'ARM Cortex-M4 (TM4C123)',
      'Arduino',
      'ESP32',
      'LabVIEW',
      'Git / GitHub',
    ],
  },
  {
    group: 'Lab & Test',
    items: [
      'Oscilloscopes',
      'Function generators',
      'DMMs',
      'Through-hole soldering',
      'SMD soldering',
      'PCB milling',
    ],
  },
] as const;

export const EXPERIENCE = [
  {
    role: 'PLTL Leader, Calculus II',
    org: 'The University of Texas at Arlington',
    dates: 'Aug 2026 – Present',
    points: [
      'Lead weekly Peer-Led Team Learning sessions on integration techniques, sequences, and series.',
      'Coordinate with Math Department faculty to align problem sets with student pace.',
    ],
  },
  {
    role: 'Peer Tutor',
    org: 'The University of Texas at Arlington',
    dates: '',
    // TODO: Jose — add dates and subjects for peer tutoring.
    points: ['Tutor fellow students in math and engineering coursework.'],
  },
  {
    role: 'Computer Technician Intern',
    org: 'Northwest Independent School District',
    dates: 'Aug 2024 – Aug 2025 · May 2026 – Aug 2026',
    points: [
      'Resolved 1,000+ tickets across hardware diagnostics and software troubleshooting.',
      'Raised campus faculty satisfaction ratings 10% by refining support protocols and building a centralized IT knowledge base.',
    ],
  },
] as const;

export const INVOLVEMENT = [
  'IEEE Student Member',
  'ACM at UTA — Undergraduate Researcher',
  'AutonoBots UTA — Robotics',
] as const;
