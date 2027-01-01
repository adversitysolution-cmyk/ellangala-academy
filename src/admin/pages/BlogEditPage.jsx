import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import BlogForm from '../components/BlogForm';
import { blogService } from '../services/blogService';

export default function BlogEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [blogData, setBlogData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    blogService.getBlogById(id).then((existing) => {
      if (existing) setBlogData(existing);
    });
  }, [id]);

  const handleSubmit = async (formData) => {
    setIsSubmitting(true);
    try {
      await blogService.updateBlog(id, formData);
      navigate('/admin/blogs');
    } catch (err) {
      console.error('Failed to update blog post:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!blogData) {
    return (
      <AdminLayout title="Edit article">
        <div className="admin-card admin-empty">
          <p className="admin-empty__text">Loading article…</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Edit article"
      subtitle={blogData.title}
    >
      <BlogForm initialData={blogData} onSubmit={handleSubmit} isSubmitting={isSubmitting} />
    </AdminLayout>
  );
}
