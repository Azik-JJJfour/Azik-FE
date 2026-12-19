// 학생 화면 다국어 (한국어, English, 中文, 日本語).
// 화면 문구는 한국어 원문을 그대로 열쇠로 쓴다: t('오늘') → 'Today'. 사전에 없으면 한국어 그대로 보인다.
// 메뉴·공지처럼 식당이 쓴 글은 서버가 AI로 번역해 *_tr 칸으로 보내 주고, tr()로 고른다.
// 식당 화면(/owner)은 늘 한국어다.

import { useSyncExternalStore } from 'react';

export type Lang = 'ko' | 'en' | 'zh' | 'ja';
export type ForeignLang = Exclude<Lang, 'ko'>;

export const LANGS: { value: Lang; label: string }[] = [
  { value: 'ko', label: '한국어' },
  { value: 'en', label: 'English' },
  { value: 'zh', label: '中文' },
  { value: 'ja', label: '日本語' },
];

const KEY = 'jbob-lang';
const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.value === v);

/** 고른 언어가 없으면 브라우저 언어로 (한·영·중·일이 아니면 한국어) */
function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
    for (const l of navigator.languages ?? [navigator.language]) {
      const short = l.slice(0, 2).toLowerCase();
      if (isLang(short)) return short;
    }
  } catch {
    /* 저장소를 못 쓰면 한국어 */
  }
  return 'ko';
}

let chosen: Lang = typeof window === 'undefined' ? 'ko' : initial();
const listeners = new Set<() => void>();

const htmlLang = (l: Lang) => (l === 'zh' ? 'zh-Hans' : l);
if (typeof document !== 'undefined') document.documentElement.lang = htmlLang(chosen);

/** 지금 화면 언어. 식당 화면은 늘 한국어 */
export function lang(): Lang {
  if (typeof location !== 'undefined' && location.pathname.startsWith('/owner')) return 'ko';
  return chosen;
}

export function setLang(l: Lang) {
  chosen = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* 저장 못 하면 이번 방문 동안만 */
  }
  document.documentElement.lang = htmlLang(l);
  listeners.forEach((f) => f());
}

/** 고른 언어. 바뀌면 다시 그린다 */
export function useLang(): Lang {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => chosen,
  );
}

/** 서버가 번역해 준 글이 있으면 그것, 없거나 한국어 화면이면 원문 */
export function tr<T extends string | null | undefined>(ko: T, translated: string | null | undefined): T | string {
  return lang() !== 'ko' && translated ? translated : ko;
}

