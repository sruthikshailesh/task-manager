-- Phase 4: let Realtime deliver changes for the tasks table.
-- Paste this into the Supabase SQL Editor (or run it with the Supabase CLI).
--
-- Realtime only streams changes for tables that belong to the supabase_realtime
-- publication. After running this, confirm under Database -> Publications (or
-- Table Editor -> tasks -> Realtime) that public.tasks is included.
--
-- Row Level Security still applies to Realtime: each signed-in user only receives
-- events for rows they can select, so no client-side filter is a security boundary.

alter publication supabase_realtime add table public.tasks;
