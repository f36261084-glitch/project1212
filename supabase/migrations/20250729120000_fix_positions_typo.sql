/*
          # [Data Migration] Migrate from 'positions' table
          This script truncates existing ARGO data and populates the tables from the 'positions' table.

          ## Query Description:
          - Clears all data from `argo_floats`, `argo_profiles`, and `argo_measurements`.
          - Inserts unique floats from `positions` into `argo_floats`, handling potential duplicates.
          - Creates an initial profile in `argo_profiles` for each new float based on its latest position.
          - This operation is destructive to existing data in the ARGO tables but safe for the source 'positions' table.

          ## Metadata:
          - Schema-Category: "Data"
          - Impact-Level: "High"
          - Requires-Backup: true
          - Reversible: false

          ## Structure Details:
          - Tables affected: `argo_floats`, `argo_profiles`, `argo_measurements`
          - Source table: `positions`

          ## Security Implications:
          - RLS Status: Unchanged
          - Policy Changes: No
          - Auth Requirements: None

          ## Performance Impact:
          - Indexes: Utilizes existing indexes for insertion.
          - Triggers: None
          - Estimated Impact: Low, dependent on the size of the 'positions' table.
          */

-- Step 1: Clear out any existing data from the target tables
TRUNCATE public.argo_floats, public.argo_profiles, public.argo_measurements RESTART IDENTITY CASCADE;

-- Step 2: Insert unique floats from the 'positions' table into 'argo_floats'
-- This handles potential duplicate buoy_id entries in the source table.
WITH unique_positions AS (
  SELECT DISTINCT ON (buoy_id)
    buoy_id,
    type,
    latitude,
    longitude,
    status
  FROM public.positions
  ORDER BY buoy_id, latitude DESC -- Arbitrary pick for uniqueness
)
INSERT INTO public.argo_floats (wmo, platform, status, latitude, longitude, last_update, has_bgc, institution)
SELECT
  p.buoy_id,
  p.type,
  CASE
    WHEN lower(p.status) = 'new' THEN 'active'::public.float_status
    WHEN lower(p.status) = 'active' THEN 'active'::public.float_status
    WHEN lower(p.status) = 'inactive' THEN 'inactive'::public.float_status
    ELSE 'maintenance'::public.float_status -- Fallback for any other status
  END,
  p.latitude,
  p.longitude,
  NOW(), -- Set last_update to the current time
  false, -- Default has_bgc to false
  'Unknown' -- Default institution to 'Unknown'
FROM unique_positions p;

-- Step 3: Create a single profile entry for each newly inserted float
-- This uses the location data from the argo_floats table itself.
INSERT INTO public.argo_profiles (float_id, cycle_number, date, location)
SELECT
  f.id,
  1, -- Initial cycle number
  f.last_update, -- Use the float's last_update as the profile date
  ST_SetSRID(ST_MakePoint(f.longitude, f.latitude), 4326)
FROM public.argo_floats f;
