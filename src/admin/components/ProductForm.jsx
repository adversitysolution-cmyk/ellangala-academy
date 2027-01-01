import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, X, Upload, CheckCircle2, Plus } from 'lucide-react';
import '../styles/pages/content-shop.css';
import { uploadService } from '../services/uploadService';

export default function ProductForm({ initialData, onSubmit, isEditing = false }) {
  const navigate = useNavigate();

  const [title, setTitle] = useState(initialData?.title || '');
  const [category, setCategory] = useState(initialData?.category || 'BOOKS');
  const [author, setAuthor] = useState(initialData?.author || 'Dr. Naveen Ellangala');
  const [type, setType] = useState(initialData?.type || 'Workbook');
  const [theme, setTheme] = useState(initialData?.theme || '');
  const [price, setPrice] = useState(initialData?.price || '');
  const [discount, setDiscount] = useState(initialData?.discount || '');
  const [image, setImage] = useState(initialData?.image || '');
  const [alt, setAlt] = useState(initialData?.alt || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [sale, setSale] = useState(Boolean(initialData?.sale));
  const [stock, setStock] = useState(initialData?.stock ?? '');
  const [status, setStatus] = useState(initialData?.status || 'published');

  const [highlightInput, setHighlightInput] = useState('');
  const [highlights, setHighlights] = useState(initialData?.highlights || []);

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const fileInputRef = useRef(null);

  const handleAddHighlight = () => {
    if (highlightInput.trim() && !highlights.includes(highlightInput.trim())) {
      setHighlights([...highlights, highlightInput.trim()]);
      setHighlightInput('');
    }
  };

  const handleRemoveHighlight = (item) => {
    setHighlights(highlights.filter((h) => h !== item));
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setIsUploadingImage(true);
    try {
      const { url } = await uploadService.uploadImage(file);
      setImage(url);
    } catch (err) {
      setUploadError(err.message || 'Image upload failed.');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = (targetStatus) => {
    const payload = {
      title,
      category,
      author,
      type,
      theme,
      price,
      discount,
      image,
      alt: alt || title,
      description,
      highlights,
      sale,
      stock: stock === '' ? null : Number(stock),
      status: targetStatus || status
    };

    onSubmit(payload);
    setToastMessage('Product saved successfully!');
    setTimeout(() => setToastMessage(''), 3000);
  };

  const priceHint = String(price).match(/\d[\d,]*(\.\d+)?/)?.[0];

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSave('published'); }}>
      {toastMessage && (
        <div className="cs-toast" role="status">
          <CheckCircle2 size={17} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="admin-split">
        <div className="cs-stack cs-stack--lg">
          <div className="admin-card">
            <div className="admin-card__header"><h2 className="admin-card__title">Details</h2></div>
            <div className="admin-card__body cs-stack">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-title">Title</label>
                <input id="p-title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="admin-input" placeholder="e.g. Be Positive" />
              </div>
              <div className="cs-row cs-row--3">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="p-author">Author</label>
                  <input id="p-author" type="text" value={author} onChange={(e) => setAuthor(e.target.value)} className="admin-input" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="p-type">Type</label>
                  <input id="p-type" type="text" value={type} onChange={(e) => setType(e.target.value)} className="admin-input" placeholder="e.g. Workbook" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="p-category">Category</label>
                  <select id="p-category" value={category} onChange={(e) => setCategory(e.target.value)} className="admin-select">
                    <option value="BOOKS">Books</option>
                    <option value="WORKBOOKS">Workbooks</option>
                    <option value="RESOURCES">Resources</option>
                  </select>
                </div>
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-theme">Theme</label>
                <input id="p-theme" type="text" value={theme} onChange={(e) => setTheme(e.target.value)} className="admin-input" placeholder="e.g. Positive Mindset · Growth" />
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-desc">Description</label>
                <textarea id="p-desc" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} className="admin-textarea" placeholder="What this book covers, who it's for..." />
              </div>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card__header">
              <div>
                <h2 className="admin-card__title">Highlights</h2>
                <div className="admin-card__sub">Short points shown as a list on the product page.</div>
              </div>
            </div>
            <div className="admin-card__body cs-stack">
              <div className="cs-input-action">
                <input
                  type="text"
                  aria-label="New highlight"
                  placeholder="e.g. Build healthier thinking habits"
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddHighlight(); } }}
                  className="admin-input"
                />
                <button type="button" onClick={handleAddHighlight} className="admin-btn"><Plus size={15} /> Add</button>
              </div>
              {highlights.length > 0 ? (
                <ul className="cs-highlights">
                  {highlights.map((h) => (
                    <li key={h}>
                      <span>{h}</span>
                      <button type="button" className="admin-action-btn admin-action-btn--danger" onClick={() => handleRemoveHighlight(h)} aria-label={`Remove “${h}”`} title="Remove">
                        <X size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-hint" style={{ margin: 0 }}>No highlights yet.</p>
              )}
            </div>
          </div>
        </div>

        <div className="cs-stack cs-stack--lg">
          <div className="admin-card">
            <div className="admin-card__header"><h2 className="admin-card__title">Price &amp; stock</h2></div>
            <div className="admin-card__body cs-stack">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-price">Price</label>
                <input id="p-price" type="text" required value={price} onChange={(e) => setPrice(e.target.value)} className="admin-input" placeholder="e.g. ₹150–₹200" />
                <span className="admin-hint">The first number is the cart price{priceHint ? ` (now ₹${priceHint})` : ''}.</span>
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-discount">Discount label <span className="cs-muted" style={{ fontWeight: 400 }}>(optional)</span></label>
                <input id="p-discount" type="text" value={discount} onChange={(e) => setDiscount(e.target.value)} className="admin-input" placeholder="e.g. 40% OFF" />
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-stock">Stock</label>
                <input id="p-stock" type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} className="admin-input" placeholder="Not tracked" />
                <span className="admin-hint">0 shows “Out of stock” and blocks add-to-cart. Leave blank to not track.</span>
              </div>
              <label className="cs-check" htmlFor="product-sale">
                <input type="checkbox" id="product-sale" checked={sale} onChange={(e) => setSale(e.target.checked)} />
                <span><strong>Show “On sale” badge</strong></span>
              </label>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card__header"><h2 className="admin-card__title">Cover image</h2></div>
            <div className="admin-card__body cs-stack">
              <div className="cs-media-preview cs-media-preview--book">
                {image ? (
                  <img src={image} alt="Cover preview" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                ) : (
                  <span>No cover image</span>
                )}
              </div>
              <div className="cs-input-action">
                <input type="text" aria-label="Cover image URL" value={image} onChange={(e) => setImage(e.target.value)} className="admin-input" placeholder="/assets/images/books/..." />
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImageFileChange} style={{ display: 'none' }} />
                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploadingImage} className="admin-btn">
                  <Upload size={15} /> {isUploadingImage ? 'Uploading…' : 'Upload'}
                </button>
              </div>
              {uploadError && <div className="cs-error">{uploadError}</div>}
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-alt">Alt text</label>
                <input id="p-alt" type="text" value={alt} onChange={(e) => setAlt(e.target.value)} className="admin-input" placeholder="Defaults to the title" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-savebar">
        <span className="admin-savebar__note">{isEditing ? `Currently ${status === 'published' ? 'published' : 'a draft'}` : 'New product'}</span>
        <button type="button" className="admin-btn" onClick={() => navigate('/admin/products')}>Cancel</button>
        <button type="button" className="admin-btn" onClick={() => handleSave('draft')}>Save as draft</button>
        <button type="submit" className="admin-btn admin-btn--primary">
          <Save size={15} />
          <span>{isEditing ? 'Save & publish' : 'Publish product'}</span>
        </button>
      </div>
    </form>
  );
}
