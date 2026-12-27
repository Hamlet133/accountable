# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

It should also be intuitive, smart and comfortable, because the salesperson can always go back to the spreadsheet they know. Smart here means doing the work before they ask, with simple rules and no AI. Above all, Accountable remembers for them: what needs doing next, what happened, and what they can do.

If one thing has to be excellent while the rest is only good, it's **what needs doing next**. If something has to be simplified, the charts go first.

### Five sections

- **Dashboard**, the landing page: what needs doing next, then how sales are going at a glance. It leads with one list, in the order to do it, that says why each item is there: the follow-ups that are overdue, due today or coming up, and the open deals with no next step. It goes by date, and when dates are equal, the larger deal comes first. Overdue comes first, then today, then deals with no next step, then what's coming up. Beside it, one graph shows the same next steps at a glance: how soon each is due, and how large its deal is. After them: the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, and recent activity. It should be visually stunning without being overwhelming, with plenty of space. How each one is drawn is the designer's call.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals, and one timeline of everything that has happened with any of them.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card. An open deal with no next step, meaning no follow-up still to do on the deal itself, is marked too, more quietly. Two charts show how sales have gone, month by month: revenue won as a line chart, and deals won as a bar chart.
- **Pipeline**: the deals as cards on a board, one column per stage. Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Deleting asks first, and says what will happen to the records linked to the one being deleted. An organization can't be deleted while it has deals, so won revenue can't disappear by accident.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up: what to do next, in a few words, and the date it's due. A follow-up shows on the dashboard as a task until it's marked done, and marking it done offers to set the next one. Activities can be edited and deleted too.

When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself. These entries can't be edited or deleted, because the sales funnel is worked out from them. They go only when the deal itself is deleted.

When a deal moves to Won or Lost, its close date becomes today, and can still be corrected by hand. When it's won, its main contact also becomes a customer, and Accountable offers a follow-up as the next step, to accept or dismiss. If the move was a mistake, moving the deal back also puts back its close date and its contact's status, and the log keeps both moves.

### History and help, tucked away

Both open from the same small, visible place on the screen, only when asked for, and take nothing away from the work.

- **History**: each deal has a log of every move: when it was made, from which stage to which, who made it, and what else changed with it. With one person and no sign-in, "who" is either the salesperson or Accountable, for the changes it makes by itself, such as the close date of a won deal. The log can't be edited.
- **Help**: every screen can remind the salesperson what they can do there, in a few short, concrete steps. There's no tour when the app opens.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, the organization and the main contact it is with, its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in US dollars, its probability of close, and its expected or actual close date. Each stage has a usual probability of close, and a deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up: what to do, when it's due and whether it's done. An activity can also be only a follow-up, for a step that comes before anything has happened.

### Sample data

Accountable comes with realistic sample data for someone who sells services to small businesses, so every screen looks alive the first time it starts: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), activities with some follow-ups due soon and some overdue, and a few open deals with no next step.

When the salesperson is ready to use their own data, one action in the app clears the sample data. Records they've added themselves are kept. Each empty screen then welcomes them and shows what to add first. Clearing asks first and keeps a copy of the data, and so does the reset command.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- One salesperson: Mariusz, who is also the one building it, using Accountable on their own computer every day. They sell services to small businesses. The rest of the sales team joins later.
- They're used to a spreadsheet, and know where everything is in it. What would send them back to it is an app that feels unfamiliar, overwhelms them, or follows a process that wasn't designed for them.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch. It asks first and keeps a copy of the data.
- The copies kept by clearing and resetting stay on the computer, and the documentation says how to bring one back.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard and the two charts on the Deals page; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Success criteria

1. Someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Someone who has never seen Accountable, so not Mariusz, can look at the dashboard and say, within about ten seconds, what they should do first today and why.
3. The dashboard's list shows every follow-up that's upcoming or overdue until it's marked done, and every open deal with no next step until it's given one. Each follow-up says what to do, the list is in the order described above, and marking a follow-up done offers the next one.
4. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Deleting asks first, and an organization with deals can't be deleted.
5. Clearing the sample data, with nothing else added, leaves every section empty and ready for the salesperson's own records, and it's still clear after a restart. The reset command brings back the sample data. Both ask first and keep a copy, and following the documentation brings a copy back.
6. Contacts can be filtered by status, each record's page shows the records it's linked to, and an organization's page shows the timeline of all its contacts and deals.
7. Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list shows both. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage. Late deals stand out, and open deals with no next step are marked.
8. Moving a deal to Won or Lost sets its close date to today. Winning it also makes its main contact a customer and offers a next step. Moving it back puts back the close date and the contact's status.
9. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and so does an entry for each change of stage. The entries for changes of stage can't be edited or deleted, and the deal's log shows when each move was made, from which stage to which, and by whom.
10. The figures on the dashboard and in the Deals page's charts match the data, and they reflect a deal marked won or a new follow-up.
11. Help for each screen is in the same place every time, and nothing opens by itself to explain the app.
12. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a graph of the next steps and a visual of the pipeline, and what needs doing next is the first thing seen. The Deals page has a line chart and a bar chart.
13. Before it's called done, someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.

After release, there's one more: Mariusz uses it for a week with their own data and doesn't go back to a spreadsheet.

## Open questions

The questions about the MVP are settled in `docs/spec.md`, which also lists the smaller decisions made there.

To decide before the salesperson keeps real records in Accountable, and at the latest when the course moves the data to Supabase (Week 1 Day 5):

- How are the salesperson's records kept safe when a new version changes the database? The spec has a proposal, and the MVP doesn't build it yet.

For a later intent:

- Sign-in, several people sharing the same data, and a record of which of them did what. Until then, the log only tells the salesperson from Accountable itself.
- Making Accountable available to people beyond the computer it runs on.
- Asking why a deal was lost, importing contacts and organizations from a spreadsheet, and changing the pipeline stages.
