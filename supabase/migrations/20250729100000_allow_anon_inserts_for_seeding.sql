/*
# [Allow Anonymous Inserts for Seeding]
This migration adds Row-Level Security (RLS) policies to allow anonymous users to insert data into the `argo_floats`, `argo_profiles`, and `argo_measurements` tables. This is necessary for the client-side "Seed Database" feature to function correctly.

## Query Description:
- This operation modifies the security policies of your database.
- It grants `INSERT` permissions to the `anon` role, which is used by unauthenticated client-side requests.
- While this is required for the current seeding implementation, be aware that in a production environment, you might want to restrict insert permissions to more privileged roles or handle data ingestion through a secure backend.

## Metadata:
- Schema-Category: "Structural"
- Impact-Level: "Medium"
- Requires-Backup: false
- Reversible: true (The policies can be dropped later)

## Structure Details:
- Affects tables: `argo_floats`, `argo_profiles`, `argo_measurements`
- Adds `INSERT` policies to these tables.

## Security Implications:
- RLS Status: Policies being added.
- Policy Changes: Yes.
- Auth Requirements: This specifically targets the `anon` (unauthenticated) role.

## Performance Impact:
- Indexes: None.
- Triggers: None.
- Estimated Impact: Negligible performance impact on queries.
*/

-- Create policy to allow anonymous inserts into argo_floats
CREATE POLICY "Allow anonymous insert for seeding"
ON public.argo_floats
FOR INSERT
TO anon
WITH CHECK (true);

-- Create policy to allow anonymous inserts into argo_profiles
CREATE POLICY "Allow anonymous insert for seeding"
ON public.argo_profiles
FOR INSERT
TO anon
WITH CHECK (true);

-- Create policy to allow anonymous inserts into argo_measurements
CREATE POLICY "Allow anonymous insert for seeding"
ON public.argo_measurements
FOR INSERT
TO anon
WITH CHECK (true);
