import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const user = sqliteTable('user', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text('email').notNull(),
  password: text('password').notNull(),
  created_at: integer({ mode: 'timestamp' }).notNull().$defaultFn(() => new Date())
});

export const asset = sqliteTable('asset', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  symbol: text('symbol').notNull().unique(),
  name: text('name').notNull(),
  price: integer('price').default(0).notNull(),
  currency: text('currency').$type<'USD' | 'PLN' | 'EUR'>().notNull(),
  type: text('type').$type<'STOCK' | 'ETF' | 'CFD' | 'CASH' | 'BOUND'>().notNull(),
  created_at: integer({ mode: 'timestamp' }).notNull().$defaultFn(() => new Date())
});

export const holding = sqliteTable(
  'holding',
  {
    asset_id: text('asset_id').notNull().references(() => asset.id),
    user_id: text('user_id').notNull().references(() => user.id),
    amount: integer('amount').default(0).notNull(),
    base_price: integer('base_price').default(0),
    last_update: integer({ mode: 'timestamp' }).notNull().$defaultFn(() => new Date()).$onUpdateFn(() => new Date()),
    created_at: integer({ mode: 'timestamp' }).notNull().$defaultFn(() => new Date())
  },
  (t) => [primaryKey({ columns: [t.user_id, t.asset_id] })]
);

export const events = sqliteTable('events', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  type: text('type').$type<'SELL' | 'BUY' | 'UPDATE' | 'DELETE' | 'CREATE'>().notNull(),
  target_id: text('target_id').notNull(),
  user_id: text('user_id').references(() => user.id),
  payload: text('payload', { mode: 'json' }).notNull(),
  fingerprint: text('fingerprint'),
  created_at: integer({ mode: 'timestamp' }).notNull().$defaultFn(() => new Date())
});
