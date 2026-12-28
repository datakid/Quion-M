Second alpha of Quoin M (version 0.1.1), a Power Query M workbench. The app was called Quion M before. Expect bugs; keep a copy of your data.

**Upgrading from 0.1.0 on Windows:** run the new `x64-setup.exe` first, then remove every old "Quion M" entry in Settings > Apps. Leave "Delete the application data" unticked, or your saved queries go with it.

**Fixed:** the first alpha shipped two Windows installers that shared a folder, so removing one deleted the app. Only one installer ships now. Saved projects with dates reopen.

**New:** up to 1,000,000 rows, per-cell errors, a locale setting, function signatures and column names in the editor, and row changes in Step Diff.

**Install:** Windows `x64-setup.exe`, macOS `.dmg` (added once its build finishes), Linux `.AppImage`, `.deb` or `.rpm`. The installers are unsigned: on Windows choose "More info", then "Run anyway".

**Tested automatically on Windows:** reading CSV (Arabic windows-1256), Excel tables and folders from disk, refresh, saving CSV and Excel, reopening, opening a `.pq` by double-click, and upgrading a machine that had both old installers.

**Not tested:** macOS has never been run; Linux only got an early smoke test.

**Limits:** the M engine covers part of Power Query. Only a small set of behaviours has been checked against real Excel. No database, web or cloud connectors.
