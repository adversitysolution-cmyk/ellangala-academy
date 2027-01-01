import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { productService } from '../services/productService';
import { Plus, Search, BookOpen, CheckCircle, Tag, Pencil, Trash2, ExternalLink, Clock } from 'lucide-react';
import '../styles/pages/content-shop.css';

const FALLBACK_COVER = '/assets/images/books/Bhagavadgeetha for Meaningful Life.png';

export default function ProductListPage() {
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deleteModalId, setDeleteModalId] = useState(null);

  const loadProducts = () => {
    productService.getProducts().then(setProducts).catch(() => {});
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const publishedCount = products.filter(p => p.status === 'published').length;
  const saleCount = products.filter(p => p.sale).length;
  const draftCount = products.filter(p => p.status === 'draft').length;

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      (p.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.category || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const handleDeleteConfirm = async () => {
    if (deleteModalId) {
      await productService.deleteProduct(deleteModalId);
      setDeleteModalId(null);
      loadProducts();
    }
  };

  const toggle = (key) => setStatusFilter((cur) => (cur === key ? 'All' : key));
  const stockCell = (p) => {
    if (p.stock === null || p.stock === undefined || p.stock === '') return <span className="cs-muted">Not tracked</span>;
    const n = Number(p.stock);
    if (n <= 0) return <span className="cs-stock-out">Out of stock</span>;
    if (n <= 5) return <span className="cs-stock-low">{n} left</span>;
    return <span className="cs-num">{n}</span>;
  };
  const deleting = products.find((p) => p.id === deleteModalId);

  return (
    <AdminLayout
      title="Products"
      subtitle="Books and resources in the shop."
      action={
        <Link to="/admin/products/new" className="admin-btn admin-btn--primary">
          <Plus size={16} /> New product
        </Link>
      }
    >
      <div className="admin-stats-grid">
        <StatCard title="All products" value={products.length} icon={BookOpen} color="#B0752D" bgColor="#FBF3E6" onClick={() => setStatusFilter('All')} active={statusFilter === 'All'} />
        <StatCard title="Published" value={publishedCount} icon={CheckCircle} color="#067647" bgColor="#ECFDF3" onClick={() => toggle('published')} active={statusFilter === 'published'} />
        <StatCard title="Drafts" value={draftCount} icon={Clock} color="#B54708" bgColor="#FFFAEB" onClick={() => toggle('draft')} active={statusFilter === 'draft'} />
        <StatCard title="On sale" value={saleCount} icon={Tag} color="#5925DC" bgColor="#F4F3FF" />
      </div>

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search title or category"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="admin-input"
              aria-label="Search products"
            />
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <EmptyState
            bare
            icon={BookOpen}
            title={products.length ? 'No matching products' : 'No products yet'}
            description={products.length ? 'Try another search or status.' : 'Add a book or resource to start selling.'}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards cs-cards">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="cell-num">Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="cs-item">
                        <img
                          className="cs-item__thumb cs-item__thumb--book"
                          src={p.image || p.img || FALLBACK_COVER}
                          alt=""
                          loading="lazy"
                          onError={(e) => { e.currentTarget.src = FALLBACK_COVER; }}
                        />
                        <div className="cs-item__text">
                          <Link to={`/admin/products/${p.id}/edit`} className="cell-title admin-clamp-2 cs-item__title" style={{ textDecoration: 'none' }}>
                            {p.title}
                          </Link>
                          <div className="cell-sub admin-clamp-1">
                            {[p.author, p.type].filter(Boolean).join(' · ') || p.id}
                            {p.sale && <> · <span style={{ color: 'var(--admin-violet)', fontWeight: 600 }}>On sale</span></>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Category"><span className="admin-chip">{p.category}</span></td>
                    <td data-label="Price" className="cell-num cs-strong cell-nowrap">
                      {p.price}
                      {p.discount && <div className="cell-sub">{p.discount}</div>}
                    </td>
                    <td data-label="Stock" className="cell-nowrap">{stockCell(p)}</td>
                    <td data-label="Status"><StatusBadge status={p.status} /></td>
                    <td>
                      <div className="admin-row-actions">
                        <Link to={`/admin/products/${p.id}/edit`} className="admin-action-btn admin-action-btn--gold" aria-label={`Edit ${p.title}`} title="Edit">
                          <Pencil size={16} />
                        </Link>
                        <a href={`/shop/${p.id}`} target="_blank" rel="noopener noreferrer" className="admin-action-btn admin-action-btn--primary" aria-label={`View ${p.title} in the shop`} title="View in shop">
                          <ExternalLink size={16} />
                        </a>
                        <button type="button" className="admin-action-btn admin-action-btn--danger" onClick={() => setDeleteModalId(p.id)} aria-label={`Delete ${p.title}`} title="Delete">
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
      </div>

      {deleteModalId && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-product-title" onClick={() => setDeleteModalId(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__head"><h2 id="delete-product-title" className="cs-modal-title">Delete this product?</h2></div>
            <div className="admin-modal__body">
              <p className="cs-modal-text">
                {deleting ? <><strong>{deleting.title}</strong> will </> : 'It will '}be removed from the shop permanently. This can’t be undone.
              </p>
            </div>
            <div className="admin-modal__foot">
              <button type="button" className="admin-btn" onClick={() => setDeleteModalId(null)}>Cancel</button>
              <button type="button" className="admin-btn admin-btn--danger" onClick={handleDeleteConfirm}><Trash2 size={15} /> Delete product</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
