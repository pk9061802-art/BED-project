import StatusBadge from './StatusBadge';
import { formatDateTime } from '../services/constants';

export default function ComplaintTimeline({ history = [] }) {
  if (!history.length) {
    return (
      <p style={{ color: 'var(--slate-500)', fontSize: '0.9rem' }}>
        No status history entries recorded yet.
      </p>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 14, position: 'relative', paddingLeft: 18 }}>
      <div
        style={{
          position: 'absolute',
          left: 6,
          top: 8,
          bottom: 8,
          width: 2,
          background: 'var(--slate-200)',
        }}
      />
      {history.map((item) => (
        <div key={item._id} style={{ position: 'relative', paddingLeft: 10 }}>
          <span
            style={{
              position: 'absolute',
              left: -17,
              top: 6,
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: 'var(--green-600)',
              border: '2px solid #fff',
              boxShadow: '0 0 0 2px var(--green-100)',
            }}
          />
          <div
            style={{
              background: 'var(--slate-50)',
              border: '1px solid var(--slate-200)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {item.oldStatus && (
                  <>
                    <StatusBadge status={item.oldStatus} />
                    <span style={{ color: 'var(--slate-400)' }}>→</span>
                  </>
                )}
                <StatusBadge status={item.newStatus} />
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--slate-500)' }}>
                {formatDateTime(item.timestamp)}
              </span>
            </div>
            {item.note && (
              <p style={{ margin: '8px 0 4px', fontSize: '0.88rem', color: 'var(--slate-700)' }}>
                {item.note}
              </p>
            )}
            {item.actor && (
              <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
                Updated by <strong>{item.actor.name}</strong> ({item.actor.role})
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
