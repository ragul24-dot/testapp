import { LostFoundReport } from './types';

const now = Date.now();

export const INITIAL_REPORTS: LostFoundReport[] = [
  {
    id: 'rep-1',
    type: 'lost',
    status: 'open',
    category: 'pets',
    title: 'Golden tabby cat with blue collar',
    description:
      'Friendly indoor cat named Milo slipped out near the corner bakery around 7:30 AM. Wearing a reflective blue collar without a bell.',
    neighbourhood: 'Oakwood Park',
    locationHint: 'Near Elm St & 4th Ave Bakery',
    reportedAt: new Date(now - 35 * 60_000).toISOString(),
    reporterName: 'Ananya R.',
    contactHint: 'DM or call local community desk #14',
  },
  {
    id: 'rep-2',
    type: 'found',
    status: 'open',
    category: 'keys',
    title: 'Set of 3 house keys with brass tag',
    description:
      'Found on the wooden bench beside the north playground gate. Has a small green rubber sleeve on one key and a blank brass tag.',
    neighbourhood: 'Oakwood Park',
    locationHint: 'North Playground Bench',
    reportedAt: new Date(now - 3 * 3_600_000).toISOString(),
    reporterName: 'Karthik M.',
    contactHint: 'Left with park security kiosk',
  },
  {
    id: 'rep-3',
    type: 'lost',
    status: 'open',
    category: 'wallet',
    title: 'Brown leather bi-fold wallet',
    description:
      'Lost while cycling back from the grocery market. Contains transit pass and student ID.',
    neighbourhood: 'Maple Grove',
    locationHint: 'Maple Market bike rack',
    reportedAt: new Date(now - 7 * 3_600_000).toISOString(),
    reporterName: 'Dev P.',
    contactHint: 'Reachable via Findora Neighbourhood Desk',
  },
  {
    id: 'rep-4',
    type: 'found',
    status: 'resolved',
    category: 'electronics',
    title: 'White wireless earbuds charging case',
    description:
      'Picked up near the bus shelter opposite Central Library. Returned to owner after serial check.',
    neighbourhood: 'Cedar Lane',
    locationHint: 'Central Library Bus Stop',
    reportedAt: new Date(now - 26 * 3_600_000).toISOString(),
    reporterName: 'Meera S.',
    contactHint: 'Reunited with owner',
  },
];
