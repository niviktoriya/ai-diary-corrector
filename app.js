// ==========================================
// AI 일기 교정 서비스 - Application Logic (app.js)
// ==========================================

// --- 1. 데모 AI 교정 규칙 정의 ---
const CORRECTION_RULES = [
  {
    id: 'and_connection',
    name: '연결어미 오류 (그리고)',
    category: 'grammar',
    exactPattern: '저는 학교에 갔어요 그리고 밥을 먹었어요',
    exactCorrected: '저는 학교에 갔고, 밥을 먹었어요.',
    exactOriginalHighlight: '저는 학교에 <mark class="highlight">갔어요 그리고</mark> 밥을 먹었어요',
    exactCorrectedHighlight: '저는 학교에 <mark class="corrected-highlight">갔고,</mark> 밥을 먹었어요.',
    detect: /([가-힣]+)(어요|아요|였어요|았어요|었습니다|았습니다)\s+그리고/g,
    replace: (match, verbRoot, ending) => {
      // 받침이나 결합 상태에 따라 연결어미 -고로 변경
      // 갔(어요) -> 갔고, / 했(어요) -> 했고, / 먹었(어요) -> 먹었고,
      return `${verbRoot}고,`;
    },
    explanations: {
      ko: {
        title: '연결어미 "-고" 사용',
        desc: '두 문장을 "그리고"로 나누어 쓰는 것보다, 연결어미 "-고"를 사용하여 한 문장으로 연결하면 문맥이 훨씬 자연스럽고 유창해집니다.',
        suggest: '갔어요 그리고 → 갔고,'
      },
      '영어': {
        title: 'Connecting Ending "-고"',
        desc: 'Instead of separating two sentences with "그리고" (and), it is much more natural and fluent to combine them into a single sentence using the connecting ending "-고".',
        suggest: 'went and → went and...'
      },
      '중국어': {
        title: '连接词尾 “-고”',
        desc: '与其使用“그리고”将两个句子分开，不如使用连接词尾“-고”将它们连接成一个句子，这样语境会更加自然流畅。',
        suggest: '갔어요 그리고 → 갔고,'
      },
      '러시아어': {
        title: 'Соединительное окончание «-고»',
        desc: 'Вместо того чтобы разделять два предложения с помощью «그리고» (и), гораздо естественнее и беглее объединить их в одно предложение с помощью соединительного окончания «-고».',
        suggest: '갔어요 그리고 → 갔고,'
      },
      '베트남어': {
        title: 'Đuôi liên kết "-고"',
        desc: 'Thay vì tách hai câu bằng "그리고" (và), việc sử dụng đuôi liên kết "-고" để kết nối chúng thành một câu sẽ giúp ngữ cảnh tự nhiên và lưu loát hơn nhiều.',
        suggest: '갔어요 그리고 → 갔고,'
      }
    }
  },
  {
    id: 'because_connection',
    name: '인과관계 어순 오류 (왜냐하면)',
    category: 'expression',
    exactPattern: '기분이 좋았다 왜냐하면 친구를 만났다',
    exactCorrected: '친구를 만나서 기분이 좋았다.',
    exactOriginalHighlight: '<mark class="highlight">기분이 좋았다 왜냐하면 친구를 만났다</mark>',
    exactCorrectedHighlight: '<mark class="corrected-highlight">친구를 만나서 기분이 좋았다.</mark>',
    explanations: {
      ko: {
        title: '이유/원인의 어순 및 "-아서/어서" 사용',
        desc: '한국어에서는 원인이나 이유(친구를 만났다)를 나타내는 절을 문장 앞쪽에 두고 연결어미 "-아서/어서"로 결합하여 결과/기분(기분이 좋았다)을 뒤에 배치하는 것이 자연스럽습니다. "왜냐하면"은 일상 일기에서 남용되면 문장이 매우 어색해집니다.',
        suggest: '기분이 좋았다 왜냐하면 친구를 만났다 → 친구를 만나서 기분이 좋았다.'
      },
      '영어': {
        title: 'Cause-Effect Word Order & "-아서/어서"',
        desc: 'In Korean, it is more natural to place the clause showing the cause/reason (meeting a friend) first, connecting it with "-아서/어서", and putting the result/feeling (feeling good) at the end. Overusing "왜냐하면" (because) can sound unnatural.',
        suggest: 'I felt good because I met a friend → Having met my friend, I felt good.'
      },
      '중국어': {
        title: '因果关系语序与 “-아서/어서”',
        desc: '在韩语中，更自然的是将表示原因或理由（见朋友）的从句放在前面，用“-아서/어서”连接，把结果/感受（心情好）放在后面。过度使用“왜냐하면”（因为）会显得不自然。',
        suggest: '기분이 좋았다 왜냐하면 친구를 만났다 → 친구를 만나서 기분이 좋았다.'
      },
      '러시아어': {
        title: 'Порядок слов причины и окончания «-아서/어서»',
        desc: 'В корейском языке более естественно ставить придаточное предложение причины (встретил друга) на первое место, соединяя его с помощью «-아서/어서», а результат (хорошее настроение) — в конец. Чрезмерное использование слова «왜냐하면» (потому что) звучит неестественно.',
        suggest: '기분이 좋았다 왜냐하면 친구를 만났다 → 친구를 만나서 기분이 좋았다.'
      },
      '베트남어': {
        title: 'Trật tự từ chỉ nguyên nhân - kết quả & "-아서/어서"',
        desc: 'Trong tiếng Hàn, việc đặt mệnh đề chỉ nguyên nhân hoặc lý do (gặp bạn) lên trước, kết nối bằng "-아서/어서" và đưa kết quả/cảm xúc (tâm trạng tốt) ra sau sẽ tự nhiên hơn. Việc lạm dụng từ "왜냐하면" (bởi vì) có thể gây cảm giác gượng gạo.',
        suggest: '기분이 좋았다 왜냐하면 친구를 만났다 → 친구를 만나서 기분이 좋았다.'
      }
    }
  },
  {
    id: 'contrast_connection',
    name: '대조 연결어미 오류 (하지만)',
    category: 'grammar',
    exactPattern: '한국어 공부는 어렵다 하지만 재미있다',
    exactCorrected: '한국어 공부는 어렵지만 재미있다.',
    exactOriginalHighlight: '한국어 공부는 <mark class="highlight">어렵다 하지만</mark> 재미있다',
    exactCorrectedHighlight: '한국어 공부는 <mark class="corrected-highlight">어렵지만</mark> 재미있다.',
    detect: /([가-힣]+)(다|요|습니다)\s+하지만/g,
    replace: (match, verbRoot, ending) => {
      // 어렵다 -> 어렵지만 / 어려워요 -> 어렵지만
      // verbRoot에서 형용사/동사 기본 어간 추출이 완벽하진 않으나 데모용으로 간단하게 변환
      let root = verbRoot;
      if (root.endsWith('습니')) root = root.slice(0, -2);
      if (root.endsWith('어') || root.endsWith('아')) root = root.slice(0, -1) + '롭';
      return `${root}지만`;
    },
    explanations: {
      ko: {
        title: '대조의 연결어미 "-지만" 사용',
        desc: '두 문장을 "하지만"으로 분리하여 쓰는 것보다, 대조를 나타내는 연결어미 "-지만"을 사용하여 한 문장으로 결합하면 문장의 흐름이 부드러워집니다.',
        suggest: '어렵다 하지만 → 어렵지만'
      },
      '영어': {
        title: 'Contrast Ending "-지만"',
        desc: 'Instead of splitting two contrasting sentences with "하지만" (but), it is more natural to combine them into a single sentence using the contrasting ending "-지만".',
        suggest: 'is difficult but → is difficult, but...'
      },
      '중국어': {
        title: '对比连接词尾 “-지만”',
        desc: '与其用“하지만”将两个对比句分开，不如使用表示对比的连接词尾“-지만”将它们合并为一个句子，这样语句会更加连贯。',
        suggest: '어렵다 하지만 → 어렵지만'
      },
      '러시아어': {
        title: 'Соединительное окончание контраста «-지만»',
        desc: 'Вместо того чтобы разделять два контрастных предложения с помощью «하지만» (но), более естественно объединить их в одно предложение с помощью соединительного окончания «-지만».',
        suggest: '어렵다 하지만 → 어렵지만'
      },
      '베트남어': {
        title: 'Đuôi liên kết tương phản "-지만"',
        desc: 'Thay vì tách hai câu tương phản bằng "하지만" (nhưng), việc kết hợp chúng thành một câu bằng đuôi liên kết tương phản "-지만" sẽ giúp mạch câu trôi chảy hơn.',
        suggest: '어렵다 하지만 → 어렵지만'
      }
    }
  },
  {
    id: 'spelling_anh-hae',
    name: '부정 표현 표기 오류 (않해)',
    category: 'grammar',
    detect: /않해/g,
    replace: '안 해',
    explanations: {
      ko: {
        title: '부정 부사 "안" 표기법',
        desc: '"않"은 "아니하-"의 준말로서 동사 뒤에 쓰이고(하지 않다), 동사 앞에서는 부정 부사 "안"("아니"의 준말)을 띄어 써야 합니다.',
        suggest: '않해 → 안 해'
      },
      '영어': {
        title: 'Negative Adverb "안" Spelling',
        desc: '"않" is an abbreviation of "아니하-" and is placed after a verb (하지 않다). Before a verb, you should use the negative adverb "안" (abbreviation of "아니") as a separate word.',
        suggest: '않해 → 안 해 (don\'t do)'
      },
      '중국어': {
        title: '否定副词 “안” 的写法',
        desc: '“않”是“아니하-”的缩写，用于动词后（하지 않다）。在动词前，应当将否定副词“안”（“아니”的缩写）分写。',
        suggest: '않해 → 안 해'
      },
      '러시아어': {
        title: 'Правописание отрицательного наречия «안»',
        desc: '«않» — это сокращение от «аниха-», которое используется после глагола (하지 않다). Перед глаголом следует писать отрицательное наречие «안» (сокращение от «ани») раздельно.',
        suggest: '않해 → 안 해'
      },
      '베트남어': {
        title: 'Cách viết phó từ phủ định "안"',
        desc: '"않" là dạng viết tắt của "아니ha-" và được dùng sau động từ (haji anh-da). Trước động từ, bạn phải viết phó từ phủ định "안" (viết tắt của "ani") cách ra.',
        suggest: '않해 → 안 해'
      }
    }
  },
  {
    id: 'spelling_doet-da',
    name: '모음 표기 오류 (됬다)',
    category: 'grammar',
    detect: /됬([가-힣]*)/g,
    replace: '됐$1',
    explanations: {
      ko: {
        title: '"됐다"와 "됬" 구분',
        desc: '"됐"은 "되어"의 준말입니다. 한글 맞춤법상 "됬"이라는 글자는 존재하지 않으므로, 과거형 선어말어미 "-었-"과 결합할 때는 항상 "됐-"으로 적어야 합니다.',
        suggest: '됬다 → 됐다'
      },
      '영어': {
        title: 'Spelling of "됐다" (Become)',
        desc: '"됐" is the abbreviation of "되어". There is no letter "됬" in standard Korean orthography. When combined with the past tense marker "-었-", it must always be written as "됐-".',
        suggest: '됬다 → 됐다 (became)'
      },
      '중국어': {
        title: '“됐다” 与 “됬” 的区分',
        desc: '“됐다”是“되어”的缩写。在韩语拼写规则中，不存在“됬”这个字，因此在与过去时态词尾“-었-”结合时，必须写作“됐-”。',
        suggest: '됬다 → 됐다'
      },
      '러시아어': {
        title: 'Различие «됐다» и «됬»',
        desc: '«됐» — это сокращение от «되어». В корейском правописании буквы «됬» не существует, поэтому при сочетании с суффиксом прошедшего времени «-об-» всегда следует писать «됐-».',
        suggest: '됬다 → 됐다'
      },
      '베트남어': {
        title: 'Phân biệt "됐다" và "됬"',
        desc: '"됐" là dạng viết tắt của "되어". Trong chính tả tiếng Hàn không tồn tại chữ "됬", vì vậy khi kết hợp với vĩ tố thì quá khứ "-었-", luôn phải viết là "됐-".',
        suggest: '됬다 → 됐다'
      }
    }
  },
  {
    id: 'spelling_im-ni-da',
    name: '받침 표기 오류 (임니다)',
    category: 'grammar',
    detect: /임니다/g,
    replace: '입니다',
    explanations: {
      ko: {
        title: '격식체 어미 "-입니다" 표기',
        desc: '명사 뒤에 붙는 서술격 조사의 격식체 종결 어미는 소리 나는 대로 "임니다"가 아닌, 표준 맞춤법에 따라 "입니다"로 적는 것이 바릅니다.',
        suggest: '임니다 → 입니다'
      },
      '영어': {
        title: 'Formal Ending "-입니다" Spelling',
        desc: 'The polite formal ending attached to nouns should be written as "-입니다" according to standard orthography, not phonetically as "-임니다".',
        suggest: '임니다 → 입니다 (is/am/are)'
      },
      '중국어': {
        title: '格式体词尾 “-입니다” 的写法',
        desc: '附于名词后的格式体终结词尾，应当按照标准拼写规则写作“-입니다”，而不是按照发音写作“-임니다”。',
        suggest: '임니다 → 입니다'
      },
      '러시아어': {
        title: 'Правописание вежливо-официального окончания «-입니다»',
        desc: 'Официальное окончание, присоединяемое к существительным, по стандартам правописания должно записываться как «-입니다», а не фонетически как «-имния».',
        suggest: '임니다 → 입니다'
      },
      '베트남어': {
        title: 'Cách viết đuôi trang trọng "-입니다"',
        desc: 'Vĩ tố kết thúc câu thể trang trọng gắn sau danh từ phải được viết là "-입니다" theo quy tắc chính tả tiêu chuẩn, chứ không viết theo phát âm là "-im-ni-da".',
        suggest: '임니다 → 입니다'
      }
    }
  }
];

