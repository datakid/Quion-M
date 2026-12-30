Third alpha of Quoin M (version 0.1.2), a Power Query M workbench. Expect bugs; keep a copy of your data.

**Fixed, results could be wrong before:**
- Importing a workbook whose query or table had the same name as one already open skipped it and used the old data. The workbook's names now win and the older item is set aside.
- Renaming a step could silently change results when a later step used the new name inside it.

**Also:** file contents show as `[Binary]`, and more time, duration and text conversions match Excel.

**Upgrading from 0.1.1:** run the new installer over it. **From 0.1.0:** run it, then remove every old "Quion M" entry in Settings > Apps, leaving "Delete the application data" unticked.

**Install:** Windows `x64-setup.exe`, macOS `.dmg` (added once its build finishes), Linux `.AppImage`, `.deb` or `.rpm`. The installers are unsigned: on Windows choose "More info", then "Run anyway".

**Tested automatically on Windows:** reading CSV (Arabic windows-1256), Excel tables and folders from disk, refresh, saving CSV and Excel, reopening, opening a `.pq` by double-click, and upgrading a machine that had both old installers.

**Not tested:** macOS has never been run; Linux only got an early smoke test.

**Limits:** the M engine covers part of Power Query. Only a small set of behaviours has been checked against real Excel. No database, web or cloud connectors.
