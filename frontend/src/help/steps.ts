/** H2: a few short steps for each screen. */
export type Screen = 'Dashboard' | 'Organizations' | 'Contacts' | 'Deals' | 'Pipeline' | 'organization' | 'contact' | 'deal'

export const STEPS: Record<Screen, string[]> = {
  Dashboard: [
    'Start with the large task on the right, then take the numbered ones below it. They\'re in the order to do them.',
    'Mark a task done, and say what comes next. If nothing does, choose Skip.',
    'If it has to wait, change its date.',
    'Give every deal under "No next step" something to do, so it isn\'t forgotten.',
    'In the round graph, a short line is due soon and a large dot is a large deal. Point at one to read it, or click to open it.',
  ],
  Organizations: [
    'Add each company you sell to. Contacts and deals belong to one.',
    'Type in the search box to find one by anything the table shows.',
    'Click a heading to sort by it. Click again to turn the order around.',
    'Click a row to see its contacts, deals and everything that has happened.',
  ],
  Contacts: [
    'Add the people you talk to. The organization can wait until you know it.',
    'Use Leads, Qualified and Customers to see one group at a time.',
    'Click a heading to sort by it, or search by anything the table shows.',
    'Click a row to see their deals and what you\'ve said to each other. Log calls and emails there.',
  ],
  Deals: [
    'Add a deal for everything you\'re trying to sell. You can add its organization, contact and next step in the same form.',
    'Red means a deal is past its close date. Open it and agree on a new one, or close the deal.',
    'Click "Close date" or "Value" to sort by it, or search by anything the table shows.',
    'The two charts count won deals by their close date. Point at a month for the exact figure.',
  ],
  Pipeline: [
    'Drag a card to another column to change its stage. The figures follow.',
    'Without dragging, use the arrows in a card\'s corner to choose the stage.',
    'Drag a card up or down to put the column in your own order.',
    'Drop a deal on Won or Lost to close it. Undo puts everything back.',
    'Use the plus at the top of a column to add a deal at that stage.',
  ],
  organization: [
    'The timeline shows everything that has happened with its contacts and deals, newest first.',
    'Click a contact or a deal on the right to open it. That\'s where you log calls, emails and notes.',
    'Add a contact or a deal from here, and it belongs to this organization.',
  ],
  contact: [
    'Log every call, email and note, and add what to do next while you remember it.',
    'The timeline also shows what happened on the deals where they\'re the main contact.',
    'Change something you logged with the pencil next to it.',
    'When they buy, their status changes to Customer by itself.',
  ],
  deal: [
    'Keep a next step here at all times. Without one, the deal shows under "No next step" on the dashboard.',
    'Log what happened, and add the next step in the same form.',
    'Change the stage on the right. Won and Lost set the close date to today.',
    'History lists every change of stage and what changed with it. It can\'t be edited.',
  ],
}
