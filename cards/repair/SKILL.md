# REPAIR04 • Locked rows and completion

Never silently reorder completed sessions. Fix their position and directed pair counts. In the final design every required cell has the same integer count k. Since an appended row can only add counts, the largest current cell is a lower bound for k. The final number of rows is n times k.

To test a target, subtract current counts from k. Every possible appended permutation covers one cell per position and its n−1 directed neighbors. Cover each remaining deficit exactly, allowing repeated rows. Prune a choice that would overfill any cell. Choose a required cell and branch over all still feasible rows covering it. A minimum is certified only after all lower targets are ruled out or the solution hits the counting bound. A search budget is not an impossibility proof. Never fabricate outcomes for suggested rows.
