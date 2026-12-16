BEGIN;

-- ==========================================
-- MULBERRY HOMESTAYS — GUEST FEEDBACK &
-- MODERATED REVIEW MANAGEMENT MIGRATION
-- Safe & non-destructive: preserves all existing
-- tables, bookings, invoices, payments & profiles.
-- ==========================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Prevent privilege escalation on public.profiles
-- Receptionists/users must never be able to elevate their own role or active flag.
REVOKE INSERT, UPDATE, DELETE ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
DROP POLICY IF EXISTS "Prevent user role self-escalation" ON public.profiles;

-- 2. Main Moderated Guest Reviews Table
CREATE TABLE IF NOT EXISTS public.guest_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id BIGINT REFERENCES public.bookings(id) ON DELETE SET NULL,
    booking_reference_submitted TEXT NOT NULL DEFAULT '',
    guest_name TEXT NOT NULL
        CHECK (char_length(trim(guest_name)) BETWEEN 2 AND 100),
    guest_email TEXT NOT NULL
        CHECK (char_length(trim(guest_email)) BETWEEN 5 AND 254),
    display_name TEXT NOT NULL
        CHECK (char_length(trim(display_name)) BETWEEN 2 AND 100),
    overall_rating SMALLINT NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
    cleanliness_rating SMALLINT NOT NULL CHECK (cleanliness_rating BETWEEN 1 AND 5),
    hospitality_rating SMALLINT NOT NULL CHECK (hospitality_rating BETWEEN 1 AND 5),
    food_rating SMALLINT NOT NULL CHECK (food_rating BETWEEN 1 AND 5),
    facilities_rating SMALLINT NOT NULL CHECK (facilities_rating BETWEEN 1 AND 5),
    review_title TEXT NOT NULL
        CHECK (char_length(trim(review_title)) BETWEEN 2 AND 140),
    review_text TEXT NOT NULL
        CHECK (char_length(trim(review_text)) BETWEEN 10 AND 3000),
    private_suggestions TEXT NOT NULL DEFAULT ''
        CHECK (char_length(private_suggestions) <= 2000),
    publication_consent BOOLEAN NOT NULL DEFAULT FALSE,
    is_verified_stay BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'hidden')),
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    management_response TEXT NOT NULL DEFAULT ''
        CHECK (char_length(management_response) <= 2000),
    moderated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    moderated_at TIMESTAMPTZ,
    moderation_reason TEXT NOT NULL DEFAULT ''
        CHECK (char_length(moderation_reason) <= 500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at TIMESTAMPTZ
);

-- Prevent duplicate verified stay reviews for the same booking
CREATE UNIQUE INDEX IF NOT EXISTS idx_guest_reviews_unique_verified_booking
ON public.guest_reviews(booking_id)
WHERE (booking_id IS NOT NULL AND is_verified_stay = TRUE);

