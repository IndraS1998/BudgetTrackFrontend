
## Introduction

A simple project management app focused on **reporting and visualising budgets and expenditures**. Each project is broken down into a WBS hierarchy, with a budget estimate at every level and actual spending recorded at the lowest level. An overview dashboard visualises the whole project.

**Guiding principle:** keep it simple. Limited time, so favour fewer tables, fewer endpoints and fewer screens.

## Scope Decisions

| #   | Decision                                                                         |
| --- | -------------------------------------------------------------------------------- |
| 1   | Hierarchy is **Project → Phase → Activity → Action** everywhere (UI, API, DB).   |
| 2   | **No computed values are stored.** Totals and % consumption are derived on read. |
| 3   | **One self-referencing table** holds Phase, Activity and Action.                 |
| 4   | **Children's estimates add up to the parent's estimate.**                        |
| 5   | Actual spending lives in an **Expense** table.                                   |
| 6   | **No SaaS, no login, no multi-tenancy for now.** Single-user, single dataset.    |

## Functionalities

- Project creation, description and overall budget estimate
- Phase creation, description and budget estimate
- Activity creation, description and budget estimate
- Action creation, description, type and budget estimate
- Expense recording against an Action
- Overview dashboard per project

## Data Model

### Stored vs. derived

Only **estimates** and **individual expenses** are stored. Everything else is computed by summing up the tree (in SQL or in the API response).

| Derived value | How it is computed |
|---------------|--------------------|
| Action expenditure | Sum of its `Expense.amount` |
| Activity / Phase / Project expenditure | Sum of the expenditures of all descendant Actions |
| % budget consumption | `expenditure / budget_estimate × 100` |
| Allocated | Sum of the direct children's `budget_estimate` |
| Unallocated | `budget_estimate − allocated` |

### Project

| Field | Type | Notes |
|-------|------|-------|
| id | PK | |
| name | text | |
| description | text | |
| budget_estimate | integer / DECIMAL | Never float. Integers are enough for XAF. |

### WorkItem (Phase, Activity and Action in one table)

| Field | Type | Notes |
|-------|------|-------|
| id | PK | |
| project_id | FK → Project | Lets you fetch the whole tree in one query. |
| parent_id | FK → WorkItem, nullable | `NULL` for a Phase. |
| level | enum / smallint | 1 = Phase, 2 = Activity, 3 = Action |
| name | text | |
| description | text | |
| budget_estimate | integer / DECIMAL | |
| type | enum, nullable | `acquisition` or `workmanship`. Only used when `level = 3`. |

Rules:
- A Phase has `parent_id = NULL`, an Activity's parent is a Phase, an Action's parent is an Activity.
- Children's `budget_estimate` values add up to the parent's estimate (see Budget Rules).
- Expenses can only be attached to Actions (`level = 3`).

### Expense

| Field | Type | Notes |
|-------|------|-------|
| id | PK | |
| action_id | FK → WorkItem | Must be a `level = 3` item. |
| amount | integer / DECIMAL | |
| date | date | |
| note | text | Optional. |

This replaces the single editable "actual expenditures" number, so spending history is kept and the dashboard can show spending over time.

### Relationships

```
Project 1 ──< WorkItem (Phase, level 1)
              WorkItem 1 ──< WorkItem (Activity, level 2)
                              WorkItem 1 ──< WorkItem (Action, level 3)
                                              WorkItem 1 ──< Expense
```

## Budget Rules

- Each level has its own estimate.
- The children's estimates add up to the parent's estimate.
- The UI shows **allocated** (sum of children) and **unallocated** (parent minus allocated) on every node.
- Warn, but don't block, if the children exceed the parent.
- **Delete behaviour** (default): block deletion if the item still has children or expenses.

## Tasks

### 1. Database

- [x] Create database
- [x] Create tables: `project`, `work_item`, `expense`
- [x] Create references (FKs: `work_item.project_id`, `work_item.parent_id`, `expense.action_id`)
- [x] Add a tree / rollup query (budget, allocated, unallocated, expenditure, % consumed per node)

### 2. Backend

**Projects**
- [ ] Create project
- [ ] List projects
- [ ] Get project details
- [ ] Edit project (name, description, estimated budget)
- [ ] Delete project

**Work items (Phase / Activity / Action)**

With the single table, one set of endpoints serves all three levels. Pass `level` and `parent_id`.

- [ ] Create work item
- [ ] List work items by parent (children of a Project or of a work item)
- [ ] Get work item details
- [ ] Edit work item (name, description, estimated budget, and `type` for Actions)
- [ ] Delete work item (block if it has children or expenses)
- [ ] Project tree endpoint returning the full hierarchy with rollups

**Expenses**
- [ ] Add expense to an Action
- [ ] List expenses per Action
- [ ] Edit expense
- [ ] Delete expense

**Dashboard**
- [ ] Dashboard endpoint returning aggregated data (see Dashboard below)

### 3. Frontend

- [ ] Create visual artifacts
- [ ] Project list / settings page
- [ ] Project overview (dashboard) page
- [ ] Tree-style management page covering Phase, Activity and Action (one reusable component)
- [ ] Expense form / list on the Action view

### 4. Link both

- [ ] Connect frontend to backend and test end to end

## Dashboard

Keep it to a few visuals:

- **KPI cards:** total budget, total spent, % consumed, unallocated
- **Bar chart:** budget vs. actual per Phase
- **Spending breakdown by Action type:** acquisition vs. workmanship
- **Watch list:** most over-budget or nearly exhausted items
- *(Optional)* spending over time, from `Expense.date`

## Suggested Build Order

1. Schema and the Project / WorkItem CRUD, tested with an API client.
2. Expenses and the rollup query.
3. Tree-style management page covering the Phase, Activity and Action screens.
4. Dashboard.
5. Auth and tenancy: skipped for now, revisit only if the app becomes a SaaS.

## Notes

- Money is stored as integers or `DECIMAL`, never floats.
- Add a currency field on `Project` only if multiple currencies are ever needed.
