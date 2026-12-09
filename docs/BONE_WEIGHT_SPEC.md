# Cân Xương

The explicit `chenggu-dsh@1.0.0` profile uses the four published integer tables from dsh-metaphysics 0.90.4. One lượng equals ten chỉ. It sums the lunar year cycle, month number, day number and local birth-hour branch components. The traditional lyrics and any predicted life outcomes are outside this implementation.

dsh-xuanji 0.4.2 and metaphysics-mcp 0.12.0 were also reviewed. These software sources differ in individual table entries. In particular, the dsh-xuanji reference gives 17 for the ninth lunar month while the selected table gives 18. The two other sources do not establish a universal table or a Vietnamese leap-month policy. The API exposes the selected version and excludes leap months by default. Choosing the same-month option follows the selected source implementation using the original month number. When combined with chart search, a split chart policy changes only the natal placement month. The weight still uses the actual lunar month.

The same tables drive independent and combined chart reverse search. Bounds and accepted values are expressed in integer chỉ. The test fixture for first day of the first month of Ất Tỵ at Tý uses the reference entries 7, 6, 5 and 16.
