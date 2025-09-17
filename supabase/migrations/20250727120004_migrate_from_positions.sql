/*
# [Operation Name] Data Migration from 'positions' to ARGO tables

[Description of what this operation does]
This operation will clear the existing ARGO data and replace it with data from your 'positions' table.

## Query Description:
- **Safety**: This operation is destructive. It uses `TRUNCATE` to delete all existing data in `argo_floats`, `argo_profiles`, and `argo_measurements` before inserting new data.
- **Backup Recommendation**: It is highly recommended to back up your database before running this script if you have any production data you cannot afford to lose.
- **Data Source**: It reads from a table named `public.positions`. Ensure this table exists and is populated with your data.
- **Data Mapping**: It maps columns from `positions` to the ARGO schema as requested. It handles potential duplicate `buoy_id`s by selecting only one record for each buoy.

## Metadata:
- Schema-Category: "Dangerous"
- Impact-Level: "High"
- Requires-Backup: true
- Reversible: false (without a backup)

## Structure Details:
- **Tables Truncated**: `argo_floats`, `argo_profiles`, `argo_measurements`
- **Tables Inserted Into**: `argo_floats`, `argo_profiles`

## Security Implications:
- RLS Status: No changes to RLS policies.
- Policy Changes: No
- Auth Requirements: Requires permissions to TRUNCATE and INSERT on the target tables.

## Performance Impact:
- Indexes: Uses existing indexes for insertion.
- Triggers: No changes.
- Estimated Impact: Performance will depend on the size of the 'positions' table.
*/

-- Step 1: Clear existing ARGO data to prevent conflicts.
-- The CASCADE option will also clear dependent tables like argo_profiles and argo_measurements.
TRUNCATE TABLE public.argo_floats RESTART IDENTITY CASCADE;

-- Step 2: Insert unique float data from the 'positions' table into 'argo_floats'.
-- It uses DISTINCT ON to handle potential duplicate buoy_id's in the source table.
INSERT INTO public.argo_floats (wmo, platform, status, latitude, longitude, last_update, has_bgc, institution)
SELECT DISTINCT ON (buoy_id)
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
    NOW(), -- Set last_update to the current time as it's not in the source data
    false, -- Default has_bgc to false
    'Custom' -- Set institution to 'Custom' for migrated data
FROM 
    public.positions p;

-- Step 3: Create a corresponding initial profile for each newly inserted float.
INSERT INTO public.argo_profiles (float_id, cycle_number, date, location, qc_flags)
SELECT 
    af.id,
    1, -- Initial cycle number
    af.last_update, -- Use the float's last_update time for the profile date
    ST_SetSRID(ST_MakePoint(af.longitude, af.latitude), 4326), -- Create a PostGIS point for the location
    ARRAY[1,1,1,1] -- Default QC flags
FROM 
    public.argo_floats af;
