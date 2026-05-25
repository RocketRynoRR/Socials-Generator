# Social Media Post Generator

A mobile-first GitHub Pages web app for creating branded image and video social media posts for a signage business.

## What It Includes

- Image post generator with nine branded layout options.
- Platform presets for Instagram, Facebook and custom sizes.
- Canvas export as PNG and JPG at the selected output dimensions.
- Video post generator with overlay preview, trim controls and WebM/MP4 recording where supported by the browser.
- Business settings page for logo, colours, contact details, default font, CTA and export size.
- Supabase-ready upload and settings persistence.

## Deploy To GitHub Pages

1. Create a GitHub repository named `social-media-post-generator`.
2. Add these files to the repository root:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `supabase.sql`
   - `README.md`
3. In GitHub, open `Settings > Pages`.
4. Set source to `Deploy from a branch`.
5. Select the `main` branch and `/root`.
6. Open the generated GitHub Pages URL.

## Supabase Setup For An Existing Project

1. Open your existing Supabase project.
2. Open the SQL Editor.
3. Run the contents of `supabase.sql`.
4. In the app, open `Settings`.
5. Expand `Supabase connection for this app only`.
6. Paste your Supabase project URL and anon public key.
7. Keep the bucket name as `social-media-post-generator`, unless you intentionally changed it in the SQL.
8. Keep the upload folder as `social-media-post-generator`.
8. Click `Save Settings`.

The app stores Supabase connection details in the browser. Uploaded images, logos and videos are sent to Supabase Storage when credentials are configured. Settings are always saved locally as a fallback.

The Supabase setup is intentionally isolated:

- Tables are prefixed with `smpg_`: `smpg_business_settings`, `smpg_saved_posts`, and `smpg_saved_video_posts`.
- Storage uses the app-only bucket `social-media-post-generator`.
- Uploaded files are placed inside the folder prefix `social-media-post-generator/images`, `social-media-post-generator/logos`, or `social-media-post-generator/videos`.
- Uploads use unique timestamped filenames and do not overwrite existing files.
- The SQL uses `create table if not exists` and `on conflict do nothing`, so it does not delete or alter unrelated existing tables or buckets.

## Notes

- Browser-based video recording support varies. Most browsers reliably export WebM. MP4 is attempted when supported.
- For private business use, tighten the Row Level Security policies in `supabase.sql` before exposing the app publicly.
- The generator is static and does not need a build step.
