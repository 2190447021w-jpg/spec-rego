# L068-walk at 45fe1dd

Implemented the walk relation in `src/builtins/walk.js` with root-first depth-first traversal, frozen path snapshots, sorted object and set traversal, and direct lookup for fixed path keys. Added tests in `test/L068-walk.js`. No core changes.

- Public examples improved from 975 passes and 1,197 failures to 986 passes and 1,186 failures. No regressions. All results outside L068 stayed identical.
- L068 passed 11 of 14. Examples 1 and 2 stop at the L054-types stub. Example 11 stops at the L059-search stub.
- All 199 distinct extra cases matched local OPA v1.23.0, including 30 errors. They covered scalars, mixed collections, exact numbers, bound and computed patterns, false results, strict errors, rules and a 220-level document.
- The full gate passed. Both JS files had zero ESLint errors or warnings. Dependency-cruiser found zero violations in 188 modules. jscpd found 0 duplicated lines out of 128 new lines.
- The new regression file passed. The repository test run passed 23 files and failed the same four as the baseline (L012, L013, L024 and L037).
- Remaining risks include compositions with unimplemented builtins and queries with several unsafe variables, where repeated OPA runs can report different first errors.

## Public passes/failures by leaf

Each entry gives the leaf number and passes/failures. A 0/0 entry means no public cases.

```
L001 0/0    L002 0/0    L003 0/0    L004 0/0    L005 0/0    L006 0/0    L007 0/0    L008 0/0
L009 0/0    L010 0/0    L011 0/0    L012 0/0    L013 127/0  L014 159/0  L015 93/0   L016 30/0
L017 34/0   L018 32/0   L019 41/0   L020 2/0    L021 13/1   L022 2/1    L023 38/1   L024 10/11
L025 22/0   L026 28/0   L027 10/0   L028 9/0    L029 53/0   L030 13/0   L031 0/0    L032 0/0
L033 0/0    L034 0/0    L035 0/0    L036 54/0   L037 116/28 L038 31/12  L039 0/15   L040 0/21
L041 8/25   L042 0/19   L043 30/4   L044 0/7    L045 0/19   L046 0/9    L047 0/12   L048 0/9
L049 0/12   L050 0/24   L051 0/41   L052 2/21   L053 0/16   L054 0/28   L055 2/30   L056 0/79
L057 15/25  L058 0/8    L059 0/30   L060 0/50   L061 0/27   L062 0/12   L063 0/24   L064 1/15
L065 0/2    L066 0/9    L067 0/12   L068 11/3   L069 0/12   L070 0/19   L071 0/11   L072 0/25
L073 0/9    L074 0/18   L075 0/7    L076 0/11   L077 0/2    L078 0/6    L079 0/46   L080 0/155
L081 0/24   L082 0/52   L083 0/11   L084 0/4    L085 0/25   L086 0/3    L087 0/13   L088 0/12
L089 0/9    L090 0/3    L091 0/6    L092 0/20   L093 0/12   L094 0/4    L095 0/0    L096 0/5
```
