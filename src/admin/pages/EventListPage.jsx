import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import ActionMenu from '../components/ActionMenu';
import EmptyState from '../components/EmptyState';
import '../styles/pages/events.css';
import { eventService, formatEventTimeRange } from '../../features/events/services/eventService';
import { enrollmentService } from '../services/enrollmentService';
import { EVENT_CATEGORIES } from '../../features/events/data/eventSeedData';
import {
  Plus,
  Search,
  CalendarDays,
  Clock,
  Users,
  Eye,
  Edit,
  Power,
  Copy,
  Trash2,
  Award,
  AlertTriangle,
  History,
  FileEdit,
  X
} from 'lucide-react';

// "2027-01-15" → { m: 'JAN', d: '15', y: '2027' } without timezone shifts.
function dateParts(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr || '');
  if (!m) return { m: '—', d: '—', y: '' };
  const month = new Date(Number(m[1]), Number(m[2]) - 1, 1).toLocaleDateString('en-US', { month: 'short' });
  return { m: month, d: String(Number(m[3])), y: m[1] };
}

export default function EventListPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [tabFilter, setTabFilter] = useState('All'); // All, Upcoming, Past, Drafts
  const [statusFilter, setStatusFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [deleteModalId, setDeleteModalId] = useState(null);

  const loadEvents = () => {
    eventService.getEvents().then(setEvents).catch(() => {});
    enrollmentService.getEnrollments().then(setEnrollments).catch(() => {});
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const today = new Date().toISOString().split('T')[0];

  const getRegistrationCount = (eventId, eventTitle) => {
    const matched = enrollments.filter(
      (item) =>
        String(item.eventId) === String(eventId) ||
        (item.sourceType === 'Event' && item.eventTitle && item.eventTitle.toLowerCase() === (eventTitle || '').toLowerCase())
    );
    return matched.reduce((sum, item) => sum + (Number(item.attendeesCount) || 1), 0);
  };

  const totalRegistrationsAllEvents = events.reduce((sum, evt) => sum + getRegistrationCount(evt.id, evt.title), 0);
  const upcomingCount = events.filter(evt => evt.date >= today && evt.status !== 'completed').length;
  const publishedCount = events.filter(evt => evt.status === 'published').length;
  const pastCount = events.filter(evt => evt.date < today || evt.status === 'completed').length;
  const draftCount = events.filter(evt => evt.status === 'draft').length;
  const filtersActive = categoryFilter !== 'All' || modeFilter !== 'All' || statusFilter !== 'All' || searchQuery || tabFilter !== 'All';
  const clearFilters = () => {
    setSearchQuery('');
    setTabFilter('All');
    setCategoryFilter('All');
    setModeFilter('All');
    setStatusFilter('All');
  };

  const filteredEvents = events.filter((evt) => {
    const matchesSearch =
      evt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (evt.city && evt.city.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (evt.venue && evt.venue.toLowerCase().includes(searchQuery.toLowerCase()));

    // Tab Filter Logic
    let matchesTab = true;
    if (tabFilter === 'Upcoming') {
      matchesTab = evt.date >= today && evt.status !== 'completed';
    } else if (tabFilter === 'Past') {
      matchesTab = evt.date < today || evt.status === 'completed';
    } else if (tabFilter === 'Drafts') {
      matchesTab = evt.status === 'draft';
    }

    const matchesStatus =
      statusFilter === 'All' || evt.status.toLowerCase() === statusFilter.toLowerCase();

    const matchesMode =
      modeFilter === 'All' || evt.mode.toLowerCase() === modeFilter.toLowerCase();

    const matchesCategory =
      categoryFilter === 'All' || evt.category === categoryFilter;

    return matchesSearch && matchesTab && matchesStatus && matchesMode && matchesCategory;
  });

  const handleTogglePublish = async (evt) => {
    if (evt.status === 'published') {
      await eventService.unpublishEvent(evt.id);
    } else {
      await eventService.publishEvent(evt.id);
    }
    loadEvents();
  };

  const handleDuplicate = async (id) => {
    const dup = await eventService.duplicateEvent(id);
    if (dup) {
      loadEvents();
      navigate(`/admin/events/${dup.id}/edit`);
    }
  };

  const handleDeleteConfirm = async () => {
    if (deleteModalId) {
      await eventService.deleteEvent(deleteModalId);
      setDeleteModalId(null);
      loadEvents();
    }
  };

  const primaryAddButton = (
    <Link to="/admin/events/new" className="admin-btn admin-btn--primary">
      <Plus size={17} />
      <span>Add event</span>
    </Link>
  );

  // The stat cards double as the list's quick filters (they replace the old tab row).
  const quickFilters = [
    { key: 'All', title: 'All events', value: events.length, icon: CalendarDays, color: '#B0752D', bgColor: '#FBF3E6', note: `${publishedCount} published` },
    { key: 'Upcoming', title: 'Upcoming', value: upcomingCount, icon: Clock, color: '#5925DC', bgColor: '#F4F3FF' },
    { key: 'Past', title: 'Past', value: pastCount, icon: History, color: '#475467', bgColor: '#F2F4F7' },
    { key: 'Drafts', title: 'Drafts', value: draftCount, icon: FileEdit, color: '#B54708', bgColor: '#FFFAEB' }
  ];

  return (
    <AdminLayout
      title="Events"
      subtitle="Workshops, MindGym sessions and Academy programs: publish, track registrations and issue certificates."
      action={primaryAddButton}
    >
      <div className="admin-stats-grid evl-stats evt-stats">
        {quickFilters.map((q) => (
          <StatCard
            key={q.key}
            title={q.title}
            value={q.value}
            icon={q.icon}
            color={q.color}
            bgColor={q.bgColor}
            subtitle={q.note}
            onClick={() => setTabFilter(q.key)}
            active={tabFilter === q.key}
          />
        ))}
        <StatCard
          title="Registrations"
          value={totalRegistrationsAllEvents}
          icon={Users}
          color="#175CD3"
          bgColor="#EFF8FF"
          subtitle="across all events"
        />
      </div>

      <section className="admin-card">
        <div className="admin-toolbar">
          <label className="admin-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search title, category, city or venue"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="admin-input"
              aria-label="Search events"
            />
          </label>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="admin-select" aria-label="Category">
            <option value="All">All categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} className="admin-select" aria-label="Mode">
            <option value="All">All modes</option>
            <option value="offline">Offline</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="admin-select" aria-label="Status">
            <option value="All">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>
          {filtersActive && (
            <button type="button" className="admin-btn admin-btn--ghost admin-btn--sm evl-clear" onClick={clearFilters}>
              <X size={14} /> Clear
            </button>
          )}
          <span className="admin-toolbar__spacer" />
          <span className="evl-count">{filteredEvents.length} of {events.length}</span>
        </div>

        {filteredEvents.length === 0 ? (
          <EmptyState
            bare
            icon={CalendarDays}
            title={events.length ? 'No events match these filters' : 'No events yet'}
            description={events.length ? 'Try a different search or clear the filters.' : 'Create your first workshop or session.'}
            action={events.length
              ? <button type="button" className="admin-btn" onClick={clearFilters}>Clear filters</button>
              : primaryAddButton}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards evt-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Time</th>
                  <th>Location</th>
                  <th>Registrations</th>
                  <th>Status</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((evt) => {
                  const regCount = getRegistrationCount(evt.id, evt.title);
                  const dp = dateParts(evt.date);
                  const isPast = evt.date < today || evt.status === 'completed';
                  const pct = evt.capacity ? Math.min(100, Math.round((regCount / evt.capacity) * 100)) : 0;
                  const location = evt.mode === 'Online'
                    ? 'Online'
                    : `${evt.venue || evt.city || '—'}${evt.mode === 'Hybrid' ? ' + online' : ''}`;
                  return (
                    <tr key={evt.id}>
                      <td>
                        <div className="evl-event">
                          <span className={`evl-date${isPast ? ' is-past' : ''}`} title={`${dp.d} ${dp.m} ${dp.y}`} aria-hidden="true">
                            <span className="evl-date__m">{dp.m}</span>
                            <span className="evl-date__d">{dp.d}</span>
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <Link to={`/admin/events/${evt.id}/edit`} className="evl-title admin-clamp-2">{evt.title}</Link>
                            <div className="evl-sub">
                              <span>{dp.d} {dp.m} {dp.y}</span>
                              <span className="evl-dot" aria-hidden="true" />
                              <span>{evt.category}</span>
                              <span className="evl-dot" aria-hidden="true" />
                              <span>{evt.id}</span>
                              {evt.featured && <><span className="evl-dot" aria-hidden="true" /><span className="evl-featured">Featured</span></>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Time" className="cell-nowrap cell-muted">
                        {formatEventTimeRange(evt.startTime, evt.endTime, evt.timeDisplay)}
                      </td>
                      <td data-label="Location">
                        <div>
                          <div className="admin-clamp-2 evl-loc" title={location}>{location}</div>
                          {evt.mode !== 'Online' && evt.city && evt.venue && (
                            <div className="cell-sub">{evt.city}</div>
                          )}
                        </div>
                      </td>
                      <td data-label="Registrations">
                        <Link to={`/admin/events/${evt.id}/registrations`} className="evl-reg" title="View registrations">
                          <span className="evl-reg__num">
                            {regCount}{evt.capacity ? <small> / {evt.capacity}</small> : <small> registered</small>}
                          </span>
                          {evt.capacity ? (
                            <span className="evl-bar" aria-hidden="true"><span className={pct >= 100 ? 'is-full' : ''} style={{ width: `${pct}%` }} /></span>
                          ) : null}
                        </Link>
                      </td>
                      <td data-label="Status"><StatusBadge status={evt.status} /></td>
                      <td>
                        <div className="admin-row-actions">
                          <Link to={`/admin/events/${evt.id}/edit`} className="admin-action-btn admin-action-btn--gold" title="Edit" aria-label={`Edit ${evt.title}`}>
                            <Edit size={16} />
                          </Link>
                          <Link to={`/admin/events/${evt.id}/registrations`} className="admin-action-btn admin-action-btn--primary" title="Registrations" aria-label={`Registrations for ${evt.title}`}>
                            <Users size={16} />
                          </Link>
                          <a href={`/events/${evt.id}`} target="_blank" rel="noopener noreferrer" className="admin-action-btn" title="View on site" aria-label={`View ${evt.title} on the site`}>
                            <Eye size={16} />
                          </a>
                          <ActionMenu
                            label={`More actions for ${evt.title}`}
                            items={[
                              { label: 'Certificates', icon: Award, to: `/admin/events/${evt.id}/certificates` },
                              { label: evt.status === 'published' ? 'Unpublish' : 'Publish', icon: Power, onClick: () => handleTogglePublish(evt) },
                              { label: 'Duplicate', icon: Copy, onClick: () => handleDuplicate(evt.id) },
                              { divider: true },
                              { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleteModalId(evt.id) }
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {deleteModalId && (
        <div className="admin-modal-backdrop" onClick={() => setDeleteModalId(null)}>
          <div className="admin-modal" role="alertdialog" aria-modal="true" aria-labelledby="evt-del-title" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__head evm-head">
              <span className="evm-icon"><AlertTriangle size={20} /></span>
              <h2 className="evm-title" id="evt-del-title">Delete this event?</h2>
            </div>
            <div className="admin-modal__body">
              <p className="evm-text">
                “{events.find((e) => e.id === deleteModalId)?.title || deleteModalId}” will be permanently removed. This can’t be undone.
              </p>
            </div>
            <div className="admin-modal__foot">
              <button type="button" className="admin-btn" onClick={() => setDeleteModalId(null)} autoFocus>Cancel</button>
              <button type="button" className="admin-btn evm-danger-solid" onClick={handleDeleteConfirm}>
                <Trash2 size={15} /> Delete event
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
