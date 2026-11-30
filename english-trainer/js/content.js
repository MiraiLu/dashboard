// Власний банк вправ (оригінальні речення), прив'язаний до граматичних тем.
// Кожне речення: [укр, англ, пропуск, речення_з_помилкою, тип_помилки, варіанти_для_вибору, інші_правильні_відповіді]
// Тему юніту визначають за текстом PDF (див. detect), а вручну її можна змінити.

export const TAGS = {
  verb_form: 'Форма дієслова',
  aux: 'Допоміжні дієслова',
  tense: 'Вибір часу',
  articles: 'Артиклі',
  word_order: 'Порядок слів',
  prepositions: 'Прийменники',
  adj_form: 'Форма прикметника',
  countability: 'Злічувані / незлічувані',
  calque: 'Калька з української',
  vocab: 'Лексика',
  comprehension: 'Розуміння речення',
  spelling: 'Правопис',
  other: 'Інше',
};

export const TAG_HINTS = {
  verb_form: 'Перевір форму дієслова: після he/she/it у Present Simple потрібне -s, а після does/did/can/will/to — дієслово без змін.',
  aux: 'Перевір допоміжне дієслово: do/does/did, am/is/are, have/has. В англійському реченні воно обов\'язкове, а в українському його немає.',
  tense: 'Подумай про час: названий минулий момент (yesterday, ago, last…) — Past Simple; зв\'язок із теперішнім (ever, never, already, since, for) — Present Perfect.',
  articles: 'Артиклі: a/an — один із багатьох, the — уже відомий або єдиний, без артикля — множина, незлічуване, мови, країни.',
  word_order: 'Порядок слів: підмет → дієслово → додаток. У питанні: питальне слово + допоміжне + підмет + дієслово.',
  prepositions: 'Прийменники: at — точка (at 5, at home), on — день і поверхня (on Monday, on the table), in — місяць, рік, простір (in May, in a room).',
  adj_form: 'Короткі прикметники: -er / -est. Довгі: more / the most. Винятки: good → better → best, bad → worse → worst.',
  countability: 'many — злічувані, much — незлічувані. Незлічувані слова (advice, information, news, money) не мають множини й не вживаються з a/an.',
  calque: 'Це дослівний переклад з української. В англійській структура інша: перебудуй речення, а не перекладай слово в слово.',
  vocab: 'Слово вжито не в тому значенні. Перевір його ще раз.',
  comprehension: 'Ти обрав(ла) переклад іншого речення. Розбери структуру англійського речення: підмет, дієслово, час.',
  spelling: 'Помилка в написанні слова.',
  other: 'Перевір правило ще раз.',
};

