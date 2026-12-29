"""The sample records, for someone who sells services to small businesses (S3, S4).

Every date is a number of days from the day the data is created: below zero is before it. Names are invented,
emails use example.com, and the phone numbers are from the range kept for fiction.
"""

# key: name, industry, notes
ORGANIZATIONS = {
    "harbor": ("Harbor Lane Dental", "Dental care", "Two dentists and a front desk of three. Dana decides, but asks the partners above $15,000."),
    "millbrook": ("Millbrook Legal", "Legal services", "Case files have to stay on their own servers."),
    "oakline": ("Oakline Builders", "Construction", "Nina is on site most mornings. Call after 2 pm."),
    "brightside": ("Brightside Physio", "Health care", "Three clinics, all booked by phone for now."),
    "juniper": ("Juniper Interiors", "Interior design", None),
    "fernhill": ("Fernhill Bakery", "Food and drink", "Closed on Mondays."),
    "larkspur": ("Larkspur Florists", "Retail", "Very busy in the two weeks before Mother's Day."),
    "cobalt": ("Cobalt Cycles", "Retail", "Two shops, and a third planned for spring."),
    "northgate": ("Northgate Accounting", "Accounting", "Slow to answer between January and April."),
    "tidewater": ("Tidewater Kayaks", "Travel and leisure", None),
    "pine": ("Pine & Copper Plumbing", "Home services", "Greg does the books himself on Sundays."),
    "redwood": ("Redwood Vet Clinic", "Veterinary care", None),
}

# key: name, organization, job title, status before any win
CONTACTS = {
    "dana": ("Dana Reyes", "harbor", "Practice manager", "Qualified"),
    "owen": ("Owen Castillo", "harbor", "Dentist", "Lead"),
    "helen": ("Helen Cho", "millbrook", "Office director", "Qualified"),
    "victor": ("Victor Lund", "millbrook", "IT coordinator", "Qualified"),
    "nina": ("Nina Petrov", "oakline", "Operations manager", "Qualified"),
    "raj": ("Raj Malhotra", "oakline", "Site lead", "Lead"),
    "priya": ("Priya Nair", "brightside", "Clinic owner", "Qualified"),
    "joel": ("Joel Banks", "brightside", "Reception lead", "Lead"),
    "sofia": ("Sofia Marin", "juniper", "Founder", "Qualified"),
    "tom": ("Tom Okafor", "fernhill", "Owner", "Lead"),
    "bea": ("Bea Lindqvist", "fernhill", "Shop manager", "Lead"),
    "amy": ("Amy Tran", "larkspur", "Owner", "Lead"),
    "marcus": ("Marcus Lind", "cobalt", "General manager", "Qualified"),
    "ines": ("Ines Duarte", "cobalt", "Marketing lead", "Qualified"),
    "ruth": ("Ruth Adeyemi", "northgate", "Partner", "Qualified"),
    "colin": ("Colin Frost", "northgate", "Office manager", "Lead"),
    "leo": ("Leo Brandt", "tidewater", "Owner", "Lead"),
    "maya": ("Maya Olsen", "tidewater", "Bookings manager", "Lead"),
    "greg": ("Greg Walsh", "pine", "Owner", "Lead"),
    "tess": ("Tess Moreau", "pine", "Dispatcher", "Lead"),
    "sam": ("Sam Iyer", "redwood", "Practice owner", "Lead"),
    "hana": ("Hana Sato", "redwood", "Head nurse", "Lead"),
    "walt": ("Walt Jensen", None, "Consultant", "Lead"),
    "carla": ("Carla Mendes", None, "Café owner", "Lead"),
    "felix": ("Felix Brown", None, "Photographer", "Qualified"),
}

