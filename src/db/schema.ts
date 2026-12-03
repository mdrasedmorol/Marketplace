import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  doublePrecision,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface AttributeFieldSchema {
  key: string;
  labelBn: string;
  labelEn: string;
  type: 'text' | 'number' | 'select';
  options?: { value: string; labelBn: string; labelEn: string }[];
  required?: boolean;
  unit?: string;
}

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    phone: text('phone').notNull().unique(),
    email: text('email'),
    passwordHash: text('password_hash'),
    name: text('name').notNull(),
    avatarUrl: text('avatar_url'),
    bio: text('bio'),
    division: text('division').default('dhaka'),
    district: text('district').default('Dhaka'),
    area: text('area').default('Mirpur'),
    role: text('role').notNull().default('USER'), // USER | MODERATOR | ADMIN
    status: text('status').notNull().default('ACTIVE'), // ACTIVE | SUSPENDED | BANNED | DELETED
    notifyMessages: boolean('notify_messages').notNull().default(true),
    notifyOrders: boolean('notify_orders').notNull().default(true),
    notifyPriceDrops: boolean('notify_price_drops').notNull().default(true),
    phoneVerifiedAt: timestamp('phone_verified_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('users_phone_idx').on(table.phone)]
);

export const otpCodes = pgTable('otp_codes', {
  id: serial('id').primaryKey(),
  phone: text('phone').notNull(),
  code: text('code').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const sellerProfiles = pgTable('seller_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  shopName: text('shop_name').notNull(),
  slug: text('slug').notNull().unique(),
  bannerUrl: text('banner_url'),
  logoUrl: text('logo_url'),
  bio: text('bio'),
  verificationStatus: text('verification_status').notNull().default('UNVERIFIED'), // UNVERIFIED | PENDING | VERIFIED | REJECTED
  nidNumber: text('nid_number'),
  tradeLicense: text('trade_license'),
  payoutMethod: text('payout_method').default('BKASH'), // BKASH | NAGAD | BANK
  payoutAccount: text('payout_account'),
  avgRating: doublePrecision('avg_rating').notNull().default(0),
  reviewCount: integer('review_count').notNull().default(0),
  totalSales: integer('total_sales').notNull().default(0),
  responseMinutes: integer('response_minutes').notNull().default(15),
  walletBalance: integer('wallet_balance').notNull().default(0),
  escrowBalance: integer('escrow_balance').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const addresses = pgTable('addresses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  label: text('label').notNull().default('Home'),
  recipientName: text('recipient_name').notNull(),
  phone: text('phone').notNull(),
  division: text('division').notNull(),
  district: text('district').notNull(),
  area: text('area').notNull(),
  details: text('details').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  parentId: integer('parent_id'),
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en').notNull(),
  slug: text('slug').notNull().unique(),
  icon: text('icon').notNull().default('Package'),
  commissionRate: doublePrecision('commission_rate').notNull().default(5),
  attributeSchema: jsonb('attribute_schema').$type<AttributeFieldSchema[]>().notNull().default([]),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const listings = pgTable(
  'listings',
  {
    id: serial('id').primaryKey(),
    sellerId: integer('seller_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull(),
    condition: text('condition').notNull(), // NEW | LIKE_NEW | GOOD | FAIR
    price: integer('price').notNull(),
    originalPrice: integer('original_price'),
    isNegotiable: boolean('is_negotiable').notNull().default(false),
    allowDirectDeal: boolean('allow_direct_deal').notNull().default(true),
    allowCheckout: boolean('allow_checkout').notNull().default(true),
    quantity: integer('quantity').notNull().default(1),
    sku: text('sku'),
    warranty: text('warranty'),
    returnPolicy: text('return_policy'),
    videoUrl: text('video_url'),
    division: text('division').notNull(),
    district: text('district').notNull(),
    area: text('area').notNull(),
    status: text('status').notNull().default('ACTIVE'), // DRAFT | PENDING_REVIEW | ACTIVE | SOLD | EXPIRED | REJECTED
    rejectReason: text('reject_reason'),
    flaggedKeywords: jsonb('flagged_keywords').$type<string[]>().notNull().default([]),
    attributes: jsonb('attributes').$type<Record<string, string>>().notNull().default({}),
    viewsCount: integer('views_count').notNull().default(0),
    isFeatured: boolean('is_featured').notNull().default(false),
    featuredUntil: timestamp('featured_until'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('listings_status_cat_idx').on(table.status, table.categoryId, table.createdAt),
    index('listings_seller_idx').on(table.sellerId),
  ]
);

export const listingImages = pgTable('listing_images', {
  id: serial('id').primaryKey(),
  listingId: integer('listing_id')
    .notNull()
    .references(() => listings.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  position: integer('position').notNull().default(0),
});

export const listingVariants = pgTable('listing_variants', {
  id: serial('id').primaryKey(),
  listingId: integer('listing_id')
    .notNull()
    .references(() => listings.id, { onDelete: 'cascade' }),
  sku: text('sku'),
  options: jsonb('options').$type<Record<string, string>>().notNull(), // e.g., { Size: 'L', Color: 'Black' }
  price: integer('price').notNull(),
  stock: integer('stock').notNull().default(1),
});

export const favorites = pgTable(
  'favorites',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    listingId: integer('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('favorites_user_listing_idx').on(table.userId, table.listingId)]
);

export const recentlyViewed = pgTable(
  'recently_viewed',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    listingId: integer('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    viewedAt: timestamp('viewed_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('recent_user_listing_idx').on(table.userId, table.listingId)]
);

export const savedSearches = pgTable('saved_searches', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  queryParams: text('query_params').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const conversations = pgTable(
  'conversations',
  {
    id: serial('id').primaryKey(),
    listingId: integer('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    buyerId: integer('buyer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sellerId: integer('seller_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    showSellerPhone: boolean('show_seller_phone').notNull().default(false),
    blockedById: integer('blocked_by_id'),
    lastMessageAt: timestamp('last_message_at').notNull().defaultNow(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('conv_listing_buyer_idx').on(table.listingId, table.buyerId)]
);

export const offers = pgTable('offers', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id')
    .notNull()
    .references(() => conversations.id, { onDelete: 'cascade' }),
  listingId: integer('listing_id')
    .notNull()
    .references(() => listings.id, { onDelete: 'cascade' }),
  buyerId: integer('buyer_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(),
  counterAmount: integer('counter_amount'),
  status: text('status').notNull().default('PENDING'), // PENDING | ACCEPTED | REJECTED | COUNTERED
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const messages = pgTable(
  'messages',
  {
    id: serial('id').primaryKey(),
    conversationId: integer('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    senderId: integer('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    attachmentUrl: text('attachment_url'),
    offerId: integer('offer_id').references(() => offers.id),
    readAt: timestamp('read_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('messages_conv_created_idx').on(table.conversationId, table.createdAt)]
);

export const cartItems = pgTable(
  'cart_items',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    listingId: integer('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    variantId: integer('variant_id').references(() => listingVariants.id, { onDelete: 'set null' }),
    quantity: integer('quantity').notNull().default(1),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('cart_user_idx').on(table.userId)]
);

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  buyerId: integer('buyer_id')
    .notNull()
    .references(() => users.id),
  sellerId: integer('seller_id')
    .notNull()
    .references(() => users.id),
  subtotal: integer('subtotal').notNull(),
  deliveryCharge: integer('delivery_charge').notNull(),
  commissionAmount: integer('commission_amount').notNull(),
  totalAmount: integer('total_amount').notNull(),
  paymentMethod: text('payment_method').notNull(), // COD | BKASH | NAGAD | CARD
  paymentStatus: text('payment_status').notNull().default('UNPAID'), // UNPAID | ESCROW_HELD | PAID | REFUNDED
  isEscrow: boolean('is_escrow').notNull().default(false),
  orderStatus: text('order_status').notNull().default('PENDING'), // PENDING | CONFIRMED | SHIPPED | DELIVERED | COMPLETED | CANCELLED | RETURNED
  shippingAddress: jsonb('shipping_address')
    .$type<{
      recipientName: string;
      phone: string;
      division: string;
      district: string;
      area: string;
      details: string;
    }>()
    .notNull(),
  courierName: text('courier_name'),
  trackingCode: text('tracking_code'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  listingId: integer('listing_id')
    .notNull()
    .references(() => listings.id),
  variantId: integer('variant_id'),
  titleSnapshot: text('title_snapshot').notNull(),
  variantLabel: text('variant_label'),
  imageUrl: text('image_url'),
  unitPrice: integer('unit_price').notNull(),
  quantity: integer('quantity').notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  method: text('method').notNull(),
  gatewayRef: text('gateway_ref').notNull(),
  amount: integer('amount').notNull(),
  status: text('status').notNull(), // PENDING | HELD | COMPLETED | REFUNDED
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const walletTransactions = pgTable('wallet_transactions', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  orderId: integer('order_id').references(() => orders.id),
  amount: integer('amount').notNull(),
  type: text('type').notNull(), // SALE_CREDIT | COMMISSION_DEBIT | ESCROW_HOLD | ESCROW_RELEASE | PAYOUT_DEBIT | REFUND_DEBIT | PROMOTION_FEE
  description: text('description').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const payouts = pgTable('payouts', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(),
  method: text('method').notNull(), // BKASH | NAGAD | BANK
  accountInfo: text('account_info').notNull(),
  status: text('status').notNull().default('PENDING'), // PENDING | PAID | REJECTED
  adminNote: text('admin_note'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  processedAt: timestamp('processed_at'),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  reviewerId: integer('reviewer_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  revieweeId: integer('reviewee_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  reporterId: integer('reporter_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  targetType: text('target_type').notNull(), // LISTING | USER | ORDER_DISPUTE | REVIEW
  targetId: integer('target_id').notNull(),
  reason: text('reason').notNull(),
  details: text('details'),
  status: text('status').notNull().default('OPEN'), // OPEN | RESOLVED | DISMISSED
  resolutionNote: text('resolution_note'),
  resolvedById: integer('resolved_by_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  titleBn: text('title_bn').notNull(),
  titleEn: text('title_en').notNull(),
  bodyBn: text('body_bn').notNull(),
  bodyEn: text('body_en').notNull(),
  link: text('link').notNull().default('/'),
  readAt: timestamp('read_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const promotions = pgTable('promotions', {
  id: serial('id').primaryKey(),
  listingId: integer('listing_id')
    .notNull()
    .references(() => listings.id, { onDelete: 'cascade' }),
  sellerId: integer('seller_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // FEATURED_7D | FEATURED_30D | TOP_SEARCH
  amountPaid: integer('amount_paid').notNull(),
  startsAt: timestamp('starts_at').notNull().defaultNow(),
  endsAt: timestamp('ends_at').notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorId: integer('actor_id').references(() => users.id),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: integer('entity_id'),
  details: jsonb('details').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const platformSettings = pgTable('platform_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<unknown>().notNull(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
