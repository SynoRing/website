/* The store: the page, the pre-order panel and review, and the gallery.
   {name} placeholders are filled in by the page. */

const en = {
  title: "Pre-order Syno Ring R1 — $99",
  description:
    "Pre-order Syno Ring R1 for $99 (regularly $129) in Space Gray, Platinum, Rose Gold, or Gold. Ships Q1 2027 with free US shipping; a sizing kit comes first.",
  specifications: {
    title: "Technical specifications",
    text: "These specifications may change before shipping. Anything not confirmed yet is marked.",
    /** Values starting with this are styled as not yet confirmed. */
    pending: "To be announced",
    groups: [
      {
        title: "Design & finish",
        rows: [
          ["Product", "Syno Ring R1 wearable gesture controller"],
          ["Colors", "Space Gray · Platinum · Rose Gold · Gold"],
          ["Band width", "8 mm in every size"],
          ["Inner & outer diameter", "Varies by ring size"],
          ["Ring sizes", "Multiple sizes; confirmed with a sizing kit first"],
          ["Materials", "Zirconia ceramic outer shell · Stainless steel inner band"],
          ["Weight", "To be announced"],
          ["In the box", "Syno Ring R1 · Charger"],
        ],
      },
      {
        title: "Input & gestures",
        rows: [
          ["Input method", "Thumb touch + movement of the ring-bearing finger"],
          ["Touch gestures", "Tap · Glide · Press and hold"],
          ["Motion gestures", "Clockwise and counterclockwise circular movements"],
          ["Control functions", "Selection, scrolling, and continuous adjustment"],
          ["Gesture mapping", "Application-dependent; explore examples in the Demo"],
        ],
      },
      {
        title: "Connectivity & software",
        rows: [
          ["Device connection", "Wireless; protocol and version to be announced"],
          ["Intended applications", "AR glasses and spatial computing"],
          ["Compatible devices", "Validated device list to be announced"],
          ["Software integration", "Phone-side SDK planned; public release to be announced"],
          ["System requirements", "To be announced"],
        ],
      },
      {
        title: "Power & durability",
        rows: [
          ["Battery capacity", "18 mAh"],
          ["Battery life, typical use", "Up to 15 hours"],
          ["Battery life, intensive use", "Up to 2 hours"],
          ["Charging", "Full charge in about 1.5 hours"],
          ["Water & dust resistance", "Rating to be announced after testing"],
        ],
      },
    ],
    views: {
      front: { label: "Front", alt: "Syno Ring R1 front view" },
      side: { label: "Side", alt: "Syno Ring R1 side view, 8 mm band width" },
      top: { label: "Top · touch surface", alt: "Syno Ring R1 top view of the touch surface and logo" },
    },
    caption:
      "Shown in Space Gray at one scale. The band is 8 mm wide in every size; inner and outer diameter follow your ring size.",
  },
  steps: {
    title: "How pre-ordering works",
    text: "Your request is free, and this website does not collect payment.",
    items: [
      {
        title: "Send a request",
        text: "Pick a finish and leave your email. Our team contacts you to arrange the rest.",
      },
      {
        title: "Confirm your size",
        text: "We mail you a sizing kit first. The band is 8 mm wide in every size; only the diameter changes.",
      },
      {
        title: "Get your ring",
        text: "Estimated for Q1 2027, shipping to North America and China first. Shipping is free within the US; other regions pay shipping. Taxes are confirmed by email.",
      },
    ],
  },
  inside: {
    title: "What’s inside",
    text: "Sensors read your movement, and the touch points tell the ring when you mean it. Parts are separated here for clarity.",
    alt: "Syno Ring R1 exploded view: ceramic shell, flexible circuit, arc battery, and steel inner band",
    layers: {
      shell: {
        title: "Ceramic shell",
        text: "A thin glazed shell. Six touch points line its outer face, right over the electrodes.",
      },
      circuit: {
        title: "Flexible circuit",
        text: "A C-shaped board with six electrodes, motion sensing, and wireless.",
      },
      battery: {
        title: "Arc battery",
        text: "A curved cell that sits just inside the touch area.",
      },
      band: {
        title: "Steel inner band",
        text: "One piece of stainless steel. Its rims form the ring’s two steel edges.",
      },
    },
  },
  panel: {
    text: "The ring that turns intent into action, starting with smart glasses. Tap, glide, hold, or draw a circle.",
    preorderPrice: "Pre-order price: ",
    regularPrice: "Regular price: ",
    shipping: "Ships Q1 2027. Free shipping within the US.",
    finish: "Finish",
    quantity: "Quantity",
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    cta: "Pre-order",
    note: "No payment today. We email you to confirm your size.",
  },
  review: {
    close: "Close the pre-order request",
    title: "Your pre-order",
    line: "{finish} · Qty {quantity}",
    each: "${price} USD each",
    regularSubtotal: "Regular subtotal",
    savings: "Pre-order savings",
    subtotal: "Product subtotal",
    explainer:
      "Send this request and our team will email you to confirm your size and arrange your pre-order at the $99 price. No payment is collected on this website.",
    submit: "Send pre-order request",
    doneTitle: "Request sent.",
    doneText: "We’ll email {email} to confirm your size and arrange your Syno Ring R1 in {finish}.",
    closeDone: "Close",
    back: "Continue choosing",
  },
  gallery: {
    product: "{finish} product render",
    inside: "Inside Syno Ring R1: flexible circuit and battery",
    views: "Product views",
    ring: "The ring",
    worn: "On the hand",
    wornAlt: "Syno Ring R1 worn on an index finger",
    insideButton: "Inside",
  },
};

export type StoreCopy = typeof en;

