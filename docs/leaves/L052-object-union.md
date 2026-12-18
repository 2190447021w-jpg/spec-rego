# L052 object union

Implemented immutable recursive merges and operand checks in `src/builtins/object-union.js`. Binary union preserves the first key spelling and returns the left operand on whole-object equality. The array form keeps the last key spelling. A non-object replaces the earlier subtree. No core changes.

## Verification on 45fe1dd

- Direct OPA v1.23.0 with `--strict-builtin-errors` for strict cases gave **L052 22 pass / 1 fail** and **1,001 pass / 1,171 fail** overall. Baseline was 980 / 1,192. All 21 changed records now match OPA. No regressions.
- L052.ex23 calls `min`, still a stub in L045. The supplied checker reports 993 / 1,179 overall and 19 / 4 for L052. Its generator uses `--strict`, so ex10, ex11 and ex17 expect empty results. The implementation matches OPA’s exact runtime errors under the design’s flag.
- All 847 extra cases passed against OPA, including 53 targeted cases, 720 generated merges, 64 operand checks and 10 depth/width cases. All 8 cases in `test/L052-object-union.js` also passed against OPA and the implementation.
- The full gate passed for both files, with zero lint warnings or errors, zero bans, zero violations across 188 modules and 0 of 44 new source lines duplicated.
- Node tests with `--test-isolation=none` passed 255 and failed 7. The same seven failures occurred on the original head in L012, L013, L024 and L037.
- Hidden cases remain unverified. The main risks are dependencies on other stubs and recursion beyond the design’s few hundred levels. Tested to depth 300 and arrays of 5,000 objects.

## Public examples by leaf

Direct OPA pass/fail counts follow. The supplied checker differed only for L038 31/12, L043 31/3, L052 19/4.

```
L013 127/0   L014 159/0   L015 93/0    L016 30/0    L017 34/0    L018 32/0
L019 41/0    L020 2/0     L021 13/1    L022 2/1     L023 38/1    L024 10/11
L025 22/0    L026 28/0    L027 10/0    L028 9/0     L029 53/0    L030 13/0
L036 54/0    L037 116/28  L038 38/5    L039 0/15    L040 0/21    L041 8/25
L042 0/19    L043 29/5    L044 0/7     L045 0/19    L046 0/9     L047 0/12
L048 0/9     L049 0/12    L050 0/24    L051 0/41    L052 22/1    L053 0/16
L054 0/28    L055 2/30    L056 0/79    L057 15/25   L058 0/8     L059 0/30
L060 0/50    L061 0/27    L062 0/12    L063 0/24    L064 1/15    L065 0/2
L066 0/9     L067 0/12    L068 0/14    L069 0/12    L070 0/19    L071 0/11
L072 0/25    L073 0/9     L074 0/18    L075 0/7     L076 0/11    L077 0/2
L078 0/6     L079 0/46    L080 0/155   L081 0/24    L082 0/52    L083 0/11
L084 0/4     L085 0/25    L086 0/3     L087 0/13    L088 0/12    L089 0/9
L090 0/3     L091 0/6     L092 0/20    L093 0/12    L094 0/4     L096 0/5
```
