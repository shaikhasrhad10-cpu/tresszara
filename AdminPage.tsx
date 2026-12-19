import { useEffect, useState, useRef } from 'react';
import { Plus, Pencil, Trash2, X, Upload, Save, Star, Loader2, FileText, Package } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Category, Product } from '@/types';
import { formatINR } from '@/lib/format';
import { AdminAccess } from '@/components/AdminAccess';
import { AdminOrders } from '@/components/AdminOrders';
import { useAuth } from '@/context/AuthContext';

type Draft = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  compare_at_price: string;
  category_id: string;
  image_url: string;
  gallery: string[];
  sizes: string[];
  colors: string[];
  in_stock: boolean;
  is_new: boolean;
  is_bestseller: boolean;
  rating: string;
};

const EMPTY_DRAFT: Draft = {
  name: '',
  slug: '',
  description: '',
  price: '',
  compare_at_price: '',
  category_id: '',
  image_url: '',
  gallery: [],
  sizes: ['S', 'M', 'L', 'XL'],
  colors: [],
  in_stock: true,
  is_new: true,
  is_bestseller: false,
  rating: '5.0',
};

const CONTENT_FIELDS: { key: string; label: string; group: string }[] = [
  { key: 'announcement', label: 'Announcement Bar Text', group: 'Header' },
  { key: 'hero.eyebrow', label: 'Hero Eyebrow Text', group: 'Homepage Hero' },
  { key: 'hero.heading', label: 'Hero Main Heading', group: 'Homepage Hero' },
  { key: 'hero.subtext', label: 'Hero Subtext', group: 'Homepage Hero' },
  { key: 'hero.button', label: 'Hero Button Label', group: 'Homepage Hero' },
  { key: 'promise1.title', label: 'Promise 1 Title', group: 'Promise Strip' },
  { key: 'promise1.sub', label: 'Promise 1 Description', group: 'Promise Strip' },
  { key: 'promise2.title', label: 'Promise 2 Title', group: 'Promise Strip' },
  { key: 'promise2.sub', label: 'Promise 2 Description', group: 'Promise Strip' },
  { key: 'promise3.title', label: 'Promise 3 Title', group: 'Promise Strip' },
  { key: 'promise3.sub', label: 'Promise 3 Description', group: 'Promise Strip' },
  { key: 'newArrivals.eyebrow', label: 'New Arrivals Eyebrow', group: 'New Arrivals Section' },
  { key: 'newArrivals.title', label: 'New Arrivals Title', group: 'New Arrivals Section' },
  { key: 'newArrivals.sub', label: 'New Arrivals Subtitle', group: 'New Arrivals Section' },
  { key: 'editorial.eyebrow', label: 'Editorial Eyebrow', group: 'Editorial Banner' },
  { key: 'editorial.heading', label: 'Editorial Heading', group: 'Editorial Banner' },
  { key: 'editorial.button', label: 'Editorial Button Label', group: 'Editorial Banner' },
  { key: 'bestSellers.eyebrow', label: 'Best Sellers Eyebrow', group: 'Best Sellers Section' },
  { key: 'bestSellers.title', label: 'Best Sellers Title', group: 'Best Sellers Section' },
  { key: 'bestSellers.sub', label: 'Best Sellers Subtitle', group: 'Best Sellers Section' },
  { key: 'reviews.eyebrow', label: 'Reviews Eyebrow', group: 'Reviews Section' },
  { key: 'reviews.title', label: 'Reviews Title', group: 'Reviews Section' },
  { key: 'footer.about', label: 'Footer About Text', group: 'Footer' },
  { key: 'footer.newsletter', label: 'Footer Newsletter Text', group: 'Footer' },
];

