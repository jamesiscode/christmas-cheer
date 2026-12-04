import { PipSpotInfo, PostcardConfig, TeacherNote } from '../types/presentation';

export const DEFAULT_SCHOOL_NAME = 'Yaumati Catholic Primary School';
export const STORAGE_SCHOOL_KEY = 'ycps_xmas_school_name_v4';
export const STORAGE_TEXT_KEY = 'ycps_xmas_slide_text_overrides_v4';
export const STORAGE_POSTCARD_KEY = 'ycps_xmas_postcard_preset_v4';

export const DEFAULT_POSTCARD_PRESET: PostcardConfig = {
  imageUrl: '',
  showGuides: true,
  fields: [
    {
      id: 'message',
      label: 'Message',
      placeholder: 'Merry Christmas!',
      text: '',
      x: 12,
      y: 20,
      w: 42,
      size: 22,
      minH: 150,
      showLabel: false,
    },
    {
      id: 'to',
      label: 'To',
      placeholder: 'Mom and Dad',
      text: '',
      x: 54,
      y: 40,
      w: 40,
      size: 24,
      minH: 34,
      showLabel: false,
    },
    {
      id: 'from',
      label: 'From',
      placeholder: '(Your Name)',
      text: '',
      x: 54,
      y: 64,
      w: 40,
      size: 24,
      minH: 34,
      showLabel: false,
    },
  ],
};

export function clonePostcardPreset(src: unknown): PostcardConfig {
  const raw = src && typeof src === 'object' ? (src as Partial<PostcardConfig>) : {};
  const rawFields = Array.isArray(raw.fields) ? raw.fields : [];

  const fields = DEFAULT_POSTCARD_PRESET.fields.map((def) => {
    const match = rawFields.find(
      (item): item is PostcardConfig['fields'][number] =>
        Boolean(item && typeof item === 'object' && item.id === def.id),
    );
    if (!match) return { ...def };
    const w = typeof match.w === 'number' && Number.isFinite(match.w) ? Math.max(10, Math.min(95, match.w)) : def.w;
    const x = typeof match.x === 'number' && Number.isFinite(match.x) ? Math.max(0, Math.min(100 - w, match.x)) : def.x;
    const y = typeof match.y === 'number' && Number.isFinite(match.y) ? Math.max(0, Math.min(85, match.y)) : def.y;
    const color =
      typeof match.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(match.color.trim())
        ? match.color.trim()
        : undefined;
    const lineColors = Array.isArray(match.lineColors)
      ? match.lineColors.map((c) =>
          typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c.trim()) ? c.trim() : '#1C2A22',
        )
      : undefined;
    return {
      id: def.id,
      label: typeof match.label === 'string' && match.label.trim() ? match.label : def.label,
      placeholder: typeof match.placeholder === 'string' ? match.placeholder : def.placeholder,
      text: typeof match.text === 'string' ? match.text : def.text,
      color,
      lineColors,
      x,
      y,
      w,
      size: typeof match.size === 'number' && Number.isFinite(match.size) ? Math.max(12, Math.min(64, match.size)) : def.size,
      minH: typeof match.minH === 'number' && Number.isFinite(match.minH) ? Math.max(20, Math.min(400, match.minH)) : def.minH,
      showLabel: def.id === 'message' ? false : typeof match.showLabel === 'boolean' ? match.showLabel : def.showLabel,
    };
  });

  return {
    imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl : '',
    showGuides: raw.showGuides !== false,
    fields,
  };
}

export const PIP_SPOTS: PipSpotInfo[] = [
  { id: 1, slideIndex: 3, slideLabel: 'Slide 4', description: '1. Phonics Christmas Tree (Slide 4)' },
  { id: 2, slideIndex: 11, slideLabel: 'Slide 12', description: '2. Story Happy Ending (Slide 12)' },
  { id: 3, slideIndex: 16, slideLabel: 'Slide 17', description: '3. Game Time Gift (Slide 17)' },
  { id: 4, slideIndex: 22, slideLabel: 'Slide 23', description: '4. Christmas Puzzle (Slide 23)' },
  { id: 5, slideIndex: 26, slideLabel: 'Slide 27', description: '5. Carolers (Slide 27)' },
];

// Index -> PipSpotId on slides that have a hidden Pip hotspot
export const SLIDE_PIP_MAP: Record<number, 1 | 2 | 3 | 4 | 5> = {
  3: 1,
  11: 2,
  16: 3,
  22: 4,
  26: 5,
};

