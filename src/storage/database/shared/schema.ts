import { pgTable, serial, timestamp, text, varchar, integer, index, boolean } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// 用户表
export const users = pgTable(
  "users",
  {
    id: serial().primaryKey(),
    email: varchar("email", { length: 255 }).unique(),
    phone: varchar("phone", { length: 20 }).unique(),
    password_hash: varchar("password_hash", { length: 255 }),
    nickname: varchar("nickname", { length: 100 }),
    avatar_url: text("avatar_url"),
    // 第三方登录
    wechat_openid: varchar("wechat_openid", { length: 100 }).unique(),
    wechat_unionid: varchar("wechat_unionid", { length: 100 }).unique(),
    // 用户状态
    is_active: boolean("is_active").default(true),
    is_verified: boolean("is_verified").default(false),
    // 会员信息
    member_type: varchar("member_type", { length: 20 }).default("free"), // free, basic, vip
    member_expire_at: timestamp("member_expire_at", { withTimezone: true }),
    // 登录信息
    last_login_at: timestamp("last_login_at", { withTimezone: true }),
    last_login_ip: varchar("last_login_ip", { length: 50 }),
    login_count: integer("login_count").default(0),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("users_email_idx").on(table.email),
    index("users_phone_idx").on(table.phone),
    index("users_wechat_openid_idx").on(table.wechat_openid),
    index("users_created_at_idx").on(table.created_at),
  ]
);

// 短信验证码表
export const sms_codes = pgTable(
  "sms_codes",
  {
    id: serial().primaryKey(),
    phone: varchar("phone", { length: 20 }).notNull(),
    code: varchar("code", { length: 10 }).notNull(),
    type: varchar("type", { length: 20 }).notNull(), // login, register, bind_phone, reset_password
    used: boolean("used").default(false),
    expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sms_codes_phone_idx").on(table.phone),
  ]
);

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
