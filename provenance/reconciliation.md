# Legal lists and the record

Differences between the quantities in the laws and the net changes in approved positions. A difference is a net balance. It does not show that a position disappeared or that the law was not applied. Item by item results come from `code/11_legal_list_residuals.mjs` and `code/09_episodes.mjs`.

| Act | List | Change in the record | Difference |
|---|---|---|---|
| Law 14,724, Annex VII | 13,375 | 12,050 in February 2024 under the listed codes, 472 in May 2024 and 855 in November 2024 under codes changed after the list | 2 above the list, within the tolerance of two positions per item (three items differ by one or two) |
| Law 15,141, art. 193, Annex CCCX | 14,989 (the items printed in the annex add up to 15,002) | 9,144 in August 2025, counting each item up to its listed quantity, and 5,278 in the defence organizations in October 2026 | 567 below the printed total, or 580 below the sum of the items. The largest is 388 nursing auxiliaries of the Ministry of Health |
| Law 15,141, art. 131, Annex CCXXVII, Table I | 14,590 | 13,804 in November 2026, summed by position code across organizations | 786 below the list. By organization the differences are larger, because many of the listed positions had moved from the universities to the ministry before that month |
| Law 15,367, art. 45, II | 24,963 | 24,947 in June 2026 | 16 below, in one professorship |

## Ordinance 782, three quantities

- 690 positions are listed in Annex I, of which 631 are in the codes of Table III of Law 15,141.
- 625 approved positions of those codes left the other organizations in the record of December 2025.
- 621 allocated positions of those codes were lost in the whole record in the same month. Table 3 of the manuscript reports this figure.

## Career plan of the intelligence agency

The data dictionary says that the intelligence careers of the agency are excluded. The files list five career plan labels whose name ends in ABIN or contains it: the four careers (Oficial de Inteligência, Agente de Inteligência, Oficial Técnico de Inteligência, Agente Técnico de Inteligência) and the general label of the plan. The results without the plan leave out the five labels, not every position of the agency.

## Matching rules and denominators

- An episode was included for its size (an interval with a change of 3,000 or more allocated positions) or because a statute or ordinance publishes a list of positions that can be set against the record.
- Lists were matched to the record by organization code and position code, between the last file before the change and the first file after it. A listed combination that is absent from a file counts as zero in that month.
- A position code that exists in only one of two compared files counts as zero in the other.
- The transfers of Section 4.2 are a ceiling. The 64.9% has as denominator the 61,095 positions lost by the position codes with a net fall, summed over eight intervals. Entries taken from one, two, three or six months earlier, or one month later, use the same eight intervals and denominator. Entries taken from two, three or six months later use seven intervals and 55,301, because the series ends in November 2026.
- One record breaks the order filled, allocated, approved. It is position code 707001 in organization 26407 in April 2025, with 797 approved, 798 allocated and 786 filled positions. It was kept as published.

## Occupancy by institution

- The group of universities listed is defined by the outgoing positions, Annexes I and IV of Ordinance 1,084 (65) and Annex I of Ordinance 782 (60). It includes universities that also received positions. The two lists share 58 universities and name 67 distinct ones, so the two months are not independent samples.
- The other organizations are all those with allocated positions of the technical and administrative career in both months, without the Ministry of Education. Most of them are federal institutes. Two of the 50 organizations in 2024 and one of the 56 in 2025 only received positions, and the rate did not rise in any of the three.
- The net balance of each act counts the positions of the career (codes with prefix 701) in the outgoing and the incoming annexes. In 2024, 56 of the 65 universities lost more than they received. In 2025, 55 of the 60 did, three had a balance of zero and two received more than they lost.
- Annex II of Ordinance 1,084 prints one position twice (code 0982110). The file `ordinance_1084_annexes_II_III.csv` counts it once, which gives 357 incoming positions.
- Organizations without allocated positions of the career in one of the two months are kept in the output with that status and enter no count. They are the former Ministry of Economy, the code of the central personnel body and, in 2024, organization 26459, which received positions and has no position of the career in the two files.
- The outcome is a rise in the rate with no net increase in filled positions. A net balance does not identify admissions or exits. The comparison is descriptive and covers one month around each ordinance.
- In the other 61 intervals the same outcome was found in 6.5% of the comparisons for the universities listed in 2024 (4.6% for the other organizations) and in 6.8% for those listed in 2025 (4.5%). The highest count is in November 2026, when the positions listed in Law 15,141 left the record (34 of 65 and 31 of 50).
- The career is selected by the career plan label in the monthly files and by the code prefix 701 in the lists of the ordinances, which print codes and no plan. All positions of the list in Annex I of Ordinance 782 have this prefix except five.
- Rates are compared before rounding. The bands of initial occupancy are below 95%, from 95% to below 97%, and 97% or more, so a rate of exactly 97% belongs to the last one. No organization had a rate of exactly 95% or 97%. An organization enters a comparison only when it has allocated positions of the career in both months, and no missing value was replaced.
- The shares for the other 61 intervals divide all pairs of organization and interval with the outcome by all pairs that could be compared (252 of 3,853 and 244 of 3,614). A complete panel would have 3,965 and 3,660 pairs. The mean of the monthly shares is 6.6% and 6.8%.
- Among the universities listed without a net loss in the act, the outcome occurred in two of nine in 2024 (26266 and 26286) and in one of five in 2025 (26255). In these three the positions received raised the approved count and left the allocated count of the same codes unchanged, or did not appear in the month, while the outgoing positions reduced the allocated count. The net balance of the act therefore differs from the monthly change in allocated positions.
- The same holds for the positions received in general. In the combinations of university and code listed only as incoming, 345 positions of the career in 2024 and 109 in 2025, the approved count rose by 315 and 98 and the allocated count by 10 and 1. These are monthly net changes and include other movements in the same codes.
