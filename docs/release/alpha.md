Fourth alpha of Quoin M (version 0.1.3), a Power Query M workbench. Expect bugs; keep a copy of your data.

**Fixed:** Export All Queries failed completely if any query was a function, as in Excel's combine-files workbooks. It now writes the tables and names what it skipped.

**Also:** faster list lookups, column access and number formatting. The macOS app is now started from its disk image as part of the build.

**Checked against real Excel:** 64 behaviour cases, and an Arabic workbook with seven linked queries whose six loaded results matched cell for cell.

**Upgrading from 0.1.1 or 0.1.2:** run the new installer over it. **From 0.1.0:** run it, then remove every old "Quion M" entry in Settings > Apps, leaving "Delete the application data" unticked.

**Install:** Windows `x64-setup.exe`, macOS `.dmg` (added once its build finishes), Linux `.AppImage`, `.deb` or `.rpm`. The installers are unsigned: on Windows choose "More info", then "Run anyway".

**Tested automatically on Windows:** reading CSV (Arabic windows-1256), Excel tables and folders from disk, refresh, saving CSV and Excel, reopening, opening a `.pq` by double-click, and upgrading a machine that had both old installers.

**Not tested:** macOS is only checked to start; Linux only got an early smoke test.

**Limits:** the M engine covers part of Power Query. Only a small set of behaviours has been checked against real Excel. No database, web or cloud connectors.
