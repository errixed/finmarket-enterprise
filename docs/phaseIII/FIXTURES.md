# Phase III Development Fixtures

## 1. Seed Command

```bash
docker compose exec \
  -e ALLOW_DEV_SEED=true \
  -e 'DEV_SEED_PASSWORD=Password123!' \
  backend npm run seed:dev
```

The seed is restricted to explicitly authorized
development environments with mock delivery providers.

## 2. Accounts

| Email | Role |
|---|---|
| admin@example.com | Administrator |
| advisor@example.com | Financial Advisor |
| advisor2@example.com | Financial Advisor |
| specialist@example.com | Marketing Specialist |
| specialist2@example.com | Marketing Specialist |
| inactive@example.com | Inactive Marketing Specialist |

The supplied development password is used for newly
created accounts.

Existing account passwords are preserved.

## 3. Advisor Profiles

James Wilson:

- Retirement Planning
- Investment Planning
- Financial Planning
- Online, In Person and Phone consultations

Sarah Mitchell:

- Wealth Management
- Estate Planning
- Tax Planning
- Online and In Person consultations

## 4. Relationships

| Advisor | Specialist | Status |
|---|---|---|
| James Wilson | Michael Brown | ACCEPTED |
| James Wilson | Emily Davis | PENDING |
| Sarah Mitchell | Michael Brown | DECLINED |
| Sarah Mitchell | Emily Davis | REVOKED |

Michael Brown is assigned to the Development Retirement
Campaign.

## 5. Lead Fixtures

Eight synthetic leads are supplied:

- Six owned by James Wilson
- Two owned by Sarah Mitchell

The records cover all four lead lifecycle statuses,
marketing consent, missing consent and unsubscribe history.

## 6. Campaign Fixtures

Seven campaigns are supplied, covering draft, scheduled,
active, completed and cancelled examples.

Email and Facebook templates are included.

Both advisor ownership and specialist assignment
restrictions can be tested.

## 7. Delivery Fixtures

Six mock delivery records are supplied, covering pending,
sent, failed and cancelled examples.

No real communication is sent during fixture creation.

Delivery providers must remain configured as mock.

## 8. Automation Fixtures

Three rules, four simulated activity events and two
simulated executions are supplied.

Enabled and disabled rules are included.

These records are historical development examples.

Real business event publication must be tested separately
after the outbox publishers are integrated.

## 9. Fixture Counts

| Collection group | Count |
|---|---:|
| Users | 6 |
| Advisor profiles | 2 |
| Relationships | 4 |
| Leads | 8 |
| Templates | 3 |
| Campaigns | 7 |
| Deliveries | 6 |
| Automation rules | 3 |
| Activity events | 4 |
| Automation executions | 2 |

Counts describe the initial seed dataset.

Existing records and records created during development
may increase the actual database counts.

## 10. Discovering IDs

Fixture identifiers must be discovered through API
responses or local database inspection.

```bash
curl http://localhost:8080/api/v1/advisors
```

Never hardcode fixture identifiers into application
screens.

## 11. Repeatability

Normal seed execution preserves existing fixtures,
edited records and passwords.

Conflicting records must not be overwritten.

## 12. Test Database Reset

The seed integration suite requires an empty database
named finmarket_seed_test.

The following command permanently deletes only that
dedicated test database.

```bash
docker compose exec mongodb mongosh \
  finmarket_seed_test --quiet --eval \
  'if (db.getName() !== "finmarket_seed_test") throw new Error("Invalid database"); db.dropDatabase()'
```

Execute only when the database is no longer needed and
is not being used by application workers or other tests.

The primary application database must not be deleted.

## 13. Seed Integration Tests

```bash
docker compose exec \
  -e 'SEED_TEST_MONGO_URI=mongodb://mongodb:27017/finmarket_seed_test?replicaSet=rs0' \
  backend npm run test:seed
```