# Resolve IT – Interview Guide

Read this in order tonight. Each chapter is short, has an example, and ends with something you can say out loud.

---

## Chapter 1 – The project in 30 seconds (memorise this)

> "Resolve IT is a hospitality management web portal I built using HTML, CSS and JavaScript. In hospitals, patients often have small but important problems – a leaking tap, a flickering light, a room that wasn't cleaned – and there is no clear way to report them or see who is fixing them. My portal gives **one login for three users**: patients raise and track complaints, management assigns each complaint to the right resolver, and resolvers mark work completed. When a resolver completes the work, the patient's tracker shows **Completed** and the patient can give a star rating and feedback."

---

## Chapter 2 – The problem and why it matters

- **Problem:** complaints are told verbally to nurses, get forgotten, nobody knows the status, and management has no data.
- **Solution:** one digital portal with a clear workflow and a record of everything.
- **Benefit to each user**
  - Patient → transparency (can see exactly what is happening)
  - Management → control (assigns, monitors, sees ratings)
  - Resolver → clarity (sees only his own work)

**Example to use:** *"Mr. Ravi in room 204 reports a leaking tap. Management sees it, assigns it to the plumber Murugan. Murugan starts work, fixes it and clicks Completed. Ravi sees the green Completed tick and rates the service 5 stars."*

---

## Chapter 3 – The three user flows

### Patient
1. Logs in (or creates an account).
2. Fills the complaint form: title, category, ward, room, priority, description.
3. Complaint gets an ID like `RIT-1004` and appears in "My complaints".
4. Tracker shows 4 steps: **Submitted → Assigned → In Progress → Completed**.
5. When Completed, a feedback box (stars + comment) appears.

### Management
1. Sees stats: total, waiting for assignment, in progress, completed, average rating.
2. In the table, each complaint has a dropdown that lists **only the matching resolver type** (water → plumber, electrical → electrician, cleaning → cleaner, furniture → carpenter).
3. Clicks **Assign**. Or clicks **Auto-assign** to assign all new complaints to the least busy resolver of the right type.
4. Reads feedback and the resolver performance table.

### Resolver
1. Sees **only** complaints assigned to him, with counts (to start / in progress / completed).
2. Clicks **Start work** → status becomes In Progress.
3. Adds an optional note and clicks **Mark as completed**.
4. Later sees the patient's feedback on that complaint.

---

## Chapter 4 – Why HTML, CSS and JavaScript only

| Technology | Role in the project |
|-----------|--------------------|
| HTML | Structure of the 4 pages (forms, tables, containers) |
| CSS | Look and feel – NEAM black & white theme, rounded cards, soft grey inputs, modal, status badges, tracker, responsive layout |
| JavaScript | All behaviour – login, saving complaints, assigning, status changes, rendering lists |

**Why no framework?** "I wanted to build my fundamentals first – DOM manipulation, events, storage, and state handling. A framework hides these. Once the fundamentals are strong, moving to React is easy." (Honest and a good answer.)

---

## Chapter 5 – The files, one by one

| File | Purpose |
|------|---------|
| `index.html` | Branded login page: role selector (Patient / Management / Resolver), email + password, remember me, patient sign-up |
| `patient.html` | Patient page skeleton (New Complaint button, modal form, list container) |
| `management.html` | Management page skeleton (stats, table, performance table) |
| `resolver.html` | Resolver page skeleton (stats + list) |
| `style.css` | One stylesheet for all pages, built on CSS variables (colours, radius) so the theme can change in one place |
| `images/logo.png`, `images/login-bg.jpg` | Brand logo and login background |
| `app.js` | All logic in 7 labelled sections |
| `README.md` | GitHub front page |
| `INTERVIEW_GUIDE.md` | This file |

**Why one `app.js`?** Pages share a lot (database functions, login session, header, toast messages). One file avoids duplicating code. Each page is identified with `<body data-page="patient">` and `app.js` runs the matching function at the bottom.

---

## Chapter 6 – How `app.js` works (section by section)

### Section 1 – Constants and helpers
- `CATEGORIES` maps a complaint type to a resolver type:
  ```js
  'Water / Plumbing': { resolver: 'Plumber', icon: '💧' }
  ```
  This one object is the **rule behind "water complaints go to the plumber"**.
- `STATUS_FLOW = ['Submitted','Assigned','In Progress','Completed']` is the workflow order. The tracker is drawn from it.
- `esc()` escapes special characters so that if someone types `<script>` in a complaint, it shows as text and does not run (basic XSS protection).

### Section 2 – The "database"
- There is no server, so data is stored in **localStorage** (browser storage that survives refresh).
- Everything is one object:
  ```js
  { counter: 1003, users: [...], complaints: [...] }
  ```