// --- 2. 상태 관리 (State) ---
let users = JSON.parse(localStorage.getItem('ai_diary_users')) || [];
let currentUser = JSON.parse(localStorage.getItem('ai_diary_current_user')) || null;
let diaries = JSON.parse(localStorage.getItem('ai_diary_entries')) || [];
let isIdChecked = false;
let checkedId = '';

// --- 3. DOM 요소 선택자 ---
const views = {
  login: document.getElementById('view-login'),
  signup: document.getElementById('view-signup'),
  main: document.getElementById('view-main'),
  write: document.getElementById('view-write'),
  correction: document.getElementById('view-correction'),
  history: document.getElementById('view-history')
};

const navArea = document.getElementById('nav-user-area');
const navUsername = document.getElementById('nav-username');
const btnLogout = document.getElementById('btn-logout');

// --- 4. 헬퍼 함수 ---
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast-notification');
  const toastMsg = document.getElementById('toast-message');
  
  toastMsg.textContent = message;
  toast.className = `toast show ${type}`;
  
  // Icon 변경
  const icon = toast.querySelector('i');
  if (type === 'success') {
    icon.className = 'fa-solid fa-circle-check';
  } else if (type === 'error') {
    icon.className = 'fa-solid fa-circle-exclamation';
  } else {
    icon.className = 'fa-solid fa-circle-info';
  }

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

