-- =============================================================================
-- seed_sample_data.sql
-- Idempotent pan-India local development seed data:
--   - 20 email-verified users (15 hosts, 5 seekers)
--   - 26 listings (24 ACTIVE, 1 PAUSED, 1 FILLED) across 11 Indian cities:
--     Kolkata, Bengaluru, Mumbai, Delhi NCR, Pune, Hyderabad, Chennai,
--     Jaipur, Kochi, Ahmedabad, Guwahati
--
-- Login password for all seeded accounts: SeedPass@123
--
-- Covers every filter in Discover & Matches:
--   - city / locality / lat-lng radius (2, 5, 10, 25+ km)
--   - rent range (INR 7,000 to INR 34,000)
--   - room_type (PRIVATE_ROOM, SHARED_ROOM, ENTIRE_FLAT)
--   - furnishing (FURNISHED, SEMI_FURNISHED, UNFURNISHED)
--   - gender_allowed (FEMALE, MALE, ANY)
--   - available_from (+1 to +25 days) & staggered created_at for sorting
--   - status (ACTIVE, PAUSED, FILLED)
--   - lifestyle habits & deal-breakers for match scoring
--
-- Run manually against PostgreSQL:
--   psql -h localhost -p 5432 -U postgres -d flatmate -v ON_ERROR_STOP=1 \
--     -f backend/src/main/resources/db/seed/seed_sample_data.sql
-- =============================================================================

BEGIN;

-- 1. Users (15 hosts + 5 seekers, all email-verified)
INSERT INTO users (
    id, email, password_hash, role, status, email_verified, domain_verified,
    looking_for,
    seeker_city, seeker_latitude, seeker_longitude, seeker_radius_km, seeker_location_configured,
    host_city, host_latitude, host_longitude, host_location_configured,
    last_active_at
)
VALUES
    -- Hosts: East (Kolkata)
    (
        '00000000-0000-4000-8000-000000000001',
        'ananya.sen@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Kolkata', 22.49880, 88.37160, TRUE,
        NOW() - INTERVAL '1 hour'
    ),
    (
        '00000000-0000-4000-8000-000000000002',
        'arjun.chatterjee@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Kolkata', 22.57350, 88.43310, TRUE,
        NOW() - INTERVAL '2 hours'
    ),
    -- Hosts: South (Bengaluru)
    (
        '00000000-0000-4000-8000-000000000003',
        'kavya.nair@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Bengaluru', 12.93520, 77.62450, TRUE,
        NOW() - INTERVAL '3 hours'
    ),
    (
        '00000000-0000-4000-8000-000000000004',
        'rohan.kulkarni@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Bengaluru', 12.97840, 77.64080, TRUE,
        NOW() - INTERVAL '4 hours'
    ),
    -- Hosts: West (Mumbai)
    (
        '00000000-0000-4000-8000-000000000005',
        'aisha.khan@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Mumbai', 19.05960, 72.82950, TRUE,
        NOW() - INTERVAL '5 hours'
    ),
    (
        '00000000-0000-4000-8000-000000000006',
        'kabir.malhotra@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Mumbai', 19.11970, 72.90510, TRUE,
        NOW() - INTERVAL '6 hours'
    ),
    -- Hosts: North (Delhi NCR)
    (
        '00000000-0000-4000-8000-000000000007',
        'meera.kapoor@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Delhi NCR', 28.54940, 77.20010, TRUE,
        NOW() - INTERVAL '7 hours'
    ),
    (
        '00000000-0000-4000-8000-000000000008',
        'devansh.sharma@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Delhi NCR', 28.49460, 77.08950, TRUE,
        NOW() - INTERVAL '8 hours'
    ),
    -- Hosts: West (Pune)
    (
        '00000000-0000-4000-8000-000000000009',
        'tanvi.deshmukh@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Pune', 18.53620, 73.89400, TRUE,
        NOW() - INTERVAL '9 hours'
    ),
    -- Hosts: South (Hyderabad)
    (
        '00000000-0000-4000-8000-000000000010',
        'vikram.reddy@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Hyderabad', 17.44010, 78.34890, TRUE,
        NOW() - INTERVAL '10 hours'
    ),
    -- Hosts: South (Chennai)
    (
        '00000000-0000-4000-8000-000000000011',
        'divya.subramanian@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Chennai', 13.00120, 80.25650, TRUE,
        NOW() - INTERVAL '11 hours'
    ),
    -- Hosts: North-West (Jaipur)
    (
        '00000000-0000-4000-8000-000000000012',
        'nikhil.jain@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Jaipur', 26.85490, 75.82430, TRUE,
        NOW() - INTERVAL '12 hours'
    ),
    -- Hosts: South (Kochi)
    (
        '00000000-0000-4000-8000-000000000013',
        'sneha.menon@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Kochi', 10.01590, 76.34190, TRUE,
        NOW() - INTERVAL '13 hours'
    ),
    -- Hosts: West (Ahmedabad)
    (
        '00000000-0000-4000-8000-000000000014',
        'harsh.patel@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Ahmedabad', 23.01200, 72.51080, TRUE,
        NOW() - INTERVAL '14 hours'
    ),
    -- Hosts: North-East (Guwahati)
    (
        '00000000-0000-4000-8000-000000000015',
        'ritu.borah@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Guwahati', 26.12770, 91.80070, TRUE,
        NOW() - INTERVAL '15 hours'
    ),
    -- Seeded Seekers across India
    (
        '00000000-0000-4000-8000-000000000016',
        'ishita.ghosh@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'NEED_ROOM',
        'Kolkata', 22.50150, 88.37000, 5, TRUE,
        NULL, NULL, NULL, FALSE,
        NOW() - INTERVAL '30 minutes'
    ),
    (
        '00000000-0000-4000-8000-000000000017',
        'siddharth.verma@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'NEED_ROOM',
        'Bengaluru', 12.93520, 77.62450, 10, TRUE,
        NULL, NULL, NULL, FALSE,
        NOW() - INTERVAL '40 minutes'
    ),
    (
        '00000000-0000-4000-8000-000000000018',
        'neha.kulkarni@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'NEED_ROOM',
        'Mumbai', 19.05960, 72.82950, 10, TRUE,
        NULL, NULL, NULL, FALSE,
        NOW() - INTERVAL '50 minutes'
    ),
    (
        '00000000-0000-4000-8000-000000000019',
        'aarav.mehta@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'NEED_ROOM',
        'Delhi NCR', 28.54940, 77.20010, 25, TRUE,
        NULL, NULL, NULL, FALSE,
        NOW() - INTERVAL '60 minutes'
    ),
    (
        '00000000-0000-4000-8000-000000000020',
        'pooja.iyer@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'NEED_ROOM',
        'Pune', 18.53620, 73.89400, 10, TRUE,
        NULL, NULL, NULL, FALSE,
        NOW() - INTERVAL '70 minutes'
    )
