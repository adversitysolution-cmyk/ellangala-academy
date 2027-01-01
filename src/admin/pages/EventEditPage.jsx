import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import EventForm from '../components/EventForm';
import EmptyState from '../components/EmptyState';
import { CalendarX2, Loader2 } from 'lucide-react';
import { eventService } from '../../features/events/services/eventService';

export default function EventEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    eventService.getEventById(id).then((evt) => {
      setEvent(evt);
      setLoading(false);
    });
  }, [id]);

  const handleSubmit = async (formData) => {
    try {
      await eventService.updateEvent(id, formData);
      navigate('/admin/events');
    } catch (err) {
      console.error('Failed to update event:', err);
    }
  };

  if (loading) {
    return (
      <AdminLayout title="Edit event">
        <EmptyState icon={Loader2} title="Loading event…" description="" />
      </AdminLayout>
    );
  }

  if (!event) {
    return (
      <AdminLayout title="Edit event">
        <EmptyState
          icon={CalendarX2}
          title="Event not found"
          description={`No event with the ID “${id}”. It may have been deleted.`}
          action={<Link to="/admin/events" className="admin-btn">Back to events</Link>}
        />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title={event.title}
      subtitle={<>Event {event.id} · <a href={`/events/${event.id}`} target="_blank" rel="noopener noreferrer" className="evr-link">ellangala.com/events/{event.id}</a></>}
    >
      <EventForm initialData={event} onSubmit={handleSubmit} isEditing={true} />
    </AdminLayout>
  );
}
