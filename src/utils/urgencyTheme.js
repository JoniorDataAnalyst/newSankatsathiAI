/**
 * Shared urgency color tokens and action-phase metadata across UI components.
 */

export const URGENCY_THEME = {
  CRITICAL: {
    bar: 'bg-rose-600',
    badge: 'bg-rose-100 text-rose-900 ring-rose-300',
    border: 'border-rose-300',
    soft: 'bg-rose-50/70',
  },
  HIGH: {
    bar: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-900 ring-amber-300',
    border: 'border-amber-300',
    soft: 'bg-amber-50/70',
  },
  MEDIUM: {
    bar: 'bg-blue-600',
    badge: 'bg-blue-100 text-blue-900 ring-blue-300',
    border: 'border-blue-300',
    soft: 'bg-blue-50/70',
  },
  LOW: {
    bar: 'bg-teal-600',
    badge: 'bg-teal-100 text-teal-900 ring-teal-300',
    border: 'border-teal-300',
    soft: 'bg-teal-50/70',
  },
};

export const PHASE_META = {
  immediate: {
    label: 'Immediate (0–5 Min)',
    label_hi: 'तुरंत (0–5 मिनट)',
    cls: 'bg-rose-100 text-rose-900',
  },
  short_term: {
    label: 'Short-Term (15–60 Min)',
    label_hi: 'अगले 15–60 मिनट',
    cls: 'bg-amber-100 text-amber-900',
  },
  coordination: {
    label: 'Coordination',
    label_hi: 'समन्वय एवं रिपोर्ट',
    cls: 'bg-blue-100 text-blue-900',
  },
};