ON CONFLICT (id) DO NOTHING;

-- 2. Profiles
INSERT INTO profiles (
    user_id, name, age, gender, city, occupation, organization, bio,
    work_label, work_lat, work_lng
)
VALUES
    (
        '00000000-0000-4000-8000-000000000001',
        'Ananya Sen', 23, 'FEMALE', 'Kolkata', 'STUDENT', 'Jadavpur University',
        'Final-year CS student who enjoys cooking on weekends, indie playlists on headphones, and keeping common spaces tidy.',
        'Jadavpur University', 22.49890, 88.37140
    ),
    (
        '00000000-0000-4000-8000-000000000002',
        'Arjun Chatterjee', 27, 'MALE', 'Kolkata', 'WORKING', 'Capgemini',
        'Easy-going backend engineer commuting to Salt Lake Sector V. Likes football on weekends and clean shared areas.',
        'Salt Lake Sector V', 22.57350, 88.43310
    ),
    (
        '00000000-0000-4000-8000-000000000003',
        'Kavya Nair', 26, 'FEMALE', 'Bengaluru', 'WORKING', 'Flipkart',
        'Data analyst in Koramangala 4th Block. Vegetarian, loves morning yoga, clean kitchen, and weekend treks.',
        'Embassy TechVillage', 12.93140, 77.69470
    ),
    (
        '00000000-0000-4000-8000-000000000004',
        'Rohan Kulkarni', 28, 'MALE', 'Bengaluru', 'WORKING', 'Atlassian',
        'Product designer working from home in Indiranagar. Big into music, cooking pasta, and keeping a relaxed social flat.',
        'Indiranagar 100ft Rd', 12.97840, 77.64080
    ),
    (
        '00000000-0000-4000-8000-000000000005',
        'Aisha Khan', 27, 'FEMALE', 'Mumbai', 'WORKING', 'Nykaa',
        'Brand strategist in Bandra West. Enjoys morning runs at Carter Road, iced coffee, and a well-kept apartment.',
        'Lower Parel', 18.99770, 72.83760
    ),
    (
        '00000000-0000-4000-8000-000000000006',
        'Kabir Malhotra', 29, 'MALE', 'Mumbai', 'WORKING', 'Morgan Stanley',
        'Finance analyst based near Powai. Respects quiet weekday routines and loves hosting occasional dinner nights.',
        'Hiranandani Business Park', 19.11970, 72.90510
    ),
    (
        '00000000-0000-4000-8000-000000000007',
        'Meera Kapoor', 24, 'FEMALE', 'Delhi NCR', 'WORKING', 'Zomato',
        'UX researcher in Hauz Khas. Neat, friendly, and always happy to share filter coffee or explore Deer Park.',
        'CyberHub, Gurugram', 28.49500, 77.08950
    ),
    (
        '00000000-0000-4000-8000-000000000008',
        'Devansh Sharma', 26, 'MALE', 'Delhi NCR', 'WORKING', 'MakeMyTrip',
        'Engineer splitting time between Gurugram office and remote days. Chill roommate who appreciates honesty and cleanliness.',
        'DLF Cyber City', 28.49460, 77.08950
    ),
    (
        '00000000-0000-4000-8000-000000000009',
        'Tanvi Deshmukh', 25, 'FEMALE', 'Pune', 'WORKING', 'Barclays',
        'Business analyst in Koregaon Park. Early riser, loves cycling, baking, and keeping the flat calm and clutter-free.',
        'Kharadi EON IT Park', 18.55150, 73.95100
    ),
    (
        '00000000-0000-4000-8000-000000000010',
        'Vikram Reddy', 27, 'MALE', 'Hyderabad', 'WORKING', 'Microsoft',
        'Software engineer in Gachibowli. Organized, plays badminton thrice a week, and enjoys calm evenings after work.',
        'Microsoft Campus, Gachibowli', 17.43190, 78.34220
    ),
    (
        '00000000-0000-4000-8000-000000000011',
        'Divya Subramanian', 26, 'FEMALE', 'Chennai', 'WORKING', 'Freshworks',
        'Product manager living in Adyar. Carnatic music fan, early sleeper, strictly vegetarian kitchen.',
        'Global Infocity, Perungudi', 12.96750, 80.24490
    ),
    (
        '00000000-0000-4000-8000-000000000012',
        'Nikhil Jain', 24, 'MALE', 'Jaipur', 'WORKING', 'Razorpay',
        'Remote developer based in Malviya Nagar. Quiet during work calls, loves evening chai and weekend road trips.',
        'Malviya Nagar, Jaipur', 26.85490, 75.82430
    ),
    (
        '00000000-0000-4000-8000-000000000013',
        'Sneha Menon', 25, 'FEMALE', 'Kochi', 'WORKING', 'Ernst & Young',
        'Consultant working out of Infopark Kakkanad. Friendly, clean, and enjoys reading and weekend trips to Fort Kochi.',
        'Infopark Kochi', 10.01050, 76.36160
    ),
    (
        '00000000-0000-4000-8000-000000000014',
        'Harsh Patel', 26, 'MALE', 'Ahmedabad', 'WORKING', 'Adani Digital',
        'Data engineer near Prahlad Nagar. Strictly non-smoking, tidy, vegetarian flat vibe.',
        'SG Highway, Ahmedabad', 23.02580, 72.50760
    ),
    (
        '00000000-0000-4000-8000-000000000015',
        'Ritu Borah', 24, 'FEMALE', 'Guwahati', 'INTERN', 'TechVariable',
        'Grad researcher and startup intern in Beltola. Calm, respectful of personal space, and loves plants.',
        'GS Road, Guwahati', 26.14450, 91.78980
    ),
    (
        '00000000-0000-4000-8000-000000000016',
        'Ishita Ghosh', 22, 'FEMALE', 'Kolkata', 'STUDENT', 'Jadavpur University',
        'Master''s student looking for a calm, clean room within walking distance of Jadavpur University.',
        'Jadavpur University', 22.49890, 88.37140
    ),
    (
        '00000000-0000-4000-8000-000000000017',
        'Siddharth Verma', 25, 'MALE', 'Bengaluru', 'WORKING', 'Infosys',
        'Recently moved to Bengaluru. Looking for a furnished private room around Koramangala or Indiranagar.',
        'Koramangala', 12.93520, 77.62450
    ),
    (
        '00000000-0000-4000-8000-000000000018',
        'Neha Kulkarni', 26, 'FEMALE', 'Mumbai', 'WORKING', 'HDFC Life',
        'Actuary looking for a bright, safe flatshare in Bandra or Andheri with an easy commute.',
        'BKC, Mumbai', 19.06530, 72.86870
    ),
    (
        '00000000-0000-4000-8000-000000000019',
        'Aarav Mehta', 25, 'MALE', 'Delhi NCR', 'WORKING', 'Adobe',
        'Software engineer open to South Delhi, Gurugram, or Noida as long as there is fast Wi-Fi and metro access.',
        'Noida Sector 132', 28.51270, 77.37650
    ),
    (
        '00000000-0000-4000-8000-000000000020',
        'Pooja Iyer', 24, 'FEMALE', 'Pune', 'WORKING', 'Infosys BPM',
        'Looking for a clean, welcoming flat in Koregaon Park or Baner with friendly working flatmates.',
        'Magarpatta City', 18.51580, 73.92720
    )
