import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import ProductForm from '../components/ProductForm';
import EmptyState from '../components/EmptyState';
import { productService } from '../services/productService';

export default function ProductEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    productService.getProductById(id).then((p) => {
      setProduct(p);
      setLoading(false);
    });
  }, [id]);

  const handleSubmit = async (formData) => {
    try {
      await productService.updateProduct(id, formData);
      navigate('/admin/products');
    } catch (err) {
      console.error('Failed to update product:', err);
    }
  };

  if (loading) {
    return (
      <AdminLayout title="Edit product">
        <div className="admin-card admin-empty"><p className="admin-empty__text">Loading product…</p></div>
      </AdminLayout>
    );
  }

  if (!product) {
    return (
      <AdminLayout title="Edit product">
        <EmptyState
          title="Product not found"
          description="It may have been deleted."
          action={<Link to="/admin/products" className="admin-btn">Back to products</Link>}
        />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Edit product" subtitle={product.title}>
      <ProductForm initialData={product} onSubmit={handleSubmit} isEditing={true} />
    </AdminLayout>
  );
}
