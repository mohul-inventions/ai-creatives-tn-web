import type { LucideIcon } from 'lucide-react';
import {
  Sparkles,
  Cpu,
  Smartphone,
  ScanEye,
  Target,
  MessageSquare,
  Compass,
  Layers,
  Code2,
  Rocket,
} from 'lucide-react';

export interface WhyChooseItem {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

export const whyChooseUsData: WhyChooseItem[] = [
  {
    id: 'creative-approach',
    title: 'Creative Approach',
    description:
      'Every brand has a distinct voice. We craft original visual directions rather than recycling generic templates.',
    icon: Sparkles,
  },
  {
    id: 'modern-technology',
    title: 'Modern Technology',
    description:
      'Built with clean React, TypeScript, and modern motion systems for fast load times and reliable performance.',
    icon: Cpu,
  },
  {
    id: 'responsive-design',
    title: 'Responsive Design',
    description:
      'Pixel-tested across mobile, tablet, laptop, and desktop viewports so your brand looks sharp everywhere.',
    icon: Smartphone,
  },
  {
    id: 'attention-to-detail',
    title: 'Attention to Detail',
    description:
      'From typography and contrast ratios to micro-interactions, every detail is tuned for a refined finish.',
    icon: ScanEye,
  },
  {
    id: 'business-focused',
    title: 'Business-Focused Solutions',
    description:
      'Design with purpose — structured around clarity, customer trust, and measurable inquiry conversion.',
    icon: Target,
  },
  {
    id: 'transparent-communication',
    title: 'Transparent Communication',
    description:
      'Clear project milestones, defined revision rounds, and direct updates via WhatsApp, Instagram, and email.',
    icon: MessageSquare,
  },
];

export interface ProcessStep {
  step: string;
  title: string;
  subtitle: string;
  description: string;
  icon: LucideIcon;
}

export const processSteps: ProcessStep[] = [
  {
    step: '01',
    title: 'Discover',
    subtitle: 'Understand your brand & goals',
    description:
      'We listen to your story, audience, and objectives to define a clear creative direction and project scope.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Design',
    subtitle: 'Craft visuals & interactive UI',
    description:
      'We shape typography, color, layout, and brand creatives into cohesive concepts for your review and feedback.',
    icon: Layers,
  },
  {
    step: '03',
    title: 'Develop',
    subtitle: 'Engineer with clean code',
    description:
      'Approved designs are built into responsive, accessible, motion-enhanced web experiences or print-ready assets.',
    icon: Code2,
  },
  {
    step: '04',
    title: 'Deliver',
    subtitle: 'Launch, verify & hand over',
    description:
      'We test across devices, polish every interaction, and deliver production-ready files or live web builds.',
    icon: Rocket,
  },
];

export interface TeamMemberProfile {
  id: string;
  name: string;
  designation: string;
  studioName: string;
  location: string;
  photoPath: string;
  bio: string;
  focusAreas: string[];
  portfolioUrl?: string;
  agencyInstagramUrl?: string;
  /**
   * Keep personal contact details separate and disabled unless explicitly authorized
   * for public display.
   */
  authorizedPublicEmail?: string;
}

/**
 * Central editable Team Leadership data.
 * Do not add personal phone numbers or unauthorized emails here.
 */
export const teamLeadership: TeamMemberProfile[] = [
  {
    id: 'founder-mohul-ram',
    name: 'C R Mohul Ram',
    designation: 'Founder – AI CREATIVES TN',
    studioName: 'AI CREATIVES TN',
    location: 'Tamil\u00A0Nadu, India',
    photoPath: '/founder.jpg',
    portfolioUrl: 'https://portfolio-eumk.vercel.app/',
    agencyInstagramUrl: 'https://www.instagram.com/aicr.eativestn/',
    bio: 'Leading creative direction, brand identity, and modern frontend web experiences at AI CREATIVES TN — helping businesses build a distinct, credible digital presence.',
    focusAreas: [
      'Creative Direction',
      'Brand Identity & Posters',
      'Frontend Web Experiences',
    ],
  },
  {
    id: 'cofounder-chaarushree',
    name: 'D. Chaarushree',
    designation: 'Co-Founder – AI CREATIVES TN',
    studioName: 'AI CREATIVES TN',
    location: 'Tamil\u00A0Nadu, India',
    photoPath: '/cofounder.jpg',
    agencyInstagramUrl: 'https://www.instagram.com/aicr.eativestn/',
    bio: 'Co-leading brand strategy, creative coordination, and client-focused digital solutions at AI CREATIVES TN.',
    focusAreas: [
      'Brand Strategy',
      'Creative Coordination',
      'Client Collaboration',
    ],
    authorizedPublicEmail: '',
  },
  {
    id: 'cto-kannan-c',
    name: 'Kannan C',
    designation: 'Chief Technology Officer (CTO)',
    studioName: 'AI CREATIVES TN',
    location: 'Tamil\u00A0Nadu, India',
    photoPath: '/cto.jpg',
    agencyInstagramUrl: 'https://www.instagram.com/aicr.eativestn/',
    bio: 'Overseeing technical architecture, web engineering reliability, and digital system execution at AI CREATIVES TN.',
    focusAreas: [
      'Technical Architecture',
      'Web Engineering',
      'System Reliability',
    ],
    authorizedPublicEmail: '',
  },
];