function switchView(viewName) {
  Object.keys(views).forEach(key => {
    if (key === viewName) {
      views[key].classList.add('active');
    } else {
      views[key].classList.remove('active');
    }
  });
  window.scrollTo(0, 0);
  
  // 상단 네비게이션 로그인 상태에 따라 제어
  if (currentUser) {
    navArea.style.display = 'flex';
    navUsername.textContent = currentUser.name;
  } else {
    navArea.style.display = 'none';
  }
}

// 오늘 날짜 문자열 반환 (YYYY년 MM월 DD일)
function getFormattedDate(dateObj = new Date()) {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${yyyy}년 ${mm}월 ${dd}일`;
}

// --- 5. 데모 AI 교정 실행 함수 ---
function getPerfectDiaryExplanationNative(nativeLanguage) {
  const dict = {
    '영어': {
      title: 'Excellent writing!',
      desc: 'No spelling or grammar errors were found in your diary. Your sentences are very natural and fluent. Keep up the great work!',
      suggest: 'Well done! 👍'
    },
    '중국어': {
      title: '非常优秀的句子！',
      desc: '您的日记中未发现明显的拼写或语法错误。句子表达非常自然流畅。请继续保持！',
      suggest: '太棒了！👍'
    },
    '러시아어': {
      title: 'Отличный текст!',
      desc: 'В вашем дневнике не найдено орфографических или грамматических ошибок. Предложения звучат очень естественно и бегло. Продолжайте в том же духе!',
      suggest: 'Отлично! 👍'
    },
    '베트남어': {
      title: 'Câu văn rất tuyệt vời!',
      desc: 'Không tìm thấy lỗi chính tả hay ngữ pháp nào trong nhật ký của bạn. Câu văn diễn đạt rất tự nhiên và trôi chảy. Hãy tiếp tục cố gắng nhé!',
      suggest: 'Làm tốt lắm! 👍'
    }
  };
  return dict[nativeLanguage] || dict['영어'];
}

function getSpacingExplanationNative(ruleId, nativeLanguage) {
  const dict = {
    'double_space': {
      '영어': { title: 'Unnecessary consecutive spaces', desc: 'There were multiple consecutive spaces between words, which has been corrected to a single space.', suggest: 'Use only one space' },
      '중국어': { title: '多余的连续空格', desc: '单词之间存在多个连续空格，已将其更正为单个空格。', suggest: '仅使用一个空格' },
      '러시아어': { title: 'Лишние пробелы', desc: 'Между словами было несколько пробелов подряд, это исправлено на один пробел.', suggest: 'Используйте один пробел' },
      '베트남어': { title: 'Khoảng trắng liên tiếp không cần thiết', desc: 'Có nhiều khoảng trắng liên tiếp giữa các từ, đã được sửa lại thành một khoảng trắng.', suggest: 'Chỉ dùng một khoảng trắng' }
    },
    'space_before_punct': {
      '영어': { title: 'Remove space before punctuation', desc: 'In Korean punctuation rules, there should be no space before periods (.), commas (,), question marks (?), or exclamation marks (!).', suggest: 'Place punctuation immediately after the letter' },
      '중국어': { title: '删除标点符号前的空格', desc: '在韩语标点符号规则中，句号(.)、逗号(,)、问号(?)或感叹号(!)前不应有空格。', suggest: '将标点符号紧跟在文字后面' },
      '러시아어': { title: 'Удалите пробел перед знаком препинания', desc: 'В корейской пунктуации перед точкой (.), запятой (,), вопросительным (?) или восклицательным (!) знаком не должно быть пробела.', suggest: 'Ставьте знак препинания сразу после буквы' },
      '베트남어': { title: 'Xóa khoảng trắng trước dấu câu', desc: 'Trong quy tắc đặt dấu câu tiếng Hàn, không được có khoảng trắng trước dấu chấm (.), dấu phẩy (,), dấu hỏi (?) hoặc dấu chấm than (!).', suggest: 'Đặt dấu câu ngay sau chữ cái' }
    }
  };
  return dict[ruleId][nativeLanguage] || dict[ruleId]['영어'];
}

function runDemoAI(content, nativeLanguage) {
  let tempOriginal = content;
  let tempCorrected = content;
  const appliedRules = [];

  // 1. 규칙 매칭 분석 진행
  CORRECTION_RULES.forEach(rule => {
    // 1-1. 특정 예시 문장의 완전 매칭 우선 처리 (PRD 예시 대응)
    if (rule.exactPattern && tempOriginal.includes(rule.exactPattern)) {
      tempCorrected = tempCorrected.replace(rule.exactPattern, rule.exactCorrected);
      appliedRules.push({
        ruleId: rule.id,
        name: rule.name,
        category: rule.category,
        originalText: rule.exactPattern,
        correctedText: rule.exactCorrected,
        originalHighlight: rule.exactOriginalHighlight,
        correctedHighlight: rule.exactCorrectedHighlight,
        explanationKo: rule.explanations['ko'],
        explanationNative: rule.explanations[nativeLanguage] || rule.explanations['영어'] || rule.explanations['ko']
      });
    } 
    // 1-2. 정규식 일반 매칭 처리
    else if (rule.detect) {
      rule.detect.lastIndex = 0;
      if (rule.detect.test(tempOriginal)) {
        rule.detect.lastIndex = 0;
        const matches = [...tempOriginal.matchAll(rule.detect)];
        
        matches.forEach(m => {
          const originalMatch = m[0];
          let correctedMatch = '';
          
          if (typeof rule.replace === 'function') {
            correctedMatch = originalMatch.replace(rule.detect, rule.replace);
          } else {
            correctedMatch = originalMatch.replace(rule.detect, rule.replace);
          }
          
          // 이미 교정된 문장에 중복 적용되는 것 방지
          if (tempCorrected.includes(originalMatch)) {
            tempCorrected = tempCorrected.replace(originalMatch, correctedMatch);
            
            appliedRules.push({
              ruleId: rule.id,
              name: rule.name,
              category: rule.category,
              originalText: originalMatch,
              correctedText: correctedMatch,
              originalHighlight: `<mark class="highlight">${originalMatch}</mark>`,
              correctedHighlight: `<mark class="corrected-highlight">${correctedMatch}</mark>`,
              explanationKo: rule.explanations['ko'],
              explanationNative: rule.explanations[nativeLanguage] || rule.explanations['영어'] || rule.explanations['ko']
            });
          }
        });
      }
    }
  });

  // 2. 만약 매칭된 규칙이 없다면 공백/문장부호 등 사소한 교정 시도 (대안책)
  if (appliedRules.length === 0) {
    // 연속된 공백 검사
    if (/\s{2,}/.test(tempOriginal)) {
      tempCorrected = tempOriginal.replace(/\s{2,}/g, ' ');
      appliedRules.push({
        ruleId: 'double_space',
        name: '띄어쓰기 교정',
        category: 'expression',
        originalText: '  (연속 공백)',
        correctedText: ' (단일 공백)',
        originalHighlight: tempOriginal.replace(/(\s{2,})/g, '<mark class="highlight">$1</mark>'),
        correctedHighlight: tempCorrected,
        explanationKo: {
          title: '불필요한 연속 띄어쓰기',
          desc: '문장 사이에 불필요하게 두 번 이상 띄어쓰기가 되어 있어, 이를 하나로 교정하였습니다.',
          suggest: '공백 연속 입력 제한'
        },
        explanationNative: getSpacingExplanationNative('double_space', nativeLanguage)
      });
    }
    // 문장 부호 앞 공백 검사
    else if (/\s+(\.|\,|\?|\!)/.test(tempOriginal)) {
      tempCorrected = tempOriginal.replace(/\s+(\.|\,|\?|\!)/g, '$1');
      appliedRules.push({
        ruleId: 'space_before_punct',
        name: '문장 부호 띄어쓰기 교정',
        category: 'grammar',
        originalText: ' . / ,',
        correctedText: './,',
        originalHighlight: tempOriginal.replace(/(\s+[\.\,\?\!])/g, '<mark class="highlight">$1</mark>'),
        correctedHighlight: tempCorrected,
        explanationKo: {
          title: '문장 부호 앞 공백 제거',
          desc: '한국어 서식 규칙상 마침표(.), 쉼표(,), 물음표(?), 느낌표(!) 앞에는 띄어쓰기를 하지 않습니다.',
          suggest: '글자 바로 뒤에 부호 배치'
        },
        explanationNative: getSpacingExplanationNative('space_before_punct', nativeLanguage)
      });
    }
  }

  // 3. 토큰 방식을 활용하여 원래 텍스트와 교정된 텍스트에 정교한 마크업 적용
  let finalOriginalHTML = content;
  let finalCorrectedHTML = tempCorrected;

  // 원문 토큰 처리
  appliedRules.forEach((rule, idx) => {
    const token = `__TOKEN_ORIG_${idx}__`;
    finalOriginalHTML = finalOriginalHTML.replace(rule.originalText, token);
  });
  appliedRules.forEach((rule, idx) => {
    const token = `__TOKEN_ORIG_${idx}__`;
    finalOriginalHTML = finalOriginalHTML.replace(token, rule.originalHighlight);
  });

  // 교정본 토큰 처리
  appliedRules.forEach((rule, idx) => {
    const token = `__TOKEN_CORR_${idx}__`;
    finalCorrectedHTML = finalCorrectedHTML.replace(rule.correctedText, token);
  });
  appliedRules.forEach((rule, idx) => {
    const token = `__TOKEN_CORR_${idx}__`;
    finalCorrectedHTML = finalCorrectedHTML.replace(token, rule.correctedHighlight);
  });

  // 4. 정말 아무 오류가 없는 완벽한 문장일 때 칭찬 피드백 제공
  if (appliedRules.length === 0) {
    appliedRules.push({
      ruleId: 'perfect_diary',
      name: '칭찬 피드백',
      category: 'expression',
      originalText: '',
      correctedText: '',
      originalHighlight: content,
      correctedHighlight: content,
      explanationKo: {
        title: '아주 훌륭한 문장입니다!',
        desc: '작성하신 일기에서 특별한 맞춤법이나 문법 오류가 발견되지 않았습니다. 표현이 매우 자연스럽고 유창합니다. 계속해서 일기를 작성해보세요!',
        suggest: '참 잘하셨습니다! 👍'
      },
      explanationNative: getPerfectDiaryExplanationNative(nativeLanguage)
    });
  }

  return {
    correctedText: tempCorrected,
    originalHTML: finalOriginalHTML,
    correctedHTML: finalCorrectedHTML,
    feedbacks: appliedRules
  };
}

// --- 6. 뷰별 화면 렌더링 및 로직 ---

// 대시보드 화면 로드
function loadDashboard() {
  if (!currentUser) {
    switchView('login');
    return;
  }

  // 개인정보 반영
  document.getElementById('main-user-name').textContent = currentUser.name;
  document.getElementById('main-user-nationality').textContent = `국적: ${currentUser.nationality}`;
  document.getElementById('main-korean-level').innerHTML = `<i class="fa-solid fa-award"></i> 한국어 수준: ${currentUser.koreanLevel}`;
  document.getElementById('main-native-lang').innerHTML = `<i class="fa-solid fa-language"></i> 모국어: ${currentUser.nativeLanguage}`;
  document.getElementById('stat-today-date').textContent = new Date().toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' });

  // 일기 통계 계산
  const userDiaries = diaries.filter(d => d.userId === currentUser.id);
  document.getElementById('stat-total-diaries').textContent = userDiaries.length;

  // 최근 일기 목록 렌더링 (최대 3개)
  const sortedDiaries = [...userDiaries].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const recentDiaries = sortedDiaries.slice(0, 3);
  const container = document.getElementById('recent-diaries-container');

  if (recentDiaries.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-regular fa-folder-open"></i>
        <p>아직 작성된 일기가 없습니다.<br>첫 일기를 써보세요!</p>
      </div>
    `;
  } else {
    container.innerHTML = recentDiaries.map(diary => `
      <div class="diary-item" data-id="${diary.entryId}">
        <div class="diary-item-content">
          <div class="diary-item-meta">
            <span><i class="fa-regular fa-calendar"></i> ${diary.date}</span>
          </div>
          <div class="diary-item-title">${escapeHTML(diary.title)}</div>
          <div class="diary-item-snippet">${escapeHTML(diary.content)}</div>
        </div>
        <div class="diary-item-arrow">
          <i class="fa-solid fa-chevron-right"></i>
        </div>
      </div>
    `).join('');

    // 이벤트 리스너 바인딩
    container.querySelectorAll('.diary-item').forEach(item => {
      item.addEventListener('click', () => {
        const diaryId = item.dataset.id;
        showCorrectionResult(diaryId);
      });
    });
  }
}

