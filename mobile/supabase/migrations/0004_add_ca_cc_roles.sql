-- =============================================================================
-- AuraWheel - Add CA & CC roles (Migration 0004)
-- -----------------------------------------------------------------------------
-- Adds two new staff roles to the user_role enum:
--   ca = Community Assistant (peer staff, same level as an RA)
--   cc = Community Coordinator (supervisor over RAs/CAs)
--
-- IMPORTANT: Postgres will not allow a newly added enum value to be USED in the
-- same transaction in which it was added. Run THIS migration on its own first,
-- then run 0005_schedule_and_role_permissions.sql (which references ca/cc).
-- =============================================================================

ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'ca';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'cc';
