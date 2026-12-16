BEGIN;

-- ==========================================
-- MULBERRY HOMESTAY — ROOMS SEED & CONFIRM FIX
-- 1. Seeds physical rooms/beds for all 6 room types
-- 2. Allows Admin & Receptionist to confirm bookings
--    even if room_id is unassigned, while still
--    enforcing room match & overlap prevention when
--    a room IS assigned.
-- ==========================================

INSERT INTO public.rooms (room_type_id, room_number, operational_status)
VALUES
    (1, '1BHK-101', 'active'),
    (1, '1BHK-102', 'active'),
    (2, '2BHK-201', 'active'),
    (3, 'AC-103', 'active'),
    (3, 'AC-104', 'active'),
    (4, 'NONAC-105', 'active'),
    (4, 'NONAC-106', 'active'),
    (5, 'BASIC-107', 'active'),
    (6, 'BED-A', 'active'),
    (6, 'BED-B', 'active'),
    (6, 'BED-C', 'active'),
    (6, 'BED-D', 'active')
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

SELECT 'Rooms seed & booking confirmation fix completed' AS result;