ON CONFLICT (user_id) DO NOTHING;

-- 3. Preferences (varied sleep, cleanliness, noise, diet, smoking, drinking, guests, work mode, deal-breakers)
INSERT INTO preferences (
    user_id, looking_for, sleep_schedule, cleanliness, noise_level,
    diet, smoking, drinking, guests, work_mode,
    budget_min, budget_max, gender_preference, move_in_date, deal_breakers
)
VALUES
    ('00000000-0000-4000-8000-000000000001', 'HAVE_ROOM', 'NORMAL',     3, 3, 'NON_VEG',       'NO',         'NO',         'SOMETIMES', 'HYBRID', 11000, 20000, 'FEMALE',      CURRENT_DATE + 7,  ARRAY['smoking']::text[]),
    ('00000000-0000-4000-8000-000000000002', 'HAVE_ROOM', 'NORMAL',     3, 3, 'NON_VEG',       'NO',         'OCCASIONAL', 'SOMETIMES', 'HYBRID', 10000, 18000, 'MALE',        CURRENT_DATE + 5,  ARRAY[]::text[]),
    ('00000000-0000-4000-8000-000000000003', 'HAVE_ROOM', 'NORMAL',     4, 2, 'VEG',           'NO',         'NO',         'SOMETIMES', 'HYBRID', 14000, 22000, 'FEMALE',      CURRENT_DATE + 7,  ARRAY['cleanliness', 'smoking']::text[]),
    ('00000000-0000-4000-8000-000000000004', 'HAVE_ROOM', 'NIGHT_OWL',  3, 4, 'NON_VEG',       'OCCASIONAL', 'OCCASIONAL', 'OFTEN',     'WFH',    10000, 25000, 'ANY',         CURRENT_DATE + 15, ARRAY[]::text[]),
    ('00000000-0000-4000-8000-000000000005', 'HAVE_ROOM', 'NORMAL',     4, 3, 'EGG',           'NO',         'OCCASIONAL', 'SOMETIMES', 'HYBRID', 24000, 36000, 'ANY',         CURRENT_DATE + 10, ARRAY['smoking']::text[]),
    ('00000000-0000-4000-8000-000000000006', 'HAVE_ROOM', 'EARLY_BIRD', 5, 1, 'NON_VEG',       'NO',         'NO',         'NEVER',     'OFFICE', 25000, 35000, 'ANY',         CURRENT_DATE + 18, ARRAY['noiseLevel', 'cleanliness']::text[]),
    ('00000000-0000-4000-8000-000000000007', 'HAVE_ROOM', 'NORMAL',     4, 2, 'NO_PREFERENCE', 'NO',         'OCCASIONAL', 'SOMETIMES', 'HYBRID', 18000, 25000, 'FEMALE',      CURRENT_DATE + 5,  ARRAY['smoking']::text[]),
    ('00000000-0000-4000-8000-000000000008', 'HAVE_ROOM', 'NIGHT_OWL',  2, 4, 'NON_VEG',       'OCCASIONAL', 'YES',        'OFTEN',     'WFH',    8000,  20000, 'ANY',         CURRENT_DATE + 1,  ARRAY[]::text[]),
    ('00000000-0000-4000-8000-000000000009', 'HAVE_ROOM', 'EARLY_BIRD', 4, 2, 'VEG',           'NO',         'NO',         'NEVER',     'HYBRID', 8000,  18000, 'SAME_GENDER', CURRENT_DATE + 6,  ARRAY['smoking', 'drinking']::text[]),
    ('00000000-0000-4000-8000-000000000010', 'HAVE_ROOM', 'NORMAL',     3, 2, 'NON_VEG',       'NO',         'OCCASIONAL', 'SOMETIMES', 'OFFICE', 14000, 25000, 'ANY',         CURRENT_DATE + 3,  ARRAY[]::text[]),
    ('00000000-0000-4000-8000-000000000011', 'HAVE_ROOM', 'EARLY_BIRD', 5, 1, 'VEG',           'NO',         'NO',         'NEVER',     'HYBRID', 7000,  15000, 'FEMALE',      CURRENT_DATE + 8,  ARRAY['diet', 'smoking']::text[]),
    ('00000000-0000-4000-8000-000000000012', 'HAVE_ROOM', 'NORMAL',     3, 3, 'VEG',           'NO',         'NO',         'SOMETIMES', 'WFH',    8000,  14000, 'ANY',         CURRENT_DATE + 1,  ARRAY['smoking']::text[]),
    ('00000000-0000-4000-8000-000000000013', 'HAVE_ROOM', 'NORMAL',     4, 2, 'NON_VEG',       'NO',         'NO',         'SOMETIMES', 'OFFICE', 9000,  13000, 'FEMALE',      CURRENT_DATE + 4,  ARRAY[]::text[]),
    ('00000000-0000-4000-8000-000000000014', 'HAVE_ROOM', 'EARLY_BIRD', 4, 2, 'VEG',           'NO',         'NO',         'NEVER',     'OFFICE', 8000,  12000, 'MALE',        CURRENT_DATE + 6,  ARRAY['smoking', 'drinking']::text[]),
    ('00000000-0000-4000-8000-000000000015', 'HAVE_ROOM', 'NORMAL',     3, 2, 'NO_PREFERENCE', 'NO',         'NO',         'SOMETIMES', 'HYBRID', 6000,  10000, 'ANY',         CURRENT_DATE + 3,  ARRAY[]::text[]),
    -- Seekers
    ('00000000-0000-4000-8000-000000000016', 'NEED_ROOM', 'EARLY_BIRD', 4, 2, 'VEG',           'NO',         'NO',         'NEVER',     'OFFICE', 9000,  18000, 'FEMALE',      CURRENT_DATE + 7,  ARRAY['smoking', 'cleanliness']::text[]),
    ('00000000-0000-4000-8000-000000000017', 'NEED_ROOM', 'NORMAL',     3, 3, 'NON_VEG',       'NO',         'OCCASIONAL', 'SOMETIMES', 'HYBRID', 12000, 24000, 'ANY',         CURRENT_DATE + 10, ARRAY[]::text[]),
    ('00000000-0000-4000-8000-000000000018', 'NEED_ROOM', 'NORMAL',     4, 2, 'EGG',           'NO',         'OCCASIONAL', 'SOMETIMES', 'HYBRID', 22000, 36000, 'FEMALE',      CURRENT_DATE + 5,  ARRAY['smoking']::text[]),
    ('00000000-0000-4000-8000-000000000019', 'NEED_ROOM', 'NORMAL',     3, 3, 'NO_PREFERENCE', 'NO',         'OCCASIONAL', 'SOMETIMES', 'WFH',    9000,  22000, 'ANY',         CURRENT_DATE + 3,  ARRAY[]::text[]),
    ('00000000-0000-4000-8000-000000000020', 'NEED_ROOM', 'EARLY_BIRD', 4, 2, 'VEG',           'NO',         'NO',         'SOMETIMES', 'HYBRID', 8000,  18000, 'FEMALE',      CURRENT_DATE + 7,  ARRAY['smoking']::text[])
