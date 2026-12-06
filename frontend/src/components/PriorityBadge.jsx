export default function PriorityBadge({ priority = 'Medium' }) {
  const styles = {
    Low: { background: '#f1f5f9', color: '#475569' },
    Medium: { background: '#e0f2fe', color: '#0369a1' },
    High: { background: '#fef3c7', color: '#b45309' },
    Critical: { background: '#fee2e2', color: '#b91c1c' },
  };
  const style = styles[priority] || styles.Medium;
  return (
    <span className="badge" style={style}>
      {priority}
    </span>
  );
}
