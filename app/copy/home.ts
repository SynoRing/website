/* The home page, in the order a visitor asks: what is it, how do I use it,
   does it really run, what is it like to wear, what is inside, which one is
   mine, can I build for it. */

const en = {
  news: "Meet us at the WACV 2027 SEAI Workshop",
  newsDate: "January 4–8, 2027",
  hero: {
    title: "The ring that turns intent into action.",
    text: "Tap, glide, hold, or draw a small circle.\nIt starts with smart glasses, with computers and robots to follow.",
    demo: "Try it in your browser",
    note: "$99. Ships Q1 2027. No payment today.",
    alt: "Syno Ring R1 in Space Gray, lit from the side",
  },
  gestures: {
    title: "Small gestures.\nMore control.",
    label: "The four gestures",
    play: "Play the gestures",
    pause: "Pause the gestures",
    items: [
      { id: "tap", name: "Tap", text: "Select an item, or play and pause." },
      { id: "glide", name: "Glide", text: "Scroll a page or move through a list." },
      { id: "circle", name: "Circle", text: "Turn something up or down." },
      { id: "hold", name: "Hold", text: "Open your apps." },
    ],
    hud: {
      track: "Night Drive",
      playing: "Now playing",
      paused: "Tap to play",
      volume: "Volume",
      tracks: ["Open Water", "Long Way Home", "First Snow", "Paper Planes", "Night Drive"],
      apps: ["Music", "Reading", "Maps", "Assistant"],
    },
  },
  recordings: {
    title: "Running on real glasses.",
    text: "These are screen recordings of SynoOS, our software for smart glasses, on RayNeo X3 Pro. Every action comes from the ring or your voice.",
    link: "Open the demo page",
  },
  why: {
    title: "Your hand stays\nwhere it is.",
    text: "Your thumb already reaches your index finger. R1 puts the controls there, so you don’t have to speak a command or reach for a floating screen.",
    link: "Why a ring?",
    alt: "Syno Ring R1 in Space Gray worn on an index finger, the hand at rest",
  },
  inside: {
    title: "Everything it needs,\nin 8 millimeters.",
    text: "Four layers, one inside the other.",
  },
  ring: {
    title: "Made to disappear\ninto your day.",
    text: "One width in every size, light touch marks on the outside, and a battery that lasts the day in typical use.",
    specs: [
      ["Battery, typical use", "Up to 15 hours"],
      ["Battery, intensive use", "Up to 2 hours"],
      ["Full charge", "About 1.5 hours"],
      ["Battery capacity", "18 mAh"],
      ["Outer shell", "Zirconia ceramic"],
      ["Inner band", "One-piece stainless steel"],
    ],
    drawing: {
      alt: "Front and side drawings of Syno Ring R1. The band is 8 mm wide and carries six touch points.",
      front: "Front",
      side: "Side",
      width: "8 mm",
      touch: "Six touch points",
      logo: "Flat logo face",
    },
    link: "All specifications",
  },
  preorder: {
    title: "Find your finish.",
    text: "Send a request with your email. We mail a sizing kit first, then your ring.",
    note: "Ships Q1 2027. No payment today.",
    choose: "Finish",
  },
  build: {
    title: "One set of gestures.\nEvery app decides.",
    text: "The ring reports what your finger does. The app in view gives it a meaning. These are the mappings in our demo.",
    link: "For developers",
    gesture: "Gesture",
    apps: ["Music", "Reading", "Maps"],
    rows: [
      ["Tap", "Play or pause", "Save a bookmark", "Choose a stop"],
      ["Glide", "Browse the playlist", "Scroll the page", "Move between stops"],
      ["Circle", "Volume", "Text size", "Zoom"],
      ["Hold", "Open your apps", "Open your apps", "Open your apps"],
    ],
  },
  faq: {
    title: "Questions",
    shipping: {
      question: "When will it ship?",
      answer:
        "Syno Ring R1 is in production testing and open for pre-order. We estimate it will ship in Q1 2027, with free shipping within the US.",
    },
    regions: {
      question: "Where will it ship?",
      answer:
        "The first batch ships to North America and China only. If enough of you want it elsewhere, we can move faster on Europe and other regions.",
      link: "Join the waitlist and show us you want it.",
    },
    compatibility: {
      question: "Which glasses does it work with?",
      answer:
        "We run it today with SynoOS, our software for smart glasses, on RayNeo X3 Pro. Support for more glasses is in development, and we will list them once each one is validated.",
    },
    payment: {
      question: "Do I pay now?",
      answer:
        "No. A pre-order request is free. We email you to confirm your size and arrange payment later.",
    },
    developers: {
      question: "Can I build for it?",
      answer: "Yes. A phone-side SDK is planned, and we are talking with early developers now.",
      link: "See the developer page.",
    },
  },
  updates: {
    title: "Your next input.\nAt your fingertips.",
    text: "Not ready to order? Join the waitlist for launch updates and developer pilots.",
  },
};

