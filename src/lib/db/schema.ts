import { pgTable, text, timestamp, uuid, integer, boolean } from "drizzle-orm/pg-core";

export const customers = pgTable("customers", {
  id: uuid("id").primaryKey(),
  companyName: text("company_name").notNull(),
  domain: text("domain"),
  tenantId: text("tenant_id"),
  relationship: text("relationship"),
  country: text("country"),
  city: text("city"),
  contactName: text("contact_name"),
  contactEmail: text("contact_email"),
  syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  offerName: text("offer_name"),
  friendlyName: text("friendly_name"),
  quantity: integer("quantity").default(0),
  status: text("status"),
  billingCycle: text("billing_cycle"),
  autoRenewEnabled: boolean("auto_renew_enabled").default(false),
  effectiveStartDate: text("effective_start_date"),
  commitmentEndDate: text("commitment_end_date"),
  contractType: text("contract_type"),
  syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow(),
});

export type CustomerRecord = typeof customers.$inferSelect;
export type SubscriptionRecord = typeof subscriptions.$inferSelect;
