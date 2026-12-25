# When vacancy counts conceal workforce change in Brazil's federal civil service

Code, aggregated outputs and file provenance supporting the manuscript of the same title, submitted to *Human Resource Management Journal*. The repository is shared through an anonymized link during blinded peer review; authorship is withheld.

## Contents

| Path | What it is |
|---|---|
| `code/01_read_ods.mjs` | Reads the monthly OpenDocument files of the dataset "Cargos Vagos e Vacâncias" and writes the detailed organization by position sheet of each month as JSON Lines in `data/panel/`, with a schema record per file (name, SHA-256, sheets, header, record count). |
| `code/01b_read_xlsx.mjs` | Same reading for the two months published as Excel workbooks (June and December 2024). |
| `code/02_monthly_series.mjs` | Monthly aggregate series of approved, allocated, filled and vacant positions and of the two layers, with the checks of the accounting identity and of the hierarchy reported in Section 3.3. Writes `outputs/serie_mensal.csv`. |
| `code/03_decompose_change.mjs` | Decomposes the change between two months by organization, career plan and position code (Sections 4.3 and 4.5). |
| `code/04_career_plans.mjs` | Change in the layers by career plan between the two ends of the period. The columns of the output are differences (`dAND`, approved but not allocated; `dDNO`, allocated but unfilled; `dOC`, filled; `dVAGA`, official vacancy), not stocks. `comparavel` marks the plans present at both ends. It also prints losses by organization and position, which are not reported in the manuscript because a change of organization code counts as a loss. Writes `outputs/camadas_por_plano_202108_202611.csv`. |
| `code/05_plan_series.mjs` | Monthly series of the layers for selected career plans (Table 3). |
| `code/06_figure1.mjs` | Draws Figure 1 from `outputs/serie_mensal.csv`. |
| `code/07_manuscript_numbers.mjs` | Prints, from `outputs/serie_mensal.csv` alone, the series-level figures of Sections 4.1 and 4.2 and the rows of Table 2. |
| `code/08_transfers.mjs` | Measures, for each interval, how much of the fall in allocated positions coincided with approved positions of the same code passing from one organization code to another (Section 4.2). Writes `outputs/transfers_between_organizations.csv`. |
| `code/09_episodes.mjs` | Reproduces the rows of Table 3, the comparison between the legal lists and the record (Section 4.3) and the change in filled positions by codes designated for extinction (Section 4.4). |
| `code/10_robustness.mjs` | Checks reported in Sections 4.1, 4.2 and 4.4 (other windows, thresholds, decomposition of the occupancy rate, transfers with entries taken from other months, comparison of the extinction result by position code and by organization and position code). A shifted month enters only for the intervals that the series covers. Writes `outputs/transfers_by_code.csv`, with the quantities behind the match of each position code and interval, and `outputs/recoding_2025.csv`, with the codes affected by the recoding of 2025. |
| `code/11_legal_list_residuals.mjs` | Compares the lists of the laws with the net falls in the record, item by item. |
| `code/12_local_rates_and_exclusions.mjs` | Compares, organization by organization, the occupancy rate of the technical and administrative career in education before and after the two ordinances that withdrew positions from universities, also by the net balance of each act, by level of initial occupancy and in the other 61 intervals (Section 4.3). It repeats the results of Section 4.1 without the tax and customs career, without the two education positions created in 2025 and 2026 (codes 643001 and 644001), and without both. It also prints the share of the change in filled positions held by the eight intervals of Table 2 and the one record that breaks the hierarchy of the counts. Writes `outputs/occupancy_by_institution.csv` (one line per ordinance and organization, with positions out and in, approved, allocated and filled positions before and after, and the organizations that could not be compared), `outputs/occupancy_summary_by_group.csv` (numerator and denominator of every share in the universities part of Section 4.3), `outputs/occupancy_rises_by_interval.csv`, `outputs/incoming_positions.csv` (positions received, with the change in the approved, allocated and filled counts of the same code) and `outputs/sensitivity_exclusions.csv` (approved, allocated and filled positions by exclusion and window). |
| `legal_lists/` | Quantities by organization and position code transcribed from Law 14,724 (Annex VII), Law 15,141 (Annex CCXXVII, Table I, and Annex CCCX), Ordinance 1,084 (Annexes I and IV, outgoing, and II and III, incoming) and Ordinance 782 (Annexes I and II) of the Ministry of Education, and the position codes of Law 15,141, Annex CCXXVII, Table III. |
| `outputs/` | The monthly series, the changes in the layers by career plan, the transfers between organization codes by interval, the occupancy by institution around the two ordinances and by interval, the results with exclusions, and Figure 1 (SVG and PNG). |
| `provenance/source_files.csv` | One line per monthly file: reference month, file name, URL, repository timestamp and listed size as shown on 13 December 2026, SHA-256 of the file used, detailed sheet and number of records. |
| `provenance/schema_by_file.json` | The schema record written by scripts 01 and 01b for each file. |
| `provenance/reconciliation.md` | Differences between the legal lists and the record, and what each quantity measures. |
| `provenance/searches_and_requests.md` | Expressions and periods of the searches in the official gazette and the content of the two freedom-of-information replies, without identification of the applicant. |
| `CHECKSUMS.sha256` | SHA-256 of every file in this repository. |

