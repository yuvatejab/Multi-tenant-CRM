# Backend Take-Home: Lead Filter Query API

**Role:** Backend Engineer (1–2 years experience)  
**Stack alignment:** Multi-tenant CRM microservices (Express + TypeScript + Postgres)  
**Submit:** GitHub repo or zip + short README (setup, decisions, tradeoffs)

---

## 1. Context

You are building part of a multi-tenant CRM. The **Leads** service lets agents search and filter leads with a flexible filter DSL (AND/OR logic, system fields, custom fields stored as EAV).

This take-home asks you to implement a **simplified but realistic** version of that query endpoint in a **standalone** Express service.

What we care about:

- Correct filter semantics
- Multi-tenant data isolation
- Role-based lead visibility
- Clean API design + validation
- Efficient querying (no N+1, no loading the whole table into memory)

---

## 2. Goal

Implement:

```http
POST /api/v1/leads/query?page=1&limit=20&sortBy=createdAt&sortDirection=desc
```

Auth is simulated via request headers (see §5). The handler must:

1. Scope results to the caller’s `tenantId`
2. Apply role-based visibility
3. Apply optional free-text search + structured filters
4. Paginate and sort
5. Return leads with their custom field values hydrated

---

## 3. Suggested project setup

Use whatever you are comfortable with, as long as it is TypeScript + a SQL database.

**Recommended:**

| Piece       | Suggestion                                      |
| ----------- | ----------------------------------------------- |
| Runtime     | Node 20+                                        |
| Framework   | Express                                         |
| Language    | TypeScript                                      |
| DB          | Postgres (preferred) or SQLite                  |
| ORM / query | Drizzle, Prisma, Knex, or raw SQL — your choice |
| Validation  | Zod                                             |

**Starter layout (example):**

```text
lead-query-api/
├── package.json
├── tsconfig.json
├── README.md
├── src/
│   ├── index.ts
│   ├── app.ts
│   ├── middleware/
│   │   ├── auth.ts          # reads headers → currentUser
│   │   └── error-handler.ts
│   ├── errors.ts            # BadRequestError, NotFoundError, etc.
│   ├── db/
│   │   ├── schema.ts
│   │   ├── client.ts
│   │   └── seed.ts
│   ├── types/lead-filter.ts
│   ├── routes/leads.ts
│   ├── controllers/queryLeads.ts
│   └── services/
│       ├── filters.ts       # build filter SQL / clauses
│       └── visibility.ts
```

Provide a `npm run seed` (or equivalent) that loads the sample dataset in §8.

---

## 4. Data model

Implement at least these tables (column names can vary; semantics must match).

### 4.1 `leads`

| Column           | Type           | Notes                           |
| ---------------- | -------------- | ------------------------------- |
| `id`             | UUID           | PK                              |
| `tenant_id`      | UUID           | required; always filter by this |
| `user_id`        | UUID           | creator                         |
| `name`           | string         | required                        |
| `phone`          | string         | required                        |
| `country_code`   | string         | e.g. `+91`                      |
| `e164`           | string         | `country_code + phone`          |
| `email`          | string \| null |                                 |
| `assigned_to`    | UUID \| null   | agent user id                   |
| `follow_up_date` | date \| null   |                                 |
| `created_at`     | timestamptz    |                                 |
| `updated_at`     | timestamptz    |                                 |


### 4.2 `custom_fields`

| Column      | Type    | Notes                                               |
| ----------- | ------- | --------------------------------------------------- |
| `id`        | UUID    | PK — this is `fieldId` in filters for custom fields |
| `tenant_id` | UUID    |                                                     |
| `label`     | string  | e.g. `City`                                         |
| `type`      | string  | e.g. `string`, `number`, `date`, `boolean`          |
| `status`    | boolean | ignore inactive fields in filters if easy           |

### 4.3 `lead_custom_field_values` (EAV)

| Column     | Type | Notes                    |
| ---------- | ---- | ------------------------ |
| `id`       | UUID | PK                       |
| `lead_id`  | UUID | FK → leads               |
| `field_id` | UUID | FK → custom_fields       |
| `value`    | text | store all values as text |

**Constraint:** unique `(lead_id, field_id)`.

Custom field filters should use `EXISTS` / `NOT EXISTS` subqueries against this table (or an equivalent join strategy that does not explode rows incorrectly).

---

## 5. Auth simulation

Do **not** implement JWT/gateway. Simulate identity with headers:

