# Bit Studio

Bit Studio is an optional static companion for BitClock rev2. The gallery and editor work offline once loaded. Current weather requires network access. No account or desktop bridge is required.

## Try it

From this directory, run the following commands with Python 3.10 or later.

```sh
python3 studio/build.py
python3 -m http.server 8777 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8777 in Chrome. Use a secure origin for deployment. Connect a nearby clock using Web Bluetooth. The firmware for this branch uses ESP-IDF 5.3.4. Initialize the LVGL submodule, then run `idf.py -DPROJECT_VER=1.2.5-bitclock build` in [the rev2 target](../bitclock-fw/target-rev2-esp32s3/). Review the target instructions before flashing. Stock firmware lacks the additional controls.

## What runs where

- Use Faces to send built-in modes. Playlists can store one rotation of up to 16 built-in faces on the clock. Each entry runs for 3 to 3,600 seconds. Switching faces stops rotation.
- Use the designer to drag and resize layers, draw short pixel loops and pair a saved warning with one sensor condition. Browser designs, motion studies and mixed playlists require an awake, connected tab. Names, favorites and lists are local to the browser. Press a destructive action twice within four seconds to confirm.
- Native air alerts remain independent. Sensor previews and archived artwork can contain sample data. CSI visualizes changes in the radio channel and cannot count or locate people.
- **Location & time** detects the browser time zone. On connection, allow location for local weather or search for a city or postal code. Selecting a city uses its time zone unless you choose an override. Use **Use my location** and set the time zone to **Automatic** to return to device settings.
- Phone Share uses HTTP. Enable it only on a trusted local network. The static build excludes desktop telemetry, printer access and Keychain integration.

## Tests

Run the browser simulation from this directory with Node 22 and the playlist test with a C compiler. The simulation uses a mock GATT device and weather response.

```sh
python3 studio/build.py
npm install --no-save --no-package-lock jsdom@26.1.0 @napi-rs/canvas@1.2.1
node studio/smoke.cjs
cc ../bitclock-fw/tests/playlist.c -o /tmp/bitclock-playlist && /tmp/bitclock-playlist
```

The browser bundle includes jsQR and chess.js. Their licenses are in studio/vendor. The preview and firmware bitmaps are precomputed assets.

## Location and privacy

City queries go to Open-Meteo geocoding. Weather requests send latitude and longitude rounded to 0.01° to [Open-Meteo](https://open-meteo.com/). Automatic coordinates are not saved in browser storage. A paired 1.2.5 clock stores the last synced location and requests weather over Wi-Fi. Without location permission, the clock keeps any existing weather configuration. A fresh device uses UTC until sync and waits for location before requesting weather. Existing NWS paths remain readable.

The weather characteristic accepts `geo:<lat>,<lon>|<label>` using signed hundredths of a degree. The time zone characteristic takes POSIX rules including recurring daylight-saving transitions. Regenerate studio/zones.json with `python3 studio/zones.py /usr/share/zoneinfo` from an updated IANA TZif installation. The checked-in snapshot uses 2026f. For unknown zones Studio sends the current offset. Reconnect to refresh it after an offset change. One-off government changes may require updated rules.