// HTML 이스케이프 함수
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// 교정 결과 화면 표시
function showCorrectionResult(diaryId) {
  const diary = diaries.find(d => d.entryId === diaryId);
  if (!diary) return;

  document.getElementById('correction-date').textContent = `작성일: ${diary.date}`;
  document.getElementById('correction-title-display').textContent = diary.title;
  
  // 원문과 교정문 표시 (마크업 하이라이트 포함)
  document.getElementById('compare-box-original').innerHTML = diary.correctionResult.originalHTML;
  document.getElementById('compare-box-corrected').innerHTML = diary.correctionResult.correctedHTML;

  // 피드백 카드 렌더링
  const feedbackContainer = document.getElementById('feedback-cards-container');
  feedbackContainer.innerHTML = '';

  diary.correctionResult.feedbacks.forEach(fb => {
    const card = document.createElement('div');
    const isPerfect = fb.ruleId === 'perfect_diary';
    
    card.className = `feedback-card ${fb.category || 'expression'}`;
    card.innerHTML = `
      <div class="feedback-card-header">
        <span class="feedback-tag ${fb.category || 'expression'}">
          ${isPerfect ? '안내' : (fb.category === 'grammar' ? '문법 교정' : '표현 교정')}
        </span>
        <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 500;">
          ${fb.name || ''}
        </span>
      </div>
      ${isPerfect ? '' : `
        <div class="feedback-diff">
          <span style="color: var(--danger); text-decoration: line-through;">${escapeHTML(fb.originalText)}</span>
          <i class="fa-solid fa-arrow-right"></i>
          <span style="color: var(--success); font-weight: 700;">${escapeHTML(fb.correctedText)}</span>
        </div>
      `}
      <div class="feedback-explanation">
        <strong style="display: block; margin-bottom: 5px; color: var(--text-main); font-size: 1rem;">
          <i class="fa-solid fa-circle-info" style="color: var(--primary); margin-right: 5px;"></i>
          ${escapeHTML(fb.explanationKo.title)}
        </strong>
        <p style="font-size: 0.92rem; color: var(--text-main); margin-bottom: 8px;">${escapeHTML(fb.explanationKo.desc)}</p>
      </div>
      <div class="feedback-native">
        <span style="font-weight: 600; font-size: 0.85rem; color: var(--primary); display: block; margin-bottom: 3px;">
          <i class="fa-solid fa-globe"></i> 모국어 설명 (${currentUser.nativeLanguage} - ${escapeHTML(fb.explanationNative.title)})
        </span>
        <p style="font-size: 0.88rem; line-height: 1.5;">${escapeHTML(fb.explanationNative.desc)}</p>
        <span style="display: block; font-size: 0.85rem; color: var(--text-muted); margin-top: 5px; font-style: italic;">
          추천 표현: ${escapeHTML(fb.explanationNative.suggest)}
        </span>
      </div>
    `;
    feedbackContainer.appendChild(card);
  });

  switchView('correction');
}

