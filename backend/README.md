# Lovable Cloud integration status

The public app runs in browser-local Curated Mode. The migration is a starter for a Lovable Cloud project and has not been applied. It creates read-scoped tables and an atomic AI rate-limit RPC. It requires project-specific verification, an identity/session model, transactional consent writes, retention jobs and server-side review workflows before production use.

The optional Edge orchestrator requires SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY and LOVABLE_API_KEY in server-side secrets. It validates authenticated requests and calls the Lovable AI gateway from the Edge function only. It does not accept real documents. The public browser does not call the function. Deploy, configure and verify it separately in Lovable Cloud.