/** 화면 문구. {이름} 자리에 vars 값을 넣는다 */
export function t(ko: string, vars?: Record<string, string | number>): string {
  const l = lang();
  let s = l === 'ko' ? ko : (DICT[ko]?.[IDX[l]] ?? ko);
  if (import.meta.env.DEV && l !== 'ko' && !DICT[ko]) console.warn('[i18n] 번역 없음:', ko);
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

const IDX: Record<ForeignLang, 0 | 1 | 2> = { en: 0, zh: 1, ja: 2 };

/** 한국어 → [English, 中文, 日本語] */
export const DICT: Record<string, [string, string, string]> = {
  // 끼니
  간편식: ['Quick meal', '简餐', '軽食'],
  조식: ['Breakfast', '早餐', '朝食'],
  중식: ['Lunch', '午餐', '昼食'],
  '중식-정식': ['Lunch (set)', '午餐（套餐）', '昼食（定食）'],
  '중식-일품': ['Lunch (single dish)', '午餐（单品）', '昼食（一品）'],
  석식: ['Dinner', '晚餐', '夕食'],
  아침: ['morning', '早上', '朝'],
  점심: ['lunch', '中午', '昼'],
  저녁: ['evening', '晚上', '夜'],

  // 운영 상태
  '오늘 휴무': ['Closed today', '今日休息', '本日休業'],
  '{meal} {time}까지': ['{meal} until {time}', '{meal} 营业至 {time}', '{meal} {time}まで'],
  '{meal} {time}부터': ['{meal} from {time}', '{meal} {time} 开始', '{meal} {time}から'],
  '운영 종료': ['Closed', '已结束', '営業終了'],
  '오늘은 쉬어요': ['Closed today', '今天休息', '本日はお休みです'],
  '{meal} {time} 오픈': ['{meal} opens {time}', '{meal} {time} 开始', '{meal} {time} オープン'],
  '오늘 운영 종료': ['Closed for today', '今日已结束', '本日の営業は終了'],
  '{day} {time} 오픈': ['Opens {day} {time}', '{day} {time} 开始', '{day} {time} オープン'],
  '내일': ['tomorrow', '明天', '明日'],
  '오늘은 안 해요': ['Not served today', '今天不供应', '本日はありません'],
  '운영 중': ['Open', '营业中', '営業中'],
  '운영 전': ['Opens soon', '尚未开始', '営業前'],
  '{name} 품절': ['{name} sold out', '{name} 已售罄', '{name} 売り切れ'],
  '{name} 품절, {sub} 대체해요': ['{name} sold out, replaced with {sub}', '{name} 已售罄，改为 {sub}', '{name} 売り切れ、{sub}に変更'],
  품절: ['Sold out', '售罄', '売切'],
  지금: ['Now', '现在', '今'],

  // 탭, 위쪽 바
  오늘: ['Today', '今天', '今日'],
  '주간 메뉴': ['Weekly menu', '每周菜单', '週間メニュー'],
  'JBOB 채팅': ['JBOB chat', 'JBOB 聊天', 'JBOB チャット'],
  더보기: ['More', '更多', 'その他'],
  뒤로: ['Back', '返回', '戻る'],
  닫기: ['Close', '关闭', '閉じる'],
  메뉴: ['Menu', '菜单', 'メニュー'],
  언어: ['Language', '语言', '言語'],

  // 홈
  '오늘 {part}, 어디서 먹을까요?': ['Where to eat this {part}?', '今天{part}去哪儿吃？', '今日の{part}、どこで食べる？'],
  '제주대 학생식당의 오늘 메뉴와 품절을 한눈에': [
    "Today's menus and sold-out items at Jeju National University cafeterias",
    '一眼查看济州大学食堂的今日菜单和售罄信息',
    '済州大学の学生食堂の今日のメニューと売り切れを一目で',
  ],
  'JBOB에게 물어보기': ['Ask JBOB', '问问 JBOB', 'JBOBに聞く'],
  '오늘 {n}번': ['{n} left today', '今天还剩 {n} 次', '今日あと{n}回'],
  '메뉴를 불러오지 못했어요. 잠시 뒤 다시 열어주세요.': [
    "Couldn't load the menu. Please try again shortly.",
    '菜单加载失败，请稍后再试。',
    'メニューを読み込めませんでした。しばらくしてからもう一度開いてください。',
  ],
  '지금 운영 중인 식당이 없어요': ['No cafeteria is open right now', '目前没有营业的食堂', '今営業中の食堂はありません'],
  '오늘 운영은 모두 끝났어요': ["All cafeterias are closed for today", '今天的营业已全部结束', '本日の営業はすべて終了しました'],
  '{cafe} {meal}이 {time}에 가장 먼저 열려요': ['{cafe} {meal} opens first, at {time}', '{cafe} {meal} 最先开始，{time}', '{cafe}の{meal}が{time}に最初に開きます'],
  '지금 운영 중이 아니에요': ['Not open right now', '目前未营业', '現在営業していません'],
  바로가기: ['Shortcuts', '快捷方式', 'ショートカット'],
  '이번 주 메뉴': ["This week's menu", '本周菜单', '今週のメニュー'],
  '이번 주엔 어떤 메뉴가 나올까?': ["What's on the menu this week?", '本周有什么菜？', '今週はどんなメニュー？'],
  'AI 앱에서 JBOB 쓰기': ['Use JBOB in AI apps', '在 AI 应用中使用 JBOB', 'AIアプリでJBOBを使う'],
  '평소 쓰는 AI에게 학식을 물어봐요': ['Ask your usual AI about the cafeteria', '向常用的 AI 询问食堂菜单', 'いつものAIに学食を聞こう'],
  '알림 받기': ['Notifications', '接收通知', '通知を受け取る'],
  '배식 사진, 품절, 공지를 알림으로 받아요': ['Get alerts for meal photos, sold-out items and notices', '通过通知接收餐食照片、售罄和公告', '配膳写真・売り切れ・お知らせを通知で受け取ります'],
  '식당을 켜 두면 배식 사진이 올라오거나 품절·공지가 생길 때 알려 드려요': [
    'Turn on a cafeteria to get notified when meal photos are posted or items sell out or notices go up',
    '打开餐厅后，上传餐食照片或出现售罄、公告时会通知你',
    '食堂をオンにすると、配膳写真の掲載や売り切れ・お知らせのときにお知らせします',
  ],
  '아이폰은 홈 화면에 추가한 JBOB에서 알림을 받을 수 있어요': [
    'On iPhone, notifications work in JBOB added to your Home Screen',
    'iPhone 需要从添加到主屏幕的 JBOB 接收通知',
    'iPhoneではホーム画面に追加したJBOBで通知を受け取れます',
  ],
  '알림이 꺼져 있어요. 휴대폰 설정에서 JBOB 알림을 허용해 주세요': [
    'Notifications are blocked. Allow JBOB notifications in your settings',
    '通知已关闭。请在手机设置中允许 JBOB 通知',
    '通知がオフです。端末の設定でJBOBの通知を許可してください',
  ],
  '이 브라우저에서는 알림을 받을 수 없어요': ['This browser can’t receive notifications', '此浏览器无法接收通知', 'このブラウザでは通知を受け取れません'],
  '알림을 허용해야 받을 수 있어요': ['Allow notifications to receive them', '需要允许通知才能接收', '通知を許可すると受け取れます'],
  '알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요': ['Couldn’t turn on notifications. Please try again later', '无法开启通知，请稍后再试', '通知をオンにできませんでした。しばらくしてからもう一度お試しください'],
  '건의, 오류 신고': ['Suggestions & error reports', '建议与错误反馈', 'ご意見・誤り報告'],
  '바라는 점이나 잘못된 메뉴를 알려주세요': ['Tell us your ideas or report a wrong menu', '告诉我们您的建议或错误的菜单', 'ご要望やメニューの誤りを教えてください'],
  '내 AI 앱에 연결하면 횟수 제한 없이 물어볼 수 있어요': [
    'Connect it to your AI app and ask without limits',
    '连接到您的 AI 应用即可不限次数提问',
    'AIアプリにつなぐと回数制限なしで聞けます',
  ],

  // 사진, 메뉴
  '아직 사진이 올라오지 않았어요': ['No photo yet', '还没有上传照片', 'まだ写真がありません'],
  '배식 사진': ['Meal photo', '餐食照片', '料理の写真'],
  '업데이트 {time}': ['Updated {time}', '更新于 {time}', '{time} 更新'],
  '배식 사진 {n}장, 옆으로 밀어서 넘기기': ['{n} meal photos, swipe to see more', '{n} 张餐食照片，左右滑动查看', '料理の写真{n}枚、横にスワイプ'],
  '배식 사진 {i}, 크게 보기': ['Meal photo {i}, view larger', '餐食照片 {i}，查看大图', '料理の写真{i}、拡大'],
  '배식 사진, 크게 보기': ['Meal photo, view larger', '餐食照片，查看大图', '料理の写真、拡大'],
  '배식 사진 {i}/{n}': ['Meal photo {i}/{n}', '餐食照片 {i}/{n}', '料理の写真 {i}/{n}'],
  '오늘의 {meal}': ["Today's {meal}", '今日{meal}', '今日の{meal}'],
  '이전 사진': ['Previous photo', '上一张', '前の写真'],
  '다음 사진': ['Next photo', '下一张', '次の写真'],
  사진: ['Photo', '照片', '写真'],
  '{title} 크게 보기': ['{title}, larger', '{title} 大图', '{title} 拡大'],
  '오늘은 쉬는 날이에요': ["We're closed today", '今天休息', '本日はお休みです'],
  '매일': ['Daily', '每天', '毎日'],
  '평일': ['Weekdays', '工作日', '平日'],
  '주말': ['Weekends', '周末', '週末'],
  '쉬는 날이에요': ['Closed this day', '当天休息', 'お休みの日です'],
  '메뉴 준비 중이에요': ['Menu coming soon', '菜单准备中', 'メニュー準備中です'],
  'AI가 번역했어요. 실제와 다를 수 있어요': [
    'Translated by AI. May differ from the actual dish.',
    '由 AI 翻译，可能与实际有出入。',
    'AIによる翻訳です。実際と異なる場合があります。',
  ],

  // 식당 상세
  식당: ['Cafeteria', '食堂', '食堂'],
  '없는 식당이에요.': ["This cafeteria doesn't exist.", '没有这个食堂。', 'この食堂はありません。'],
  보기: ['View', '查看', '表示'],
  주간: ['Week', '每周', '週間'],
  '{name} 사진 크게 보기': ['{name}, view larger photo', '{name} 查看大图', '{name}の写真を拡大'],
  '{name} 예시 사진': ['{name} sample photo', '{name} 示例照片', '{name}の参考写真'],
  '예시 사진': ['Sample photo', '示例照片', '参考写真'],
  '찾아오는 길': ['How to get there', '交通指南', '行き方'],
  '이용 안내': ['Good to know', '使用须知', 'ご利用案内'],
  '평가 남김, 수정하기': ['Rated, edit', '已评价, 修改', '評価済み・修正'],
  '오늘 {meal} 평가하기': ["Rate today's {meal}", '评价今日{meal}', '今日の{meal}を評価'],

  // 주간
  '{date} 휴무': ['{date} closed', '{date} 休息', '{date} 休業'],
  '아직 올라온 메뉴가 없어요': ['No menu posted yet', '还没有上传菜单', 'まだメニューがありません'],
  '메뉴가 실제와 달라요': ['The menu is wrong', '菜单与实际不符', 'メニューが実際と違います'],
  '신고': ['Report', '举报', '報告'],
  '미운영': ['Closed', '不营业', '休業'],
  '이번 주': ['This week', '本周', '今週'],
  '다음 주': ['Next week', '下周', '来週'],
  '이전 주': ['Previous week', '上一周', '前の週'],
  '{week} 날짜': ['{week} dates', '{week}日期', '{week}の日付'],

  // 당겨서 새로고침
  '새로고침 중': ['Refreshing', '正在刷新', '更新中'],
  // 푸터
  '제주대 학생식당 메뉴': ['Jeju National University cafeteria menus', '济州大学学生食堂菜单', '済州大学学生食堂メニュー'],
  '제주대학교 컴퓨터공학과 학생들이 만든 프로젝트입니다.': [
    'A project made by Computer Engineering students at Jeju National University.',
    '由济州大学计算机工程系学生制作的项目。',
    '済州大学コンピュータ工学科の学生たちが作ったプロジェクトです。',
  ],
  '메뉴와 품절은 각 식당이 직접 올린 정보입니다.': [
    'Menus and sold-out items are posted directly by each cafeteria.',
    '菜单和售罄信息由各食堂直接发布。',
    'メニューと売り切れは各食堂が直接掲載した情報です。',
  ],
  'JBOB 채팅 답변과 메뉴 번역은 AI로 만듭니다.': [
    'JBOB chat answers and menu translations are generated with AI.',
    'JBOB 聊天回答和菜单翻译由 AI 生成。',
    'JBOBチャットの回答とメニューの翻訳はAIで作成しています。',
  ],
  '안내': ['About', '说明', 'ご案内'],
  '개인정보 처리방침': ['Privacy Policy', '隐私政策', 'プライバシーポリシー'],
  '이 처리방침은 한국어로만 제공합니다. 궁금한 점은 {email}로 문의해 주세요.': [
    'This privacy policy is available in Korean only. If you have any questions, please contact {email}.',
    '本隐私政策仅提供韩文版本。如有疑问，请联系 {email}。',
    '本プライバシーポリシーは韓国語のみでご提供しています。ご不明な点は {email} までお問い合わせください。',
  ],
  '다크 모드': ['Dark mode', '深色模式', 'ダークモード'],
  // 홈 화면에 추가하기 (student/InstallPage.tsx)
  '홈 화면에 추가하기': ['Add to Home Screen', '添加到主屏幕', 'ホーム画面に追加'],
  '아이폰, 안드로이드에서 앱처럼 바로 열어요': ['Open it like an app on iPhone or Android', '在 iPhone 或安卓上像应用一样打开', 'iPhoneやAndroidでアプリのようにすぐ開けます'],
  '홈 화면에 추가하면 앱처럼 아이콘을 눌러 바로 열 수 있어요': ['Add it to your home screen to open it with one tap, like an app', '添加到主屏幕后，点一下图标就能像应用一样打开', 'ホーム画面に追加すると、アプリのようにアイコンからすぐ開けます'],
  '지금 홈 화면에 추가한 JBOB으로 보고 있어요': ["You're already using JBOB from your home screen", '你正在使用主屏幕上的 JBOB', 'いまホーム画面のJBOBで見ています'],
  휴대폰: ['Phone', '手机', 'スマホ'],
  아이폰: ['iPhone', 'iPhone', 'iPhone'],
  안드로이드: ['Android', '安卓', 'Android'],
  'Safari에서 JBOB 열기': ['Open JBOB in Safari', '在 Safari 中打开 JBOB', 'SafariでJBOBを開く'],
  '카카오톡 같은 앱 안에서 열었다면 오른쪽 아래 메뉴에서 Safari로 열어 주세요': ['If you opened it inside an app like KakaoTalk, use the menu at the bottom right to open it in Safari', '如果是在 KakaoTalk 等应用内打开的，请用右下角菜单在 Safari 中打开', 'カカオトークなどのアプリ内で開いた場合は、右下のメニューからSafariで開いてください'],
  '공유 버튼 누르기': ['Tap the Share button', '点击分享按钮', '共有ボタンをタップ'],
  '화면 아래(아이패드는 위)에 있는, 네모에서 화살표가 위로 나온 버튼이에요': ['The square with an arrow pointing up, at the bottom of the screen (top on iPad)', '屏幕底部（iPad 在顶部）带向上箭头的方框按钮', '画面下（iPadは上）にある、四角から矢印が上に出たボタンです'],
  '홈 화면에 추가 누르기': ['Tap Add to Home Screen', '点击添加到主屏幕', 'ホーム画面に追加をタップ'],
  '목록을 조금 내리면 있어요': ['Scroll down the list a little to find it', '在列表中稍微往下滑就能找到', 'リストを少し下にスクロールするとあります'],
  '오른쪽 위 추가 누르기': ['Tap Add at the top right', '点击右上角的添加', '右上の追加をタップ'],
  '홈 화면에 JBOB 아이콘이 생겨요': ['The JBOB icon appears on your home screen', '主屏幕上会出现 JBOB 图标', 'ホーム画面にJBOBのアイコンができます'],
  'Chrome에서 JBOB 열기': ['Open JBOB in Chrome', '在 Chrome 中打开 JBOB', 'ChromeでJBOBを開く'],
  '카카오톡 같은 앱 안에서 열었다면 다른 브라우저로 열기를 눌러 Chrome으로 열어 주세요': ['If you opened it inside an app like KakaoTalk, choose Open in another browser and pick Chrome', '如果是在 KakaoTalk 等应用内打开的，请选择用其他浏览器打开并选 Chrome', 'カカオトークなどのアプリ内で開いた場合は、他のブラウザで開くからChromeを選んでください'],
  '오른쪽 위 ⋮ 메뉴 누르기': ['Tap the ⋮ menu at the top right', '点击右上角的 ⋮ 菜单', '右上の⋮メニューをタップ'],
  '홈 화면에 추가 또는 앱 설치 누르기': ['Tap Add to Home screen or Install app', '点击添加到主屏幕或安装应用', 'ホーム画面に追加またはアプリをインストールをタップ'],
  '휴대폰에 따라 이름이 달라요': ['The name depends on your phone', '名称因手机而异', 'スマホによって名前が違います'],
  '설치 또는 추가 누르기': ['Tap Install or Add', '点击安装或添加', 'インストールまたは追加をタップ'],
  '문의, 오류 신고': ['Contact & report a problem', '咨询、报告错误', 'お問い合わせ、不具合の報告'],
  '놓으면 새로고침': ['Release to refresh', '松开即可刷新', '離すと更新'],
  '당겨서 새로고침': ['Pull to refresh', '下拉刷新', '引っ張って更新'],

  // 채팅, 건의, 평가, AI 앱 연결
  '2시에 수업 끝나는데 점심 먹을 데 있어?': ['My class ends at 2. Anywhere I can still get lunch?', '我两点下课，还有地方吃午饭吗？', '2時に授業が終わるけど、お昼食べられるところある？'],
  '오늘 닭고기 나오는 식당 추천해줘': ['Which cafeteria has chicken today?', '推荐一下今天有鸡肉的食堂', '今日鶏肉が出る食堂を教えて'],
  '매운 거 못 먹는데 6호관 저녁 괜찮아?': ['I can\'t eat spicy food. Is Dorm 6 dinner OK?', '我不能吃辣，6号馆晚餐可以吗？', '辛いものが苦手だけど、6号館の夕食は大丈夫？'],
  '답을 찾고 있어요': ['Finding an answer', '正在查找答案', '答えを探しています'],
  '사람인지 확인하고 있어요': ['Checking you\'re human', '正在进行人机验证', '人間か確認しています'],
  '지금은 답을 받지 못했어요. 횟수는 그대로예요. 잠시 뒤 다시 물어봐 주세요.': ['Couldn\'t get an answer right now. Your count wasn\'t used. Please ask again shortly.', '暂时无法获取答案，次数未扣除。请稍后再问。', '今は答えを受け取れませんでした。回数は減っていません。しばらくしてからもう一度聞いてください。'],
  '연결이 안 돼요. 잠시 뒤 다시 물어봐 주세요.': ['Can\'t connect. Please ask again shortly.', '无法连接，请稍后再问。', '接続できません。しばらくしてからもう一度聞いてください。'],
  '오늘 {n}번 남음': ['{n} left today', '今天剩 {n} 次', '今日あと{n}回'],
  '학식, 무엇이든 물어보세요': ['Ask anything about the cafeterias', '关于食堂，尽管问吧', '学食のこと、何でも聞いてください'],
  '오늘은 {n}번까지 물어볼 수 있어요': ['You can ask up to {n} times today', '今天最多可以问 {n} 次', '今日は{n}回まで聞けます'],
  'AI 앱에 연결하면 횟수 제한이 없어요': ['No limits when you connect your AI app', '连接 AI 应用即可不限次数', 'AIアプリにつなぐと回数制限なし'],
  '메시지 보내기': ['Send a message', '发送消息', 'メッセージを送る'],
  '질문': ['Question', '问题', '質問'],
  '보내기': ['Send', '发送', '送信'],
  '오늘 질문 {n}번을 다 썼어요': ['You\'ve used all {n} questions today', '今天的 {n} 次提问已用完', '今日の質問{n}回を使い切りました'],
  '내일 다시 {n}번 생겨요': ['You\'ll get {n} more tomorrow', '明天会再有 {n} 次', '明日また{n}回使えます'],
  '내 AI 앱에 연결하기': ['Connect my AI app', '连接我的 AI 应用', 'AIアプリにつなぐ'],
  '추천': ['Recommended', '推荐', 'おすすめ'],
  '무료로, 횟수 제한 없이 물어볼 수 있어요': ['Free, with no limit on questions', '免费，不限次数', '無料で、回数制限なく聞けます'],
  '질문 10번 더 받기': ['Get 10 more questions', '再获得 10 次提问', '質問をあと10回もらう'],
  '1,000원': ['1,000 won', '1,000韩元', '1,000ウォン'],
  '결제는 준비 중이에요': ['Payment coming soon', '支付功能准备中', '決済は準備中です'],
  '연결 방법 보기': ['See how to connect', '查看连接方法', '接続方法を見る'],
  '서비스 건의': ['Suggestion', '服务建议', 'サービスへの要望'],
  '오류 신고': ['Report an error', '错误反馈', '誤りの報告'],
  '서비스에 바라는 점이나 오류를 알려주세요': ['Tell us what you want from the service, or any errors', '请告诉我们您对服务的期望或发现的错误', 'サービスへの要望や不具合を教えてください'],
  '어느 화면에서 무엇이 잘못됐는지 적어주세요': ['Tell us which screen and what went wrong', '请写下哪个页面出了什么问题', 'どの画面で何がおかしいか書いてください'],
  '보내지 못했어요. 잠시 뒤 다시 해 주세요.': ['Couldn\'t send. Please try again shortly.', '发送失败，请稍后再试。', '送信できませんでした。しばらくしてからもう一度お試しください。'],
  '오류 신고를 보냈어요': ['Error report sent', '错误反馈已发送', '誤りの報告を送りました'],
  '건의를 보냈어요': ['Suggestion sent', '建议已发送', '要望を送りました'],
  '확인하고 반영할게요': ['We\'ll review it and make changes', '我们会确认并改进', '確認して反映します'],
  '홈으로': ['Go home', '返回首页', 'ホームへ'],
  '안녕하세요, JBOB 개발팀입니다.': ['Hello from the JBOB team.', '您好，我们是 JBOB 开发团队。', 'こんにちは、JBOB開発チームです。'],
  '보내주신 건의와 오류 신고는 JBOB을 더 좋은 서비스로 만드는 데 도움이 됩니다.': ['Your suggestions and error reports help make JBOB better.', '您的建议和错误反馈能帮助 JBOB 变得更好。', 'いただいたご要望や誤りの報告は、JBOBをより良くするのに役立ちます。'],
  '메뉴가 실제와 다르거나, 화면이 어색하거나, 오류가 발생하는 것처럼 자잘한 것도 편하게 알려주시면 감사하겠습니다!': ['Even small things, like a wrong menu, an awkward screen or an error, are welcome. Thank you!', '菜单与实际不符、页面别扭或出现错误等小问题，也欢迎随时告诉我们！', 'メニューが実際と違う、画面が見づらい、エラーが出るなど、小さなことでも気軽に教えてください！'],
  '종류': ['Type', '类型', '種類'],
  '내용': ['Details', '内容', '内容'],
  '실제로는 어떤 메뉴였는지 알려주세요': ['Tell us what the menu actually was', '请告诉我们实际是什么菜', '実際はどんなメニューだったか教えてください'],
  '보내는 중': ['Sending', '发送中', '送信中'],
  '좋아요': ['Good', '好吃', '良い'],
  '아쉬워요': ['Not great', '不太好', 'いまいち'],
  '짰어요': ['Too salty', '太咸', 'しょっぱい'],
  '양이 적어요': ['Small portion', '分量少', '量が少ない'],
  '식었어요': ['It was cold', '凉了', '冷めていた'],
  '기타': ['Other', '其他', 'その他'],
  '기타: {text}': ['Other: {text}', '其他：{text}', 'その他：{text}'],
  '메뉴 평가': ['Rate the menu', '菜单评价', 'メニュー評価'],
  '평가를 보냈어요': ['Rating sent', '评价已发送', '評価を送りました'],
  '식당에 그대로 전달할게요': ['We\'ll pass it on to the cafeteria', '我们会原样转达给食堂', '食堂にそのまま伝えます'],
  '어디 갈지 고민될 땐?': ['Can\'t decide where to eat?', '不知道去哪吃？', 'どこで食べるか迷ったら？'],
  '룰렛 돌려서 식당 정하기': ['Spin the wheel to pick a cafeteria', '转个轮盘来选食堂', 'ルーレットで食堂を決めよう'],
  '앱처럼 바로 열기': ['Open it like an app', '像应用一样直接打开', 'アプリのようにすぐ開く'],
  '홈 화면에 JBOB 추가하는 방법': ['How to add JBOB to your home screen', '如何把 JBOB 添加到主屏幕', 'JBOBをホーム画面に追加する方法'],
  'Claude에게 학식 물어보기': ['Ask Claude about campus meals', '向 Claude 询问食堂菜单', 'Claudeに学食を聞いてみる'],
  'Claude에 JBOB 연결하는 방법': ['How to connect JBOB to Claude', '如何把 JBOB 连接到 Claude', 'ClaudeにJBOBをつなぐ方法'],
  '오늘 먹은 식당 어땠나요?': ['How was the cafeteria today?', '今天吃的食堂怎么样？', '今日の食堂はどうでしたか？'],
  '평가는 운영진 확인 후 식당에 전해져요': ['Ratings reach the cafeteria after our team reviews them', '评价经运营团队确认后转达给食堂', '評価は運営チームの確認後に食堂へ届きます'],
  '식당 평가하기': ['Rate a cafeteria', '评价食堂', '食堂を評価'],
  '오늘 먹은 식당과 끼니를 골라 주세요': ['Pick where and which meal you ate today', '请选择今天吃饭的食堂和餐次', '今日食べた食堂と食事を選んでください'],
  '체크 표시는 이미 평가한 끼니예요. 누르면 고칠 수 있어요': ['A check means you already rated it. Tap to edit', '打勾表示已评价，点击可修改', 'チェックは評価済みの食事です。押すと修正できます'],
  '평가는 JBOB 운영진이 확인한 뒤 식당에 전해져요': ['Our JBOB team reviews ratings before passing them to the cafeteria', '评价经 JBOB 运营团队确认后转达给食堂', '評価は JBOB 運営チームが確認してから食堂へ届けます'],
  '아직 평가할 끼니가 없어요': ['Nothing to rate yet', '还没有可以评价的餐', 'まだ評価できる食事がありません'],
  '오늘 올라온 메뉴가 없어요': ['No menu posted today', '今天还没有上传菜单', '今日のメニューはまだありません'],
  '안내 배너': ['Banners', '横幅', 'バナー'],
  '식당 룰렛': ['Cafeteria roulette', '食堂轮盘', '食堂ルーレット'],
  '어디 갈지 고민될 때 룰렛으로 정해요': ['Can\'t decide? Let the roulette pick a cafeteria', '不知道去哪时，用轮盘来决定', '迷ったらルーレットで決めよう'],
  '지금 운영 중인 식당 중에서': ['From cafeterias open now', '在现在营业的食堂中', '今営業中の食堂の中から'],
  '오늘 곧 여는 식당 중에서': ['From cafeterias opening soon today', '在今天即将开门的食堂中', '今日このあと開く食堂の中から'],
  '오늘은 여기 어때요?': ['How about this place today?', '今天去这里怎么样？', '今日はここはどうですか？'],
  '어디 갈지 정해 볼까요?': ['Shall we pick where to eat?', '一起决定去哪吃吧？', 'どこに行くか決めましょうか？'],
  '오늘 메뉴 보기': ['See today\'s menu', '查看今天的菜单', '今日のメニューを見る'],
  '돌리기': ['Spin', '转动', '回す'],
  '돌리는 중': ['Spinning', '转动中', '回転中'],
  '다시 돌리기': ['Spin again', '再转一次', 'もう一度回す'],
  '오늘 {meal} 어땠나요?': ['How was today\'s {meal}?', '今天的{meal}怎么样？', '今日の{meal}はどうでしたか？'],
  '드신 메뉴 하나만 평가해 주세요': ['Please rate only the dish you had', '请只评价您吃过的那道菜', '召し上がったメニューを1つだけ評価してください'],
  '지금은 품절이에요': ['Sold out now', '目前已售罄', '現在売り切れ'],
  '어떤 점이 아쉬웠나요? (선택)': ['What could be better? (optional)', '哪里不满意？（选填）', '何が残念でしたか？（任意）'],
  '아쉬운 점을 적어주세요': ['Tell us what could be better', '请写下不满意的地方', '残念だった点を書いてください'],
  '먹고 싶은 메뉴 (선택)': ['Dishes you\'d like (optional)', '想吃的菜（选填）', '食べたいメニュー（任意）'],
  '예: 마라탕, 돈가스': ['e.g. malatang, pork cutlet', '例如：麻辣烫、炸猪排', '例：マーラータン、トンカツ'],
  '여러 개면 쉼표로 나눠 주세요. 식당이 식단을 짤 때 참고해요': ['Separate several with commas. The cafeteria uses this when planning menus.', '多个请用逗号分隔。食堂制定菜单时会参考。', '複数ある場合はカンマで区切ってください。食堂が献立を考えるときの参考にします。'],
  '하고 싶은 말 (선택)': ['Anything else? (optional)', '想说的话（选填）', '伝えたいこと（任意）'],
  '식당에 전하고 싶은 말을 남겨주세요': ['Leave a message for the cafeteria', '请留下想对食堂说的话', '食堂に伝えたいことを書いてください'],
  '평가 보내기': ['Send rating', '发送评价', '評価を送る'],
  '{cafe}, {date} {meal}': ['{cafe}, {date} {meal}', '{cafe}，{date} {meal}', '{cafe}、{date} {meal}'],
  '3시 수업 전에 30분 안에 먹고 올 수 있는 데 있어?': ['Anywhere I can eat within 30 minutes before my 3 o’clock class?', '三点上课前，有30分钟内能吃完的地方吗？', '3時の授業の前に30分で食べられるところある？'],
  '어제 저녁에 고기 먹었는데, 오늘 점심은 뭐가 좋을까?': ['I had meat for dinner yesterday. What should I have for lunch today?', '昨天晚上吃了肉，今天午饭吃什么好？', '昨日の夜は肉を食べたけど、今日のお昼は何がいい？'],
  '운동 끝나고 단백질 많은 거 먹고 싶어. 오늘 어디 가면 돼?': ['I want something high in protein after my workout. Where should I go today?', '运动完想吃高蛋白的，今天去哪儿好？', '運動のあとにタンパク質が多いものを食べたい。今日はどこに行けばいい？'],
  '매운 거 못 먹는 친구랑 같이 갈 만한 식당 골라줘': ['Pick a cafeteria I can go to with a friend who can\'t eat spicy food', '帮我选一个适合和不能吃辣的朋友一起去的食堂', '辛いものが苦手な友達と行ける食堂を選んで'],
  '이번 주 메뉴 보고 꼭 가야 하는 날 하나만 찍어줘': ['Look at this week\'s menu and pick the one day I shouldn\'t miss', '看看本周菜单，帮我挑一天一定要去的', '今週のメニューを見て、絶対行くべき日を一つ選んで'],
  '오늘 6호관 국이 너무 짰어. 식당에 좀 전해줘': ['Today\'s soup at Dorm 6 was too salty. Please tell the cafeteria', '今天6号馆的汤太咸了，帮我转告食堂', '今日の6号館のスープがしょっぱすぎた。食堂に伝えて'],
  '무료 요금제도 돼요. 무료는 직접 추가하는 커넥터를 1개까지 쓸 수 있어요.': ['Works on the free plan too. Free plans can use up to 1 custom connector.', '免费方案也可以使用。免费方案最多可添加 1 个自定义连接器。', '無料プランでも使えます。無料プランでは自分で追加するコネクタを1つまで使えます。'],
  'Claude 커넥터 설정 열기': ['Open Claude connector settings', '打开 Claude 连接器设置', 'Claudeのコネクタ設定を開く'],
  'PC나 휴대폰 브라우저에서 열어 주세요. 휴대폰 앱에서는 아직 추가가 어려워요.': ['Open it in a PC or phone browser. It can\'t be added from the phone app yet.', '请在电脑或手机浏览器中打开。手机应用暂时无法添加。', 'PCかスマホのブラウザで開いてください。スマホアプリからはまだ追加しにくいです。'],
  'claude.ai 커넥터 설정': ['claude.ai connector settings', 'claude.ai 连接器设置', 'claude.ai コネクタ設定'],
  '추가 → 커스텀 커넥터 추가': ['Add → Add custom connector', '添加 → 添加自定义连接器', '追加 → カスタムコネクタを追加'],
  '오른쪽 위 추가 버튼을 누르면 나와요.': ['Press the add button at the top right.', '点击右上角的添加按钮即可。', '右上の追加ボタンを押すと出てきます。'],
  '이름은 JBOB, 아래 주소 붙여넣기': ['Name it JBOB and paste the address below', '名称填 JBOB，粘贴下面的地址', '名前はJBOB、下のアドレスを貼り付け'],
  '붙여넣고 계속을 눌러요.': ['Paste it and press Continue.', '粘贴后点击继续。', '貼り付けて「続行」を押します。'],
  '로그인 방식은 그대로 두고 추가': ['Leave the sign-in option as is and add', '登录方式保持默认，点击添加', 'ログイン方式はそのままで追加'],
  'JBOB은 로그인이 필요 없어요. 처음 골라진 대로 두면 돼요.': ['JBOB doesn\'t need a sign-in. Leave the default.', 'JBOB 无需登录，保持默认即可。', 'JBOBはログイン不要です。最初の選択のままで大丈夫です。'],
  '새 대화에서 물어보기': ['Ask in a new chat', '在新对话中提问', '新しいチャットで聞く'],
  '대화창 왼쪽 아래 + → 커넥터에서 JBOB이 켜져 있는지 확인해 주세요.': ['In the chat box, check that JBOB is on under + → Connectors at the bottom left.', '请在对话框左下角 + → 连接器中确认 JBOB 已开启。', 'チャット欄の左下 + → コネクタでJBOBがオンになっているか確認してください。'],
  'Plus, Pro 같은 유료 요금제에서 개발자 모드를 켜야 해요. 무료 요금제는 아직 안 돼요.': ['Needs developer mode on a paid plan such as Plus or Pro. The free plan doesn\'t support it yet.', '需要在 Plus、Pro 等付费方案中开启开发者模式。免费方案暂不支持。', 'PlusやProなどの有料プランで開発者モードをオンにする必要があります。無料プランはまだ使えません。'],
  'ChatGPT 설정 → 앱 및 커넥터': ['ChatGPT Settings → Apps & Connectors', 'ChatGPT 设置 → 应用与连接器', 'ChatGPT設定 → アプリとコネクタ'],
  'PC 브라우저에서 chatgpt.com 에 들어가 주세요.': ['Go to chatgpt.com in a PC browser.', '请在电脑浏览器中打开 chatgpt.com。', 'PCのブラウザでchatgpt.comを開いてください。'],
  '고급 설정 → 개발자 모드 켜기': ['Advanced settings → turn on Developer mode', '高级设置 → 开启开发者模式', '詳細設定 → 開発者モードをオン'],
  '앱 및 커넥터 화면 맨 아래에 있어요.': ['It\'s at the bottom of the Apps & Connectors screen.', '在应用与连接器页面的最下方。', 'アプリとコネクタ画面のいちばん下にあります。'],
  '만들기 → 이름은 JBOB, 주소 붙여넣기': ['Create → name it JBOB, paste the address', '创建 → 名称填 JBOB，粘贴地址', '作成 → 名前はJBOB、アドレスを貼り付け'],
  '인증은 없음으로 고르고 만들어요.': ['Choose "No authentication" and create it.', '认证选择"无"，然后创建。', '認証は「なし」を選んで作成します。'],
  '새 대화에서 JBOB 고르고 물어보기': ['Pick JBOB in a new chat and ask', '在新对话中选择 JBOB 并提问', '新しいチャットでJBOBを選んで聞く'],
  '대화창 + 버튼에서 JBOB을 골라 주세요.': ['Choose JBOB from the + button in the chat box.', '请在对话框的 + 按钮中选择 JBOB。', 'チャット欄の＋ボタンからJBOBを選んでください。'],
  'Plus, Pro 요금제는 읽기만 돼서 의견 보내기는 안 될 수 있어요.': ['Plus and Pro plans are read-only, so sending feedback may not work.', 'Plus、Pro 方案仅支持读取，可能无法发送意见。', 'Plus・Proプランは読み取りのみのため、意見の送信はできない場合があります。'],
  '복사하지 못했어요. 길게 눌러 복사해 주세요': ['Couldn\'t copy. Press and hold to copy.', '复制失败，请长按复制', 'コピーできませんでした。長押ししてコピーしてください'],
  '평소 쓰는 AI 앱에서 학식을 물어보세요': ['Ask about the cafeteria in the AI app you already use', '在常用的 AI 应用里询问食堂', 'いつものAIアプリで学食を聞いてみよう'],
  'Claude나 ChatGPT에 JBOB을 한 번 연결해 두면, 대화하다가 메뉴와 품절을 바로 알려줘요.': ['Connect JBOB to Claude or ChatGPT once, and it will tell you menus and sold-out items while you chat.', '只需将 JBOB 连接到 Claude 或 ChatGPT 一次，聊天时就能随时告诉你菜单和售罄信息。', 'ClaudeやChatGPTにJBOBを一度つなげば、会話中にメニューや売り切れをすぐ教えてくれます。'],
  '대화 예시': ['Example chat', '对话示例', '会話の例'],
  '1시에 수업 끝나는데, 맵지 않은 걸로 점심 먹을 데 있어?': ['My class ends at 1. Anywhere for a lunch that isn’t spicy?', '我一点下课，有不辣的午饭吗？', '1時に授業が終わるけど、辛くないお昼を食べられるところある？'],
  '6호관 중식이 1시 반까지 해요. 맵지 않은 메뉴는 이거예요. 계란말이는 방금 품절됐어요.': ['Dorm 6 lunch is open until 1:30. These dishes aren’t spicy. The rolled omelet just sold out.', '6号馆午餐营业到一点半。不辣的菜有这些。鸡蛋卷刚刚售罄。', '6号館の昼食は1時半までです。辛くないメニューはこちら。卵焼きはさっき売り切れました。'],
  '6호관 중식': ['Dorm 6 lunch', '6号馆午餐', '6号館の昼食'],
  '돈가스': ['Pork cutlet', '炸猪排', 'トンカツ'],
  '된장찌개': ['Soybean paste stew', '大酱汤', 'テンジャンチゲ'],
  '계란말이': ['Rolled omelet', '鸡蛋卷', '卵焼き'],
  '내 상황을 말하면 AI가 JBOB에서 메뉴와 운영 시간을 찾아 골라줘요 (예시)': ['Describe your situation and the AI picks from JBOB menus and hours (example)', '说出你的情况，AI 会从 JBOB 查找菜单和营业时间帮你挑选（示例）', '自分の状況を話すと、AIがJBOBからメニューと営業時間を探して選んでくれます（例）'],
  '연결하면 할 수 있는 일': ['What you can do once connected', '连接后可以做什么', 'つなぐとできること'],
  '지금 문 연 식당과 품절': ['Open cafeterias and sold-out items', '正在营业的食堂与售罄', '営業中の食堂と売り切れ'],
  '어디가 열었는지, 다 떨어진 메뉴는 뭔지': ['Which ones are open, and what\'s sold out', '哪里在营业，哪些菜卖完了', 'どこが開いているか、何が売り切れか'],
  '오늘 메뉴와 이번 주 메뉴': ['Today\'s and this week\'s menus', '今日菜单与本周菜单', '今日のメニューと今週のメニュー'],
  '식당 하나만, 또는 전체를 한 번에': ['One cafeteria, or all at once', '单个食堂，或一次查看全部', '1つの食堂だけ、または全部まとめて'],
  '식당에 의견 보내기': ['Send feedback to a cafeteria', '向食堂发送意见', '食堂に意見を送る'],
  '"국이 짰다고 전해줘"라고 하면 식당에 전달돼요': ['Say "tell them the soup was salty" and it reaches the cafeteria', '说"帮我转告汤太咸了"，就会转达给食堂', '「スープがしょっぱかったと伝えて」と言えば食堂に届きます'],
  '시작 전에 알아두세요': ['Before you start', '开始之前', '始める前に'],
  'PC나 브라우저에서 한 번만 연결하면, 같은 계정의 휴대폰 앱에서도 써요.': ['Connect once on a PC or browser and it works in the phone app on the same account.', '在电脑或浏览器中连接一次，同一账号的手机应用也能使用。', 'PCかブラウザで一度つなげば、同じアカウントのスマホアプリでも使えます。'],
  '1~2분이면 끝나요.': ['It takes 1–2 minutes.', '1~2 分钟即可完成。', '1〜2分で終わります。'],
  '로그인이나 학번 같은 개인정보는 묻지 않아요.': ['We don\'t ask for a login or personal info like your student ID.', '不会询问登录或学号等个人信息。', 'ログインや学籍番号などの個人情報は聞きません。'],
  '연결하는 방법': ['How to connect', '连接方法', '接続方法'],
  'AI 앱': ['AI app', 'AI 应用', 'AIアプリ'],
  '{label} 열기': ['Open {label}', '打开 {label}', '{label}を開く'],
  '주소를 복사했어요': ['Address copied', '已复制地址', 'アドレスをコピーしました'],
  '복사': ['Copy', '复制', 'コピー'],
  '메뉴만 묻지 말고 내 상황을 같이 말해 보세요. 누르면 복사돼요.': ['Describe your situation, not just the menu. Tap to copy.', '不要只问菜单，也说说你的情况。点击即可复制。', 'メニューだけでなく自分の状況も話してみて。押すとコピーされます。'],
  '질문을 복사했어요': ['Question copied', '已复制问题', '質問をコピーしました'],
  '자주 묻는 것': ['FAQ', '常见问题', 'よくある質問'],
  '휴대폰 앱에는 추가하는 메뉴가 없어요': ['There\'s no option to add it in the phone app', '手机应用里没有添加的菜单', 'スマホアプリに追加するメニューがありません'],
  '휴대폰 앱에서는 아직 직접 추가하기가 어려워요. PC나 휴대폰 브라우저로 Claude, ChatGPT 웹사이트에 들어가 연결해 주세요. 한 번 연결하면 휴대폰 앱에서도 바로 써요.': ['It\'s hard to add directly from the phone app for now. Connect on the Claude or ChatGPT website in a PC or phone browser. Once connected, it works in the phone app too.', '目前在手机应用中还难以直接添加。请用电脑或手机浏览器打开 Claude、ChatGPT 网站进行连接。连接一次后手机应用也能直接使用。', 'スマホアプリからはまだ直接追加しにくいです。PCかスマホのブラウザでClaude・ChatGPTのサイトに入ってつないでください。一度つなげばスマホアプリでもすぐ使えます。'],
  '연결했는데 학식 얘기를 못 알아들어요': ['I connected it, but it doesn\'t understand cafeteria questions', '连接了，但它听不懂食堂相关的问题', 'つないだのに学食の話が通じません'],
  '새 대화를 열고 JBOB이 켜져 있는지 확인해 주세요. 질문에 "제주대 학식", "6호관"처럼 식당 이름을 넣으면 더 잘 찾아요.': ['Open a new chat and check that JBOB is on. Including words like "Jeju National University cafeteria" or "Dorm 6" helps it find things.', '请打开新对话并确认 JBOB 已开启。在问题中加入"济州大学食堂""6号馆"等食堂名称会更容易找到。', '新しいチャットを開いてJBOBがオンか確認してください。「済州大学の学食」「6号館」のように食堂名を入れるとよく見つかります。'],
  '돈이 드나요?': ['Does it cost money?', '要花钱吗？', 'お金はかかりますか？'],
  'JBOB은 무료예요. 다만 AI 앱 요금제에 따라 연결이 안 될 수 있어요. 위의 앱별 안내를 확인해 주세요.': ['JBOB is free. Depending on your AI app plan, connecting may not be possible. See each app\'s guide above.', 'JBOB 免费。但根据 AI 应用的方案，可能无法连接。请查看上面各应用的说明。', 'JBOBは無料です。ただし、AIアプリのプランによってはつなげない場合があります。上のアプリ別の案内を確認してください。'],
  '제 대화 내용을 JBOB이 보나요?': ['Can JBOB see my chats?', 'JBOB 会看到我的对话内容吗？', 'JBOBは私の会話を見ますか？'],
  'AI가 학식 정보가 필요할 때만 JBOB에 메뉴를 물어봐요. 이름이나 학번은 받지 않고, 의견은 "전해줘"라고 할 때만 식당에 보내요.': ['The AI asks JBOB for menus only when it needs cafeteria info. We never receive your name or student ID, and feedback is sent to the cafeteria only when you say "tell them".', 'AI 只在需要食堂信息时才向 JBOB 查询菜单。不会收集姓名或学号，只有在你说"帮我转告"时才会把意见发给食堂。', 'AIは学食の情報が必要なときだけJBOBにメニューを聞きます。名前や学籍番号は受け取らず、意見は「伝えて」と言ったときだけ食堂に送ります。'],
};

/** 요일 이름: 0=일 … 6=토 */
export const WEEKDAY_NAMES: Record<Lang, string[]> = {
  ko: ['일', '월', '화', '수', '목', '금', '토'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  zh: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
  ja: ['日', '月', '火', '水', '木', '金', '土'],
};
