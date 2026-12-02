# Autodraft Local Studio + Integrated MCP — Complete Rulebook

> **1:1 Local Next.js + Express.js + JSON + Integrated MCP + 2D Cartoon Engine**
> Zero external database required. All data persists atomically in `backend/data/*.json` and all media/assets are stored locally in `backend/storage/`.

---

## 1. System Architecture

| Layer | Location | Port / Transport | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend (Next.js 15)** | `frontend/` | `http://localhost:3000` | 1:1 Autodraft Studio UI, `/home?tab=...`, `/generation/[id]`, `/canvas/[id]`, `/sign-in` |
| **Backend (Express.js)** | `backend/` | `http://localhost:4000` | REST API (`/api/*`), static asset/media server (`/storage/*`), MCP HTTP bridge (`/api/mcp/*`) |
| **Local JSON DB** | `backend/data/` | File system (`.json`) | Atomic `.tmp` → `rename` persistence for users, projects, generations, audio, videos, stories, SEO, models, poses, billing, affiliate, tickets |
| **Local Storage** | `backend/storage/` | File system | Downloaded live assets (`assets/`), generated images (`images/`), WAV audio (`audio/`), MP4 videos (`videos/`), uploads (`uploads/`) |
| **Integrated MCP Server** | `mcp-server/index.js` | Stdio JSON-RPC (`@modelcontextprotocol/sdk`) | Exposes 11 tools for AI agents (Antigravity, Claude Desktop, Cursor) backed by the exact same JSON files |
| **2D Cartoon Engine** | `backend/cartoon_engine/render_cartoon.py` | Python + Pillow + FFmpeg pipe | Renders original 1280×720 2D cel-shaded cartoon videos with clean 2-bone IK limbs and zero hand-fold seams |

---

## 2. How to Run the Software Correctly

Open **two terminals** inside `c:\Users\Mayur\OneDrive\Desktop\Autofraft`:

```powershell
# Terminal 1 — Start Express.js Backend (port 4000)
npm run dev:backend

# Terminal 2 — Start Next.js Frontend (port 3000)
npm run dev:frontend
```

1. Open `http://localhost:3000` in your browser.
2. Sign in at `/sign-in` with the seeded account:
   - **Email**: `mayursagar1415@gmail.com`
   - **Password**: `MAYURsa@490`
3. **Important (Windows / OneDrive)**: If `next build` ever hits an `ENOENT` trace error due to OneDrive syncing `.next`, clear the build cache first:
   ```powershell
   Remove-Item -Recurse -Force "frontend\.next" -ErrorAction SilentlyContinue
   npm --prefix frontend run build
   ```

---

## 3. Pages & Studio Navigation Guide

### Workspace Tabs (`/home?tab=<tab>`)
- `dashboard`: Featured Studios (looping `.mp4` previews), AI Creator Tools row, Recent Projects, Recent Generations, AI Channel Guru (YouTube connect + local chat), Consistent Style Models.
- `projects`: Search, filter (`ALL`, `ANIMATION`, `IMAGE`), create, rename, duplicate, share, move to trash, or open **Studio** (`/generation/[id]`) / **Canvas** (`/canvas/[id]`).
- `images`: LoRA Style Models (`1103`–`1123`), Character Skins (`rn0`–`rn8`), AI Edit tools, and Generated Gallery.
- `audio`: TTS Speech Generator (local `.wav`), Voice Cloning (uploads saved to `backend/storage/uploads/`), Music & SFX Generator, playable `<audio>` history.
- `videos`: Text-to-Video & Image-to-Video with `5s`, `10s`, `30s`, and `60s (1 Min Demo)` durations rendered via the 2D Cartoon Engine.
- `story_writing`: Generate multi-chapter outline → Compose Story & Storyboard scenes.
- `seo_writing`: YouTube Video SEO generator (optimized titles, description, tags, hashtags, thumbnail prompt, SEO score).
- `custom_ai_training`: Upload 5–12 character reference images and train a local custom LoRA entry.
- `mcp_agent`: Built-in MCP Inspector & Tool Runner + copyable `mcpServers` config.
- `billing`, `affiliate`, `trash`, `help_and_support`: Full plan switching, referral payouts, trash restore/delete, and support tickets.

### Main Editor (`/generation/[id]`)
- **Text to Image**: Prompt, Prompt Tags, Auto-Optimise, Negative Prompt, Style Model selector, Aspect Ratio, Seed, Model Strength, Quality Mode.
- **Image to Image**: Reference image upload + strength control.
- **AI Paint**: HTML5 `<canvas>` mask brush (`Brush size`, `Clear`, `Apply Inpaint`).
- **Pose Maker**: Interactive draggable 2D Mannequin skeleton (`Male`/`Female`/`Child`), preset poses (`Standing`, `Dancing`, `Karate`, `Sitting`), and `Save Pose` (persisted to `backend/data/poses.json`).
- **AI Edit**: `Remove BG`, `Replace Background`, `Creative Upscale`, `Day to Night`, `AI Eraser`, `Extend Object`, `Lineart / Sketch`.
- **My Generations**: History grid + bottom filmstrip.

### Canvas Editor (`/canvas/[id]`)
- Add Text Presets (`Heading`, `Subheading`, `Body`), Background Color, Brightness/Contrast sliders, Layer ordering (`Bring to front`), and `Save Canvas` (persisted to `backend/data/canvases.json`).

---

