-- Fix provider registry defaults left pointing at retired models.
--
-- The 2026-04-30 seed set the Wan provider default to 'wan-video-1'. That
-- model id was removed from the backend allowlist + price table
-- (model-policy.ts, Dec 2026): no frontend entry and no alias ever reached
-- it, and resolveRoute fails closed when a registry default is not an
-- allowed, priced model. Point the Wan default at the live default model
-- (the model registry's DEFAULT_MODEL_ID 'wan-i2v'). Guarded so it is a
-- no-op wherever the row was already corrected.
UPDATE public.core_ai_provider_registry
SET default_model = 'wan2.7-i2v-2026-04-25'
WHERE provider_key = 'wan'
  AND default_model = 'wan-video-1';
