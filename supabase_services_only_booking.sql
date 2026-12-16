BEGIN;

-- ==========================================
-- MULBERRY HOMESTAY — SERVICES-ONLY BOOKING SUPPORT
-- Allows booking:
--   1. Room Only
--   2. Room + Services
--   3. Services Only (p_room_type = NULL)
-- ==========================================

-- 1. Allow larger guest / attendee counts (e.g. Pool, Party, Birthday up to 100)
ALTER TABLE public.bookings
DROP CONSTRAINT IF EXISTS bookings_guests_check;

ALTER TABLE public.bookings
ADD CONSTRAINT bookings_guests_check
CHECK (guests BETWEEN 1 AND 100);

-- 2. Update create_booking RPC so p_room_type can be NULL for Services-Only bookings
CREATE OR REPLACE FUNCTION public.create_booking(
    p_guest_name TEXT,
    p_email TEXT,
    p_phone TEXT,
    p_room_type BIGINT DEFAULT NULL,
    p_check_in DATE DEFAULT NULL,
    p_check_out DATE DEFAULT NULL,
    p_guests INTEGER DEFAULT 1,
    p_service_ids TEXT[] DEFAULT ARRAY[]::TEXT[],
    p_notes TEXT DEFAULT '',
    p_message TEXT DEFAULT '',
    p_payment_mode TEXT DEFAULT 'Pay on Arrival'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_room public.room_types%ROWTYPE;
    v_booking public.bookings%ROWTYPE;
    v_nights INTEGER;
    v_room_id BIGINT;
    v_room_name TEXT;
    v_price_per_night NUMERIC(10,2);
    v_room_total NUMERIC(10,2);
    v_service_total NUMERIC(10,2);
    v_extras JSONB;
    v_reference TEXT;
    v_phone TEXT;
    v_is_services_only BOOLEAN;
BEGIN
    IF p_guest_name IS NULL
       OR char_length(trim(p_guest_name)) NOT BETWEEN 2 AND 100
    THEN
        RAISE EXCEPTION 'Invalid guest name';
    END IF;

    IF p_email IS NULL
       OR char_length(p_email) > 254
       OR p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    THEN
        RAISE EXCEPTION 'Invalid email address';
    END IF;

    v_phone := regexp_replace(
        COALESCE(p_phone, ''), '[^0-9]', '', 'g'
    );

    IF char_length(v_phone) NOT BETWEEN 8 AND 15 THEN
        RAISE EXCEPTION 'Invalid contact number';
    END IF;

    IF p_check_in IS NULL
       OR p_check_in < (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE
    THEN
        RAISE EXCEPTION 'Check-in / visit date cannot be in the past';
    END IF;

    IF p_check_out IS NULL OR p_check_out <= p_check_in THEN
        RAISE EXCEPTION 'Invalid check-out date';
    END IF;

    v_nights := p_check_out - p_check_in;

    IF v_nights NOT BETWEEN 1 AND 90 THEN
        RAISE EXCEPTION 'Maximum reservation is 90 nights';
    END IF;

    IF char_length(COALESCE(p_notes, '')) > 1000
       OR char_length(COALESCE(p_message, '')) > 1000
    THEN
        RAISE EXCEPTION 'Special requests are too long';
    END IF;

    IF p_payment_mode IS DISTINCT FROM 'Pay on Arrival' THEN
        RAISE EXCEPTION 'Unsupported payment mode';
    END IF;

    -- Validate selected services
    IF EXISTS (
        SELECT 1
        FROM unnest(COALESCE(
            p_service_ids, ARRAY[]::TEXT[]
        )) AS selected(service_id)
        WHERE NOT EXISTS (
            SELECT 1
            FROM public.services s
            WHERE s.id = selected.service_id
              AND s.is_active = TRUE
        )
    ) THEN
        RAISE EXCEPTION 'Invalid selected service';
    END IF;

    v_is_services_only := (p_room_type IS NULL);

    IF v_is_services_only THEN
        IF COALESCE(array_length(p_service_ids, 1), 0) < 1 THEN
            RAISE EXCEPTION 'Please select at least one service for a services-only booking';
        END IF;

        IF p_guests IS NULL OR p_guests < 1 OR p_guests > 100 THEN
            RAISE EXCEPTION 'Invalid guest / attendee count';
        END IF;

        v_room_id := NULL;
        v_room_name := 'Homestay Services Only';
        v_price_per_night := 0;
        v_room_total := 0;
    ELSE
        SELECT * INTO v_room
        FROM public.room_types
        WHERE id = p_room_type
          AND is_active = TRUE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Room is unavailable';
        END IF;

        IF p_guests IS NULL
           OR p_guests < 1
           OR p_guests > v_room.max_guests
        THEN
            RAISE EXCEPTION 'Invalid guest count for this room';
        END IF;

        v_room_id := v_room.id;
        v_room_name := v_room.name;
        v_price_per_night := v_room.price_per_night;
        v_room_total := v_room.price_per_night * v_nights;
    END IF;

    SELECT
        COALESCE(SUM(
            CASE
                WHEN per_person THEN price * p_guests
                ELSE price
            END
        ), 0),
        COALESCE(jsonb_agg(name ORDER BY id), '[]'::JSONB)
    INTO v_service_total, v_extras
    FROM public.services
    WHERE id = ANY(COALESCE(
        p_service_ids, ARRAY[]::TEXT[]
    ))
      AND is_active = TRUE;

    v_reference :=
        'MB-' ||
        to_char(NOW() AT TIME ZONE 'Asia/Kolkata', 'YYYYMMDD')
        || '-' ||
        upper(replace(gen_random_uuid()::TEXT, '-', ''));

    INSERT INTO public.bookings (
        reference,
        guest_name,
        email,
        phone,
        room_type_id,
        room_type_name,
        price_per_night,
        check_in,
        check_out,
        nights,
        guests,
        room_total,
        service_charges,
        estimated_total,
        payment_mode,
        extras,
        notes,
        message,
        status,
        qr_verification_code
    )
    VALUES (
        v_reference,
        trim(p_guest_name),
        lower(trim(p_email)),
        v_phone,
        v_room_id,
        v_room_name,
        v_price_per_night,
        p_check_in,
        p_check_out,
        v_nights,
        p_guests,
        v_room_total,
        v_service_total,
        v_room_total + v_service_total,
        p_payment_mode,
        v_extras,
        trim(COALESCE(p_notes, '')),
        trim(COALESCE(p_message, '')),
        'Pending Confirmation',
        gen_random_uuid()::TEXT
    )
    RETURNING * INTO v_booking;

    RETURN to_jsonb(v_booking)
        || jsonb_build_object(
            'room_type', v_booking.room_type_id
        );
END;
$$;

REVOKE ALL ON FUNCTION public.create_booking(
    TEXT, TEXT, TEXT, BIGINT, DATE, DATE,
    INTEGER, TEXT[], TEXT, TEXT, TEXT
)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_booking(
    TEXT, TEXT, TEXT, BIGINT, DATE, DATE,
    INTEGER, TEXT[], TEXT, TEXT, TEXT
)
TO anon, authenticated;

-- 3. Update status trigger so Services-Only bookings (room_type_id IS NULL) confirm without a bedroom room_id
CREATE OR REPLACE FUNCTION public.validate_booking_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NOT (
            (OLD.status = 'Pending Confirmation'
                AND NEW.status IN ('Confirmed', 'Cancelled'))
            OR
            (OLD.status = 'Confirmed'
                AND NEW.status IN ('Checked In', 'Cancelled'))
            OR
            (OLD.status = 'Checked In'
                AND NEW.status = 'Completed')
        ) THEN
            RAISE EXCEPTION 'Invalid booking status transition';
        END IF;
    END IF;

    IF NEW.room_type_id IS NOT NULL AND NEW.status IN ('Confirmed', 'Checked In') THEN
        IF NEW.room_id IS NULL THEN
            RAISE EXCEPTION 'Assign a room before confirmation';
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM public.rooms
            WHERE id = NEW.room_id
              AND room_type_id = NEW.room_type_id
              AND operational_status = 'active'
        ) THEN
            RAISE EXCEPTION 'Assigned room is not suitable';
        END IF;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

COMMIT;

SELECT 'Services-only booking update completed' AS result;