ON CONFLICT (user_id) DO NOTHING;

-- 4. Listings (26 total: 24 ACTIVE, 1 PAUSED, 1 FILLED across 11 Indian cities)
INSERT INTO listings (
    id, owner_id, title, description, city, locality, address_hint,
    lat, lng, rent_per_person, deposit, room_type, furnishing, gender_allowed,
    current_flatmates, spots_available, amenities, available_from, status,
    created_at, updated_at
)
VALUES
    -- KOLKATA (3 active)
    (
        '10000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-000000000001',
        'Sunlit private room 5 mins from JU Gate 4',
        'Bright corner bedroom with attached balcony in a quiet 2BHK on Raja SC Mullick Road. Ideal for a student or young professional.',
        'Kolkata', 'Jadavpur', 'Near JU Gate 4 & 8B Bus Stand',
        22.49880, 88.37160, 13500, 27000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Washing Machine', 'Modular Kitchen', 'Balcony', 'Gated Security']::text[],
        CURRENT_DATE + 7, 'ACTIVE',
        NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'
    ),
    (
        '10000000-0000-4000-8000-000000000002',
        '00000000-0000-4000-8000-000000000001',
        'Cozy balcony room in leafy Ballygunge flat',
        'Fully furnished private room in a charming 2BHK with sunny living area and fast fiber internet. Great for hybrid workers.',
        'Kolkata', 'Ballygunge', 'Close to Gariahat Crossing',
        22.52760, 88.36390, 18500, 37000, 'PRIVATE_ROOM', 'FURNISHED', 'ANY',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Modular Kitchen', 'Balcony', 'Elevator / Lift', 'Cook & Maid Available']::text[],
        CURRENT_DATE + 10, 'ACTIVE',
        NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days'
    ),
    (
        '10000000-0000-4000-8000-000000000003',
        '00000000-0000-4000-8000-000000000002',
        'Quiet room in gated society near Sector V',
        'Well-lit private room with quick access to IT parks, Sector V Metro, and food courts.',
        'Kolkata', 'Salt Lake Sector V', 'Near College More & Sector V Metro',
        22.57350, 88.43310, 14000, 28000, 'PRIVATE_ROOM', 'SEMI_FURNISHED', 'MALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Gated Security', 'Elevator / Lift', 'Power Backup', 'Bike Parking']::text[],
        CURRENT_DATE + 5, 'ACTIVE',
        NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days'
    ),

    -- BENGALURU (4 active: Koramangala, HSR Layout, Indiranagar, Whitefield)
    (
        '10000000-0000-4000-8000-000000000004',
        '00000000-0000-4000-8000-000000000003',
        'Airy private room in Koramangala 4th Block',
        'Sun-drenched room with attached washroom on a quiet residential street off 80 Feet Road. Cook and maid already set up.',
        'Bengaluru', 'Koramangala', '4th Block, near Sony Signal',
        12.93520, 77.62450, 19500, 60000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Attached Washroom', 'Washing Machine', 'Cook & Maid Available', 'Modular Kitchen', 'Power Backup']::text[],
        CURRENT_DATE + 7, 'ACTIVE',
        NOW() - INTERVAL '4 days', NOW() - INTERVAL '4 days'
    ),
    (
        '10000000-0000-4000-8000-000000000005',
        '00000000-0000-4000-8000-000000000003',
        'Spacious shared room in HSR Layout Sector 2',
        'Twin-sharing room with separate wardrobes and study tables in a clean 3BHK close to BDA Complex and gyms.',
        'Bengaluru', 'HSR Layout', 'Sector 2, near 27th Main Road',
        12.91210, 77.64460, 14500, 40000, 'SHARED_ROOM', 'SEMI_FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Washing Machine', 'Power Backup', 'Bike Parking', 'Gated Security']::text[],
        CURRENT_DATE + 2, 'ACTIVE',
        NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days'
    ),
    (
        '10000000-0000-4000-8000-000000000006',
        '00000000-0000-4000-8000-000000000004',
        'Creative 3BHK room off 100ft Road Indiranagar',
        'Plant-filled flat steps away from cafes and CMH Metro. Pet friendly flatmates welcome.',
        'Bengaluru', 'Indiranagar', 'Off 100 Feet Road, near CMH Metro',
        12.97840, 77.64080, 22000, 66000, 'PRIVATE_ROOM', 'FURNISHED', 'ANY',
        2, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Washing Machine', 'Balcony', 'Pet Friendly', 'Car Parking']::text[],
        CURRENT_DATE + 15, 'ACTIVE',
        NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days'
    ),
    (
        '10000000-0000-4000-8000-000000000007',
        '00000000-0000-4000-8000-000000000004',
        'Affordable shared room near ITPL Whitefield',
        'Simple unfurnished twin room inside a gated apartment complex with pool and gym access.',
        'Bengaluru', 'Whitefield', 'Near ITPL Main Gate & Kadugodi Metro',
        12.98500, 77.73660, 11000, 30000, 'SHARED_ROOM', 'UNFURNISHED', 'MALE',
        1, 2,
        ARRAY['Gym & Fitness', 'Gated Security', 'Elevator / Lift', 'Power Backup', 'Bike Parking']::text[],
        CURRENT_DATE + 25, 'ACTIVE',
        NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days'
    ),

    -- MUMBAI (3 active: Bandra West, Andheri West, Powai)
    (
        '10000000-0000-4000-8000-000000000008',
        '00000000-0000-4000-8000-000000000005',
        'Sea-breeze private room in Bandra West',
        'Tastefully furnished bedroom off Pali Hill Road with AC, Wi-Fi, and easy access to Carter Road.',
        'Mumbai', 'Bandra West', 'Near Pali Naka & Carter Road',
        19.05960, 72.82950, 34000, 100000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Attached Washroom', 'Washing Machine', 'Cook & Maid Available', 'Elevator / Lift']::text[],
        CURRENT_DATE + 10, 'ACTIVE',
        NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days'
    ),
    (
        '10000000-0000-4000-8000-000000000009',
        '00000000-0000-4000-8000-000000000005',
        'Sunny bedroom near Versova Metro, Andheri West',
        'Semi-furnished private room in a quiet lane 5 minutes from Versova Metro station and cafes.',
        'Mumbai', 'Andheri West', 'Near Versova Metro & Four Bungalows',
        19.13100, 72.82400, 26000, 75000, 'PRIVATE_ROOM', 'SEMI_FURNISHED', 'ANY',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Washing Machine', 'Modular Kitchen', 'Gated Security']::text[],
        CURRENT_DATE + 4, 'ACTIVE',
        NOW() - INTERVAL '9 days', NOW() - INTERVAL '9 days'
    ),
    (
        '10000000-0000-4000-8000-000000000010',
        '00000000-0000-4000-8000-000000000006',
        'Lake-view 2BHK in Hiranandani Powai',
        'Entire furnished 2BHK available for two working professionals. Full power backup, gym, and green walking tracks.',
        'Mumbai', 'Powai', 'Hiranandani Gardens, near Galleria',
        19.11970, 72.90510, 28500, 85000, 'ENTIRE_FLAT', 'FURNISHED', 'ANY',
        0, 2,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Gym & Fitness', 'Gated Security', 'Car Parking', 'Elevator / Lift', 'Balcony']::text[],
        CURRENT_DATE + 18, 'ACTIVE',
        NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days'
    ),

    -- DELHI NCR (3 active: Hauz Khas, Gurugram DLF Phase 3, Noida Sector 62)
    (
        '10000000-0000-4000-8000-000000000011',
        '00000000-0000-4000-8000-000000000007',
        'Calm sunlit room near Hauz Khas Metro',
        'Furnished private bedroom overlooking a neighbourhood park in South Delhi. Walkable to Yellow & Magenta Line metro.',
        'Delhi NCR', 'Hauz Khas', 'Near Hauz Khas Enclave & Deer Park',
        28.54940, 77.20010, 21000, 42000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Attached Washroom', 'Balcony', 'Washing Machine', 'Cook & Maid Available']::text[],
        CURRENT_DATE + 5, 'ACTIVE',
        NOW() - INTERVAL '11 days', NOW() - INTERVAL '11 days'
    ),
    (
        '10000000-0000-4000-8000-000000000012',
        '00000000-0000-4000-8000-000000000008',
        'Modern room in DLF Phase 3 near CyberHub',
        'Private bedroom in a well-maintained builder floor minutes away from Rapid Metro and CyberHub.',
        'Delhi NCR', 'Gurugram DLF Phase 3', 'Near Moulsari Avenue Rapid Metro',
        28.49460, 77.08950, 17500, 35000, 'PRIVATE_ROOM', 'SEMI_FURNISHED', 'MALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Power Backup', 'Gated Security', 'Car Parking']::text[],
        CURRENT_DATE + 12, 'ACTIVE',
        NOW() - INTERVAL '12 days', NOW() - INTERVAL '12 days'
    ),
    (
        '10000000-0000-4000-8000-000000000013',
        '00000000-0000-4000-8000-000000000008',
        'Budget twin share in Noida Sector 62',
        'Basic unfurnished shared room in a safe residential society right next to Sector 62 Electronic City Metro.',
        'Delhi NCR', 'Noida Sector 62', 'Near Electronic City Metro Station',
        28.62790, 77.36490, 9500, 19000, 'SHARED_ROOM', 'UNFURNISHED', 'ANY',
        1, 2,
        ARRAY['Power Backup', 'Gated Security', 'Elevator / Lift', 'Bike Parking']::text[],
        CURRENT_DATE + 1, 'ACTIVE',
        NOW() - INTERVAL '13 days', NOW() - INTERVAL '13 days'
    ),

    -- PUNE (2 active + 1 PAUSED)
    (
        '10000000-0000-4000-8000-000000000014',
        '00000000-0000-4000-8000-000000000009',
        'Tree-lined private room in Koregaon Park',
        'Fully furnished spacious room in Lane 6 with big windows, serene balcony, and fast Wi-Fi.',
        'Pune', 'Koregaon Park', 'Lane 6, near Osho Garden',
        18.53620, 73.89400, 16500, 40000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Balcony', 'Washing Machine', 'Modular Kitchen', 'Gated Security']::text[],
        CURRENT_DATE + 6, 'ACTIVE',
        NOW() - INTERVAL '14 days', NOW() - INTERVAL '14 days'
    ),
    (
        '10000000-0000-4000-8000-000000000015',
        '00000000-0000-4000-8000-000000000009',
        'Quiet 2BHK bedroom in Baner High Street',
        'Semi-furnished private bedroom in a peaceful society near Balewadi High Street cafes.',
        'Pune', 'Baner', 'Off Balewadi High Street',
        18.55900, 73.78680, 12000, 28000, 'PRIVATE_ROOM', 'SEMI_FURNISHED', 'ANY',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Gym & Fitness', 'Power Backup', 'Elevator / Lift', 'Bike Parking']::text[],
        CURRENT_DATE + 20, 'ACTIVE',
        NOW() - INTERVAL '15 days', NOW() - INTERVAL '15 days'
    ),
    (
        '10000000-0000-4000-8000-000000000016',
        '00000000-0000-4000-8000-000000000009',
        'Paused shared room in Hinjewadi Phase 2',
        'Currently paused sample listing to verify inactive listings are excluded from public discovery.',
        'Pune', 'Hinjewadi', 'Phase 2, near Rajiv Gandhi Infotech Park',
        18.59130, 73.73890, 8000, 16000, 'SHARED_ROOM', 'UNFURNISHED', 'FEMALE',
        1, 1,
        ARRAY['Power Backup', 'Gated Security']::text[],
        CURRENT_DATE + 10, 'PAUSED',
        NOW() - INTERVAL '16 days', NOW() - INTERVAL '16 days'
    ),

    -- HYDERABAD (2 active + 1 FILLED)
    (
        '10000000-0000-4000-8000-000000000017',
        '00000000-0000-4000-8000-000000000010',
        'Corner room in gated enclave, Gachibowli',
        'Furnished AC room 10 mins from Financial District and Microsoft campus. Gym and swimming pool included.',
        'Hyderabad', 'Gachibowli', 'Near ISB Road & Financial District',
        17.44010, 78.34890, 15000, 30000, 'PRIVATE_ROOM', 'FURNISHED', 'MALE',
        2, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Attached Washroom', 'Gym & Fitness', 'Gated Security', 'Power Backup', 'Car Parking']::text[],
        CURRENT_DATE + 3, 'ACTIVE',
        NOW() - INTERVAL '17 days', NOW() - INTERVAL '17 days'
    ),
    (
        '10000000-0000-4000-8000-000000000018',
        '00000000-0000-4000-8000-000000000010',
        'Modern 2BHK entire flat in Madhapur',
        'Semi-furnished entire 2BHK walkable to Durgam Cheruvu Metro and Mindspace IT Park.',
        'Hyderabad', 'Madhapur', 'Near Durgam Cheruvu Metro',
        17.44830, 78.39150, 23000, 46000, 'ENTIRE_FLAT', 'SEMI_FURNISHED', 'ANY',
        0, 2,
        ARRAY['High-Speed Wi-Fi', 'Elevator / Lift', 'Balcony', 'Gated Security', 'Car Parking', 'Power Backup']::text[],
        CURRENT_DATE + 14, 'ACTIVE',
        NOW() - INTERVAL '18 days', NOW() - INTERVAL '18 days'
    ),
    (
        '10000000-0000-4000-8000-000000000019',
        '00000000-0000-4000-8000-000000000010',
        'Filled sunlit room in Jubilee Hills',
        'Already filled sample listing to verify filled listings are hidden from search and matches.',
        'Hyderabad', 'Jubilee Hills', 'Road No. 36',
        17.43110, 78.40710, 18000, 36000, 'PRIVATE_ROOM', 'FURNISHED', 'ANY',
        2, 0,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Balcony']::text[],
        CURRENT_DATE + 5, 'FILLED',
        NOW() - INTERVAL '19 days', NOW() - INTERVAL '19 days'
    ),

    -- CHENNAI (2 active)
    (
        '10000000-0000-4000-8000-000000000020',
        '00000000-0000-4000-8000-000000000011',
        'Breezy room near Adyar & Besant Nagar Beach',
        'Semi-furnished private bedroom in a peaceful vegetarian flat 10 mins from Elliot''s Beach.',
        'Chennai', 'Adyar', 'Near Sardar Patel Road & IIT Madras Gate',
        13.00120, 80.25650, 13000, 35000, 'PRIVATE_ROOM', 'SEMI_FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Washing Machine', 'Modular Kitchen', 'Bike Parking']::text[],
        CURRENT_DATE + 8, 'ACTIVE',
        NOW() - INTERVAL '20 days', NOW() - INTERVAL '20 days'
    ),
    (
        '10000000-0000-4000-8000-000000000021',
        '00000000-0000-4000-8000-000000000011',
        'Budget twin room in Velachery',
        'Simple unfurnished shared room near Velachery MRTS and Phoenix Marketcity.',
        'Chennai', 'Velachery', 'Near Vijayanagar Bus Terminus',
        12.97560, 80.22090, 7500, 20000, 'SHARED_ROOM', 'UNFURNISHED', 'FEMALE',
        1, 2,
        ARRAY['Power Backup', 'Bike Parking', 'Gated Security']::text[],
        CURRENT_DATE + 2, 'ACTIVE',
        NOW() - INTERVAL '21 days', NOW() - INTERVAL '21 days'
    ),

    -- JAIPUR (2 active)
    (
        '10000000-0000-4000-8000-000000000022',
        '00000000-0000-4000-8000-000000000012',
        'Bright AC room in Malviya Nagar near WTP',
        'Clean furnished private room with high-speed Wi-Fi and rooftop terrace access.',
        'Jaipur', 'Malviya Nagar', 'Near World Trade Park & Gaurav Tower',
        26.85490, 75.82430, 8500, 17000, 'PRIVATE_ROOM', 'FURNISHED', 'MALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Balcony', 'Power Backup', 'Bike Parking']::text[],
        CURRENT_DATE + 1, 'ACTIVE',
        NOW() - INTERVAL '22 days', NOW() - INTERVAL '22 days'
    ),
    (
        '10000000-0000-4000-8000-000000000023',
        '00000000-0000-4000-8000-000000000012',
        'Entire 2BHK in Vaishali Nagar',
        'Semi-furnished spacious flat in a calm residential colony with car parking and wide balconies.',
        'Jaipur', 'Vaishali Nagar', 'Near Amrapali Circle',
        26.91240, 75.74380, 12500, 25000, 'ENTIRE_FLAT', 'SEMI_FURNISHED', 'ANY',
        0, 2,
        ARRAY['High-Speed Wi-Fi', 'Balcony', 'Car Parking', 'Power Backup', 'Pet Friendly']::text[],
        CURRENT_DATE + 9, 'ACTIVE',
        NOW() - INTERVAL '23 days', NOW() - INTERVAL '23 days'
    ),

    -- KOCHI (1 active)
    (
        '10000000-0000-4000-8000-000000000024',
        '00000000-0000-4000-8000-000000000013',
        'Green-view room in Kakkanad near Infopark',
        'Furnished private bedroom in a quiet apartment complex 10 mins from Infopark Kochi.',
        'Kochi', 'Kakkanad', 'Near Infopark Express Highway',
        10.01590, 76.34190, 10500, 25000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Washing Machine', 'Balcony', 'Gated Security', 'Elevator / Lift', 'Bike Parking']::text[],
        CURRENT_DATE + 4, 'ACTIVE',
        NOW() - INTERVAL '24 days', NOW() - INTERVAL '24 days'
    ),

    -- AHMEDABAD (1 active)
    (
        '10000000-0000-4000-8000-000000000025',
        '00000000-0000-4000-8000-000000000014',
        'Shared vegetarian room near Prahlad Nagar',
        'Clean twin-sharing room in a gated society off SG Highway with quick commute to IT offices.',
        'Ahmedabad', 'Prahlad Nagar', 'Off SG Highway, near Prahlad Nagar Garden',
        23.01200, 72.51080, 9000, 18000, 'SHARED_ROOM', 'SEMI_FURNISHED', 'MALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Gated Security', 'Elevator / Lift', 'Power Backup', 'Bike Parking']::text[],
        CURRENT_DATE + 6, 'ACTIVE',
        NOW() - INTERVAL '25 days', NOW() - INTERVAL '25 days'
    ),

    -- GUWAHATI (1 active)
    (
        '10000000-0000-4000-8000-000000000026',
        '00000000-0000-4000-8000-000000000015',
        'Peaceful unfurnished room in Beltola',
        'Simple sunlit private room in a quiet hillside neighbourhood in Beltola with good transport links.',
        'Guwahati', 'Beltola', 'Near Beltola Bazaar & Basistha Rd',
        26.12770, 91.80070, 7000, 14000, 'PRIVATE_ROOM', 'UNFURNISHED', 'ANY',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Balcony', 'Bike Parking', 'Pet Friendly']::text[],
        CURRENT_DATE + 3, 'ACTIVE',
        NOW() - INTERVAL '26 days', NOW() - INTERVAL '26 days'
    )
ON CONFLICT (id) DO NOTHING;

COMMIT;
