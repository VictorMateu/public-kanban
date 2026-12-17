BEGIN;

-- A reactivated project keeps its reason for the next owner edit.
REVOKE SELECT ON public.projects FROM PUBLIC, anon, authenticated;
REVOKE SELECT (cancellation_reason) ON public.projects FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id, slug, name, description, is_published, position, created_at, updated_at,
  description_content, objectives_content, repository_url, status, is_hidden
) ON public.projects TO anon, authenticated;

CREATE FUNCTION public.project_cancellation_reasons(project_ids UUID[])
RETURNS TABLE (id UUID, updated_at TIMESTAMPTZ, cancellation_reason TEXT)
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.id, p.updated_at, p.cancellation_reason
  FROM public.projects AS p
  WHERE p.id = ANY(project_ids)
    AND (
      (p.is_published AND NOT p.is_hidden AND p.status = 'cancelled')
      OR (SELECT public.is_admin())
    );
$$;
REVOKE ALL ON FUNCTION public.project_cancellation_reasons(UUID[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.project_cancellation_reasons(UUID[]) TO anon, authenticated;

COMMIT;
