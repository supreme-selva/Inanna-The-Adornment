import { supabase } from '../../js/supabase-client.js';
import { showToast } from './admin-ui.js';

export async function fetchAllProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function updateProduct(id, updates) {
  const { error } = await supabase
    .from('products')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
  showToast('Product updated successfully');
}

export async function toggleVisibility(id, hidden) {
  const { error } = await supabase
    .from('products')
    .update({ hidden, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
  showToast(hidden ? 'Product hidden from store' : 'Product is now visible');
}

export async function toggleStock(id, inStock) {
  const { error } = await supabase
    .from('products')
    .update({ in_stock: inStock, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
  showToast(inStock ? 'Marked as in stock' : 'Marked as out of stock');
}

export async function deleteProduct(id) {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', id);

  if (error) throw error;
  showToast('Product deleted');
}

export async function addProduct(productData) {
  const { data, error } = await supabase
    .from('products')
    .insert([productData])
    .select()
    .single();

  if (error) throw error;
  showToast('Product added successfully');
  return data;
}