## 4. How to Use the Integrated MCP Server Correctly

### Connect from an AI Client (Antigravity / Claude / Cursor)
Add this to your MCP config (or copy it directly from the **MCP Agent** tab in the UI):

```json
{
  "mcpServers": {
    "autodraft-studio": {
      "command": "node",
      "args": ["c:/Users/Mayur/OneDrive/Desktop/Autofraft/mcp-server/index.js"]
    }
  }
}
```

### Available MCP Tools (11 Tools)

| Tool | Required Args | Optional Args | Behavior |
| :--- | :--- | :--- | :--- |
| `get_user_profile` | — | — | Returns user profile, plan, credits, YouTube status |
| `list_templates` | — | — | Lists all 8 Consistent Style Models with local thumbnails |
| `list_projects` | — | `trashed`, `type` | Lists active or trashed projects |
| `create_project` | `name` | `projectType`, `model_id`, `aspectRatio` | Creates a project in `projects.json` |
| `trash_project` | `projectId` | `restore` | Moves project to Trash or restores it |
| `generate_image` | `prompt` | `projectId`, `style`, `aspectRatio` | Generates local `.svg` artwork & deducts credits |
| `generate_speech` | `text` | `voiceId` | Generates playable local `.wav` speech |
| `generate_story` | `title`, `prompt` | `style`, `chapters` | Generates multi-chapter story + storyboard scenes |
| `generate_video_seo` | `title` | `description`, `category`, `language` | Generates optimized YouTube SEO report |
| `generate_video` | `prompt` | `projectId`, `title`, `duration` (default `60`), `aspectRatio`, `resolution` | Renders a real `.mp4` via `render_cartoon.py` + FFmpeg |
| `list_videos` | — | — | Lists all rendered videos in `videos.json` |

### HTTP Bridge (for Web UI & Scripts)
- `GET http://localhost:4000/api/mcp/tools`
- `POST http://localhost:4000/api/mcp/call` with `{ "name": "<tool>", "arguments": { ... } }`

---

## 5. 2D Cartoon Animation Rules (Zero Hand-Fold & Pipe Stability)

Our `backend/cartoon_engine/render_cartoon.py` enforces strict rules to avoid the joint/hand-fold bugs common in cutout puppet scripts:

1. **Unified-Outline 2-Bone Analytical IK (`solve_2bone_ik` + `draw_rigged_arm`)**:
   - Never cut a raster arm at the elbow and rotate raw rectangles.
   - Reach distance is anatomically clamped (`[|L1-L2|+14, 0.97*(L1+L2)]`) so elbows never hyperextend or fold inward unnaturally.
   - **Pass 1** draws the continuous `#14100C` outer ink silhouette (`upper_arm` + `elbow` + `forearm`).
   - **Pass 2** draws the inner cel fills (`skin_rgb` forearm + `sleeve_rgb` upper arm + cuff line), completely hiding joint seams.
   - **Pass 3 (`draw_clean_hand`)** draws a rounded palm + thumb + fingers aligned to the forearm tangent — **zero broken hand folds**.
2. **Walk Cycle & Ground Contact (`GROUND_Y = 605`)**:
   - Far leg is darkened (`0.84×`) for depth separation; both feet stay strictly on `GROUND_Y` above the subtitle bar (`y = 636..700`).
3. **Performance & FFmpeg Pipe Safety**:
   - Always pre-render static sky/hills/ground once per scene (`build_static_bg`) — ~10× faster than per-frame gradient loops.
   - Always pass `-loglevel error` and `stderr=subprocess.DEVNULL` when streaming raw frames into FFmpeg `stdin` to prevent Windows 64KB `stderr` pipe deadlocks.
4. **Themes**:
   - `--theme story` (default): 4-scene village/forest/river/sunset story (*Raju & Meera*).
   - `--theme funny` (or title containing `funny` / `comedy` / `chai`): 4-scene comedy (*Bittu's Rocket Tea Stall*).

---

## 6. Mandatory QA Checklist Before Shipping Any Video

1. **Verify MP4 Streams & Duration with `ffprobe`**:
   ```powershell
   E:\antigravity-cache\binaries\ffprobe.exe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height -of json backend\storage\videos\<video_id>.mp4
   ```
   Confirm `duration` matches target (e.g., `60.000000`), `h264` (`1280x720`), and `aac` audio stream exist.
2. **Extract & Inspect a 6-Frame Contact Sheet**:
   ```powershell
   E:\antigravity-cache\binaries\ffmpeg.exe -y -i backend\storage\videos\<video_id>.mp4 -vf "select='eq(n,60)+eq(n,200)+eq(n,450)+eq(n,820)+eq(n,1180)+eq(n,1360)',scale=640:360,tile=3x2" -frames:v 1 qa_sheet.jpg
   ```
   Check visually that:
   - Elbows, wrists, and hands have smooth continuous ink outlines with zero fold artifacts.
   - Feet rest cleanly on the ground and never overlap bottom subtitles.
   - Speaking characters show open/half mouth shapes while listeners stay smiling.

---

## 7. Git & Repository Rules

- `.gitignore` excludes `node_modules/`, `frontend/.next/`, `frontend/out/`, `frontend/next-env.d.ts`, `__pycache__/`, `.env*`, logs, and temporary `uploads/*` / `_tmp_*` render folders.
- Always run `git status` before committing to ensure no build artifacts or `node_modules` are staged.
