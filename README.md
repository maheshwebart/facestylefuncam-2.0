<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1_fIJ9NBg9xYScHrotGYd6T_xjf8DT-yv

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `VITE_GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Face Card Feature

The Face Card feature generates AI-powered greeting cards using Gemini 2.5 Flash Image generation.

**Setup:**

1. Ensure your `.env.local` file includes:
   ```
   VITE_GEMINI_API_KEY=your_google_ai_api_key_here
   VITE_FACE_CARD_API=http://localhost:8790/face-card
   ```

2. **Start the Face Card proxy server** (in a separate terminal):
   ```
   npm run facecard-proxy
   ```
   The proxy server will run on `http://localhost:8790`

3. Start the main dev server:
   ```
   npm run dev
   ```

**Usage:**
1. Generate a styled selfie on the home page
2. Click "Make a Face Card" button
3. Select an emotion (Happy, Thankful, Encouraging, etc.)
4. Optionally add custom text
5. Click "Generate greeting card"

**Troubleshooting:**
- If face card generation fails, ensure the proxy server is running
- Check that your Gemini API key has access to the `gemini-2.5-flash-image` model
- Verify the proxy server shows: `Face Card proxy listening on http://localhost:8790/face-card`

## Preset Maintenance

Keep the hairstyle gallery in sync by running:

- `npm run sync-presets` – scans `Hair-styles/` for images, updates `Hair-styles/CSV/Hair-styles_with_filenames.csv`, and stubs out any missing prompts so you can fill them in.
# facestylefuncam-2.0
