BEGIN;

-- ==========================================
-- MULBERRY HOMESTAY — 10-ROOM SEED & CONFIRM FIX
-- 1. Cleans up any unused old 12-room placeholder labels
-- 2. Seeds exactly 10 physical rooms (101–110) across
--    all 6 homestay tariff categories
-- 3. Allows Admin & Receptionist to confirm bookings
--    smoothly while preserving overlap validation
-- ==========================================

DELETE FROM public.rooms r
WHERE r.room_number IN (
    '1BHK-101', '1BHK-102', '2BHK-201',
    'AC-103', 'AC-104', 'NONAC-105', 'NONAC-106',
    'BASIC-107', 'BED-A', 'BED-B', 'BED-C', 'BED-D'
)
AND NOT EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.room_id = r.id
);

INSERT INTO public.rooms (room_type_id, room_number, operational_status)
VALUES
    (1, '101', 'active'),
    (1, '102', 'active'),
    (2, '103', 'active'),
    (3, '104', 'active'),
    (3, '105', 'active'),
    (4, '106', 'active'),
    (4, '107', 'active'),
    (5, '108', 'active'),
    (5, '109', 'active'),
    (6, '110', 'active')
ON CONFLICT (room_number) DO NOTHING;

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

    -- Validate assigned physical room whenever room_id is set
    IF NEW.room_id IS NOT NULL AND NEW.status IN ('Confirmed', 'Checked In') THEN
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

SELECT '10-room property inventory & confirmation fix completed' AS result;
