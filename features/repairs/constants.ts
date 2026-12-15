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

export const DEFAULT_CITIES = [
  { value: 'NAIROBI', region: 'NAIROBI S.C' },
  { value: 'KISUMU', region: 'KISUMU S.C' },
  { value: 'NAKURU', region: 'NAKURU S.C' },
  { value: 'KAKAMEGA', region: 'KAKAMEGA S.C' },
  { value: 'KISII', region: 'KISII S.C' },
  { value: 'MOMBASA', region: 'MOMBASA S.C' },
  { value: 'GARISA', region: 'GARISA S.C' },
  { value: 'MERU', region: 'MERU S.C' },
  { value: 'ELDORET', region: 'ELDORET S.C' },
] as const;

export const DEFAULT_FAULT_TYPES = [
  'Screen', 'Motherboard', 'Battery', 'Charging', 'Camera', 'Speaker',
  'Mouth Piece', 'Ear Piece', 'Network', 'Software', 'Liquid Damage',
  'Power', 'SIM Reader', 'Overheating', 'Other',
] as const;

export const DEFAULT_AFTERSALES_HANDLERS = [
  'KELVIN OLOO', 'MAURINE ODHIOMBO', 'ELVIS NANDWA', 'PATRICK ROTICH',
  'ABISTANY SHEILA', 'CYNTHIA KIZITO', 'MAXWELL NYABUTO', 'KIOKO MUSYOKA',
] as const;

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
