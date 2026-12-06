import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import { DEFAULT_MAP_CENTER, STATUS_COLORS, formatDate } from '../services/constants';
import StatusBadge from './StatusBadge';

function FitMapCenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && Array.isArray(center) && center.length === 2) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

export default function IssuesMap({
  issues = [],
  height = '460px',
  center,
  zoom = 13,
  onSelectIssue,
}) {
  const validIssues = issues.filter(
    (issue) =>
      Array.isArray(issue?.location?.coordinates) &&
      issue.location.coordinates.length === 2
  );

  const initialCenter =
    center ||
    (validIssues[0]
      ? [
          validIssues[0].location.coordinates[1],
          validIssues[0].location.coordinates[0],
        ]
      : DEFAULT_MAP_CENTER);

  return (
    <div>
      <div
        style={{
          height,
          width: '100%',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          border: '1px solid var(--slate-200)',
        }}
      >
        <MapContainer
          center={initialCenter}
          zoom={zoom}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {center && <FitMapCenter center={center} />}

          {validIssues.map((issue) => {
            const [lng, lat] = issue.location.coordinates;
            const color = STATUS_COLORS[issue.status] || '#0f2942';
            return (
              <CircleMarker
                key={issue._id}
                center={[lat, lng]}
                radius={9}
                pathOptions={{
                  color: '#ffffff',
                  weight: 2,
                  fillColor: color,
                  fillOpacity: 0.92,
                }}
                eventHandlers={
                  onSelectIssue
                    ? { click: () => onSelectIssue(issue) }
                    : undefined
                }
              >
                <Popup>
                  <div style={{ minWidth: 210 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <strong style={{ fontSize: 12, color: '#0f2942' }}>
                        {issue.trackingId}
                      </strong>
                      <StatusBadge status={issue.status} />
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
                      {issue.title}
                    </div>
                    <div style={{ fontSize: 12, color: '#475569', marginBottom: 4 }}>
                      {issue.category}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                      {issue.location.address} • {formatDate(issue.createdAt)}
                    </div>
                    <Link
                      to={`/track/${issue.trackingId}`}
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#059669',
                      }}
                    >
                      View Full Details →
                    </Link>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 14,
          marginTop: 10,
          fontSize: '0.8rem',
          color: 'var(--slate-600)',
        }}
      >
        {Object.entries(STATUS_COLORS).map(([status, color]) => (
          <span
            key={status}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: '50%',
                background: color,
                display: 'inline-block',
              }}
            />
            {status}
          </span>
        ))}
      </div>
    </div>
  );
}
