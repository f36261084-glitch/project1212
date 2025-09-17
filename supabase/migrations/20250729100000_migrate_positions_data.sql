/*
# [Data Migration] Migrate 'positions' table data to ARGO schema
This script replaces all existing data in the argo_floats, argo_profiles, and argo_measurements tables with data from your 'positions' table.

## Query Description:
- **Data Deletion**: This operation is DESTRUCTIVE. It will permanently delete all current data in the `argo_floats`, `argo_profiles`, and `argo_measurements` tables before inserting the new data.
- **Data Mapping**: It maps columns from `positions` to `argo_floats` and creates a single corresponding profile in `argo_profiles` for each float.
- **Safety**: Please back up your existing data if it is important. This operation is not easily reversible.

## Metadata:
- Schema-Category: "Dangerous"
- Impact-Level: "High"
- Requires-Backup: true
- Reversible: false

## Structure Details:
- **Truncated Tables**: `argo_floats`, `argo_profiles`, `argo_measurements`
- **Source Table**: `positions`
- **Target Tables**: `argo_floats`, `argo_profiles`

## Security Implications:
- RLS Status: Unchanged. The script does not alter existing RLS policies.
- Policy Changes: No
- Auth Requirements: Requires database owner or superuser privileges to run TRUNCATE.

## Performance Impact:
- Indexes: Table indexes will be rebuilt as part of the TRUNCATE and INSERT operations.
- Triggers: Any triggers on the target tables will fire.
- Estimated Impact: Performance will depend on the size of the 'positions' table. For large tables, this may take some time.
*/

-- Step 1: Clear existing ARGO data.
-- This is a destructive operation. It removes all data from the tables.
TRUNCATE TABLE public.argo_floats, public.argo_profiles, public.argo_measurements RESTART IDENTITY CASCADE;

-- Step 2: Insert float data from the 'positions' table into 'argo_floats'.
-- It maps buoy_id to wmo, type to platform, and handles status mapping.
INSERT INTO public.argo_floats (wmo, platform, status, latitude, longitude, last_update, institution, has_bgc)
SELECT
    p.buoy_id,
    p.type,
    -- Map status values from 'positions' to the allowed 'float_status' enum.
    -- 'new' and 'active' are mapped to 'active'. Other statuses are mapped to 'inactive'.
    CASE
        WHEN lower(p.status) = 'new' THEN 'active'::public.float_status
        WHEN lower(p.status) = 'active' THEN 'active'::public.float_status
        ELSE 'inactive'::public.float_status
    END,
    p.latitude,
    p.longitude,
    NOW(), -- Set the last_update timestamp to the current time.
    'Unknown', -- Default institution to 'Unknown' as it's not in the source table.
    false -- Default has_bgc to false as it's not in the source table.
FROM
    public.positions p;

-- Step 3: Create an initial profile for each new float in 'argo_profiles'.
-- This ensures that every float has at least one corresponding profile record.
INSERT INTO public.argo_profiles (float_id, cycle_number, date, location)
SELECT
    af.id,
    1, -- Set the initial cycle number to 1.
    af.last_update, -- Use the float's last_update as the profile date.
    -- Create a PostGIS point from the float's longitude and latitude.
    ST_SetSRID(ST_MakePoint(af.longitude, af.latitude), 4326)
FROM
    public.argo_floats af;
