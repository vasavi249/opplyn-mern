import { STAGE_COLORS } from '../constants/stages';

export default function StatusBadge({ status }) {
  const classes =
    STAGE_COLORS[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${classes}`}
    >
      {status || 'Unknown'}
    </span>
  );
}
