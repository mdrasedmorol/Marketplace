import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { count } from 'drizzle-orm';
import { db, executeRawSql } from './index';
import { POSTGRES_DDL } from './ddl';
import {
  users,
  sellerProfiles,
  addresses,
  categories,
  listings,
  listingImages,
  listingVariants,
  conversations,
  offers,
  messages,
  orders,
  orderItems,
  payments,
  walletTransactions,
  reviews,
  reports,
  notifications,
  promotions,
  platformSettings,
  auditLogs,
  type AttributeFieldSchema,
} from './schema';

function makeProductSvg(
  title: string,
  subtitle: string,
  badge: string,
  bgFrom: string,
  bgTo: string,
  iconType: 'phone' | 'laptop' | 'bike' | 'sofa' | 'shirt' | 'camera' | 'appliance' | 'book'
): string {
  const icons: Record<string, string> = {
    phone: `<rect x="255" y="95" width="130" height="225" rx="22" fill="#0f172a" stroke="#e2e8f0" stroke-width="5"/><rect x="268" y="118" width="104" height="176" rx="10" fill="#38bdf8" opacity="0.28"/><circle cx="320" cy="306" r="6" fill="#94a3b8"/><rect x="298" y="104" width="44" height="6" rx="3" fill="#475569"/>`,
    laptop: `<rect x="195" y="105" width="250" height="155" rx="14" fill="#0f172a" stroke="#e2e8f0" stroke-width="5"/><rect x="210" y="120" width="220" height="125" rx="6" fill="#34d399" opacity="0.25"/><path d="M165 268 L475 268 L455 292 L185 292 Z" fill="#cbd5e1"/>`,
    bike: `<circle cx="235" cy="248" r="52" fill="none" stroke="#f8fafc" stroke-width="10"/><circle cx="405" cy="248" r="52" fill="none" stroke="#f8fafc" stroke-width="10"/><path d="M235 248 L305 170 L375 182 L405 248 M285 162 L332 162 M305 170 L328 248 L235 248" fill="none" stroke="#fbbf24" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
    sofa: `<rect x="175" y="165" width="290" height="90" rx="18" fill="#fef3c7" opacity="0.9"/><rect x="160" y="195" width="38" height="75" rx="10" fill="#fde68a"/><rect x="442" y="195" width="38" height="75" rx="10" fill="#fde68a"/><rect x="190" y="270" width="16" height="24" rx="4" fill="#78350f"/><rect x="434" y="270" width="16" height="24" rx="4" fill="#78350f"/>`,
    shirt: `<path d="M250 115 L290 100 Q320 120 350 100 L390 115 L425 165 L390 190 L375 165 L375 295 L265 295 L265 165 L250 190 L215 165 Z" fill="#f8fafc" opacity="0.92"/>`,
    camera: `<rect x="200" y="140" width="240" height="150" rx="22" fill="#0f172a" stroke="#f8fafc" stroke-width="5"/><rect x="258" y="116" width="84" height="26" rx="8" fill="#1e293b"/><circle cx="320" cy="215" r="46" fill="#334155" stroke="#38bdf8" stroke-width="6"/><circle cx="320" cy="215" r="22" fill="#0ea5e9" opacity="0.5"/>`,
    appliance: `<rect x="235" y="96" width="170" height="218" rx="16" fill="#f8fafc" opacity="0.92"/><line x1="235" y1="168" x2="405" y2="168" stroke="#94a3b8" stroke-width="4"/><rect x="255" y="122" width="14" height="28" rx="4" fill="#0f172a"/><rect x="255" y="188" width="14" height="44" rx="4" fill="#0f172a"/>`,
    book: `<rect x="220" y="105" width="190" height="200" rx="12" fill="#fef3c7"/><rect x="220" y="105" width="32" height="200" rx="6" fill="#d97706"/><line x1="275" y1="150" x2="380" y2="150" stroke="#78350f" stroke-width="6" stroke-linecap="round"/><line x1="275" y1="180" x2="365" y2="180" stroke="#92400e" stroke-width="5" stroke-linecap="round"/>`,
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 440">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgFrom}"/>
      <stop offset="100%" stop-color="${bgTo}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="440" fill="url(#g)"/>
  <circle cx="540" cy="70" r="110" fill="#ffffff" opacity="0.08"/>
  <circle cx="90" cy="370" r="95" fill="#ffffff" opacity="0.08"/>
  ${icons[iconType] || icons.phone}
  <rect x="24" y="24" width="145" height="32" rx="16" fill="#0f172a" opacity="0.72"/>
  <text x="96" y="45" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#ffffff" text-anchor="middle">${badge}</text>
  <text x="320" y="368" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="#ffffff" text-anchor="middle">${title.replace(/&/g, '&amp;')}</text>
  <text x="320" y="398" font-family="system-ui, sans-serif" font-size="14" fill="#e2e8f0" text-anchor="middle">${subtitle.replace(/&/g, '&amp;')}</text>
  <text x="580" y="420" font-family="system-ui, sans-serif" font-size="12" fill="#ffffff" opacity="0.45" text-anchor="end">HaatBazar.bd</text>
</svg>`;
}

function ensureDemoImages(): Record<string, string[]> {
  const demoDir = path.join(process.cwd(), 'public', 'demo');
  fs.mkdirSync(demoDir, { recursive: true });

  const specs: {
    key: string;
    title: string;
    subtitle: string;
    badge: string;
    bgFrom: string;
    bgTo: string;
    icon: 'phone' | 'laptop' | 'bike' | 'sofa' | 'shirt' | 'camera' | 'appliance' | 'book';
  }[] = [
    { key: 'iphone14', title: 'iPhone 14 Pro 256GB', subtitle: 'Battery Health 91% • Box Available', badge: 'LIKE NEW', bgFrom: '#0f172a', bgTo: '#1e3a8a', icon: 'phone' },
    { key: 's24ultra', title: 'Samsung Galaxy S24 Ultra', subtitle: 'Official Warranty • Brand New', badge: 'BRAND NEW', bgFrom: '#064e3b', bgTo: '#047857', icon: 'phone' },
    { key: 'macbook', title: 'MacBook Air M2 16GB/512GB', subtitle: 'Cycle Count 34 • Mint Condition', badge: 'LIKE NEW', bgFrom: '#1e293b', bgTo: '#0f766e', icon: 'laptop' },
    { key: 'thinkpad', title: 'Lenovo ThinkPad T14 Gen 3', subtitle: 'Core i7 12th Gen • 16GB RAM', badge: 'GOOD', bgFrom: '#334155', bgTo: '#1e293b', icon: 'laptop' },
    { key: 'r15', title: 'Yamaha R15 V4 Racing Blue', subtitle: '11,400 km • Dhaka Metro Papers', badge: 'USED BIKE', bgFrom: '#1d4ed8', bgTo: '#0f172a', icon: 'bike' },
    { key: 'corolla', title: 'Toyota Axio Hybrid 2018', subtitle: '48,000 km • Fresh First Party', badge: 'VERIFIED', bgFrom: '#374151', bgTo: '#111827', icon: 'bike' },
    { key: 'sofa', title: 'Segun Wood L-Shape Sofa Set', subtitle: '5-Seater • Custom Cushion Cover', badge: 'FURNITURE', bgFrom: '#78350f', bgTo: '#b45309', icon: 'sofa' },
    { key: 'panjabi', title: 'Premium Cotton Eid Panjabi', subtitle: 'Sizes M, L, XL • Gift Box Included', badge: 'NEW ARRIVAL', bgFrom: '#065f46', bgTo: '#059669', icon: 'shirt' },
    { key: 'camera', title: 'Sony Alpha A7 III + 28-70mm', subtitle: 'Shutter 8k • Extra Original Battery', badge: 'CAMERA', bgFrom: '#18181b', bgTo: '#4338ca', icon: 'camera' },
    { key: 'fridge', title: 'Walton Inverter Fridge 285L', subtitle: '10 Years Compressor Warranty', badge: 'WARRANTY', bgFrom: '#0369a1', bgTo: '#0f172a', icon: 'appliance' },
    { key: 'cycle', title: 'Phoenix Alloy MTB 26-inch', subtitle: 'Shimano 21-Speed Gear • Disc Brake', badge: 'FAIR PRICE', bgFrom: '#b91c1c', bgTo: '#7f1d1d', icon: 'bike' },
    { key: 'books', title: 'Humayun Ahmed 10-Book Bundle', subtitle: 'Hardcover Collection • Clean Pages', badge: 'COLLECTION', bgFrom: '#92400e', bgTo: '#78350f', icon: 'book' },
    { key: 'buds', title: 'AirPods Pro 2nd Gen USB-C', subtitle: 'Sealed Pack • 1 Year Apple Care', badge: 'SEALED', bgFrom: '#047857', bgTo: '#065f46', icon: 'phone' },
    { key: 'desk', title: 'Ergonomic Study & Gaming Desk', subtitle: '120x60cm Metal Frame • Oak Top', badge: 'NEW STOCK', bgFrom: '#475569', bgTo: '#0f172a', icon: 'sofa' },
  ];

  const result: Record<string, string[]> = {};
  for (const s of specs) {
    const file1 = `${s.key}-1.svg`;
    const file2 = `${s.key}-2.svg`;
    const p1 = path.join(demoDir, file1);
    const p2 = path.join(demoDir, file2);
    if (!fs.existsSync(p1)) {
      fs.writeFileSync(p1, makeProductSvg(s.title, s.subtitle, s.badge, s.bgFrom, s.bgTo, s.icon), 'utf8');
    }
    if (!fs.existsSync(p2)) {
      fs.writeFileSync(p2, makeProductSvg(s.title, 'Detail View • Inspected Listing', 'PHOTO 2', s.bgTo, s.bgFrom, s.icon), 'utf8');
    }
    result[s.key] = [`/demo/${file1}`, `/demo/${file2}`];
  }
  return result;
}

export async function runSeed(): Promise<void> {
  await executeRawSql(POSTGRES_DDL);
  const existing = await db.select({ total: count() }).from(categories);
  if ((existing[0]?.total ?? 0) > 0) {
    ensureDemoImages();
    return;
  }

  const demoImgs = ensureDemoImages();
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Users (Buyer, Seller, Shopkeeper, Moderator, Admin)
  const insertedUsers = await db
    .insert(users)
    .values([
      {
        phone: '01711000001',
        email: 'buyer@haatbazar.bd',
        passwordHash,
        name: 'রিফাত আহমেদ',
        bio: 'প্রযুক্তি ও বই ভালোবাসি',
        division: 'dhaka',
        district: 'Dhaka',
        area: 'Dhanmondi',
        role: 'USER',
        status: 'ACTIVE',
        phoneVerifiedAt: new Date(),
      },
      {
        phone: '01711000002',
        email: 'tanvir@haatbazar.bd',
        passwordHash,
        name: 'তানভীর হাসান',
        bio: 'ব্যক্তিগত ব্যবহৃত গ্যাজেট ও বাইক বিক্রি করি',
        division: 'dhaka',
        district: 'Dhaka',
        area: 'Mirpur',
        role: 'USER',
        status: 'ACTIVE',
        phoneVerifiedAt: new Date(),
      },
      {
        phone: '01711000003',
        email: 'shop@haatbazar.bd',
        passwordHash,
        name: 'সাদিয়া রহমান',
        bio: 'গ্যাজেট বাংলা শপ — অফিশিয়াল ও গ্যারান্টিযুক্ত পণ্য',
        division: 'dhaka',
        district: 'Dhaka',
        area: 'Bashundhara',
        role: 'USER',
        status: 'ACTIVE',
        phoneVerifiedAt: new Date(),
      },
      {
        phone: '01711000004',
        email: 'mod@haatbazar.bd',
        passwordHash,
        name: 'নাজমুল হক (মডারেটর)',
        bio: 'কমিউনিটি সেফটি ও লিস্টিং রিভিউ টিম',
        division: 'chattogram',
        district: 'Chattogram',
        area: 'Agrabad',
        role: 'MODERATOR',
        status: 'ACTIVE',
        phoneVerifiedAt: new Date(),
      },
      {
        phone: '01711000005',
        email: 'admin@haatbazar.bd',
        passwordHash,
        name: 'মাহমুদ করিম (অ্যাডমিন)',
        bio: 'প্ল্যাটফর্ম অ্যাডমিনিস্ট্রেটর',
        division: 'dhaka',
        district: 'Dhaka',
        area: 'Gulshan',
        role: 'ADMIN',
        status: 'ACTIVE',
        phoneVerifiedAt: new Date(),
      },
    ])
    .returning();

  const [buyer, seller, shopkeeper, , admin] = insertedUsers;

  // 2. Seller Profiles
  await db.insert(sellerProfiles).values([
    {
      userId: seller.id,
      shopName: 'তানভীর স্টোর',
      slug: 'tanvir-store',
      bio: 'বিশ্বস্ত ব্যক্তিগত বিক্রেতা — মিরপুর, ঢাকা',
      verificationStatus: 'VERIFIED',
      nidNumber: '1994261234567',
      payoutMethod: 'BKASH',
      payoutAccount: '01711000002',
      avgRating: 4.8,
      reviewCount: 14,
      totalSales: 18,
      responseMinutes: 12,
      walletBalance: 4250,
      escrowBalance: 0,
    },
    {
      userId: shopkeeper.id,
      shopName: 'গ্যাজেট বাংলা শপ',
      slug: 'gadget-bangla',
      bio: '১০০% অথেনটিক নতুন স্মার্টফোন, অডিও ও ফ্যাশন কালেকশন। সারা বাংলাদেশে হোম ডেলিভারি।',
      verificationStatus: 'VERIFIED',
      nidNumber: '1991269876543',
      tradeLicense: 'TRAD/DSCC/045812',
      payoutMethod: 'NAGAD',
      payoutAccount: '01711000003',
      avgRating: 4.9,
      reviewCount: 42,
      totalSales: 67,
      responseMinutes: 8,
      walletBalance: 28400,
      escrowBalance: 14500,
    },
  ]);

  // 3. Addresses
  await db.insert(addresses).values([
    {
      userId: buyer.id,
      label: 'Home',
      recipientName: 'রিফাত আহমেদ',
      phone: '01711000001',
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Dhanmondi',
      details: 'House 24, Road 9/A, Dhanmondi, Dhaka',
      isDefault: true,
    },
  ]);

  // 4. Categories with dynamic attribute schemas
  const catSpecs: {
    nameBn: string;
    nameEn: string;
    slug: string;
    icon: string;
    commissionRate: number;
    sortOrder: number;
    attributeSchema: AttributeFieldSchema[];
  }[] = [
    {
      nameBn: 'মোবাইল ফোন',
      nameEn: 'Mobile Phones',
      slug: 'mobiles',
      icon: 'Smartphone',
      commissionRate: 4,
      sortOrder: 1,
      attributeSchema: [
        { key: 'brand', labelBn: 'ব্র্যান্ড', labelEn: 'Brand', type: 'text', required: true },
        { key: 'model', labelBn: 'মডেল', labelEn: 'Model', type: 'text', required: true },
        {
          key: 'storage',
          labelBn: 'স্টোরেজ',
          labelEn: 'Storage',
          type: 'select',
          options: [
            { value: '64GB', labelBn: '৬৪ জিবি', labelEn: '64GB' },
            { value: '128GB', labelBn: '১২৮ জিবি', labelEn: '128GB' },
            { value: '256GB', labelBn: '২৫৬ জিবি', labelEn: '256GB' },
            { value: '512GB', labelBn: '৫১২ জিবি', labelEn: '512GB' },
          ],
        },
        { key: 'ram', labelBn: 'র‍্যাম (RAM)', labelEn: 'RAM', type: 'text' },
      ],
    },
    {
      nameBn: 'ল্যাপটপ ও ইলেকট্রনিক্স',
      nameEn: 'Electronics & Laptops',
      slug: 'electronics',
      icon: 'Laptop',
      commissionRate: 5,
      sortOrder: 2,
      attributeSchema: [
        { key: 'brand', labelBn: 'ব্র্যান্ড', labelEn: 'Brand', type: 'text', required: true },
        { key: 'processor', labelBn: 'প্রসেসর / স্পেকস', labelEn: 'Processor / Specs', type: 'text' },
        { key: 'ram', labelBn: 'র‍্যাম', labelEn: 'RAM', type: 'text' },
        { key: 'storage', labelBn: 'স্টোরেজ', labelEn: 'Storage', type: 'text' },
      ],
    },
    {
      nameBn: 'গাড়ি ও বাইক',
      nameEn: 'Vehicles & Bikes',
      slug: 'vehicles',
      icon: 'Bike',
      commissionRate: 2.5,
      sortOrder: 3,
      attributeSchema: [
        { key: 'brand', labelBn: 'ব্র্যান্ড', labelEn: 'Brand', type: 'text', required: true },
        { key: 'year', labelBn: 'মডেল বছর', labelEn: 'Model Year', type: 'number', required: true },
        { key: 'mileage', labelBn: 'কিলোমিটার চলেছে', labelEn: 'Kilometers Driven', type: 'number', unit: 'km' },
        {
          key: 'fuel',
          labelBn: 'জ্বালানি',
          labelEn: 'Fuel Type',
          type: 'select',
          options: [
            { value: 'Octane', labelBn: 'অকটেন', labelEn: 'Octane' },
            { value: 'Hybrid', labelBn: 'হাইব্রিড', labelEn: 'Hybrid' },
            { value: 'Electric', labelBn: 'ইলেকট্রিক', labelEn: 'Electric' },
          ],
        },
      ],
    },
    {
      nameBn: 'ফার্নিচার ও হোম',
      nameEn: 'Furniture & Home',
      slug: 'furniture',
      icon: 'Sofa',
      commissionRate: 6,
      sortOrder: 4,
      attributeSchema: [
        { key: 'material', labelBn: 'উপাদান', labelEn: 'Material', type: 'text' },
        { key: 'dimensions', labelBn: 'সাইজ / মাপ', labelEn: 'Dimensions', type: 'text' },
      ],
    },
    {
      nameBn: 'ফ্যাশন ও পোশাক',
      nameEn: 'Fashion & Apparel',
      slug: 'fashion',
      icon: 'Shirt',
      commissionRate: 7,
      sortOrder: 5,
      attributeSchema: [
        { key: 'brand', labelBn: 'ব্র্যান্ড', labelEn: 'Brand', type: 'text' },
        { key: 'fabric', labelBn: 'কাপড় / ম্যাটেরিয়াল', labelEn: 'Fabric', type: 'text' },
      ],
    },
    {
      nameBn: 'হোম অ্যাপ্লায়েন্স',
      nameEn: 'Home Appliances',
      slug: 'home-appliances',
      icon: 'Refrigerator',
      commissionRate: 5,
      sortOrder: 6,
      attributeSchema: [
        { key: 'brand', labelBn: 'ব্র্যান্ড', labelEn: 'Brand', type: 'text' },
        { key: 'capacity', labelBn: 'ধারণক্ষমতা', labelEn: 'Capacity', type: 'text' },
      ],
    },
    {
      nameBn: 'বই ও শখের জিনিস',
      nameEn: 'Books & Hobbies',
      slug: 'books-hobbies',
      icon: 'BookOpen',
      commissionRate: 5,
      sortOrder: 7,
      attributeSchema: [
        { key: 'author', labelBn: 'লেখক / ব্র্যান্ড', labelEn: 'Author / Brand', type: 'text' },
        { key: 'language', labelBn: 'ভাষা', labelEn: 'Language', type: 'text' },
      ],
    },
  ];

  const insertedCats = await db.insert(categories).values(catSpecs).returning();
  const catBySlug = Object.fromEntries(insertedCats.map((c) => [c.slug, c]));

  const future30 = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const future7 = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  // 5. Listings
  const listingInputs: (typeof listings.$inferInsert & {
    imgs: string[];
    variants?: { sku: string; options: Record<string, string>; price: number; stock: number }[];
  })[] = [
    {
      sellerId: seller.id,
      categoryId: catBySlug['mobiles'].id,
      title: 'iPhone 14 Pro 256GB Deep Purple — অরিজিনাল বক্সসহ',
      slug: 'iphone-14-pro-256gb-deep-purple',
      description:
        'এক হাতে ব্যবহৃত iPhone 14 Pro 256GB। ব্যাটারি হেলথ ৯১%, কোনো স্ক্র্যাচ বা রিপেয়ার হিস্টোরি নেই। অরিজিনাল বক্স ও কেবল সাথে দেওয়া হবে। মিরপুর ১০-এ এসে দেখে নিতে পারবেন অথবা এসক্রোসহ অর্ডার করতে পারবেন।',
      condition: 'LIKE_NEW',
      price: 92500,
      originalPrice: 128000,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: true,
      quantity: 1,
      warranty: '৭ দিনের চেকিং গ্যারান্টি',
      returnPolicy: 'পণ্য যাচাই করে নেওয়ার সুবিধা',
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Mirpur',
      status: 'ACTIVE',
      attributes: { brand: 'Apple', model: 'iPhone 14 Pro', storage: '256GB', ram: '6GB' },
      viewsCount: 342,
      isFeatured: true,
      featuredUntil: future7,
      expiresAt: future30,
      imgs: demoImgs.iphone14,
    },
    {
      sellerId: shopkeeper.id,
      categoryId: catBySlug['mobiles'].id,
      title: 'Samsung Galaxy S24 Ultra 12GB/256GB (Official Brand New)',
      slug: 'samsung-galaxy-s24-ultra-brand-new',
      description:
        'সম্পূর্ণ নতুন সিলড প্যাক Samsung Galaxy S24 Ultra। ১ বছরের অফিশিয়াল ওয়ারেন্টি ও ইনভয়েস পাবেন। ঢাকা ও সারা বাংলাদেশে ক্যাশ অন ডেলিভারি অথবা বিকাশ/নগদ এসক্রো পেমেন্ট।',
      condition: 'NEW',
      price: 138000,
      originalPrice: 149000,
      isNegotiable: false,
      allowDirectDeal: true,
      allowCheckout: true,
      quantity: 8,
      sku: 'GB-S24U-256',
      warranty: '১ বছরের অফিশিয়াল ওয়ারেন্টি',
      returnPolicy: '৭ দিনের সহজ রিটার্ন পলিসি',
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Bashundhara',
      status: 'ACTIVE',
      attributes: { brand: 'Samsung', model: 'Galaxy S24 Ultra', storage: '256GB', ram: '12GB' },
      viewsCount: 518,
      isFeatured: true,
      featuredUntil: future7,
      expiresAt: future30,
      imgs: demoImgs.s24ultra,
      variants: [
        { sku: 'S24U-BLK', options: { Color: 'Titanium Black', Storage: '256GB' }, price: 138000, stock: 5 },
        { sku: 'S24U-GRY', options: { Color: 'Titanium Gray', Storage: '512GB' }, price: 152000, stock: 3 },
      ],
    },
    {
      sellerId: seller.id,
      categoryId: catBySlug['electronics'].id,
      title: 'MacBook Air M2 13.6" 16GB RAM / 512GB SSD (Midnight)',
      slug: 'macbook-air-m2-16gb-512gb',
      description:
        'ফ্রিল্যান্সিং ও প্রোগ্রামিংয়ের জন্য আদর্শ। মাত্র ৩৪ ব্যাটারি সাইকেল কাউন্ট। কোনো ডেন্ট বা দাগ নেই, একদম নতুনের মতো।',
      condition: 'LIKE_NEW',
      price: 112000,
      originalPrice: 145000,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: true,
      quantity: 1,
      warranty: '১৫ দিনের পার্সোনাল ওয়ারেন্টি',
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Mirpur',
      status: 'ACTIVE',
      attributes: { brand: 'Apple', processor: 'Apple M2 8-Core', ram: '16GB', storage: '512GB SSD' },
      viewsCount: 289,
      isFeatured: true,
      featuredUntil: future7,
      expiresAt: future30,
      imgs: demoImgs.macbook,
    },
    {
      sellerId: shopkeeper.id,
      categoryId: catBySlug['electronics'].id,
      title: 'Sony Alpha A7 III Mirrorless Camera + 28-70mm Kit Lens',
      slug: 'sony-alpha-a7-iii-kit-lens',
      description:
        'শাটার কাউন্ট মাত্র ৮,২০০। সাথে ২টি অরিজিনাল ব্যাটারি, ৬৪ জিবি SD কার্ড ও ক্যামেরা ব্যাগ।',
      condition: 'GOOD',
      price: 148000,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: true,
      quantity: 1,
      warranty: '৩০ দিনের সার্ভিস ওয়ারেন্টি',
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Dhanmondi',
      status: 'ACTIVE',
      attributes: { brand: 'Sony', processor: '24.2MP Full-Frame', storage: 'Dual SD Slot' },
      viewsCount: 194,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.camera,
    },
    {
      sellerId: seller.id,
      categoryId: catBySlug['vehicles'].id,
      title: 'Yamaha R15 V4 Racing Blue 2023 — ঢাকা মেট্রো পেপারস',
      slug: 'yamaha-r15-v4-racing-blue-2023',
      description:
        '২ বছরের ডিজিটাল নম্বর প্লেট ও স্মার্ট কার্ডসহ। ১১,৪০০ কিমি চলেছে, সময়মতো অফিশিয়াল সার্ভিসিং করা হয়েছে। নাম পরিবর্তন বাধ্যতামূলক।',
      condition: 'GOOD',
      price: 445000,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: false,
      quantity: 1,
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Uttara',
      status: 'ACTIVE',
      attributes: { brand: 'Yamaha', year: '2023', mileage: '11400', fuel: 'Octane' },
      viewsCount: 612,
      isFeatured: true,
      featuredUntil: future7,
      expiresAt: future30,
      imgs: demoImgs.r15,
    },
    {
      sellerId: shopkeeper.id,
      categoryId: catBySlug['fashion'].id,
      title: 'প্রিমিয়াম জ্যাকার্ড কটন পাঞ্জাবি — নতুন কালেকশন',
      slug: 'premium-cotton-panjabi-new-collection',
      description:
        '১০০% সফট কটন ও নিখুঁত সেলাই। উৎসব বা যেকোনো অনুষ্ঠানের জন্য পারফেক্ট। গিফট বক্সসহ হোম ডেলিভারি।',
      condition: 'NEW',
      price: 1650,
      originalPrice: 2200,
      isNegotiable: false,
      allowDirectDeal: false,
      allowCheckout: true,
      quantity: 25,
      sku: 'PNJ-2026-01',
      warranty: 'সাইজ এক্সচেঞ্জ সুবিধা',
      returnPolicy: '৩ দিনের মধ্যে সহজ রিটার্ন',
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Bashundhara',
      status: 'ACTIVE',
      attributes: { brand: 'BanglaCraft', fabric: '100% Egyptian Cotton' },
      viewsCount: 410,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.panjabi,
      variants: [
        { sku: 'PNJ-M-EM', options: { Size: 'M', Color: 'Emerald' }, price: 1650, stock: 10 },
        { sku: 'PNJ-L-EM', options: { Size: 'L', Color: 'Emerald' }, price: 1650, stock: 8 },
        { sku: 'PNJ-XL-NV', options: { Size: 'XL', Color: 'Navy' }, price: 1750, stock: 7 },
      ],
    },
    {
      sellerId: seller.id,
      categoryId: catBySlug['furniture'].id,
      title: 'সেগুন কাঠের ৫-সিটার L-শেপ সোফা সেট (খুব ভালো কন্ডিশন)',
      slug: 'segun-wood-l-shape-sofa-set',
      description:
        'বাসা পরিবর্তনের কারণে বিক্রি করছি। আসল চিটাগং সেগুন কাঠ ও ফোম একদম শক্তপোক্ত। ২ বছর ব্যবহার করা হয়েছে।',
      condition: 'GOOD',
      price: 28000,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: false,
      quantity: 1,
      division: 'chattogram',
      district: 'Chattogram',
      area: 'GEC Circle',
      status: 'ACTIVE',
      attributes: { material: 'Chittagong Segun Wood', dimensions: '8ft x 6ft' },
      viewsCount: 165,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.sofa,
    },
    {
      sellerId: shopkeeper.id,
      categoryId: catBySlug['mobiles'].id,
      title: 'Apple AirPods Pro (2nd Gen USB-C) — Sealed Authentic',
      slug: 'apple-airpods-pro-2nd-gen-usbc',
      description:
        'অ্যাক্টিভ নয়েজ ক্যান্সেলেশনসহ সম্পূর্ণ নতুন AirPods Pro 2। সিরিয়াল নম্বর যাচাই করে নিতে পারবেন।',
      condition: 'NEW',
      price: 26500,
      originalPrice: 29500,
      isNegotiable: false,
      allowDirectDeal: true,
      allowCheckout: true,
      quantity: 12,
      sku: 'AP2-USBC',
      warranty: '১ বছরের অ্যাপল কেয়ার',
      returnPolicy: '৭ দিনের রিপ্লেসমেন্ট গ্যারান্টি',
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Bashundhara',
      status: 'ACTIVE',
      attributes: { brand: 'Apple', model: 'AirPods Pro 2', storage: 'N/A', ram: 'H2 Chip' },
      viewsCount: 277,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.buds,
    },
    {
      sellerId: seller.id,
      categoryId: catBySlug['home-appliances'].id,
      title: 'Walton Intelligent Inverter Fridge 285 Liter — ১ বছর ব্যবহৃত',
      slug: 'walton-inverter-fridge-285l',
      description:
        'কোনো সমস্যা নেই, খুব ভালো ঠান্ডা হয় ও বিদ্যুৎ সাশ্রয়ী। কম্প্রেসরের ৯ বছরের ওয়ারেন্টি এখনো বাকি আছে।',
      condition: 'LIKE_NEW',
      price: 24500,
      originalPrice: 36000,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: true,
      quantity: 1,
      warranty: '৯ বছর কম্প্রেসর ওয়ারেন্টি বাকি',
      division: 'sylhet',
      district: 'Sylhet',
      area: 'Zindabazar',
      status: 'ACTIVE',
      attributes: { brand: 'Walton', capacity: '285 Liter' },
      viewsCount: 132,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.fridge,
    },
    {
      sellerId: seller.id,
      categoryId: catBySlug['books-hobbies'].id,
      title: 'হুমায়ূন আহমেদের ১০টি জনপ্রিয় হার্ডকভার বইয়ের সেট',
      slug: 'humayun-ahmed-10-book-bundle',
      description:
        'হিমু ও মিসির আলি সমগ্রসহ ১০টি বই একসাথে। সবগুলো বইয়ের পাতা পরিষ্কার ও অক্ষত আছে।',
      condition: 'GOOD',
      price: 1850,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: true,
      quantity: 1,
      division: 'rajshahi',
      district: 'Rajshahi',
      area: 'Shaheb Bazar',
      status: 'ACTIVE',
      attributes: { author: 'হুমায়ূন আহমেদ', language: 'বাংলা' },
      viewsCount: 98,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.books,
    },
    {
      sellerId: shopkeeper.id,
      categoryId: catBySlug['furniture'].id,
      title: 'মডার্ন স্টাডি ও ওয়ার্ক-ফ্রম-হোম ডেস্ক (120x60cm)',
      slug: 'modern-study-work-desk-120x60',
      description:
        'মজবুত মেটাল ফ্রেম এবং ওয়াটারপ্রুফ মেলামাইন বোর্ড টপ। বাসায় বসে কাজের বা পড়াশোনার জন্য দারুণ।',
      condition: 'NEW',
      price: 5400,
      originalPrice: 6500,
      isNegotiable: false,
      allowDirectDeal: false,
      allowCheckout: true,
      quantity: 10,
      sku: 'DSK-120',
      warranty: '৬ মাসের স্ট্রাকচারাল ওয়ারেন্টি',
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Mirpur',
      status: 'ACTIVE',
      attributes: { material: 'Steel Frame & Engineered Wood', dimensions: '120cm x 60cm x 75cm' },
      viewsCount: 185,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.desk,
    },
    {
      sellerId: seller.id,
      categoryId: catBySlug['electronics'].id,
      title: 'Lenovo ThinkPad T14 Gen 3 Core i7 12th Gen (Used)',
      slug: 'lenovo-thinkpad-t14-gen3-i7',
      description:
        'বিজনেস গ্রেড ল্যাপটপ, ১৬ জিবি RAM ও ৫১২ জিবি NVMe SSD। ব্যাটারি ব্যাকআপ ৫ ঘণ্টা+।',
      condition: 'GOOD',
      price: 58000,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: true,
      quantity: 2,
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Banani',
      status: 'ACTIVE',
      attributes: { brand: 'Lenovo', processor: 'Intel Core i7 12th Gen', ram: '16GB', storage: '512GB NVMe' },
      viewsCount: 221,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.thinkpad,
    },
    {
      sellerId: seller.id,
      categoryId: catBySlug['vehicles'].id,
      title: 'Phoenix Alloy MTB সাইকেল ২৬ ইঞ্চি — ভালো কন্ডিশন',
      slug: 'phoenix-alloy-mtb-26-cycle',
      description:
        'শিম্যানো ২১-স্পিড গিয়ার ও ডুয়াল ডিস্ক ব্রেক। নিয়মিত ব্যবহার উপযোগী, কোনো কাজ করাতে হবে না।',
      condition: 'FAIR',
      price: 7800,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: true,
      quantity: 1,
      division: 'khulna',
      district: 'Khulna',
      area: 'Shib Bari',
      status: 'ACTIVE',
      attributes: { brand: 'Phoenix', year: '2022', mileage: '800', fuel: 'Manual' },
      viewsCount: 74,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.cycle,
    },
    {
      sellerId: seller.id,
      categoryId: catBySlug['vehicles'].id,
      title: 'Toyota Axio Hybrid 2018 — প্রথম মালিক (মডারেশন রিভিউ)',
      slug: 'toyota-axio-hybrid-2018-pending',
      description:
        'অরিজিনাল হাইব্রিড ব্যাটারি ও ফ্রেশ ইন্টেরিয়র। সব কাগজপত্র আপটুডেট।',
      condition: 'GOOD',
      price: 1850000,
      isNegotiable: true,
      allowDirectDeal: true,
      allowCheckout: false,
      quantity: 1,
      division: 'dhaka',
      district: 'Dhaka',
      area: 'Gulshan',
      status: 'PENDING_REVIEW',
      attributes: { brand: 'Toyota', year: '2018', mileage: '48000', fuel: 'Hybrid' },
      viewsCount: 12,
      isFeatured: false,
      expiresAt: future30,
      imgs: demoImgs.corolla,
    },
  ];

  const createdListings: (typeof listings.$inferSelect)[] = [];
  for (const item of listingInputs) {
    const { imgs, variants, ...listingData } = item;
    const [inserted] = await db.insert(listings).values(listingData).returning();
    createdListings.push(inserted);
    await db.insert(listingImages).values(
      imgs.map((url, idx) => ({
        listingId: inserted.id,
        url,
        position: idx,
      }))
    );
    if (variants && variants.length > 0) {
      await db.insert(listingVariants).values(
        variants.map((v) => ({
          listingId: inserted.id,
          sku: v.sku,
          options: v.options,
          price: v.price,
          stock: v.stock,
        }))
      );
    }
  }

  // 6. Promotion for featured listings
  await db.insert(promotions).values({
    listingId: createdListings[0].id,
    sellerId: seller.id,
    type: 'FEATURED_7D',
    amountPaid: 350,
    endsAt: future7,
  });

  // 7. Conversation + Offer + Messages
  const [conv] = await db
    .insert(conversations)
    .values({
      listingId: createdListings[0].id,
      buyerId: buyer.id,
      sellerId: seller.id,
      showSellerPhone: false,
    })
    .returning();

  const [offer] = await db
    .insert(offers)
    .values({
      conversationId: conv.id,
      listingId: createdListings[0].id,
      buyerId: buyer.id,
      amount: 88000,
      status: 'PENDING',
    })
    .returning();

  await db.insert(messages).values([
    {
      conversationId: conv.id,
      senderId: buyer.id,
      body: 'আসসালামু আলাইকুম, iPhone 14 Pro-টির ফেস আইডি এবং ট্রু-টোন কি ঠিক আছে?',
    },
    {
      conversationId: conv.id,
      senderId: seller.id,
      body: 'ওয়ালাইকুম আসসালাম! জি ভাইয়া, সবকিছু ১০০% অরিজিনাল ও ঠিক আছে। আপনি চাইলে মিরপুর-১০ এ এসে চেক করে নিতে পারবেন।',
    },
    {
      conversationId: conv.id,
      senderId: buyer.id,
      body: 'আমি ৳ ৮৮,০০০ অফার করছি। রাজি থাকলে জানাবেন।',
      offerId: offer.id,
    },
  ]);

  // 8. Completed Order + Escrow Demo Order + Review
  const [completedOrder] = await db
    .insert(orders)
    .values({
      orderNumber: 'HB-2026-1001',
      buyerId: buyer.id,
      sellerId: shopkeeper.id,
      subtotal: 1650,
      deliveryCharge: 70,
      commissionAmount: 116,
      totalAmount: 1720,
      paymentMethod: 'BKASH',
      paymentStatus: 'PAID',
      isEscrow: true,
      orderStatus: 'COMPLETED',
      shippingAddress: {
        recipientName: 'রিফাত আহমেদ',
        phone: '01711000001',
        division: 'dhaka',
        district: 'Dhaka',
        area: 'Dhanmondi',
        details: 'House 24, Road 9/A, Dhanmondi',
      },
      courierName: 'Steadfast Courier',
      trackingCode: 'SF-8829104',
    })
    .returning();

  await db.insert(orderItems).values({
    orderId: completedOrder.id,
    listingId: createdListings[5].id,
    titleSnapshot: createdListings[5].title,
    variantLabel: 'Size: L, Color: Emerald',
    imageUrl: demoImgs.panjabi[0],
    unitPrice: 1650,
    quantity: 1,
  });

  await db.insert(payments).values({
    orderId: completedOrder.id,
    method: 'BKASH',
    gatewayRef: 'BK-TXN-993812',
    amount: 1720,
    status: 'COMPLETED',
  });

  await db.insert(walletTransactions).values([
    {
      sellerId: shopkeeper.id,
      orderId: completedOrder.id,
      amount: 1650,
      type: 'ESCROW_RELEASE',
      description: 'Order #HB-2026-1001 escrow released after delivery confirmation',
    },
    {
      sellerId: shopkeeper.id,
      orderId: completedOrder.id,
      amount: -116,
      type: 'COMMISSION_DEBIT',
      description: 'Platform commission (7%) on Order #HB-2026-1001',
    },
  ]);

  await db.insert(reviews).values({
    orderId: completedOrder.id,
    reviewerId: buyer.id,
    revieweeId: shopkeeper.id,
    rating: 5,
    comment: 'কাপড়ের মান অসাধারণ এবং ডেলিভারি খুব দ্রুত ছিল! ধন্যবাদ গ্যাজেট বাংলা শপ।',
  });

  // 9. Sample Report & Notification & Settings
  await db.insert(reports).values({
    reporterId: buyer.id,
    targetType: 'LISTING',
    targetId: createdListings[12].id,
    reason: 'Price verification needed',
    details: 'দয়া করে সাইকেলের গিয়ারের ছবি ও রসিদ যাচাই করুন।',
    status: 'OPEN',
  });

  await db.insert(notifications).values([
    {
      userId: seller.id,
      type: 'OFFER',
      titleBn: 'নতুন অফার পেয়েছেন!',
      titleEn: 'New Offer Received!',
      bodyBn: 'রিফাত আহমেদ আপনার iPhone 14 Pro-এর জন্য ৳ ৮৮,০০০ অফার করেছেন।',
      bodyEn: 'Rifat Ahmed offered ৳ 88,000 for your iPhone 14 Pro.',
      link: `/messages?c=${conv.id}`,
    },
    {
      userId: buyer.id,
      type: 'ORDER',
      titleBn: 'অর্ডার সম্পন্ন হয়েছে',
      titleEn: 'Order Completed',
      bodyBn: 'অর্ডার #HB-2026-1001 সফলভাবে সম্পন্ন হয়েছে।',
      bodyEn: 'Order #HB-2026-1001 has been completed.',
      link: '/orders',
    },
  ]);

  await db.insert(platformSettings).values([
    { key: 'default_commission_rate', value: 5 },
    { key: 'free_listing_limit', value: 5 },
    { key: 'featured_price_7d', value: 350 },
    { key: 'auto_approve_verified_sellers', value: true },
    { key: 'prohibited_keywords', value: ['weapon', 'gun', 'অস্ত্র', 'মাদক', 'চোরাই', 'stolen', 'yaba'] },
  ]);

  await db.insert(auditLogs).values({
    actorId: admin.id,
    action: 'PLATFORM_SEEDED',
    entityType: 'SYSTEM',
    details: { listingsCount: createdListings.length, categoriesCount: insertedCats.length },
  });
}

if (require.main === module) {
  runSeed()
    .then(() => {
      console.log('Database seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
