import React from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import EventForm from '../components/EventForm';
import { eventService } from '../../features/events/services/eventService';

export default function EventCreatePage() {
  const navigate = useNavigate();

  const handleSubmit = async (formData) => {
    try {
      await eventService.createEvent(formData);
      navigate('/admin/events');
    } catch (err) {
      console.error('Failed to create event:', err);
    }
  };

  return (
    <AdminLayout title="New event" subtitle="Fill in the details, then publish it or save it as a draft.">
      <EventForm onSubmit={handleSubmit} isEditing={false} />
    </AdminLayout>
  );
}
