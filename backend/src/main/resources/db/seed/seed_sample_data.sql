-- =============================================================================
-- seed_sample_data.sql
-- Idempotent local development seed data: 10 users (8 hosts, 2 seekers),
-- profiles, preferences, and 12 active listings across Kolkata and Bengaluru.
--
-- Login password for all seeded accounts: SeedPass@123
--
-- Run manually against PostgreSQL:
--   psql -h localhost -p 5432 -U postgres -d flatmate \
--     -f backend/src/main/resources/db/seed/seed_sample_data.sql
-- =============================================================================

BEGIN;

-- 1. Users (8 hosts + 2 seekers, all email-verified)
INSERT INTO users (
    id, email, password_hash, role, status, email_verified, domain_verified,
    looking_for,
    seeker_city, seeker_latitude, seeker_longitude, seeker_radius_km, seeker_location_configured,
    host_city, host_latitude, host_longitude, host_location_configured,
    last_active_at
)
VALUES
    -- Kolkata hosts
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
        'rituparna.das@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Kolkata', 22.50620, 88.36380, TRUE,
        NOW() - INTERVAL '2 hours'
    ),
    (
        '00000000-0000-4000-8000-000000000003',
        'meghna.roy@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Kolkata', 22.52760, 88.36390, TRUE,
        NOW() - INTERVAL '3 hours'
    ),
    (
        '00000000-0000-4000-8000-000000000004',
        'sneha.mukherjee@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Kolkata', 22.49630, 88.34710, TRUE,
        NOW() - INTERVAL '4 hours'
    ),
    (
        '00000000-0000-4000-8000-000000000005',
        'arjun.chatterjee@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Kolkata', 22.50210, 88.36130, TRUE,
        NOW() - INTERVAL '5 hours'
    ),
    (
        '00000000-0000-4000-8000-000000000006',
        'priya.bose@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Kolkata', 22.57350, 88.43310, TRUE,
        NOW() - INTERVAL '6 hours'
    ),
    -- Bengaluru hosts
    (
        '00000000-0000-4000-8000-000000000007',
        'kavya.nair@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Bengaluru', 12.93520, 77.62450, TRUE,
        NOW() - INTERVAL '7 hours'
    ),
    (
        '00000000-0000-4000-8000-000000000008',
        'rohan.kulkarni@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'HAVE_ROOM',
        NULL, NULL, NULL, NULL, FALSE,
        'Bengaluru', 12.97840, 77.64080, TRUE,
        NOW() - INTERVAL '8 hours'
    ),
    -- Seeded seekers
    (
        '00000000-0000-4000-8000-000000000009',
        'ishita.ghosh@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'NEED_ROOM',
        'Jadavpur, Kolkata', 22.50150, 88.37000, 5, TRUE,
        NULL, NULL, NULL, FALSE,
        NOW() - INTERVAL '30 minutes'
    ),
    (
        '00000000-0000-4000-8000-000000000010',
        'siddharth.verma@seed.flatmatch.in',
        crypt('SeedPass@123', gen_salt('bf', 10)),
        'USER', 'ACTIVE', TRUE, FALSE,
        'NEED_ROOM',
        'South Kolkata', 22.51200, 88.36500, 10, TRUE,
        NULL, NULL, NULL, FALSE,
        NOW() - INTERVAL '45 minutes'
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
        'Rituparna Das', 25, 'FEMALE', 'Kolkata', 'WORKING', 'TCS Gitobitan',
        'Software engineer working hybrid from Jodhpur Park. Quiet on weekdays, loves coffee runs and gardening on the balcony.',
        'Sector V, Salt Lake', 22.57350, 88.43310
    ),
    (
        '00000000-0000-4000-8000-000000000003',
        'Meghna Roy', 24, 'FEMALE', 'Kolkata', 'WORKING', 'Cognizant',
        'Product designer working remotely. Friendly, chill vibe at home, occasionally hosts small board-game evenings.',
        'Ballygunge', 22.52760, 88.36390
    ),
    (
        '00000000-0000-4000-8000-000000000004',
        'Sneha Mukherjee', 26, 'FEMALE', 'Kolkata', 'WORKING', 'Deloitte',
        'Early riser who commutes from Tollygunge Metro. Enjoys peaceful evenings, reading, and well-organized kitchens.',
        'Park Street', 22.55350, 88.35260
    ),
    (
        '00000000-0000-4000-8000-000000000005',
        'Arjun Chatterjee', 27, 'MALE', 'Kolkata', 'WORKING', 'Capgemini',
        'Easy-going backend engineer near South City Mall. Likes football on weekends, filter coffee, and clean shared areas.',
        'South City, Kolkata', 22.50210, 88.36130
    ),
    (
        '00000000-0000-4000-8000-000000000006',
        'Priya Bose', 25, 'FEMALE', 'Kolkata', 'INTERN', 'Swiggy',
        'Marketing intern living near Sector V. Neat, respectful of personal space, and always up for trying new cafes.',
        'Salt Lake Sector V', 22.57350, 88.43310
    ),
    (
        '00000000-0000-4000-8000-000000000007',
        'Kavya Nair', 26, 'FEMALE', 'Bengaluru', 'WORKING', 'Flipkart',
        'Data analyst in Koramangala 4th Block. Vegetarian, loves morning yoga, clean kitchen, and weekend treks.',
        'Embassy TechVillage', 12.93140, 77.69470
    ),
    (
        '00000000-0000-4000-8000-000000000008',
        'Rohan Kulkarni', 28, 'MALE', 'Bengaluru', 'WORKING', 'Atlassian',
        'Designer working from home in Indiranagar. Big into music, cooking pasta, and keeping a relaxed social flat.',
        'Indiranagar 100ft Rd', 12.97840, 77.64080
    ),
    (
        '00000000-0000-4000-8000-000000000009',
        'Ishita Ghosh', 22, 'FEMALE', 'Kolkata', 'STUDENT', 'Jadavpur University',
        'Master''s student looking for a calm, clean room within walking distance of Jadavpur University.',
        'Jadavpur University', 22.49890, 88.37140
    ),
    (
        '00000000-0000-4000-8000-000000000010',
        'Siddharth Verma', 25, 'MALE', 'Kolkata', 'WORKING', 'Infosys',
        'Recently relocated to Kolkata. Looking for a furnished private room in South Kolkata with good metro access.',
        'Park Street', 22.55350, 88.35260
    )
