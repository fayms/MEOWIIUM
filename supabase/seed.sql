-- ============================================================
-- IIUM Cat Map — Seed Data for IIUM Gombak Campus Checkpoints
-- Run AFTER supabase/schema.sql in Supabase SQL Editor
-- ============================================================

insert into public.checkpoints (name, zone, category, description, lat, lng, feeding_schedule, food_status, last_fed_by)
values
  ('SHAS Mosque Courtyard', 'Central Campus', 'feeding_spot', 'Shaded tiled walkway beside Sultan Haji Ahmad Shah Mosque with regular kibble bowls.', 3.25102, 101.73585, 'After Subuh (7:00 AM) & Maghrib (7:45 PM)', 'stocked', 'IIUM Cat Club'),
  ('Dar al-Hikmah Library Walkway', 'Central Campus', 'nap_spot', 'Quiet shaded benches along the main library entrance where campus cats nap between study sessions.', 3.25129, 101.73642, '8:30 AM & 6:00 PM', 'stocked', 'Sis Nurul · KIRKHS'),
  ('KICT Wakaf & Feeding Spot', 'Kulliyyah Zone', 'feeding_spot', 'Teal-roofed wakaf pavilion beside the KICT motorcycle bay. Popular hangout for KICT Oyen squad.', 3.25398, 101.72952, '8:00 AM, 1:30 PM & 6:30 PM', 'stocked', 'Bro Amir · KICT'),
  ('KOE Courtyard & Canteen', 'Kulliyyah Zone', 'feeding_spot', 'Covered corridor near Kulliyyah of Engineering cafe with water dispenser and dry kibble station.', 3.25340, 101.73240, '9:00 AM & 5:30 PM', 'low', 'Bro Haziq · KOE'),
  ('AHAS KIRKHS & HS Cafe', 'Central Campus', 'feeding_spot', 'Bustling HS Cafe terrace and shaded walkway frequented by ear-tipped regulars.', 3.25307, 101.73636, '8:00 AM, 1:00 PM & 7:00 PM', 'stocked', 'Sis Aisyah · HS'),
  ('KENMS Atrium & Walkway', 'Kulliyyah Zone', 'feeding_spot', 'Breezy covered bridge by Kulliyyah of Economics & Management Sciences with stainless water bowls.', 3.25022, 101.73795, '8:30 AM & 6:00 PM', 'needs_refill', 'KENMS Volunteers'),
  ('KAED Studio Breezeway', 'Kulliyyah Zone', 'nap_spot', 'Cool garden pockets near Architecture studios where cats keep late-night studio students company.', 3.25174, 101.73101, '9:00 AM & 8:00 PM', 'stocked', 'Sis Hana · KAED'),
  ('IIUM Cultural Centre (ICC) Plaza', 'Central Campus', 'shelter', 'Wide sheltered colonnade outside ICC — safe rain shelter with cardboard beds.', 3.25118, 101.73234, '7:30 AM & 6:30 PM', 'stocked', 'IIUM Cat Club'),
  ('Mahallah Ali Cafe & Wakaf', 'Mahallah Zone', 'feeding_spot', 'Lively student cafe corner and adjacent wakaf bench.', 3.24744, 101.73806, '8:00 AM, 2:00 PM & 9:00 PM', 'stocked', 'MRC Ali Volunteers'),
  ('Mahallah Aminah Courtyard', 'Mahallah Zone', 'care_point', 'Volunteer care station near Mahallah Aminah cafe with kitten carrier access and daily feeding log.', 3.25653, 101.73203, '7:30 AM, 1:00 PM & 7:30 PM', 'stocked', 'Sis Maryam · Aminah'),
  ('Mahallah Faruq Lakeside', 'Mahallah Zone', 'feeding_spot', 'Quiet shaded walk overlooking Mahallah Faruq lake preferred by senior cats.', 3.24810, 101.74070, '8:00 AM & 6:00 PM', 'low', 'Bro Danish · Faruq'),
  ('AIKOL Foyer & Garden', 'Kulliyyah Zone', 'shelter', 'Covered courtyard at Ahmad Ibrahim Kulliyyah of Laws.', 3.25389, 101.73639, '8:30 AM & 5:30 PM', 'stocked', 'AIKOL Cat Care');
