/* Copy shared across the site: titles, navigation, header, footer, the
   waitlist form, and the development roadmap. Each copy module keeps both
   languages side by side; the Chinese object must match the English one's
   shape, so a missing string fails the type check. */

import { companyUrl, site } from "../site";

const mailto = (subject: string, body: string) =>
  `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

const en = {
  title: "Syno Ring",
  description:
    "Syno Ring R1 is a gesture control ring for AR and smart glasses. Tap, glide, and circle to control what you see. Pre-order for $99, shipping Q1 2027.",
  shortDescription: "A gesture control ring for AR and smart glasses.",
  navigation: {
    "/": "Home",
    "/demo": "Demo",
    "/developers": "Developers",
    "/store": "Pre-order",
    "/about": "About",
  },
  skipLink: "Skip to content",
  homeLabel: "Syno home",
  mainNavigation: "Main navigation",
  mobileNavigation: {
    label: "Mobile navigation",
    open: "Open navigation",
    close: "Close navigation",
  },
  noteLabel: "See product note {number}",
  footer: {
    backToTop: "Syno — back to top",
    tagline: "The ring that controls your smart glasses.",
    social: "Syno on {name}",
    groups: [
      {
        title: "Product",
        links: [
          ["/#ring", "Syno Ring R1"],
          ["/demo", "Demo"],
          ["/store", "Pre-order"],
          ["/store#specifications", "Specifications"],
        ],
      },
      {
        title: "Resources",
        links: [
          ["/developers", "Developers"],
          ["/about", "Why a ring?"],
          ["/about#development", "Progress"],
          ["/#faq", "Questions"],
        ],
      },
      {
        title: "Company",
        links: [
          [companyUrl("en"), "Syno Labs"],
          [`mailto:${site.email}`, site.email],
        ],
      },
    ],
    copyright: "© 2026 Syno Labs LLC",
    origin: "Designed in the US. Manufactured in China.",
    notesTitle: "Product notes",
    notes: [
      "Product imagery is a rendering for illustrative purposes. Final industrial design, materials, dimensions, controls, and finish may change.",
      "Roadmap stages and launch timing reflect current plans and may change as production testing progresses.",
      "Features, materials, compatibility, sensing architecture, and other specifications are targets, not final shipping specifications.",
      "Joining the waitlist or sending a pre-order request is free and is not a purchase, deposit, reservation, or guarantee of early access or product availability. No payment is collected on this website.",
      "The browser demo is an interaction concept. Music is silent, the route is fictional, and final hardware mappings may evolve.",
    ],
  },
  developmentSteps: [
    {
      stage: "Now",
      title: "Production testing",
      text: "Testing the ring for production, and confirming its specifications before launch.",
    },
    {
      stage: "Next",
      title: "Developer pilots",
      text: "Explore real applications and device integrations with early partners.",
    },
    {
      stage: "Q1 2027",
      title: "First shipments",
      text: "Pre-orders receive a sizing kit first, then the ring.",
    },
  ],
  developerEmail: mailto(
    "Syno Developer Pilot",
    "Hi Syno team,\n\nI'm interested in a developer pilot.\n\nProject:\nTarget device:\nInteraction use case:\n",
  ),
  product: {
    description:
      "A gesture control ring for AR and smart glasses. Tap, glide, hold, or circle to select, scroll, and adjust what you see.",
    category: "Wearable gesture controller",
    material: "Zirconia ceramic, stainless steel",
  },
  renderAlt: "Syno Ring R1 in {finish}",
  circuitAlt: "Syno Ring R1 flexible circuit wrapped around its arc battery",
  finishes: {
    "space-gray": "Space Gray",
    platinum: "Platinum",
    "rose-gold": "Rose Gold",
    gold: "Gold",
  },
  waitlist: {
    email: "Email address",
    join: "Join the waitlist",
    sending: "Sending…",
    invalidEmail: "Please enter a valid email address.",
    rateLimited: "Too many attempts from this connection. Please try again later.",
    failed: "Something went wrong. Please try again, or email",
    joined: "You’re on the list.",
    joinedDetail: "We’ll email {email} with launch updates.",
    already: "You’re already on the list.",
    alreadyDetail: "We’ll keep {email} posted.",
  },
};

export type SiteCopy = typeof en;

const zh: SiteCopy = {
  title: "Syno Ring",
  description:
    "Syno Ring R1 是一枚为 AR 与智能眼镜打造的手势控制戒指。轻点、滑动、画圈，就能控制眼前所见。现可预订，售价 $99，预计 2027 年第一季度发货。",
  shortDescription: "为 AR 与智能眼镜打造的手势控制戒指。",
  navigation: {
    "/": "首页",
    "/demo": "演示",
    "/developers": "开发者",
    "/store": "预订",
    "/about": "关于",
  },
  skipLink: "跳到正文",
  homeLabel: "Syno 首页",
  mainNavigation: "主导航",
  mobileNavigation: {
    label: "移动端导航",
    open: "打开导航",
    close: "关闭导航",
  },
  noteLabel: "查看产品说明 {number}",
  footer: {
    backToTop: "Syno — 返回顶部",
    tagline: "一枚戒指，操控你的智能眼镜。",
    social: "在 {name} 上关注 Syno",
    groups: [
      {
        title: "产品",
        links: [
          ["/#ring", "Syno Ring R1"],
          ["/demo", "演示"],
          ["/store", "预订"],
          ["/store#specifications", "技术规格"],
        ],
      },
      {
        title: "资源",
        links: [
          ["/developers", "开发者"],
          ["/about", "为什么是戒指"],
          ["/about#development", "研发进展"],
          ["/#faq", "常见问题"],
        ],
      },
      {
        title: "公司",
        links: [
          [companyUrl("zh"), "Syno Labs"],
          [`mailto:${site.email}`, site.email],
        ],
      },
    ],
    copyright: "© 2026 Syno Labs LLC",
    origin: "美国设计，中国制造。",
    notesTitle: "产品说明",
    notes: [
      "产品图片为渲染图，仅作示意。最终的工业设计、材质、尺寸、操控方式和表面处理可能会有所调整。",
      "路线图各阶段与上市时间反映的是当前计划，可能随量产测试的进展而变化。",
      "功能、材质、兼容性、传感架构及其他规格均为目标值，并非最终出货规格。",
      "加入候补名单或提交预订申请均免费，不构成购买、定金或预留，也不保证能获得提前体验资格或产品。本网站不收取任何款项。",
      "浏览器演示是交互概念展示：音乐为静音，路线为虚构，最终的硬件手势映射可能会有所调整。",
    ],
  },
  developmentSteps: [
    {
      stage: "现在",
      title: "量产测试",
      text: "为量产做测试，并在发布前确认规格。",
    },
    {
      stage: "下一步",
      title: "开发者试点",
      text: "与早期合作伙伴一起，探索真实应用与设备集成。",
    },
    {
      stage: "2027 年第一季度",
      title: "首批发货",
      text: "预订用户会先收到尺码套件，再收到戒指。",
    },
  ],
  developerEmail: mailto(
    "Syno 开发者试点",
    "Syno 团队你好，\n\n我对开发者试点感兴趣。\n\n项目：\n目标设备：\n交互场景：\n",
  ),
  product: {
    description:
      "为 AR 与智能眼镜打造的手势控制戒指。轻点、滑动、长按或画圈，就能选择、滚动和调节眼前所见。",
    category: "可穿戴手势控制器",
    material: "氧化锆陶瓷、不锈钢",
  },
  renderAlt: "{finish} Syno Ring R1",
  circuitAlt: "Syno Ring R1 的柔性电路包裹着弧形电池",
  finishes: {
    "space-gray": "深空灰",
    platinum: "铂金色",
    "rose-gold": "玫瑰金",
    gold: "金色",
  },
  waitlist: {
    email: "邮箱地址",
    join: "加入候补名单",
    sending: "提交中…",
    invalidEmail: "请输入有效的邮箱地址。",
    rateLimited: "该网络的尝试次数过多，请稍后再试。",
    failed: "出了点问题。请重试，或发邮件至",
    joined: "你已加入候补名单。",
    joinedDetail: "我们会把发布动态发送到 {email}。",
    already: "你已经在候补名单中了。",
    alreadyDetail: "我们会持续向 {email} 发送最新动态。",
  },
};

export const siteCopy = { en, zh };

export type WaitlistCopy = SiteCopy["waitlist"];
