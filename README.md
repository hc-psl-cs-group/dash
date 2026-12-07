# dash

## Question data and navigation

The four parent groups organize the nine original category labels. See [category-hierarchy.json](public/category-hierarchy.json) for the mapping. Parent groups have no scores; Security culture displays leadership (26–27) and monitoring (29) separately. Item 9 belongs to Information handling; items 28 and 30 belong to Training and policy.

Question wording, answer options, category membership and the practice quiz are generated from the companion docs repository:

```sh
python3 scripts/sync-question-sets.py --docs ../docs
sh scripts/check-question-docs.sh ../docs
```

The docs checkout must contain the matching hierarchy revision. Use its actual path if it is not a sibling checkout. `--check` detects differences without changing files. Original question IDs and `sourceCategory` retain the source mapping.

The new question 30 explicitly concerns a security review. The independently deployed survey frontend also needs this wording before a study uses this revision. Generating dashboard data does not deploy or update that application.
