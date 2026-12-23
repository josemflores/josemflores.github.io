/**
 * Site-wide content that isn't a project. Edit here; layouts read from it.
 * Privacy: never add a phone number or street address / ZIP to this file.
 * Source of truth for bio facts: public/resume.pdf (Dec 23, 2026).
 */
export const SITE = {
  name: 'Jose Perez Flores',
  shortName: 'JPF',
  url: 'https://josemflores.github.io',
  title: 'Jose Perez Flores — Electrical Engineering @ UT Arlington',
  description:
    'Electrical Engineering junior at UT Arlington (4.00 GPA, Materials Science & Engineering minor) building hardware: analog circuits, PCBs, FPGA/HDL, and embedded systems. Seeking semiconductor, power electronics, and embedded internships.',
  headline: 'Electrical Engineering @ UT Arlington',
  focus: 'Semiconductors · Power electronics · Embedded systems',
  location: 'Fort Worth / Dallas, TX',
  github: 'https://github.com/josemflores',
  githubHandle: 'josemflores',
  linkedin: 'https://www.linkedin.com/in/joseperezflores/',
  // Email is stored split + reversed and assembled in the browser (see EmailLink.astro).
  emailUserReversed: '6271pmj',
  emailDomainReversed: 'ude.atu.svam',
  workAuth: 'U.S. Permanent Resident — no visa sponsorship required',
};

export const NAV = [
  { href: '/', label: 'home' },
  { href: '/projects', label: 'projects' },
  { href: '/research', label: 'research' },
  { href: '/about', label: 'about' },
  { href: '/resume', label: 'resume' },
] as const;

export const STATS = [
  { value: '4.00', label: 'GPA', note: 'President’s & Dean’s List' },
  { value: 'MSE', label: 'Minor', note: 'Materials Science & Eng.' },
  { value: '5th', label: 'HackUTA 2026', note: '24-hour hackathon' },
  { value: '2', label: 'Research groups', note: 'Gong Group · ACM' },
] as const;

export const EDUCATION = {
  school: 'The University of Texas at Arlington',
  degree: 'B.S. Electrical Engineering',
  minor: 'Minor in Materials Science and Engineering',
  expected: 'Expected Dec 2028',
  gpa: '4.00 / 4.00',
  credits: 'Junior standing',
  honors: [
    'President’s List (Spring 2026, Fall 2026)',
    'College of Engineering Dean’s List',
  ],
  scholarships: [
    'Maverick Scholarship ($8,000/yr, renewable)',
    'Samuel Quinn EE Scholarship ($2,200/yr, renewable)',
  ],
  coursework: [
    'Electronics I',
    'Active and Passive Devices',
    'Modern Physics',
    'Digital Circuits and Systems',
  ],
  upcoming: [
    'Organic Photonics and Electronics',
    'Electromagnetics',
    'Circuit Analysis II',
    'Signals and Systems',
  ],
};

export const SKILLS = [
  {
    group: 'Hardware & EDA',
    items: [
      'KiCad PCB design',
      'LTspice',
      'Multisim',
      'Xilinx Vivado',
      'Intel Quartus',
      'FPGA (Artix-7, MAX 10)',
    ],
  },
  {
    group: 'Programming & HDL',
    items: [
      'C',
      'C++',
      'Python (PCAP certified)',
      'MATLAB',
      'LabVIEW',
      'Verilog',
      'VHDL',
      'Git',
    ],
  },
  {
    group: 'Microcontrollers',
    items: ['ARM Cortex-M4 (TM4C123)', 'MSP430', 'ESP32', 'Arduino'],
  },
  {
    group: 'Lab & Test',
    items: [
      'Spin coating',
      'Glovebox',
      'J-V testing',
      'Oscilloscope',
      'Function generator',
      'DMM',
      'SMD soldering',
      'PCB milling',
    ],
  },
] as const;

export const LANGUAGES = ['English', 'Spanish'] as const;

export const EXPERIENCE = [
  {
    role: 'PLTL Leader, Calculus II',
    org: 'The University of Texas at Arlington',
    dates: 'Aug 2026 – Present',
    points: [
      'Lead weekly 9-student PLTL sessions on integration, sequences, and series.',
      'Align problem sets with Math faculty so sessions track the course pace.',
    ],
  },
  {
    role: 'Computer Technician Intern',
    org: 'Northwest Independent School District',
    dates: 'Aug 2024 – Aug 2025 · May 2026 – Aug 2026',
    points: [
      'Resolved 1,000+ hardware and software tickets.',
      'Raised faculty satisfaction 10% by refining support protocols.',
      'Tracked device inventory in an Excel log.',
    ],
  },
] as const;

export const INVOLVEMENT = [
  'HackUTA 2026 — 5th place (Ohmyssey)',
  'IEEE Student Member',
  'ACM at UTA',
  'AutonoBots UTA',
] as const;