CREATE INDEX IF NOT EXISTS idx_guest_reviews_public_listing
ON public.guest_reviews(status, publication_consent, is_featured DESC, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_guest_reviews_status_created
ON public.guest_reviews(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_guest_reviews_rating
ON public.guest_reviews(overall_rating DESC);

-- Non-destructively copy any legacy rows from public.reviews into guest_reviews (if present)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'reviews'
    ) THEN
        INSERT INTO public.guest_reviews (
            booking_id,
            guest_name,
            guest_email,
            display_name,
            overall_rating,
            cleanliness_rating,
            hospitality_rating,
            food_rating,
            facilities_rating,
            review_title,
            review_text,
            publication_consent,
            is_verified_stay,
            status,
            is_featured,
            created_at,
            updated_at,
            published_at
        )
        SELECT
            r.booking_id,
            r.guest_name,
            COALESCE(b.email, 'guest@mulberryhomestays.local'),
            r.guest_name,
            r.rating,
            r.rating,
            r.rating,
            r.rating,
            r.rating,
            'Verified Guest Feedback',
            CASE WHEN char_length(trim(r.comment)) >= 10 THEN r.comment ELSE r.comment || ' — Stay feedback' END,
            r.is_approved,
            (b.id IS NOT NULL AND b.status = 'Completed'),
            CASE WHEN r.is_approved THEN 'approved' ELSE 'pending' END,
            FALSE,
            r.created_at,
            r.created_at,
            CASE WHEN r.is_approved THEN r.created_at ELSE NULL END
        FROM public.reviews r
        LEFT JOIN public.bookings b ON b.id = r.booking_id
        WHERE NOT EXISTS (
            SELECT 1 FROM public.guest_reviews gr WHERE gr.booking_id = r.booking_id
        );
    END IF;
END $$;

-- 3. Immutable Moderation History Table
CREATE TABLE IF NOT EXISTS public.review_moderation_logs (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    review_id UUID REFERENCES public.guest_reviews(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN (
        'submitted',
        'approved',
        'rejected',
        'hidden',
        'restored',
        'featured',
        'unfeatured',
        'responded',
        'deleted'
    )),
    previous_status TEXT NOT NULL DEFAULT '',
    new_status TEXT NOT NULL DEFAULT '',
    reason TEXT NOT NULL DEFAULT '',
    management_response TEXT NOT NULL DEFAULT '',
    acted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_email TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_review_moderation_logs_review_id
ON public.review_moderation_logs(review_id, created_at DESC);

-- 4. Signed Feedback Invitations Table (prevents duplicate invites & tracks expiry)
CREATE TABLE IF NOT EXISTS public.feedback_invitations (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    booking_id BIGINT NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
    booking_reference TEXT NOT NULL DEFAULT '',
    recipient_email TEXT NOT NULL,
    token_jti TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    provider TEXT NOT NULL DEFAULT 'gmail_smtp',
    provider_message_id TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'failed', 'redeemed')),
    error_message TEXT NOT NULL DEFAULT '',
    sent_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Safe Zero-PII Public Heartbeat Table for Homepage Realtime Auto-Refresh
CREATE TABLE IF NOT EXISTS public.review_publish_events (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    event_type TEXT NOT NULL DEFAULT 'refresh',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Trigger to Preserve Original Guest Rating & Review Text + Set Timestamps
CREATE OR REPLACE FUNCTION public.protect_original_guest_feedback()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        -- Staff/admins can NEVER alter original guest feedback, ratings, identity, verification, or consent
        IF NEW.booking_id IS DISTINCT FROM OLD.booking_id
           OR NEW.booking_reference_submitted IS DISTINCT FROM OLD.booking_reference_submitted
           OR NEW.guest_name IS DISTINCT FROM OLD.guest_name
           OR NEW.guest_email IS DISTINCT FROM OLD.guest_email
           OR NEW.display_name IS DISTINCT FROM OLD.display_name
           OR NEW.overall_rating IS DISTINCT FROM OLD.overall_rating
           OR NEW.cleanliness_rating IS DISTINCT FROM OLD.cleanliness_rating
           OR NEW.hospitality_rating IS DISTINCT FROM OLD.hospitality_rating
           OR NEW.food_rating IS DISTINCT FROM OLD.food_rating
           OR NEW.facilities_rating IS DISTINCT FROM OLD.facilities_rating
           OR NEW.review_title IS DISTINCT FROM OLD.review_title
           OR NEW.review_text IS DISTINCT FROM OLD.review_text
           OR NEW.private_suggestions IS DISTINCT FROM OLD.private_suggestions
           OR NEW.publication_consent IS DISTINCT FROM OLD.publication_consent
           OR NEW.is_verified_stay IS DISTINCT FROM OLD.is_verified_stay
        THEN
            RAISE EXCEPTION 'Original guest ratings, review text, email, and verification fields are immutable.';
        END IF;

        -- Cannot approve/feature a review without explicit publication consent
        IF (NEW.status = 'approved' OR NEW.is_featured = TRUE) AND OLD.publication_consent = FALSE THEN
            RAISE EXCEPTION 'Cannot approve or feature feedback without guest publication consent.';
        END IF;

        -- Only approved reviews can remain featured
        IF NEW.status <> 'approved' THEN
            NEW.is_featured := FALSE;
        END IF;

        IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN
            NEW.published_at := COALESCE(OLD.published_at, NOW());
        END IF;

        NEW.moderated_by := COALESCE(auth.uid(), NEW.moderated_by, OLD.moderated_by);
        NEW.moderated_at := NOW();
        NEW.updated_at := NOW();
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_original_guest_feedback() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trigger_protect_original_guest_feedback ON public.guest_reviews;
CREATE TRIGGER trigger_protect_original_guest_feedback
BEFORE UPDATE ON public.guest_reviews
FOR EACH ROW
EXECUTE FUNCTION public.protect_original_guest_feedback();

-- Emit safe zero-PII publish heartbeat when visible reviews change
CREATE OR REPLACE FUNCTION public.emit_review_publish_heartbeat()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.status = 'approved' THEN
            INSERT INTO public.review_publish_events (event_type) VALUES ('delete');
        END IF;
        RETURN OLD;
    END IF;

    IF TG_OP = 'UPDATE' AND (
        NEW.status IS DISTINCT FROM OLD.status
        OR NEW.is_featured IS DISTINCT FROM OLD.is_featured
        OR NEW.management_response IS DISTINCT FROM OLD.management_response
    ) THEN
        INSERT INTO public.review_publish_events (event_type) VALUES ('update');
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.emit_review_publish_heartbeat() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trigger_emit_review_publish_heartbeat ON public.guest_reviews;
CREATE TRIGGER trigger_emit_review_publish_heartbeat
AFTER UPDATE OR DELETE ON public.guest_reviews
FOR EACH ROW
EXECUTE FUNCTION public.emit_review_publish_heartbeat();

-- 7. Strict Row Level Security (NO unrestricted public SELECT on guest_reviews!)
ALTER TABLE public.guest_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_moderation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_publish_events ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    p RECORD;
BEGIN
    FOR p IN
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN (
              'guest_reviews',
              'review_moderation_logs',
              'feedback_invitations',
              'review_publish_events'
          )
    LOOP
        EXECUTE format('DROP POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
    END LOOP;
END $$;

REVOKE ALL ON TABLE
    public.guest_reviews,
    public.review_moderation_logs,
    public.feedback_invitations,
    public.review_publish_events
FROM PUBLIC, anon, authenticated;

-- Zero table permissions for `anon` on `guest_reviews`!
-- Public guests read ONLY approved, consented, sanitized fields via `get_published_guest_reviews()` RPC.
GRANT SELECT, UPDATE, DELETE ON TABLE public.guest_reviews TO authenticated;
GRANT SELECT, INSERT ON TABLE public.review_moderation_logs TO authenticated;
GRANT SELECT ON TABLE public.feedback_invitations TO authenticated;
GRANT USAGE ON SEQUENCE
    public.review_moderation_logs_id_seq,
    public.feedback_invitations_id_seq,
    public.review_publish_events_id_seq
TO authenticated;

-- Safe zero-PII realtime heartbeat table is readable publicly
GRANT SELECT ON TABLE public.review_publish_events TO anon, authenticated;

-- Staff policies on guest_reviews (admin + receptionist can read, moderate, hide, respond; ONLY admin can DELETE)
CREATE POLICY "Staff read all guest reviews"
ON public.guest_reviews
FOR SELECT TO authenticated
USING (public.is_hotel_staff());

CREATE POLICY "Staff moderate guest reviews"
ON public.guest_reviews
FOR UPDATE TO authenticated
USING (public.is_hotel_staff())
WITH CHECK (public.is_hotel_staff());

CREATE POLICY "Admin delete guest reviews"
ON public.guest_reviews
FOR DELETE TO authenticated
USING (public.is_hotel_admin());

-- Moderation audit logs policies
CREATE POLICY "Staff read moderation logs"
ON public.review_moderation_logs
FOR SELECT TO authenticated
USING (public.is_hotel_staff());

CREATE POLICY "Staff append moderation logs"
ON public.review_moderation_logs
FOR INSERT TO authenticated
WITH CHECK (public.is_hotel_staff());

-- Feedback invitations policies (staff can view status; server service_role writes & validates tokens)
CREATE POLICY "Staff read feedback invitations"
ON public.feedback_invitations
FOR SELECT TO authenticated
USING (public.is_hotel_staff());

-- Safe public read on zero-PII publish heartbeat
CREATE POLICY "Public listen review publish events"
ON public.review_publish_events
FOR SELECT TO anon, authenticated
USING (TRUE);

-- 8. Secure Public Query RPC (Exposes ONLY explicitly permitted public fields)
CREATE OR REPLACE FUNCTION public.get_published_guest_reviews()
RETURNS TABLE (
    id UUID,
    display_name TEXT,
    overall_rating SMALLINT,
    cleanliness_rating SMALLINT,
    hospitality_rating SMALLINT,
    food_rating SMALLINT,
    facilities_rating SMALLINT,
    review_title TEXT,
    review_text TEXT,
    is_verified_stay BOOLEAN,
    is_featured BOOLEAN,
    management_response TEXT,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        gr.id,
        gr.display_name,
        gr.overall_rating,
        gr.cleanliness_rating,
        gr.hospitality_rating,
        gr.food_rating,
        gr.facilities_rating,
        gr.review_title,
        gr.review_text,
        gr.is_verified_stay,
        gr.is_featured,
        gr.management_response,
        gr.published_at,
        gr.created_at
    FROM public.guest_reviews gr
    WHERE gr.status = 'approved'
      AND gr.publication_consent = TRUE
    ORDER BY gr.is_featured DESC, COALESCE(gr.published_at, gr.created_at) DESC
    LIMIT 60;
$$;

REVOKE ALL ON FUNCTION public.get_published_guest_reviews() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_published_guest_reviews() TO anon, authenticated;

-- 9. Enable Realtime cleanly for staff moderation & safe public homepage heartbeat
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
    ) THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = 'guest_reviews'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.guest_reviews;
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = 'review_publish_events'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.review_publish_events;
        END IF;
    END IF;
END $$;

COMMIT;

SELECT 'Mulberry Homestays guest feedback & moderated reviews migration completed' AS result;
