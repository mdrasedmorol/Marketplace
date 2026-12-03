'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMarketplace } from './MarketplaceProvider';
import { BD_LOCATIONS } from '@/lib/locations';
import { findProhibitedKeywords } from '@/lib/safety';
import type { categories } from '@/db/schema';
import type { HydratedListing } from '@/lib/listings-query';

async function compressAndWatermarkImage(file: File, addWatermark: boolean): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1200;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      if (addWatermark) {
        ctx.font = 'bold 18px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.textAlign = 'right';
        ctx.fillText('HaatBazar.bd', width - 16, height - 16);
      }
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : resolve(file)),
        'image/webp',
        0.82
      );
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function ListingForm({
  cats,
  existing,
}: {
  cats: (typeof categories.$inferSelect)[];
  existing?: HydratedListing;
}) {
  const router = useRouter();
  const { lang, user, showToast } = useMarketplace();
  const isBn = lang === 'bn';

  const [categoryId, setCategoryId] = useState<number>(
    existing?.categoryId || cats[0]?.id || 1
  );
  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [condition, setCondition] = useState<'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR'>(
    (existing?.condition as 'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR') || 'LIKE_NEW'
  );
  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [originalPrice, setOriginalPrice] = useState(
    existing?.originalPrice ? String(existing.originalPrice) : ''
  );
  const [isNegotiable, setIsNegotiable] = useState(existing?.isNegotiable ?? true);
  const [allowDirectDeal, setAllowDirectDeal] = useState(existing?.allowDirectDeal ?? true);
  const [allowCheckout, setAllowCheckout] = useState(existing?.allowCheckout ?? true);
  const [quantity, setQuantity] = useState(existing ? String(existing.quantity) : '1');
  const [sku, setSku] = useState(existing?.sku || '');
  const [warranty, setWarranty] = useState(existing?.warranty || '');
  const [returnPolicy, setReturnPolicy] = useState(existing?.returnPolicy || '');
  const [videoUrl, setVideoUrl] = useState(existing?.videoUrl || '');

  const [division, setDivision] = useState(existing?.division || user?.division || 'dhaka');
  const currentDivObj = useMemo(
    () => BD_LOCATIONS.find((d) => d.id === division) || BD_LOCATIONS[0],
    [division]
  );
  const [district, setDistrict] = useState(
    existing?.district || currentDivObj.districts[0].nameEn
  );
  const currentDistObj = useMemo(
    () =>
      currentDivObj.districts.find((d) => d.nameEn === district) || currentDivObj.districts[0],
    [currentDivObj, district]
  );
  const [area, setArea] = useState(existing?.area || currentDistObj.areas[0].nameEn);

  const [attributes, setAttributes] = useState<Record<string, string>>(
    existing?.attributes || {}
  );
  const [images, setImages] = useState<string[]>(
    existing?.images.map((i) => i.url) || []
  );
  const [addWatermark, setAddWatermark] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [variants, setVariants] = useState<
    { sku: string; size: string; color: string; price: string; stock: string }[]
  >(
    existing?.variants.map((v) => ({
      sku: v.sku || '',
      size: v.options.Size || '',
      color: v.options.Color || '',
      price: String(v.price),
      stock: String(v.stock),
    })) || []
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const selectedCat = cats.find((c) => c.id === categoryId) || cats[0];
  const flaggedKeywords = findProhibitedKeywords(`${title} ${description}`);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (images.length + files.length > 10) {
      showToast(isBn ? 'সর্বোচ্চ ১০টি ছবি আপলোড করা যাবে' : 'Maximum 10 images allowed');
      return;
    }

    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const compressed = await compressAndWatermarkImage(file, addWatermark);
        const fd = new FormData();
        fd.append('file', new File([compressed], 'photo.webp', { type: 'image/webp' }));
        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        const data = await res.json();
        if (res.ok && data.url) uploaded.push(data.url);
      }
      setImages((prev) => [...prev, ...uploaded]);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const next = [...images];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setImages(next);
  };

  const handleSubmit = async (isDraft = false) => {
    setError('');
    if (!user) {
      router.push('/login');
      return;
    }
    if (images.length === 0) {
      setError(isBn ? 'কমপক্ষে ১টি ছবি দিন' : 'Please add at least 1 photo');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        categoryId,
        condition,
        price: Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : null,
        isNegotiable,
        allowDirectDeal,
        allowCheckout,
        quantity: Number(quantity) || 1,
        sku: sku || null,
        warranty: warranty || null,
        returnPolicy: returnPolicy || null,
        videoUrl: videoUrl || null,
        division,
        district,
        area,
        attributes,
        images,
        variants: variants
          .filter((v) => v.price && (v.size || v.color))
          .map((v) => ({
            sku: v.sku || undefined,
            options: {
              ...(v.size ? { Size: v.size } : {}),
              ...(v.color ? { Color: v.color } : {}),
            },
            price: Number(v.price),
            stock: Number(v.stock) || 1,
          })),
        isDraft,
      };

      const url = existing ? `/api/listings/${existing.id}` : '/api/listings';
      const method = existing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save listing');
        return;
      }

      showToast(
        existing
          ? isBn
            ? 'লিস্টিং আপডেট হয়েছে!'
            : 'Listing updated!'
          : data.listing?.status === 'PENDING_REVIEW'
          ? isBn
            ? 'রিভিউয়ের জন্য জমা দেওয়া হয়েছে'
            : 'Submitted for moderation review'
          : isBn
          ? 'বিজ্ঞাপনটি লাইভ হয়েছে!'
          : 'Your listing is live!'
      );
      router.push('/dashboard');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-3">
          {isBn ? 'বিজ্ঞাপন দিতে লগইন করুন' : 'Login to Post an Ad'}
        </h1>
        <button
          onClick={() => router.push('/login')}
          className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold"
        >
          {isBn ? 'লগইন পেজে যান' : 'Go to Login'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {existing
              ? isBn
                ? 'লিস্টিং এডিট করুন'
                : 'Edit Listing'
              : isBn
              ? '২ মিনিটে নতুন বিজ্ঞাপন দিন'
              : 'Post a New Listing'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isBn
              ? 'নতুন বা পুরাতন যেকোনো পণ্যের সঠিক তথ্য ও ছবি দিন।'
              : 'Provide accurate details and photos for new or used items.'}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
            {error}
          </div>
        )}

        {flaggedKeywords.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isBn
                ? `সতর্কতা: নিষিদ্ধ বা সংবেদনশীল শব্দ শনাক্ত হয়েছে (${flaggedKeywords.join(', ')})। এটি মডারেশন রিভিউতে যাবে।`
                : `Warning: Flagged keywords detected (${flaggedKeywords.join(', ')}). Listing will require moderation review.`}
            </span>
          </div>
        )}

        {/* Category & Condition */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              {isBn ? 'ক্যাটাগরি *' : 'Category *'}
            </label>
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(Number(e.target.value));
                setAttributes({});
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-emerald-500"
            >
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {isBn ? c.nameBn : c.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              {isBn ? 'কন্ডিশন *' : 'Condition *'}
            </label>
            <select
              value={condition}
              onChange={(e) =>
                setCondition(e.target.value as 'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR')
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-emerald-500"
            >
              <option value="NEW">{isBn ? 'নতুন (New)' : 'Brand New'}</option>
              <option value="LIKE_NEW">{isBn ? 'লাইক-নিউ (প্রায় নতুন)' : 'Like New'}</option>
              <option value="GOOD">{isBn ? 'ভালো (Good)' : 'Good'}</option>
              <option value="FAIR">{isBn ? 'ব্যবহারযোগ্য (Fair)' : 'Fair'}</option>
            </select>
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              {isBn ? 'পণ্যের শিরোনাম *' : 'Listing Title *'}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isBn
                  ? 'যেমন: iPhone 14 Pro 256GB — অরিজিনাল বক্সসহ'
                  : 'e.g. iPhone 14 Pro 256GB with Original Box'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              {isBn ? 'বিস্তারিত বিবরণ *' : 'Description *'}
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isBn
                  ? 'পণ্যের অবস্থা, কতদিন ব্যবহার করা হয়েছে, সাথে কী কী থাকছে...'
                  : 'Condition, usage duration, accessories included...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Dynamic Category Attributes */}
        {selectedCat?.attributeSchema && selectedCat.attributeSchema.length > 0 && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              {isBn ? 'ক্যাটাগরি স্পেসিফিকেশন' : 'Category Specifications'}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {selectedCat.attributeSchema.map((field) => (
                <div key={field.key}>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    {isBn ? field.labelBn : field.labelEn}
                  </label>
                  {field.type === 'select' && field.options ? (
                    <select
                      value={attributes[field.key] || ''}
                      onChange={(e) =>
                        setAttributes((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                    >
                      <option value="">{isBn ? 'নির্বাচন করুন' : 'Select'}</option>
                      {field.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {isBn ? opt.labelBn : opt.labelEn}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type === 'number' ? 'number' : 'text'}
                      value={attributes[field.key] || ''}
                      onChange={(e) =>
                        setAttributes((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Price & Stock & Deal Paths */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              {isBn ? 'বিক্রয় মূল্য (৳) *' : 'Price (৳) *'}
            </label>
            <input
              type="number"
              required
              min={10}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              {isBn ? 'পূর্বের দাম (ঐচ্ছিক)' : 'Original Price (Optional)'}
            </label>
            <input
              type="number"
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              {isBn ? 'পরিমাণ (Stock)' : 'Quantity'}
            </label>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isNegotiable}
              onChange={(e) => setIsNegotiable(e.target.checked)}
              className="rounded text-emerald-600"
            />
            <span>{isBn ? 'দাম আলোচনা সাপেক্ষ (Negotiable)' : 'Price Negotiable'}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allowDirectDeal}
              onChange={(e) => setAllowDirectDeal(e.target.checked)}
              className="rounded text-emerald-600"
            />
            <span>{isBn ? 'চ্যাট ও ডাইরেক্ট ডিল' : 'Allow Direct Deal / Chat'}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allowCheckout}
              onChange={(e) => setAllowCheckout(e.target.checked)}
              className="rounded text-emerald-600"
            />
            <span>{isBn ? 'অনলাইন চেকআউট ও এসক্রো' : 'Allow Platform Checkout'}</span>
          </label>
        </div>

        {/* New Item Extras & Variants */}
        {condition === 'NEW' && (
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 space-y-4">
            <h3 className="text-xs font-bold text-emerald-900">
              {isBn ? 'নতুন পণ্যের অতিরিক্ত তথ্য ও ভ্যারিয়েন্ট' : 'New Product Details & Variants'}
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="SKU (e.g. HB-101)"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs"
              />
              <input
                type="text"
                placeholder={isBn ? 'ওয়ারেন্টি (যেমন: ১ বছর)' : 'Warranty'}
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                className="px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs"
              />
              <input
                type="text"
                placeholder={isBn ? 'রিটার্ন পলিসি' : 'Return Policy'}
                value={returnPolicy}
                onChange={(e) => setReturnPolicy(e.target.value)}
                className="px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs"
              />
            </div>

            <div className="space-y-2">
              {variants.map((v, i) => (
                <div key={i} className="grid grid-cols-5 gap-2 items-center">
                  <input
                    placeholder="Size"
                    value={v.size}
                    onChange={(e) => {
                      const next = [...variants];
                      next[i].size = e.target.value;
                      setVariants(next);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border bg-white text-xs"
                  />
                  <input
                    placeholder="Color"
                    value={v.color}
                    onChange={(e) => {
                      const next = [...variants];
                      next[i].color = e.target.value;
                      setVariants(next);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border bg-white text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Price"
                    value={v.price}
                    onChange={(e) => {
                      const next = [...variants];
                      next[i].price = e.target.value;
                      setVariants(next);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border bg-white text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Stock"
                    value={v.stock}
                    onChange={(e) => {
                      const next = [...variants];
                      next[i].stock = e.target.value;
                      setVariants(next);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setVariants(variants.filter((_, idx) => idx !== i))}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg justify-self-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setVariants([
                    ...variants,
                    { sku: '', size: '', color: '', price: price || '0', stock: '5' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                {isBn ? 'ভ্যারিয়েন্ট (সাইজ/কালার) যোগ করুন' : 'Add Size/Color Variant'}
              </button>
            </div>
          </div>
        )}

        {/* Location */}
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              {isBn ? 'বিভাগ *' : 'Division *'}
            </label>
            <select
              value={division}
              onChange={(e) => {
                const div = BD_LOCATIONS.find((d) => d.id === e.target.value) || BD_LOCATIONS[0];
                setDivision(div.id);
                setDistrict(div.districts[0].nameEn);
                setArea(div.districts[0].areas[0].nameEn);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            >
              {BD_LOCATIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {isBn ? d.nameBn : d.nameEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              {isBn ? 'জেলা *' : 'District *'}
            </label>
            <select
              value={district}
              onChange={(e) => {
                const dist =
                  currentDivObj.districts.find((d) => d.nameEn === e.target.value) ||
                  currentDivObj.districts[0];
                setDistrict(dist.nameEn);
                setArea(dist.areas[0].nameEn);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            >
              {currentDivObj.districts.map((d) => (
                <option key={d.nameEn} value={d.nameEn}>
                  {isBn ? d.nameBn : d.nameEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              {isBn ? 'এলাকা *' : 'Area *'}
            </label>
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            >
              {currentDistObj.areas.map((a) => (
                <option key={a.nameEn} value={a.nameEn}>
                  {isBn ? a.nameBn : a.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Image Upload with Compression, Watermark & Reorder */}
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <label className="text-xs font-bold text-slate-700">
              {isBn ? `ছবি আপলোড করুন (সর্বোচ্চ ১০টি) *` : `Product Photos (up to 10) *`}
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={addWatermark}
                onChange={(e) => setAddWatermark(e.target.checked)}
                className="rounded text-emerald-600"
              />
              <span>{isBn ? 'অটো কম্প্রেস ও ওয়াটারমার্ক' : 'Auto compress & watermark'}</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-3">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative w-28 h-24 rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 group"
              >
                <img src={url} alt="" className="w-full h-full object-cover" />
                {idx === 0 && (
                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">
                    Cover
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-black/60 flex items-center justify-around py-1 opacity-0 group-hover:opacity-100 transition">
                  <button
                    type="button"
                    onClick={() => moveImage(idx, -1)}
                    className="text-white p-0.5"
                    title="Move left"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, i) => i !== idx))}
                    className="text-rose-300 p-0.5"
                    title="Remove"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 1)}
                    className="text-white p-0.5"
                    title="Move right"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {images.length < 10 && (
              <label className="w-28 h-24 rounded-2xl border-2 border-dashed border-slate-300 hover:border-emerald-500 flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-emerald-700 cursor-pointer transition">
                {uploading ? (
                  <Upload className="w-5 h-5 animate-bounce" />
                ) : (
                  <ImagePlus className="w-5 h-5" />
                )}
                <span className="text-[11px] font-medium">
                  {uploading ? '...' : isBn ? 'ছবি যোগ' : 'Add Photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFilesSelected}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500">
            <span>{isBn ? 'দ্রুত নমুনা ছবি:' : 'Quick sample:'}</span>
            {['/demo/iphone14-1.svg', '/demo/macbook-1.svg', '/demo/r15-1.svg', '/demo/sofa-1.svg'].map(
              (sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() =>
                    images.length < 10 && setImages((prev) => [...prev, sample])
                  }
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  + {sample.split('/').pop()?.replace('-1.svg', '')}
                </button>
              )
            )}
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          {!existing && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(true)}
              className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700"
            >
              {isBn ? 'ড্রাফট সেভ করুন' : 'Save Draft'}
            </button>
          )}
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit(false)}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow transition"
          >
            {submitting
              ? isBn
                ? 'সংরক্ষণ হচ্ছে...'
                : 'Saving...'
              : existing
              ? isBn
                ? 'আপডেট করুন'
                : 'Save Changes'
              : isBn
              ? 'বিজ্ঞাপন প্রকাশ করুন'
              : 'Publish Listing'}
          </button>
        </div>
      </div>
    </div>
  );
}