- `loadDB()` reads and parses it; `saveDB(db)` stringifies and writes it. If nothing exists the first time, it creates **demo data** (`seedData()`).
- A complaint looks like this:
  ```js
  { id:'RIT-1001', patientId:'u1', category:'Water / Plumbing', status:'Completed',
    assignedTo:'r1', history:[...], feedback:{rating:5, comment:'Great'} }
  ```
- `assignedTo` links a complaint to a resolver's id – like a **foreign key** in SQL.

### Section 3 – Session and shared UI
- After login, the user is saved in **sessionStorage** (cleared when the tab closes; separate per tab).
- `requireRole('patient')` is a **route guard**: if you open `management.html` without logging in as management, you are sent back to login.
- `mountHeader()` draws the blue top bar with the user's name and the Logout button, so the header is written only once.
- `assign()` is shared by manual and auto assignment.

### Section 4 – Login
- Clicking a role button in the segmented control sets the `role` variable. On submit, the code searches `db.users` for a user with the same role, email and password. "Remember me" saves only the email in localStorage to pre-fill next time.
- Patients can also **register** (new user pushed into `db.users`).
- Demo credential chips fill the form in one click – useful for your demo.

### Section 5 – Patient page
- "New Complaint" opens a modal (CSS class `open` toggled by JS; closes with Cancel, Esc or a click outside).
- Form submit → creates a complaint object → `db.complaints.unshift(...)` (adds at top) → `saveDB` → `render()`.
- `render()` filters complaints where `patientId === user.id`, so a patient sees **only his own complaints**.
- The **search box** filters by ID, title or category (works like "track order").
- Feedback saves `{rating, comment}` into the complaint.

### Section 6 – Management page
- The resolver dropdown for each row is built with:
  ```js
  db.users.filter(u => u.role==='resolver' && u.specialty === CATEGORIES[c.category].resolver)
  ```
  So a water complaint can only be given to a plumber.
- **Auto-assign:** for each `Submitted` complaint, find resolvers of the right type, **sort by current active workload**, pick the first (least busy).
- Sorting: new unassigned complaints first, then by priority (Emergency → Low).
- Performance table: for each resolver counts assigned, completed and average rating.

### Section 7 – Resolver page
- Shows only `c.assignedTo === user.id`.
- Buttons change the `status` and add a line to `history`.
- When status becomes `Completed`, the patient's page shows the green tick the next time it renders, and the feedback box appears.

---

## Chapter 7 – Key JavaScript concepts used (be ready to explain any)

| Concept | Where it appears | One-line explanation |
|---------|------------------|---------------------|
| DOM selection | `$('#list')` | Finds an element on the page |
| Template literals | `` `<div>${c.title}</div>` `` | Builds HTML strings with variables inside |
| Array methods | `filter`, `map`, `find`, `sort`, `some` | Filter data, transform to HTML, search, order |
| Event delegation | one click listener on `#list` | One listener handles buttons of all cards, even those added later |
| localStorage | `saveDB` / `loadDB` | Permanent browser storage (strings only → `JSON.stringify/parse`) |
| sessionStorage | login session | Temporary storage, cleared on tab close |
| `FormData` | complaint form | Reads all form fields easily |
| `data-*` attributes | `data-action="start"`, `data-id` | Pass info from HTML to JS |
| `storage` event | `liveRefresh` | Updates a page when another tab changes data |
| Optional chaining `?.` | resolver page | Safe access if a value is missing |

**Event delegation example (very commonly asked):**
"Cards are created dynamically, so I can't attach a listener to each button in advance. I attach **one** listener to the parent, and use `e.target.closest('[data-action]')` to find which button was clicked."

---

## Chapter 8 – The 5-minute demo script

Open the project in **two tabs**.

1. **Tab 1 – Patient** (`patient@neam.com / patient123`). Show the 3 sample complaints and the tracker. Raise a new complaint: "AC not working", category Electrical. Point out the new ID and "Submitted" status.
2. **Tab 2 – Management** (`admin@neam.com / admin123`). Show the new complaint at the top in amber "Submitted". Show the dropdown only lists electricians. Click **Assign**. (Optionally show Auto-assign with a cleaning complaint.)
3. Back in **Tab 1**: the status moved to Assigned *without refresh* (live update).
4. **Tab 3 – Resolver** (`electrician@neam.com / electrician123`). Show the job count. Click **Start work**, then add a note and **Mark as completed**.
5. **Tab 1**: tracker is green, note shown, feedback box appears. Give 5 stars and a comment.
6. **Tab 2**: show the rating in the table and the resolver performance table.

Finish with: *"The whole cycle – raise, assign, resolve, feedback – happens in one portal."*

---

