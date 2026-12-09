# Custom chart criteria

`user-defined-criteria@1.0.0` is an explicit user-configured score. Each criterion takes a non-zero integer weight between -100 and 100. Positive weights reward a match and negative weights penalize a match. An unmet criterion contributes zero. The API reports the per-criterion match and contribution.

Let raw be the sum of contributions, minimum the sum of negative weights, and maximum the sum of positive weights. Normalize to `1 + 9 × (raw - minimum) / (maximum - minimum)`, rounded only at display precision. This score never feeds back into placement or exact search. It has no default traditional weights and makes no outcome prediction. A verified traditional baseline and six-aspect annual scoring model are future work.

Candidate similarity uses a separate formula `100 × matched positive weight / total positive weight`. Required criteria must match, and any matching exclusion disqualifies the record. Ranking compares raw integer scores before formatting percentages.
