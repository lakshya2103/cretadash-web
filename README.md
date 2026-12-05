# CretaDash (web)

A landscape GPS speed cluster that runs in the browser. For passengers.

**Works now:** tile pages (Glow and Classic, themes, backgrounds, customise), the six-dial cluster, GPS speed and trip figures, logbook (fuel, odometer, reminders, notes, spending, automatic trips), CSV export, backup and restore, weather.

**Install:** in Chrome or Edge use “Install app” or “Add to Home screen”; on iPhone use Safari’s Share → Add to Home Screen. After the first load it opens without internet (weather needs it).

**Not possible in a browser:** car speed data, Android Auto, music, calendar. GPS stops if the tab is in the background.

**Shared address:** other sites published under the same GitHub account share this web address and could read what this app stores.

**Privacy:** your logbook and settings stay in this browser. The only data sent out is your position rounded to two decimals (about 1 km) to Open-Meteo, when a page has the Weather tile.

Keys: left and right change page, up and down change cluster style, `G` garage, `C` customise, `S` style picker, `D` demo, `N` night, `F` full screen.

Test with `npm test`. Screenshots: `python3 tools/shots.py`.
