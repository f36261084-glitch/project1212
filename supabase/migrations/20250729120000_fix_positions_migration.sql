/*
# [Operation Name] Data Migration from 'postions' Table

[Description of what this operation does]
This script migrates data from your existing 'postions' table into the application's 'argo_floats' and 'argo_profiles' tables. It first clears any existing data to prevent conflicts and then inserts the new data, mapping columns as requested.

## Query Description: [This operation will replace all existing float data with the contents of the 'postions' table. This is a destructive operation for the 'argo_floats', 'argo_profiles', and 'argo_measurements' tables. Please ensure you have a backup if the existing data is important. The script is designed to handle potential duplicate 'buoy_id' values in your source table by only migrating one record per buoy.]

## Metadata:
- Schema-Category: ["Dangerous"]
- Impact-Level: ["High"]
- Requires-Backup: [true]
- Reversible: [false]

## Structure Details:
- Tables Truncated: public.argo_floats, public.argo_profiles, public.argo_measurements
- Tables Inserted: public.argo_floats, public.argo_profiles
- Source Table: public.postions

## Security Implications:
- RLS Status: [Enabled]
- Policy Changes: [No]
- Auth Requirements: [Requires permissions to truncate and insert into the target tables.]

## Performance Impact:
- Indexes: [Utilizes existing indexes for joins.]
- Triggers: [No new triggers added.]
- Estimated Impact: [Low to Medium, depending on the size of the 'postions' table.]
*/

-- Step 1: Clear existing data from the target tables.
-- This is crucial to avoid primary key conflicts and to ensure a clean migration.
-- The CASCADE option will also clear related tables like argo_profiles and argo_measurements.
TRUNCATE TABLE public.argo_floats RESTART IDENTITY CASCADE;

-- Step 2: Insert unique floats from 'postions' into 'argo_floats'.
-- We use a Common Table Expression (CTE) with DISTINCT ON to handle potential duplicates in the source 'postions' table,
-- ensuring we only insert one record per unique 'buoy_id'.
WITH unique_positions AS (
    SELECT DISTINCT ON (buoy_id)
        buoy_id,
        type,
        latitude,
        longitude,
        status
    FROM public.postions
    -- In case of duplicates, this ordering can be adjusted to pick the desired record.
    -- Since no date is available, we'll just pick one arbitrarily.
    ORDER BY buoy_id
)
INSERT INTO public.argo_floats (wmo, platform, status, latitude, longitude, last_update, has_bgc, institution)
SELECT
    p.buoy_id,
    p.type,
    -- Safely cast the status text to the 'float_status' enum, with a fallback.
    CASE
        WHEN lower(p.status) = 'new' THEN 'active'::public.float_status
        WHEN lower(p.status) = 'active' THEN 'active'::public.float_status
        WHEN lower(p.status) = 'inactive' THEN 'inactive'::public.float_status
        ELSE 'maintenance'::public.float_status
    END AS status,
    p.latitude,
    p.longitude,
    now() AS last_update, -- Set the last_update to the current time as no date is provided.
    false AS has_bgc, -- Assume no BGC sensors unless specified otherwise.
    'N/A' AS institution -- Set a default institution.
FROM unique_positions p
WHERE p.buoy_id IS NOT NULL AND p.latitude IS NOT NULL AND p.longitude IS NOT NULL;

-- Step 3: Create a corresponding initial profile for each newly inserted float.
-- This step ensures that every float has at least one historical position record.
INSERT INTO public.argo_profiles (float_id, cycle_number, date, location)
SELECT
    af.id,
    1, -- Assign a default cycle number of 1 for the initial profile.
    af.last_update, -- Use the same timestamp as the float's last_update.
    -- Create a PostGIS point from the float's coordinates.
    ST_SetSRID(ST_MakePoint(af.longitude, af.latitude), 4326)
FROM public.argo_floats af;
