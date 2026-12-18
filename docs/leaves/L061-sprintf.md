# L061-sprintf on 45fe1dd

Implemented Go format verbs, flags, indexed and dynamic width and precision, Unicode padding, bytewise hex, quoting, numeric rounding and diagnostics. Shared core changes let `.0` reach the builtin in ex17 and preserve spellings such as `-.5` in Rego text while retaining valid JSON numbers.

- **Public examples** — L061 passed 20 and failed 7. L044-sum-product blocks ex1 and ex2. L039-rounding blocks ex5, ex6, ex8, ex11 and ex12. All 29 affected strings matched when tested separately with OPA supplying those numeric operands.
- **Full tree** — 995 passed, 1,177 failed, 20 gained, zero regressions. All other leaves retained their pass counts. The seven pre-existing unit failures in L012, L013, L024 and L037 also reproduced on the original head.
- **Extra checks** — 120/120 end-to-end cases matched OPA v1.23.0, including strict errors. The leaf test retains 39 cases. A separate sweep of 173,244 formats and argument lists had zero mismatches.
- **Gate** — passed the campaign's `runGate` with zero ESLint errors or warnings, zero dependency violations across 191 modules and 0% duplication.
- **Hidden-case risks** — dependencies that still throw stub errors, Unicode table differences between JS and Go, and the nondeterministic address printed by Go's `%p` on a big integer. The formatter does not emulate process addresses.

## Public passes/failures by leaf

Only leaves with public cases are listed.

| Leaf P/F | Leaf P/F | Leaf P/F | Leaf P/F | Leaf P/F |
| --- | --- | --- | --- | --- |
| L013 127/0 | L029 53/0 | L050 0/24 | L066 0/9 | L082 0/52 |
| L014 159/0 | L030 13/0 | L051 0/41 | L067 0/12 | L083 0/11 |
| L015 93/0 | L036 54/0 | L052 2/21 | L068 0/14 | L084 0/4 |
| L016 30/0 | L037 116/28 | L053 0/16 | L069 0/12 | L085 0/25 |
| L017 34/0 | L038 31/12 | L054 0/28 | L070 0/19 | L086 0/3 |
| L018 32/0 | L039 0/15 | L055 2/30 | L071 0/11 | L087 0/13 |
| L019 41/0 | L040 0/21 | L056 0/79 | L072 0/25 | L088 0/12 |
| L020 2/0 | L041 8/25 | L057 15/25 | L073 0/9 | L089 0/9 |
| L021 13/1 | L042 0/19 | L058 0/8 | L074 0/18 | L090 0/3 |
| L022 2/1 | L043 30/4 | L059 0/30 | L075 0/7 | L091 0/6 |
| L023 38/1 | L044 0/7 | L060 0/50 | L076 0/11 | L092 0/20 |
| L024 10/11 | L045 0/19 | L061 20/7 | L077 0/2 | L093 0/12 |
| L025 22/0 | L046 0/9 | L062 0/12 | L078 0/6 | L094 0/4 |
| L026 28/0 | L047 0/12 | L063 0/24 | L079 0/46 | L096 0/5 |
| L027 10/0 | L048 0/9 | L064 1/15 | L080 0/155 |  |
| L028 9/0 | L049 0/12 | L065 0/2 | L081 0/24 |  |
