import { NextResponse } from 'next/server';
import { queryListings } from '@/lib/listings-query';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim() || '';
  if (!q) {
    return NextResponse.json({ suggestions: [] });
  }

  const matches = await queryListings({ q, limit: 6 });
  return NextResponse.json({
    suggestions: matches.map((m) => ({
      id: m.id,
      slug: m.slug,
      title: m.title,
      price: m.price,
      image: m.images[0]?.url || '/demo/iphone14-1.svg',
      categoryBn: m.category?.nameBn || '',
      categoryEn: m.category?.nameEn || '',
    })),
  });
}
