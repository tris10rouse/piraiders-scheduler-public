/* PiRaiders Core, part 12: hiring (2.5): the application form, criteria, texts. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ hiring (2.5)
   * The Hiring workspace: applicants read from the application form, rule checks, the interview
   * queue, scorecards, reference timers, interview slots and the Outlook busy calendar.
   * Hiring happens during one school year (School Year) for the next one (Hiring For). */
  var HIRING_STAGES = ['Applied', 'Needs fix', 'Eligible', 'Invited', 'Booked', 'Interviewed', 'Offer', 'Waitlist', 'Accepted', 'Declined', 'On roster', 'Not selected', 'Withdrew'];
  // Stages that count toward the interview limit (they took, or hold, an interview).
  var HIRING_INTERVIEW_STAGES = ['Invited', 'Booked', 'Interviewed', 'Offer', 'Waitlist', 'Accepted', 'Declined', 'On roster'];
  var HIRING_CLOSED = ['Not selected', 'Withdrew', 'Declined'];
  var NOT_SELECTED_REASONS = ['Interview limit reached (first come, first served)', 'Application not fixed in time', 'Not chosen after the interview', 'Not eligible (grade or school)', 'Did not book an interview', 'Other'];
  /* Your 2026 criteria and weights. Likeability became Professionalism and Teamwork (decision 90). */
  /* name, weight, source, 1 means, 5 means, when you can rate it, interview kit (questions, one per line) */
  var RATED = ['From the application', 'At the interview', 'From the references'];
  var HIRING_CRITERIA = [
    ['Longevity', 0.2, 'Grade', 'Works itself out: a senior next year gets 3 (one season)', 'A sophomore next year gets 5 (three seasons)', RATED[0], ''],
    ['Prior Work Experience', 0.25, 'Manual', 'No job, club or team commitments', 'Held a job or a demanding commitment', RATED[0], ''],
    ['Digital Communication', 0.025, 'Manual', 'Careless or incomplete application; slow, unclear replies', 'Complete, careful application; quick, clear, polite replies', RATED[0], ''],
    ['In-Person Communication', 0.2, 'Manual', 'Hard to follow, little eye contact', 'Clear, confident, asks good questions', RATED[1],
      'Tell me a little about yourself, and why PiRaiders?\nTeach me something you know how to do well, as if I\'d never done it.'],
    ['AV Knowledge', 0.25, 'Manual', 'No video or audio experience', 'Has run cameras, edited or streamed', RATED[1],
      'What video, audio or editing have you done, even just on your phone?\nIf the picture on the video board suddenly went black during a game, what would you check first?'],
    ['Professionalism and Teamwork', 0.35, 'Manual', 'Late, distracted or dismissive', 'On time, prepared, respectful, team-minded', RATED[1],
      'Tell me about a time a group project or team went wrong. What did you do?\nA crew member is on their phone during a timeout and misses a cue. What do you do?'],
    ['Availability', 1, 'Manual', 'Free for few football games', 'Free for nearly every game and event', RATED[1],
      'Football is Friday nights from mid-August to November, plus some weekday events. Walk me through a normal fall week for you: practices, rehearsals, work, family.\nDo you already know of a Friday this fall you can\'t make (a tournament, a show, homecoming court)?\nIf you\'re in a fall sport or show, when does that season usually end?\nHow would you get to and from the stadium on a game night?'],
    ['Reference Review', 0.075, 'References', 'References have concerns or never replied', 'References are strongly positive', RATED[2], '']
  ];
  var HIRING_SETTINGS = [
    ['Hiring Applications Open', '', 'Settings › Hiring › Season and dates. The day the application form opens. Blank = Feb 1.'],
    ['Hiring Applications Close', '', 'The last day to apply. Blank = Mar 5.'],
    ['Hiring Interviews Until', '', 'The last interview day. Blank = Apr 16.'],
    ['Hiring Decisions By', '', 'When offers go out. Reference timers speed up as this gets close. Blank = May 21.'],
    ['Hiring Days Off', '', 'School holidays the timers skip, e.g. 2027-03-15..2027-03-19, 2027-04-02 (weekends are always skipped).'],
    ['Hiring Target', '', 'How many new hires. Blank = the suggestion on Hiring › Season.'],
    ['Hiring Most Seniors', '2', 'Most students to hire who will be seniors next year (one season only).'],
    ['Hiring Interview Limit', '', 'Most applicants to interview. Blank = no limit. The queue is first come, first served.'],
    ['Hiring Auto Queue', 'TRUE', 'TRUE: applications that pass every rule join the interview queue by themselves.'],
    ['Hiring Fix Days', '5', 'School days a student gets to fix their application.'],
    ['Hiring Reference Days', '3,7,14', 'School days before a reference shows amber, a reminder is offered, and you ask the student to check in or pick someone else.'],
    ['Hiring Staff Email Domain', 'example.invalid', 'Reference 1 must use a work email on this domain.'],
    ['Hiring Student Email Domain', 'apps.example.invalid', 'Applicants sign in with this domain.'],
    ['Hiring Calendar Invites To', '', 'Your Outlook address. Every interview booking sends a calendar invite here.'],
    ['Hiring Outlook Busy URL', '', 'Optional: your published Outlook calendar (.ics link). Slots that clash with it are marked.'],
    ['Hiring Reminder Hour', '15', 'Hour of the day (0–23) the day-before interview reminders go out.'],
    ['Hiring Booking Notice (hours)', '12', 'A slot can be booked until this many hours before it starts.'],
    ['Hiring Booking Window (days)', '14', 'Students can book up to this many days ahead. Blank = any time.'],
    ['Hiring Daily Limit', '', 'Most interviews in one day. Once a day is full, its other times leave the sign-up form. Blank = no limit.'],
    ['Hiring Gap (minutes)', '0', 'Minutes kept free between two interviews. An open time closer than this to a booked one leaves the sign-up form.'],
    ['Hiring Rooms', 'High: WHS Library | WHS Conference Room | WHS AV Room; East: WEHS Library | WEHS Conference Room | WEHS AV Room', 'Rooms students can pick on the interview sign-up form, per school (School: room | room; …). Match the room names in People › Contacts › Hiring staff.'],
    ['Hiring Interview Times', 'Before school 08:00-08:55; A lunch 12:40-13:10; B lunch 13:10-13:40; After school 16:20-17:30', 'Named times of day for interviews (Name HH:MM-HH:MM; …). Add slots offers them, and each slot is labelled by the one it starts in.'],
    ['Hiring Shared Rooms', 'Stadium Control Room @ Sample district Stadium, 1st floor | High: Before school, A lunch, B lunch, After school | East: After school', 'Rooms open to both schools, and when each school\'s students can use them (Room @ where it is | School: times | School: times; …).'],
    ['Hiring Flyer Link', '', 'Link to this year\'s flyer (Drive). Used in the flyer email to staff. Make this year\'s flyer fills it.'],
    ['Hiring Flyer Link Text', '', 'R-140: the link printed on the flyer (your own short link). Blank = the application form\'s own short link.'],
    ['Hiring Email Personal Too', 'TRUE', 'FALSE = emails to applicants go to their school email only (the send screen can still leave personal out each time).'],
    ['Hiring Email From Name', '', 'How your name appears on emails the app sends to applicants (and their sign-off).'],
    ['Hiring Staff Signature', '', 'Your signature on emails to staff and references (name, title, district). One line per row; type \\n between lines.'],
    // Part 2 (2.7.0): offers, the reply form, new hire forms (PCFs) and onboarding.
    ['Hiring Reply Days', '7', 'School days a student gets to accept or decline an offer.'],
    ['Hiring PCF Folder', '', 'Drive folder where you save each hire\'s PCF PDF. "PCF filed" ticks itself when a PDF with the hire\'s first and last name lands here.'],
    ['Hiring PCF Form URL', '', 'The district New Hire Recommendation Form (PCF) page that NewHires.ahk fills.'],
    ['Hiring PCF Campus', 'Educational Service Center (701)', 'PCF: campus or location.'],
    ['Hiring PCF Employment Type', 'Part-time/Temporary', 'PCF: full or part time.'],
    ['Hiring PCF Position', 'Score Board Student Worker (Temporary)', 'PCF: position.'],
    ['Hiring PCF Degree', 'No Degree', 'PCF: highest degree.'],
    ['Hiring PCF Years Experience', '0', 'PCF: years of experience.'],
    ['Hiring PCF Start Date', '', 'PCF: start date for new hires (e.g. 2027-07-21).'],
    ['Hiring PCF Interview Committee', '', 'PCF: interview committee (your name).'],
    // 2.8.0: links for the next-steps and welcome emails.
    ['Hiring HR Forms URL', '', 'The district\'s online forms every new part-time or temporary employee fills out (in the next-steps and welcome emails).'],
    ['Hiring HR Guide URL', '', 'Your step-by-step guide to the HR forms.'],
    ['ParentSquare Join URL', '', 'The link students use to join PiRaiders on ParentSquare (in the next-steps and welcome emails).']
  ];
  /* The hiring season as steps. due: [date setting, days before (-) or after (+)]; auto: what ticks it. */
  var HIRING_TASKS = [
    ['flyer', 'Get ready', 'Make this year’s flyer (link, QR code, pay)', ['open', -21], 'flyerMade'],  // R-140 (3340): the app makes it; ticks itself
    ['target', 'Get ready', 'Set the hire target (graduating seniors plus a cushion)', ['open', -14], ''],
    ['contacts', 'Get ready', 'Check People › Contacts › Hiring staff: APs, AV teachers, librarians and their rooms', ['open', -14], ''],
    ['form', 'Get ready', 'Build the application form (Hiring › Season)', ['open', -7], 'form'],
    ['share', 'Advertise', 'Email the flyer and form link to APs and AV teachers', ['open', 0], ''],
    ['print', 'Advertise', 'Print flyers, cut them and post them around both schools', ['open', 0], ''],
    ['remind', 'Advertise', 'Second push: announcements or a reminder to teachers', ['close', -7], ''],
    ['fixes', 'Screen', 'Send fix requests for applications that break a rule', ['close', 0], 'fixes'],
    ['slots', 'Interview', 'Add interview slots and check the rooms', ['close', -3], 'slots'],
    ['invite', 'Interview', 'Invite the first applicants in the queue', ['close', 1], 'invites'],
    ['refs', 'References', 'Send reference requests for everyone you interview', ['interviews', 0], 'refs'],
    ['score', 'Decide', 'Finish every interviewed applicant\'s scorecard', ['interviews', 3], 'scored'],
    ['close-form', 'Decide', 'Close the application form', ['close', 1], 'closed'],
    ['decide', 'Decide', 'Pick hires and the waitlist: set them to Offer or Waitlist', ['decisions', -5], 'decided'],
    ['offers', 'Offers', 'Build the offer reply form and send the offer emails (Hiring › Offers)', ['decisions', 0], 'offers'],
    ['replies', 'Offers', 'Every offer answered (accepted or declined); offer the next on the waitlist if someone declines', ['decisions', 7], 'replies'],
    ['letters', 'Offers', 'Send the not-selected letters, once every offer is answered', ['decisions', 8], 'letters'],
    ['pcf', 'Onboard', 'File a PCF for every hire (Hiring › Offers › New hire forms, then NewHires.ahk) and save each PDF to the PCF folder', ['decisions', 10], 'pcf'],
    ['payschedule', 'Onboard', 'Add the pay schedule link for next school year in Settings › Hiring › Offers and new hires, once the district puts it out (the welcome email leaves it out until then)', ['decisions', 9], 'payschedule'],  // 2.50.0 (R-53)
    ['nextsteps', 'Onboard', 'Email every hire their next steps: the HR forms and ParentSquare (Hiring › Offers › New hires)', ['decisions', 9], 'nextsteps'],
    ['roster', 'Onboard', 'Add the hires to the roster (Hiring › Offers › New hires › Add to roster)', ['decisions', 10], 'roster'],
    ['parentsquare', 'Onboard', 'Add the hires to ParentSquare', ['decisions', 14], 'parentsquare']
  ];
  var HIRING_TEXTS = {
    'Fix request': ['Your PiRaiders application: please fix this by {fixDue}',
      'Hi {first},\n\nThanks for applying to PiRaiders! Before I can consider your application, please fix the following:\n\n{issues}\n\nUse this link to edit your application. Your other answers stay as they are:\n{editLink}\n\nPlease fix it by {fixDue}. Applications that aren\'t fixed by then can\'t move forward.\n\n{signature}'],
    'Interview invite': ['PiRaiders interview: pick a time',
      'Hi {first},\n\nI\'d like to interview you for PiRaiders! Interviews take about {length} and happen at your school, usually during A or B lunch. The form shows each time and where it is; times close {notice} before they start.\n\nPick a time that works for you here (sign in with your school Google account):\n{signupLink}\n\nPlease pick a time by {pickBy}. If none of the times work, reply to this email and we\'ll find a time before or after school.\n\n{signature}'],
    'Interview confirmation': ['PiRaiders interview: {when}',
      'Hi {first},\n\nYou\'re booked for your PiRaiders interview:\n\n{when}\n{where}\n\nYou\'ll get a reminder the day before. Need a different time? Use the same link and pick again: {signupLink}\n\n{signature}'],
    'Interview reminder': ['Reminder: PiRaiders interview {day}',
      'Hi {first},\n\nA reminder that your PiRaiders interview is {day}:\n\n{when}\n{where}\n\nSee you then!\n\n{signature}'],  // 2.22.0: {day} = tomorrow, or "on Mon Oct 12" (the school day before)
    'Interview update': ['Updated: your PiRaiders interview',
      'Hi {first},\n\nYour PiRaiders interview details changed. Here is the new plan:\n\n{when}\n{where}\n\nThe calendar invite has been updated too. Reply if this doesn\'t work for you.\n\n{signature}'],
    'Slot taken': ['That interview time is no longer available',
      'Hi {first},\n\nThe interview time you picked is no longer available. Please pick another time with the same link:\n{signupLink}\n\nIf none of the times work, reply to this email and we\'ll find one.\n\n{signature}'],
    'Reference request': ['Reference Check for {student} – PiRaiders Program Application',
      'Dear {refName},\n\nI hope this message finds you well.\n\nI\'m reaching out to conduct a reference check for {student}, who has applied for a position with the PiRaiders Program, Sample district\'s student film crew supporting live productions at Wylie Stadium. This is a paid opportunity designed to provide students with real-world experience, and for many, it may be their first job.\n\nI\'d appreciate any insight you can share about {student}\'s reliability, work ethic, and overall readiness for a job that requires punctuality, focus, and consistent effort. While prior video experience is not required, I rely on team members who can be counted on to show up and put in the work.\n\nThis short form takes about two minutes, and your name and the student\'s are already filled in:\n{formLink}\n\nYou\'re also welcome to simply reply to this email.\n\nThank you in advance for your time and input.\n\nWarm regards,\n{staffSignature}'],
    'Reference reminder': ['Following up: reference for {student} (PiRaiders)',
      'Dear {refName},\n\nI\'m following up on my note from {requested} about {student}, who applied to PiRaiders. If you have two minutes, this form has everything filled in except your ratings:\n{formLink}\n\nA quick reply to this email works too. Thank you!\n\n{staffSignature}'],
    'Ask the student': ['Your PiRaiders references',
      'Hi {first},\n\nI haven\'t heard back from {refName}, one of your references, since {requested}. Could you check in with them? If they can\'t do it, reply to this email with a different reference: an adult (18 or older) who isn\'t family, with their email.\n\n{signature}'],
    'Flyer to staff': ['PiRaiders is hiring: flyer and application for your students',
      'Hi all,\n\nPiRaiders, our paid student crew that runs the video boards and broadcasts at Wylie Stadium, is hiring for {hiringFor}. Students going into 10th, 11th or 12th grade can apply until {close}. No experience needed.\n\nFlyer: {flyerLink}\nApplication: {formLink}\n\nI\'d be grateful if you could share it with your students or post it in your room. Thank you!\n\n{staffSignature}'],
    // Part 2 (2.7.0)
    'Offer': ['PiRaiders {hiringFor}: you\'re hired!',
      'Hi {first},\n\nCongratulations! I\'d like to offer you a paid position on the PiRaiders crew for {hiringFor}.\n\nPlease accept or decline by {replyBy} with this form (sign in with your school Google account):\n{replyLink}\n\nIf you accept, the form asks for a few details the district\'s HR office needs to set you up as a student worker: your cell phone, your district student ID and a personal email I can reach you at over the summer.\n\nWhat happens next:\n- Once you accept, I email your next steps: the district\'s online HR forms and joining PiRaiders on ParentSquare.\n- I send your new-hire paperwork to HR. HR contacts you over the summer about an in-person appointment.\n- Training is two days in August, right before school starts (8:00 am to 1:00 pm, paid). My welcome email has the details.\n\nI\'m excited to work with you!\n\n{signature}'],
    'Not selected (interviewed)': ['Your PiRaiders application',
      'Hi {first},\n\nThank you for interviewing for PiRaiders {hiringFor}. I enjoyed meeting you. I had more strong applicants than positions this year, and I\'m not able to offer you a spot on the crew.{applyAgain}\n\nThank you again for your interest in PiRaiders.\n\n{signature}'],
    'Not selected (not interviewed)': ['Your PiRaiders application',
      'Hi {first},\n\nThank you for applying to PiRaiders for {hiringFor}. I had more applicants than positions this year, and I\'m not able to move your application forward.{applyAgain}\n\nThank you again for your interest in PiRaiders.\n\n{signature}'],
    // 2.8.0: between the offer and the welcome email.
    'Next steps (accepted)': ['PiRaiders {hiringFor}: your next steps',
      'Hi {first},\n\nWelcome to PiRaiders! I\'m glad you said yes. Here is what to do next:\n\n1. FILL OUT THE DISTRICT HR FORMS (this week, please)\n- Part-time and temporary employee forms: {hrFormsLink}\n- My step-by-step guide: {hrGuideLink}\n- HR contacts you over the summer about an in-person appointment. My welcome email lists what to bring.\n\n2. JOIN PIRAIDERS ON PARENTSQUARE\n- {parentSquareLink}\n- This is where I post schedules and updates.\n\n3. WATCH YOUR EMAIL IN AUGUST\n- My welcome email has the training dates (two paid days right before school starts) and the football sign-ups.\n\nReply to this email when you\'ve finished the HR forms, or if you get stuck.\n\n{signature}'],
    'Welcome and training': ['Welcome to PiRaiders {year}: training {trainingDates} and football sign-ups',
      'Hi everyone! Please read every section. When you\'re done, reply with your favorite snack so I know you read it.\n\nWelcome, new PiRaiders, and welcome back, returning crew!\n\n1. TRAINING: {day1} AND {day2}, {trainingTime} BOTH DAYS (PAID)\n- Where: {venue}, {address}\n- Come in through the gate on the far left as you walk up to the building.\n- Wear shorts. Bring cold water, a notepad and something to write with.\n- Returning members: I need 2-3 of you to help train. Reply if you can.\n\n2. SIGN UP FOR FOOTBALL GAMES BY {signupBy}\n- I\'ll give you time to sign up during training.\n- Your availability form (every shift, one page per month; returning members also do the skills check-in on its last page): {signupLink}\n- Sign in with your student Google account.\n- You won\'t be put on the schedule until you sign up.\n\n3. NEW HIRES ONLY: HR CHECKLIST\n- Online HR forms should already be done. If not, do them now: {hrFormsLink}\n- My step-by-step guide: {hrGuideLink}\n- HR contacts new hires in July once teachers are processed. If you haven\'t heard by {hrBy}, email me.\n- Bring two forms of ID to your HR appointment:\n  - List B (identity): driver\'s license, state ID or school photo ID\n  - List C (work authorization): Social Security card (not laminated) or an original/certified birth certificate\n- Have a bank account ready so you can set up direct deposit at that meeting.\n- You\'ll use Skyward Employee Access to clock in.\n- Ignore emails asking you to do online compliance training. Temporary workers don\'t need it.\n\n4. PARENTSQUARE\n- Join PiRaiders on ParentSquare if you haven\'t yet: {parentSquareLink}\n\n{paySchedule}\n\nQuestions? Email me at {myEmail}.\n\n{signature}']
  };

  /* The application form, question by question. Hiring.gs builds the form from this list and reads
   * answers back by question title, so a renamed question on the form is read as "Other answers". */
  function hiringFormSpec(o) {
    o = o || {};
    var season = o.season || 2026, staff = o.staffDomain || 'example.invalid', schools = o.schools && o.schools.length ? o.schools : ['Wylie High School', 'Wylie East High School'];
    var grads = [season + 2, season + 3, season + 4].map(String);
    return [
      { page: 'About you', help: 'Sign in with your school Google account. Incomplete applications are not considered.' },
      { key: 'First Name', title: 'First name', type: 'text', required: true },
      { key: 'Last Name', title: 'Last name', type: 'text', required: true },
      { key: 'Personal Email', title: 'Personal email', type: 'email', required: true, help: 'I\'ll use this over the summer if you can\'t get into your school email.' },
      { key: 'School', title: 'High school', type: 'choice', choices: schools, required: true },
      { key: 'Graduation Year', title: 'Graduation year', type: 'choice', choices: grads, required: true, help: 'If your graduation year isn\'t listed, you can\'t apply this year.' },
      { key: 'Has Work Experience', title: 'Do you have any work experience?', type: 'choice', choices: ['Yes', 'No'], required: true, branch: { No: 'Availability' }, help: 'Jobs, volunteering, or anything with a regular schedule.' },
      { page: 'Work experience' },
      { key: 'Work Experience', title: 'Tell me about your jobs', type: 'para', required: true, help: 'For each job: where, your position, how long you held it, and whether you still work there.' },
      { page: 'Availability' },
      { key: 'Activities', title: 'Are you involved in any extracurricular activities? List them, with the time they take and any conflicts with PiRaiders.', type: 'para', required: true },
      { key: 'Availability', title: 'Your availability (weekdays, evenings, weekends) and any known scheduling conflicts', type: 'para', required: true, help: 'Football call times usually start at 4:30 PM and end between 10 and 11 PM.' },
      { key: 'Transportation', title: 'Do you have reliable transportation to and from events?', type: 'choice', choices: ['Yes', 'Most of the time', 'No'], required: true },
      { page: 'References', help: 'Two references. Reference 1 must be a Sample district teacher or staff member, using their work email (…@' + staff + '). Reference 2 can be another teacher, a coach, or a boss: any adult 18 or older who is not your parent, guardian or relative.' },
      { key: 'Ref 1 Name', title: 'Reference 1 (Sample district teacher or staff): first and last name', type: 'text', required: true },
      { key: 'Ref 1 Relationship', title: 'Reference 1: how do you know them?', type: 'choice', choices: ['Teacher', 'Coach or director', 'Counselor or administrator', 'Other Sample district staff'], required: true },
      { key: 'Ref 1 Email', title: 'Reference 1: work email (ends in @' + staff + ')', type: 'staffEmail', required: true, domain: staff },
      { key: 'Ref 2 Name', title: 'Reference 2: first and last name', type: 'text', required: true },
      { key: 'Ref 2 Relationship', title: 'Reference 2: how do you know them?', type: 'choice', choices: ['Teacher', 'Coach or director', 'Counselor or administrator', 'Employer or manager', 'Other adult (18 or older)'], required: true },
      { key: 'Ref 2 Email', title: 'Reference 2: email', type: 'email', required: true },
      { key: '_refConfirm', title: 'References check', type: 'check', choices: ['Both references are adults (18 or older), and neither is my parent, guardian or relative.'], required: true },
      { page: 'About PiRaiders' },
      { key: 'Motivation', title: 'Why do you want to join PiRaiders, and what do you hope to gain from it?', type: 'para', required: true },
      { key: 'Film Classes', title: 'Have you taken any film or video production classes? If yes, which ones and what did you learn?', type: 'para', required: true },
      { key: 'Video Experience', title: 'Describe any experience in video production, broadcasting or a related field (personal projects, school assignments, volunteer work).', type: 'para', required: true },
      { key: 'Software', title: 'List any software or equipment you have used (editing software, cameras, audio gear).', type: 'para', required: true },
      { key: 'Fast Paced', title: 'Are you comfortable working in a fast-paced, live event environment? Why or why not?', type: 'para', required: true },
      { key: 'Portfolio', title: 'Portfolio or video work link (optional)', type: 'text', required: false }
    ];
  }
  var REF_FORM = [
    { key: 'code', title: 'Reference code (filled in for you)', type: 'text', required: true },
    { key: 'student', title: 'Student', type: 'text', required: true },
    { key: 'name', title: 'Your name', type: 'text', required: true },
    { key: 'relation', title: 'How do you know the student?', type: 'text', required: false },
    { key: 'Reliability', title: 'Reliability: shows up on time and follows through', type: 'scale', required: true },
    { key: 'Work Ethic', title: 'Work ethic: stays focused and puts in the effort', type: 'scale', required: true },
    { key: 'Teamwork', title: 'Works well with others and communicates clearly', type: 'scale', required: true },
    { key: 'recommend', title: 'Would you recommend this student for a paid crew position?', type: 'choice', choices: ['Yes', 'Yes, with some reservations', 'No', 'I don\'t know them well enough'], required: true },
    { key: 'Comment', title: 'Anything else I should know?', type: 'para', required: false }
  ];
  var SLOT_QUESTION = 'Pick your interview time';

  function hiringDefaults() { return { criteria: HIRING_CRITERIA, settings: HIRING_SETTINGS, tasks: HIRING_TASKS, texts: HIRING_TEXTS }; }
  /* ------------------------------------------------------------------ R-140: the hiring flyer, one button a year (decisions 3330–3341)
   * The template is a Slides file the app made from your flyer picture (without the link, QR code and pay), with three boxes tagged by
   * their alt text title. Make this year's flyer copies it into PiRaiders › <hires' school year> › Hiring and fills the three boxes. */
  var FLYER_PICTURE = 'Hiring Flyer Picture', FLYER_TEMPLATE = 'Hiring Flyer Template', FLYER_TEXT = 'Hiring Flyer Link Text', FLYER_MADE = 'Hiring Flyer Made: ', FLYER_FILES = 'Hiring Flyer Files: ';
  var FLYER_TAGS = { link: '{link}', qr: '{qr}', pay: '{pay}', qrImage: '{qr picture}', sheet: '{print sheet}' };
  /** "$14.25/hr", "$15/hr". */
  function flyerPay(v) { var n = Number(v); return payText(isFinite(n) && n > 0 ? n : 14.25) + '/hr'; }
  /** "2027-2028" → "27-28". */
  function flyerYearShort(y) { var m = /^(\d{4})-(\d{4})$/.exec(str(y)); return m ? m[1].slice(2) + '-' + m[2].slice(2) : str(y); }
  /** The ids of a year's three files ({ slides, png, pdf }), or null. */
  function flyerFiles(S, year) {
    var o = null; try { o = JSON.parse(str((S || {})[FLYER_FILES + year]) || 'null'); } catch (e) { o = null; }
    return o && typeof o === 'object' && str(o.slides) ? { slides: str(o.slides), png: str(o.png), pdf: str(o.pdf) } : null;
  }
  /** Everything Make this year's flyer needs, worked out from Settings and the Forms tab (pure). year = the school year hiring runs in.
   * missing: 'picture' | 'template' | 'form' | '' (in that order). linkText '' = the server prints the form's short link. */
  function flyerPlan(S, forms, year) {
    S = S || {}; year = str(year);
    var forYear = nextYearName(year), form = (forms || []).filter(function (f) { return str(f['School Year']) === year && str(f['Form Group']) === 'Hiring Application' && str(f['Form ID']); })[0] || null;
    var qrUrl = form ? str(form['Responder URL']) : '', picture = driveFileId(S[FLYER_PICTURE]), template = driveFileId(S[FLYER_TEMPLATE]);
    var missing = !picture ? 'picture' : !template ? 'template' : !form || !/^https:\/\/\S+$/.test(qrUrl) ? 'form' : '';
    return { ok: !missing, missing: missing, why: { picture: 'Add your flyer picture in Settings › Hiring › Flyer first.', template: 'Press Make the template in Settings › Hiring › Flyer first.', form: 'Build the application form first.' }[missing] || '',
      linkText: str(S[FLYER_TEXT]).replace(/\s+/g, ' '), qrUrl: qrUrl, formId: form ? str(form['Form ID']) : '', pay: flyerPay(S['Hiring Hourly Pay']), picture: picture, template: template,
      year: year, forYear: forYear, name: 'PiRaiders Hiring Flyer ' + flyerYearShort(forYear), folder: [forYear, 'Hiring'], where: 'PiRaiders › ' + forYear + ' › Hiring',
      made: str(S[FLYER_MADE + year]), files: flyerFiles(S, year) };
  }
  /** Where the four flyers go on the print sheet (slide 2): a 2 × 2 grid on the same page size, with a gap for the cut lines. EMU. */
  function flyerSheetBoxes(w, h, gap) {
    w = Number(w) || 9144000; h = Number(h) || 5143500; gap = Math.max(0, Number(gap) || 0);
    var bw = Math.floor((w - 3 * gap) / 2), bh = Math.floor(bw * h / w), out = [];
    if (2 * bh + 3 * gap > h) { bh = Math.floor((h - 3 * gap) / 2); bw = Math.floor(bh * w / h); }
    var left = Math.max(0, Math.floor((w - 2 * bw - gap) / 2)), top = Math.max(0, Math.floor((h - 2 * bh - gap) / 2));
    for (var r = 0; r < 2; r++) for (var c = 0; c < 2; c++) out.push({ x: left + c * (bw + gap), y: top + r * (bh + gap), w: bw, h: bh });
    return { boxes: out, cuts: [{ x1: Math.floor(w / 2), y1: 0, x2: Math.floor(w / 2), y2: h }, { x1: 0, y1: Math.floor(h / 2), x2: w, y2: Math.floor(h / 2) }] };
  }
  /** Add the hiring settings and criteria a workbook doesn't have yet (2.5 upgrade). Returns tables touched. */
  function hiringSeed(db, values) {
    var touched = {}, have = settingsMap(db);
    db.Settings = db.Settings || [];
    HIRING_SETTINGS.forEach(function (s) { if (!(s[0] in have)) { db.Settings.push({ Setting: s[0], Value: values && values[s[0]] !== undefined ? values[s[0]] : s[1], Notes: s[2] }); touched.Settings = 1; } });
    if (!(db['Hiring Criteria'] || []).length) {
      db['Hiring Criteria'] = HIRING_CRITERIA.map(function (c, i) { return { Criterion: c[0], Order: i + 1, Weight: c[1], Source: c[2], Rated: c[5], 'Score 1 Means': c[3], 'Score 5 Means': c[4], Active: true, Questions: c[6] }; });
      touched['Hiring Criteria'] = 1;
    } else if (!db['Hiring Criteria'].some(function (c) { return str(c.Rated); })) {
      // 2.5.2 upgrade: Email Communication becomes Digital Communication (scores follow), and the built-in criteria get when-to-rate and starter questions.
      var crit = db['Hiring Criteria'], has = function (n) { return crit.some(function (c) { return norm(c.Criterion) === norm(n); }); };
      if (has('Email Communication') && !has('Digital Communication')) {
        crit.forEach(function (c) { if (norm(c.Criterion) === norm('Email Communication')) c.Criterion = 'Digital Communication'; });
        var dig = {}; (db['Hiring Scores'] || []).forEach(function (r) { if (norm(r.Criterion) === norm('Digital Communication')) dig[str(r['Applicant Key'])] = 1; });
        // Scores follow the new name; a leftover Digital Communication score for the same student wins (no duplicate rows).
        db['Hiring Scores'] = (db['Hiring Scores'] || []).filter(function (r) {
          if (norm(r.Criterion) !== norm('Email Communication')) return true;
          touched['Hiring Scores'] = 1;
          if (dig[str(r['Applicant Key'])]) return false;
          r.Criterion = 'Digital Communication'; return true;
        });
      }
      crit.forEach(function (c) {
        var d = HIRING_CRITERIA.filter(function (x) { return norm(x[0]) === norm(c.Criterion); })[0];
        c.Rated = d ? d[5] : c.Source === 'References' ? RATED[2] : RATED[0];
        if (d && !str(c.Questions)) c.Questions = d[6];
        if (d && d[0] === 'Digital Communication') { c['Score 1 Means'] = d[3]; c['Score 5 Means'] = d[4]; }
      });
      touched['Hiring Criteria'] = 1;
    }
    return Object.keys(touched);
  }
  function hiringText(S, name) {
    var d = HIRING_TEXTS[name] || ['', ''], subj = S['Hiring Text: ' + name + ' (subject)'], body = S['Hiring Text: ' + name];
    return { subject: subj ? str(subj) : d[0], body: body ? String(body).replace(/\\n/g, '\n') : d[1], custom: !!(subj || body) };
  }
  /** Fill {placeholders}; unknown ones stay as they are (the server fills {editLink}). */
  function fillText(t, vars) { return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m; }); }
