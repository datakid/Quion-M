First alpha of Quion M, a Power Query M workbench. Expect bugs; keep a copy of your data.

**Install:** Windows `…x64-setup.exe` (or `.msi`), macOS `.dmg` (added once its build finishes), Linux `.AppImage`, `.deb` or `.rpm`. The installers are unsigned: on Windows choose "More info", then "Run anyway".

**Tested automatically on the installed Windows app:** reading CSV (Arabic windows-1256), Excel tables and folders from disk after the permission prompt, refresh, saving CSV and Excel, reopening, and opening a `.pq` by double-click.

**Not tested:** macOS has never been run; Linux only got a manual smoke test in a virtual display.

**Limits:** the M engine covers part of Power Query. Only a small set of behaviours has been checked against real Excel. No database, web or cloud connectors.
