import { SlideEditFieldMeta } from '../types/presentation';

export const SLIDE_EDIT_META: Record<number, SlideEditFieldMeta[]> = {
  0: [
    { key: '0_0', label: 'Main Title', defaultValue: 'A Christmas Adventure' },
  ],
  1: [
    { key: '1_0', label: 'Slide Heading', defaultValue: 'Today’s Christmas Adventure!' },
    { key: '1_1', label: 'Subtitle', defaultValue: 'Look at all the fun things we will do together today:' },
    { key: '1_2', label: 'Stop 1 Title', defaultValue: 'Sing & Warm Up' },
    { key: '1_3', label: 'Stop 1 Desc', defaultValue: 'Phonics + Jingle Bells + Move Break' },
    { key: '1_4', label: 'Stop 2 Title', defaultValue: 'Rudolph’s Story' },
    { key: '1_5', label: 'Stop 2 Desc', defaultValue: 'Picture Book, Song & Kindness Circle' },
    { key: '1_6', label: 'Stop 3 Title', defaultValue: 'Christmas Actions' },
    { key: '1_7', label: 'Stop 3 Desc', defaultValue: 'Spin & Act Out 5 Fun Moves!' },
    { key: '1_8', label: 'Stop 4 Title', defaultValue: 'Quizzes & Puzzles' },
    { key: '1_9', label: 'Stop 4 Desc', defaultValue: 'Who Am I, Counting, Patterns & Group Puzzle' },
    { key: '1_10', label: 'Stop 5 Title', defaultValue: 'Postcard Craft' },
    { key: '1_11', label: 'Stop 5 Desc', defaultValue: 'Write, Colour & Take It Home!' },
    { key: '1_12', label: 'Stop ★ Title', defaultValue: 'Find Sneaky Pip!' },
    { key: '1_13', label: 'Stop ★ Desc', defaultValue: 'Spot 5 Hidden Elves to Bring Pip Back!' },
  ],
  2: [
    { key: '2_0', label: 'Slide Heading', defaultValue: 'Mystery Game: Meet Sneaky Pip!' },
    { key: '2_1', label: 'Category Tag', defaultValue: 'Open Day Hide-and-Seek' },
    {
      key: '2_2',
      label: "Pip's Greeting",
      defaultValue: 'Hi! I’m Pip the Elf! Can you find all 5 of my hiding spots?',
      multiline: true,
    },
    { key: '2_3', label: 'Rule 1', defaultValue: 'Look inside the pictures! Pip hides tiny behind trees, bushes & bags!', multiline: true },
    { key: '2_4', label: 'Rule 2', defaultValue: 'Shout together: “I found Pip!” — then tap him on screen!', multiline: true },
    { key: '2_5', label: 'Rule 3', defaultValue: 'Collect 5 Gold Stars to help Pip become big again!', multiline: true },
  ],
  3: [
    { key: '3_0', label: 'Slide Heading', defaultValue: 'Warm-Up: Christmas Sounds & Actions!' },
    {
      key: '3_1',
      label: 'Instruction',
      defaultValue: 'Tap each card, say the sound together, and do the big action! (Psst… is Pip hiding?)',
      multiline: true,
    },
    { key: '3_2', label: 'Word 1', defaultValue: 'Santa' },
    { key: '3_3', label: 'Action 1', defaultValue: 'Pat belly: Ho, ho, ho!' },
    { key: '3_4', label: 'Word 2', defaultValue: 'Rudolph' },
    { key: '3_5', label: 'Action 2', defaultValue: 'Make antlers with hands!' },
    { key: '3_6', label: 'Word 3', defaultValue: 'Tree' },
    { key: '3_7', label: 'Action 3', defaultValue: 'Point arms high like a star!' },
    { key: '3_8', label: 'Word 4', defaultValue: 'Gift' },
    { key: '3_9', label: 'Action 4', defaultValue: 'Unwrap a big surprise!' },
  ],
  4: [
    { key: '4_0', label: 'Song Title', defaultValue: 'Jingle Bells' },
    { key: '4_1', label: 'TPR Action Tip', defaultValue: 'Action: Shake bells & steer Santa’s sleigh!' },
    { key: '4_2', label: 'Lyric Line 1', defaultValue: 'Jingle bells,' },
    { key: '4_3', label: 'Lyric Line 2', defaultValue: 'Jingle bells,' },
    { key: '4_4', label: 'Lyric Line 3', defaultValue: 'Jingle all the way!' },
    { key: '4_5', label: 'Lyric Line 4', defaultValue: 'Oh, what fun it is to ride,' },
    { key: '4_6', label: 'Lyric Line 5', defaultValue: 'In a one-horse open sleigh — HEY!' },
  ],
  5: [
    { key: '5_0', label: 'Slide Heading', defaultValue: 'Sleigh Stretch Before Story Time!' },
    { key: '5_1', label: 'Move 1 Title', defaultValue: '1. Reach for the Star!' },
    { key: '5_2', label: 'Move 1 Desc', defaultValue: 'Stretch both arms UP, UP, UP on tiptoes!' },
    { key: '5_3', label: 'Move 2 Title', defaultValue: '2. Fly Like a Reindeer!' },
    { key: '5_4', label: 'Move 2 Desc', defaultValue: 'Spread arms wide and gallop gently in place!' },
    { key: '5_5', label: 'Move 3 Title', defaultValue: '3. Float Like Snow!' },
    { key: '5_6', label: 'Move 3 Desc', defaultValue: 'Wiggle fingers slowly down… and sit crisscross!' },
  ],
  6: [
    { key: '6_0', label: 'Page Title', defaultValue: 'Meet Little Rudolph!' },
    {
      key: '6_1',
      label: 'Story Paragraph 1',
      defaultValue: 'Far away in the snowy North Pole lived a sweet little reindeer named Rudolph.',
      multiline: true,
    },
    {
      key: '6_2',
      label: 'Story Paragraph 2',
      defaultValue: 'Rudolph had a very special nose — it glowed bright RED like a twinkling star! Blink, blink!',
      multiline: true,
    },
    { key: '6_3', label: 'Class Prompt', defaultValue: 'Point to your nose and say: “Blink, blink!”' },
  ],
  7: [
    { key: '7_0', label: 'Page Title', defaultValue: 'Oh No! Lonely in the Snow' },
    {
      key: '7_1',
      label: 'Story Paragraph 1',
      defaultValue: 'The other reindeer pointed and laughed. “Look at your funny red nose!” they teased.',
      multiline: true,
    },
    {
      key: '7_2',
      label: 'Story Paragraph 2',
      defaultValue: 'They would not let Rudolph play any reindeer games. Poor Rudolph sat alone and felt very sad.',
      multiline: true,
    },
    { key: '7_3', label: 'Empathy Prompt', defaultValue: 'Show a sad face! Should we be kind to our friends?' },
  ],
  8: [
    { key: '8_0', label: 'Page Title', defaultValue: 'A Foggy Christmas Eve!' },
    {
      key: '8_1',
      label: 'Story Paragraph 1',
      defaultValue: 'Then came Christmas Eve! WHOOSH! Thick, cloudy gray fog covered the whole sky.',
      multiline: true,
    },
    {
      key: '8_2',
      label: 'Story Paragraph 2',
      defaultValue: '“Oh dear!” cried Santa Claus. “I cannot see! How will I bring gifts to all the children in Hong Kong?”',
      multiline: true,
    },
    { key: '8_3', label: 'Prediction Prompt', defaultValue: 'Uh-oh! WHO has a bright light to help Santa?' },
  ],
  9: [
    { key: '9_0', label: 'Page Title', defaultValue: 'Santa’s Special Question' },
    {
      key: '9_1',
      label: 'Story Paragraph 1',
      defaultValue: 'Suddenly, Santa saw a warm red glow shining right through the dark fog!',
      multiline: true,
    },
    {
      key: '9_2',
      label: 'Story Paragraph 2',
      defaultValue: 'Santa smiled kindly and asked: “Rudolph, with your nose so bright, won’t you guide my sleigh tonight?”',
      multiline: true,
    },
    { key: '9_3', label: 'Class Response', defaultValue: 'Help Rudolph answer on 3: “YES, SANTA!”' },
  ],
  10: [
    { key: '10_0', label: 'Page Title', defaultValue: 'Up, Up, Up Into the Sky!' },
    {
      key: '10_1',
      label: 'Story Paragraph 1',
      defaultValue: 'UP, UP, UP! Rudolph leaped into the starry night at the very front of Santa’s sleigh!',
      multiline: true,
    },
    {
      key: '10_2',
      label: 'Story Paragraph 2',
      defaultValue: 'His shiny red nose cut right through the fog so Santa could deliver every single gift on time!',
      multiline: true,
    },
    { key: '10_3', label: 'Chant Prompt', defaultValue: 'Fly your arms & chant: “Shine, shine, red nose, shine!”' },
  ],
  11: [
    { key: '11_0', label: 'Page Title', defaultValue: 'Hooray for Kind Rudolph!' },
    {
      key: '11_1',
      label: 'Story Paragraph 1',
      defaultValue: 'All the reindeer clapped and cheered: “Sorry we laughed, Rudolph! You saved Christmas!”',
      multiline: true,
    },
    {
      key: '11_2',
      label: 'Story Paragraph 2',
      defaultValue: 'Rudolph felt so happy and proud. He smiled and played with all his friends!',
      multiline: true,
    },
    { key: '11_3', label: 'Moral Lesson', defaultValue: 'Moral: Being different makes you SPECIAL — be kind & help friends!' },
  ],
  12: [
    { key: '12_0', label: 'Song Title', defaultValue: 'Rudolph the Red-Nosed Reindeer' },
    { key: '12_1', label: 'TPR Action Tip', defaultValue: 'Action: Make antlers & tap your nose!' },
    { key: '12_2', label: 'Lyric Line 1', defaultValue: 'Rudolph the Red-Nosed Reindeer,' },
    { key: '12_3', label: 'Lyric Line 2', defaultValue: 'Had a very shiny nose!' },
    { key: '12_4', label: 'Lyric Line 3', defaultValue: 'And if you ever saw it,' },
    { key: '12_5', label: 'Lyric Line 4', defaultValue: 'You would even say it GLOWS! ✨' },
  ],
  13: [
    { key: '13_0', label: 'Slide Heading', defaultValue: 'Quick Story Check!' },
    { key: '13_1', label: 'Instruction', defaultValue: 'Tap the right answers (or use your clicker) to earn a cheer!' },
    { key: '13_2', label: 'Question 1', defaultValue: '1. How did Rudolph feel at the END?' },
    { key: '13_3', label: 'Question 2', defaultValue: '2. What helped Santa see in the fog?' },
  ],
  14: [
    { key: '14_0', label: 'Slide Heading', defaultValue: 'How Can We Share Kindness Today?' },
    { key: '14_1', label: 'Value 1 Title', defaultValue: 'Give a Big Smile!' },
    { key: '14_2', label: 'Value 1 Desc', defaultValue: 'Say “Hello!” & “Merry Christmas!” to new friends.' },
    { key: '14_3', label: 'Value 2 Title', defaultValue: 'Share & Help!' },
    { key: '14_4', label: 'Value 2 Desc', defaultValue: 'Share crayons and help a friend just like Rudolph.' },
    { key: '14_5', label: 'Value 3 Title', defaultValue: 'Say Thank You!' },
    { key: '14_6', label: 'Value 3 Desc', defaultValue: 'Write a loving postcard for Mum, Dad, or family!' },
  ],
  15: [
    { key: '15_0', label: 'Slide Heading', defaultValue: 'Christmas Action Time!' },
    { key: '15_1', label: 'Action 1 Title', defaultValue: 'Reindeer Antlers' },
    { key: '15_2', label: 'Action 1 Desc', defaultValue: 'Put both hands on your head like antlers!' },
    { key: '15_3', label: 'Action 2 Title', defaultValue: 'Santa Laugh' },
    { key: '15_4', label: 'Action 2 Desc', defaultValue: 'Put one hand on your belly — “Ho ho ho!”' },
    { key: '15_5', label: 'Action 3 Title', defaultValue: 'Snowflake Twirl' },
    { key: '15_6', label: 'Action 3 Desc', defaultValue: 'Twirl around in one spot like a snowflake!' },
    { key: '15_7', label: 'Action 4 Title', defaultValue: 'Jingle Bells' },
    { key: '15_8', label: 'Action 4 Desc', defaultValue: 'Shake both hands like jingling bells!' },
    { key: '15_9', label: 'Action 5 Title', defaultValue: 'Christmas Star' },
    { key: '15_10', label: 'Action 5 Desc', defaultValue: 'Reach both arms up high like a star!' },
  ],
  16: [
    { key: '16_0', label: 'Slide Heading', defaultValue: 'Christmas Quizzes & Puzzles!' },
    {
      key: '16_1',
      label: 'Rally Text',
      defaultValue: 'Sit down, put on your thinking caps, and keep your detective eyes ready — Sneaky Pip is STILL hiding!',
      multiline: true,
    },
  ],
  17: [
    { key: '17_0', label: 'Slide Heading', defaultValue: 'Quiz 1: Who Am I?' },
    { key: '17_1', label: 'Instruction', defaultValue: 'Listen to the 3 clues and guess our mystery Christmas friend!' },
    { key: '17_2', label: 'Clue 1 Text', defaultValue: 'Clue 1: I wear a bright red coat!' },
    { key: '17_3', label: 'Clue 2 Text', defaultValue: 'Clue 2: I have a fluffy white beard!' },
    { key: '17_4', label: 'Clue 3 Text', defaultValue: 'Clue 3: I laugh “HO, HO, HO!”' },
  ],
  18: [
    { key: '18_0', label: 'Reveal Title', defaultValue: 'It’s Santa Claus!' },
    { key: '18_1', label: 'Reveal Message', defaultValue: '“HO, HO, HO! Merry Christmas, boys and girls!”' },
  ],
  19: [
    { key: '19_0', label: 'Slide Heading', defaultValue: 'Quiz 2: Count the Reindeer!' },
    { key: '19_1', label: 'Instruction', defaultValue: 'Tap any number box (or press Next on your clicker!) and count 1–5 together!' },
    { key: '19_2', label: 'Counting Prompt', defaultValue: 'How many reindeer will come out to play?' },
  ],
  20: [
    { key: '20_0', label: 'Slide Heading', defaultValue: 'Puzzle 1: Odd One Out!' },
    { key: '20_1', label: 'Instruction', defaultValue: 'Three belong to winter Christmas — tap the ONE that does NOT belong!' },
    { key: '20_2', label: 'Option A Label', defaultValue: 'A. Snowman' },
    { key: '20_3', label: 'Option B Label', defaultValue: 'B. Tree' },
    { key: '20_4', label: 'Option C Label', defaultValue: 'C. Hot Sun' },
    { key: '20_5', label: 'Option D Label', defaultValue: 'D. Gift Box' },
  ],
  21: [
    { key: '21_0', label: 'Slide Heading', defaultValue: 'Puzzle 2: What Comes Next?' },
    { key: '21_1', label: 'Instruction', defaultValue: 'Chant together: Tree, Gift, Tree, Gift… tap the answer below!' },
    { key: '21_2', label: 'Choice A Label', defaultValue: 'A. Christmas Tree' },
    { key: '21_3', label: 'Choice B Label', defaultValue: 'B. Snowman' },
  ],
  22: [
    { key: '22_0', label: 'Slide Heading', defaultValue: 'Christmas Puzzle Time!' },
    {
      key: '22_1',
      label: 'Instruction',
      defaultValue: 'Your teacher will give your group a Christmas puzzle. Work together to put all the pieces in the right place!',
      multiline: true,
    },
    { key: '22_2', label: 'Encouragement', defaultValue: 'When you finish, shout: “We did it!” 🎉' },
  ],
  23: [
    { key: '23_0', label: 'Slide Heading', defaultValue: 'Warm Up Our Little Fingers!' },
    { key: '23_1', label: 'Finger Step 1', defaultValue: 'Wiggle all 10 cold fingers like falling snowflakes!' },
    { key: '23_2', label: 'Finger Step 2', defaultValue: 'Open, shut, open, shut your cozy winter mittens!' },
    { key: '23_3', label: 'Finger Step 3', defaultValue: 'Pinch thumb & pointer finger — ready for our crayon!' },
  ],
  24: [
    { key: '24_0', label: 'Slide Heading', defaultValue: 'Open Day Craft: Make a Christmas Postcard!' },
    { key: '24_1', label: 'Subtitle', defaultValue: 'Follow these 3 easy steps with your teacher & family:' },
    { key: '24_2', label: 'Step 1 Title', defaultValue: 'Write Your Message' },
    { key: '24_3', label: 'Step 1 Desc', defaultValue: 'Drag a phrase or type your message on the back!' },
    { key: '24_4', label: 'Step 2 Title', defaultValue: 'Colour the Front' },
    { key: '24_5', label: 'Step 2 Desc', defaultValue: 'Colour the Christmas picture on the front!' },
    { key: '24_6', label: 'Step 3 Title', defaultValue: 'Take It Home' },
    { key: '24_7', label: 'Step 3 Desc', defaultValue: 'Take your postcard home to your family!' },
  ],
  25: [
    { key: '25_0', label: 'Slide Heading', defaultValue: 'Write & Decorate Your Postcard!' },
    { key: '25_1', label: 'Word Bank Title', defaultValue: 'Word Bank' },
    { key: '25_2', label: 'Word Bank 1', defaultValue: 'Merry Christmas!' },
    { key: '25_3', label: 'Word Bank 2', defaultValue: 'I love you.' },
    { key: '25_4', label: 'Word Bank 3', defaultValue: 'Mom and Dad' },
    { key: '25_5', label: 'Word Bank 4', defaultValue: 'Auntie and Uncle' },
    { key: '25_6', label: 'Word Bank 5', defaultValue: 'Grandma and Grandpa' },
  ],
  26: [
    { key: '26_0', label: 'Song Title', defaultValue: 'We Wish You a Merry Christmas!' },
    { key: '26_1', label: 'TPR Action Tip', defaultValue: 'Action: Wave & clap together!' },
    { key: '26_2', label: 'Lyric Line 1', defaultValue: 'We wish you a Merry Christmas,' },
    { key: '26_3', label: 'Lyric Line 2', defaultValue: 'We wish you a Merry Christmas,' },
    { key: '26_4', label: 'Lyric Line 3', defaultValue: 'We wish you a Merry Christmas,' },
    { key: '26_5', label: 'Lyric Line 4', defaultValue: 'And a Happy New Year! 🎉' },
  ],
  27: [
    { key: '27_0', label: 'Slide Heading', defaultValue: 'Look! Pip is big again!' },
    { key: '27_1', label: 'Checklist Title', defaultValue: 'Pip’s 5 Hiding Spots:' },
  ],
  28: [
    { key: '28_0', label: 'Goodbye Heading', defaultValue: 'Merry Christmas & See You Soon!' },
    { key: '28_1', label: 'Take-Home Reminder', defaultValue: 'Don’t forget to take your Christmas Postcard home!' },
  ],
};

export function getSlideText(
  overrides: Record<string, string>,
  slideIdx: number,
  fieldKey: string,
): string {
  if (
    overrides &&
    typeof overrides === 'object' &&
    Object.prototype.hasOwnProperty.call(overrides, fieldKey) &&
    typeof overrides[fieldKey] === 'string'
  ) {
    return overrides[fieldKey];
  }
  const fields = SLIDE_EDIT_META[slideIdx] || [];
  const found = fields.find((f) => f.key === fieldKey);
  return found ? found.defaultValue : '';
}