# Name, organization, contact, value, close date, the stages it went through and when, its next step, and what happened.
# A closed deal's close date is the one it had while it was open. It closed on the day of its last stage.
DEALS = [
    ("IT support retainer", "tidewater", "leo", 9600, 56, [("New", -12)], ("Ask about their current setup", 3), [
        ("Call", -12, "Leo's laptop died in the middle of a booking weekend. Interested in monthly support.")]),
    ("Staff training day", "larkspur", "amy", 2800, 48, [("New", -13)], None, [
        ("Email", -11, "Sent the outline for a one-day session on the new till.")]),
    ("Email marketing setup", "cobalt", "marcus", 6500, 66, [("New", -16)], ("Send the sample campaign", 7), [
        ("Note", -16, "Has 2,300 addresses from the loyalty card and has never written to them.")]),
    ("Website refresh", "redwood", "sam", 14000, 82, [("New", -9)], ("Book a first call", 13), []),
    ("Bookkeeping clean-up", "pine", "greg", 4200, 35, [("New", -8)], ("Ask for last year's records", 4), [
        ("Call", -8, "Eleven months of receipts in a shoebox. Wants it sorted before tax season.")]),
    ("Online booking", "brightside", "priya", 16500, 42, [("New", -33), ("Qualified", -18)], ("Call Priya about the booking demo", 0), [
        ("Call", -33, "Reception spends half the day on the phone booking appointments."),
        ("Email", -10, "Sent three times for a demo, and a list of questions about their calendar.")]),
    ("Monthly bookkeeping", "juniper", "sofia", 24000, 34, [("New", -40), ("Qualified", -21)], None, [
        ("Call", -21, "Budget agreed for a full year, paid monthly."),
        ("Call", -9, "Sofia is comparing us with one other firm.")]),
    ("Search ads", "fernhill", "tom", 7200, 27, [("New", -28), ("Qualified", -14)], ("Share the keyword list", 10), [
        ("Email", -14, "Sent the ad results of two bakeries of the same size.")]),
    ("Network upgrade", "northgate", "ruth", 21000, 63, [("New", -26), ("Qualified", -11)], ("Confirm the site visit", 5), [
        ("Call", -26, "The office network is nine years old and drops calls.")]),
    ("Website rebuild", "harbor", "dana", 18000, 20, [("New", -48), ("Qualified", -36), ("Proposal", -15)], ("Send the revised quote", -3), [
        ("Call", -36, "Patients can't book on their phones. That's the main thing to fix."),
        ("Email", -15, "Sent the first quote, with online booking as an option."),
        ("Note", -5, "Dana wants the photo gallery taken out and the price split over two invoices.")]),
    ("Brand and signage", "oakline", "nina", 32000, -7, [("New", -72), ("Qualified", -58), ("Proposal", -30)], ("Ask Nina for a sign-off date", 0), [
        ("Email", -30, "Sent the proposal, with drawings for four vans and the yard."),
        ("Call", -2, "Nina likes the second design. The partners meet this week.")]),
    ("Phone system", "millbrook", "victor", 12500, -3, [("New", -55), ("Proposal", -24)], ("Send two customer references", 7), [
        ("Call", -24, "Victor wants to hear from two firms that already use it.")]),
    ("Online shop", "larkspur", "amy", 26000, 39, [("New", -44), ("Qualified", -31), ("Proposal", -12)], ("Review the product photos", 17), [
        ("Note", -31, "Same-day delivery inside the city is what matters most."),
        ("Email", -12, "Sent the proposal, with a delivery calendar.")]),
    ("IT support, 12 months", "millbrook", "helen", 38000, 14, [("New", -80), ("Qualified", -66), ("Proposal", -42), ("Negotiation", -13)], ("Call Helen about the contract terms", -1), [
        ("Call", -42, "Walked through the proposal with Helen and Victor."),
        ("Email", -13, "Helen sent back the contract with changes to the notice period."),
        ("Email", -3, "Sent our answer: 60 days instead of 90.")]),
    ("Marketing retainer", "cobalt", "ines", 28500, -4, [("New", -62), ("Qualified", -50), ("Proposal", -34), ("Negotiation", -17)], ("Agree the start date", 2), [
        ("Call", -50, "They want one person to look after ads, email and social media."),
        ("Call", -17, "Price agreed. Ines is waiting for the owner's signature.")]),
    ("Payroll setup", "fernhill", "bea", 5400, 10, [("New", -29), ("Qualified", -22), ("Proposal", -10), ("Negotiation", -1)], None, [
        ("Call", -22, "Nine staff, paid every two weeks, all worked out by hand."),
        ("Email", -10, "Sent the proposal.")]),
    # Won
    ("IT support, 12 months", "harbor", "dana", 21800, -2, [("New", -61), ("Qualified", -47), ("Proposal", -29), ("Negotiation", -16), ("Won", -8)], None, [
        ("Call", -47, "Their last supplier took two days to answer."),
        ("Email", -8, "Signed contract received.")]),
    ("Safety training", "tidewater", "leo", 4900, -20, [("New", -45), ("Proposal", -33), ("Won", -22)], None, [
        ("Call", -33, "Six guides, one afternoon, before the season starts.")]),
    ("Project site", "oakline", "nina", 27300, -40, [("New", -95), ("Qualified", -82), ("Proposal", -65), ("Negotiation", -52), ("Won", -44)], None, [
        ("Call", -82, "Wants customers to follow their build online."),
        ("Note", -44, "Won on the strength of the photo diary idea.")]),
    ("Bookkeeping setup", "redwood", "sam", 8400, -60, [("New", -92), ("Qualified", -80), ("Won", -66)], None, [
        ("Email", -80, "Sent the price list and a sample month.")]),
    ("Website rebuild", "juniper", "sofia", 15600, -85, [("New", -130), ("Qualified", -115), ("Proposal", -100), ("Won", -81)], None, [
        ("Call", -100, "Sofia wants the portfolio first and the text later.")]),
    ("Office move, IT", "northgate", "ruth", 31000, -100, [("New", -160), ("Qualified", -140), ("Proposal", -125), ("Negotiation", -110), ("Won", -102)], None, [
        ("Call", -140, "Moving 22 desks over one weekend."),
        ("Email", -102, "Go-ahead from all three partners.")]),
    ("Local ads", "brightside", "priya", 12900, -120, [("New", -165), ("Qualified", -150), ("Proposal", -138), ("Won", -124)], None, [
        ("Email", -138, "Sent the plan for two neighborhoods.")]),
    ("Van signage", "pine", "greg", 17500, -140, [("New", -190), ("Proposal", -170), ("Won", -145)], None, [
        ("Call", -170, "Five vans, one of them still on order.")]),
    ("Menu site", "fernhill", "tom", 9800, -190, [("New", -225), ("Qualified", -212), ("Won", -178)], None, [
        ("Call", -212, "Wants to change the menu himself, every week.")]),
    ("Case file backup", "millbrook", "helen", 22400, -215, [("New", -270), ("Qualified", -255), ("Proposal", -240), ("Negotiation", -228), ("Won", -206)], None, [
        ("Call", -255, "One lost file last year was enough.")]),
    ("Brand refresh", "larkspur", "amy", 11200, -250, [("New", -290), ("Proposal", -272), ("Won", -237)], None, [
        ("Email", -272, "Sent two directions, one calm and one bright.")]),
    ("Phone system", "harbor", "dana", 19000, -275, [("New", -320), ("Qualified", -308), ("Proposal", -295), ("Won", -268)], None, [
        ("Call", -308, "Calls get lost between the front desk and the treatment rooms.")]),
    ("Staff training", "northgate", "colin", 14500, -310, [("New", -350), ("Qualified", -338), ("Proposal", -325), ("Won", -299)], None, [
        ("Call", -338, "Two days on spreadsheets for the junior staff.")]),
    ("Booking page", "tidewater", "maya", 8200, -335, [("New", -372), ("Qualified", -360), ("Won", -330)], None, [
        ("Email", -360, "Sent a link to a booking page we made for a climbing school.")]),
    # Lost
    ("Network upgrade", "oakline", "raj", 34000, -50, [("New", -110), ("Qualified", -96), ("Proposal", -78), ("Negotiation", -64), ("Lost", -53)], None, [
        ("Call", -53, "Went with a cousin's firm. Raj would call us again.")]),
    ("Marketing retainer", "redwood", "sam", 18700, -85, [("New", -128), ("Qualified", -112), ("Proposal", -98), ("Lost", -88)], None, [
        ("Email", -88, "No budget for it this year.")]),
    ("Payroll setup", "brightside", "joel", 5200, -160, [("New", -186), ("Qualified", -174), ("Lost", -165)], None, [
        ("Call", -165, "Staying with their accountant.")]),
]