## Chapter 9 – HR interview questions with sample answers

**1. Tell me about your project.** → Use the 30-second answer from Chapter 1.

**2. Why did you choose this project?** → "Hospitals depend on small services working well, and patients rarely have a way to report issues and see progress. It was a real problem and let me practise a full flow with different user roles."

**3. What was your role?** → Say what is true: "I designed and built the frontend – the pages, styling and JavaScript logic." (If it was a team project, name your exact part.)

**4. What was the biggest challenge?** → "Keeping all three roles in sync using only the browser. I solved it with a single data object in localStorage and one status workflow, so every page reads the same source of truth."

**5. What did you learn?** → "DOM manipulation, event handling, how to structure data, how to separate roles, and how to think from the user's side – patient, manager and resolver need very different screens."

**6. How did you handle security?** → "It is a frontend demo, so security is limited. I escape user input to stop script injection and use a route guard so a user can't open another role's page. In a real system I'd hash passwords and authenticate on the server."

**7. What would you improve?** → "Add a real backend and database, JWT login, notifications by email/SMS, image upload for complaints, SLA timers for emergency complaints, and charts for management."

**8. Why not React?** → See Chapter 4.

**9. How did you test it?** → "I tested each role's flow manually end to end, tested empty states, invalid login, and several complaints at the same time across two tabs."

**10. How would this work in a real hospital?** → "Same workflow, but the data would live in a database behind an API, users would log in with hospital credentials, and resolvers would get mobile notifications."

**11. How did you manage time / teamwork?** → Answer from your real experience; keep it specific.

**12. Where do you see yourself in 5 years?** → Normal HR answer: growing into a full-stack / AI-focused developer. (Your background in Java and your interest in AI tooling fit well.)

---

## Chapter 10 – Technical questions you may get

**Q: Where is the data stored?**
In the browser's localStorage as a JSON string. It is per-browser and per-device, which is why a real version needs a backend.

**Q: What if two people use it at the same time?**
In this demo they'd each have their own browser storage. With a backend database, both would see the same data. (Tabs in the same browser stay in sync through the `storage` event.)

**Q: Difference between localStorage and sessionStorage?**
localStorage stays until cleared; sessionStorage is cleared when the tab closes. I used localStorage for data and sessionStorage for the login session.

**Q: How does the tracker know which step is active?**
`STATUS_FLOW.indexOf(status)` gives the index. Steps before it are "done" (green), the matching one is "current" (blue), the rest are grey. If the status is Completed, all steps are done.

**Q: How do you stop a water complaint going to an electrician?**
The `CATEGORIES` object maps each category to a resolver type, and the dropdown filters resolvers using it.

**Q: What is `JSON.stringify` / `JSON.parse` for?**
Storage can only hold strings, so I convert my object to a string to save it and back to an object to use it.

**Q: What is responsive design and did you use it?**
Layout adapts to screen size. I used CSS Grid/Flexbox and a media query so on mobile the two-column layout becomes one column.

**Q: If you had a Java backend, how would you connect it?**
Replace `loadDB/saveDB` with `fetch()` calls to REST endpoints (e.g. Spring Boot: `POST /complaints`, `PUT /complaints/{id}/assign`), with a database like MySQL behind it.

---

## Chapter 11 – Honest answers beat perfect answers

- If you don't know something, say: "I haven't used that yet, but here is how I would approach it."
- Do **not** claim features that aren't there (real-time server notifications, database, etc.). Say it is a **frontend project with simulated storage** – that is perfectly acceptable for a frontend interview.
- **Before the interview:** open every file once, run the demo script twice, and be able to point to these three places in `app.js`: `CATEGORIES`, `assign()`, and the click handler in `initResolver()`.
- Change something small yourself (for example a colour in `style.css`, or add a new category in `CATEGORIES`). Having made one change yourself makes the rest easier to talk about.

## Resume line

> **Resolve IT – Hospitality Management (Frontend)** | HTML, CSS, JavaScript
> Built a single portal for patients, resolvers and management to raise, assign, track and close hospital complaints, with role-based pages, status tracking and a patient feedback system.


## Bonus chapter – Talking about the UI design

- **Design language:** black primary buttons, soft grey input fields, rounded white cards, small coloured status badges – a clean, modern healthcare look that matches the NEAM brand.
- **CSS variables** (`--primary`, `--input-bg`, `--radius`) at the top of `style.css` control the whole theme.
- **Why a modal for the complaint form?** The patient stays on their complaints page; the form appears only when needed, so the tracker is always the main focus.
- **Login screen:** brand logo, a blurred hospital photo behind the card, and a role selector so one screen serves all three user types.
- **Responsive:** on phones the background fades, the two-column form fields stack, and tables scroll sideways.
