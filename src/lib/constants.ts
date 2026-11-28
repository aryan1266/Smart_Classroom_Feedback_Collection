export const FEEDBACK_TAGS = [
  'Clear explanation',
  'Great examples',
  'Doubts cleared',
  'Pace too fast',
  'Need more examples',
  'Audio / board unclear',
  'Too theoretical',
  'Interactive session',
] as const;

export const RATING_LABELS: Record<number, string> = {
  1: 'Needs help',
  2: 'Unclear',
  3: 'Okay',
  4: 'Good',
  5: 'Excellent',
};

export const ACTION_STATUS_META = {
  received: {
    label: 'Received',
    classes: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  in_progress: {
    label: 'In Progress',
    classes: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  resolved: {
    label: 'Resolved',
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
} as const;

