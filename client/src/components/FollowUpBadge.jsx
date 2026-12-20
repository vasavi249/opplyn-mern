import { AlertTriangle, BellRing, CheckCircle2, Clock } from 'lucide-react';
import { FOLLOWUP_INDICATOR_STYLES } from '../constants/stages';

const ICONS = {
  Upcoming: Clock,
  'Due Today': BellRing,
  Overdue: AlertTriangle,
  Completed: CheckCircle2,
};

export default function FollowUpBadge({ indicator }) {
  const style = FOLLOWUP_INDICATOR_STYLES[indicator] || FOLLOWUP_INDICATOR_STYLES.None;
  const Icon = ICONS[indicator];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}
    >
      {Icon && <Icon className="w-3 h-3" />}
      {indicator || 'None'}
    </span>
  );
}