function slugify(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function AdminPage() {
  return (
    <AdminAccess>
      <AdminPageContent />
    </AdminAccess>
  );
}

function AdminPageContent() {
  const { signOut } = useAuth();
  const [section, setSection] = useState<'products' | 'content'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'list' | 'edit'>('list');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    refresh();
    supabase.from('categories').select('*').order('name').then(({ data }) => {
      setCategories(data ?? []);
    });
  }, []);

  async function refresh() {
    setLoading(true);
    const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false });
    setProducts(data ?? []);
    setLoading(false);
  }

  function startNew() {
    setError(null);
    setEditing({ ...EMPTY_DRAFT, category_id: categories[0]?.id ?? '' });
    setTab('edit');
  }

  function startEdit(p: Product) {
    setError(null);
    setEditing({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description ?? '',
      price: String(p.price),
      compare_at_price: p.compare_at_price ? String(p.compare_at_price) : '',
      category_id: p.category_id ?? '',
      image_url: p.image_url ?? '',
      gallery: p.gallery ?? [],
      sizes: p.sizes ?? [],
      colors: p.colors ?? [],
      in_stock: p.in_stock,
      is_new: p.is_new,
      is_bestseller: p.is_bestseller,
      rating: String(p.rating),
    });
    setTab('edit');
  }

  // Shrinks a photo in the browser (max 1200px wide, WebP) so the shop stays fast.
  async function shrinkImage(file: File): Promise<Blob | null> {
    try {
      const bitmap = await createImageBitmap(file);
      const maxSide = 1200;
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8));
      return blob && blob.size < file.size ? blob : null;
    } catch {
      return null;
    }
  }

  async function uploadImage(file: File): Promise<string | null> {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a JPEG, PNG, or WebP image.');
      return null;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Please upload an image smaller than 15 MB.');
      return null;
    }
    const shrunk = await shrinkImage(file);
    const body: Blob = shrunk ?? file;
    const ext = shrunk ? 'webp' : file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const contentType = shrunk ? 'image/webp' : file.type;
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: upErr } = await supabase.storage.from('product-images').upload(path, body, {
      cacheControl: '31536000',
      contentType,
      upsert: false,
    });
    if (upErr) {
      setError(`Image upload failed: ${upErr.message}`);
      return null;
    }
    const { data } = supabase.storage.from('product-images').getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!editing || !e.target.files?.length) return;
    const url = await uploadImage(e.target.files[0]);
    if (url) {
      setEditing({ ...editing, image_url: url, gallery: [url] });
    }
  }

  function arrayFromInput(value: string): string[] {
    return value.split(',').map((s) => s.trim()).filter(Boolean);
  }

  async function save() {
    if (!editing) return;
    setError(null);
    const saveError: string | null = null;

    if (!editing.name.trim()) {
      setError('Please enter a product name.');
      return;
    }
    const priceNum = Number(editing.price);
    if (!editing.price || isNaN(priceNum) || priceNum <= 0) {
      setError('Please enter a valid price.');
      return;
    }

    const slug = editing.slug.trim() || slugify(editing.name);
    const payload = {
      name: editing.name.trim(),
      slug,
      description: editing.description.trim() || null,
      price: priceNum,
      compare_at_price: editing.compare_at_price ? Number(editing.compare_at_price) : null,
      category_id: editing.category_id || null,
      image_url: editing.image_url || null,
      gallery: editing.gallery.length ? editing.gallery : editing.image_url ? [editing.image_url] : null,
      sizes: editing.sizes.length ? editing.sizes : null,
      colors: editing.colors.length ? editing.colors : null,
      in_stock: editing.in_stock,
      is_new: editing.is_new,
      is_bestseller: editing.is_bestseller,
      rating: Number(editing.rating) || 5.0,
    };

    setSaving(true);
    let err: string | null = null;
    if (editing.id) {
      const { error: e } = await supabase.from('products').update(payload).eq('id', editing.id);
      if (e) err = e.message;
    } else {
      const { error: e } = await supabase.from('products').insert(payload);
      if (e) err = e.message;
    }
    setSaving(false);

    if (err) {
      setError(err);
      return;
    }
    void saveError;
    await refresh();
    setEditing(null);
    setTab('list');
  }

  async function remove(p: Product) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    await supabase.from('products').delete().eq('id', p.id);
    await refresh();
  }

  if (section === 'content') {
    return <ContentEditor onBack={() => setSection('products')} />;
  }

  if (tab === 'edit' && editing) {
    return (
      <div className="container-wide py-10">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="font-serif text-3xl text-ink-900">
            {editing.id ? 'Edit Product' : 'New Product'}
          </h1>
          <button
            onClick={() => { setEditing(null); setTab('list'); }}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-widest2 text-ink-700 hover:text-ink-900"
          >
            <X size={16} /> Close
          </button>
        </div>

        {error && (
          <div className="mb-6 border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            <div>
              <label className="label-text">Product Name</label>
              <input
                className="input-field"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value, slug: editing.slug || slugify(e.target.value) })}
                placeholder="e.g. Olive Embroidered Set"
              />
            </div>

            <div>
              <label className="label-text">Description</label>
              <textarea
                className="input-field min-h-[120px]"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Describe the fabric, fit, and detailing"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label-text">Price (INR)</label>
                <input
                  className="input-field"
                  inputMode="numeric"
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                  placeholder="6499"
                />
              </div>
              <div>
                <label className="label-text">Sale Price (optional)</label>
                <input
                  className="input-field"
                  inputMode="numeric"
                  value={editing.compare_at_price}
                  onChange={(e) => setEditing({ ...editing, compare_at_price: e.target.value })}
                  placeholder="8000"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label-text">Category</label>
                <select
                  className="input-field"
                  value={editing.category_id}
                  onChange={(e) => setEditing({ ...editing, category_id: e.target.value })}
                >
                  <option value="">— Select —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-text">Rating (1–5)</label>
                <input
                  className="input-field"
                  inputMode="decimal"
                  value={editing.rating}
                  onChange={(e) => setEditing({ ...editing, rating: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="label-text">Sizes (comma-separated)</label>
              <input
                className="input-field"
                value={editing.sizes.join(', ')}
                onChange={(e) => setEditing({ ...editing, sizes: arrayFromInput(e.target.value) })}
                placeholder="S, M, L, XL"
              />
            </div>

            <div>
              <label className="label-text">Colors (comma-separated)</label>
              <input
                className="input-field"
                value={editing.colors.join(', ')}
                onChange={(e) => setEditing({ ...editing, colors: arrayFromInput(e.target.value) })}
                placeholder="Olive, Ivory"
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2 text-sm text-ink-800">
                <input type="checkbox" checked={editing.in_stock} onChange={(e) => setEditing({ ...editing, in_stock: e.target.checked })} />
                In stock
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-800">
                <input type="checkbox" checked={editing.is_new} onChange={(e) => setEditing({ ...editing, is_new: e.target.checked })} />
                New arrival
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-800">
                <input type="checkbox" checked={editing.is_bestseller} onChange={(e) => setEditing({ ...editing, is_bestseller: e.target.checked })} />
                Best seller
              </label>
            </div>

            <div className="pt-4">
              <button onClick={save} disabled={saving} className="btn-primary">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {editing.id ? 'Save changes' : 'Add product'}
              </button>
            </div>
          </div>

          <div>
            <label className="label-text">Product Photo</label>
            <div
              className="relative aspect-[3/4] overflow-hidden border border-cream-300 bg-cream-100"
              onClick={() => fileInputRef.current?.click()}
            >
              {editing.image_url ? (
                <img src={editing.image_url} alt="Product preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-700/50">
                  <Upload size={28} />
                  <span className="text-xs uppercase tracking-widest2">Click to upload</span>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
            <p className="mt-3 text-xs text-ink-700/60">
              Or paste an image URL:
            </p>
            <input
              className="input-field mt-2"
              value={editing.image_url}
              onChange={(e) => setEditing({ ...editing, image_url: e.target.value, gallery: e.target.value ? [e.target.value] : [] })}
              placeholder="https://…"
            />
          </div>
        </div>
      </div>
    );
  }

	  return (
	    <div className="container-wide py-10">
	      <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
	        <div>
	          <p className="section-eyebrow">Tresszara Admin</p>
	          <h1 className="section-title mt-2">Manage Store</h1>
	        </div>
	        <div className="flex gap-3">
	          <button onClick={() => setSection('content')} className="btn-outline">
	            <FileText size={16} /> Edit Site Text
	          </button>
	          <button onClick={startNew} className="btn-primary">
	            <Plus size={16} /> Add product
	          </button>
	          <button onClick={() => void signOut()} className="btn-outline">
	            Sign out
	          </button>
	        </div>
	      </div>

      <div className="mb-6 flex gap-2 border-b border-cream-200">
	        <button
	          onClick={() => { setSection('products'); setTab('list'); }}
	          className="inline-flex items-center gap-2 border-b-2 border-ink-800 px-4 py-2 text-xs uppercase tracking-widest2 text-ink-900 transition-colors"
	        >
	          <Package size={14} /> Products
	        </button>
	        <button
	          onClick={() => setSection('content')}
	          className="inline-flex items-center gap-2 border-b-2 border-transparent px-4 py-2 text-xs uppercase tracking-widest2 text-ink-700/60 transition-colors hover:text-ink-900"
	        >
          <FileText size={14} /> Site Text
        </button>
      </div>

      {error && (
        <div className="mb-6 border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-ink-700/60">Loading products…</div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-serif text-2xl text-ink-800">No products yet</p>
          <p className="mt-2 text-sm text-ink-700/60">Click "Add product" to create your first one.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-cream-200 text-xs uppercase tracking-widest2 text-ink-700/70">
              <tr>
                <th className="py-3 pr-4">Product</th>
                <th className="py-3 pr-4">Category</th>
                <th className="py-3 pr-4">Price</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Rating</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const cat = categories.find((c) => c.id === p.category_id);
                return (
                  <tr key={p.id} className="border-b border-cream-200/70">
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-11 flex-shrink-0 overflow-hidden bg-cream-100">
                          {p.image_url && <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />}
                        </div>
                        <span className="font-serif text-base text-ink-900">{p.name}</span>
                      </div>
                    </td>
                    <td className="py-4 pr-4 text-ink-700">{cat?.name ?? '—'}</td>
                    <td className="py-4 pr-4 text-ink-700">{formatINR(p.price)}</td>
                    <td className="py-4 pr-4">
                      <div className="flex flex-wrap gap-1">
                        {p.is_new && <span className="bg-cream-200 px-2 py-0.5 text-[10px] uppercase tracking-widest2 text-ink-700">New</span>}
                        {p.is_bestseller && <span className="bg-cream-200 px-2 py-0.5 text-[10px] uppercase tracking-widest2 text-ink-700">Best</span>}
                        {!p.in_stock && <span className="bg-ink-800 px-2 py-0.5 text-[10px] uppercase tracking-widest2 text-cream-50">Sold out</span>}
                      </div>
                    </td>
                    <td className="py-4 pr-4">
                      <span className="inline-flex items-center gap-1 text-ink-700">
                        <Star size={13} fill="currentColor" className="text-clay-500" /> {p.rating.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <button onClick={() => startEdit(p)} className="p-2 text-ink-700 hover:text-ink-900" aria-label="Edit">
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => remove(p)} className="p-2 text-ink-700 hover:text-error" aria-label="Delete">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <AdminOrders />
    </div>
  );
}

function ContentEditor({ onBack }: { onBack: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('site_content').select('key, value').then(({ data }) => {
      const map: Record<string, string> = {};
      (data ?? []).forEach((row: { key: string; value: string }) => {
        map[row.key] = row.value;
      });
      setValues(map);
      setLoading(false);
    });
  }, []);

  const groups = Array.from(new Set(CONTENT_FIELDS.map((f) => f.group)));

  async function saveAll() {
    setSaving(true);
    setError(null);
    let err: string | null = null;
    for (const field of CONTENT_FIELDS) {
      const val = values[field.key] ?? '';
      const { error: e } = await supabase
        .from('site_content')
        .upsert({ key: field.key, value: val }, { onConflict: 'key' });
      if (e) err = e.message;
    }
    setSaving(false);
    if (err) {
      setError(err);
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  }

  if (loading) {
    return <div className="container-wide py-20 text-center text-sm text-ink-700/60">Loading text…</div>;
  }

  return (
    <div className="container-wide py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="section-eyebrow">Tresszara Admin</p>
          <h1 className="section-title mt-2">Edit Site Text</h1>
        </div>
        <button onClick={onBack} className="inline-flex items-center gap-2 text-xs uppercase tracking-widest2 text-ink-700 hover:text-ink-900">
          <X size={16} /> Back to Products
        </button>
      </div>

      <p className="mb-8 max-w-2xl text-sm text-ink-700/70">
        Change any text on your website here — hero headlines, promise strip, section titles,
        footer text, and the announcement bar. Click "Save changes" when done, and the text
        updates on your live site instantly.
      </p>

      {error && (
        <div className="mb-6 border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
          {error}
        </div>
      )}

      <div className="space-y-10">
        {groups.map((group) => (
          <div key={group}>
            <h3 className="mb-4 border-b border-cream-200 pb-2 font-serif text-xl text-ink-900">{group}</h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {CONTENT_FIELDS.filter((f) => f.group === group).map((field) => (
                <div key={field.key}>
                  <label className="label-text">{field.label}</label>
                  <textarea
                    className="input-field min-h-[60px]"
                    value={values[field.key] ?? ''}
                    onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-center gap-4">
        <button onClick={saveAll} disabled={saving} className="btn-primary">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Save changes
        </button>
        {saved && (
          <span className="text-sm text-success">Saved! Your site text has been updated.</span>
        )}
      </div>
    </div>
  );
}
