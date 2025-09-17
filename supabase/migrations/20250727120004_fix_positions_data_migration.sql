/*
          # [Data Migration] Replace ARGO data with 'positions' table
          [This script truncates the existing ARGO data tables and populates them with data from the 'positions' table. It handles potential duplicates in the source data and correctly maps columns to the target schema.]

          ## Query Description: [This operation will DELETE ALL existing data in the 'argo_floats', 'argo_profiles', and 'argo_measurements' tables before inserting new data from the 'positions' table. This action is destructive to the data in those tables but is necessary to ensure a clean migration. It is not reversible. A backup is recommended if the existing data is important.]
          
          ## Metadata:
          - Schema-Category: ["Dangerous"]
          - Impact-Level: ["High"]
          - Requires-Backup: [true]
          - Reversible: [false]
          
          ## Structure Details:
          - Tables Truncated: public.argo_floats, public.argo_profiles, public.argo_measurements
          - Tables Inserted Into: public.argo_floats, public.argo_profiles
          - Source Table: positions
          
          ## Security Implications:
          - RLS Status: [Enabled]
          - Policy Changes: [No]
          - Auth Requirements: [Admin privileges to truncate and insert]
          
          ## Performance Impact:
          - Indexes: [No changes]
          - Triggers: [No changes]
          - Estimated Impact: [Low impact after migration. The migration itself may be slow on very large datasets.]
          */

-- Step 1: Clear all existing data from the target tables.
-- The CASCADE option ensures that related data in other tables (argo_profiles, argo_measurements) is also removed.
TRUNCATE public.argo_floats, public.argo_profiles, public.argo_measurements RESTART IDENTITY CASCADE;

-- Step 2: Insert data from the 'positions' table into 'argo_floats' and 'argo_profiles'.
-- We use a Common Table Expression (CTE) to first select unique positions and then insert them.
WITH unique_positions AS (
  -- This ensures that even if 'positions' has duplicate buoy_id entries, we only process each one once.
  SELECT DISTINCT ON (buoy_id)
      buoy_id,
      type,
      status,
      latitude,
      longitude
  FROM
      positions
  ORDER BY
      buoy_id
),
inserted_floats AS (
  -- Insert the unique positions into the argo_floats table.
  INSERT INTO public.argo_floats (wmo, platform, status, latitude, longitude, last_update, institution, has_bgc)
  SELECT
      p.buoy_id,
      p.type,
      -- Safely map the status from the 'positions' table to the 'float_status' enum.
      -- Defaults to 'inactive' if the status is not recognized.
      CASE
          WHEN p.status = 'new' THEN 'active'::public.float_status
          WHEN p.status = 'active' THEN 'active'::public.float_status
          WHEN p.status = 'inactive' THEN 'inactive'::public.float_status
          ELSE 'inactive'::public.float_status
      END,
      p.latitude,
      p.longitude,
      NOW(),
      'Imported', -- Set a default institution.
      false       -- Assume no BGC sensors unless specified.
  FROM
      unique_positions p
  -- The RETURNING clause gets the generated 'id' and 'wmo' for each new row,
  -- which is needed to create the related profile entry.
  RETURNING id, wmo
)
-- Step 3: For each newly inserted float, create a corresponding initial profile.
INSERT INTO public.argo_profiles (float_id, cycle_number, date, location)
SELECT
    i.id,
    1, -- This is the first profile for this float, so cycle number is 1.
    NOW(),
    -- Create a PostGIS point from the latitude and longitude for spatial queries.
    ST_SetSRID(ST_MakePoint(p.longitude, p.latitude), 4326)
FROM
    inserted_floats i
-- Join back to the unique_positions CTE to get the location data.
JOIN
    unique_positions p ON i.wmo = p.buoy_id;