// 전체 일기 목록 로드 및 필터링
function loadHistoryList() {
  const userDiaries = diaries.filter(d => d.userId === currentUser.id);
  const searchQuery = document.getElementById('history-search').value.toLowerCase();
  const sortBy = document.getElementById('history-sort').value;

  let filtered = userDiaries.filter(d => {
    return d.title.toLowerCase().includes(searchQuery) || d.content.toLowerCase().includes(searchQuery);
  });

  // 정렬 처리
  filtered.sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return sortBy === 'desc' ? timeB - timeA : timeA - timeB;
  });

  const container = document.getElementById('history-list-container');
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-magnifying-glass"></i>
        <p>검색 결과에 맞는 일기가 없습니다.</p>
      </div>
    `;
  } else {
    container.innerHTML = filtered.map(diary => `
      <div class="diary-item" data-id="${diary.entryId}">
        <div class="diary-item-content">
          <div class="diary-item-meta">
            <span><i class="fa-regular fa-calendar"></i> ${diary.date}</span>
            <span style="margin: 0 5px;">|</span>
            <span style="color: var(--primary); font-weight: 600;">
              교정 항목: ${diary.correctionResult.feedbacks.filter(f => f.ruleId !== 'perfect_diary').length}개
            </span>
          </div>
          <div class="diary-item-title">${escapeHTML(diary.title)}</div>
          <div class="diary-item-snippet">${escapeHTML(diary.content)}</div>
        </div>
        <div class="diary-item-arrow">
          <i class="fa-solid fa-chevron-right"></i>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.diary-item').forEach(item => {
      item.addEventListener('click', () => {
        showCorrectionResult(item.dataset.id);
      });
    });
  }
}


