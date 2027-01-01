import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import '../styles/pages/events.css';
import { eventService } from '../../features/events/services/eventService';
import { enrollmentService } from '../services/enrollmentService';
import { Download, Users, Armchair, Search, ClipboardList, Trash2, CalendarX2, Loader2, Pencil, Award, UserRound } from 'lucide-react';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return dateStr;
  }
}

function formatEventDay(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr || '');
  if (!m) return dateStr || '';
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function EventRegistrationsPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    const evt = await eventService.getEventById(id);
    setEvent(evt);
    setLoaded(true);

    if (evt) {
      const allEnrollments = await enrollmentService.getEnrollments();
      const eventRegs = allEnrollments.filter(
        (item) =>
          String(item.eventId) === String(evt.id) ||
          item.sourceType === 'Event' && (
            (item.eventTitle && item.eventTitle.toLowerCase() === evt.title.toLowerCase()) ||
            (item.interest && item.interest.toLowerCase() === evt.title.toLowerCase())
          )
      );
      setRegistrations(eventRegs);
    }
  };

  if (!event) {
    return (
      <AdminLayout title="Registrations">
        {loaded ? (
          <EmptyState
            icon={CalendarX2}
            title="Event not found"
            description={`No event with the ID “${id}”. It may have been deleted.`}
            action={<Link to="/admin/events" className="admin-btn">Back to events</Link>}
          />
        ) : (
          <EmptyState icon={Loader2} title="Loading registrations…" description="" />
        )}
      </AdminLayout>
    );
  }

  const filtered = registrations.filter((r) => {
    const q = searchQuery.toLowerCase();
    return (
      !searchQuery ||
      (r.fullName || '').toLowerCase().includes(q) ||
      (r.phone || '').toLowerCase().includes(q) ||
      (r.email || '').toLowerCase().includes(q) ||
      (r.city || '').toLowerCase().includes(q)
    );
  });

  const totalAttendeesCount = registrations.reduce(
    (sum, item) => sum + (Number(item.attendeesCount) || 1),
    0
  );

  const handleExportCSV = () => {
    if (filtered.length === 0) return;
    const headers = ['Registration ID', 'Full Name', 'Phone', 'Email', 'City', 'Seats/Attendees', 'Message', 'Status', 'Submitted At'];
    const rows = filtered.map(r => [
      r.id,
      `"${r.fullName}"`,
      `"${r.phone}"`,
      `"${r.email}"`,
      `"${r.city}"`,
      r.attendeesCount || 1,
      `"${(r.message || '').replace(/"/g, '""')}"`,
      r.status || 'Confirmed',
      r.submittedAt || ''
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Event_Attendees_${event.slug}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleStatusChange = async (regId, newStatus) => {
    await enrollmentService.updateEnrollmentStatus(regId, newStatus);
    loadData();
  };

  const handleDelete = async (item) => {
    const paidNote = item.paymentStatus === 'Paid' ? '\n\nThis person has PAID — refund separately in Razorpay.' : '';
    if (!window.confirm(`Delete ${item.fullName}? This cannot be undone.${paidNote}`)) return;
    await enrollmentService.deleteEnrollment(item.id);
    loadData();
  };

  const capacityPct = event.capacity ? Math.min(100, Math.round((totalAttendeesCount / event.capacity) * 100)) : null;

  return (
    <AdminLayout
      title="Registrations"
      subtitle={<>{event.title} · {formatEventDay(event.date)} · {event.mode}</>}
      action={(
        <>
          <Link to={`/admin/events/${event.id}/edit`} className="admin-btn"><Pencil size={15} /> Edit event</Link>
          <Link to={`/admin/events/${event.id}/certificates`} className="admin-btn"><Award size={15} /> Certificates</Link>
          <button type="button" onClick={handleExportCSV} disabled={filtered.length === 0} className="admin-btn admin-btn--primary">
            <Download size={15} /> Export CSV
          </button>
        </>
      )}
    >
      <div className="admin-stats-grid evt-stats">
        <StatCard title="People registered" value={totalAttendeesCount} icon={Users} color="#B0752D" bgColor="#FBF3E6" subtitle="seats across all forms" />
        <StatCard title="Registration forms" value={registrations.length} icon={ClipboardList} color="#175CD3" bgColor="#EFF8FF" />
        <StatCard
          title="Capacity"
          value={event.capacity ? `${totalAttendeesCount} / ${event.capacity}` : 'Unlimited'}
          icon={Armchair}
          color="#067647"
          bgColor="#ECFDF3"
          subtitle={capacityPct !== null ? `${capacityPct}% full` : 'no seat limit set'}
        />
      </div>

      <section className="admin-card">
        <div className="admin-toolbar">
          <label className="admin-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search name, phone, email or city"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="admin-input"
              aria-label="Search registrations"
            />
          </label>
          <span className="admin-toolbar__spacer" />
          <span className="evl-count">{filtered.length} of {registrations.length}</span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            bare
            icon={UserRound}
            title={registrations.length ? 'No one matches that search' : 'No registrations yet'}
            description={registrations.length ? 'Try a different name, phone or email.' : 'People who register for this event will appear here.'}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards evt-table">
              <thead>
                <tr>
                  <th>Attendee</th>
                  <th>Contact</th>
                  <th>City</th>
                  <th className="cell-num">Seats</th>
                  <th>Registered</th>
                  <th>Status</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="evr-person">{item.fullName}</div>
                      {item.message && <div className="cell-sub admin-clamp-2" style={{ maxWidth: 280 }} title={item.message}>“{item.message}”</div>}
                    </td>
                    <td data-label="Contact">
                      <div>
                        <div>{item.phone}</div>
                        <div className="evr-contact">{item.email}</div>
                      </div>
                    </td>
                    <td data-label="City">{item.city || '—'}</td>
                    <td data-label="Seats" className="cell-num">{item.attendeesCount || 1}</td>
                    <td data-label="Registered" className="cell-nowrap cell-muted">{formatDate(item.submittedAt)}</td>
                    <td data-label="Status">
                      <select
                        value={item.status || 'Confirmed'}
                        onChange={(e) => handleStatusChange(item.id, e.target.value)}
                        className="admin-select admin-btn--sm"
                        style={{ height: 32, width: 'auto', fontSize: 13 }}
                        aria-label={`Status for ${item.fullName}`}
                      >
                        <option value="Pending Payment">Pending payment</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Attended">Attended</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" className="admin-action-btn admin-action-btn--danger" title="Delete registration"
                          aria-label={`Delete registration for ${item.fullName}`} onClick={() => handleDelete(item)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminLayout>
  );
}
