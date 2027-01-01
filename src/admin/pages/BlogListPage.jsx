import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import ActionMenu from '../components/ActionMenu';
import EmptyState from '../components/EmptyState';
import { blogService } from '../services/blogService';
import { resolveBlogImage } from '../../shared/blogImage';
import { blogContent } from '../../contents/blog.content';
import '../styles/pages/content-shop.css';
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Archive,
  Pencil,
  Trash2,
  Globe,
  ExternalLink,
  EyeOff
} from 'lucide-react';


export default function BlogListPage() {
  const navigate = useNavigate();
  const [blogs, setBlogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteModalId, setDeleteModalId] = useState(null);

  const loadBlogs = async () => {
    const list = await blogService.getBlogsAsync();
    setBlogs(list);
  };

  useEffect(() => {
    loadBlogs();
  }, []);

  const handlePublishToggle = async (blog) => {
    if (blog.status === 'published') {
      await blogService.unpublishBlog(blog.id);
    } else {
      await blogService.publishBlog(blog.id);
    }
    loadBlogs();
  };

  const handleArchive = async (id) => {
    await blogService.archiveBlog(id);
    loadBlogs();
  };

  const handleDelete = async (id) => {
    await blogService.deleteBlog(id);
    setDeleteModalId(null);
    loadBlogs();
  };

  const q = searchTerm.toLowerCase();
  const filteredBlogs = blogs.filter((b) => {
    const matchesSearch =
      (b.title || '').toLowerCase().includes(q) ||
      (b.category || '').toLowerCase().includes(q) ||
      (b.slug || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const counts = {
    all: blogs.length,
    published: blogs.filter((b) => b.status === 'published').length,
    draft: blogs.filter((b) => b.status === 'draft').length,
    archived: blogs.filter((b) => b.status === 'archived').length
  };
  const toggle = (key) => setStatusFilter((cur) => (cur === key ? 'all' : key));
  const deleting = blogs.find((b) => b.id === deleteModalId);

  return (
    <AdminLayout
      title="Blogs"
      subtitle="Articles on the website, their status and how they appear in search."
      action={
        <button type="button" onClick={() => navigate('/admin/blogs/new')} className="admin-btn admin-btn--primary">
          <Plus size={16} /> New article
        </button>
      }
    >
      <div className="admin-stats-grid cs-stats">
        <StatCard title="All articles" value={counts.all} icon={FileText} color="#175CD3" bgColor="#EFF8FF" onClick={() => setStatusFilter('all')} active={statusFilter === 'all'} />
        <StatCard title="Published" value={counts.published} icon={CheckCircle2} color="#067647" bgColor="#ECFDF3" onClick={() => toggle('published')} active={statusFilter === 'published'} />
        <StatCard title="Drafts" value={counts.draft} icon={Clock} color="#B54708" bgColor="#FFFAEB" onClick={() => toggle('draft')} active={statusFilter === 'draft'} />
        <StatCard title="Archived" value={counts.archived} icon={Archive} color="#475467" bgColor="#F2F4F7" onClick={() => toggle('archived')} active={statusFilter === 'archived'} />
      </div>

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search title, category or URL"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="admin-input"
              aria-label="Search articles"
            />
          </div>
        </div>

        {filteredBlogs.length === 0 ? (
          <EmptyState
            bare
            icon={FileText}
            title={blogs.length ? 'No matching articles' : 'No articles yet'}
            description={blogs.length ? 'Try another search or status.' : 'Use “New article” to write your first one.'}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards cs-cards">
              <thead>
                <tr>
                  <th>Article</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Search</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filteredBlogs.map((b) => {
                  const isPublished = b.status === 'published';
                  const isNoindex = b.seo?.noindex;
                  const inSitemap = isPublished && !isNoindex;
                  const editUrl = `/admin/blogs/${b.id}/edit`;

                  return (
                    <tr key={b.id}>
                      <td>
                        <div className="cs-item">
                          <img className="cs-item__thumb" src={resolveBlogImage(b, blogContent.list?.posts || [])} alt="" loading="lazy" />
                          <div className="cs-item__text">
                            <Link to={editUrl} className="cell-title admin-clamp-2 cs-item__title" style={{ textDecoration: 'none' }}>{b.title}</Link>
                            <div className="cell-sub admin-clamp-1">/blog/{b.slug} · {b.author || 'Dr. Naveen Ellangala'}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Category"><span className="admin-chip">{b.category}</span></td>
                      <td data-label="Status"><StatusBadge status={b.status} /></td>
                      <td data-label="Search">
                        {inSitemap ? (
                          <span className="cs-indexed"><Globe size={13} /> Indexed</span>
                        ) : (
                          <span className="cs-unindexed">{isNoindex ? 'Hidden (noindex)' : 'Not indexed'}</span>
                        )}
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <Link to={editUrl} className="admin-action-btn admin-action-btn--gold" aria-label={`Edit ${b.title}`} title="Edit">
                            <Pencil size={16} />
                          </Link>
                          {isPublished && (
                            <a href={`/blog/${b.slug}`} target="_blank" rel="noopener noreferrer" className="admin-action-btn admin-action-btn--primary" aria-label={`View ${b.title} on the website`} title="View on website">
                              <ExternalLink size={16} />
                            </a>
                          )}
                          <ActionMenu
                            label={`More actions for ${b.title}`}
                            items={[
                              {
                                label: isPublished ? 'Unpublish (move to drafts)' : 'Publish',
                                icon: isPublished ? EyeOff : CheckCircle2,
                                onClick: () => handlePublishToggle(b)
                              },
                              b.status !== 'archived' && { label: 'Archive', icon: Archive, onClick: () => handleArchive(b.id) },
                              { divider: true },
                              { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleteModalId(b.id) }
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
      </div>

      {deleteModalId && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-blog-title" onClick={() => setDeleteModalId(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__head"><h2 id="delete-blog-title" className="cs-modal-title">Delete this article?</h2></div>
            <div className="admin-modal__body">
              <p className="cs-modal-text">
                {deleting ? <><strong>{deleting.title}</strong> will </> : 'It will '}
                be removed from the blog and the sitemap straight away. This can’t be undone.
              </p>
            </div>
            <div className="admin-modal__foot">
              <button type="button" onClick={() => setDeleteModalId(null)} className="admin-btn">Cancel</button>
              <button type="button" onClick={() => handleDelete(deleteModalId)} className="admin-btn admin-btn--danger">
                <Trash2 size={15} /> Delete article
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
