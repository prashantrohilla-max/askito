import {
	pgTable,
	text,
	timestamp,
	boolean,
	index,
	integer,
	bigserial,
	unique,
	primaryKey,
	jsonb,
} from "drizzle-orm/pg-core";

// =============================================================================
// Better Auth tables
// =============================================================================

export const user = pgTable("user", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	email: text("email").notNull().unique(),
	emailVerified: boolean("email_verified").notNull().default(false),
	image: text("image"),
	normalizedEmail: text("normalized_email").unique(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
	id: text("id").primaryKey(),
	expiresAt: timestamp("expires_at").notNull(),
	token: text("token").notNull().unique(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at").notNull().defaultNow(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
	id: text("id").primaryKey(),
	accountId: text("account_id").notNull(),
	providerId: text("provider_id").notNull(),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	idToken: text("id_token"),
	accessTokenExpiresAt: timestamp("access_token_expires_at"),
	refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
	scope: text("scope"),
	password: text("password"),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
	id: text("id").primaryKey(),
	identifier: text("identifier").notNull(),
	value: text("value").notNull(),
	expiresAt: timestamp("expires_at").notNull(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// =============================================================================
// Organization tables (multi-tenant support)
// =============================================================================

export const organization = pgTable("organization", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	slug: text("slug").notNull().unique(),
	logo: text("logo"),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	metadata: text("metadata"),
	onboardingCompletedAt: timestamp("onboarding_completed_at"),
});

export const member = pgTable(
	"member",
	{
		id: text("id").primaryKey(),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		role: text("role").notNull().default("member"),
		createdAt: timestamp("created_at").notNull().defaultNow(),
	},
	(table) => [
		unique("uq_member_org_user").on(table.organizationId, table.userId),
		index("idx_member_user").on(table.userId),
		index("idx_member_org").on(table.organizationId),
	]
);

export const invitation = pgTable(
	"invitation",
	{
		id: text("id").primaryKey(),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		email: text("email").notNull(),
		role: text("role").notNull().default("member"),
		status: text("status").notNull().default("pending"),
		expiresAt: timestamp("expires_at").notNull(),
		inviterId: text("inviter_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
	},
	(table) => [
		unique("uq_invitation_org_email").on(table.organizationId, table.email),
		index("idx_invitation_org").on(table.organizationId),
		index("idx_invitation_email").on(table.email),
	]
);

// =============================================================================
// Widget table
// =============================================================================

export const widget = pgTable(
	"widget",
	{
		id: text("id").primaryKey(),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		domain: text("domain").notNull().unique(),
		name: text("name"),
		status: text("status", {
			enum: ["active", "inactive", "revoked"],
		})
			.notNull()
			.default("active"),
		viewLimit: integer("view_limit").default(10000),
		primaryColor: text("primary_color"),
		allowedPaths: jsonb("allowed_paths").$type<string[]>(),
		metadata: text("metadata"),
		createdAt: timestamp("created_at").notNull().defaultNow(),
		updatedAt: timestamp("updated_at").notNull().defaultNow(),
	},
	(table) => [
		index("idx_widget_organization").on(table.organizationId),
		index("idx_widget_status").on(table.status),
		index("idx_widget_domain").on(table.domain),
		index("idx_widget_org_status").on(table.organizationId, table.status),
	]
);

// =============================================================================
// Content table
// =============================================================================

export const content = pgTable(
	"content",
	{
		id: text("id").primaryKey(),
		organizationId: text("organization_id")
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		widgetId: text("widget_id")
			.notNull()
			.references(() => widget.id, { onDelete: "cascade" }),
		url: text("url").notNull(),
		urlHash: text("url_hash").notNull(),
		title: text("title").notNull(),
		htmlPath: text("html_path").notNull(),
		result: jsonb("result"),
		status: text("status", {
			enum: ["pending", "processing", "processed", "live", "ignored", "failed"],
		})
			.notNull()
			.default("pending"),
		errorMessage: text("error_message"),
		wordCount: integer("word_count"),
		createdAt: timestamp("created_at").notNull().defaultNow(),
		updatedAt: timestamp("updated_at").notNull().defaultNow(),
		detectedAt: timestamp("detected_at").notNull().defaultNow(),
		processedAt: timestamp("processed_at"),
		ignoredAt: timestamp("ignored_at"),
		publishedAt: timestamp("published_at"),
		unpublishedAt: timestamp("unpublished_at"),
		metadata: text("metadata"),
	},
	(table) => [
		unique("uq_content_widget_url").on(table.widgetId, table.urlHash),
		index("idx_content_lookup").on(table.widgetId, table.urlHash),
		index("idx_content_widget").on(table.widgetId, table.status),
		index("idx_content_organization").on(table.organizationId, table.status),
		index("idx_content_status").on(table.status, table.createdAt),
	]
);

// =============================================================================
// Analytics table (TimescaleDB hypertable)
// =============================================================================
// After creating the table, run:
// SELECT create_hypertable('analytics', by_range('created_at'));

export const analytics = pgTable(
	"analytics",
	{
		id: bigserial("id", { mode: "bigint" }).notNull(),
		widgetId: text("widget_id")
			.notNull()
			.references(() => widget.id, { onDelete: "set null" }),
		contentId: text("content_id").references(() => content.id, {
			onDelete: "set null",
		}),
		eventType: text("event_type", {
			enum: ["widget_loaded", "widget_interaction", "widget_conversion"],
		}).notNull(),
		sessionId: text("session_id").notNull(),
		userId: text("user_id"),
		ipAddress: text("ip_address"),
		userAgent: text("user_agent"),
		referrer: text("referrer"),
		interactionType: text("interaction_type", {
			enum: ["toast_shown", "toast_clicked"],
		}),
		toastType: text("toast_type", {
			enum: ["summary", "question"],
		}),
		journeyStage: text("journey_stage", {
			enum: ["awareness", "discovery", "consideration", "decision"],
		}),
		itemId: text("item_id"),
		ctaId: text("cta_id"),
		eventData: text("event_data"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.id, table.createdAt] }),
		index("idx_analytics_widget_time").on(table.widgetId, table.createdAt),
		index("idx_analytics_content_time").on(table.contentId, table.createdAt),
		index("idx_analytics_event_type_time").on(
			table.eventType,
			table.createdAt
		),
		index("idx_analytics_cta_time").on(table.ctaId, table.createdAt),
		index("idx_analytics_item_time").on(table.itemId, table.createdAt),
		index("idx_analytics_journey_stage").on(
			table.journeyStage,
			table.createdAt
		),
	]
);