ON CONFLICT (user_id) DO NOTHING;

-- 3. Preferences
INSERT INTO preferences (
    user_id, looking_for, sleep_schedule, cleanliness, noise_level,
    diet, smoking, drinking, guests, work_mode,
    budget_min, budget_max, gender_preference, move_in_date, deal_breakers
)
VALUES
    (
        '00000000-0000-4000-8000-000000000001',
        'HAVE_ROOM', 'NORMAL', 3, 3,
        'NON_VEG', 'NO', 'NO', 'SOMETIMES', 'HYBRID',
        11000, 18000, 'FEMALE', CURRENT_DATE + 7, ARRAY['smoking']::text[]
    ),
    (
        '00000000-0000-4000-8000-000000000002',
        'HAVE_ROOM', 'NORMAL', 4, 2,
        'VEG', 'NO', 'NO', 'SOMETIMES', 'HYBRID',
        12000, 20000, 'FEMALE', CURRENT_DATE + 5, ARRAY['cleanliness', 'smoking']::text[]
    ),
    (
        '00000000-0000-4000-8000-000000000003',
        'HAVE_ROOM', 'NIGHT_OWL', 3, 3,
        'EGG', 'NO', 'OCCASIONAL', 'OFTEN', 'WFH',
        14000, 22000, 'ANY', CURRENT_DATE + 10, ARRAY['smoking']::text[]
    ),
    (
        '00000000-0000-4000-8000-000000000004',
        'HAVE_ROOM', 'EARLY_BIRD', 4, 2,
        'VEG', 'NO', 'NO', 'NEVER', 'OFFICE',
        10000, 16000, 'SAME_GENDER', CURRENT_DATE + 3, ARRAY['smoking']::text[]
    ),
    (
        '00000000-0000-4000-8000-000000000005',
        'HAVE_ROOM', 'NORMAL', 3, 3,
        'NON_VEG', 'NO', 'OCCASIONAL', 'SOMETIMES', 'HYBRID',
        12000, 20000, 'MALE', CURRENT_DATE + 1, ARRAY[]::text[]
    ),
    (
        '00000000-0000-4000-8000-000000000006',
        'HAVE_ROOM', 'NORMAL', 4, 3,
        'NON_VEG', 'NO', 'OCCASIONAL', 'SOMETIMES', 'HYBRID',
        11000, 19000, 'FEMALE', CURRENT_DATE + 14, ARRAY[]::text[]
    ),
    (
        '00000000-0000-4000-8000-000000000007',
        'HAVE_ROOM', 'NORMAL', 4, 2,
        'VEG', 'NO', 'NO', 'SOMETIMES', 'HYBRID',
        15000, 24000, 'FEMALE', CURRENT_DATE + 7, ARRAY['cleanliness', 'smoking']::text[]
    ),
    (
        '00000000-0000-4000-8000-000000000008',
        'HAVE_ROOM', 'NIGHT_OWL', 3, 4,
        'NON_VEG', 'OCCASIONAL', 'OCCASIONAL', 'OFTEN', 'WFH',
        18000, 30000, 'ANY', CURRENT_DATE + 15, ARRAY[]::text[]
    ),
    (
        '00000000-0000-4000-8000-000000000009',
        'NEED_ROOM', 'EARLY_BIRD', 4, 2,
        'VEG', 'NO', 'NO', 'NEVER', 'OFFICE',
        9000, 18000, 'FEMALE', CURRENT_DATE + 7, ARRAY['smoking', 'cleanliness']::text[]
    ),
    (
        '00000000-0000-4000-8000-000000000010',
        'NEED_ROOM', 'NORMAL', 3, 3,
        'NON_VEG', 'NO', 'OCCASIONAL', 'SOMETIMES', 'HYBRID',
        11000, 22000, 'ANY', CURRENT_DATE + 10, ARRAY[]::text[]
    )
