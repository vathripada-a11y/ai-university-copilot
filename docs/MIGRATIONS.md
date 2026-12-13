# Database Migration Approach

The repository currently has no migration framework.

| Approach | How it works | Advantages | Limitations |
|---|---|---|---|
| Flyway | Versioned SQL scripts run in order | Explicit SQL history, repeatable deployments, strong auditability | Requires framework/configuration and a migration baseline |
| Liquibase | XML/YAML/JSON/SQL changelog describes changes | Rich change types and rollback support | More configuration and tooling; changelog maintenance |
| Current approach | `database/schema.sql` + Hibernate `ddl-auto=update` | Simple for the demo; no extra dependency | `update` is not a migration history and may not safely handle renames/drops |

## Recommendation

Keep the current approach only for development/demo use. For a production deployment, adopt Flyway because its versioned SQL scripts are easy to review and execute against MySQL.

Until a migration framework is introduced:

- Treat `database/schema.sql` as a manually apply-able baseline that mirrors JPA entities.
- Use `JPA_DDL_AUTO=validate` against an existing schema.
- Use `JPA_DDL_AUTO=update` only in development.
- Do not use `update` as a substitute for reviewed schema changes.
- Do not add Flyway or Liquibase dependencies to this repository without a separate migration rollout plan.
