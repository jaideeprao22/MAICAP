# Maicap

Maicap is a single-page railway experience with four original scenic views. Start a 5, 10 or 25 minute session, or hide the text and let the landscape pass. The left and right arrow keys change the view. Escape restores the text. The waveform switches on optional wheel noise synthesized in the browser.

## Run

Open `index.html` in a current browser or serve the folder with `python -m http.server 3000`. There are no required services, tracking scripts, remote assets or front-end dependencies.

The sample waitlist is local to the browser. The form stores a single address in `maicap.waitlist` and offers a removal button. The page does not send email or register subscribers with a server. Update the form handler, FAQ and privacy wording together when integrating an email provider.

## Loop and offline build

1. Run `java tools/Journey.java` (JDK 17 or newer) after changing the route model. Java calculates the repeat periods for six scenery bands and the projected motion of 37 firs at three distances. It writes `journey.js`, which is checked in for browsers.
2. The browser draws the scenery into tiled Canvas surfaces, then moves them with the Web Animations API. Clouds, the distant ridge, peaks, shoreline, flowering groves and trackside vegetation repeat every 120, 60, 40, 20, 12 and 2.5 seconds respectively. The firs follow three additional paths. All positions repeat every 120 seconds. The light source and carriage stay fixed. Reduced motion starts paused.
3. Run `node tools/bundle.mjs` to write a portable `Maicap.html`, or pass an output path as the first argument. The build includes the landscapes, carriage, scripts, CSS, fonts and font license, and fails if the file reaches 500,000 bytes.

The scene artwork and window were generated for this design. Newsreader is distributed under the SIL Open Font License in `assets/Newsreader-OFL.txt`.


## Optional verification

After bundling, run `python tools/check_motion.py Maicap.html` in an environment with Playwright for Python and Chromium. It checks offline loading, the file size, independent travel speeds, repeating geometry on all four journeys, and the play and pause controls. If replacing a panorama, retrace its peak and shore contours in `landscape.js` using the 900 × 400 coordinate space.
