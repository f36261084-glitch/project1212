/*
# [Security Hardening] Add Explicit RLS Policies
This migration adds explicit DENY policies for UPDATE and DELETE operations on the public ARGO tables. While the application does not currently perform these actions, this is a security best practice to prevent any unintended modifications and to resolve the "RLS Enabled No Policy" advisory.

## Query Description:
- This operation is non-destructive and does not affect existing data.
- It enhances security by making data modification rules explicit.
- It will create new policies to block `UPDATE` and `DELETE` for anonymous users.

## Metadata:
- Schema-Category: "Security"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true (the policies can be dropped)

## Structure Details:
- Affects tables: `argo_floats`, `argo_profiles`, `argo_measurements`

## Security Implications:
- RLS Status: Enabled
- Policy Changes: Yes. Adds explicit `DENY` policies for `UPDATE` and `DELETE`.
- Auth Requirements: Public (anon) role is explicitly denied modification rights.

## Performance Impact:
- Indexes: None
- Triggers: None
- Estimated Impact: Negligible. RLS checks have a minimal overhead.
*/

-- Add explicit DENY policies for UPDATE operations
create policy "Deny all updates" on public.argo_floats for update using (false);
create policy "Deny all updates" on public.argo_profiles for update using (false);
create policy "Deny all updates" on public.argo_measurements for update using (false);

-- Add explicit DENY policies for DELETE operations
create policy "Deny all deletes" on public.argo_floats for delete using (false);
create policy "Deny all deletes" on public.argo_profiles for delete using (false);
create policy "Deny all deletes" on public.argo_measurements for delete using (false);
