-- Ṛta Wealth Pvt. Ltd. — Supabase PostgreSQL Schema & Row-Level Security
-- Run this script once in your Supabase Dashboard -> SQL Editor

-- 1. Public Website CMS Content
CREATE TABLE IF NOT EXISTS public.cms_content (
  id TEXT PRIMARY KEY,
  announcement_active BOOLEAN NOT NULL DEFAULT TRUE,
  announcement_text TEXT NOT NULL,
  hero_headline TEXT NOT NULL,
  hero_subheadline TEXT NOT NULL,
  stats JSONB NOT NULL DEFAULT '{}'::jsonb,
  office_address TEXT NOT NULL DEFAULT '',
  official_email TEXT NOT NULL DEFAULT '',
  official_phone TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Investment Products Catalog
CREATE TABLE IF NOT EXISTS public.investment_products (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  symbol TEXT NOT NULL,
  issuer TEXT NOT NULL,
  sector TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL,
  offer_price_npr NUMERIC(14, 2) NOT NULL DEFAULT 0,
  min_investment_npr NUMERIC(14, 2) NOT NULL DEFAULT 0,
  min_units INTEGER NOT NULL DEFAULT 1,
  issue_size_npr NUMERIC(18, 2) NOT NULL DEFAULT 0,
  opening_date TEXT NOT NULL,
  closing_date TEXT NOT NULL,
  tenure TEXT NOT NULL DEFAULT '',
  expected_maturity TEXT,
  indicative_yield_or_coupon TEXT,
  return_type_note TEXT NOT NULL DEFAULT '',
  risk_category TEXT NOT NULL,
  eligibility TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL,
  thesis TEXT NOT NULL,
  risk_factors JSONB NOT NULL DEFAULT '[]'::jsonb,
  disclosures TEXT NOT NULL,
  application_process TEXT NOT NULL,
  document_titles JSONB NOT NULL DEFAULT '[]'::jsonb,
  requires_kyc_approved BOOLEAN NOT NULL DEFAULT TRUE,
  requires_nda BOOLEAN DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Registered Investors
CREATE TABLE IF NOT EXISTS public.investors (
  uid TEXT PRIMARY KEY,
  investor_id TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile TEXT NOT NULL DEFAULT '',
  investor_type TEXT NOT NULL,
  kyc_status TEXT NOT NULL DEFAULT 'Not Started',
  account_status TEXT NOT NULL DEFAULT 'Active',
  profile_completion INTEGER NOT NULL DEFAULT 0,
  last_login TEXT NOT NULL DEFAULT '',
  relationship_manager TEXT NOT NULL DEFAULT '',
  cash_balance_npr NUMERIC(16, 2) NOT NULL DEFAULT 0,
  cash_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  nationality TEXT,
  pan_number TEXT,
  residential_address TEXT,
  permanent_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Digital KYC Submissions
CREATE TABLE IF NOT EXISTS public.kyc_submissions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  investor_name TEXT NOT NULL,
  investor_type TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  dob_or_incorporation TEXT NOT NULL DEFAULT '',
  gender TEXT,
  nationality TEXT NOT NULL DEFAULT '',
  citizenship_or_reg_no TEXT NOT NULL DEFAULT '',
  passport_no TEXT,
  tax_id TEXT NOT NULL DEFAULT '',
  occupation_or_sector TEXT NOT NULL DEFAULT '',
  employer_or_directors TEXT NOT NULL DEFAULT '',
  residential_address TEXT NOT NULL DEFAULT '',
  permanent_address TEXT NOT NULL DEFAULT '',
  source_of_funds TEXT NOT NULL DEFAULT '',
  source_of_wealth TEXT NOT NULL DEFAULT '',
  investment_experience TEXT NOT NULL DEFAULT '',
  investment_objectives TEXT NOT NULL DEFAULT '',
  risk_appetite TEXT NOT NULL DEFAULT 'Balanced',
  status TEXT NOT NULL DEFAULT 'Draft',
  review_comment TEXT,
  next_review_date TEXT,
  aml_screening_state TEXT NOT NULL DEFAULT 'Pending External Provider',
  pep_flag BOOLEAN NOT NULL DEFAULT FALSE,
  documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  submitted_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_kyc_user_id ON public.kyc_submissions(user_id);

-- 5. Investment Applications & Instructions
CREATE TABLE IF NOT EXISTS public.investment_applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  investor_name TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_title TEXT NOT NULL,
  category TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  amount_npr NUMERIC(16, 2) NOT NULL,
  status TEXT NOT NULL,
  payment_channel TEXT,
  payment_reference TEXT,
  nda_accepted BOOLEAN DEFAULT FALSE,
  allotted_units INTEGER,
  remarks TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.investment_applications(user_id);

-- 6. Investor Portfolio Holdings
CREATE TABLE IF NOT EXISTS public.investor_holdings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  symbol TEXT NOT NULL,
  name TEXT NOT NULL,
  asset_class TEXT NOT NULL,
  sector TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  avg_cost_npr NUMERIC(14, 2) NOT NULL,
  current_price_npr NUMERIC(14, 2) NOT NULL,
  acquisition_date TEXT NOT NULL,
  maturity_date TEXT,
  realized_gain_npr NUMERIC(14, 2) NOT NULL DEFAULT 0,
  income_received_npr NUMERIC(14, 2) NOT NULL DEFAULT 0,
  risk_category TEXT NOT NULL DEFAULT 'Moderate',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_holdings_user_id ON public.investor_holdings(user_id);

-- 7. Immutable Double-Entry Financial Ledger
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  debit_account TEXT NOT NULL,
  credit_account TEXT NOT NULL,
  amount_npr NUMERIC(16, 2) NOT NULL,
  narration TEXT NOT NULL,
  channel TEXT NOT NULL,
  reconciled BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ledger_user_id ON public.ledger_entries(user_id);

-- 8. Research & Market Insights
CREATE TABLE IF NOT EXISTS public.research_articles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL,
  author TEXT NOT NULL,
  published_date TEXT NOT NULL,
  read_time TEXT NOT NULL,
  has_pdf_report BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Investor Support Tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  investor_name TEXT NOT NULL,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open',
  assigned_rm TEXT NOT NULL DEFAULT '',
  admin_reply TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tickets_user_id ON public.support_tickets(user_id);

-- 10. Investor Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

-- 11. Public Contact & Appointment Enquiries
CREATE TABLE IF NOT EXISTS public.public_enquiries (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL,
  appointment_requested BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_date TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Append-Only Compliance & Operations Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Nepal Regulatory License Readiness Gates
CREATE TABLE IF NOT EXISTS public.regulatory_gates (
  id TEXT PRIMARY KEY,
  activity TEXT NOT NULL,
  regulator TEXT NOT NULL,
  mode TEXT NOT NULL,
  requires_license_verification BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row-Level Security across all tables
ALTER TABLE public.cms_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investment_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investment_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investor_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regulatory_gates ENABLE ROW LEVEL SECURITY;

-- Public Read-Only Policies (Catalog, CMS, Research, Regulatory Gates)
DROP POLICY IF EXISTS "Public read cms" ON public.cms_content;
CREATE POLICY "Public read cms" ON public.cms_content
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read products" ON public.investment_products;
CREATE POLICY "Public read products" ON public.investment_products
  FOR SELECT TO anon, authenticated USING (status <> 'Unpublished');

DROP POLICY IF EXISTS "Public read research" ON public.research_articles;
CREATE POLICY "Public read research" ON public.research_articles
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read regulatory gates" ON public.regulatory_gates;
CREATE POLICY "Public read regulatory gates" ON public.regulatory_gates
  FOR SELECT TO anon, authenticated USING (true);

-- Public Contact Enquiries: visitors may submit enquiries, never read others' enquiries
DROP POLICY IF EXISTS "Public insert enquiries" ON public.public_enquiries;
CREATE POLICY "Public insert enquiries" ON public.public_enquiries
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Authenticated Investor-Owned Policies (when using Supabase Auth JWT; backend service_role bypasses RLS safely)
DROP POLICY IF EXISTS "Investor own profile" ON public.investors;
CREATE POLICY "Investor own profile" ON public.investors
  FOR ALL TO authenticated
  USING (auth.uid()::text = uid)
  WITH CHECK (auth.uid()::text = uid);

DROP POLICY IF EXISTS "Investor own kyc" ON public.kyc_submissions;
CREATE POLICY "Investor own kyc" ON public.kyc_submissions
  FOR ALL TO authenticated
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Investor own applications" ON public.investment_applications;
CREATE POLICY "Investor own applications" ON public.investment_applications
  FOR ALL TO authenticated
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Investor own holdings" ON public.investor_holdings;
CREATE POLICY "Investor own holdings" ON public.investor_holdings
  FOR SELECT TO authenticated
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Investor own ledger" ON public.ledger_entries;
CREATE POLICY "Investor own ledger" ON public.ledger_entries
  FOR SELECT TO authenticated
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Investor own tickets" ON public.support_tickets;
CREATE POLICY "Investor own tickets" ON public.support_tickets
  FOR ALL TO authenticated
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Investor own notifications" ON public.notifications;
CREATE POLICY "Investor own notifications" ON public.notifications
  FOR ALL TO authenticated
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

-- Grant schema and table privileges for Supabase API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT SELECT ON public.cms_content, public.investment_products, public.research_articles, public.regulatory_gates TO anon, authenticated;
GRANT INSERT ON public.public_enquiries TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.investors, public.kyc_submissions, public.investment_applications, public.support_tickets, public.notifications TO authenticated;
GRANT SELECT ON public.investor_holdings, public.ledger_entries TO authenticated;

