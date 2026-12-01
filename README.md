# The Good Booth

The Spiritual Legacy Project of the Class of 2027 at Jewish Culture High School. Phase 2 keeps the kiosk design and adds browser media, an OpenAI conversation pipeline, a Supabase-backed library and staff dashboard, and an authenticated local hardware bridge.

## Start on a MacBook

Use Node.js 22.12 or later. Install the packages, copy the configuration template and start the server:

```sh
npm install
cp .env.example .env.local
npm run dev -- --hostname 127.0.0.1
```

Open [the kiosk](http://127.0.0.1:3000/) in Chrome or Safari. Open [Hardware Diagnostics](http://127.0.0.1:3000/diagnostics) for device tests. The photo booth, reflection activities, and bundled demo media work before you add credentials. Use the **Enter full screen** control or the browser’s full-screen command.

### Test the MacBook devices

1. Select **Test camera** in Hardware Diagnostics. Grant browser access when prompted, confirm the live image and **Camera active** indicator, and stop the stream. If macOS blocks access, allow the browser in **System Settings → Privacy & Security → Camera**, then reopen the browser.
2. Open **I Was Here**, select the camera, activate it, and choose **Take Photo**. Check the countdown, frame and date. Inspect the 1600 × 1320 PNG with **Download PNG**, then test retake, delete, and finish. Download is a development feature. Treat any downloaded file as the tester’s local copy.
3. Select **Test microphone**, grant access, and speak while watching the meter. Test both built-in and USB inputs if available. Stop the microphone, then select **Play speaker sample** and listen through the selected macOS output.
4. Start a camera or microphone test again, then use **Test session reset**. The kiosk should return home and the browser’s hardware indicator should clear.
5. Without a reader, open **student ID → Use fictional account**, then enter **2027**. Try enabling, approving, editing, and deleting saved context. Fictional context expires with the development session.

## Local voice on a Mac

The development booth can use Ollama for replies, whisper.cpp for English speech recognition, and macOS for spoken playback. Run Ollama with `llama3.2:latest` installed, install `whisper-cpp` with Homebrew, and place the [Whisper base English model](https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-base.en.bin) at `.booth/ggml-base.en.bin`. Set `BOOTH_LOCAL_VOICE=true` in `.env.local` and run the development server bound to loopback. The environment template lists optional path and model overrides.

Open a conversation, select **Press to talk**, allow microphone access if prompted, and speak. Tap **Stop and send** to hear the reply. The development version uses the Mac’s selected output. Voice processing runs on the Mac and temporary audio is deleted after processing. School deployment uses the separately configured production AI path.

## OpenAI text and voice

Use a project API key you are authorized to use. In `.env.local`, set `OPENAI_API_KEY` and `AI_ENABLED=true`, then restart the server. In development use fictional prompts and test voices. Open **Hardware Diagnostics → Test AI text and voice**, then use **Keyboard** to test streaming text. Press **Press to talk**, wait for **Listening**, speak, then select **Stop and send**. Confirm captions, speaker playback, interruption, replay, separate microphone and voice mute controls, and connection recovery. Choose **Hold the talk button to record** to use push-to-talk. The microphone is released before AI narration starts. **Continue listening after replies** opts into another listening turn with silence detection.

The server uses the official OpenAI SDK and the [Responses streaming API](https://developers.openai.com/api/docs/guides/streaming-responses), [file transcription](https://developers.openai.com/api/docs/guides/speech-to-text), and [text to speech](https://developers.openai.com/api/docs/guides/text-to-speech). Responses use `store:false` and only approved text receives a short-lived speech authorization. The app sends text and captured voice to OpenAI when the user uses these features. Check the OpenAI project’s data controls and [under-18 requirements](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance) before any student use.

Set `AI_MODEL`, `AI_VOICE`, `MONTHLY_AI_BUDGET_USD`, and `DAILY_AI_REQUEST_LIMIT` as needed. The booth reserves a conservative amount per paid operation before calling the provider. Supabase makes reservations atomic across production instances. Without Supabase, one local development server records only anonymous budgets in ignored `.booth/usage.json`. Staff can lower the configured limits. The dashboard shows reserved amounts and an estimated spend when Supabase is configured. OpenAI billing is the source for actual charges. Use a separate API project and key for the booth.

Production AI also requires `AI_SCHOOL_APPROVED=true`, `SCHOOL_SUPPORT_CONTACT`, Supabase, and an authenticated kiosk reverse proxy. The proxy must strip any incoming `X-Booth-Device` header and inject the configured `KIOSK_PROXY_SECRET` only for authorized devices. Restrict direct access to the app server. `AI_ENABLED=false` disables paid AI requests.

## Supabase and staff setup

1. Use a local Supabase project for development or a school-approved project for deployment. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or your project’s publishable key), and server-only `SUPABASE_SERVICE_ROLE_KEY`. Run the SQL files in `supabase/migrations` in filename order with the Supabase CLI or SQL editor. They create the schema, scoped service grants, RLS, rate/usage functions, and the private `booth-library` storage bucket. [Supabase RLS documentation](https://supabase.com/docs/guides/database/postgres/row-level-security)
2. Create a confirmed staff user in Supabase Auth, then add their Auth user UUID to `public.administrative_roles` with role `admin` or `editor`. Sign in at [Staff Dashboard](http://127.0.0.1:3000/admin). Editors can edit and submit drafts; admins can approve, publish, unpublish, and manage accounts, settings, and consent. Staff credentials and service-role keys belong on the server or in the staff member’s sign-in form.
3. Create categories, add approved material and media to drafts, then review, approve, and publish. Torah entries need the approved excerpt and source. Library audio up to 8 MB can be marked for offline playback; the kiosk operator can cache it from the item preview. Published information uses bounded searches and pagination.
4. Run `npm run seed:dev` only with local Supabase to create two fictional accounts and sample categories. The registered test card UIDs are `A1B2C3D4` and `B1C2D3E4` when `NFC_CARD_PEPPER` is set. Their test PINs are `202727` and `202728`. The built-in **2027** route remains available in development without a database.
5. Configure the session timeout with `SESSION_TIMEOUT_SECONDS`, or use **Privacy Settings** to override it. Schedule `npm run prune` daily on the server to remove expired auth rows and prune operational events according to the configured retention period. The deletion workflow clears saved context and any conversation rows for the selected student. Normal AI turns are never written to those conversation tables.

Staff and student identity use separate, opaque, expiring HTTP-only cookies. The server verifies the active record on protected requests. Student data also requires a tab-held session proof, which clears on reload or session reset. Cards are stored as keyed fingerprints and PINs as salted scrypt hashes. PIN resets, card reassignment/deactivation and account deactivation revoke affected sessions. Published library reads are distinct from student data and staff writes.

## NFC and occupancy

- With school approval, confirm the card technology and procure a compatible USB PC/SC reader. Install its driver and, where needed, the optional Node binding with `npm install --no-save @pokusew/pcsclite`. Set `HARDWARE_BRIDGE_URL`, a random `HARDWARE_BRIDGE_SECRET` of at least 32 characters, and a separate random `NFC_CARD_PEPPER` of at least 32 characters. Set `HARDWARE_NFC_READER` to the OS reader name if several are connected. Run `npm run bridge` on the kiosk computer. The PC/SC command reads a UID where the reader supports it. Compatibility with the school cards requires hardware verification. [PC/SC adapter documentation](https://github.com/pokusew/node-pcsclite)
- For test events, set `HARDWARE_BRIDGE_SIMULATE=true` and start the bridge. Hardware Diagnostics can send fictional scans, door movements, presence, and vacancy. For an end-to-end test of card plus PIN with local Supabase, seed the fictional accounts, enable `ENABLE_REAL_STUDENT_AUTH=true`, leave the simulated card detected, then open the student ID screen and enter its fictional PIN.
- For a door or presence sensor, connect it to a local controller relay and enable `HARDWARE_OCCUPANCY_ENABLED=true`. Send authenticated JSON to the bridge’s loopback-only `POST /signal`, using `Authorization: Bearer <bridge secret>`. Accepted events are `{"type":"door","value":"opened"}` (or `closed`) and `{"type":"occupancy","value":"present"}` (or `vacant` / `unknown`). Repeat occupancy readings before the eight-second freshness window expires. An ESP32 adapter may relay these events through a local process; the signed-in kiosk browser receives no card UID. Door movement alone does not determine direction. Confirmed departure ends the active session; losing a reliable reading can lock it and require a fresh sign-in.
- For the optional development-only presence experiment, install the TensorFlow COCO-SSD weights with `npm run presence:model` and select **Start local presence test** in Diagnostics. It runs local person detection through TensorFlow’s CPU backend, displays camera activity, and never feeds student sessions. Stop it before testing regular camera use. [TensorFlow COCO-SSD model](https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd)

## Deploy the kiosk

Build with `npm run build` and run `npm start -- --hostname 127.0.0.1`. For the dedicated computer, run Next and the bridge as separate supervised services with restart-on-failure. Serve the app through HTTPS if accessed beyond localhost. Set `BOOTH_ORIGIN` to the exact browser-facing origin. Use a reverse proxy or device network policy to protect the kiosk backend. Keep the staff interface behind staff network controls.

For macOS startup, use a restricted kiosk user and OS-managed launch/login items to start the service and Chrome with `--kiosk https://your-kiosk-origin`. On the eventual booth computer, configure the platform’s managed kiosk or assigned-access mode, disable unwanted shortcuts and exit paths, restrict USB devices and network access, and set up remote maintenance and screen/power recovery. Apply OS-managed kiosk restrictions in addition to browser full screen. The production service worker preloads public activities and local media, caches queried public library entries, and can retain individually approved audio. Avoid allowing offline copies for media that must be revocable immediately.

Before school use, obtain approval for the OpenAI project/data settings, designated support contacts and escalation procedures, student identification and consent, retained memories, student recordings and other published media. Verify the reader/card combination and the selected door and presence sensors. Set `ENABLE_REAL_STUDENT_AUTH=true` only after approval. Real saved context requires `ENABLE_STUDENT_MEMORY=true` and an individual consent record. Production photo storage and delivery are disabled.

## Verification commands

```sh
npm run lint
npm run typecheck
npm run build
npm run test:db
npx playwright install chromium
BOOTH_TEST_AI=1 BOOTH_TEST_BRIDGE=1 npm run test:e2e
BOOTH_TEST_DB=1 npm run test:e2e -- tests/supabase.spec.ts
BOOTH_TEST_PRESENCE=1 npm run test:e2e -- tests/presence.spec.ts
BOOTH_TEST_PRODUCTION=1 npm run test:e2e
```

Set `BOOTH_CHROME_CHANNEL=chrome` to use installed Chrome. Browser media tests use emulated devices and the OpenAI integration tests use a loopback API fixture. The database tests apply the migrations to PostgreSQL via PGlite, including access grants, scoped deletion, lockout counters, budget limits, and session revocation.

### Phase 2 results

- ESLint, TypeScript, the production build, and both PostgreSQL migration tests passed.
- Chrome passed 20 development browser checks with emulated media devices and local OpenAI and bridge fixtures. Two Supabase transport checks confirmed staff approval and publication, authorized audio playback, card/PIN sign-in, and per-student memory isolation.
- Chrome passed 15 production browser checks, including offline navigation and the local pause timer. The homepage fit without scrolling at 1920 × 1080, 1280 × 720, 768 × 1024, and 390 × 844.
- Live provider calls and physical media, reader, and sensor checks require the configured services and target hardware described above.