```http
x-tenant-id: <uuid>
x-user-id: <uuid>
x-user-role: owner | admin | manager | agent
```

Middleware should attach:

```ts
type CurrentUser = {
  tenantId: string;
  userId: string;
  role: 'owner' | 'admin' | 'manager' | 'agent';
};
```

Missing headers → `401` with a clear message.

### Role visibility (required)

| Role                        | Sees                                       |
| --------------------------- | ------------------------------------------ |
| `owner`, `admin`, `manager` | All leads in the tenant                    |
| `agent`                     | Only leads where `assigned_to = x-user-id` |

---

## 6. API contract

### Request

```http
POST /api/v1/leads/query?page=1&limit=20&sortBy=createdAt&sortDirection=desc
Content-Type: application/json
x-tenant-id: ...
x-user-id: ...
x-user-role: ...
```

**Query params**

| Param           | Default     | Rules                         |
| --------------- | ----------- | ----------------------------- |
| `page`          | `1`         | integer ≥ 1                   |
| `limit`         | `20`        | integer 1–100                 |
| `sortBy`        | `createdAt` | `createdAt` \| `followUpDate` |
| `sortDirection` | `desc`      | `asc` \| `desc`               |

Invalid `sortBy` / `sortDirection` → `400`.

**Body**

```ts
type FilterFieldType = 'string' | 'number' | 'date' | 'boolean';

type FilterCondition =
  | 'is'
  | 'is not'
  | 'contain'
  | 'does not contain'
  | 'starts with'
  | 'ends with'
  | 'before'
  | 'after'
  | 'greater than'
  | 'less than'
  | 'is empty'
  | 'is not empty';

type LeadFilter = {
  fieldId: string;
  fieldType: FilterFieldType;
  condition: FilterCondition;
  value?: string;
  inputType?: 'text' | 'select' | 'multiselect' | string;
};

type QueryLeadsBody = {
  q?: string;                 // free-text search
  logic?: 'AND' | 'OR';       // default AND when filters present
  filters?: LeadFilter[];
};
```

**Example body**

```json
{
  "q": "ram",
  "logic": "AND",
  "filters": [
    {
      "fieldId": "assignedTo",
      "fieldType": "string",
      "condition": "is",
      "value": "11111111-1111-1111-1111-111111111111,22222222-2222-2222-2222-222222222222",
      "inputType": "multiselect"
    },
    {
      "fieldId": "followUpDate",
      "fieldType": "date",
      "condition": "before",
      "value": "2026-08-01"
    },
    {
      "fieldId": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      "fieldType": "string",
      "condition": "contain",
      "value": "Chennai"
    }
  ]
}
```

### System field IDs

Treat these `fieldId` values as **system columns** on `leads`:

| `fieldId`      | Column           | Notes                                |
| -------------- | ---------------- | ------------------------------------ |
| `name`         | `name`           | string ops                           |
| `phone`        | `phone`          | string ops                           |
| `email`        | `email`          | nullable string                      |
| `assignedTo`   | `assigned_to`    | agent UUID(s); see multiselect rules |
| `createdBy`    | `user_id`        | agent UUID(s)                        |
| `followUpDate` | `follow_up_date` | date ops                             |
| `createdAt`    | `created_at`     | date/time ops (`before` / `after`)   |
| `updatedAt`    | `updated_at`     | date/time ops                        |

Any other `fieldId` is a **custom field UUID** and must query `lead_custom_field_values`.

### Free-text search `q`

If `q` is non-empty after trim, match leads where **any** of these ILIKE `%q%`:

- `name`
- `phone`
- `email`
- `e164`

Combine with filters using **AND** (search group AND filter group).

### Filter logic

- `logic: "AND"` → all filter conditions must match
- `logic: "OR"` → any filter condition may match
- Empty `filters` / missing `filters` → no structured filter clause
- Unsupported condition for a field type → `400`

### Operator expectations (minimum to implement)

#### Strings (`name`, `phone`, `email`, custom string)

| Condition          | Behavior                                                                        |
| ------------------ | ------------------------------------------------------------------------------- |
| `is`               | case-insensitive equality                                                       |
| `is not`           | case-insensitive inequality (null email should still be considered “not equal”) |
| `contain`          | `ILIKE %value%`                                                                 |
| `does not contain` | `NOT ILIKE %value%` (null-safe for nullable cols)                               |
| `starts with`      | `ILIKE value%`                                                                  |
| `ends with`        | `ILIKE %value`                                                                  |
| `is empty`         | null or empty string                                                            |
| `is not empty`     | non-null and non-empty                                                          |