## Data source

"Cargos Vagos e Vacâncias", monthly files from August 2021 to November 2026 (64 files, 833,741 organization by position by month records), published by the federal personnel secretariat in the national open data repository: https://repositorio.dados.gov.br/segrt/cargos%20vagos%20e%20vacancia/. The one-page data dictionary is at the root of that folder (`Dicionario_CargosVagosVacancias.pdf`, SHA-256 `b32d019a66c98a7b59460022cc7279dc00c18e9a7f651e56f75b7ce6d54b5327` as downloaded on 13 December 2026). The source files are public and are not redistributed here. All 64 files were downloaded again on 13 December 2026 and every SHA-256 matched the one in `provenance/source_files.csv`.

Column names used in the code: APROVADA (approved), DISTRIBUIDA (allocated), OCUPADA (filled), VAGA (official vacancy, equal to APROVADA − OCUPADA). In the outputs, APROV_NAO_DISTR is approved but not allocated (APROVADA − DISTRIBUIDA) and DISTR_NAO_OCUP is allocated but unfilled (DISTRIBUIDA − OCUPADA).

## Reproducing the results

The scripts need only Node.js (version 18 or later; tested with 22) and no packages. Scripts 01 and 01b call `tar` to extract the XML parts of each file (the system `tar.exe` on Windows, `bsdtar` elsewhere). Run everything from the repository root.

```
node code/01_read_ods.mjs data/panel <the 62 .ods files>
node code/01b_read_xlsx.mjs data/panel_xlsx CargosVagosVacancias_202406.xlsx CargosVagosVacancias_202412.xlsx
# copy the two .jsonl files from data/panel_xlsx to data/panel and append their two schema records to data/panel/_esquema.json
node code/02_monthly_series.mjs
node code/04_career_plans.mjs 202108 202611
node code/06_figure1.mjs outputs/figure1.svg
node code/07_manuscript_numbers.mjs
node code/08_transfers.mjs
node code/09_episodes.mjs
node code/10_robustness.mjs
node code/11_legal_list_residuals.mjs
node code/12_local_rates_and_exclusions.mjs
node code/03_decompose_change.mjs 202503 202504 APROVADA 15
node code/05_plan_series.mjs "TRIBUTARIA E ADUANEIRA" --saltos
```

The two Excel months must be joined to the panel before script 02, as shown above. Script 07 needs only the files already in `outputs/`.

Notes.

- Code comments in the headers are in English; variable names and printed messages are in Portuguese.
- Position codes are published as numbers in 63 files and as six-digit text in November 2026; the scripts compare them as numbers. In November 2026 an encoding error replaced one character in two career plan labels; script 04 harmonizes it before comparing plans.
- Run on the same files, scripts 02, 04, 06, 08, 10 and 12 reproduce byte for byte the files in `outputs/`.

## License

Code (`code/`): MIT License. Outputs, provenance records and documentation: CC BY 4.0. See `LICENSE.md`. The source dataset remains subject to the terms of use of the Brazilian open data portal.
