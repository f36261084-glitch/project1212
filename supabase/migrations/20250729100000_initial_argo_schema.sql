/*
# [Initial ARGO Schema Setup]
This script sets up the initial database schema required for the FloatChat application. It creates the necessary tables, types, and extensions to store ARGO float data.

## Query Description: This operation is structural and safe to run on a new or empty database. It creates three new tables: `argo_floats`, `argo_profiles`, and `argo_measurements`. It also enables the PostGIS extension for geospatial queries and defines a custom type for float status. This script does not delete any data.

## Metadata:
- Schema-Category: "Structural"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true

## Structure Details:
- Enables `postgis` extension.
- Creates `float_status` ENUM type.
- Creates table `argo_floats` to store float metadata.
- Creates table `argo_profiles` to store individual profile metadata.
- Creates table `argo_measurements` to store measurement data (T, S, O2, etc.) as JSONB.
- Adds foreign key relationships between tables.
- Creates indexes on frequently queried columns for performance.

## Security Implications:
- RLS Status: Enabled
- Policy Changes: Yes
- Auth Requirements: This script adds Row Level Security (RLS) policies to allow read-only access to the public. All users (anonymous and authenticated) will be able to view the ARGO data.

## Performance Impact:
- Indexes: Adds indexes on `wmo`, `status`, `last_update`, `float_id`, and a GIST index on the `location` column for efficient spatial queries.
- Triggers: None
- Estimated Impact: Low impact on a new database. Improves query performance for data fetching.
*/

-- Step 1: Enable PostGIS extension for geospatial data
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

-- Step 2: Create a custom type for the float status
CREATE TYPE public.float_status AS ENUM ('active', 'inactive', 'maintenance');

-- Step 3: Create the main table for ARGO floats
CREATE TABLE public.argo_floats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wmo TEXT NOT NULL UNIQUE,
    status public.float_status NOT NULL DEFAULT 'inactive',
    last_update TIMESTAMPTZ NOT NULL,
    platform TEXT,
    institution TEXT,
    has_bgc BOOLEAN NOT NULL DEFAULT false,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.argo_floats IS 'Stores metadata for individual ARGO floats.';
CREATE INDEX idx_argo_floats_wmo ON public.argo_floats(wmo);
CREATE INDEX idx_argo_floats_status ON public.argo_floats(status);
CREATE INDEX idx_argo_floats_last_update ON public.argo_floats(last_update);

-- Step 4: Create the table for float profiles
CREATE TABLE public.argo_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    float_id UUID NOT NULL REFERENCES public.argo_floats(id) ON DELETE CASCADE,
    cycle_number INT NOT NULL,
    date TIMESTAMPTZ NOT NULL,
    location extensions.geometry(Point, 4326),
    qc_flags INT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.argo_profiles IS 'Stores metadata for each measurement cycle (profile) of a float.';
CREATE INDEX idx_argo_profiles_float_id ON public.argo_profiles(float_id);
CREATE INDEX idx_argo_profiles_date ON public.argo_profiles(date);
CREATE INDEX gix_argo_profiles_location ON public.argo_profiles USING gist (location);
ALTER TABLE public.argo_profiles ADD CONSTRAINT argo_profiles_float_cycle_unique UNIQUE (float_id, cycle_number);


-- Step 5: Create the table for detailed measurements, linked one-to-one with profiles
CREATE TABLE public.argo_measurements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL UNIQUE REFERENCES public.argo_profiles(id) ON DELETE CASCADE,
    measurements JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.argo_measurements IS 'Stores detailed measurement data (pressure, temp, salinity, etc.) for each profile as a JSONB object.';
CREATE INDEX idx_argo_measurements_profile_id ON public.argo_measurements(profile_id);


-- Step 6: Enable Row Level Security (RLS) for all tables
ALTER TABLE public.argo_floats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.argo_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.argo_measurements ENABLE ROW LEVEL SECURITY;

-- Step 7: Create RLS policies to allow public read access
CREATE POLICY "Allow public read access to argo_floats"
ON public.argo_floats
FOR SELECT
USING (true);

CREATE POLICY "Allow public read access to argo_profiles"
ON public.argo_profiles
FOR SELECT
USING (true);

CREATE POLICY "Allow public read access to argo_measurements"
ON public.argo_measurements
FOR SELECT
USING (true);
