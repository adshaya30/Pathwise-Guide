CREATE SCHEMA IF NOT EXISTS pathwise_notifications;
REVOKE ALL ON SCHEMA pathwise_notifications FROM PUBLIC;

CREATE TABLE IF NOT EXISTS pathwise_notifications.announcements (
    id UUID PRIMARY KEY,
    audience TEXT NOT NULL CHECK (audience IN ('ALL','BEFORE','AFTER')),
    destination TEXT NOT NULL,
    title VARCHAR(120) NOT NULL,
    body VARCHAR(1000) NOT NULL,
    title_ta VARCHAR(120), body_ta VARCHAR(1000),
    title_si VARCHAR(120), body_si VARCHAR(1000),
    published_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    withdrawn BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS active_announcements_by_date
    ON pathwise_notifications.announcements(published_at DESC) WHERE NOT withdrawn;

CREATE TABLE IF NOT EXISTS pathwise_notifications.receipts (
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    announcement_id UUID NOT NULL REFERENCES pathwise_notifications.announcements(id) ON DELETE CASCADE,
    read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id, announcement_id)
);
ALTER TABLE pathwise_notifications.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE pathwise_notifications.receipts ENABLE ROW LEVEL SECURITY;
