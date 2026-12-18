# L067-json-unmarshal

Implemented `json.unmarshal`, `json.is_valid` and the shared `unmarshal(name, text)` helper. Decoding preserves number spellings, checks OPA’s exponent limits after duplicate-key replacement, and reproduces Go’s syntax errors and trailing-token behavior. No core changes.

- Fresh OPA v1.23.0 comparisons with `--strict-builtin-errors` for strict cases passed **12/12 L067** and 992/2,172 overall. Only the 12 L067 records changed from 45fe1dd. No regressions.
- The supplied checker reported 986 pass and 1,186 fail, including 11 pass and 1 fail for L067. Its records used `--strict`. For ex9 the design’s flag produces the expected `eval_type_error` for a number operand. Other per-leaf differences from the table are L038 at 31/12 and L043 at 30/4.
- Extra OPA comparisons passed 734 edge cases, 1,370 generated syntax cases, 583 number and depth cases, and 36 saved regression cases, with zero failures.
- The full static gate passed with zero lint errors, warnings, bans, dependency violations or duplicated new lines. Repository tests passed 255 and failed 7 with test isolation off. The same seven failed on 45fe1dd.
- Remaining risks include Unicode table differences for rare characters and Go map traversal order when several invalid numbers compete for the first error.

## Public examples by leaf

Each entry gives passes/failures against fresh OPA results. Leaves without examples are omitted.

```text
L013 127/0     L014 159/0     L015  93/0     L016  30/0     L017  34/0     L018  32/0
L019  41/0     L020   2/0     L021  13/1     L022   2/1     L023  38/1     L024  10/11
L025  22/0     L026  28/0     L027  10/0     L028   9/0     L029  53/0     L030  13/0
L036  54/0     L037 116/28    L038  38/5     L039   0/15    L040   0/21    L041   8/25
L042   0/19    L043  28/6     L044   0/7     L045   0/19    L046   0/9     L047   0/12
L048   0/9     L049   0/12    L050   0/24    L051   0/41    L052   2/21    L053   0/16
L054   0/28    L055   2/30    L056   0/79    L057  15/25    L058   0/8     L059   0/30
L060   0/50    L061   0/27    L062   0/12    L063   0/24    L064   1/15    L065   0/2
L066   0/9     L067  12/0     L068   0/14    L069   0/12    L070   0/19    L071   0/11
L072   0/25    L073   0/9     L074   0/18    L075   0/7     L076   0/11    L077   0/2
L078   0/6     L079   0/46    L080   0/155   L081   0/24    L082   0/52    L083   0/11
L084   0/4     L085   0/25    L086   0/3     L087   0/13    L088   0/12    L089   0/9
L090   0/3     L091   0/6     L092   0/20    L093   0/12    L094   0/4     L096   0/5
```
