-- The Transparency page showed at least 35 active learners whatever the
-- records said (#1470). Report the recorded count and drop the fixed minimum.
-- To undo: re-run 20260719_active_baseline.sql.
CREATE OR REPLACE FUNCTION public.get_public_stats()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH base AS (SELECT metric, value FROM public_stats_baseline),
  b AS (
    SELECT
      coalesce((SELECT value FROM base WHERE metric = 'practitioners_reached'), 0)  AS practitioners,
      coalesce((SELECT value FROM base WHERE metric = 'courses_started'), 0)         AS started,
      coalesce((SELECT value FROM base WHERE metric = 'courses_completed'), 0)       AS completed,
      coalesce((SELECT value FROM base WHERE metric = 'certificates_issued'), 0)     AS certs,
      coalesce((SELECT value FROM base WHERE metric = 'learning_minutes'), 0)        AS minutes,
      (SELECT as_of FROM public_stats_baseline WHERE metric = 'practitioners_reached') AS base_date
  )
  SELECT json_build_object(
    'registered_learners',  (SELECT count(*) FROM profiles),
    'active_learners_30d',  (SELECT count(*) FROM profiles WHERE last_active_at > now() - interval '30 days'),
    'courses_started',      (SELECT count(*) FROM user_progress),
    'courses_completed',    (SELECT count(*) FROM user_progress WHERE completed_at IS NOT NULL),
    'certificates_issued',  (SELECT count(*) FROM certificates),
    'learning_minutes',     (SELECT coalesce(sum(time_spent_minutes),0) FROM user_progress),
    'courses_started_total',     (SELECT started   FROM b) + (SELECT count(*) FROM user_progress),
    'courses_completed_total',   (SELECT completed FROM b) + (SELECT count(*) FROM user_progress WHERE completed_at IS NOT NULL),
    'certificates_issued_total', (SELECT certs     FROM b) + (SELECT count(*) FROM certificates),
    'learning_minutes_total',    (SELECT minutes   FROM b) + (SELECT coalesce(sum(time_spent_minutes),0) FROM user_progress),
    'baseline', (SELECT json_object_agg(metric, json_build_object('value', value, 'as_of', as_of)) FROM public_stats_baseline),
    'practitioners_total', (SELECT practitioners FROM b)
      + (SELECT count(*) FROM profiles p, b WHERE b.base_date IS NULL OR p.created_at::date > b.base_date),
    'as_of', now());
$function$;

DELETE FROM public.public_stats_baseline WHERE metric = 'active_learners_floor';