const zh: typeof en = {
  news: "WACV 2027 SEAI 研讨会，与我们相见",
  newsDate: "2027 年 1 月 4–8 日",
  hero: {
    title: "一枚戒指，\n让机器懂你的意图。",
    text: "轻点、滑动、长按，或者画个小圈。\n从智能眼镜开始，再到电脑和机器人。",
    demo: "在浏览器里试试",
    note: "$99，预计 2027 年第一季度发货，今天无需付款。",
    alt: "侧光下的深空灰 Syno Ring R1",
  },
  gestures: {
    title: "动作很小，\n掌控更多。",
    label: "四个手势",
    play: "播放手势演示",
    pause: "暂停手势演示",
    items: [
      { id: "tap", name: "轻点", text: "选中内容，或播放、暂停。" },
      { id: "glide", name: "滑动", text: "翻阅页面，浏览列表。" },
      { id: "circle", name: "画圈", text: "调大，或调小。" },
      { id: "hold", name: "长按", text: "打开你的应用。" },
    ],
    hud: {
      track: "夜间行驶",
      playing: "正在播放",
      paused: "轻点播放",
      volume: "音量",
      tracks: ["开阔水面", "绕远路回家", "初雪", "纸飞机", "夜间行驶"],
      apps: ["音乐", "阅读", "地图", "助手"],
    },
  },
  recordings: {
    title: "已在真实眼镜上运行。",
    text: "这是 SynoOS 在 RayNeo X3 Pro 上的录屏。SynoOS 是我们为智能眼镜打造的软件，画面里的每一步都来自戒指或语音。",
    link: "前往演示页",
  },
  why: {
    title: "手，不用抬起来。",
    text: "拇指本来就能碰到食指，R1 把操控放在了这个位置。不用开口说指令，也不用伸手去够悬浮的屏幕。",
    link: "为什么是戒指",
    alt: "食指上戴着深空灰 Syno Ring R1，手自然放松",
  },
  inside: {
    title: "所需的一切，\n都在 8 毫米里。",
    text: "四层结构，一层套着一层。",
  },
  ring: {
    title: "戴上，\n然后忘了它。",
    text: "每个尺码都是同样的宽度，外侧只有浅浅的触控标记。日常使用，续航可达一整天。",
    specs: [
      ["续航（日常使用）", "最长 15 小时"],
      ["续航（高强度使用）", "最长 2 小时"],
      ["充满电", "约 1.5 小时"],
      ["电池容量", "18 mAh"],
      ["外壳", "氧化锆陶瓷"],
      ["内圈", "一体不锈钢"],
    ],
    drawing: {
      alt: "Syno Ring R1 正面与侧面线图。戒圈宽 8 毫米，带六个触控点。",
      front: "正面",
      side: "侧面",
      width: "8 mm",
      touch: "六个触控点",
      logo: "标志平面",
    },
    link: "查看全部规格",
  },
  preorder: {
    title: "选一个颜色。",
    text: "留下邮箱，提交预订申请。我们会先寄出尺码套件，再寄出戒指。",
    note: "预计 2027 年第一季度发货，今天无需付款。",
    choose: "颜色",
  },
  build: {
    title: "手势只有一套，\n含义由应用决定。",
    text: "戒指负责感知手指的动作，眼前的应用决定它意味着什么。下面是我们演示里的对应关系。",
    link: "面向开发者",
    gesture: "手势",
    apps: ["音乐", "阅读", "地图"],
    rows: [
      ["轻点", "播放或暂停", "保存书签", "选择地点"],
      ["滑动", "浏览歌单", "滚动页面", "切换地点"],
      ["画圈", "音量", "字号", "缩放"],
      ["长按", "打开应用", "打开应用", "打开应用"],
    ],
  },
  faq: {
    title: "常见问题",
    shipping: {
      question: "什么时候发货？",
      answer:
        "Syno Ring R1 目前处于量产测试阶段，已开放预订，预计 2027 年第一季度发货，美国境内包邮。",
    },
    regions: {
      question: "会发往哪些地区？",
      answer:
        "第一批目前只发往北美和中国。如果大家非常感兴趣，我们可以加快推进欧洲和其他地区的发货。",
      link: "加入候补名单，让我们看到你的喜欢吧。",
    },
    compatibility: {
      question: "能搭配哪些眼镜？",
      answer:
        "目前它搭配我们为智能眼镜打造的软件 SynoOS，在 RayNeo X3 Pro 上运行。更多眼镜的适配正在开发中，每款验证通过后我们会公布。",
    },
    payment: {
      question: "现在需要付款吗？",
      answer: "不需要。提交预订申请是免费的。我们会通过邮件与你确认尺码，之后再安排付款。",
    },
    developers: {
      question: "我可以为它开发应用吗？",
      answer: "可以。我们计划推出手机端 SDK，现在就在和早期开发者交流。",
      link: "查看开发者页面。",
    },
  },
  updates: {
    title: "下一次输入，\n就在指尖。",
    text: "还没想好？加入候补名单，获取发布动态和开发者试点消息。",
  },
};

export const homeCopy = { en, zh };
