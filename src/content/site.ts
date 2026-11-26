import type { Project } from '@/components/project-card';
// Replace placeholders only with client-approved content and imagery.
export const projects: Omit<Project, 'projectLabel' | 'details'>[] = [
  {
    // Restore the client name only after portfolio publication is confirmed.
    title: 'Selected project',
    number: '01',
    status: 'Preview pending',
    placeholder: 'Project imagery to be added',
    tone: 'violet',
  },
  {
    title: 'Bon Marché',
    caseStudySlug: 'bon-marche-pos',
    number: '02',
    status: 'Preview pending',
    placeholder: 'Project imagery to be added',
    tone: 'blue',
  },
];
export const services = [
  {
    number: '01',
    title: 'Figma / Adobe XD to Code',
    description:
      'Turning existing layouts into responsive, interactive websites while preserving the original visual direction.',
    code: '</>',
  },
  {
    number: '02',
    title: 'Responsive Website Development',
    description:
      'Building adaptable websites with polished interactions, reusable components, and attention to performance.',
    code: '↔',
  },
  {
    number: '03',
    title: 'Website Design & Development',
    description:
      "Starting without a finished layout? I can help shape the interface and build the website, depending on the project's scope.",
    code: '{ }',
  },
  {
    number: '04',
    title: 'Website Interface Improvements',
    description:
      'Refining existing websites through better usability, layout consistency, responsiveness, and interaction details.',
    code: '⌘',
  },
];
// Intentionally no guessed email addresses, handles, or profile URLs.
