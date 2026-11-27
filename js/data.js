/* Find Your Village — seed data (all people and groups are fictional). */
(function () {
  'use strict';

  // Every tag id is unique across categories so groups can mix them freely.
  const TAGS = {
    // Kid stages
    expecting: { label: 'Expecting', emoji: '🤰' },
    newborn: { label: 'Newborn (0–1)', emoji: '👶' },
    toddler: { label: 'Toddler (1–4)', emoji: '🧸' },
    school: { label: 'School age', emoji: '🎒' },
    teen: { label: 'Teens', emoji: '🎧' },

    // Situation
    'first-time': { label: 'First-time mom', emoji: '🌱' },
    single: { label: 'Single mom', emoji: '💪' },
    working: { label: 'Working mom', emoji: '💼' },
    wfh: { label: 'Work from home', emoji: '💻' },
    sahm: { label: 'Stay-at-home', emoji: '🏡' },
    military: { label: 'Military spouse', emoji: '🎖️' },
    'new-to-town': { label: 'New to town', emoji: '📦' },
    nicu: { label: 'NICU mom', emoji: '💛' },
    'special-needs': { label: 'Special-needs parent', emoji: '🧩' },
    multiples: { label: 'Twins / multiples', emoji: '👯' },
    homeschool: { label: 'Homeschooling', emoji: '📚' },
    blended: { label: 'Blended family', emoji: '🔗' },

    // Values
    faith: { label: 'Faith', emoji: '🙏' },
    gentle: { label: 'Gentle parenting', emoji: '🕊️' },
    outdoors: { label: 'Outdoors', emoji: '🌲' },
    fitness: { label: 'Fitness', emoji: '🏃‍♀️' },
    health: { label: 'Health-conscious', emoji: '🥑' },
    creativity: { label: 'Creativity', emoji: '🎨' },
    education: { label: 'Education', emoji: '🧠' },
    community: { label: 'Community', emoji: '🤝' },
    sustainability: { label: 'Sustainability', emoji: '♻️' },
    humor: { label: 'Humor', emoji: '😂' },

    // Looking for
    playdates: { label: 'Playdates', emoji: '🛝' },
    friendship: { label: 'Friendship', emoji: '💞' },
    support: { label: 'Support', emoji: '🫶' },
    walking: { label: 'Walking buddy', emoji: '👟' },
    mnoh: { label: "Mom's night out", emoji: '🍷' },
    advice: { label: 'Advice', emoji: '💬' },
  };

  const CATEGORIES = {
    stages: ['expecting', 'newborn', 'toddler', 'school', 'teen'],
    situation: ['first-time', 'single', 'working', 'wfh', 'sahm', 'military', 'new-to-town', 'nicu', 'special-needs', 'multiples', 'homeschool', 'blended'],
    values: ['faith', 'gentle', 'outdoors', 'fitness', 'health', 'creativity', 'education', 'community', 'sustainability', 'humor'],
    looking: ['playdates', 'friendship', 'support', 'walking', 'mnoh', 'advice'],
  };

  const PALETTES = [
    ['#FFB38A', '#E8735A'], ['#A8D5BA', '#5E9C76'], ['#C9B6F2', '#8A6FD1'],
    ['#FFD27A', '#E9A23B'], ['#9ED3E6', '#4C97B8'], ['#F7A8C4', '#D46A93'],
    ['#B8E0A6', '#6FAE55'], ['#F5B9A0', '#C9654B'],
  ];

  const m = (id, name, age, distance, hood, stages, situation, values, looking, emoji, willConnect, bio, opener) => ({
    id, name, age, distance, hood, stages, situation, values, looking, emoji, willConnect, bio, opener,
    colors: PALETTES[(id.charCodeAt(1) + id.length * 3) % PALETTES.length],
  });

  const MOMS = [
    m('m1', 'Maya Thompson', 31, 2.1, 'Riverside', ['toddler'], ['first-time', 'working'], ['outdoors', 'fitness', 'gentle'], ['playdates', 'walking', 'friendship'], '🌿', true,
      'Nurse on a 3x12 schedule with a wild 2-year-old named Theo. On my days off you’ll find us at the splash pad or on a trail with the jogging stroller.',
      'Hi! So glad we connected 😊 Theo is obsessed with the splash pad right now — are you a park person too?'),
    m('m2', 'Priya Raman', 34, 3.4, 'Oak Hill', ['newborn', 'school'], ['working', 'new-to-town'], ['education', 'creativity', 'health'], ['friendship', 'advice', 'playdates'], '🪁', true,
      'Just moved here for my husband’s job. Mom of a 7-year-old artist and a 4-month-old who refuses naps. Would love to find our people!',
      'Hello! We’re still learning the area — any favorite family spots you’d recommend?'),
    m('m3', 'Jasmine Carter', 28, 1.2, 'Midtown', ['newborn'], ['single', 'first-time'], ['faith', 'community'], ['support', 'friendship', 'walking'], '🌻', true,
      'Solo mama to baby Amara (5 months). Church choir, long walks, and way too much iced coffee. Looking for real-talk friends.',
      'Hey friend! It’s so nice to meet another mama nearby 💛 How old is your little one?'),
    m('m4', 'Elena Morales', 36, 5.8, 'Westgate', ['school', 'teen'], ['sahm', 'homeschool'], ['faith', 'education', 'outdoors'], ['playdates', 'advice', 'mnoh'], '📚', true,
      'Homeschooling three kids (9, 12, 14). We do nature study Fridays and I’m always looking for families to join our field trips.',
      'Hi there! Always happy to meet more families. Have you ever looked into homeschooling or co-ops?'),
    m('m5', 'Hannah Kim', 30, 4.0, 'Northside', ['expecting'], ['first-time', 'working'], ['health', 'fitness', 'sustainability'], ['support', 'advice', 'friendship'], '🍋', true,
      '28 weeks with our first! UX designer, prenatal yoga devotee, and currently researching every stroller on earth. Help.',
      'Yay, hi! I’m 28 weeks and have SO many questions. Any baby gear you swear by?'),
    m('m6', 'Brianna Wallace', 33, 7.5, 'Fort Hollis', ['toddler', 'school'], ['military', 'new-to-town'], ['faith', 'fitness', 'community'], ['friendship', 'mnoh', 'playdates'], '🎖️', true,
      'Army wife, 4th PCS move, two boys (3 and 6). I host a mean taco night and I’m great at making friends fast — I’ve had practice!',
      'Hey! Military life means I’m a pro at making new friends 😄 Want to grab tacos sometime?'),
    m('m7', 'Sofia Rossi', 29, 0.8, 'Riverside', ['newborn'], ['nicu', 'first-time'], ['gentle', 'health'], ['support', 'walking', 'friendship'], '🕊️', true,
      'Our girl spent 41 days in the NICU and is now a thriving, chunky 6-month-old. I’d love to meet moms who get it.',
      'Hi! Thank you for connecting 💛 It means a lot to meet moms nearby. How are you doing, really?'),
    m('m8', 'Aaliyah Brooks', 38, 9.2, 'Eastwood', ['school'], ['special-needs', 'working'], ['education', 'community', 'humor'], ['support', 'advice', 'mnoh'], '🧩', false,
      'School counselor and mom to Jordan (8, autistic, LEGO genius). Fluent in IEPs and sarcasm. Always down for a mom’s night out.',
      'Hey! Always good to meet another mom who’s navigating it all. How’s your week going?'),
    m('m9', 'Chloe Bennett', 27, 2.7, 'Maple Park', ['toddler'], ['sahm', 'multiples'], ['creativity', 'gentle', 'outdoors'], ['playdates', 'walking', 'support'], '👯', true,
      'Twin girls (2) + one very tired mama. Messy-play enthusiast. If you have a backyard or a park recommendation, we’re in.',
      'Hiii! The twins and I would love a playdate buddy 🛝 What does your week usually look like?'),
    m('m10', 'Rachel Goldberg', 35, 6.1, 'Downtown', ['school', 'teen'], ['working', 'single'], ['humor', 'education', 'fitness'], ['mnoh', 'friendship', 'advice'], '☕', true,
      'Attorney, divorced, two kids (11 & 15). I run at 5am and laugh at my own jokes. Looking for moms who need a night out as badly as I do.',
      'Hello! Okay, important question first: wine bar or brunch? 😂'),
    m('m11', 'Mei Lin Chen', 32, 3.9, 'Oak Hill', ['toddler', 'newborn'], ['working', 'multiples'], ['education', 'health', 'creativity'], ['playdates', 'advice'], '🎨', true,
      'Pharmacist with twin 3-year-olds and a brand-new baby boy. Yes, three under four. Yes, I’m tired. Let’s do a playdate!',
      'Hi! Three under four over here 😅 Would love a playdate when things calm down — or even if they don’t!'),
    m('m12', 'Tasha Nguyen', 30, 12.4, 'Pine Ridge', ['toddler'], ['military', 'sahm'], ['outdoors', 'faith', 'fitness'], ['walking', 'playdates', 'friendship'], '🥾', false,
      'Navy spouse, hubby is deployed until spring. My 2-year-old and I hike every weekend. Walking buddies wanted!',
      'Hey! Love finding other outdoorsy moms. Do you have a favorite trail?'),
    m('m13', 'Grace Okafor', 37, 4.6, 'Westgate', ['teen', 'school'], ['special-needs', 'sahm'], ['faith', 'community', 'gentle'], ['support', 'friendship'], '🌸', true,
      'Mom of four, including my sweet Daniel who has Down syndrome. Our home is loud and full of love. I love connecting moms with resources.',
      'Hello, friend! So happy to connect 🌸 If you ever need resources or just a listening ear, I’m here.'),
    m('m14', 'Lauren Mitchell', 26, 1.9, 'Maple Park', ['expecting', 'toddler'], ['sahm'], ['outdoors', 'sustainability', 'gentle'], ['playdates', 'walking'], '🌼', true,
      'Expecting baby #2 in March! My 18-month-old loves dirt, ducks, and dogs. Cloth diapers, garden, farmers market every Saturday.',
      'Hi! Are you ever at the Saturday farmers market? We’re there every week 🌼'),
    m('m15', 'Nadia Haddad', 33, 8.3, 'Midtown', ['newborn'], ['new-to-town', 'working'], ['creativity', 'humor', 'health'], ['friendship', 'mnoh', 'walking'], '🎶', true,
      'Musician-turned-marketing-manager, new to the city with a 9-month-old. I need friends who don’t mind a stroller at the coffee shop.',
      'Hey! New to town too? Let’s find the best stroller-friendly coffee shop together ☕'),
    m('m16', 'Kayla Johnson', 29, 15.0, 'Lakeview', ['school'], ['single', 'working'], ['fitness', 'humor', 'faith'], ['mnoh', 'friendship', 'playdates'], '🏀', true,
      'Single mom to a 7-year-old ball-is-life kid. Personal trainer by day, Netflix critic by night. Always down for a moms’ game night.',
      'Hi hi! Always nice to meet another mama. What do you do for fun when you get a break?'),
    m('m17', 'Isabel Ortiz', 34, 5.2, 'Oak Hill', ['toddler', 'school'], ['homeschool', 'sahm'], ['education', 'outdoors', 'creativity'], ['playdates', 'advice', 'friendship'], '🌎', true,
      'Bilingual household (Spanish/English), homeschooling a 6-year-old with a 3-year-old tagalong. We love museums and messy science.',
      '¡Hola! So nice to meet you. We’re always looking for museum and science-day buddies 🔬'),
    m('m18', 'Emma Larsen', 31, 2.3, 'Northside', ['newborn'], ['first-time', 'nicu'], ['health', 'gentle', 'sustainability'], ['support', 'advice', 'walking'], '🌙', false,
      'Baby Leo was born at 31 weeks and is now 4 months adjusted. Learning to trust my mom instincts one day at a time.',
      'Hi! Thank you for reaching out. It’s been a journey — would love to swap stories.'),
    m('m19', 'Danielle Price', 40, 10.6, 'Eastwood', ['teen'], ['working', 'blended'], ['humor', 'fitness', 'community'], ['mnoh', 'friendship', 'advice'], '🍷', true,
      'Bonus mom + bio mom to 4 teenagers. Nurse manager. I’ve seen it all and I’m happy to share the wisdom (and the wine).',
      'Well hello! Teen-mom veteran here, ask me anything 😂 How are things on your end?'),
    m('m20', 'Fatima Siddiqui', 30, 3.1, 'Riverside', ['expecting', 'toddler'], ['working', 'new-to-town'], ['faith', 'education', 'health'], ['friendship', 'playdates', 'support'], '🌙', true,
      'Software engineer, expecting #2 in January, and chasing a curious 3-year-old. We moved here last summer and miss our community.',
      'Assalamu alaikum and hello! 😊 Excited to connect. How long have you lived in the area?'),
    m('m21', 'Olivia Park', 32, 6.8, 'Lakeview', ['toddler'], ['special-needs', 'first-time', 'wfh'], ['gentle', 'creativity', 'community'], ['support', 'playdates'], '🦋', true,
      'Work-from-home illustrator. My son has a rare genetic condition and is the bravest little guy I know. Sensory-friendly playdates welcome!',
      'Hi! So nice to meet you 🦋 Do you know any sensory-friendly spots around here?'),
  ];

  const g = (id, name, emoji, type, members, tags, memberIds, desc, seed) => ({
    id, name, emoji, type, members, tags, memberIds, desc, seed,
    colors: PALETTES[(id.length * 5 + id.charCodeAt(id.length - 1)) % PALETTES.length],
  });

  // seed: [memberId, text, minutesAgo]
  const GROUPS = [
    g('g1', 'Sunrise Stroller Walkers', '🌅', 'local', 34, ['walking', 'newborn', 'fitness', 'outdoors'], ['m1', 'm7', 'm14'],
      'Early-morning stroller loops around Riverside Park. All paces welcome, coffee after.',
      [['m1', 'Walking the river loop tomorrow at 7:15 — meet at the north gate! ☀️', 180], ['m7', 'Count us in. Bringing the rain cover just in case 😅', 150]]),
    g('g2', 'First-Time Mom Circle', '🍼', 'online', 212, ['first-time', 'expecting', 'newborn', 'support', 'advice'], ['m3', 'm5', 'm18'],
      'No question is too small. A judgment-free space for brand-new moms and moms-to-be.',
      [['m5', 'Is it normal to wash every single baby outfit before the birth? Asking for a nesting friend (me).', 300], ['m3', 'YES. And then you’ll do it again when they spit up on everything 😂', 280]]),
    g('g3', 'Working Moms After Hours', '💼', 'online', 148, ['working', 'wfh', 'mnoh', 'friendship', 'humor'], ['m10', 'm11', 'm15'],
      'Pumping-at-work tips, daycare drama, and a monthly virtual happy hour. Laptops closed, cameras optional.',
      [['m10', 'Virtual happy hour is Thursday at 8:30 after bedtime. BYO beverage 🍷', 600], ['m15', 'I will be there in pajamas.', 540]]),
    g('g4', 'NICU Grads & Their Moms', '💛', 'online', 87, ['nicu', 'support', 'newborn', 'health'], ['m7', 'm18'],
      'For moms whose babies started life in the NICU. Milestones, worries, and celebrations — all of them.',
      [['m18', 'Leo hit 12 lbs today!! 🎉', 90], ['m7', 'Ahh that’s huge! Celebrating with you 💛', 70]]),
    g('g5', 'Toddler Park Playgroup', '🛝', 'local', 56, ['toddler', 'playdates', 'outdoors', 'friendship'], ['m1', 'm9', 'm14', 'm11'],
      'Weekly meetups at rotating parks. Toddlers run wild, moms actually finish a sentence.',
      [['m9', 'Maple Park this Wednesday at 10? The twins need to burn energy 😅', 240], ['m14', 'We’ll be there with sidewalk chalk!', 200]]),
    g('g6', 'Faith & Family Coffee', '☕', 'local', 41, ['faith', 'community', 'friendship', 'support'], ['m3', 'm13', 'm20'],
      'Tuesday morning coffee and conversation for moms of faith. Kids welcome — there’s a play corner.',
      [['m13', 'This week’s coffee is at Grace Hall — I’m bringing muffins 🧁', 400]]),
    g('g7', 'Homeschool Co-op Collective', '📚', 'local', 29, ['homeschool', 'education', 'school', 'creativity', 'outdoors'], ['m4', 'm17'],
      'Shared classes, field trips, and curriculum swaps for local homeschooling families.',
      [['m4', 'Nature study Friday at Pine Ridge — we’re doing leaf rubbings 🍂', 1440], ['m17', 'We’re in! I’ll bring magnifying glasses.', 1300]]),
    g('g8', 'Single Moms Strong', '💪', 'online', 133, ['single', 'support', 'friendship', 'advice'], ['m3', 'm10', 'm16'],
      'You’re doing it all — you don’t have to do it alone. Encouragement, swaps, and honest talk.',
      [['m16', 'Reminder: you are doing an amazing job. Even if dinner was cereal. 🥣', 720]]),
    g('g9', 'Military Spouse Mamas', '🎖️', 'online', 96, ['military', 'new-to-town', 'support', 'friendship'], ['m6', 'm12'],
      'Deployments, PCS moves, and making friends fast. We’ve got your six.',
      [['m12', 'Deployment day 112. Anyone want to do a FaceTime coffee tomorrow?', 360], ['m6', 'Yes! 9am? ☕', 330]]),
    g('g10', 'Special Needs Parent Network', '🧩', 'online', 118, ['special-needs', 'support', 'advice', 'community'], ['m8', 'm13', 'm21'],
      'IEP help, therapy recommendations, and moms who truly understand the journey.',
      [['m8', 'IEP season is here. Happy to look over anyone’s goals — DM me!', 500], ['m21', 'You are a gift, Aaliyah 🙏', 470]]),
    g('g11', 'Twins & Multiples Club', '👯', 'local', 22, ['multiples', 'playdates', 'support', 'toddler'], ['m9', 'm11'],
      'Double (or triple) the fun, double the laundry. Gear swaps and multiples-friendly meetups.',
      [['m11', 'Selling our double stroller — barely used, I’ll give a club discount!', 900]]),
    g('g12', 'Gentle Parenting Book Club', '📖', 'online', 64, ['gentle', 'education', 'advice', 'creativity'], ['m7', 'm14', 'm21'],
      'One parenting book a month, discussed over Zoom after bedtime. This month: “How to Talk So Little Kids Will Listen.”',
      [['m14', 'Chapter 3 was SO good. The “give choices” trick worked at breakfast!', 200]]),
    g('g13', "Mom's Night Out Crew", '🍷', 'local', 47, ['mnoh', 'humor', 'friendship', 'fitness'], ['m10', 'm19', 'm6'],
      'Monthly dinners, trivia nights, and the occasional karaoke. Moms need nights out too.',
      [['m19', 'Trivia at Hops & Barley on the 12th! We need a team name 🧠', 600], ['m10', '“Sorry We’re Late, Kids”', 560]]),
    g('g14', 'New in Town Welcome Wagon', '🏡', 'local', 38, ['new-to-town', 'friendship', 'playdates', 'community'], ['m2', 'm15', 'm20'],
      'Just moved? Find doctors, daycares, the good parks — and new friends — fast.',
      [['m2', 'Does anyone have a pediatric dentist recommendation?', 260], ['m20', 'Bright Smiles on Oak Ave! They have a ball pit in the waiting room 🦷', 230]]),
  ];

  const CHAT_REPLIES = [
    [/(playdate|play date|park|playground|splash)/i, [
      'A playdate sounds perfect! How about Saturday morning at the park? 🛝',
      'Yes please! My kiddo would love that. Weekday mornings are usually easiest for us.',
    ]],
    [/(coffee|tea|latte|brunch|lunch)/i, [
      'Yes to coffee! ☕ I know a cute spot with a little play corner.',
      'Brunch with kids is chaos but I’m in 😂 When works for you?',
    ]],
    [/(walk|stroller|hike|trail)/i, [
      'I’m always up for a walk! Mornings around 8 work best for me 👟',
      'Love that. The river loop is flat and stroller-friendly — want to try it this week?',
    ]],
    [/(night out|wine|dinner|drinks|trivia)/i, [
      'Oh I NEED a night out 🙌 Let me line up a sitter and we’ll pick a date!',
      'Count me in. I haven’t had an adult dinner in months 😂',
    ]],
    [/(sleep|tired|exhausted|nap|rough|hard)/i, [
      'Oh I feel this so much 🫶 You’re doing better than you think. Want to vent over a walk sometime?',
      'Solidarity, mama. It really does get easier — and you don’t have to do it alone.',
    ]],
    [/\b(hi|hey|hello|hiya)\b/i, [
      'Hi {me}! 😊 So happy we matched. How’s your week going?',
      'Hey {me}! Tell me a little about your crew!',
    ]],
    [/\?\s*$/, [
      'Great question! Honestly I’m still figuring it out myself 😅 What about you?',
      'Hmm, good question — let me think and get back to you. Want to chat about it over coffee?',
    ]],
  ];

  const GENERIC_REPLIES = [
    'That’s so sweet, {me} 😊 I’m really glad we connected!',
    'Ha, I love that! We should definitely get the kids together soon.',
    'Totally agree. It’s so nice to talk to someone who gets it 💛',
    'Same here! What part of town are you in?',
    'Okay, you’re officially my new favorite mom friend 😂',
  ];

  const GROUP_REPLIES = [
    'Welcome, {me}! 👋 So glad you’re here.',
    'Love this! Count me in 🙌',
    'Yes! Great idea, {me}.',
    'Ha, same here 😂',
    'Thanks for sharing — so helpful!',
    'I’ll bring snacks 🍪',
  ];

  window.FYV_DATA = { TAGS, CATEGORIES, PALETTES, MOMS, GROUPS, CHAT_REPLIES, GENERIC_REPLIES, GROUP_REPLIES };
})();
