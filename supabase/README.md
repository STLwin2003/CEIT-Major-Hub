# Supabase project setup

Create separate development and production Supabase projects. Enable Supabase Auth and create a **private** Storage bucket named `design-submissions` (or set `SUPABASE_STORAGE_BUCKET` to the chosen name). Do not commit project credentials.

The browser may use only the project URL and public anon/publishable key. Keep database passwords and any privileged Supabase keys in backend/deployment secret storage. The Node.js API verifies Auth access tokens and uses its own restricted PostgreSQL connection through Prisma; it does not rely on that direct connection inheriting Supabase API RLS. Configure Supabase JWT signing with asymmetric keys and validate the project JWKS issuer/audience during authentication implementation.

Before feature migrations, configure a server database role with only the required application privileges and a separate migration role. Enable RLS on application tables that are accessible through Supabase Data APIs and keep those tables inaccessible to browser clients unless an explicit policy is reviewed. Policies must use trusted identity and role data, never user-editable metadata. Storage read access for design submissions remains private and should be granted through backend-issued short-lived signed URLs after checking moderation status.

Record table grants, RLS policies, Storage policies, and any required PostgreSQL functions/triggers in version-controlled SQL alongside Prisma migrations. Validate the actual Prisma connection path and all policies in the development project before production configuration.