#### Agents (`assignedTo`, `createdBy`)

- `inputType: "multiselect"` → `value` is comma-separated UUIDs; `is` / `contain` means **matches any**
- `is not` / `does not contain` means **matches none** (for nullable `assignedTo`, null rows count as not matching a specific agent)
- `is empty` / `is not empty` only meaningful for `assignedTo`

#### Dates (`followUpDate`, `createdAt`, `updatedAt`)

| Condition                   | Behavior                                              |
| --------------------------- | ----------------------------------------------------- |
| `before`                    | `< value`                                             |
| `after`                     | `> value`                                             |
| `is`                        | same calendar day / exact date match for date columns |
| `is empty` / `is not empty` | null checks                                           |

Accept `YYYY-MM-DD` for date fields. Invalid date strings → `400`.

#### Numbers / booleans (custom fields)

Implement a reasonable subset:

- number: `is`, `greater than`, `less than`, empty checks
- boolean: `is` with `true` / `false`

Cast carefully from the text EAV `value` column.

#### Custom field string filters

Use `EXISTS` / `NOT EXISTS` on `(lead_id, field_id)`:

- `contain` → value `ILIKE %v%`
- `is` → case-insensitive equality
- `is empty` → no row for that field (or empty value — pick one rule and document it)

### Response shape

**Success `200`**

```json
{
  "status": "success",
  "message": "Leads fetched successfully",
  "data": [
    {
      "id": "...",
      "tenantId": "...",
      "userId": "...",
      "name": "Ram Kumar",
      "phone": "9876543210",
      "countryCode": "+91",
      "e164": "+919876543210",
      "email": "ram@example.com",
      "assignedTo": "...",
      "followUpDate": "2026-08-10",
      "createdAt": "...",
      "updatedAt": "...",
      "customFields": [
        {
          "fieldId": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
          "label": "City",
          "value": "Chennai"
        }
      ]
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "totalRecords": 42,
    "totalPages": 3
  }
}
```

**Error**

```json
{
  "message": "sortBy must be \"followUpDate\" or \"createdAt\"",
  "statusCode": 400
}
```

Use consistent error middleware. Suggested classes: `BadRequestError` (400), `UnauthenticatedError` (401), `UnauthorizedError` (403) if you add permission checks, `NotFoundError` (404).

---

## 7. Functional requirements checklist

### Must have

- [ ] `POST /api/v1/leads/query` as specified
- [ ] Header-based auth + tenant scoping on **every** query
- [ ] Role visibility (`agent` vs privileged roles)
- [ ] AND/OR filter logic
- [ ] System field filters for at least: `name`, `email`, `assignedTo`, `followUpDate`
- [ ] Custom field filters via EAV (`EXISTS`)
- [ ] Free-text `q` search
- [ ] Pagination (`page`, `limit`) + `meta.totalRecords` / `totalPages`
- [ ] Sorting by `createdAt` / `followUpDate` (nulls last for follow-up when sorting ASC is a nice touch)
- [ ] Zod (or equivalent) request validation
- [ ] Hydrate custom fields for returned leads **without N+1 queries**
- [ ] README with setup, how to seed, example curls, and design notes

### Nice to have (bonus, not required)

- [ ] `id`-then-hydrate pattern: select matching IDs with filters/sort/limit, then fetch full rows by `IN (...)` preserving order
- [ ] Multiselect exact-match semantics for custom fields
- [ ] SQL injection safety demonstrated (parameterized queries only)
- [ ] Brief note on indexes you would add for production filter load
- [ ] OpenAPI / Swagger snippet for the endpoint

### Out of scope

- API gateway / JWT / Redis rate limiting
- WhatsApp, chat, campaigns, RabbitMQ, SQS
- Bulk upload
- Tags / custom tabs / follow-up “today|pending” tab presets (unless you want bonus credit)
- Real frontend integration

---

## 8. Seed data (provide in repo)

Include at least **two tenants**. Example:

### Tenant A — `t-aaa...`

| Lead | Name      | Phone      | Assigned to | Follow-up  | City (custom) |
| ---- | --------- | ---------- | ----------- | ---------- | ------------- |
| L1   | Ram Kumar | 9000000001 | Agent A1    | 2026-08-10 | Chennai       |
| L2   | Ramesh    | 9000000002 | Agent A1    | 2026-07-01 | Madurai       |
| L3   | Priya     | 9000000003 | Agent A2    | null       | Chennai       |
| L4   | Anand     | 9000000004 | null        | 2026-08-15 | Coimbatore    |
| L5   | Sita      | 9000000005 | Agent A2    | 2026-08-01 | Chennai       |

