# Database Migration

Run this SQL in the Supabase dashboard → SQL Editor to enable all new features:

```sql
ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS google_reviews int,
  ADD COLUMN IF NOT EXISTS municipality text,
  ADD COLUMN IF NOT EXISTS assigned_salesman text,
  ADD COLUMN IF NOT EXISTS visit_status text CHECK (visit_status IN ('accepted','very_interested','not_interested','will_be_in_touch','contact_future')),
  ADD COLUMN IF NOT EXISTS visited_at timestamptz,
  ADD COLUMN IF NOT EXISTS visit_notes text,
  ADD COLUMN IF NOT EXISTS competitors jsonb DEFAULT '[]';

-- Seed existing prospects with realistic data
UPDATE prospects SET municipality='Montreal', google_reviews=28, assigned_salesman='Lars',
  competitors='[{"name":"Café de Flore MTL","google_reviews":312},{"name":"Bistro Saint-Denis","google_reviews":189}]'
WHERE business_name='Le Petit Bistro';

UPDATE prospects SET municipality='Quebec City', google_reviews=45, assigned_salesman='Lars',
  competitors='[{"name":"Restaurant Le Parlementaire","google_reviews":234}]'
WHERE business_name='Chez Marie';

UPDATE prospects SET municipality='Toronto', google_reviews=89, assigned_salesman='Hans',
  competitors='[{"name":"The Keg Steakhouse","google_reviews":1240},{"name":"Earls Kitchen","google_reviews":876}]'
WHERE business_name='The Maple Grill';

UPDATE prospects SET municipality='Rawdon', google_reviews=12, assigned_salesman='Hans',
  competitors='[{"name":"La Source Rawdon","google_reviews":67}]'
WHERE business_name='Rawdon Steakhouse';

UPDATE prospects SET municipality='Laval', google_reviews=34, assigned_salesman='Lars',
  competitors='[{"name":"Brasserie Wellie","google_reviews":445},{"name":"Restaurant La Forge","google_reviews":178}]'
WHERE business_name='Brasserie du Nord';
```

URL: https://supabase.com/dashboard/project/cpqqcydlwdiciumefzzk/editor