export const TEACHER_NOTES: TeacherNote[] = [
  {
    slideNumber: 1,
    title: 'Welcome to Open Day!',
    mins: '0:00 – 1:30',
    edb: 'Warm Transition & Affective Security',
    tip: 'Greet visiting K1–K3 children and parents at eye level. Wave together and say “Merry Christmas!” Tap the big Start button when ready.',
    dark: true,
  },
  {
    slideNumber: 2,
    title: 'Today’s 40-Min Adventure',
    mins: '1:30 – 2:30',
    edb: 'Visual Routine & Self-Regulation',
    tip: 'Point to each colorful icon so young learners know what comes next—this lowers anxiety for first-time school visitors.',
  },
  {
    slideNumber: 3,
    title: 'Meet Sneaky Pip!',
    mins: '2:30 – 3:30',
    edb: 'Visual Attention & Curiosity',
    tip: 'Point to BIG Pip and TINY Pip side-by-side so children know the exact little peeking face to hunt for! Tap the tiny Pip bubble together as a warm-up practice.',
  },
  {
    slideNumber: 4,
    title: 'Phonics & TPR Warm-Up',
    mins: '3:30 – 6:00',
    edb: 'Language — Phonemic Awareness (No Rote Drilling)',
    tip: 'Model pure letter sounds (/s/, /r/, /t/, /g/) paired with big body actions. Tap each card for a chime! (PIP SPOT #1 is hiding in the Tt Christmas Tree!)',
  },
  {
    slideNumber: 5,
    title: 'Song 1: Jingle Bells',
    mins: '6:00 – 9:00',
    edb: 'Arts & Creativity — Rhythm & Choral Singing',
    tip: 'Press “Play Melody & Sing!” to launch the karaoke highlight! Have kids shake imaginary bells on “Jingle bells!” and steer a sleigh on “One-horse open sleigh!”',
  },
  {
    slideNumber: 6,
    title: 'Move Break 1: Sleigh Stretch',
    mins: '9:00 – 10:30',
    edb: 'Physical Fitness & Health — Gross Motor',
    tip: 'Stand up! Reach high for the star, fly wide like reindeer, and wiggle like snowflakes before sitting calmly for Story Time.',
  },
  {
    slideNumber: 7,
    title: 'Story p.1: Meet Rudolph',
    mins: '10:30 – 12:00',
    edb: 'Early Literacy — Print Awareness & Storytelling',
    tip: 'Tap the chant button and teach the repeating ESL chant: “Shine, shine, red nose, shine!”',
  },
  {
    slideNumber: 8,
    title: 'Story p.2: Lonely in Snow',
    mins: '12:00 – 13:30',
    edb: 'Self & Society — Empathy & Emotion Naming',
    tip: 'Pause and ask children to show a “sad face”. Ask: “Is it nice to laugh at friends?” Invite gentle kindness words.',
  },
  {
    slideNumber: 9,
    title: 'Story p.3: Foggy Christmas Eve',
    mins: '13:30 – 15:00',
    edb: 'Critical Thinking — Story Prediction',
    tip: 'Make windy “WHOOSH!” sounds together. Pause before clicking Next and ask: “Oh no! Who can help Santa see in the fog?”',
  },
  {
    slideNumber: 10,
    title: 'Story p.4: Santa’s Question',
    mins: '15:00 – 16:30',
    edb: 'Confidence & Oral Participation',
    tip: 'Read Santa’s question warmly. Count “1, 2, 3!” and have the whole class shout “YES, SANTA!” together!',
  },
  {
    slideNumber: 11,
    title: 'Story p.5: Flying High!',
    mins: '16:30 – 18:00',
    edb: 'Listening Comprehension & Total Physical Response',
    tip: 'Spread arms like wings and lean left and right as Rudolph flies! Chant “Shine, shine, red nose, shine!” together.',
  },
  {
    slideNumber: 12,
    title: 'Story p.6: Hooray for Rudolph!',
    mins: '18:00 – 19:15',
    edb: 'Moral & Positive Values (YCPS Kindness)',
    tip: 'Cheer “HOORAY!” Celebrate that being different makes every child special. (PIP SPOT #2 is peeking from the bottom-right corner of the scene!)',
  },
  {
    slideNumber: 13,
    title: 'Song 2: Rudolph Song',
    mins: '19:15 – 21:15',
    edb: 'Music & Vocabulary Reinforcement',
    tip: 'Press “Play Melody & Sing!” and tap noses gently on “very shiny nose!” Great repetition of story vocabulary.',
  },
  {
    slideNumber: 14,
    title: 'Quick Story Check!',
    mins: '21:15 – 22:15',
    edb: 'Formative Comprehension Check (Playful)',
    tip: 'Invite a child to tap the answers—or use your presenter clicker to reveal Q1 then Q2. Celebrate every try!',
  },
  {
    slideNumber: 15,
    title: 'Kindness Star Circle',
    mins: '22:15 – 23:00',
    edb: 'YCPS Catholic Core Values (Love & Kindness)',
    tip: 'Quick 45-second circle chat: “How can we be kind today?” Let 2–3 children share or tap the kindness cards.',
  },
  {
    slideNumber: 16,
    title: 'Move Break 2: Christmas Actions!',
    mins: '23:00 – 25:00',
    edb: 'Physical Self-Control & Listening Skills',
    tip: 'Press “SPIN ACTION!” to pick a fun Christmas dance move and have everyone act it out together!',
  },
  {
    slideNumber: 17,
    title: 'Quiz & Puzzle Game Time!',
    mins: '25:00 – 25:30',
    edb: 'Motivation & Classroom Focus',
    tip: 'Quick hype slide before quizzes! Remind children to keep sharp eyes open—(PIP SPOT #3 is peeking right above the red gift box!)',
  },
  {
    slideNumber: 18,
    title: 'Quiz 1: Who Am I?',
    mins: '25:30 – 26:45',
    edb: 'Listening for Clues & Deduction',
    tip: 'Press Next on your clicker to reveal Clues 1, 2, and 3 one by one—no spoilers! Press Next once more for Santa’s big reveal.',
  },
  {
    slideNumber: 19,
    title: 'Ta-da! It’s Santa Claus!',
    mins: '26:45 – 27:15',
    edb: 'Positive Reinforcement & Joyful Speaking',
    tip: 'Do 3 big belly laughs together: “HO! HO! HO!” Ask: “What color is Santa’s coat?” (Red!)',
  },
  {
    slideNumber: 20,
    title: 'Quiz 2: Count the Reindeer',
    mins: '27:15 – 28:30',
    edb: 'Early Childhood Maths — 1-to-1 Counting',
    tip: 'Use your wireless clicker (Next) OR let children tap boxes 1–5 directly on the smartboard to pop out each reindeer!',
  },
  {
    slideNumber: 21,
    title: 'Puzzle 1: Odd One Out!',
    mins: '28:30 – 29:30',
    edb: 'Nature & Living — Seasons Classification',
    tip: 'Ask why Hot Sun is different from Snowman, Tree, and Gift. Let a child tap C (or press Next on your clicker).',
  },
  {
    slideNumber: 22,
    title: 'Puzzle 2: What Comes Next?',
    mins: '29:30 – 30:30',
    edb: 'Early Maths — ABAB Pattern Recognition',
    tip: 'Clap and chant the rhythm: “Tree, Gift, Tree, Gift… TREE!” Tap A or press Next to snap the tree into the mystery box.',
  },
  {
    slideNumber: 23,
    title: 'Puzzle 3: Group Puzzle!',
    mins: '30:30 – 32:00',
    edb: 'Collaboration, Turn-Taking & Visual-Spatial Skills',
    tip: 'Hand each group the Christmas jigsaw. Encourage turn-taking and kind words. (PIP SPOT #4 is peeking from the corner of the jigsaw puzzle!)',
  },
  {
    slideNumber: 24,
    title: 'Move Break 3: Finger Warm-Up',
    mins: '32:00 – 33:00',
    edb: 'Fine-Motor Preparation (Pre-Writing)',
    tip: 'Transition smoothly from games to postcard craft: wiggle 10 cold fingers, open-shut mittens, and pinch crayons ready!',
  },
  {
    slideNumber: 25,
    title: 'Postcard: 3 Easy Steps',
    mins: '33:00 – 34:00',
    edb: 'Executive Function — Sequencing Steps',
    tip: 'Walk parents and kids through the 3 numbered steps slowly BEFORE handing out crayons and colouring pencils.',
  },
  {
    slideNumber: 26,
    title: 'Make Your Postcard!',
    mins: '34:00 – 39:00',
    edb: 'Guided ESL Writing & Family Connection',
    tip: 'Drag or tap Word Bank phrases into the postcard on screen as a model, start the 7-min timer, and circulate warmly as families write together!',
  },
  {
    slideNumber: 27,
    title: 'Song 3: We Wish You…',
    mins: '39:00 – 40:00',
    edb: 'Traditional Music & Community Spirit',
    tip: 'Invite visiting parents to clap and sing along! (PIP SPOT #5 is peeking at the top-right above the carolers!)',
  },
  {
    slideNumber: 28,
    title: 'Big Finale: Pip Is Big Again!',
    mins: '40:00 – 41:00',
    edb: 'Closure & Shared Celebration',
    tip: 'Check all 5 Gold Stars on the Pip checklist! Finding all 5 automatically brings Big Pip back—or tap the button to reveal Big Pip!',
  },
  {
    slideNumber: 29,
    title: 'Merry Christmas & Goodbye!',
    mins: '41:00 – 41:30',
    edb: 'Warm Home-School Partnership',
    tip: 'Thank families for visiting Yaumati Catholic Primary School! Remind kids to take their Christmas postcards home.',
    dark: true,
  },
];
