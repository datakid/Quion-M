# Quion · planning handoff

Draft for review. This is not Fable's original ZIP and does not contain three implemented apps. In the project preview, `index.html` opens the local document library; `#TRACE.md` opens the register, with equivalent hashes for each listed document. Download all produces a planning ZIP of Markdown, source text and observed GitHub tree inventories, not a runnable website. Read extracted Markdown with relative paths intact. No backend, telemetry, uploads, database or persistent settings. No public deployment or URL. Local reader uses Marked, fflate, Bricolage Grotesque and IBM Plex (licences in lib and fonts).

## Give each agent the extracted folder

1. Read [TRACE.md](TRACE.md) first. Resolve owner choices and reconcile [Fable inventory](fable/README.md), [original brief](fable/PLAN.md) and [identity HTML](fable/index.html.txt) with the missing source archive. Review [AUDIT.md](AUDIT.md) for static code evidence and limitations. Trees: [M](audit/M.json), [D](audit/D.json).
2. Assign [RESEARCH.md](RESEARCH.md) to a research-only agent: ask for R0 first, then per-language evidence packets. Verify links and licences; do not infer that references are already validated. Keep private fixtures on the owner's machine.
3. M agent owns [SHARED.md](SHARED.md) and [M.md](M.md). D and V agents take [DAX.md](DAX.md) and [VBA.md](VBA.md) against approved Kit interfaces. No changes to scope or implementation without sign-off.
4. Suggested instruction: “Read your assigned plan, TRACE, research, source audit and Fable materials. Ask for missing files before work. Identify conflicts, do not resolve them silently. Work on the one approved gate only. Return cited tests, evidence, demo and decisions for approval. Stop.”

Pending: source ZIP, licence and architecture decisions, target toolchain and versions, sanitized corpora, native results and all implementation gates. The reader is supplemental; no application code was changed in either upstream repository.