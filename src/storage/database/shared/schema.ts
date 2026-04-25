import { pgTable, serial, timestamp, text, varchar, integer, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// 知识库文档表
export const documents = pgTable(
  "documents",
  {
    id: serial().primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    content: text("content").notNull(),
    category: varchar("category", { length: 100 }).default("general"),
    embedding: text("embedding"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("documents_category_idx").on(table.category),
    index("documents_created_at_idx").on(table.created_at),
  ]
);

// 对话会话表
export const conversations = pgTable(
  "conversations",
  {
    id: serial().primaryKey(),
    session_id: varchar("session_id", { length: 36 }).notNull().unique(),
    title: varchar("title", { length: 255 }).default("新对话"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("conversations_session_id_idx").on(table.session_id),
    index("conversations_created_at_idx").on(table.created_at),
  ]
);

// 消息记录表
export const messages = pgTable(
  "messages",
  {
    id: serial().primaryKey(),
    conversation_id: integer("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 20 }).notNull(),
    content: text("content").notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("messages_conversation_id_idx").on(table.conversation_id),
    index("messages_created_at_idx").on(table.created_at),
  ]
);

export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});
