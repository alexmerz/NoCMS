# Recheck

Part of the [data format](data-format.md).

Content can become outdated. `recheck` says when to look at it again:

```yaml
recheck: 2027-03-01T00:00:00+01:00
recheckNote: "Prices for 2027"
```

```yaml
recheck: P6M
recheckFrom: 2026-12-25T14:00:00+01:00
```

- **Point in time:** due once, at that time.
- **Period:** an ISO 8601 duration of whole years, months, weeks or days, e.g. `P1Y`, `P6M`, `P2W`, `P90D`. It is due when the period has passed since `recheckFrom`, and starts
  again with every finished check.
- Months and years are calendar months and years at the same local time in the `timeZone` of the website. If the day does not exist, the last day of the month counts: `P6M` from
  August 31 ends on February 28 or 29.
- `recheckFrom` is missing as long as the content was never published. It is set to `firstPublished` with the first publication.
- Ordinary changes do not affect these fields. Only the `recheck` skill moves them, after a check or if the user wants it.

They are never in the output and do not change any date shown to the public.
