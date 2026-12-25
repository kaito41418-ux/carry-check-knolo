# PLAN03 • Mirror schedule construction

Use this when no rows are locked. Number the n labels from 0 through n−1. Weave the first row as 0, 1, n−1, 2, n−2, … until every label appears. Add each offset 0 through n−1 modulo n to get a block. For odd n also include every reversed row. The forward differences are alternating signed integers modulo n. For even n they hit each nonzero residue once. For odd n the reverse block supplies the missing directions and all nonzero residues occur twice.

Pair counts apply only to immediate neighbors, not two-step effects. Randomly allocate the fixed rows to independent sessions within each stratum before data collection. Assignment order and dropout require separate checks. This construction is deterministic and does not randomize people.
