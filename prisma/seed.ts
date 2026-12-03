import { PrismaClient, ScheduleCategory, TaskMode, TaskPriority, TaskStatus, GoalStatus, CommuteMode } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function atTime(baseDate: Date, dayOffset: number, hour: number, minute = 0): Date {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function dateOnly(baseDate: Date, dayOffset: number): Date {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(0, 0, 0, 0);
  return d;
}

async function main() {
  const demoEmail = "demo@lifeos.app";
  const passwordHash = await bcrypt.hash("Demo@1234", 10);

  // Idempotent reset for demo user while preserving stable ID
  await prisma.user.deleteMany({ where: { email: demoEmail } });

  const user = await prisma.user.create({
    data: {
      id: "demo-user-lifeos-1",
      name: "Jordan Mercer",
      email: demoEmail,
      passwordHash,
      workingHoursStart: "09:00",
      workingHoursEnd: "18:00",
      defaultCommuteMode: CommuteMode.TRANSIT,
    },
  });

  const now = new Date();
  const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // Contacts first so we can link them to ScheduleItems
  const contactInputs = [
    {
      userId: user.id,
      name: "Maya Patel",
      relationship: "Close Friend",
      birthday: atTime(now, 3, 0, 0),
      importantDatesJson: [{ label: "Friendship Anniversary", date: "2021-06-14" }],
      phone: "+1-555-0142",
      email: "maya.patel@example.com",
      notes: "Loves matcha, rooftop jazz, and indie film screenings.",
    },
    {
      userId: user.id,
      name: "Alex Rivera",
      relationship: "Engineering Lead",
      phone: "+1-555-0188",
      email: "alex.rivera@example.com",
      notes: "Weekly architecture sync partner. Prefers concise written briefs.",
    },
    {
      userId: user.id,
      name: "Dr. Priya Nair",
      relationship: "Dentist / Healthcare",
      phone: "+1-555-0124",
      email: "clinic@nairdental.example.com",
      notes: "Midtown Dental Clinic, 4th floor.",
    },
    {
      userId: user.id,
      name: "Samira Chen",
      relationship: "Study Partner",
      birthday: new Date(1997, 8, 19),
      phone: "+1-555-0167",
      email: "samira.chen@example.com",
      notes: "Distributed systems & ML reading group.",
    },
    {
      userId: user.id,
      name: "Liam O'Connor",
      relationship: "Brother",
      birthday: new Date(1994, 3, 12),
      importantDatesJson: [{ label: "Marathon Race", date: "2026-10-18" }],
      phone: "+1-555-0199",
      email: "liam.oconnor@example.com",
      notes: "Visiting next month for the winter festival.",
    },
  ];
  const contacts = [];
  for (const cData of contactInputs) {
    contacts.push(await prisma.contact.create({ data: cData }));
  }

  const [maya, alex, priya, samira, liam] = contacts;

  // 14 days of ScheduleItems (-7 days to +7 days)
  const scheduleDefs = [
    // Past 7 days
    {
      title: "Product Roadmap Kickoff",
      category: ScheduleCategory.WORK,
      startTime: atTime(now, -6, 9, 30),
      endTime: atTime(now, -6, 11, 0),
      locationName: "HQ Studio B",
      locationAddress: "420 Market St, Suite 500",
      latitude: 37.7897,
      longitude: -122.4014,
      estimatedTravelMinutes: 25,
      notes: "Aligned Q4 deliverables and engineering milestones.",
      reminderMinutesBefore: 15,
      contactIds: [alex.id],
    },
    {
      title: "Distributed Systems Seminar",
      category: ScheduleCategory.CLASS,
      startTime: atTime(now, -5, 17, 30),
      endTime: atTime(now, -5, 19, 0),
      locationName: "North Hall 302",
      locationAddress: "180 University Ave",
      latitude: 37.8719,
      longitude: -122.2585,
      estimatedTravelMinutes: 30,
      notes: "Consensus protocols & Raft walkthrough.",
      reminderMinutesBefore: 30,
      contactIds: [samira.id],
    },
    {
      title: "Weekly Grocery & Pharmacy Run",
      category: ScheduleCategory.ERRAND,
      startTime: atTime(now, -4, 18, 15),
      endTime: atTime(now, -4, 19, 15),
      locationName: "Trader Joe's Downtown",
      locationAddress: "555 9th St",
      latitude: 37.7715,
      longitude: -122.4071,
      estimatedTravelMinutes: 15,
      notes: "Restock greens, coffee beans, and vitamins.",
      reminderMinutesBefore: 15,
      contactIds: [],
    },
    {
      title: "1:1 Engineering Architecture Sync",
      category: ScheduleCategory.MEETING,
      startTime: atTime(now, -3, 14, 0),
      endTime: atTime(now, -3, 15, 0),
      locationName: "HQ Studio A",
      locationAddress: "420 Market St",
      latitude: 37.7897,
      longitude: -122.4014,
      estimatedTravelMinutes: 20,
      notes: "Reviewed observability schema and auth flow.",
      reminderMinutesBefore: 10,
      contactIds: [alex.id],
    },
    {
      title: "Autumn Indie Film & Food Festival",
      category: ScheduleCategory.FESTIVAL,
      startTime: atTime(now, -2, 16, 0),
      endTime: atTime(now, -2, 20, 30),
      locationName: "Waterfront Plaza",
      locationAddress: "Pier 27 Embarcadero",
      latitude: 37.8065,
      longitude: -122.4018,
      estimatedTravelMinutes: 25,
      notes: "Outdoor evening screenings with street food stalls.",
      reminderMinutesBefore: 45,
      contactIds: [maya.id],
    },
    {
      title: "Q4 Budget & Tax Prep Deadline",
      category: ScheduleCategory.DEADLINE,
      startTime: atTime(now, -1, 16, 0),
      endTime: atTime(now, -1, 17, 0),
      locationName: "Home Office",
      locationAddress: "742 Evergreen Terrace",
      latitude: 37.7648,
      longitude: -122.4312,
      estimatedTravelMinutes: 0,
      notes: "Submit quarterly receipts and categorize expenses.",
      reminderMinutesBefore: 60,
      contactIds: [],
    },
    // Today (day 0)
    {
      title: "Morning Deep Work Sprint",
      category: ScheduleCategory.WORK,
      startTime: atTime(now, 0, 9, 0),
      endTime: atTime(now, 0, 11, 30),
      locationName: "Home Office",
      locationAddress: "742 Evergreen Terrace",
      latitude: 37.7648,
      longitude: -122.4312,
      estimatedTravelMinutes: 0,
      notes: "Focus block: Life OS database & API architecture.",
      reminderMinutesBefore: 15,
      contactIds: [],
    },
    {
      title: "Design & Product Review",
      category: ScheduleCategory.MEETING,
      startTime: atTime(now, 0, 14, 0),
      endTime: atTime(now, 0, 15, 0),
      locationName: "HQ Studio B",
      locationAddress: "420 Market St",
      latitude: 37.7897,
      longitude: -122.4014,
      estimatedTravelMinutes: 25,
      notes: "Walk through dark mode UI shell and navigation.",
      reminderMinutesBefore: 20,
      contactIds: [alex.id],
    },
    {
      title: "Evening Errand: Dry Cleaning & Bakery",
      category: ScheduleCategory.ERRAND,
      startTime: atTime(now, 0, 18, 30),
      endTime: atTime(now, 0, 19, 15),
      locationName: "Valencia Corridor",
      locationAddress: "890 Valencia St",
      latitude: 37.7589,
      longitude: -122.4214,
      estimatedTravelMinutes: 15,
      notes: "Pick up winter coat and sourdough loaf.",
      reminderMinutesBefore: 15,
      contactIds: [],
    },
    // CONFLICT 1 (Day +1): Direct time overlap (10:00-11:30 vs 11:00-12:00)
    {
      title: "Q4 Architecture Review",
      category: ScheduleCategory.MEETING,
      startTime: atTime(now, 1, 10, 0),
      endTime: atTime(now, 1, 11, 30),
      locationName: "HQ Conference Room 4",
      locationAddress: "420 Market St",
      latitude: 37.7897,
      longitude: -122.4014,
      estimatedTravelMinutes: 25,
      notes: "Deliberate overlap conflict #1 for conflict detector testing.",
      reminderMinutesBefore: 20,
      contactIds: [alex.id],
    },
    {
      title: "Routine Dental Checkup",
      category: ScheduleCategory.APPOINTMENT,
      startTime: atTime(now, 1, 11, 0),
      endTime: atTime(now, 1, 12, 0),
      locationName: "Midtown Dental Clinic",
      locationAddress: "210 Sutter St",
      latitude: 37.7893,
      longitude: -122.4043,
      estimatedTravelMinutes: 15,
      notes: "Overlaps with Q4 Architecture Review by 30 minutes.",
      reminderMinutesBefore: 30,
      contactIds: [priya.id],
    },
    // CONFLICT 2 (Day +2): Tight commute conflict (ends 15:00, next starts 15:10 with 35m commute)
    {
      title: "Client Strategy Workshop",
      category: ScheduleCategory.WORK,
      startTime: atTime(now, 2, 13, 30),
      endTime: atTime(now, 2, 15, 0),
      locationName: "Downtown Innovation Hub",
      locationAddress: "101 Howard St",
      latitude: 37.7914,
      longitude: -122.3932,
      estimatedTravelMinutes: 20,
      notes: "Quarterly planning workshop with stakeholders.",
      reminderMinutesBefore: 15,
      contactIds: [alex.id],
    },
    {
      title: "Applied ML Systems Lecture",
      category: ScheduleCategory.CLASS,
      startTime: atTime(now, 2, 15, 10),
      endTime: atTime(now, 2, 16, 45),
      locationName: "North Campus Auditorium",
      locationAddress: "180 University Ave",
      latitude: 37.8719,
      longitude: -122.2585,
      estimatedTravelMinutes: 35,
      notes: "Deliberate tight-commute conflict #2: 10m gap vs 35m transit travel.",
      reminderMinutesBefore: 30,
      contactIds: [samira.id],
    },
    // Day +3: Birthday + Party (with EventPlan)
    {
      title: "Maya's Birthday Morning Coffee",
      category: ScheduleCategory.BIRTHDAY,
      startTime: atTime(now, 3, 9, 30),
      endTime: atTime(now, 3, 10, 30),
      locationName: "Sightglass Roasters",
      locationAddress: "270 7th St",
      latitude: 37.777,
      longitude: -122.4085,
      estimatedTravelMinutes: 15,
      notes: "Bring handwritten card and matcha gift set.",
      reminderMinutesBefore: 60,
      contactIds: [maya.id],
    },
    {
      title: "Maya's Rooftop Birthday Bash",
      category: ScheduleCategory.PARTY,
      startTime: atTime(now, 3, 19, 0),
      endTime: atTime(now, 3, 23, 0),
      locationName: "Skyline Terrace Lounge",
      locationAddress: "650 Mission St",
      latitude: 37.7875,
      longitude: -122.4009,
      estimatedTravelMinutes: 25,
      notes: "Major coordinated birthday event with guest list and sub-schedule.",
      reminderMinutesBefore: 60,
      contactIds: [maya.id, samira.id, liam.id],
    },
    // Day +4 to +6
    {
      title: "Annual Winter Lights Festival",
      category: ScheduleCategory.FESTIVAL,
      startTime: atTime(now, 5, 17, 0),
      endTime: atTime(now, 5, 21, 0),
      locationName: "Civic Center Park",
      locationAddress: "335 McAllister St",
      latitude: 37.7793,
      longitude: -122.4177,
      estimatedTravelMinutes: 20,
      notes: "Light installations and live acoustic performances.",
      reminderMinutesBefore: 45,
      contactIds: [maya.id, liam.id],
    },
    {
      title: "Phase 2 Release Freeze Deadline",
      category: ScheduleCategory.DEADLINE,
      startTime: atTime(now, 6, 17, 0),
      endTime: atTime(now, 6, 18, 0),
      locationName: "Home Office",
      locationAddress: "742 Evergreen Terrace",
      latitude: 37.7648,
      longitude: -122.4312,
      estimatedTravelMinutes: 0,
      notes: "Final verification of all sprint deliverables.",
      reminderMinutesBefore: 120,
      contactIds: [alex.id],
    },
  ];

  const createdSchedules = [];
  for (const def of scheduleDefs) {
    const item = await prisma.scheduleItem.create({
      data: {
        userId: user.id,
        title: def.title,
        category: def.category,
        startTime: def.startTime,
        endTime: def.endTime,
        locationName: def.locationName,
        locationAddress: def.locationAddress,
        latitude: def.latitude,
        longitude: def.longitude,
        estimatedTravelMinutes: def.estimatedTravelMinutes,
        notes: def.notes,
        reminderMinutesBefore: def.reminderMinutesBefore,
        contacts: def.contactIds.length
          ? { connect: def.contactIds.map((id) => ({ id })) }
          : undefined,
      },
    });
    createdSchedules.push(item);
  }

  const partyItem = createdSchedules.find((s) => s.title === "Maya's Rooftop Birthday Bash")!;
  const filmFestItem = createdSchedules.find((s) => s.title === "Autumn Indie Film & Food Festival")!;
  const lectureItem = createdSchedules.find((s) => s.title === "Applied ML Systems Lecture")!;
  const deepWorkItem = createdSchedules.find((s) => s.title === "Morning Deep Work Sprint")!;

  // EventPlan 1-to-1
  await prisma.eventPlan.create({
    data: {
      scheduleItemId: partyItem.id,
      venue: "Skyline Terrace Lounge — Private Mezzanine",
      totalBudget: 850.0,
      guestListJson: [
        { name: "Maya Patel", status: "HOST_HONOREE", rsvp: "CONFIRMED" },
        { name: "Samira Chen", status: "GUEST", rsvp: "CONFIRMED" },
        { name: "Liam O'Connor", status: "GUEST", rsvp: "MAYBE" },
        { name: "Alex Rivera", status: "GUEST", rsvp: "CONFIRMED" },
      ],
      checklistJson: [
        { item: "Confirm rooftop heater reservation", done: true },
        { item: "Pick up artisanal matcha cake", done: false },
        { item: "Finalize Spotify rooftop playlist", done: true },
        { item: "Send Uber group voucher code", done: false },
      ],
      subScheduleJson: [
        { time: "19:00", activity: "Doors open & welcome mocktails" },
        { time: "20:00", activity: "Tapas dinner & toast" },
        { time: "21:15", activity: "Cake cutting & Polaroid wall" },
        { time: "22:30", activity: "Acoustic closing set" },
      ],
    },
  });

  // Goals & Milestones
  const goalLaunch = await prisma.goal.create({
    data: {
      userId: user.id,
      title: "Ship PlanBuddy Life OS v1",
      category: "Career",
      targetDate: atTime(now, 30, 18, 0),
      status: GoalStatus.ACTIVE,
      milestones: {
        create: [
          { title: "Finalize Prisma relational schema & seed", isCompleted: true, dueDate: atTime(now, 0, 18, 0) },
          { title: "Build Smart Conflict & Commute Engine", isCompleted: false, dueDate: atTime(now, 7, 18, 0) },
          { title: "Launch Finance & Habit Analytics", isCompleted: false, dueDate: atTime(now, 21, 18, 0) },
        ],
      },
    },
  });

  const goalFitness = await prisma.goal.create({
    data: {
      userId: user.id,
      title: "Complete Half-Marathon Prep",
      category: "Health",
      targetDate: atTime(now, 45, 9, 0),
      status: GoalStatus.ACTIVE,
      milestones: {
        create: [
          { title: "Run 10K under 52 minutes", isCompleted: true, dueDate: atTime(now, -3, 9, 0) },
          { title: "Run 15K steady pace", isCompleted: false, dueDate: atTime(now, 10, 9, 0) },
          { title: "Complete 18K taper run", isCompleted: false, dueDate: atTime(now, 30, 9, 0) },
        ],
      },
    },
  });

  const goalStudy = await prisma.goal.create({
    data: {
      userId: user.id,
      title: "Master Applied ML Systems",
      category: "Learning",
      targetDate: atTime(now, 60, 20, 0),
      status: GoalStatus.ACTIVE,
      milestones: {
        create: [
          { title: "Finish Transformer inference notes", isCompleted: true, dueDate: atTime(now, -2, 20, 0) },
          { title: "Implement RAG evaluation benchmark", isCompleted: false, dueDate: atTime(now, 14, 20, 0) },
        ],
      },
    },
  });

  // Tasks across GENERAL, STUDY, WORK
  await prisma.task.createMany({
    data: [
      {
        userId: user.id,
        title: "Verify auth & session middleware flow",
        description: "Ensure protected routes redirect cleanly and session holds userId.",
        priority: TaskPriority.HIGH,
        status: TaskStatus.IN_PROGRESS,
        dueDate: atTime(now, 0, 17, 0),
        estimatedDurationMinutes: 45,
        mode: TaskMode.WORK,
        locationName: "Home Office",
        goalId: goalLaunch.id,
        scheduleItemId: deepWorkItem.id,
      },
      {
        userId: user.id,
        title: "Resolve tomorrow's 11:00 schedule conflict",
        description: "Reschedule either Q4 Architecture Review or Dental Checkup.",
        priority: TaskPriority.URGENT,
        status: TaskStatus.TODO,
        dueDate: atTime(now, 0, 20, 0),
        estimatedDurationMinutes: 15,
        mode: TaskMode.GENERAL,
      },
      {
        userId: user.id,
        title: "Read Chapter 7: Distributed Consensus & Raft",
        description: "Summarize leader election edge cases before lecture.",
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.TODO,
        dueDate: atTime(now, 2, 14, 0),
        estimatedDurationMinutes: 60,
        mode: TaskMode.STUDY,
        locationName: "North Campus Library",
        goalId: goalStudy.id,
        scheduleItemId: lectureItem.id,
      },
      {
        userId: user.id,
        title: "Order matcha birthday cake for Maya",
        description: "Confirm inscription and pickup slot at Tartine.",
        priority: TaskPriority.HIGH,
        status: TaskStatus.TODO,
        dueDate: atTime(now, 2, 17, 0),
        estimatedDurationMinutes: 20,
        mode: TaskMode.GENERAL,
        locationName: "Valencia Corridor",
        scheduleItemId: partyItem.id,
      },
      {
        userId: user.id,
        title: "Log interval splits from 10K tempo run",
        description: "Record heart-rate zones and recovery score.",
        priority: TaskPriority.LOW,
        status: TaskStatus.DONE,
        dueDate: atTime(now, -2, 19, 0),
        estimatedDurationMinutes: 15,
        mode: TaskMode.GENERAL,
        goalId: goalFitness.id,
      },
      {
        userId: user.id,
        title: "Draft slide deck for Client Strategy Workshop",
        description: "Include Q4 KPIs, timeline, and risk mitigation.",
        priority: TaskPriority.HIGH,
        status: TaskStatus.IN_PROGRESS,
        dueDate: atTime(now, 1, 18, 0),
        estimatedDurationMinutes: 90,
        mode: TaskMode.WORK,
        locationName: "HQ Studio B",
        goalId: goalLaunch.id,
      },
    ],
  });

  // Habits & 14 days of HabitLogs
  const habitsData = [
    { name: "Morning Deep Work (60m)", category: "Productivity", targetFrequency: "DAILY", currentStreak: 6, bestStreak: 12 },
    { name: "30m Zone-2 Cardio / Run", category: "Health", targetFrequency: "DAILY", currentStreak: 4, bestStreak: 9 },
    { name: "Read 25 Pages", category: "Learning", targetFrequency: "DAILY", currentStreak: 8, bestStreak: 14 },
    { name: "Zero-Inbox & Expense Log", category: "Finance", targetFrequency: "DAILY", currentStreak: 3, bestStreak: 7 },
  ];

  for (const h of habitsData) {
    const habit = await prisma.habit.create({
      data: {
        userId: user.id,
        name: h.name,
        category: h.category,
        targetFrequency: h.targetFrequency,
        currentStreak: h.currentStreak,
        bestStreak: h.bestStreak,
      },
    });

    const logs = [];
    for (let offset = -13; offset <= 0; offset++) {
      // Keep recent days completed up to currentStreak
      const completed = offset > -h.currentStreak || (offset % 3 !== 0);
      logs.push({
        habitId: habit.id,
        date: dateOnly(now, offset),
        completed,
      });
    }
    await prisma.habitLog.createMany({ data: logs });
  }

  // Budgets & Expenses
  await prisma.budget.createMany({
    data: [
      { userId: user.id, category: "Food & Dining", monthlyLimit: 550, monthYear },
      { userId: user.id, category: "Transport", monthlyLimit: 220, monthYear },
      { userId: user.id, category: "Events & Social", monthlyLimit: 600, monthYear },
      { userId: user.id, category: "Learning", monthlyLimit: 180, monthYear },
      { userId: user.id, category: "Errands & Home", monthlyLimit: 300, monthYear },
    ],
  });

  await prisma.expense.createMany({
    data: [
      {
        userId: user.id,
        amount: 68.4,
        category: "Errands & Home",
        date: atTime(now, -4, 19, 0),
        description: "Weekly groceries & vitamins at Trader Joe's",
      },
      {
        userId: user.id,
        amount: 42.5,
        category: "Events & Social",
        date: atTime(now, -2, 18, 30),
        description: "Festival food trucks & screening tickets",
        scheduleItemId: filmFestItem.id,
      },
      {
        userId: user.id,
        amount: 18.0,
        category: "Transport",
        date: atTime(now, -3, 13, 30),
        description: "BART & express transit pass reload",
      },
      {
        userId: user.id,
        amount: 24.75,
        category: "Food & Dining",
        date: atTime(now, 0, 12, 30),
        description: "Lunch bowl & espresso near HQ",
      },
      {
        userId: user.id,
        amount: 145.0,
        category: "Events & Social",
        date: atTime(now, -1, 15, 0),
        description: "Deposit for Maya's rooftop party catering",
        scheduleItemId: partyItem.id,
      },
      {
        userId: user.id,
        amount: 49.0,
        category: "Learning",
        date: atTime(now, -5, 12, 0),
        description: "Distributed Systems textbook & papers bundle",
      },
    ],
  });

  // Journal Entries
  await prisma.journalEntry.createMany({
    data: [
      {
        userId: user.id,
        date: atTime(now, -5, 21, 0),
        moodScore: 4,
        moodLabel: "Focused",
        title: "Strong start to the Distributed Systems seminar",
        content: "Raft leader election clicked today. Discussed log replication edge cases with Samira after class.",
      },
      {
        userId: user.id,
        date: atTime(now, -3, 21, 30),
        moodScore: 5,
        moodLabel: "Energized",
        title: "Clean 10K milestone & solid architecture sync",
        content: "Hit sub-52 minutes on the 10K tempo run and aligned with Alex on the Life OS data model.",
      },
      {
        userId: user.id,
        date: atTime(now, -2, 22, 0),
        moodScore: 5,
        moodLabel: "Grateful",
        title: "Waterfront film festival evening",
        content: "Great outdoor atmosphere by Pier 27. Catching up with Maya reminded me to protect weekend downtime.",
        scheduleItemId: filmFestItem.id,
      },
      {
        userId: user.id,
        date: atTime(now, -1, 21, 15),
        moodScore: 3,
        moodLabel: "Busy",
        title: "Wrapping Q4 tax prep before tomorrow's busy block",
        content: "Noticed tomorrow has an overlap between the architecture review and dental checkup—need to reschedule one early.",
      },
      {
        userId: user.id,
        date: atTime(now, 0, 12, 45),
        moodScore: 4,
        moodLabel: "Calm",
        title: "Deep work sprint cleared major blockers",
        content: "Two and a half uninterrupted hours this morning made a huge difference for focus.",
        scheduleItemId: deepWorkItem.id,
      },
    ],
  });

  // Achievements
  await prisma.achievement.createMany({
    data: [
      {
        userId: user.id,
        code: "FIRST_WEEK_LOGGED",
        title: "Life OS Architect",
        description: "Initialized your complete schedule, goals, habits, and finance workspace.",
      },
      {
        userId: user.id,
        code: "STREAK_7_DAYS",
        title: "Consistency Engine",
        description: "Maintained a 7+ day reading and deep work habit streak.",
      },
      {
        userId: user.id,
        code: "MILESTONE_HUNTER",
        title: "Milestone Hunter",
        description: "Completed your first goal milestones ahead of target date.",
      },
    ],
  });

  console.log(`Seeded Life OS demo account (${demoEmail}) with 14-day dataset.`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
