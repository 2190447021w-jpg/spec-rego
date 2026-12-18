# L064 JSON Patch

Implemented all six json.patch operations and json.pointer_escape. Edits preserve immutable Rego values, typed keys and sets. The code tracks array reads and shifts to match OPA v1.23.0. No core changes.

## Verification

- Public examples improved from 975 passes and 1,197 failures at 45fe1dd to 988 passes and 1,184 failures. No regressions. L064 passed 14 of 16. Examples 15 and 16 stop at the L060 replace and L055 concat stubs, respectively.
- Compared canonical results and strict errors with local OPA v1.23.0. All 1,911 comparable extra cases passed (887 edge cases, 595 literal queries, 22 retained regression cases, 407 randomized cases). All 110 cases extracted from the aggregate public example also passed independently.
- The full gate passed for all three JS files. ESLint had zero errors and warnings. Dependency-cruiser found zero violations in 189 modules. jscpd found zero duplicated lines out of 247 new lines.
- Node tests passed in 23 of 27 files. L012, L013, L024 and L037 also failed on the unmodified head.

## Public results by leaf

Each pair gives passes/failures for a leaf with public cases.

```
L013 127/0   L014 159/0   L015 93/0    L016 30/0    L017 34/0    L018 32/0
L019 41/0    L020 2/0     L021 13/1    L022 2/1     L023 38/1    L024 10/11
L025 22/0    L026 28/0    L027 10/0    L028 9/0     L029 53/0    L030 13/0
L036 54/0    L037 116/28  L038 31/12   L039 0/15    L040 0/21    L041 8/25
L042 0/19    L043 30/4    L044 0/7     L045 0/19    L046 0/9     L047 0/12
L048 0/9     L049 0/12    L050 0/24    L051 0/41    L052 2/21    L053 0/16
L054 0/28    L055 2/30    L056 0/79    L057 15/25   L058 0/8     L059 0/30
L060 0/50    L061 0/27    L062 0/12    L063 0/24    L064 14/2    L065 0/2
L066 0/9     L067 0/12    L068 0/14    L069 0/12    L070 0/19    L071 0/11
L072 0/25    L073 0/9     L074 0/18    L075 0/7     L076 0/11    L077 0/2
L078 0/6     L079 0/46    L080 0/155   L081 0/24    L082 0/52    L083 0/11
L084 0/4     L085 0/25    L086 0/3     L087 0/13    L088 0/12    L089 0/9
L090 0/3     L091 0/6     L092 0/20    L093 0/12    L094 0/4     L096 0/5
```

## Remaining risk

OPA panicked in 193 of 600 randomized sequences, chiefly when shifting edited arrays containing scalars and composites. It also panicked in probes of root deletion and some edits after root replacement. These yielded no result or error record to compare. The JS implementation returns undefined for a deleted root and keeps valid values when OPA loses an array slot during rendering.
