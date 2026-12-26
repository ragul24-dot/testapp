import { AppIconName } from '../../components';

export interface OnboardingSlide {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  description: string;
  icon: AppIconName;
  accentLabel: string;
  bullets: string[];
}

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: 'report',
    stepNumber: 1,
    title: 'Report a Lost or Found Item',
    subtitle: 'Share details in seconds',
    description:
      'Whether you misplaced your keys on a morning walk or spotted a stray pet, post a clear report so your neighbours know right away.',
    icon: 'megaphone-outline',
    accentLabel: 'Quick & Structured',
    bullets: [
      'Choose Lost or Found and pick an item category',
      'Add a nearby landmark instead of your exact home address',
      'Include distinguishing marks so owners recognize it fast',
    ],
  },
  {
    id: 'connect',
    stepNumber: 2,
    title: 'Connect with Nearby Residents',
    subtitle: 'Powered by local neighbours',
    description:
      'Stay updated on active reports around your streets. Search by landmark, filter by item status, and reach out to neighbours nearby.',
    icon: 'people-outline',
    accentLabel: 'Community Feed',
    bullets: [
      'Filter reports by Lost, Found, or Reunited',
      'Search streets, parks, and local spots instantly',
      'Keep your feed focused on your home neighbourhood',
    ],
  },
  {
    id: 'recover',
    stepNumber: 3,
    title: 'Safely Recover Belongings',
    subtitle: 'Trust & privacy at every handoff',
    description:
      'Coordinate returns with confidence. Verify ownership details first, meet in public community spots, and mark items Reunited.',
    icon: 'shield-checkmark-outline',
    accentLabel: 'Safe Handoffs',
    bullets: [
      'Ask for a unique detail before confirming ownership',
      'Meet in busy public places like cafes, parks, or libraries',
      'Tap Mark as Reunited to update the neighbourhood',
    ],
  },
];