# What happened with a contact, apart from any deal: contact, type, day, description, next step.
WITH_CONTACTS = [
    ("amy", "Call", -6, "Amy told a friend with a café about us.", ("Thank Amy for the referral", 4)),
    ("carla", "Email", -6, "Introduced by Amy Tran. Opening a second café in the summer.", ("Ask Carla what the new café needs", 12)),
    ("walt", "Note", -19, "Met at the chamber of commerce breakfast. Knows most of the shop owners on Main Street.", None),
    ("felix", "Call", -23, "Does product photos. Could work with us on online shops.", None),
    ("hana", "Email", -37, "Asked for the price list, for a colleague at another clinic.", None),
    ("tess", "Note", -41, "Tess plans the vans' routes. Talk to her before anything that changes the schedule.", None),
    ("owen", "Email", -49, "Sent the booking statistics he asked for.", None),
    ("joel", "Call", -27, "Joel runs the front desk now and is the one to ask about opening hours.", None),
    ("colin", "Email", -31, "Sent the invoice again, to the right address this time.", None),
    ("maya", "Call", -34, "Bookings are up since the new page went live.", None),
    ("raj", "Note", -45, "Prefers a text message to a call when he's on site.", None),
    ("hana", "Call", -58, "Hana orders the supplies, so she sees every new supplier first.", None),
]