// --- 7. 이벤트 바인딩 및 인터랙션 ---

document.addEventListener('DOMContentLoaded', () => {
  
  // 7-1. 로그인 처리
  document.getElementById('form-login').addEventListener('submit', (e) => {
    e.preventDefault();
    const idInput = document.getElementById('login-id').value.trim();
    const pwInput = document.getElementById('login-pw').value;
    const errorEl = document.getElementById('login-error');

    const user = users.find(u => u.id === idInput && u.password === pwInput);
    if (user) {
      currentUser = user;
      localStorage.setItem('ai_diary_current_user', JSON.stringify(currentUser));
      errorEl.style.display = 'none';
      
      // 입력 폼 초기화
      document.getElementById('login-id').value = '';
      document.getElementById('login-pw').value = '';
      
      showToast(`${currentUser.name}님, 환영합니다!`, 'success');
      loadDashboard();
      switchView('main');
    } else {
      errorEl.style.display = 'block';
    }
  });

  // 7-2. 회원가입 링크 이동
  document.getElementById('link-go-signup').addEventListener('click', (e) => {
    e.preventDefault();
    isIdChecked = false;
    checkedId = '';
    document.getElementById('form-signup').reset();
    document.getElementById('signup-id-error').style.display = 'none';
    document.getElementById('signup-id-success').style.display = 'none';
    document.getElementById('signup-pw-error').style.display = 'none';
    document.getElementById('signup-general-error').style.display = 'none';
    switchView('signup');
  });

  document.getElementById('link-go-login').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('login');
  });

  // 7-3. 회원가입 아이디 중복 확인
  document.getElementById('btn-check-duplicate').addEventListener('click', () => {
    const idInput = document.getElementById('signup-id').value.trim();
    const errorEl = document.getElementById('signup-id-error');
    const successEl = document.getElementById('signup-id-success');

    if (!idInput) {
      showToast('아이디를 입력해 주세요.', 'error');
      return;
    }

    const isDuplicate = users.some(u => u.id === idInput);
    if (isDuplicate) {
      errorEl.style.display = 'block';
      successEl.style.display = 'none';
      isIdChecked = false;
      checkedId = '';
    } else {
      errorEl.style.display = 'none';
      successEl.style.display = 'block';
      isIdChecked = true;
      checkedId = idInput;
      showToast('사용 가능한 아이디입니다.', 'success');
    }
  });

  // 아이디 입력이 바뀌면 다시 중복확인 요구
  document.getElementById('signup-id').addEventListener('input', () => {
    isIdChecked = false;
    document.getElementById('signup-id-success').style.display = 'none';
  });

  // 7-4. 회원가입 처리
  document.getElementById('form-signup').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('signup-name').value.trim();
    const phone = document.getElementById('signup-phone').value.trim();
    const birthdate = document.getElementById('signup-birthdate').value;
    const nationality = document.getElementById('signup-nationality').value;
    const nativeLanguage = document.getElementById('signup-native-lang').value;
    const koreanLevel = document.getElementById('signup-korean-level').value;
    const id = document.getElementById('signup-id').value.trim();
    const password = document.getElementById('signup-pw').value;
    const confirmPassword = document.getElementById('signup-pw-confirm').value;

    const generalError = document.getElementById('signup-general-error');
    const pwError = document.getElementById('signup-pw-error');

    // 입력 유효성 추가 체크
    if (!name || !phone || !birthdate || !nationality || !nativeLanguage || !koreanLevel || !id || !password) {
      generalError.textContent = '모든 필수 입력값을 작성해 주세요.';
      generalError.style.display = 'block';
      return;
    }

    if (!isIdChecked || id !== checkedId) {
      generalError.textContent = '아이디 중복 확인을 진행해 주세요.';
      generalError.style.display = 'block';
      return;
    }

    if (password.length < 8) {
      generalError.textContent = '비밀번호는 최소 8자 이상이어야 합니다.';
      generalError.style.display = 'block';
      return;
    }

    if (password !== confirmPassword) {
      pwError.style.display = 'block';
      return;
    } else {
      pwError.style.display = 'none';
    }

    generalError.style.display = 'none';

    // 신규 유저 정보 구성 및 저장
    const newUser = {
      id,
      password,
      name,
      phone,
      birthdate,
      nationality,
      nativeLanguage,
      koreanLevel
    };

    users.push(newUser);
    localStorage.setItem('ai_diary_users', JSON.stringify(users));

    showToast('회원가입이 완료되었습니다! 로그인해 주세요.', 'success');
    switchView('login');
  });

  // 7-5. 로그아웃
  btnLogout.addEventListener('click', () => {
    currentUser = null;
    localStorage.removeItem('ai_diary_current_user');
    showToast('성공적으로 로그아웃되었습니다.', 'info');
    switchView('login');
  });

  // 7-6. 대시보드 내 이동 버튼
  document.getElementById('btn-go-write').addEventListener('click', () => {
    document.getElementById('form-write-diary').reset();
    document.getElementById('write-current-date').textContent = getFormattedDate();
    switchView('write');
  });

  document.getElementById('btn-go-history').addEventListener('click', () => {
    document.getElementById('history-search').value = '';
    loadHistoryList();
    switchView('history');
  });

  // 7-7. 일기 작성 화면 내 뒤로가기/취소
  document.getElementById('btn-write-back').addEventListener('click', () => {
    loadDashboard();
    switchView('main');
  });

  document.getElementById('btn-write-cancel').addEventListener('click', () => {
    if (confirm('작성 중인 일기가 저장되지 않습니다. 취소하시겠습니까?')) {
      loadDashboard();
      switchView('main');
    }
  });

  // 7-8. 일기 작성 완료 및 AI 교정 분석 요청
  document.getElementById('form-write-diary').addEventListener('submit', (e) => {
    e.preventDefault();

    const title = document.getElementById('write-title').value.trim();
    const content = document.getElementById('write-content').value.trim();

    if (!title || !content) {
      showToast('제목과 내용을 모두 작성해 주세요.', 'error');
      return;
    }

    // AI 교정 수행
    const correctionResult = runDemoAI(content, currentUser.nativeLanguage);

    // 새 일기 객체 구성
    const newEntry = {
      entryId: 'diary_' + Date.now(),
      userId: currentUser.id,
      date: getFormattedDate(),
      title,
      content,
      correctedContent: correctionResult.correctedText,
      correctionResult,
      createdAt: new Date().toISOString()
    };

    diaries.push(newEntry);
    localStorage.setItem('ai_diary_entries', JSON.stringify(diaries));

    showToast('일기가 정상적으로 저장되었으며, AI 교정이 완료되었습니다.', 'success');
    
    // 교정 결과 보기 화면으로 즉시 이동
    showCorrectionResult(newEntry.entryId);
  });

  // 7-9. 교정 결과 화면 액션
  document.getElementById('btn-correction-close').addEventListener('click', () => {
    loadDashboard();
    switchView('main');
  });

  document.getElementById('btn-correction-confirm').addEventListener('click', () => {
    loadDashboard();
    switchView('main');
  });

  document.getElementById('btn-correction-to-history').addEventListener('click', () => {
    document.getElementById('history-search').value = '';
    loadHistoryList();
    switchView('history');
  });

  // 7-10. 일기 모아보기 화면 액션
  document.getElementById('btn-history-back').addEventListener('click', () => {
    loadDashboard();
    switchView('main');
  });

  document.getElementById('history-search').addEventListener('input', () => {
    loadHistoryList();
  });

  document.getElementById('history-sort').addEventListener('change', () => {
    loadHistoryList();
  });

  // --- 8. 초기화 작업 (세션 상태 확인) ---
  if (currentUser) {
    loadDashboard();
    switchView('main');
  } else {
    switchView('login');
  }
});
