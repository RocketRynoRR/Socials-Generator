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

## Supabase Setup

1. Create a Supabase project.
2. Open the SQL Editor.
3. Run the contents of `supabase.sql`.
4. In the app, open `Settings`.
5. Expand `Supabase connection`.
6. Paste your Supabase project URL and anon public key.
7. Keep the bucket name as `social-post-assets`, unless you changed it in the SQL.
8. Click `Save Settings`.

The app stores Supabase connection details in the browser. Uploaded images, logos and videos are sent to Supabase Storage when credentials are configured. Settings are always saved locally as a fallback.

## Notes

- Browser-based video recording support varies. Most browsers reliably export WebM. MP4 is attempted when supported.
- For private business use, tighten the Row Level Security policies in `supabase.sql` before exposing the app publicly.
- The generator is static and does not need a build step.
