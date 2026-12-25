/* The About page. "\n" in a string is a line break. */

const en = {
  title: "About Syno Ring R1",
  description:
    "Explore the design of Syno Ring R1, a wearable controller that uses thumb touches and finger movements to select, scroll and adjust content on smart glasses.",
  hero: {
    title: "Why a ring?",
    text: "With your hand resting at your side, your thumb can already reach your index finger. Syno Ring R1 puts a touch surface there, and it senses the motion of the finger wearing it.",
    alt: "Syno Ring R1 in Gold, Platinum, Space Gray, and Rose Gold, side by side",
  },
  principles: {
    title: "What guides the work",
    text: "Changing a track, turning a page, bringing a map closer: these are small actions. The movement behind them should be small, too.",
    items: [
      {
        title: "Intentional",
        text: "A gesture should feel deliberate, and its result should be clear. Feedback matters as much as recognition.",
      },
      {
        title: "Discreet",
        text: "Control should fit the setting. Small movements stand in for spoken commands and reaching into space.",
      },
      {
        title: "In context",
        text: "The same gesture serves the task at hand. A circle changes volume in music and scale in a map.",
      },
    ],
  },
  development: {
    title: "Where we are",
    text: "R1 is our first generation. It is in production testing now, open for pre-order, and estimated to ship in Q1 2027.",
  },
  contact: {
    title: "Get in touch",
    text: "Ask about the ring, or tell us what you would like to build with it.",
    general: "General questions",
    developers: "Developers",
    developersLink: "Start a conversation",
    company: "The team behind R1",
    companyLink: "Syno Labs",
  },
};

const zh: typeof en = {
  title: "关于 Syno Ring R1",
  description:
    "了解 Syno Ring R1 的设计与研发。通过拇指触控和手指动作，这枚戒指让你能在 AR 与智能眼镜上选择内容、滚动页面和调节音量。",
  hero: {
    title: "为什么是戒指？",
    text: "手自然垂在身侧时，拇指刚好能碰到食指。Syno Ring R1 把触控面放在这个位置，也能感知佩戴它的手指如何移动。",
    alt: "金色、铂金色、深空灰和玫瑰金四款 Syno Ring R1 并排摆放",
  },
  principles: {
    title: "我们的设计原则",
    text: "切换一首歌，翻过一页，拉近地图，这些都是小动作。与之对应的身体操作，也应该足够小。",
    items: [
      {
        title: "有意图",
        text: "手势应当是刻意为之的，结果也应当一目了然。反馈和识别同样重要。",
      },
      {
        title: "低调",
        text: "操控应当适合所处的场合，用细小的动作替代语音指令和对着空中伸手。",
      },
      {
        title: "看场景",
        text: "同一个手势服务于当前的任务。在音乐里，画圈调节音量；在地图里，画圈调节缩放。",
      },
    ],
  },
  development: {
    title: "目前进展",
    text: "R1 是我们的第一代产品，目前处于量产测试阶段，已开放预订，预计 2027 年第一季度发货。",
  },
  contact: {
    title: "联系我们",
    text: "想了解戒指，或者想用它做点什么，都可以告诉我们。",
    general: "产品咨询",
    developers: "开发者",
    developersLink: "开始交流",
    company: "R1 背后的团队",
    companyLink: "Syno Labs",
  },
};

export const aboutCopy = { en, zh };