ON CONFLICT (user_id) DO NOTHING;

-- 4. Listings (12 active listings: 10 in Kolkata, 2 in Bengaluru)
INSERT INTO listings (
    id, owner_id, title, description, city, locality, address_hint,
    lat, lng, rent_per_person, deposit, room_type, furnishing, gender_allowed,
    current_flatmates, spots_available, amenities, available_from, status
)
VALUES
    -- Ananya Sen (Jadavpur, Kolkata)
    (
        '10000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-000000000001',
        'Sunlit private room 5 mins from JU Gate 4',
        'Bright corner bedroom with attached balcony in a quiet 2BHK on Raja SC Mullick Road. Ideal for a student or young professional who likes a tidy, relaxed home.',
        'Kolkata', 'Jadavpur', 'Near JU Gate 4 & 8B Bus Stand',
        22.49880, 88.37160, 13500, 27000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Washing Machine', 'Modular Kitchen', 'Balcony', 'Gated Security']::text[],
        CURRENT_DATE + 7, 'ACTIVE'
    ),
    (
        '10000000-0000-4000-8000-000000000002',
        '00000000-0000-4000-8000-000000000001',
        'Budget shared room near Jadavpur 8B stand',
        'Well-ventilated twin-sharing room with separate wardrobes and study desks. Walking distance to cafes, grocery shops, and university.',
        'Kolkata', 'Jadavpur', 'Off Jadavpur Central Road',
        22.49740, 88.36890, 8500, 17000, 'SHARED_ROOM', 'SEMI_FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Washing Machine', 'Power Backup', 'Bike Parking']::text[],
        CURRENT_DATE + 3, 'ACTIVE'
    ),
    -- Rituparna Das (Jodhpur Park, Kolkata)
    (
        '10000000-0000-4000-8000-000000000003',
        '00000000-0000-4000-8000-000000000002',
        'Calm 3BHK private bedroom in Jodhpur Park',
        'Spacious furnished bedroom with attached washroom in a tree-lined residential lane. Two easy-going working professionals currently occupy the other rooms.',
        'Kolkata', 'Jodhpur Park', 'Near Jodhpur Park Market & Dhakuria Lake',
        22.50620, 88.36380, 15500, 31000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        2, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Attached Washroom', 'Washing Machine', 'Cook & Maid Available', 'Power Backup', 'Balcony']::text[],
        CURRENT_DATE + 5, 'ACTIVE'
    ),
    -- Meghna Roy (Ballygunge, Kolkata)
    (
        '10000000-0000-4000-8000-000000000004',
        '00000000-0000-4000-8000-000000000003',
        'Cozy balcony room in leafy Ballygunge flat',
        'Fully furnished private room in a charming 2BHK with a sunny living area and fast fiber internet. Great for remote workers.',
        'Kolkata', 'Ballygunge', 'Close to Gariahat Crossing',
        22.52760, 88.36390, 18500, 37000, 'PRIVATE_ROOM', 'FURNISHED', 'ANY',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Modular Kitchen', 'Washing Machine', 'Balcony', 'Elevator / Lift', 'Cook & Maid Available']::text[],
        CURRENT_DATE + 10, 'ACTIVE'
    ),
    (
        '10000000-0000-4000-8000-000000000005',
        '00000000-0000-4000-8000-000000000003',
        'Modern 2BHK near Ballygunge Phari',
        'Entire airy 2BHK available for two flatmates moving in together. Freshly painted, elevator access, and safe gated compound.',
        'Kolkata', 'Ballygunge', 'Near Ballygunge Phari & Quest Mall',
        22.52150, 88.36520, 24000, 48000, 'ENTIRE_FLAT', 'SEMI_FURNISHED', 'ANY',
        0, 2,
        ARRAY['High-Speed Wi-Fi', 'Elevator / Lift', 'Gated Security', 'Car Parking', 'Power Backup', 'Balcony']::text[],
        CURRENT_DATE + 14, 'ACTIVE'
    ),
    -- Sneha Mukherjee (Tollygunge, Kolkata)
    (
        '10000000-0000-4000-8000-000000000006',
        '00000000-0000-4000-8000-000000000004',
        'Peaceful room near Tollygunge Metro',
        'Clean, well-lit private bedroom just 400m from Mahanayak Uttam Kumar Metro. Quiet neighbourhood with morning parks nearby.',
        'Kolkata', 'Tollygunge', 'Near Tollygunge Metro Station',
        22.49630, 88.34710, 11500, 23000, 'PRIVATE_ROOM', 'SEMI_FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Washing Machine', 'Modular Kitchen', 'Power Backup', 'Gated Security']::text[],
        CURRENT_DATE + 3, 'ACTIVE'
    ),
    -- Arjun Chatterjee (Prince Anwar Shah Rd / Lake Gardens, Kolkata)
    (
        '10000000-0000-4000-8000-000000000007',
        '00000000-0000-4000-8000-000000000005',
        'Spacious master bedroom opposite South City Mall',
        'Large AC bedroom with attached washroom in a high-rise gated society. Gym, backup generator, and 24x7 security included.',
        'Kolkata', 'Prince Anwar Shah Road', 'Opposite South City Mall',
        22.50210, 88.36130, 16000, 32000, 'PRIVATE_ROOM', 'FURNISHED', 'MALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Attached Washroom', 'Gym & Fitness', 'Gated Security', 'Elevator / Lift', 'Power Backup']::text[],
        CURRENT_DATE + 1, 'ACTIVE'
    ),
    (
        '10000000-0000-4000-8000-000000000008',
        '00000000-0000-4000-8000-000000000005',
        'Shared twin room near Lake Gardens',
        'Comfortable shared room with dedicated workspace and balcony overlooking greenery. Close to Rabindra Sarobar and Lake Gardens station.',
        'Kolkata', 'Lake Gardens', 'Near Lake Gardens Railway Station',
        22.50780, 88.35340, 9500, 19000, 'SHARED_ROOM', 'SEMI_FURNISHED', 'MALE',
        1, 2,
        ARRAY['High-Speed Wi-Fi', 'Washing Machine', 'Balcony', 'Bike Parking', 'Power Backup']::text[],
        CURRENT_DATE + 5, 'ACTIVE'
    ),
    -- Priya Bose (Salt Lake Sector V & New Town, Kolkata)
    (
        '10000000-0000-4000-8000-000000000009',
        '00000000-0000-4000-8000-000000000006',
        'Bright room in gated society near Sector V',
        'Move-in ready furnished private room with easy access to IT parks, metro line, and food courts.',
        'Kolkata', 'Salt Lake Sector V', 'Near College More & Sector V Metro',
        22.57350, 88.43310, 14000, 28000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Gated Security', 'Elevator / Lift', 'Power Backup', 'Cook & Maid Available']::text[],
        CURRENT_DATE + 14, 'ACTIVE'
    ),
    (
        '10000000-0000-4000-8000-000000000010',
        '00000000-0000-4000-8000-000000000006',
        'Corner flat with balcony in New Town AA-I',
        'Open, breezy unfurnished bedroom in a 3BHK inside Action Area I. Ideal if you want to bring your own bed and desk setup.',
        'Kolkata', 'New Town', 'Near Axis Mall, Action Area I',
        22.58120, 88.46280, 12000, 24000, 'PRIVATE_ROOM', 'UNFURNISHED', 'FEMALE',
        2, 1,
        ARRAY['High-Speed Wi-Fi', 'Balcony', 'Gated Security', 'Elevator / Lift', 'Car Parking', 'Gym & Fitness']::text[],
        CURRENT_DATE + 20, 'ACTIVE'
    ),
    -- Kavya Nair (Koramangala, Bengaluru)
    (
        '10000000-0000-4000-8000-000000000011',
        '00000000-0000-4000-8000-000000000007',
        'Airy private room in Koramangala 4th Block',
        'Sun-drenched room with attached washroom on a quiet residential street off 80 Feet Road. Cook and maid already set up.',
        'Bengaluru', 'Koramangala', '4th Block, near Sony Signal',
        12.93520, 77.62450, 19500, 60000, 'PRIVATE_ROOM', 'FURNISHED', 'FEMALE',
        1, 1,
        ARRAY['High-Speed Wi-Fi', 'Attached Washroom', 'Washing Machine', 'Cook & Maid Available', 'Modular Kitchen', 'Power Backup', 'Bike Parking']::text[],
        CURRENT_DATE + 7, 'ACTIVE'
    ),
    -- Rohan Kulkarni (Indiranagar, Bengaluru)
    (
        '10000000-0000-4000-8000-000000000012',
        '00000000-0000-4000-8000-000000000008',
        'Creative 3BHK room off 100ft Road Indiranagar',
        'Private furnished room in a lively, plant-filled 3BHK steps away from cafes and the Purple Line metro. Pet friendly flatmates welcome.',
        'Bengaluru', 'Indiranagar', 'Off 100 Feet Road, near CMH Metro',
        12.97840, 77.64080, 22000, 66000, 'PRIVATE_ROOM', 'FURNISHED', 'ANY',
        2, 1,
        ARRAY['High-Speed Wi-Fi', 'Air Conditioning', 'Washing Machine', 'Balcony', 'Pet Friendly', 'Modular Kitchen', 'Car Parking']::text[],
        CURRENT_DATE + 15, 'ACTIVE'
    )
ON CONFLICT (id) DO NOTHING;

COMMIT;