Custom field: `City` with a fixed UUID (document it in README).

### Tenant B — `t-bbb...`

A few leads that must **never** appear when querying as Tenant A.

Document the exact UUIDs used for tenants, agents, and the City field in your README so reviewers can curl easily.

### Expected behaviors (for your own verification)

Use the seed + curls to confirm:

1. Tenant A never returns Tenant B leads
2. Agent A1 only sees L1, L2
3. Admin sees all Tenant A leads
4. `City contain Chennai` AND `assignedTo is Agent A2` → L3, L5
5. `name contain Ram` OR `name contain Sita` → L1, L2, L5
6. Empty filters return paginated tenant-visible leads
7. `q=9000000003` finds Priya
8. Multiselect `assignedTo` with two agent IDs returns the union of their leads
9. Invalid operator (e.g. `greater than` on `name`) → `400`
10. Missing auth headers → `401`
11. `limit=2&page=2` returns the correct slice + meta

---

## 9. Implementation hints

These patterns work well for this problem — following them is a plus, not a hard requirement.

1. **Build a clause list**, then `AND` them together:
   - always `tenant_id = ?`
   - optional visibility clause
   - optional `(search) AND/OR (filters)` group
2. Put filter DSL compilation in a pure module (`buildLeadFilterClause(filters, logic, tenantId)`).
3. Prefer parameterized SQL. Never concatenate raw user strings into SQL.
4. For custom fields, correlate on `lead_id = leads.id` and match `field_id`.
5. Count total matching rows separately from the page fetch.
6. Keep controllers thin; keep filter logic in its own module.

---

## 10. Deliverables

1. Source code in a public/private repo (or zip)
2. `README.md` containing:
   - How to install, migrate/seed, and run the server
   - Example `curl` commands for 2–3 scenarios
   - Design decisions (ORM choice, empty-value semantics, any shortcuts)
   - Time spent and what you would improve with another day

**Do not** include secrets or production credentials. Stub small error helpers yourself.

---

## 11. Evaluation rubric

| Area             | Weight | What “good” looks like                                                   |
| ---------------- | ------ | ------------------------------------------------------------------------ |
| Correctness      | 40%    | Filter/search/visibility/tenant rules match the spec; edge cases handled |
| Query design     | 25%    | No N+1; sensible SQL; pagination correct                                 |
| API & validation | 15%    | Clear 4xx messages; Zod schemas; consistent response envelope            |
| Code quality     | 15%    | Readable modules, typed models, no god-file                              |
| Communication    | 5%     | README explains tradeoffs honestly                                       |

**Strong hire signal:** correct AND/OR + EAV custom filters + agent visibility.  
**Bonus signal:** id-then-hydrate, thoughtful indexes note, clean clause builder.

---

## 12. Example curls

```bash
# Admin: City contains Chennai AND assigned to Agent A2
curl -s -X POST 'http://localhost:3000/api/v1/leads/query?page=1&limit=20' \
  -H 'content-type: application/json' \
  -H 'x-tenant-id: TENANT_A_ID' \
  -H 'x-user-id: ADMIN_USER_ID' \
  -H 'x-user-role: admin' \
  -d '{
    "logic": "AND",
    "filters": [
      {
        "fieldId": "CITY_FIELD_ID",
        "fieldType": "string",
        "condition": "contain",
        "value": "Chennai"
      },
      {
        "fieldId": "assignedTo",
        "fieldType": "string",
        "condition": "is",
        "value": "AGENT_A2_ID",
        "inputType": "multiselect"
      }
    ]
  }'

# Agent: should only see own assigned leads
curl -s -X POST 'http://localhost:3000/api/v1/leads/query?page=1&limit=20&sortBy=followUpDate&sortDirection=asc' \
  -H 'content-type: application/json' \
  -H 'x-tenant-id: TENANT_A_ID' \
  -H 'x-user-id: AGENT_A1_ID' \
  -H 'x-user-role: agent' \
  -d '{ "q": "Ram" }'
```

---

## 13. Questions?

If something in the spec is ambiguous, choose a reasonable behavior, **document it in the README**, and stay consistent. We prefer clear judgment over emailing for every edge case.

Good luck — we’re excited to see how you approach real CRM query problems.
