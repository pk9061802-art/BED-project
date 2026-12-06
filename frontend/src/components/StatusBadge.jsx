import { STATUS_BADGE_CLASS } from '../services/constants';

export default function StatusBadge({ status }) {
  return (
    <span className={STATUS_BADGE_CLASS[status] || 'badge badge-submitted'}>
      {status}
    </span>
  );
}