export const TOPICS = [
  {
    id: 'to-be', name: 'Дієслово to be (am / is / are)', level: 'A2',
    rule: 'I am · he / she / it is · we / you / they are.\nЗаперечення: am not, isn\'t, aren\'t. Питання — інверсія: Is she…? Are they…?\nВ українській «є» зазвичай немає, а в англійській дієслово to be обов\'язкове: «Я студентка» → I am a student.\nВік: I am 25 (не I have 25).',
    q: 'Яку форму to be беремо для I, he/she/it, we/you/they? Як ставимо питання й заперечення?',
    detect: [[/verb to be/i, 3], [/\bam,? is,? (and )?are\b/i, 3], [/\bto be\b/i, 1]],
    items: [
      ["Я студентка.", "I am a student.", "am", "I a student.", "aux", ["am", "is", "are"]],
      ["Вона вдома.", "She is at home.", "is", "She at home.", "aux", ["is", "are", "am"]],
      ["Вони лікарі.", "They are doctors.", "are", "They doctors.", "aux", ["are", "is", "am"]],
      ["Ми не голодні.", "We are not hungry.", "are not", "We not hungry.", "aux", ["are not", "is not", "am not"], ["We aren't hungry.", "We're not hungry."]],
      ["Вона зараз не вдома.", "She is not at home now.", "is not", "She not at home now.", "aux", ["is not", "are not", "am not"], ["She isn't at home now.", "She's not at home now."]],
      ["Ти втомлений?", "Are you tired?", "Are", "You are tired?", "word_order", ["Are", "Is", "Do"]],
      ["Де вони?", "Where are they?", "are", "Where they are?", "word_order", ["are", "is", "do"]],
      ["Мені двадцять п'ять років.", "I am twenty-five years old.", "am", "I have twenty-five years old.", "calque", ["am", "have", "is"], ["I'm twenty-five years old.", "I am twenty-five.", "I'm twenty-five."]],
      ["Моя сестра вчителька.", "My sister is a teacher.", "is", "My sister a teacher.", "aux", ["is", "are", "has"]],
      ["Він не з Польщі.", "He is not from Poland.", "is not", "He not from Poland.", "aux", ["is not", "are not", "does not"], ["He isn't from Poland.", "He's not from Poland."]],
    ],
  },
  {
    id: 'present-simple', name: 'Present Simple: закінчення -s', level: 'A2',
    rule: 'Для he / she / it до дієслова додаємо -s або -es: she works, he watches, it goes.\nДля I / you / we / they форма не змінюється: they work.\nПравопис: -es після s, sh, ch, x, o (watches, goes); приголосна + y → -ies (studies); have → has.\nВ українській закінчення є в усіх осіб, тому -s легко забути.',
    q: 'Коли в Present Simple додаємо -s? Як пишемо watch, study, have для he/she/it?',
    detect: [[/present simple/i, 3], [/simple present/i, 3], [/\bhe\s*\/\s*she\s*\/\s*it\b/i, 2], [/\b(always|usually|often|sometimes|never)\b/i, 1]],
    items: [
      ["Вона працює в банку.", "She works in a bank.", "works", "She work in a bank.", "verb_form", ["work", "works", "working"]],
      ["Він живе в Києві.", "He lives in Kyiv.", "lives", "He live in Kyiv.", "verb_form", ["live", "lives", "living"]],
      ["Ми живемо у Львові.", "We live in Lviv.", "live", "We lives in Lviv.", "verb_form", ["live", "lives", "living"]],
      ["Мій брат щовечора дивиться футбол.", "My brother watches football every evening.", "watches", "My brother watchs football every evening.", "spelling", ["watch", "watches", "watchs"]],
      ["Вона вчить англійську.", "She studies English.", "studies", "She studys English.", "spelling", ["studies", "studys", "studyes"]],
      ["Кіт спить на дивані.", "The cat sleeps on the sofa.", "sleeps", "The cat sleep on the sofa.", "verb_form", ["sleep", "sleeps", "sleeping"]],
      ["Він має велику родину.", "He has a big family.", "has", "He haves a big family.", "verb_form", ["have", "has", "haves"]],
      ["Вона ходить до школи пішки.", "She goes to school on foot.", "goes", "She go to school on foot.", "verb_form", ["go", "goes", "is going"]],
      ["Мої батьки люблять каву.", "My parents like coffee.", "like", "My parents likes coffee.", "verb_form", ["like", "likes", "liking"]],
      ["Він завжди пізно встає.", "He always gets up late.", "gets", "He always get up late.", "verb_form", ["get", "gets", "getting"]],
    ],
  },
  {
    id: 'do-does', name: 'Present Simple: do / does', level: 'A2',
    rule: 'Питання: Do I / you / we / they…? Does he / she / it…?\nЗаперечення: don\'t / doesn\'t.\nПісля does / doesn\'t основне дієслово БЕЗ -s: Does she work? She doesn\'t work. Закінчення -s «переїздить» у does.\nПитальне слово ставимо на початок: Where does he live?',
    q: 'Коли do, а коли does? Де в питанні й запереченні зникає -s?',
    detect: [[/present simple (questions?|negatives?)/i, 3], [/\bdoes(n't| not)\b/i, 1], [/\bdo(n't| not)\b/i, 1], [/\bdoes\s+(he|she|it)\b/i, 2], [/auxiliary verbs?/i, 2]],
    items: [
      ["Ти любиш каву?", "Do you like coffee?", "Do", "You like coffee?", "aux", ["Do", "Does", "Are"]],
      ["Вона любить каву?", "Does she like coffee?", "like", "Does she likes coffee?", "verb_form", ["like", "likes", "liking"]],
      ["Він не працює по неділях.", "He doesn't work on Sundays.", "doesn't", "He don't work on Sundays.", "aux", ["doesn't", "don't", "isn't"], ["He does not work on Sundays."]],
      ["Вони не говорять іспанською.", "They don't speak Spanish.", "don't", "They not speak Spanish.", "aux", ["don't", "doesn't", "aren't"], ["They do not speak Spanish."]],
      ["Де він живе?", "Where does he live?", "does", "Where he lives?", "word_order", ["does", "do", "is"]],
      ["Скільки коштує ця сумка?", "How much does this bag cost?", "does", "How much costs this bag?", "word_order", ["does", "do", "is"]],
      ["Вона не їсть м'ясо.", "She doesn't eat meat.", "eat", "She doesn't eats meat.", "verb_form", ["eat", "eats", "eating"], ["She does not eat meat."]],
      ["О котрій годині ти встаєш?", "What time do you get up?", "do", "What time you get up?", "aux", ["do", "does", "are"]],
      ["Твій брат грає у футбол?", "Does your brother play football?", "Does", "Do your brother play football?", "aux", ["Does", "Do", "Is"]],
      ["Я не розумію.", "I don't understand.", "don't", "I no understand.", "aux", ["don't", "doesn't", "am not"], ["I do not understand."]],
    ],
  },
  {
    id: 'present-continuous', name: 'Present Continuous', level: 'A2',
    rule: 'Дія відбувається зараз або навколо цього моменту: She is cooking now.\nФорма: am / is / are + дієслово-ing. Питання: Is he sleeping? Заперечення: He isn\'t sleeping.\nДієслова стану (know, like, want, love, understand) зазвичай не вживаємо в Continuous: I want coffee, а не I am wanting.',
    q: 'Як утворюється Present Continuous і коли його вживаємо? Які дієслова не вживаються в цьому часі?',
    detect: [[/present continuous/i, 3], [/present progressive/i, 3], [/\b(am|is|are)\s+\w+ing\b/i, 1]],
    items: [
      ["Зараз іде дощ.", "It is raining now.", "is raining", "It rains now.", "tense", ["is raining", "rains", "is rain"], ["It's raining now."]],
      ["Вона зараз готує вечерю.", "She is cooking dinner now.", "is cooking", "She cooks dinner now.", "tense", ["is cooking", "cooks", "cooking"], ["She's cooking dinner now."]],
      ["Діти грають у саду.", "The children are playing in the garden.", "are playing", "The children playing in the garden.", "aux", ["are playing", "is playing", "play"]],
      ["Я зараз не працюю.", "I am not working now.", "am not working", "I don't working now.", "aux", ["am not working", "don't working", "am not work"], ["I'm not working now."]],
      ["Що ти робиш?", "What are you doing?", "are", "What you are doing?", "word_order", ["are", "do", "is"]],
      ["Вони дивляться фільм.", "They are watching a film.", "watching", "They are watch a film.", "verb_form", ["watching", "watch", "watches"], ["They are watching a movie.", "They're watching a film.", "They're watching a movie."]],
      ["Він зараз не спить.", "He is not sleeping now.", "is not sleeping", "He not sleeping now.", "aux", ["is not sleeping", "does not sleeping", "not sleeps"], ["He isn't sleeping now.", "He's not sleeping now."]],
      ["Він п'є каву просто зараз.", "He is drinking coffee right now.", "is drinking", "He drinks coffee right now.", "tense", ["is drinking", "drinks", "drink"], ["He's drinking coffee right now."]],
      ["Чому ти плачеш?", "Why are you crying?", "are", "Why you crying?", "aux", ["are", "do", "is"]],
      ["Я хочу кави.", "I want some coffee.", "want", "I am wanting some coffee.", "tense", ["want", "am wanting", "wants"], ["I want coffee."]],
    ],
  },
  {
    id: 'past-simple', name: 'Past Simple', level: 'A2',
    rule: 'Завершена дія в минулому, зазвичай із названим часом: yesterday, last week, in 2019, two days ago.\nПравильні дієслова: + -ed (worked, visited). Неправильні вчимо напам\'ять: go → went, see → saw, buy → bought, write → wrote.\nПитання й заперечення — did / didn\'t + дієслово в початковій формі: Did you see him? I didn\'t see him. (не didn\'t saw).\nTo be: was / were.',
    q: 'Як утворюються питання й заперечення в Past Simple? Яка форма дієслова після did?',
    detect: [[/past simple/i, 3], [/simple past/i, 3], [/irregular verbs?/i, 2], [/\bdid(n't| not)?\b/i, 1], [/\b(yesterday|last (week|year|night|month)|\w+ ago)\b/i, 1]],
    items: [
      ["Вчора я працювала вдома.", "I worked at home yesterday.", "worked", "I work at home yesterday.", "tense", ["worked", "work", "am working"]],
      ["Вона пішла до магазину.", "She went to the shop.", "went", "She goed to the shop.", "verb_form", ["went", "goed", "gone"], ["She went to the store."]],
      ["Ми бачили цей фільм минулого тижня.", "We saw this film last week.", "saw", "We seen this film last week.", "verb_form", ["saw", "seen", "see"], ["We saw this movie last week."]],
      ["Ти вчора дзвонив мамі?", "Did you call your mum yesterday?", "call", "Did you called your mum yesterday?", "verb_form", ["call", "called", "calling"], ["Did you call your mom yesterday?", "Did you phone your mum yesterday?", "Did you phone your mom yesterday?"]],
      ["Він не прийшов на урок.", "He didn't come to the lesson.", "come", "He didn't came to the lesson.", "verb_form", ["come", "came", "comes"], ["He did not come to the lesson.", "He didn't come to the class."]],
      ["Де ти був учора?", "Where were you yesterday?", "were", "Where was you yesterday?", "verb_form", ["were", "was", "are"]],
      ["Я купила нову куртку.", "I bought a new jacket.", "bought", "I buyed a new jacket.", "verb_form", ["bought", "buyed", "buy"]],
      ["Вони приїхали в п'ятницю.", "They arrived on Friday.", "arrived", "They arrive on Friday.", "tense", ["arrived", "arrive", "arriving"]],
      ["Що ти робив у неділю?", "What did you do on Sunday?", "did", "What you did on Sunday?", "word_order", ["did", "do", "were"]],
      ["Вона написала мені вчора.", "She wrote to me yesterday.", "wrote", "She writed to me yesterday.", "verb_form", ["wrote", "writed", "written"], ["She wrote me yesterday."]],
    ],
  },
  {
    id: 'perfect-vs-past', name: 'Present Perfect чи Past Simple', level: 'A2',
    rule: 'Past Simple — завершений момент у минулому, який названо або зрозумілий: yesterday, in 2020, last summer, two days ago, When…?\nPresent Perfect (have / has + 3-тя форма) — зв\'язок із теперішнім: результат видно зараз, час не названо, або дія ще триває. Маркери: ever, never, already, yet, just, for, since.\nЗ точним минулим часом Present Perfect НЕ вживаємо: ✗ I have seen him yesterday → ✓ I saw him yesterday.\nПорядок слів: have never been, has already cooked (прислівник між have і 3-ю формою).',
    q: 'Коли Past Simple, а коли Present Perfect? Які слова-маркери підказують кожен час?',
    detect: [[/present perfect/i, 3], [/\b(have|has)\s+(already|just|never|ever)?\s*\w+(ed|en)\b/i, 1], [/\b(ever|never|already|yet|just)\b/i, 1], [/\bsince\b/i, 1]],
    items: [
      ["Я бачила його вчора.", "I saw him yesterday.", "saw", "I have seen him yesterday.", "tense", ["saw", "have seen", "see"]],
      ["Я ще ніколи не була в Лондоні.", "I have never been to London.", "have never been", "I never have been to London.", "word_order", ["have never been", "was never", "never went"]],
      ["Вона вже приготувала вечерю.", "She has already cooked dinner.", "has already cooked", "She have already cooked dinner.", "aux", ["has already cooked", "have already cooked", "already cooked"], ["She's already cooked dinner."]],
      ["Ти вже поїв?", "Have you eaten yet?", "eaten", "Have you ate yet?", "verb_form", ["eaten", "ate", "eat"], ["Have you already eaten?"]],
      ["Вони живуть в Одесі вже п'ять років.", "They have lived in Odesa for five years.", "have lived", "They live in Odesa for five years.", "tense", ["have lived", "lived", "live"], ["They have been living in Odesa for five years."]],
      ["Минулого літа ми їздили до Туреччини.", "We went to Turkey last summer.", "went", "We have been to Turkey last summer.", "tense", ["went", "have been", "go"], ["We travelled to Turkey last summer.", "We traveled to Turkey last summer."]],
      ["Він щойно пішов.", "He has just left.", "has just left", "He have just left.", "aux", ["has just left", "have just left", "just left"], ["He's just left."]],
      ["Коли ти народився?", "When were you born?", "were", "When have you been born?", "tense", ["were", "have", "did"]],
      ["Ми знаємо одне одного з 2019 року.", "We have known each other since 2019.", "have known", "We know each other since 2019.", "tense", ["have known", "know", "knew"]],
      ["Вона ніколи не їла суші.", "She has never eaten sushi.", "has never eaten", "She has never ate sushi.", "verb_form", ["has never eaten", "has never ate", "never eats"], ["She's never eaten sushi."]],
    ],
  },
  {
    id: 'articles', name: 'Артиклі a / an / the', level: 'A2',
    rule: 'a / an — «один із багатьох», перша згадка: a dog, an apple (an — перед голосним ЗВУКОМ: an hour, a university).\nthe — зрозуміло, про що мова, або предмет єдиний: The dog is big. The sun.\nБез артикля: множина й незлічуване в загальному значенні (I like music), мови, більшість країн, прийоми їжі (have breakfast).\nПрофесія: He is a doctor (артикль обов\'язковий).\nУкраїнська артиклів не має — тому їх легко пропустити.',
    q: 'Коли a/an, коли the, а коли артикль не потрібен?',
    detect: [[/\barticles?\b/i, 3], [/\ba\s*\/\s*an\b/i, 3], [/\bthe definite article\b/i, 3]],
    items: [
      ["У мене є собака. Собака дуже велика.", "I have a dog. The dog is very big.", "The", "I have a dog. Dog is very big.", "articles", ["The", "A", "An"]],
      ["Вона їсть яблуко.", "She is eating an apple.", "an", "She is eating a apple.", "articles", ["an", "a", "the"], ["She's eating an apple."]],
      ["Моя мама лікарка.", "My mother is a doctor.", "a", "My mother is doctor.", "articles", ["a", "the", "an"], ["My mum is a doctor.", "My mom is a doctor."]],
      ["Сонце світить.", "The sun is shining.", "The", "Sun is shining.", "articles", ["The", "A", "An"]],
      ["Я не снідаю вранці.", "I don't have breakfast in the morning.", "breakfast", "I don't have a breakfast in the morning.", "articles", ["breakfast", "a breakfast", "the breakfast"], ["I do not have breakfast in the morning."]],
      ["Він живе в Україні.", "He lives in Ukraine.", "Ukraine", "He lives in the Ukraine.", "articles", ["Ukraine", "the Ukraine", "an Ukraine"]],
      ["Відчини вікно, будь ласка.", "Open the window, please.", "the", "Open window, please.", "articles", ["the", "a", "an"]],
      ["Це дуже цікава книжка.", "It is a very interesting book.", "a", "It is very interesting book.", "articles", ["a", "an", "the"], ["It's a very interesting book."]],
      ["Вчора ми були в кінотеатрі.", "We were at the cinema yesterday.", "the", "We were at cinema yesterday.", "articles", ["the", "a", "an"]],
      ["Вона носить уніформу.", "She wears a uniform.", "a", "She wears an uniform.", "articles", ["a", "an", "the"]],
    ],
  },
  {
    id: 'word-order', name: 'Порядок слів і прислівники частоти', level: 'A2',
    rule: 'Речення: підмет → дієслово → додаток (+ місце, час).\nПрислівники частоти (always, usually, often, sometimes, never) стоять ПЕРЕД основним дієсловом, але ПІСЛЯ to be: She always drinks tea. She is always late.\nПитання: питальне слово + допоміжне + підмет + дієслово: Where do you work? Why is she crying?\nУ питанні нема «просто підняти інтонацію»: потрібне допоміжне дієслово.',
    q: 'Де ставимо always / never у реченні? Який порядок слів у питанні з питальним словом?',
    detect: [[/word order/i, 3], [/adverbs? of frequency/i, 3], [/question words?/i, 2], [/\bwh-? ?questions?\b/i, 2]],
    items: [
      ["Вона завжди п'є чай.", "She always drinks tea.", "always", "She drinks always tea.", "word_order", ["always", "never", "sometimes"]],
      ["Він ніколи не спізнюється.", "He is never late.", "is never", "He never is late.", "word_order", ["is never", "never is", "does never be"], ["He's never late."]],
      ["Я часто граю в теніс.", "I often play tennis.", "often", "I play often tennis.", "word_order", ["often", "always", "never"]],
      ["Вони зазвичай обідають о першій.", "They usually have lunch at one.", "usually", "They have usually lunch at one.", "word_order", ["usually", "never", "rarely"], ["They usually have lunch at 1."]],
      ["Де ти працюєш?", "Where do you work?", "do you", "Where you work?", "word_order", ["do you", "you do", "are you"]],
      ["Що вона любить їсти?", "What does she like to eat?", "does she", "What she likes to eat?", "word_order", ["does she", "she does", "is she"]],
      ["Ми іноді ходимо в кіно.", "We sometimes go to the cinema.", "sometimes", "We go sometimes to the cinema.", "word_order", ["sometimes", "often", "never"], ["We go to the cinema sometimes.", "Sometimes we go to the cinema."]],
      ["Чому вона плаче?", "Why is she crying?", "is she", "Why she is crying?", "word_order", ["is she", "she is", "does she"]],
      ["Я дуже люблю шоколад.", "I like chocolate very much.", "very much", "I very like chocolate.", "word_order", ["very much", "much very", "very"], ["I really like chocolate.", "I like chocolate a lot.", "I love chocolate."]],
      ["Коли починається урок?", "When does the lesson start?", "does the lesson", "When the lesson starts?", "word_order", ["does the lesson", "the lesson does", "is the lesson"], ["When does the class start?", "When does the lesson begin?"]],
    ],
  },
  {
    id: 'there-is-are', name: 'There is / There are', level: 'A2',
    rule: 'Щоб сказати, що щось є або немає десь: there is + однина / незлічуване, there are + множина.\nЗаперечення: there isn\'t / there aren\'t (there is no…). Питання: Is there…? Are there…?\nПерекладаємо українське «є / немає» через there is, а не через have: ✗ It has a shop near my house → ✓ There is a shop near my house.\nПодвійне заперечення неможливе: There is nothing (✗ There isn\'t nothing).',
    q: 'Коли there is, а коли there are? Як сказати, що чогось немає?',
    detect: [[/there (is|are)\b/i, 2], [/\bthere (isn't|aren't)\b/i, 2], [/\bis there\b|\bare there\b/i, 2]],
    items: [
      ["У кімнаті є ліжко.", "There is a bed in the room.", "is", "There are a bed in the room.", "aux", ["is", "are", "has"], ["There's a bed in the room."]],
      ["У парку багато дітей.", "There are a lot of children in the park.", "are", "There is a lot of children in the park.", "aux", ["are", "is", "have"], ["There are many children in the park."]],
      ["Поруч із моїм будинком є магазин.", "There is a shop near my house.", "There is", "It has a shop near my house.", "calque", ["There is", "It is", "I have"], ["There's a shop near my house."]],
      ["У холодильнику немає молока.", "There isn't any milk in the fridge.", "any", "There isn't some milk in the fridge.", "other", ["any", "some", "a"], ["There is no milk in the fridge.", "There is not any milk in the fridge.", "There's no milk in the fridge."]],
      ["Тут є вільні місця?", "Are there any free seats here?", "Are there", "Is there any free seats here?", "aux", ["Are there", "Is there", "Have there"], ["Are there any free places here?"]],
      ["У місті немає метро.", "There isn't a metro in the city.", "isn't", "There not a metro in the city.", "aux", ["isn't", "aren't", "doesn't"], ["There is no metro in the city.", "There isn't a subway in the city.", "There is not a metro in the city."]],
      ["На столі лежать три книги.", "There are three books on the table.", "are", "There is three books on the table.", "aux", ["are", "is", "have"]],
      ["У нашому класі є хлопчик із Польщі.", "There is a boy from Poland in our class.", "is", "There are a boy from Poland in our class.", "aux", ["is", "are", "has"], ["There's a boy from Poland in our class."]],
      ["Чи є тут поблизу аптека?", "Is there a pharmacy near here?", "Is there", "Is a pharmacy near here?", "word_order", ["Is there", "Are there", "Has"], ["Is there a chemist near here?", "Is there a drugstore near here?"]],
      ["У сумці нічого немає.", "There is nothing in the bag.", "nothing", "There isn't nothing in the bag.", "calque", ["nothing", "anything", "something"], ["There isn't anything in the bag.", "There's nothing in the bag."]],
    ],
  },
  {
    id: 'comparatives', name: 'Порівняння прикметників', level: 'A2',
    rule: 'Короткі прикметники (1 склад): -er / the -est: tall → taller → the tallest. Подвоєння приголосної: big → bigger.\nДовгі (2+ склади): more / the most: more interesting, the most expensive.\nПорівнюємо через than: bigger THAN. Найвищий ступінь — з the: the best.\nВинятки: good → better → the best; bad → worse → the worst.\nНе поєднуй: ✗ more taller, ✗ the most good.',
    q: 'Коли -er/-est, а коли more/most? Які винятки (good, bad)?',
    detect: [[/comparatives?/i, 3], [/superlatives?/i, 3], [/\bthan\b/i, 1], [/\bthe (most|\w+est)\b/i, 1]],
    items: [
      ["Мій брат вищий за мене.", "My brother is taller than me.", "taller", "My brother is more tall than me.", "adj_form", ["taller", "more tall", "tallest"], ["My brother is taller than I am."]],
      ["Цей фільм цікавіший за той.", "This film is more interesting than that one.", "more interesting", "This film is interestinger than that one.", "adj_form", ["more interesting", "interestinger", "most interesting"], ["This movie is more interesting than that one."]],
      ["Вона найкраща студентка в групі.", "She is the best student in the group.", "the best", "She is the most good student in the group.", "adj_form", ["the best", "the most good", "better"], ["She is the best student in the class."]],
      ["Сьогодні холодніше, ніж учора.", "It is colder today than yesterday.", "than", "It is colder today that yesterday.", "vocab", ["than", "then", "that"], ["It's colder today than yesterday."]],
      ["Це найдорожчий готель у місті.", "This is the most expensive hotel in the city.", "the most expensive", "This is most expensive hotel in the city.", "articles", ["the most expensive", "more expensive", "the expensivest"], ["It is the most expensive hotel in the city."]],
      ["Моя нова квартира більша.", "My new flat is bigger.", "bigger", "My new flat is biger.", "spelling", ["bigger", "biger", "more big"], ["My new apartment is bigger."]],
      ["Англійська складніша, ніж я думала.", "English is harder than I thought.", "harder", "English is more hard than I thought.", "adj_form", ["harder", "more hard", "hardest"], ["English is more difficult than I thought."]],
      ["Це найгірший день у моєму житті.", "This is the worst day of my life.", "the worst", "This is the baddest day of my life.", "adj_form", ["the worst", "the baddest", "the worse"], ["This is the worst day in my life."]],
      ["Потяг швидший за автобус.", "The train is faster than the bus.", "faster than", "The train is faster as the bus.", "vocab", ["faster than", "faster as", "more faster than"]],
      ["Він бігає краще за мене.", "He runs better than me.", "better", "He runs more good than me.", "adj_form", ["better", "more good", "best"], ["He runs better than I do."]],
    ],
  },
  {
    id: 'countable', name: 'Злічувані й незлічувані (much / many / some / any)', level: 'A2',
    rule: 'Злічувані (apple, book, friend) мають множину: many books, a few friends.\nНезлічувані (water, money, time, advice, information, news) — без множини й без a/an: much water, a little money.\nsome — у ствердженнях і пропозиціях (Would you like some tea?), any — у запитаннях і запереченнях (I don\'t have any questions).\nadvice, information, news — незлічувані: ✗ an advice, ✗ informations.',
    q: 'Коли many, а коли much? Коли some, а коли any? Які «підступні» незлічувані слова?',
    detect: [[/countable|uncountable/i, 3], [/\b(much|many|a lot of|a few|a little)\b/i, 1], [/\bsome\b.*\bany\b|\bany\b.*\bsome\b/i, 1]],
    items: [
      ["У мене мало часу.", "I don't have much time.", "much", "I don't have many time.", "countability", ["much", "many", "a few"], ["I do not have much time.", "I have little time."]],
      ["Скільки в тебе друзів?", "How many friends do you have?", "many", "How much friends do you have?", "countability", ["many", "much", "few"], ["How many friends have you got?"]],
      ["Скільки в тебе грошей?", "How much money do you have?", "much", "How many money do you have?", "countability", ["much", "many", "few"], ["How much money have you got?"]],
      ["Мені потрібна порада.", "I need some advice.", "advice", "I need an advice.", "countability", ["advice", "an advice", "advices"], ["I need advice.", "I need a piece of advice."]],
      ["Це гарні новини.", "This is good news.", "This is", "These are good news.", "countability", ["This is", "These are", "This are"], ["It is good news.", "That is good news.", "That's good news.", "It's good news."]],
      ["Хочеш води?", "Would you like some water?", "some", "Would you like any water?", "other", ["some", "any", "a"], ["Do you want some water?", "Would you like water?"]],
      ["У мене немає жодних питань.", "I don't have any questions.", "any", "I don't have some questions.", "other", ["any", "some", "no"], ["I do not have any questions.", "I have no questions."]],
      ["У мене кілька друзів.", "I have a few friends.", "a few", "I have a little friends.", "countability", ["a few", "a little", "a much"], ["I have some friends.", "I have several friends."]],
      ["У банці трохи меду.", "There is a little honey in the jar.", "a little", "There is a few honey in the jar.", "countability", ["a little", "a few", "a many"], ["There is some honey in the jar.", "There's a little honey in the jar."]],
      ["Ця інформація дуже корисна.", "This information is very useful.", "information", "These informations are very useful.", "countability", ["information", "informations", "an information"], ["This information is really useful."]],
    ],
  },
  {
    id: 'future', name: 'going to і will', level: 'A2',
    rule: 'be going to — плани й наміри, прогноз за очевидними ознаками: I\'m going to learn English. Look at the clouds, it\'s going to rain.\nwill — спонтанне рішення, обіцянка, припущення: I\'ll help you. It will probably be hot.\nПісля will — дієслово без to й без -s: I will call you (✗ I will to call). Після going to — дієслово без змін: going to buy.\nПитання з will: Will you help me? Заперечення: won\'t.\nПрислівник між will і дієсловом: will probably be.',
    q: 'Чим going to відрізняється від will? Що стоїть після will?',
    detect: [[/\bgoing to\b/i, 2], [/\bfuture (plans|forms?|simple|tenses?)\b/i, 3], [/\bwill\b/i, 1], [/\bwon't\b/i, 1]],
    items: [
      ["Я збираюся вивчити англійську.", "I am going to learn English.", "am going to", "I going to learn English.", "aux", ["am going to", "will to", "go to"], ["I'm going to learn English.", "I am going to study English.", "I'm going to study English."]],
      ["Завтра я зателефоную тобі.", "I will call you tomorrow.", "will call", "I will to call you tomorrow.", "verb_form", ["will call", "will to call", "will called"], ["I'll call you tomorrow.", "I will phone you tomorrow.", "I'll phone you tomorrow."]],
      ["Дивись на хмари! Піде дощ.", "Look at the clouds! It is going to rain.", "is going to", "Look at the clouds! It is go to rain.", "verb_form", ["is going to", "will", "does"], ["Look at the clouds! It's going to rain."]],
      ["Ой, тут холодно! Я зачиню вікно.", "Oh, it is cold here! I will close the window.", "will close", "Oh, it is cold here! I will closing the window.", "verb_form", ["will close", "am going to close", "close"], ["Oh, it's cold here! I'll close the window.", "Oh, it is cold here! I'll close the window.", "Oh, it's cold here! I will close the window.", "Oh, it's cold here! I'll shut the window."]],
      ["Що ти збираєшся робити на вихідних?", "What are you going to do at the weekend?", "are", "What you are going to do at the weekend?", "word_order", ["are", "do", "will"], ["What are you going to do this weekend?", "What are you going to do on the weekend?"]],
      ["Вона не прийде на вечірку.", "She won't come to the party.", "come", "She won't comes to the party.", "verb_form", ["come", "comes", "to come"], ["She will not come to the party."]],
      ["Ми не збираємося купувати машину.", "We are not going to buy a car.", "going to buy", "We are not going buy a car.", "verb_form", ["going to buy", "going buy", "go to buy"], ["We aren't going to buy a car.", "We're not going to buy a car."]],
      ["Мабуть, завтра буде спекотно.", "It will probably be hot tomorrow.", "will probably be", "It will be probably hot tomorrow.", "word_order", ["will probably be", "will be probably", "is probably"], ["It'll probably be hot tomorrow.", "Tomorrow it will probably be hot."]],
      ["Ти мені допоможеш?", "Will you help me?", "Will", "You will help me?", "word_order", ["Will", "Do", "Are"]],
      ["Він збирається стати лікарем.", "He is going to be a doctor.", "is going to be", "He going to be a doctor.", "aux", ["is going to be", "is going to", "goes to be"], ["He's going to be a doctor.", "He is going to become a doctor.", "He's going to become a doctor."]],
    ],
  },
  {
    id: 'modals', name: 'Модальні дієслова (can, must, should, have to)', level: 'A2',
    rule: 'can / can\'t — уміти, могти; must — обов\'язок (від мовця); have to — зовнішня необхідність; should — порада.\nПісля модальних дієслово БЕЗ to і БЕЗ -s: She can swim (✗ cans, ✗ can to swim). Питання — інверсія: Can I open…?\nmustn\'t — заборона (Тут не можна курити); don\'t have to — не обов\'язково (Їй не треба працювати).\nМинуле від must / have to — had to.',
    q: 'Яка форма дієслова після can/must/should? Чим відрізняється mustn\'t від don\'t have to?',
    detect: [[/modal verbs?/i, 3], [/\bmustn't\b|\bshouldn't\b|\bhave to\b|\bcan('t| not)\b/i, 1], [/\bshould\b|\bmust\b/i, 1]],
    items: [
      ["Вона вміє плавати.", "She can swim.", "can swim", "She cans swim.", "verb_form", ["can swim", "cans swim", "can to swim"], ["She is able to swim."]],
      ["Він не може прийти.", "He can't come.", "come", "He can't to come.", "verb_form", ["come", "comes", "to come"], ["He cannot come.", "He can not come."]],
      ["Тобі треба більше спати.", "You should sleep more.", "should sleep", "You should to sleep more.", "verb_form", ["should sleep", "should to sleep", "should sleeps"]],
      ["Мені треба йти.", "I have to go.", "have to", "I must to go.", "verb_form", ["have to", "must to", "am have to"], ["I must go.", "I need to go.", "I've got to go."]],
      ["Їй не треба сьогодні працювати.", "She doesn't have to work today.", "doesn't have to", "She haven't to work today.", "aux", ["doesn't have to", "hasn't to", "mustn't"], ["She does not have to work today.", "She doesn't need to work today."]],
      ["Тут не можна курити.", "You mustn't smoke here.", "mustn't", "You don't must smoke here.", "aux", ["mustn't", "don't have to", "shouldn't"], ["You must not smoke here.", "You can't smoke here.", "You cannot smoke here."]],
      ["Чи можна мені відчинити вікно?", "Can I open the window?", "open", "Can I to open the window?", "verb_form", ["open", "to open", "opens"], ["May I open the window?", "Could I open the window?"]],
      ["Мій брат не вміє готувати.", "My brother can't cook.", "can't", "My brother doesn't can cook.", "aux", ["can't", "doesn't", "isn't"], ["My brother cannot cook.", "My brother can not cook."]],
      ["Ви повинні вимкнути телефони.", "You must turn off your phones.", "must", "You must to turn off your phones.", "verb_form", ["must", "must to", "have"], ["You must switch off your phones.", "You have to turn off your phones."]],
      ["Вчора мені довелося працювати допізна.", "I had to work late yesterday.", "had to", "I must work late yesterday.", "tense", ["had to", "must", "have to"]],
    ],
  },
  {
    id: 'possessives', name: 'have got і присвійні форми', level: 'A2',
    rule: 'have got = have («мати»): I\'ve got a car; She has got two brothers; He hasn\'t got a car; Have you got a brother?\nПрисвійний \'s: Anna\'s bag, my brother\'s friend (апостроф + s).\nПрисвійні прикметники стоять ПЕРЕД іменником: my, your, his, her, its, our, their. Без іменника: mine, yours, his, hers, ours, theirs — This pen is mine.\nНе плутай its (належить) та it\'s (= it is); their / they\'re / there.',
    q: 'Як утворюються присвійні займенники? Чим its відрізняється від it\'s?',
    detect: [[/\bhave got\b/i, 3], [/possessive (adjectives?|pronouns?|'s|s)/i, 3], [/\b(mine|yours|hers|ours|theirs)\b/i, 1]],
    items: [
      ["У неї є дві сестри.", "She has got two sisters.", "has got", "She have got two sisters.", "aux", ["has got", "have got", "is got"], ["She has two sisters.", "She's got two sisters."]],
      ["Це сумка Анни.", "This is Anna's bag.", "Anna's", "This is Annas bag.", "spelling", ["Anna's", "Annas", "Annas'"], ["It is Anna's bag.", "That is Anna's bag."]],
      ["Це моя книжка, а це твоя.", "This is my book and that is yours.", "yours", "This is my book and that is your.", "other", ["yours", "your", "you"], ["This is my book and that one is yours.", "This is my book, and that is yours."]],
      ["Їхня машина нова.", "Their car is new.", "Their", "They're car is new.", "spelling", ["Their", "They're", "There"]],
      ["Собака їсть свою їжу.", "The dog is eating its food.", "its", "The dog is eating it's food.", "spelling", ["its", "it's", "his"], ["The dog is eating its dinner."]],
      ["У нього немає машини.", "He hasn't got a car.", "hasn't got", "He haven't a car.", "aux", ["hasn't got", "haven't got", "doesn't got"], ["He doesn't have a car.", "He has not got a car.", "He does not have a car."]],
      ["У тебе є брат?", "Have you got a brother?", "Have you got", "Have got you a brother?", "word_order", ["Have you got", "Has you got", "Do you got"], ["Do you have a brother?"]],
      ["Ця ручка моя.", "This pen is mine.", "mine", "This pen is my.", "other", ["mine", "my", "me"]],
      ["Його сестра живе в Лондоні.", "His sister lives in London.", "His", "He sister lives in London.", "other", ["His", "He", "Him"]],
      ["Це друг мого брата.", "This is my brother's friend.", "brother's", "This is my brothers friend.", "spelling", ["brother's", "brothers", "brothers'"], ["This is a friend of my brother's.", "That is my brother's friend."]],
    ],
  },
  {
    id: 'prepositions', name: 'Прийменники часу й місця', level: 'A2',
    rule: 'Час: at + година / точний момент (at 8, at night); on + день і дата (on Monday, on 5 May, on Friday evening); in + місяць, рік, пора року, частина дня (in July, in 2021, in the morning).\nМісце: at — точка (at home, at work, at the cinema); in — всередині (in a room, in Kyiv); on — на поверхні (on the table).\nНапрямок: go home, go to school (без to перед home).\nУкраїнські «в понеділок / у липні» обидва дають «у», а в англійській — різні прийменники.',
    q: 'Коли at, on, in для часу? Чому go home, а не go to home?',
    detect: [[/prepositions?( of (time|place|movement))?/i, 3], [/\bat\b.*\bon\b.*\bin\b/i, 1]],
    items: [
      ["Урок починається о восьмій.", "The lesson starts at eight.", "at", "The lesson starts in eight.", "prepositions", ["at", "on", "in"], ["The class starts at eight.", "The lesson starts at 8."]],
      ["Я зазвичай відпочиваю в неділю.", "I usually relax on Sunday.", "on", "I usually relax in Sunday.", "prepositions", ["on", "in", "at"], ["I usually relax on Sundays."]],
      ["Мій день народження в липні.", "My birthday is in July.", "in", "My birthday is on July.", "prepositions", ["in", "on", "at"]],
      ["Вона працює вранці.", "She works in the morning.", "in", "She works at the morning.", "prepositions", ["in", "at", "on"], ["She works in the mornings."]],
      ["Ми зустрілися в понеділок увечері.", "We met on Monday evening.", "on", "We met in Monday evening.", "prepositions", ["on", "in", "at"]],
      ["Він зараз удома.", "He is at home now.", "at", "He is in home now.", "prepositions", ["at", "in", "on"]],
      ["Книжка лежить на столі.", "The book is on the table.", "on", "The book is in the table.", "prepositions", ["on", "in", "at"]],
      ["Я живу в Харкові.", "I live in Kharkiv.", "in", "I live at Kharkiv.", "prepositions", ["in", "at", "on"]],
      ["Я приїхала сюди у 2021 році.", "I came here in 2021.", "in", "I came here at 2021.", "prepositions", ["in", "at", "on"]],
      ["Вони прокидаються о шостій ранку.", "They wake up at six in the morning.", "at", "They wake up in six in the morning.", "prepositions", ["at", "in", "on"], ["They wake up at 6 in the morning.", "They get up at six in the morning."]],
      ["Він іде додому.", "He goes home.", "goes home", "He goes to home.", "prepositions", ["goes home", "goes to home", "goes at home"], ["He is going home.", "He's going home."]],
    ],
  },
];

export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t]));

// Знаходить теми в тексті юніту. Повертає [{id, score}] за спаданням.
export function detectTopics(text, threshold = 3) {
  const out = [];
  for (const t of TOPICS) {
    let score = 0;
    for (const [re, w] of t.detect) {
      const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
      const m = text.match(g);
      if (m) score += w * Math.min(m.length, 3);
    }
    if (score >= threshold) out.push({ id: t.id, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

// Рядок із пропуском: перше входження слова/фрази як окремого токена.
export function blankSentence(en, gap) {
  const esc = gap.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<![A-Za-z'’])${esc}(?![A-Za-z'’])`);
  const m = re.exec(en);
  if (!m) return null;
  return { before: en.slice(0, m.index), after: en.slice(m.index + gap.length) };
}
