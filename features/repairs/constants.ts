export const COMPLAINT_OPTIONS = [
  'Screen Damage',
  'Not powering On',
  'Forgot Password',
  'Unlocking issues',
  'Motherboard Issues',
  'Not reading simcard',
  'Network issues',
  'Sign-in issues',
  'Hanging',
  'Software issues',
  'Liquid Damage',
  'Battery issues',
  'Overheating',
  'Other Repairs',
] as const;

export const OTHER_REPAIR_ISSUES = [
  'Speaker',
  'Mouth Piece',
  'Ear Piece',
  'Charging Issues',
  'Earphone Jack',
  'Camera',
  'Device Restarting',
  'Fingerprint issues',
  'Advertisement issues',
  'Factory reset',
  'Stuck at start interface',
  'Contacts disappearing',
  'Unable to make calls',
] as const;

export const OTHER_REPAIR_PREFIX = 'Other Repairs: ';

export const SOLUTION_OPTIONS = [
  'software updated',
  'PCBA REPLACED',
  'SUB-PCBA REPLACED',
  'RE-ASSEMBLED',
  'SPEAKER REPLACED',
  'SCREEN REPLACED',
  'BATTERY REPLACED',
  'CHARGING PORT REPLACED',
  'CAMERA REPLACED',
  'EARPIECE REPLACED',
  'MOUTHPIECE REPLACED',
  'FACTORY RESET',
  'NETWORK CONFIGURED',
  'SIM READER REPAIRED',
  'OS REINSTALLED',
  'PASSWORD RESET',
  'DEVICE UNLOCKED',
  'LIQUID CLEANED',
  'FIRMWARE UPDATED',
  'SWAPPED',
] as const;

export const OTHER_SOLUTION = 'Other';

export function splitComplaint(value: string | null | undefined) {
  const complaint = value || '';
  if (!complaint.startsWith(OTHER_REPAIR_PREFIX)) {
    return { category: complaint, otherIssue: '' };
  }
  return {
    category: 'Other Repairs',
    otherIssue: complaint.slice(OTHER_REPAIR_PREFIX.length),
  };
}