const zh: StoreCopy = {
  title: "预订 Syno Ring R1 — $99",
  description:
    "以 $99 预订 Syno Ring R1（原价 $129），提供深空灰、铂金色、玫瑰金和金色四种配色。预计 2027 年第一季度发货，美国境内包邮；我们会先寄出尺码套件。",
  specifications: {
    title: "技术规格",
    text: "以下规格在发货前可能会调整。尚未确认的信息已标注。",
    pending: "待公布",
    groups: [
      {
        title: "设计与配色",
        rows: [
          ["产品", "Syno Ring R1 可穿戴手势控制器"],
          ["颜色", "深空灰 · 铂金色 · 玫瑰金 · 金色"],
          ["戒圈宽度", "所有尺码均为 8 毫米"],
          ["内径与外径", "随戒指尺码变化"],
          ["戒指尺码", "多种尺码；先用尺码套件确认"],
          ["材质", "氧化锆陶瓷外壳 · 不锈钢内圈"],
          ["重量", "待公布"],
          ["包装内含", "Syno Ring R1 · 充电器"],
        ],
      },
      {
        title: "输入与手势",
        rows: [
          ["输入方式", "拇指触控 + 佩戴戒指的手指动作"],
          ["触控手势", "轻点 · 滑动 · 长按"],
          ["动作手势", "顺时针与逆时针画圈"],
          ["控制功能", "选择、滚动与连续调节"],
          ["手势映射", "取决于具体应用；可在演示中查看示例"],
        ],
      },
      {
        title: "连接与软件",
        rows: [
          ["设备连接", "无线连接；协议与版本待公布"],
          ["目标应用", "AR 眼镜与空间计算"],
          ["兼容设备", "经验证的设备列表待公布"],
          ["软件集成", "计划提供手机端 SDK；公开发布时间待公布"],
          ["系统要求", "待公布"],
        ],
      },
      {
        title: "续航与耐用性",
        rows: [
          ["电池容量", "18 mAh"],
          ["续航（日常使用）", "最长 15 小时"],
          ["续航（高强度使用）", "最长 2 小时"],
          ["充电", "约 1.5 小时充满"],
          ["防水防尘", "等级将在测试后公布"],
        ],
      },
    ],
    views: {
      front: { label: "正面", alt: "Syno Ring R1 正面视图" },
      side: { label: "侧面", alt: "Syno Ring R1 侧面视图，戒圈宽 8 毫米" },
      top: { label: "顶部 · 触控面", alt: "Syno Ring R1 顶部视图，可见触控面与标志" },
    },
    caption: "以深空灰为例，按同一比例展示。所有尺码的戒圈宽度均为 8 毫米，内径与外径随你的戒指尺码变化。",
  },
  steps: {
    title: "预订流程",
    text: "提交申请是免费的，本网站不收取任何款项。",
    items: [
      {
        title: "提交申请",
        text: "选好颜色，留下邮箱。我们的团队会联系你安排后续。",
      },
      {
        title: "确认尺码",
        text: "我们会先寄给你一套尺码套件。所有尺码的戒圈宽度都是 8 毫米，只有直径不同。",
      },
      {
        title: "收到戒指",
        text: "预计 2027 年第一季度发货，首批发往北美和中国。美国境内包邮，其他地区需支付运费，税费通过邮件确认。",
      },
    ],
  },
  inside: {
    title: "内部结构",
    text: "传感器读取你的动作，触控点让戒指知道你是有意为之。为便于查看，图中各部件分开展示。",
    alt: "Syno Ring R1 爆炸图：陶瓷外壳、柔性电路、弧形电池和钢制内圈",
    layers: {
      shell: {
        title: "陶瓷外壳",
        text: "一层轻薄的釉面外壳。外表面分布着六个触控点，正对着下方的电极。",
      },
      circuit: {
        title: "柔性电路",
        text: "一块 C 形电路板，带有六个电极，以及动作感应和无线连接元件。",
      },
      battery: {
        title: "弧形电池",
        text: "一块弧形电芯，紧贴在触控区域内侧。",
      },
      band: {
        title: "钢制内圈",
        text: "由一整块不锈钢制成，两侧的边沿构成戒指的两道钢边。",
      },
    },
  },
  panel: {
    text: "一枚让机器懂你意图的戒指，从智能眼镜开始。轻点、滑动、长按，或者画个圈。",
    preorderPrice: "预订价：",
    regularPrice: "原价：",
    shipping: "预计 2027 年第一季度发货，美国境内包邮。",
    finish: "配色",
    quantity: "数量",
    decrease: "减少数量",
    increase: "增加数量",
    cta: "预订",
    note: "今天无需付款。我们会发邮件与你确认尺码。",
  },
  review: {
    close: "关闭预订申请",
    title: "你的预订",
    line: "{finish} · 数量 {quantity}",
    each: "单价 ${price} USD",
    regularSubtotal: "原价小计",
    savings: "预订优惠",
    subtotal: "商品小计",
    explainer:
      "提交后，我们的团队会发邮件与你确认尺码，并按 $99 的预订价安排预订。本网站不收取任何款项。",
    submit: "提交预订申请",
    doneTitle: "申请已提交。",
    doneText: "我们会发邮件到 {email}，确认你的尺码，并为你安排{finish}的 Syno Ring R1。",
    closeDone: "关闭",
    back: "继续选择",
  },
  gallery: {
    product: "{finish}产品渲染图",
    inside: "Syno Ring R1 内部：柔性电路与电池",
    views: "产品视图",
    ring: "戒指",
    worn: "佩戴",
    wornAlt: "食指上戴着 Syno Ring R1",
    insideButton: "内部结构",
  },
};

export const storeCopy = { en, zh };
