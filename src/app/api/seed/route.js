import sql from "@/app/api/utils/sql";

export async function POST() {
  try {
    // 1. Seed Users
    await sql`
      INSERT INTO users (name, email, role)
      VALUES
        ('Admin User',    'admin@streamy.com',    'admin'),
        ('Mega Creator',  'creator@streamy.com',  'creator'),
        ('Music Lover',   'listener@streamy.com', 'listener')
      ON CONFLICT (email) DO NOTHING
    `;

    const users =
      await sql`SELECT id, role, email FROM users WHERE email IN ('admin@streamy.com','creator@streamy.com','listener@streamy.com')`;

    // Keep tokens for backward compat
    for (const user of users) {
      await sql`
        INSERT INTO tokens (user_id, balance)
        VALUES (${user.id}, 100)
        ON CONFLICT (user_id) DO UPDATE SET balance = 100
      `;
    }

    const creatorUser = users.find((u) => u.role === "creator");
    const listenerUser = users.find((u) => u.role === "listener");
    const creatorId = creatorUser?.id;

    // 2. Seed Subscriptions
    const oneYearLater = new Date(
      Date.now() + 365 * 24 * 60 * 60 * 1000,
    ).toISOString();

    if (creatorId) {
      await sql`
        INSERT INTO subscriptions (user_id, plan, role_type, plan_name, billing_cycle, status, start_date, end_date)
        VALUES (${creatorId}, 'creator_monthly', 'creator', 'Creator Monthly', 'monthly', 'active', NOW(), ${oneYearLater})
        ON CONFLICT DO NOTHING
      `;
    }

    if (listenerUser) {
      await sql`
        INSERT INTO subscriptions (user_id, plan, role_type, plan_name, billing_cycle, status, start_date, end_date)
        VALUES (${listenerUser.id}, 'listener_monthly', 'listener', 'Premium Monthly', 'monthly', 'active', NOW(), ${oneYearLater})
        ON CONFLICT DO NOTHING
      `;
    }

    // 3. Seed Media — type 'music' (was 'audio'), no mode column
    if (creatorId) {
      await sql`
        INSERT INTO media (title, description, type, media_url, thumbnail_url, uploaded_by, status, category, duration)
        VALUES
          ('Midnight Symphony',   'Orchestral ambient track perfect for late-night sessions.',      'music', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',  'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=400&h=400&fit=crop', ${creatorId}, 'approved', 'Classical',  218),
          ('Electric Dreams',     'High-energy electronic beats from the future.',                  'music', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&h=400&fit=crop', ${creatorId}, 'approved', 'Electronic', 312),
          ('Velvet Horizon',      'Smooth jazz vibes for your afternoon playlist.',                 'music', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',  'https://images.unsplash.com/photo-1493225255756-d9584f8606e9?w=400&h=400&fit=crop', ${creatorId}, 'approved', 'Jazz',        267),
          ('Neon Pulse',          'Driving synth-wave for late nights.',                            'music', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',  'https://images.unsplash.com/photo-1514525253361-bee8d40d440d?w=400&h=400&fit=crop', ${creatorId}, 'approved', 'Electronic', 195),
          ('Big Buck Bunny',      'Award-winning open-source animated short film.',                 'video', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',                    'https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=640&h=360&fit=crop', ${creatorId}, 'approved', 'Animation',  596),
          ('Elephant Dream',      'The first open-source movie — a surreal visual journey.',        'video', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',                  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=640&h=360&fit=crop', ${creatorId}, 'approved', 'Sci-Fi',     654),
          ('For Bigger Blazes',   'An epic cinematic short — perfect for testing video quality.',   'video', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',                 'https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=640&h=360&fit=crop', ${creatorId}, 'approved', 'Action',      15),
          ('Subaru Outback',      'Automotive showcase — cinematic color grade.',                   'video', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',    'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=640&h=360&fit=crop', ${creatorId}, 'approved', 'Documentary', 57),
          ('Pending Review Track','This track is awaiting admin approval.',                         'music', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',  'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&h=400&fit=crop', ${creatorId}, 'pending',  'Pop',         183)
        ON CONFLICT DO NOTHING
      `;
    }

    return Response.json({
      success: true,
      message:
        "Database seeded! Real playable music and video, active subscriptions, demo accounts ready.",
    });
  } catch (err) {
    console.error("Seeding error", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
